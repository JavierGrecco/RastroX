package btools.router;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Read-only bridge from BRouter's package-private voice-hint model to RastroX.
 * Kept in btools.router so no reflection is needed and the upstream API stays untouched.
 * Uses only the Java standard library so the standalone BRouter core module stays Android-free.
 */
public final class RastroxVoiceHintAdapter {
  private RastroxVoiceHintAdapter() {}

  public static List<Map<String, Object>> toList(OsmTrack track, RoutingContext context) {
    List<Map<String, Object>> result = new ArrayList<>();
    if (track == null || track.voiceHints == null || track.voiceHints.list == null) {
      return result;
    }
    FormatGpx formatter = new FormatGpx(context);
    for (VoiceHint hint : track.voiceHints.list) {
      Map<String, Object> item = new LinkedHashMap<>();
      item.put("latitude", hint.ilat / 1_000_000.0 - 90.0);
      item.put("longitude", hint.ilon / 1_000_000.0 - 180.0);
      item.put("command", formatter.getCommandString(hint.cmd, hint.roundaboutExit, 3));
      item.put("message", formatter.getMessageString(hint.cmd, hint.roundaboutExit, 3));
      item.put("distanceToNextMeters", Math.max(0.0, hint.distanceToNext));
      item.put("exitNumber", Math.abs(hint.getExitNumber()));
      item.put("trackIndex", hint.indexInTrack);
      item.put("angle", hint.angle == Float.MAX_VALUE ? 0.0 : hint.angle);
      result.add(item);
    }
    return result;
  }
}
