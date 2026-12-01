package org.trailence;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/** Shared policy for voices that may be used by offline Latin-American navigation. */
public final class RastroxVoicePolicy {
    private static final Set<String> LATIN_AMERICAN_REGIONS = new HashSet<>(Arrays.asList(
        "419", "AR", "MX", "CO", "US", "CL", "PE", "UY", "PY", "EC", "BO",
        "CR", "PA", "GT", "DO", "SV", "HN", "NI", "VE", "CU"
    ));

    private RastroxVoicePolicy() {}

    public static boolean isOfflineLatinAmericanSpanish(String languageTag, boolean requiresNetwork) {
        if (requiresNetwork || languageTag == null || languageTag.trim().isEmpty()) return false;
        Locale locale = Locale.forLanguageTag(languageTag.trim().replace('_', '-'));
        if (!"es".equalsIgnoreCase(locale.getLanguage())) return false;
        return LATIN_AMERICAN_REGIONS.contains(locale.getCountry().toUpperCase(Locale.ROOT));
    }
}
