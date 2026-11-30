import { TrailActivity } from '@trailence/model/dto/trail-activity';

export type RouteDifficultyLevel = 'easy' | 'moderate' | 'difficult' | 'very_difficult' | 'not_assessed';

export interface RouteDifficultyPoint {
  distanceFromPreviousMeters: number;
  elevationFromPreviousMeters?: number;
}

export interface RouteDifficultySegment {
  points: readonly RouteDifficultyPoint[];
}

export interface RouteDifficultyInput {
  distanceMeters: number;
  ascentMeters?: number;
  descentMeters?: number;
  segments: readonly RouteDifficultySegment[];
}

export interface RouteDifficultyAssessment {
  level: RouteDifficultyLevel;
  score?: number;
  distanceKm: number;
  ascentMeters?: number;
  descentMeters?: number;
  ascentPerKm?: number;
  descentPerKm?: number;
  maxUphillGradePercent?: number;
  maxDownhillGradePercent?: number;
  partial: boolean;
  explanation: 'land' | 'vehicle' | 'water' | 'technical' | 'missing_data';
}

interface ElevationEdge {
  distance: number;
  elevation: number;
}

const WATER_ACTIVITIES = new Set<TrailActivity>([
  TrailActivity.BOAT,
  TrailActivity.CANOE,
  TrailActivity.KAYAK,
  TrailActivity.FISHING,
]);

const VEHICLE_ACTIVITIES = new Set<TrailActivity>([
  TrailActivity.MOTORCYCLING,
  TrailActivity.DRIVING,
  TrailActivity.FOUR_WHEEL_DRIVE,
]);

const FOOT_ACTIVITIES = new Set<TrailActivity>([
  TrailActivity.WALKING,
  TrailActivity.HIKING,
  TrailActivity.RUNNING,
  TrailActivity.TRAIL_RUNNING,
]);

const BIKE_ACTIVITIES = new Set<TrailActivity>([
  TrailActivity.ROAD_BIKING,
  TrailActivity.GRAVEL_BIKING,
  TrailActivity.MOUNTAIN_BIKING,
]);

function collectElevationEdges(segments: readonly RouteDifficultySegment[]): ElevationEdge[] {
  const edges: ElevationEdge[] = [];
  for (const segment of segments) {
    for (const point of segment.points) {
      const distance = point.distanceFromPreviousMeters;
      const elevation = point.elevationFromPreviousMeters;
      if (!Number.isFinite(distance) || distance <= 0 || !Number.isFinite(elevation)) continue;
      edges.push({distance, elevation: elevation!});
    }
  }
  return edges;
}

function calculateMaxGrades(segments: readonly RouteDifficultySegment[], windowMeters = 30): {
  uphill?: number;
  downhill?: number;
} {
  let maxUphill: number | undefined;
  let maxDownhill: number | undefined;

  for (const segment of segments) {
    // Missing elevation splits the window. Never estimate a slope across an
    // unknown altitude interval or across independent GPX track segments.
    let edges: ElevationEdge[] = [];
    const evaluateContiguousEdges = (contiguous: ElevationEdge[]): void => {
      if (contiguous.length === 0) return;
      const cumulativeDistance = new Float64Array(contiguous.length + 1);
      const cumulativeElevation = new Float64Array(contiguous.length + 1);
      for (let i = 0; i < contiguous.length; i++) {
        cumulativeDistance[i + 1] = cumulativeDistance[i] + contiguous[i].distance;
        cumulativeElevation[i + 1] = cumulativeElevation[i] + contiguous[i].elevation;
      }

      // Two monotonic indices make this O(n) even for tracks with dense GPS
      // sampling. Each sample is compared with its first >=30 m window.
      let end = 1;
      for (let start = 0; start < contiguous.length; start++) {
        if (end <= start) end = start + 1;
        while (end <= contiguous.length &&
          cumulativeDistance[end] - cumulativeDistance[start] < windowMeters) {
          end++;
        }
        if (end > contiguous.length) break;

        const distance = cumulativeDistance[end] - cumulativeDistance[start];
        const elevation = cumulativeElevation[end] - cumulativeElevation[start];
        if (distance <= 0) continue;
        const grade = elevation / distance * 100;
        if (grade > 0 && (maxUphill === undefined || grade > maxUphill)) maxUphill = grade;
        if (grade < 0 && (maxDownhill === undefined || -grade > maxDownhill)) maxDownhill = -grade;
      }
    };

    for (const point of segment.points) {
      const distance = point.distanceFromPreviousMeters;
      const elevation = point.elevationFromPreviousMeters;
      if (!Number.isFinite(distance) || distance <= 0) continue;
      if (!Number.isFinite(elevation)) {
        evaluateContiguousEdges(edges);
        edges = [];
        continue;
      }
      edges.push({distance, elevation: elevation!});
    }
    evaluateContiguousEdges(edges);
  }

  return {uphill: maxUphill, downhill: maxDownhill};
}

function scoreBand(value: number, thresholds: readonly [number, number, number]): number {
  if (value < thresholds[0]) return 0;
  if (value < thresholds[1]) return 1;
  if (value < thresholds[2]) return 2;
  return 3;
}

/**
 * Difficulty is an estimate, not a safety or passability guarantee.
 * Motor vehicles and water activities are deliberately not graded from
 * land elevation: they need surface/access or river/flow/obstacle data.
 */
export function evaluateRouteDifficulty(
  activity: TrailActivity | undefined,
  input: RouteDifficultyInput,
): RouteDifficultyAssessment | undefined {
  if (!activity) return undefined;

  const edges = collectElevationEdges(input.segments);
  const computedDistance = edges.reduce((sum, edge) => sum + edge.distance, 0);
  const distanceMeters = Number.isFinite(input.distanceMeters) && input.distanceMeters > 0
    ? input.distanceMeters
    : computedDistance;
  const distanceKm = distanceMeters / 1000;

  const computedAscent = edges.reduce((sum, edge) => sum + Math.max(0, edge.elevation), 0);
  const computedDescent = edges.reduce((sum, edge) => sum + Math.max(0, -edge.elevation), 0);
  const hasElevation = edges.length > 0;
  const ascentMeters = input.ascentMeters !== undefined && Number.isFinite(input.ascentMeters)
    ? input.ascentMeters : hasElevation ? computedAscent : undefined;
  const descentMeters = input.descentMeters !== undefined && Number.isFinite(input.descentMeters)
    ? input.descentMeters : hasElevation ? computedDescent : undefined;
  const grades = calculateMaxGrades(input.segments);
  const ascentPerKm = ascentMeters !== undefined && distanceKm > 0 ? ascentMeters / distanceKm : undefined;
  const descentPerKm = descentMeters !== undefined && distanceKm > 0 ? descentMeters / distanceKm : undefined;

  const base = {
    distanceKm,
    ascentMeters,
    descentMeters,
    ascentPerKm,
    descentPerKm,
    maxUphillGradePercent: grades.uphill,
    maxDownhillGradePercent: grades.downhill,
    partial: !hasElevation,
  };

  if (WATER_ACTIVITIES.has(activity)) {
    return {...base, level: 'not_assessed', explanation: 'water'};
  }
  if (VEHICLE_ACTIVITIES.has(activity)) {
    return {...base, level: 'not_assessed', explanation: 'vehicle'};
  }
  if (activity === TrailActivity.SKIING || activity === TrailActivity.SNOWSHOEING ||
      activity === TrailActivity.HORSEBACK_RIDING || activity === TrailActivity.VIA_FERRATA ||
      activity === TrailActivity.ROCK_CLIMBING) {
    return {...base, level: 'not_assessed', explanation: 'technical'};
  }
  if (!FOOT_ACTIVITIES.has(activity) && !BIKE_ACTIVITIES.has(activity)) {
    return {...base, level: 'not_assessed', explanation: 'missing_data'};
  }
  if (distanceKm <= 0) {
    return {...base, level: 'not_assessed', explanation: 'missing_data'};
  }

  let score = 0;
  if (FOOT_ACTIVITIES.has(activity)) {
    const distanceThresholds: readonly [number, number, number] =
      activity === TrailActivity.RUNNING || activity === TrailActivity.TRAIL_RUNNING
        ? [5, 12, 22] : [4, 8, 18];
    score += scoreBand(distanceKm, distanceThresholds);
    if (ascentPerKm !== undefined) score += scoreBand(ascentPerKm, [10, 25, 50]);
    if (descentPerKm !== undefined) score += Math.round(scoreBand(descentPerKm, [15, 35, 65]) * 0.5);
    if (grades.uphill !== undefined) score += scoreBand(grades.uphill, [8, 12, 18]);
    if (grades.downhill !== undefined) score += Math.round(scoreBand(grades.downhill, [10, 15, 22]) * 0.5);
  } else {
    const isMountainBike = activity === TrailActivity.MOUNTAIN_BIKING;
    const distanceThresholds: readonly [number, number, number] =
      isMountainBike ? [15, 35, 60] : [20, 50, 90];
    const ascentThresholds: readonly [number, number, number] =
      isMountainBike ? [8, 20, 40] : [5, 12, 25];
    const uphillGradeThresholds: readonly [number, number, number] =
      isMountainBike ? [10, 15, 22] : [6, 9, 13];
    score += scoreBand(distanceKm, distanceThresholds);
    if (ascentPerKm !== undefined) score += scoreBand(ascentPerKm, ascentThresholds);
    if (descentPerKm !== undefined) score += Math.round(scoreBand(descentPerKm, ascentThresholds) * 0.5);
    if (grades.uphill !== undefined) score += scoreBand(grades.uphill, uphillGradeThresholds);
    if (grades.downhill !== undefined) score += Math.round(scoreBand(grades.downhill, [8, 12, 18]) * 0.5);
  }

  let level: RouteDifficultyLevel = score <= 2 ? 'easy'
    : score <= 4 ? 'moderate'
      : score <= 7 ? 'difficult' : 'very_difficult';

  // Missing elevation must never produce a reassuring "easy" result.
  // The caller still receives the partial flag and can explain the missing data.
  if (!hasElevation && level === 'easy') level = 'moderate';

  return {...base, level, score, explanation: 'land'};
}
