package org.trailence;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class RastroxVoicePolicyTest {
    @Test
    public void acceptsOfflineLatinAmericanSpanishVoices() {
        assertTrue(RastroxVoicePolicy.isOfflineLatinAmericanSpanish("es-419", false));
        assertTrue(RastroxVoicePolicy.isOfflineLatinAmericanSpanish("es-AR", false));
        assertTrue(RastroxVoicePolicy.isOfflineLatinAmericanSpanish("es-MX", false));
        assertTrue(RastroxVoicePolicy.isOfflineLatinAmericanSpanish("es-CO", false));
    }

    @Test
    public void rejectsSpainAndNonSpanishVoices() {
        assertFalse(RastroxVoicePolicy.isOfflineLatinAmericanSpanish("es-ES", false));
        assertFalse(RastroxVoicePolicy.isOfflineLatinAmericanSpanish("en-US", false));
        assertFalse(RastroxVoicePolicy.isOfflineLatinAmericanSpanish("pt-BR", false));
    }

    @Test
    public void rejectsVoicesThatNeedNetworkEvenWhenTheirLocaleMatches() {
        assertFalse(RastroxVoicePolicy.isOfflineLatinAmericanSpanish("es-AR", true));
        assertFalse(RastroxVoicePolicy.isOfflineLatinAmericanSpanish("es-419", true));
    }

    @Test
    public void rejectsMissingLocaleMetadata() {
        assertFalse(RastroxVoicePolicy.isOfflineLatinAmericanSpanish("", false));
        assertFalse(RastroxVoicePolicy.isOfflineLatinAmericanSpanish(null, false));
    }
}
