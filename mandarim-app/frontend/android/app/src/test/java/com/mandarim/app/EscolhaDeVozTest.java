package com.mandarim.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import android.speech.tts.Voice;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;
import org.junit.Test;

/** Qual voz do aparelho o app escolhe, com as combinações que aparecem em celulares de verdade. */
public class EscolhaDeVozTest {

    private static final int NORMAL = 300, ALTA = 400;

    private static Voice voz(String nome, String lingua, String pais, int qualidade, boolean internet, boolean instalada) {
        Voice v = mock(Voice.class);
        when(v.getName()).thenReturn(nome);
        when(v.getLocale()).thenReturn(new Locale(lingua, pais));
        when(v.getQuality()).thenReturn(qualidade);
        when(v.getLatency()).thenReturn(200);
        when(v.isNetworkConnectionRequired()).thenReturn(internet);
        when(v.getFeatures()).thenReturn(instalada ? Collections.emptySet() : new HashSet<>(Collections.singletonList("notInstalled")));
        return v;
    }

    private static List<String> nomes(List<Voice> vozes) {
        return vozes.stream().map(Voice::getName).collect(Collectors.toList());
    }

    private final Voice portugues = voz("pt-br-x-afs-local", "pt", "BR", ALTA, false, true);
    private final Voice cantones = voz("yue-hk-x-jar-local", "yue", "HK", ALTA, false, true);
    private final Voice honkong = voz("zh-hk-x-aaa-local", "zh", "HK", ALTA, false, true);
    private final Voice taiwan = voz("cmn-tw-x-ctc-local", "cmn", "TW", ALTA, false, true);
    private final Voice china = voz("cmn-cn-x-ccc-local", "cmn", "CN", NORMAL, false, true);
    private final Voice chinaAlta = voz("cmn-cn-x-ccd-local", "cmn", "CN", ALTA, false, true);
    private final Voice chinaInternet = voz("cmn-cn-x-cce-network", "cmn", "CN", ALTA, true, true);
    private final Voice chinaPorBaixar = voz("cmn-cn-x-ssa-local", "cmn", "CN", ALTA, false, false);
    private final Voice samsung = voz("zh-CN-SMTf00", "zho", "CHN", NORMAL, false, true);

    @Test
    public void cantonesEOutrasLinguasFicamDeFora() {
        assertTrue(EscolhaDeVoz.mandarim(Arrays.asList(portugues, cantones, honkong)).isEmpty());
        assertTrue(EscolhaDeVoz.mandarim(null).isEmpty());
        assertFalse(EscolhaDeVoz.ehMandarim(null));
    }

    @Test
    public void vozDaChinaVemAntesDaDeTaiwan() {
        assertEquals(Collections.singletonList("cmn-cn-x-ccc-local"), nomes(EscolhaDeVoz.mandarim(Arrays.asList(taiwan, china))));
        assertEquals(Collections.singletonList("cmn-tw-x-ctc-local"), nomes(EscolhaDeVoz.mandarim(Arrays.asList(portugues, taiwan))));
    }

    @Test
    public void prontaVemAntesDaInternetEDaQueFaltaBaixar() {
        List<Voice> lista = EscolhaDeVoz.mandarim(Arrays.asList(chinaPorBaixar, chinaInternet, china, chinaAlta));
        assertEquals(Arrays.asList("cmn-cn-x-ccd-local", "cmn-cn-x-ccc-local", "cmn-cn-x-cce-network", "cmn-cn-x-ssa-local"), nomes(lista));
    }

    @Test
    public void codigosDeTresLetrasDaSamsungContam() {
        assertEquals(Collections.singletonList("zh-CN-SMTf00"), nomes(EscolhaDeVoz.mandarim(Arrays.asList(portugues, samsung))));
    }

    @Test
    public void escolhaDaPessoaVenceDepoisAVozPadraoDoAndroid() {
        List<Voice> lista = EscolhaDeVoz.mandarim(Arrays.asList(china, chinaAlta, chinaInternet));
        assertEquals("cmn-cn-x-cce-network", EscolhaDeVoz.escolher(lista, "cmn-cn-x-cce-network", china).getName());
        assertEquals("cmn-cn-x-ccc-local", EscolhaDeVoz.escolher(lista, "", china).getName());
        assertEquals("cmn-cn-x-ccd-local", EscolhaDeVoz.escolher(lista, "voz-que-sumiu", null).getName());
        // voz padrão que precisa de internet não passa na frente da que já está no aparelho
        assertEquals("cmn-cn-x-ccd-local", EscolhaDeVoz.escolher(lista, null, chinaInternet).getName());
    }

    @Test
    public void vozPadraoQueTerminouDeBaixarDepoisPassaAValer() {
        Voice antes = voz("cmn-cn-x-ccc-local", "cmn", "CN", NORMAL, false, false);
        assertEquals("cmn-cn-x-ccc-local", EscolhaDeVoz.escolher(EscolhaDeVoz.mandarim(Arrays.asList(chinaAlta, china)), "", antes).getName());
    }

    @Test
    public void semVozDeMandarimNaoInventa() {
        assertNull(EscolhaDeVoz.escolher(EscolhaDeVoz.mandarim(Collections.singletonList(portugues)), "", portugues));
    }

    @Test
    public void motorAntigoSemListaDeRecursosContaComoInstalado() {
        Voice v = voz("antiga", "zh", "CN", NORMAL, false, true);
        when(v.getFeatures()).thenReturn(null);
        assertTrue(EscolhaDeVoz.pronta(v));
    }
}
