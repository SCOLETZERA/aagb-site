package com.mandarim.app;

import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Regras para achar, entre as vozes do aparelho, a melhor voz de mandarim. */
final class EscolhaDeVoz {

    private EscolhaDeVoz() {}

    /** Mandarim (zh/cmn). Cantonês (yue e zh-HK/zh-MO) fica de fora: é outra língua falada. */
    static boolean ehMandarim(Locale local) {
        if (local == null) return false;
        String lingua = local.getLanguage();
        if (!lingua.equals("zh") && !lingua.equals("cmn") && !lingua.equals("zho") && !lingua.equals("chi")) return false;
        String pais = local.getCountry();
        return !(pais.equals("HK") || pais.equals("HKG") || pais.equals("MO") || pais.equals("MAC"));
    }

    /** 0 = China continental (padrão do HSK); números maiores ficam para depois. */
    static int ordemDoPais(Locale local) {
        String pais = local.getCountry();
        if (pais.equals("CN") || pais.equals("CHN")) return 0;
        if (pais.isEmpty()) return 1;
        if (pais.equals("SG") || pais.equals("SGP")) return 2;
        return 3;
    }

    static boolean instalada(Voice voz) {
        Set<String> extras = voz.getFeatures();
        return extras == null || !extras.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED);
    }

    /** Fala sem internet e sem baixar nada. */
    static boolean pronta(Voice voz) {
        return instalada(voz) && !voz.isNetworkConnectionRequired();
    }

    /** Vozes de mandarim, da melhor para a pior opção. Se houver voz da China continental, só mostra essas. */
    static List<Voice> mandarim(Collection<Voice> todas) {
        List<Voice> lista = new ArrayList<>();
        if (todas == null) return lista;
        boolean temChina = false;
        for (Voice voz : todas) {
            if (voz == null || !ehMandarim(voz.getLocale())) continue;
            lista.add(voz);
            if (ordemDoPais(voz.getLocale()) == 0) temChina = true;
        }
        if (temChina) lista.removeIf(voz -> ordemDoPais(voz.getLocale()) != 0);
        Collections.sort(lista, (a, b) -> {
            if (pronta(a) != pronta(b)) return pronta(a) ? -1 : 1;
            if (instalada(a) != instalada(b)) return instalada(a) ? -1 : 1;
            int pais = Integer.compare(ordemDoPais(a.getLocale()), ordemDoPais(b.getLocale()));
            if (pais != 0) return pais;
            int qualidade = Integer.compare(b.getQuality(), a.getQuality());
            if (qualidade != 0) return qualidade;
            int espera = Integer.compare(a.getLatency(), b.getLatency());
            return espera != 0 ? espera : a.getName().compareTo(b.getName());
        });
        return lista;
    }

    /**
     * 1º a voz que a pessoa escolheu no app; 2º a voz que o próprio Android usa para chinês (se já estiver pronta);
     * 3º a melhor da lista.
     */
    static Voice escolher(List<Voice> mandarim, String preferida, Voice padraoDoMotor) {
        if (preferida != null && !preferida.isEmpty()) {
            for (Voice voz : mandarim) if (voz.getName().equals(preferida)) return voz;
        }
        if (padraoDoMotor != null && pronta(padraoDoMotor)) {
            for (Voice voz : mandarim) if (voz.getName().equals(padraoDoMotor.getName())) return voz;
        }
        return mandarim.isEmpty() ? null : mandarim.get(0);
    }
}
