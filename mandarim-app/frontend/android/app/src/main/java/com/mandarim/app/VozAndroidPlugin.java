package com.mandarim.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Voz do próprio Android (TextToSpeech) em mandarim.
 * O WebView do Android não tem speechSynthesis, por isso a voz do sistema precisa passar por aqui.
 */
@CapacitorPlugin(name = "VozAndroid")
public class VozAndroidPlugin extends Plugin {

    private static final String MOTOR_GOOGLE = "com.google.android.tts";
    private static final long LIMITE_MOTOR_MS = 4000;
    private static final long LIMITE_INICIO_MS = 6000;

    private final Handler principal = new Handler(Looper.getMainLooper());
    private final Map<String, PluginCall> falando = new ConcurrentHashMap<>();
    private final Set<String> iniciadas = ConcurrentHashMap.newKeySet();
    private final Map<String, String> chaves = new ConcurrentHashMap<>();
    private final AtomicInteger contador = new AtomicInteger();

    // Tudo abaixo só é lido e escrito na thread principal.
    private final List<Runnable> espera = new ArrayList<>();
    private TextToSpeech tts;
    private String motor = "";
    private boolean respondeu = false;
    private boolean conectando = false;
    private boolean atrasou = false;
    private boolean tentouGoogle = false;
    private int geracao = 0;
    private List<Voice> vozes = new ArrayList<>();
    private Voice vozAtual;
    private Voice vozPadrao;
    private String vozPreferida = "";
    private String vozAquecida = "";
    private boolean idiomaDisponivel = false;
    private boolean voltandoDosAjustes = false;

    // ---------------------------------------------------------------- conexão com o motor de voz

    private void comMotor(Runnable acao) {
        principal.post(() -> {
            if (respondeu) {
                acao.run();
                return;
            }
            espera.add(acao);
            // Motor demorando para acordar: responde "ainda não" e avisa o app assim que ele ficar pronto.
            principal.postDelayed(() -> {
                if (espera.remove(acao)) {
                    atrasou = true;
                    acao.run();
                }
            }, LIMITE_MOTOR_MS);
            if (!conectando) {
                tentouGoogle = false;
                conectar(null);
            }
        });
    }

    private void conectar(String pacote) {
        conectando = true;
        final int minha = ++geracao;
        final TextToSpeech[] novo = new TextToSpeech[1];
        // post(): sem nenhum motor instalado o Android chama onInit ainda dentro do construtor
        TextToSpeech.OnInitListener aoIniciar = status -> principal.post(() -> {
            if (minha == geracao) aoConectar(novo[0], status == TextToSpeech.SUCCESS);
        });
        Context contexto = getContext().getApplicationContext();
        novo[0] = pacote == null ? new TextToSpeech(contexto, aoIniciar) : new TextToSpeech(contexto, aoIniciar, pacote);
        tts = novo[0];
        motor = pacote != null ? pacote : textoOuVazio(novo[0].getDefaultEngine());
    }

    private void aoConectar(TextToSpeech ligado, boolean ok) {
        if (!conectando) return;
        if (ok) {
            ligado.setOnUtteranceProgressListener(ouvinte);
            conhecerIdioma();
            atualizarVozes();
        } else {
            vozes = new ArrayList<>();
            vozAtual = null;
            idiomaDisponivel = false;
        }
        // O motor padrão do aparelho não fala chinês? Tenta o do Google, se estiver instalado.
        boolean temVoz = ok && (!vozes.isEmpty() || idiomaDisponivel);
        if (!temVoz && !tentouGoogle && !MOTOR_GOOGLE.equals(motor) && motorInstalado(ligado, MOTOR_GOOGLE)) {
            tentouGoogle = true;
            ligado.shutdown();
            conectar(MOTOR_GOOGLE);
            return;
        }
        if (!ok) {
            ligado.shutdown();
            tts = null;
            motor = "";
        }
        conectando = false;
        respondeu = true;
        List<Runnable> fila = new ArrayList<>(espera);
        espera.clear();
        for (Runnable acao : fila) acao.run();
        if (atrasou) {
            atrasou = false;
            notifyListeners("mudou", new JSObject());
        }
    }

    private boolean pronto() {
        return respondeu && tts != null;
    }

    private static boolean motorInstalado(TextToSpeech ligado, String pacote) {
        try {
            for (TextToSpeech.EngineInfo info : ligado.getEngines()) if (pacote.equals(info.name)) return true;
        } catch (Exception e) { /* alguns aparelhos falham aqui: segue sem trocar de motor */ }
        return false;
    }

    /** Uma vez por conexão: no motor do Google, cada setLanguage recomeça o download da voz. */
    private void conhecerIdioma() {
        vozPadrao = null;
        try {
            idiomaDisponivel = tts.setLanguage(Locale.SIMPLIFIED_CHINESE) >= TextToSpeech.LANG_AVAILABLE;
            if (idiomaDisponivel) vozPadrao = tts.getVoice();
        } catch (Exception e) {
            idiomaDisponivel = false;
        }
    }

    private void atualizarVozes() {
        try {
            vozes = EscolhaDeVoz.mandarim(tts.getVoices());
        } catch (Exception e) { // bug conhecido de alguns motores antigos
            vozes = new ArrayList<>();
        }
        vozAtual = EscolhaDeVoz.escolher(vozes, vozPreferida, vozPadrao);
    }

    /**
     * Carrega a voz antes da primeira palavra, gerando um som que ninguém ouve (vai para um arquivo temporário).
     * Num celular lento a carga leva vários segundos, e sem isto a primeira palavra sairia na voz gravada.
     */
    private void aquecer() {
        if (vozAtual == null || !EscolhaDeVoz.pronta(vozAtual) || !falando.isEmpty()) return;
        if (vozAtual.getName().equals(vozAquecida)) return;
        vozAquecida = vozAtual.getName();
        try {
            if (aplicarVoz()) tts.synthesizeToFile("你好", new Bundle(), new File(getContext().getCacheDir(), "voz.wav"), "aquecer");
        } catch (Exception e) { /* sem aquecimento, só a primeira palavra demora mais */ }
    }

    private void desligar() {
        geracao++;
        conectando = false;
        respondeu = false;
        vozAquecida = "";
        if (tts != null) {
            try {
                tts.stop();
                tts.shutdown();
            } catch (Exception e) { /* já desligado */ }
            tts = null;
        }
        interromperTodas();
    }

    // ---------------------------------------------------------------- métodos chamados pelo app

    /** Situação da voz: verificando | instalada | internet | baixar | ausente, e a lista de vozes de mandarim. */
    @PluginMethod
    public void estado(PluginCall call) {
        final String preferida = textoOuVazio(call.getString("voz", ""));
        final boolean recarregar = Boolean.TRUE.equals(call.getBoolean("recarregar", false));
        principal.post(() -> {
            if (recarregar && respondeu) desligar();
            comMotor(() -> {
                vozPreferida = preferida;
                if (pronto()) {
                    atualizarVozes();
                    aquecer();
                }
                call.resolve(descrever());
            });
        });
    }

    private JSObject descrever() {
        JSObject o = new JSObject();
        JSArray lista = new JSArray();
        for (Voice voz : vozes) {
            JSObject v = new JSObject();
            v.put("id", voz.getName());
            v.put("local", voz.getLocale().toLanguageTag());
            v.put("internet", voz.isNetworkConnectionRequired());
            v.put("instalada", EscolhaDeVoz.instalada(voz));
            v.put("qualidade", voz.getQuality());
            lista.put(v);
        }
        String situacao;
        if (!respondeu) situacao = "verificando";
        else if (tts == null) situacao = "ausente";
        else if (vozAtual != null && EscolhaDeVoz.pronta(vozAtual)) situacao = "instalada";
        else if (vozAtual != null && EscolhaDeVoz.instalada(vozAtual)) situacao = "internet";
        else if (vozAtual != null) situacao = "baixar";
        else situacao = idiomaDisponivel ? "instalada" : "ausente";
        o.put("situacao", situacao);
        o.put("vozes", lista);
        o.put("atual", vozAtual == null ? "" : vozAtual.getName());
        o.put("motor", motor);
        o.put("motorNome", nomeDoMotor());
        return o;
    }

    private String nomeDoMotor() {
        if (!pronto()) return "";
        try {
            for (TextToSpeech.EngineInfo info : tts.getEngines()) if (info.name.equals(motor)) return info.label;
        } catch (Exception e) { /* sem nome amigável */ }
        return motor;
    }

    /** Fala e só responde quando terminar. Rejeita se a voz falhar, para o app usar a voz gravada. */
    @PluginMethod
    public void falar(PluginCall call) {
        final String texto = textoOuVazio(call.getString("texto", "")).trim();
        final float velocidade = limitar(call.getFloat("velocidade", 1f), 0.3f, 2f);
        final float tom = limitar(call.getFloat("tom", 1f), 0.5f, 2f);
        final String preferida = textoOuVazio(call.getString("voz", ""));
        final String chave = textoOuVazio(call.getString("chave", ""));
        comMotor(() -> {
            interromperTodas();
            if (texto.isEmpty()) {
                call.resolve(resultado(true));
                return;
            }
            if (!pronto()) {
                call.reject("O motor de voz não respondeu", "SEM_MOTOR");
                return;
            }
            if (!preferida.equals(vozPreferida)) {
                vozPreferida = preferida;
                atualizarVozes();
            }
            if (!aplicarVoz()) {
                call.reject("Sem voz de mandarim neste aparelho", "SEM_VOZ");
                return;
            }
            tts.setSpeechRate(velocidade);
            tts.setPitch(tom);
            final String id = "fala" + contador.incrementAndGet();
            falando.put(id, call);
            chaves.put(id, chave);
            if (tts.speak(texto, TextToSpeech.QUEUE_FLUSH, new Bundle(), id) != TextToSpeech.SUCCESS) {
                falhar(id, "O Android recusou a fala", "ERRO");
                return;
            }
            // Voz não baixada e sem internet pode ficar muda: não deixa o app esperando.
            principal.postDelayed(() -> {
                if (falando.containsKey(id) && !iniciadas.contains(id)) {
                    falhar(id, "A voz não respondeu", "SEM_RESPOSTA");
                    if (tts != null) tts.stop();
                }
            }, LIMITE_INICIO_MS);
        });
    }

    private boolean aplicarVoz() {
        if (vozAtual != null && tts.setVoice(vozAtual) == TextToSpeech.SUCCESS) return true;
        return tts.setLanguage(Locale.SIMPLIFIED_CHINESE) >= TextToSpeech.LANG_AVAILABLE;
    }

    @PluginMethod
    public void parar(PluginCall call) {
        principal.post(() -> {
            if (pronto()) tts.stop();
            interromperTodas();
            call.resolve();
        });
    }

    /** Abre a tela do motor de voz para baixar o chinês; se não existir, os ajustes de voz ou a loja. */
    @PluginMethod
    public void instalar(PluginCall call) {
        principal.post(() -> {
            voltandoDosAjustes = true;
            Intent baixar = new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA);
            String alvo = motor.isEmpty() ? MOTOR_GOOGLE : motor;
            baixar.setPackage(alvo);
            if (abrir(baixar)) responderAbertura(call, "instalar");
            else if (abrir(new Intent("com.android.settings.TTS_SETTINGS"))) responderAbertura(call, "ajustes");
            else if (abrir(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + MOTOR_GOOGLE)))) responderAbertura(call, "loja");
            else call.reject("Não achei a tela de voz deste aparelho", "SEM_TELA");
        });
    }

    @PluginMethod
    public void ajustes(PluginCall call) {
        principal.post(() -> {
            voltandoDosAjustes = true;
            if (abrir(new Intent("com.android.settings.TTS_SETTINGS"))) responderAbertura(call, "ajustes");
            else call.reject("Não achei os ajustes de voz deste aparelho", "SEM_TELA");
        });
    }

    private boolean abrir(Intent intent) {
        try {
            getActivity().startActivity(intent);
            return true;
        } catch (ActivityNotFoundException | SecurityException e) {
            return false;
        }
    }

    private static void responderAbertura(PluginCall call, String tela) {
        JSObject o = new JSObject();
        o.put("tela", tela);
        call.resolve(o);
    }

    /** Digitação por voz do Android em chinês. Quem usa o microfone é o app do sistema, não este. */
    @PluginMethod
    public void ouvir(PluginCall call) {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "zh-CN");
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "zh-CN");
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, textoOuVazio(call.getString("aviso", "")));
        try {
            startActivityForResult(call, intent, "aoOuvir");
        } catch (ActivityNotFoundException | SecurityException e) {
            call.reject("Este aparelho não tem digitação por voz", "SEM_RECONHECIMENTO");
        }
    }

    @ActivityCallback
    private void aoOuvir(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSArray textos = new JSArray();
        Intent dados = result.getData();
        if (result.getResultCode() == Activity.RESULT_OK && dados != null) {
            ArrayList<String> ditos = dados.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (ditos != null) for (String dito : ditos) textos.put(dito);
        }
        JSObject o = new JSObject();
        o.put("textos", textos);
        call.resolve(o);
    }

    // ---------------------------------------------------------------- acompanhamento da fala

    private final UtteranceProgressListener ouvinte = new UtteranceProgressListener() {
        @Override
        public void onStart(String id) {
            iniciadas.add(id);
        }

        @Override
        public void onDone(String id) {
            concluir(id, true);
        }

        @Override
        public void onStop(String id, boolean interrompida) {
            concluir(id, false);
        }

        @Override
        @Deprecated
        public void onError(String id) {
            falhar(id, "A voz falhou", "ERRO");
        }

        @Override
        public void onError(String id, int codigo) {
            falhar(id, "A voz falhou (" + codigo + ")", "ERRO");
        }

        @Override
        public void onRangeStart(String id, int inicio, int fim, int quadro) {
            String chave = chaves.get(id);
            if (chave == null || chave.isEmpty()) return;
            JSObject o = new JSObject();
            o.put("chave", chave);
            o.put("inicio", inicio);
            o.put("fim", fim);
            notifyListeners("palavra", o);
        }
    };

    private void concluir(String id, boolean ateOFim) {
        iniciadas.remove(id);
        chaves.remove(id);
        PluginCall call = falando.remove(id);
        if (call != null) call.resolve(resultado(ateOFim));
    }

    private void falhar(String id, String motivo, String codigo) {
        iniciadas.remove(id);
        chaves.remove(id);
        PluginCall call = falando.remove(id);
        if (call != null) call.reject(motivo, codigo);
    }

    private void interromperTodas() {
        for (String id : new ArrayList<>(falando.keySet())) concluir(id, false);
    }

    private static JSObject resultado(boolean ateOFim) {
        JSObject o = new JSObject();
        o.put("ateOFim", ateOFim);
        return o;
    }

    private static float limitar(Float valor, float minimo, float maximo) {
        float v = valor == null || valor.isNaN() ? 1f : valor;
        return Math.max(minimo, Math.min(maximo, v));
    }

    private static String textoOuVazio(String texto) {
        return texto == null ? "" : texto;
    }

    // ---------------------------------------------------------------- ciclo de vida

    @Override
    protected void handleOnPause() {
        if (pronto()) tts.stop();
        interromperTodas();
    }

    @Override
    protected void handleOnResume() {
        boolean semMotor = respondeu && tts == null;
        if (!voltandoDosAjustes && !semMotor) return;
        voltandoDosAjustes = false;
        desligar(); // reconecta para enxergar um motor ou uma voz recém-instalada
        notifyListeners("mudou", new JSObject());
    }

    @Override
    protected void handleOnDestroy() {
        desligar();
    }
}
