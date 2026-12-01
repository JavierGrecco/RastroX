package org.trailence.routing;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Offline geometry-only navigation guidance.
 *
 * It deliberately follows the imported/planned line as supplied. It does not
 * invent a route, connect separated GPX segments, or claim that a path is safe.
 */
public final class RastroxNavigationEngine {
  private static final double EARTH_RADIUS_METERS = 6_371_008.8;
  private static final double MIN_TURN_ANGLE_DEGREES = 48.0;
  private static final double MAX_TURN_ANGLE_DEGREES = 168.0;
  private static final double MIN_DISTANCE_BETWEEN_CUES_METERS = 85.0;
  private static final double MAX_HINT_SNAP_METERS = 45.0;
  private static final double GPS_BACKTRACK_TOLERANCE_METERS = 20.0;

  private RastroxNavigationEngine() {}

  public static final class Point {
    public final double latitude;
    public final double longitude;

    public Point(double latitude, double longitude) {
      if (!Double.isFinite(latitude) || latitude < -90 || latitude > 90 ||
          !Double.isFinite(longitude) || longitude < -180 || longitude > 180) {
        throw new IllegalArgumentException("Coordenadas GPS fuera de rango.");
      }
      this.latitude = latitude;
      this.longitude = longitude;
    }
  }

  public static final class Segment {
    public final List<Point> points;
    public final double[] cumulativeMeters;
    public final double baseMeters;
    public final double lengthMeters;

    private Segment(List<Point> points, double baseMeters) {
      this.points = Collections.unmodifiableList(new ArrayList<>(points));
      this.cumulativeMeters = new double[points.size()];
      for (int i = 1; i < points.size(); i++) {
        cumulativeMeters[i] = cumulativeMeters[i - 1] + distance(points.get(i - 1), points.get(i));
      }
      this.baseMeters = baseMeters;
      this.lengthMeters = cumulativeMeters[cumulativeMeters.length - 1];
    }
  }

  public static final class Instruction {
    public final double latitude;
    public final double longitude;
    public final String command;
    public final int exitNumber;
    public final int trackIndex;
    public final double angle;
    public final double distanceToNextMeters;
    public final String message;

    public Instruction(double latitude, double longitude, String command, int exitNumber) {
      this(latitude, longitude, command, exitNumber, -1, 0.0, 0.0, "");
    }

    public Instruction(double latitude, double longitude, String command, int exitNumber,
                       int trackIndex, double angle, double distanceToNextMeters, String message) {
      this.latitude = latitude;
      this.longitude = longitude;
      this.command = command == null ? "" : command.trim().toUpperCase(java.util.Locale.ROOT);
      this.exitNumber = Math.max(0, exitNumber);
      this.trackIndex = trackIndex;
      this.angle = Double.isFinite(angle) ? angle : 0.0;
      this.distanceToNextMeters = Double.isFinite(distanceToNextMeters)
        ? Math.max(0.0, distanceToNextMeters) : 0.0;
      this.message = message == null ? "" : message.trim();
    }
  }

  public static final class TurnCue {
    public final double distanceFromStartMeters;
    public final String direction;
    public final String instruction;
    public final int segmentIndex;
    public final int pointIndex;
    public final double angle;
    public final double distanceToNextMeters;
    public final String sourceMessage;

    private TurnCue(double distance, String direction, String instruction, int segmentIndex, int pointIndex,
                    double angle, double distanceToNextMeters, String sourceMessage) {
      this.distanceFromStartMeters = distance;
      this.direction = direction;
      this.instruction = instruction;
      this.segmentIndex = segmentIndex;
      this.pointIndex = pointIndex;
      this.angle = Double.isFinite(angle) ? angle : 0.0;
      this.distanceToNextMeters = Double.isFinite(distanceToNextMeters)
        ? Math.max(0.0, distanceToNextMeters) : 0.0;
      this.sourceMessage = sourceMessage == null ? "" : sourceMessage;
    }

    public String getKey() {
      return segmentIndex + ":" + pointIndex;
    }
  }

  public static final class Route {
    public final List<Segment> segments;
    public final List<TurnCue> cues;
    public final double totalDistanceMeters;

    private Route(List<Segment> segments, List<TurnCue> cues, double totalDistanceMeters) {
      this.segments = Collections.unmodifiableList(segments);
      this.cues = Collections.unmodifiableList(cues);
      this.totalDistanceMeters = totalDistanceMeters;
    }
  }

  public static final class Guidance {
    public final double distanceFromRouteMeters;
    public final double distanceRemainingMeters;
    public final double distanceAlongRouteMeters;
    public final double progress;
    public final int segmentIndex;
    /** False when the nearest GPS projection lies outside the plausible forward window. */
    public final boolean progressWindowMatched;

    private Guidance(double distanceFromRoute, double remaining, double along,
                     double progress, int segmentIndex, boolean progressWindowMatched) {
      this.distanceFromRouteMeters = distanceFromRoute;
      this.distanceRemainingMeters = remaining;
      this.distanceAlongRouteMeters = along;
      this.progress = progress;
      this.segmentIndex = segmentIndex;
      this.progressWindowMatched = progressWindowMatched;
    }
  }

  public static Route create(List<List<Point>> input) {
    return create(input, null);
  }

  public static Route create(List<List<Point>> input, List<Instruction> instructions) {
    List<Segment> segments = new ArrayList<>();
    double total = 0;
    if (input != null) {
      for (List<Point> points : input) {
        if (points == null || points.size() < 2) continue;
        Segment segment = new Segment(points, total);
        if (segment.lengthMeters <= 0.5) continue;
        segments.add(segment);
        total += segment.lengthMeters;
      }
    }
    List<TurnCue> cues = new ArrayList<>();
    double lastCueDistance = Double.NEGATIVE_INFINITY;
    for (int segmentIndex = 0; segmentIndex < segments.size(); segmentIndex++) {
      Segment segment = segments.get(segmentIndex);
      for (int i = 1; i < segment.points.size() - 1; i++) {
        Point before = segment.points.get(i - 1);
        Point at = segment.points.get(i);
        Point after = segment.points.get(i + 1);
        double incoming = bearing(before, at);
        double outgoing = bearing(at, after);
        double delta = signedAngle(outgoing - incoming);
        double magnitude = Math.abs(delta);
        if (magnitude < MIN_TURN_ANGLE_DEGREES || magnitude > MAX_TURN_ANGLE_DEGREES) continue;
        double distanceFromStart = segment.baseMeters + segment.cumulativeMeters[i];
        if (distanceFromStart - lastCueDistance < MIN_DISTANCE_BETWEEN_CUES_METERS) continue;
        String direction = magnitude >= 145.0 ? "giro en U" : (delta > 0 ? "a la derecha" : "a la izquierda");
        cues.add(new TurnCue(distanceFromStart, direction, "girá " + direction,
          segmentIndex, i, 0.0, 0.0, ""));
        lastCueDistance = distanceFromStart;
      }
    }
    if (instructions != null && !instructions.isEmpty()) {
      List<TurnCue> brouterCues = new ArrayList<>();
      Route geometry = new Route(segments, Collections.emptyList(), total);
      double previousHintDistance = 0.0;
      int fallbackIndex = 0;
      for (Instruction instruction : instructions) {
        try {
          Point point = new Point(instruction.latitude, instruction.longitude);
          RoutePosition indexed = instruction.trackIndex >= 0
            ? locateNearTrackIndex(segments, point, instruction.trackIndex)
            : null;
          Guidance projected = indexed == null
            ? evaluate(geometry, point, previousHintDistance, Double.POSITIVE_INFINITY)
            : null;
          double cueDistance;
          int cueSegment;
          int cuePoint;
          if (indexed != null) {
            cueDistance = indexed.distanceFromStartMeters;
            cueSegment = indexed.segmentIndex;
            cuePoint = instruction.trackIndex;
          } else if (projected != null && projected.distanceFromRouteMeters <= MAX_HINT_SNAP_METERS) {
            cueDistance = projected.distanceAlongRouteMeters;
            cueSegment = projected.segmentIndex;
            cuePoint = instruction.trackIndex >= 0 ? instruction.trackIndex : fallbackIndex;
          } else {
            fallbackIndex++;
            continue;
          }
          if (cueDistance + GPS_BACKTRACK_TOLERANCE_METERS < previousHintDistance) {
            fallbackIndex++;
            continue;
          }
          cueDistance = Math.max(previousHintDistance, cueDistance);
          String phrase = instructionFor(instruction.command, instruction.exitNumber);
          brouterCues.add(new TurnCue(cueDistance, instruction.command, phrase, cueSegment, cuePoint,
            instruction.angle, instruction.distanceToNextMeters, instruction.message));
          previousHintDistance = cueDistance;
          fallbackIndex++;
        } catch (IllegalArgumentException ignored) {
          // Ignore invalid hints; the route's geometry-derived cues remain available.
        }
      }
      if (!brouterCues.isEmpty()) {
        Collections.sort(brouterCues, (a, b) -> Double.compare(a.distanceFromStartMeters, b.distanceFromStartMeters));
        cues = brouterCues;
      }
    }
    return new Route(segments, cues, total);
  }

  private static String instructionFor(String command, int exitNumber) {
    if (command == null) return "continuá por el recorrido";
    if (command.startsWith("RNDB") || command.startsWith("RNLB")) {
      return exitNumber > 0 ? "en la rotonda, tomá la " + ordinal(exitNumber) + " salida" :
        "en la rotonda, seguí la salida indicada";
    }
    switch (command) {
      case "TL": return "girá a la izquierda";
      case "TSLL": return "doblá suavemente a la izquierda";
      case "TSHL": return "doblá pronunciadamente a la izquierda";
      case "TR": return "girá a la derecha";
      case "TSLR": return "doblá suavemente a la derecha";
      case "TSHR": return "doblá pronunciadamente a la derecha";
      case "KL": return "mantenete a la izquierda";
      case "KR": return "mantenete a la derecha";
      case "TLU":
      case "TRU":
      case "TU": return "hacé un giro en U";
      case "EL": return "tomá la salida de la izquierda";
      case "ER": return "tomá la salida de la derecha";
      case "C": return "seguí derecho";
      default: return "continuá por el recorrido";
    }
  }

  private static String ordinal(int value) {
    switch (value) {
      case 1: return "primera";
      case 2: return "segunda";
      case 3: return "tercera";
      case 4: return "cuarta";
      case 5: return "quinta";
      default: return value + "ª";
    }
  }

  public static Guidance evaluate(Route route, Point location) {
    return evaluate(route, location, Double.NaN, Double.POSITIVE_INFINITY);
  }

  /**
   * Evaluates a GPS fix near the previous along-route position. A bounded forward
   * window prevents a crossing/loop from snapping progress to another section
   * of the route. If no segment falls inside the window, the nearest projection
   * is retained for off-route detection while progress is clamped to the window.
   */
  public static Guidance evaluate(Route route, Point location, double previousAlongMeters,
                                  double maximumForwardMeters) {
    if (route == null || route.segments.isEmpty() || route.totalDistanceMeters <= 0.5) return null;
    boolean constrain = Double.isFinite(previousAlongMeters) && previousAlongMeters >= 0.0 &&
      (Double.isFinite(maximumForwardMeters) && maximumForwardMeters >= 0.0 ||
        maximumForwardMeters == Double.POSITIVE_INFINITY);
    double minimumAlong = constrain
      ? Math.max(0.0, previousAlongMeters - GPS_BACKTRACK_TOLERANCE_METERS) : 0.0;
    double maximumAlong = constrain
      ? Math.min(route.totalDistanceMeters, previousAlongMeters + maximumForwardMeters)
      : route.totalDistanceMeters;
    double bestDistance = Double.POSITIVE_INFINITY;
    double bestAlong = 0.0;
    int bestSegment = 0;
    boolean progressWindowMatched = true;

    for (int segmentIndex = 0; segmentIndex < route.segments.size(); segmentIndex++) {
      Segment segment = route.segments.get(segmentIndex);
      for (int i = 0; i < segment.points.size() - 1; i++) {
        double edgeLength = segment.cumulativeMeters[i + 1] - segment.cumulativeMeters[i];
        Projection projection = project(location, segment.points.get(i), segment.points.get(i + 1));
        double along = segment.baseMeters + segment.cumulativeMeters[i] + edgeLength * projection.fraction;
        if (constrain && (along < minimumAlong || along > maximumAlong)) continue;
        if (projection.distanceMeters < bestDistance) {
          bestDistance = projection.distanceMeters;
          bestAlong = along;
          bestSegment = segmentIndex;
        }
      }
    }

    if (!Double.isFinite(bestDistance)) {
      // Keep the nearest geometric distance for the off-route alarm, but do not
      // let a single GPS jump move the route progress outside its plausible window.
      for (int segmentIndex = 0; segmentIndex < route.segments.size(); segmentIndex++) {
        Segment segment = route.segments.get(segmentIndex);
        for (int i = 0; i < segment.points.size() - 1; i++) {
          double edgeLength = segment.cumulativeMeters[i + 1] - segment.cumulativeMeters[i];
          Projection projection = project(location, segment.points.get(i), segment.points.get(i + 1));
          if (projection.distanceMeters < bestDistance) {
            bestDistance = projection.distanceMeters;
            bestAlong = segment.baseMeters + segment.cumulativeMeters[i] + edgeLength * projection.fraction;
            bestSegment = segmentIndex;
          }
        }
      }
      if (constrain) {
        bestAlong = Math.max(minimumAlong, Math.min(maximumAlong, bestAlong));
        progressWindowMatched = false;
      }
    } else if (constrain) {
      // Never move progress backwards because of normal GPS jitter.
      bestAlong = Math.max(previousAlongMeters, bestAlong);
    }

    double progress = Math.max(0, Math.min(1, bestAlong / route.totalDistanceMeters));
    // A projection can be inside the along-route window while the fix is still
    // physically far from the trail. Such a fix must not trigger turn speech.
    progressWindowMatched = progressWindowMatched && bestDistance <= MAX_HINT_SNAP_METERS;
    return new Guidance(
      bestDistance,
      Math.max(0, route.totalDistanceMeters - bestAlong),
      bestAlong,
      progress,
      bestSegment,
      progressWindowMatched
    );
  }

  private static final class RoutePosition {
    final double distanceFromStartMeters;
    final int segmentIndex;
    final int pointIndex;
    final double distanceMeters;

    RoutePosition(double distanceFromStartMeters, int segmentIndex, int pointIndex, double distanceMeters) {
      this.distanceFromStartMeters = distanceFromStartMeters;
      this.segmentIndex = segmentIndex;
      this.pointIndex = pointIndex;
      this.distanceMeters = distanceMeters;
    }
  }

  /**
   * BRouter's indexInTrack is stable against repeated coordinates. Match a
   * tiny neighborhood to tolerate an off-by-one vertex without searching an
   * unrelated earlier branch at a crossing.
   */
  private static RoutePosition locateNearTrackIndex(List<Segment> segments, Point point, int trackIndex) {
    if (trackIndex < 0) return null;
    int globalStart = 0;
    RoutePosition best = null;
    int bestIndexOffset = Integer.MAX_VALUE;
    for (int segmentIndex = 0; segmentIndex < segments.size(); segmentIndex++) {
      Segment segment = segments.get(segmentIndex);
      int from = Math.max(0, trackIndex - globalStart - 2);
      int to = Math.min(segment.points.size() - 1, trackIndex - globalStart + 2);
      if (from <= to && trackIndex + 2 >= globalStart && trackIndex - 2 < globalStart + segment.points.size()) {
        for (int pointIndex = from; pointIndex <= to; pointIndex++) {
          Point candidate = segment.points.get(pointIndex);
          double distance = distance(point, candidate);
          int offset = Math.abs(globalStart + pointIndex - trackIndex);
          if (distance <= MAX_HINT_SNAP_METERS &&
              (best == null || distance < best.distanceMeters ||
                (Math.abs(distance - best.distanceMeters) < 0.01 && offset < bestIndexOffset))) {
            best = new RoutePosition(segment.baseMeters + segment.cumulativeMeters[pointIndex],
              segmentIndex, pointIndex, distance);
            bestIndexOffset = offset;
          }
        }
      }
      globalStart += segment.points.size();
    }
    return best;
  }

  public static double distance(Point a, Point b) {
    double lat1 = Math.toRadians(a.latitude);
    double lat2 = Math.toRadians(b.latitude);
    double dLat = lat2 - lat1;
    double dLon = Math.toRadians(b.longitude - a.longitude);
    double h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2.0 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))));
  }

  private static double bearing(Point from, Point to) {
    double lat1 = Math.toRadians(from.latitude);
    double lat2 = Math.toRadians(to.latitude);
    double dLon = Math.toRadians(to.longitude - from.longitude);
    double y = Math.sin(dLon) * Math.cos(lat2);
    double x = Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
    return (Math.toDegrees(Math.atan2(y, x)) + 360.0) % 360.0;
  }

  private static double signedAngle(double angle) {
    double normalized = (angle + 540.0) % 360.0 - 180.0;
    return normalized <= -180.0 ? 180.0 : normalized;
  }

  private static final class Projection {
    final double fraction;
    final double distanceMeters;
    Projection(double fraction, double distanceMeters) {
      this.fraction = fraction;
      this.distanceMeters = distanceMeters;
    }
  }

  private static Projection project(Point point, Point start, Point end) {
    double referenceLat = Math.toRadians((start.latitude + end.latitude + point.latitude) / 3.0);
    double metersPerDegreeLat = 111_132.0;
    double metersPerDegreeLon = 111_320.0 * Math.cos(referenceLat);
    double ax = (start.longitude - point.longitude) * metersPerDegreeLon;
    double ay = (start.latitude - point.latitude) * metersPerDegreeLat;
    double bx = (end.longitude - point.longitude) * metersPerDegreeLon;
    double by = (end.latitude - point.latitude) * metersPerDegreeLat;
    double dx = bx - ax;
    double dy = by - ay;
    double denominator = dx * dx + dy * dy;
    double fraction = denominator <= 1e-9 ? 0.0 :
      Math.max(0.0, Math.min(1.0, -(ax * dx + ay * dy) / denominator));
    double nearestX = ax + fraction * dx;
    double nearestY = ay + fraction * dy;
    return new Projection(fraction, Math.hypot(nearestX, nearestY));
  }
}
