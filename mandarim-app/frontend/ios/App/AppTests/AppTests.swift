import Capacitor
import WebKit
import XCTest

/// Abre o app de verdade no iPhone simulado e usa a tela e a ponte nativa pelo próprio WebView.
final class AppTests: XCTestCase {

    private var web: WKWebView!

    override func setUp() async throws {
        continueAfterFailure = false
        web = try await MainActor.run {
            let janela = try XCTUnwrap(UIApplication.shared.delegate?.window ?? nil)
            return try XCTUnwrap((janela.rootViewController as? CAPBridgeViewController)?.webView)
        }
        try await esperar("document.querySelector('#root')?.children.length > 0", "o app não abriu")
    }

    @MainActor private func js(_ corpo: String) async throws -> Any? {
        try await web.callAsyncJavaScript(corpo, arguments: [:], in: nil, contentWorld: .page)
    }

    private func esperar(_ condicao: String, _ motivo: String, segundos: Int = 30) async throws {
        for _ in 0..<(segundos * 4) {
            if let ok = try? await js("return !!(\(condicao))") as? Bool, ok { return }
            try await Task.sleep(nanoseconds: 250_000_000)
        }
        await foto("falha")
        let texto = try? await js("return document.body.innerText.slice(0, 500)")
        XCTFail("\(motivo) | na tela: \(texto ?? "nada")")
    }

    private func tocar(_ texto: String, _ seletor: String = "button") async throws {
        let achar = "[...document.querySelectorAll('\(seletor)')].find((b) => b.textContent.includes('\(texto)'))"
        try await esperar(achar, "não achei o botão \(texto)")
        _ = try await js("\(achar).click(); return true")
        try await Task.sleep(nanoseconds: 700_000_000)
    }

    @MainActor private func foto(_ nome: String) async {
        guard let janela = web.window else { return }
        let imagem = UIGraphicsImageRenderer(bounds: janela.bounds).image { _ in janela.drawHierarchy(in: janela.bounds, afterScreenUpdates: true) }
        let anexo = XCTAttachment(image: imagem)
        anexo.name = nome
        anexo.lifetime = .keepAlways
        add(anexo)
    }

    private func sobra(_ tela: String) async throws {
        let n = try await js("return document.documentElement.scrollWidth - innerWidth") as? Int ?? 99
        XCTAssertLessThanOrEqual(n, 1, "\(tela) passa da largura do iPhone")
    }

    func test1Telas() async throws {
        _ = try await js("""
        window.__erros = [];
        addEventListener('error', (e) => __erros.push(e.message || 'arquivo: ' + (e.target.src || e.target.href)), true);
        addEventListener('unhandledrejection', (e) => __erros.push(String(e.reason)));
        document.addEventListener('securitypolicyviolation', (e) => __erros.push('CSP ' + e.violatedDirective + ' ' + e.blockedURI));
        return true
        """)
        if try await js("return !document.querySelector('.nav')") as? Bool == true {
            await foto("01-boas-vindas")
            try await tocar("Continuar")
            await foto("02-boas-vindas-nivel")
            try await tocar("Começar")
        }
        try await esperar("document.querySelector('.nav')", "a tela inicial não abriu")
        var n = 3
        for aba in ["Painel", "Aulas", "Leitura", "Escrever", "Dicionário", "Mais"] {
            try await tocar(aba, ".nav button")
            try await sobra(aba)
            await foto(String(format: "%02d-%@", n, aba))
            n += 1
        }
        // Dicionário completo: prova que os arquivos de dados carregam de dentro do app.
        try await tocar("Dicionário", ".nav button")
        _ = try await js("""
        const c = document.querySelector('.conteudo input[type=search]');
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(c, 'amigo');
        c.dispatchEvent(new Event('input', { bubbles: true })); return true
        """)
        try await esperar("document.querySelector('.conteudo')?.innerText.includes('朋友')", "a busca não achou 朋友")
        await foto("09-busca")
        let recuo = try await js("return parseFloat(getComputedStyle(document.querySelector('.shell')).paddingTop)") as? Double ?? 0
        XCTAssertGreaterThan(recuo, 30, "o conteúdo ficou embaixo da câmera do iPhone")
        let erros = try await js("return __erros") as? [String] ?? ["sem resposta"]
        XCTAssertEqual(erros, [])
    }

    func test2VozEmMandarim() async throws {
        let estado = try XCTUnwrap(try await js("return await Capacitor.Plugins.VozAndroid.estado({ voz: '' })") as? [String: Any])
        print("VOZ:", estado)
        let situacao = estado["situacao"] as? String
        XCTAssertTrue(situacao == "instalada" || situacao == "ausente")
        for voz in estado["vozes"] as? [[String: Any]] ?? [] { XCTAssertEqual(voz["local"] as? String, "zh-CN") }
        try XCTSkipIf(situacao == "ausente", "este simulador não tem voz em chinês")
        let fala = try await js("""
        const P = Capacitor.Plugins.VozAndroid, marcas = [], inicio = Date.now();
        await P.addListener('palavra', (x) => marcas.push(x));
        const r = await P.falar({ texto: '你好，很高兴认识你', velocidade: 0.9, tom: 1, voz: '', chave: 'teste' }).catch((e) => ({ erro: e.code || e.message }));
        return { fim: r.ateOFim ?? null, erro: r.erro ?? '', marcas: marcas.length, ms: Date.now() - inicio }
        """)
        print("FALA:", fala ?? "nada")
        let r = try XCTUnwrap(fala as? [String: Any])
        XCTAssertEqual(r["fim"] as? Bool, true, "a fala não chegou ao fim: \(r)")
        XCTAssertGreaterThan(r["ms"] as? Int ?? 0, 500, "rápido demais para ter falado")
        // Uma fala nova interrompe a anterior, e a anterior responde em vez de ficar presa.
        let corte = try await js("""
        const P = Capacitor.Plugins.VozAndroid, a = P.falar({ texto: '今天天气很好，我们一起去公园吧', chave: '' });
        await new Promise((x) => setTimeout(x, 400)); await P.parar(); return (await a).ateOFim
        """) as? Bool
        XCTAssertEqual(corte, false)
    }

    /// Mede o som de verdade: sem isto, a música poderia "tocar" muda por causa do controle de volume próprio do iPhone.
    func test3MusicaEGravacoes() async throws {
        let r = try await js("""
        const medir = async (arq) => {
          const a = new Audio(arq), c = new (window.AudioContext || window.webkitAudioContext)(), m = c.createAnalyser();
          const g = c.createGain(); g.gain.value = 0.3; c.createMediaElementSource(a).connect(g); g.connect(m); m.connect(c.destination);
          await c.resume(); await a.play();
          const d = new Float32Array(m.fftSize); let pico = 0;
          for (let i = 0; i < 30; i++) { await new Promise((x) => setTimeout(x, 100)); m.getFloatTimeDomainData(d); for (const v of d) pico = Math.max(pico, Math.abs(v)); }
          const t = a.currentTime; a.pause(); await c.close(); return { pico, t };
        };
        const gravada = await new Promise((ok) => { const a = new Audio('audio/a001.mp3'); a.onended = () => ok('fim'); a.onerror = () => ok('erro ' + a.error?.code); a.play().catch((e) => ok(String(e))); setTimeout(() => ok('demorou'), 9000); });
        return { musica: await medir('musica/bambuzal.mp3'), gravada }
        """)
        print("SOM:", r ?? "nada")
        let d = try XCTUnwrap(r as? [String: Any]), musica = try XCTUnwrap(d["musica"] as? [String: Any])
        XCTAssertEqual(d["gravada"] as? String, "fim")
        XCTAssertGreaterThan(musica["t"] as? Double ?? 0, 0.5, "a música não andou")
        XCTAssertGreaterThan(musica["pico"] as? Double ?? 0, 0.001, "a música saiu muda")
    }

    /// O iOS pode limpar o que a parte web guardou: a cópia do app precisa trazer o progresso de volta.
    func test4ProgressoVolta() async throws {
        // Espera a cópia automática do próprio app (a cada 20 s).
        try await esperar("localStorage.getItem('mandarim_v2')", "o progresso não foi salvo")
        _ = try await js("""
        const s = JSON.parse(localStorage.getItem('mandarim_v2')); s.nome = 'Teste'; s.xp = 123;
        localStorage.setItem('mandarim_v2', JSON.stringify(s)); return true
        """)
        var guardou = false
        for _ in 0..<30 where !guardou {
            try await Task.sleep(nanoseconds: 1_000_000_000)
            guardou = try await js("return (await Capacitor.Plugins.VozAndroid.recuperar()).texto.includes('Teste')") as? Bool ?? false
        }
        XCTAssertTrue(guardou, "a cópia automática não aconteceu")
        _ = try await js("localStorage.clear(); setTimeout(() => location.reload(), 50); return true")
        try await Task.sleep(nanoseconds: 3_000_000_000)
        try await esperar("document.querySelector('.nav')", "o app não reabriu com o progresso")
        let xp = try await js("return JSON.parse(localStorage.getItem('mandarim_v2')).xp") as? Int
        XCTAssertEqual(xp, 123)
        await foto("10-progresso-recuperado")
    }
}
