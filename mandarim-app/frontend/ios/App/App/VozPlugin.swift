import AVFoundation
import Capacitor
import Speech
import UIKit

/// Voz do próprio iPhone em mandarim, microfone, vibração e cópia do progresso.
/// Faz no iOS o que VozAndroidPlugin.java faz no Android, com as mesmas respostas.
@objc(VozPlugin)
public class VozPlugin: CAPPlugin, AVSpeechSynthesizerDelegate {

    private struct Fala {
        let call: CAPPluginCall
        let frase: AVSpeechUtterance
        let chave: String
        var comecou = false
    }

    private let sintetizador = AVSpeechSynthesizer()
    private var fala: Fala?
    private var escuta: Escuta?

    override public func load() {
        sintetizador.delegate = self
        VozPlugin.somDeFala()
        NotificationCenter.default.addObserver(self, selector: #selector(saiuDaTela), name: UIApplication.didEnterBackgroundNotification, object: nil)
        // A pessoa pode ter baixado uma voz nova nos Ajustes.
        NotificationCenter.default.addObserver(self, selector: #selector(voltou), name: UIApplication.willEnterForegroundNotification, object: nil)
    }

    /// .playback: a aula tem som mesmo com a chavinha de silencioso ligada. Mistura com a música do app.
    static func somDeFala() {
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers])
    }

    @objc private func saiuDaTela() {
        interromper()
        escuta?.encerrar()
    }

    @objc private func voltou() {
        notifyListeners("mudou", data: [:])
    }

    // MARK: - Vozes

    /// Mandarim da China continental (padrão do HSK), da mais natural para a mais simples. Cantonês e Taiwan ficam de fora.
    private func vozes() -> [AVSpeechSynthesisVoice] {
        let todas = AVSpeechSynthesisVoice.speechVoices().filter { $0.language == "zh-CN" }
        // As vozes "Eloquence" são as antigas, metálicas: só entram se não houver outra.
        let naturais = todas.filter { !$0.identifier.contains("eloquence") }
        return (naturais.isEmpty ? todas : naturais).sorted {
            $0.quality.rawValue != $1.quality.rawValue ? $0.quality.rawValue > $1.quality.rawValue : $0.identifier < $1.identifier
        }
    }

    private func escolher(_ preferida: String) -> AVSpeechSynthesisVoice? {
        let lista = vozes()
        return lista.first { $0.identifier == preferida } ?? lista.first ?? AVSpeechSynthesisVoice(language: "zh-CN")
    }

    @objc func estado(_ call: CAPPluginCall) {
        let preferida = call.getString("voz") ?? ""
        DispatchQueue.main.async {
            let atual = self.escolher(preferida)
            call.resolve([
                "situacao": atual == nil ? "ausente" : "instalada",
                "vozes": self.vozes().map { ["id": $0.identifier, "nome": $0.name, "local": $0.language, "internet": false, "instalada": true, "qualidade": $0.quality.rawValue] as [String: Any] },
                "atual": atual?.identifier ?? "",
                "motor": "ios",
                "motorNome": ""
            ])
        }
    }

    // MARK: - Falar

    /// Fala e só responde quando terminar. Rejeita se a voz falhar, para o app usar a voz gravada.
    @objc func falar(_ call: CAPPluginCall) {
        let texto = (call.getString("texto") ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        let velocidade = min(2, max(0.3, call.getFloat("velocidade") ?? 1))
        let tom = min(2, max(0.5, call.getFloat("tom") ?? 1))
        let preferida = call.getString("voz") ?? "", chave = call.getString("chave") ?? ""
        DispatchQueue.main.async {
            self.interromper()
            guard !texto.isEmpty else { return call.resolve(["ateOFim": true]) }
            guard let voz = self.escolher(preferida) else { return call.reject("Sem voz de mandarim neste aparelho", "SEM_VOZ") }
            let frase = AVSpeechUtterance(string: texto)
            frase.voice = voz
            // 1 é a velocidade normal, como no Android. Aqui o normal é 0,5, e acima disso acelera bem mais depressa.
            let normal = AVSpeechUtteranceDefaultSpeechRate
            frase.rate = velocidade <= 1 ? normal * velocidade : normal + (velocidade - 1) * 0.15
            frase.pitchMultiplier = tom
            self.fala = Fala(call: call, frase: frase, chave: chave)
            self.sintetizador.speak(frase)
            DispatchQueue.main.asyncAfter(deadline: .now() + 6) { [weak self] in
                guard let self = self, let f = self.fala, f.frase === frase, !f.comecou else { return }
                self.fala = nil
                self.sintetizador.stopSpeaking(at: .immediate)
                f.call.reject("A voz não respondeu", "SEM_RESPOSTA")
            }
        }
    }

    @objc func parar(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.interromper()
            call.resolve()
        }
    }

    private func interromper() {
        let f = fala
        fala = nil
        if sintetizador.isSpeaking || sintetizador.isPaused { sintetizador.stopSpeaking(at: .immediate) }
        f?.call.resolve(["ateOFim": false])
    }

    private func concluir(_ frase: AVSpeechUtterance, ateOFim: Bool) {
        DispatchQueue.main.async {
            guard let f = self.fala, f.frase === frase else { return }
            self.fala = nil
            f.call.resolve(["ateOFim": ateOFim])
        }
    }

    public func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didStart utterance: AVSpeechUtterance) {
        DispatchQueue.main.async { if self.fala?.frase === utterance { self.fala?.comecou = true } }
    }

    public func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        concluir(utterance, ateOFim: true)
    }

    public func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
        concluir(utterance, ateOFim: false)
    }

    public func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, willSpeakRangeOfSpeechString characterRange: NSRange, utterance: AVSpeechUtterance) {
        DispatchQueue.main.async {
            guard let f = self.fala, f.frase === utterance, !f.chave.isEmpty else { return }
            self.notifyListeners("palavra", data: ["chave": f.chave, "inicio": characterRange.location, "fim": characterRange.location + characterRange.length])
        }
    }

    // MARK: - Ajustes

    /// O iOS não deixa abrir direto a lista de vozes: abre os Ajustes, e o app explica o caminho.
    @objc func instalar(_ call: CAPPluginCall) { ajustes(call) }

    @objc func ajustes(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let url = URL(string: UIApplication.openSettingsURLString) else { return call.reject("Não achei os Ajustes", "SEM_TELA") }
            UIApplication.shared.open(url) { ok in
                if ok { call.resolve(["tela": "ajustes"]) } else { call.reject("Não achei os Ajustes", "SEM_TELA") }
            }
        }
    }

    // MARK: - Microfone

    @objc func ouvir(_ call: CAPPluginCall) {
        let aviso = call.getString("aviso") ?? "Fale em chinês"
        DispatchQueue.main.async {
            self.interromper()
            SFSpeechRecognizer.requestAuthorization { fala in
                AVAudioSession.sharedInstance().requestRecordPermission { microfone in
                    DispatchQueue.main.async {
                        guard fala == .authorized, microfone else { return call.reject("Sem permissão para ouvir", "SEM_PERMISSAO") }
                        guard self.escuta == nil, let tela = self.bridge?.viewController else { return call.reject("Já estou ouvindo", "OCUPADO") }
                        let nova = Escuta(tela: tela, aviso: aviso) { [weak self] textos, codigo in
                            self?.escuta = nil
                            if let codigo = codigo { call.reject("Não consegui ouvir", codigo) } else { call.resolve(["textos": textos]) }
                        }
                        self.escuta = nova
                        nova.comecar()
                    }
                }
            }
        }
    }

    // MARK: - Vibração

    @objc func vibrar(_ call: CAPPluginCall) {
        let ms = call.getInt("ms") ?? 15
        DispatchQueue.main.async {
            UIImpactFeedbackGenerator(style: ms < 15 ? .light : ms < 35 ? .medium : .heavy).impactOccurred()
            call.resolve()
        }
    }

    // MARK: - Cópia do progresso

    /// Com pouco espaço, o iOS pode apagar o que a parte web guardou. Esta cópia fica na área do app e não é apagada.
    private func copia() throws -> URL {
        let pasta = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        return pasta.appendingPathComponent("progresso.json")
    }

    @objc func guardar(_ call: CAPPluginCall) {
        do {
            try (call.getString("texto") ?? "").write(to: copia(), atomically: true, encoding: .utf8)
            call.resolve()
        } catch { call.reject("Não consegui guardar", "ERRO") }
    }

    @objc func recuperar(_ call: CAPPluginCall) {
        call.resolve(["texto": (try? String(contentsOf: copia(), encoding: .utf8)) ?? ""])
    }
}

/// Uma escuta do microfone em chinês, com um aviso na tela. Termina sozinha quando a pessoa para de falar.
private final class Escuta {
    private let motor = AVAudioEngine()
    private let pedido = SFSpeechAudioBufferRecognitionRequest()
    private let aoFim: ([String], String?) -> Void
    private weak var tela: UIViewController?
    private let alerta: UIAlertController
    private var tarefa: SFSpeechRecognitionTask?
    private var relogio: Timer?
    private var textos: [String] = []
    private var acabou = false

    init(tela: UIViewController, aviso: String, aoFim: @escaping ([String], String?) -> Void) {
        self.tela = tela
        self.aoFim = aoFim
        alerta = UIAlertController(title: "Ouvindo…", message: aviso, preferredStyle: .alert)
    }

    func comecar() {
        guard let reconhecedor = SFSpeechRecognizer(locale: Locale(identifier: "zh-CN")) else { return terminar("SEM_RECONHECIMENTO") }
        guard reconhecedor.isAvailable else { return terminar("SEM_INTERNET") }
        do {
            let sessao = AVAudioSession.sharedInstance()
            try sessao.setCategory(.playAndRecord, mode: .measurement, options: [.duckOthers, .defaultToSpeaker])
            try sessao.setActive(true, options: .notifyOthersOnDeactivation)
            let formato = motor.inputNode.outputFormat(forBus: 0)
            guard formato.channelCount > 0, formato.sampleRate > 0 else { return terminar("SEM_MICROFONE") }
            pedido.shouldReportPartialResults = true
            motor.inputNode.installTap(onBus: 0, bufferSize: 1024, format: formato) { [pedido] som, _ in pedido.append(som) }
            motor.prepare()
            try motor.start()
        } catch { return terminar("SEM_MICROFONE") }

        alerta.addAction(UIAlertAction(title: "Cancelar", style: .cancel) { _ in self.textos = []; self.terminar(nil) })
        alerta.addAction(UIAlertAction(title: "Pronto", style: .default) { _ in self.terminar(nil) })
        tela?.present(alerta, animated: true)

        esperar(10)
        tarefa = reconhecedor.recognitionTask(with: pedido) { [weak self] resultado, erro in
            DispatchQueue.main.async {
                guard let self = self, !self.acabou else { return }
                if let r = resultado {
                    self.textos = Array(([r.bestTranscription] + r.transcriptions).map { $0.formattedString }.filter { !$0.isEmpty }.prefix(5))
                    if r.isFinal { return self.terminar(nil) }
                    if !self.textos.isEmpty { self.esperar(1.6) }
                } else if erro != nil {
                    self.terminar(nil)
                }
            }
        }
    }

    private func esperar(_ segundos: TimeInterval) {
        relogio?.invalidate()
        relogio = Timer.scheduledTimer(withTimeInterval: segundos, repeats: false) { [weak self] _ in self?.terminar(nil) }
    }

    func encerrar() { terminar(nil) }

    private func terminar(_ codigo: String?) {
        guard !acabou else { return }
        acabou = true
        relogio?.invalidate()
        if motor.isRunning { motor.stop() }
        motor.inputNode.removeTap(onBus: 0)
        pedido.endAudio()
        tarefa?.cancel()
        VozPlugin.somDeFala()
        let responder = { self.aoFim(self.textos, codigo) }
        if alerta.presentingViewController != nil { alerta.dismiss(animated: true, completion: responder) } else { responder() }
    }
}
