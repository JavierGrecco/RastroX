package btools.router;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Read-only bridge from BRouter's package-private voice-hint model to RastroX.
 * Kept in btools.router so no reflection is needed and the upstream API stays untouched.
 */
public final class RastroxVoiceHintAdapter {
  private RastroxVoiceHintAdapter() {}

  public static JSONArray toJson(OsmTrack track, RoutingContext context) throws Exception {
    JSONArray result = new JSONArray();
    if (track == null || track.voiceHints == null || track.voiceHints.list == null) {
      return result;
    }
    FormatGpx formatter = new FormatGpx(context);
    for (VoiceHint hint : track.voiceHints.list) {
      JSONObject item = new JSONObject();
      item.put("latitude", hint.ilat / 1_000_000.0 - 90.0);
      item.put("longitude", hint.ilon / 1_000_000.0 - 180.0);
      item.put("command", formatter.getCommandString(hint.cmd, hint.roundaboutExit, 3));
      item.put("message", formatter.getMessageString(hint.cmd, hint.roundaboutExit, 3));
      item.put("distanceToNextMeters", Math.max(0.0, hint.distanceToNext));
      item.put("exitNumber", Math.abs(hint.getExitNumber()));
      item.put("trackIndex", hint.indexInTrack);
      item.put("angle", hint.angle == Float.MAX_VALUE ? 0.0 : hint.angle);
      result.put(item);
    }
    return result;
  }
}
