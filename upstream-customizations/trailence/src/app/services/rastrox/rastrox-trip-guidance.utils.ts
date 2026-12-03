import {mapOpenRouteServiceTurnType} from './rastrox-road-reroute.utils';

export interface RastroxTripTurnHint {
  latitude: number;
  longitude: number;
  command: string;
  exitNumber: number;
  message?: string;
  distanceToNextMeters?: number;
  trackIndex?: number;
  angle?: number;
}
function record(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
}
function finitePair(value: unknown): [number, number] | undefined {
  if (!Array.isArray(value) || value.length < 2) return undefined;
  const first = Number(value[0]), second = Number(value[1]);
  return Number.isFinite(first) && Number.isFinite(second) ? [first, second] : undefined;
}
export function buildOpenRouteServiceTurnHints(segments: unknown, coordinates: number[][]): RastroxTripTurnHint[] {
  if (!Array.isArray(segments) || !Array.isArray(coordinates)) return [];
  const hints: RastroxTripTurnHint[] = [];
  for (const segmentValue of segments) {
    const steps = record(segmentValue)?.['steps'];
    if (!Array.isArray(steps)) continue;
    for (const stepValue of steps) {
      const step = record(stepValue);
      if (!step) continue;
      const command = mapOpenRouteServiceTurnType(step['type']);
      if (!command) continue;
      const wayPoints = step['way_points'];
      const trackIndex = Array.isArray(wayPoints) ? Number(wayPoints[0]) : -1;
      if (!Number.isInteger(trackIndex) || trackIndex < 0 || trackIndex >= coordinates.length) continue;
      const point = finitePair(coordinates[trackIndex]);
      if (!point || point[0] < -180 || point[0] > 180 || point[1] < -90 || point[1] > 90) continue;
      const exitNumber = Number(step['exit_number'] ?? 0), distance = Number(step['distance'] ?? 0);
      hints.push({
        latitude: point[1], longitude: point[0], command,
        exitNumber: Number.isInteger(exitNumber) && exitNumber > 0 ? exitNumber : 0,
        message: typeof step['instruction'] === 'string' ? step['instruction'].slice(0, 240) : undefined,
        distanceToNextMeters: Number.isFinite(distance) ? Math.max(0, distance) : 0,
        trackIndex,
      });
    }
  }
  return hints;
}
function osrmCommand(type: string, modifier: string): string | undefined {
  if (type === 'roundabout' || type === 'rotary') return 'RNDB';
  const commands: Record<string, string> = {
    left: 'TL', 'slight left': 'TSLL', 'sharp left': 'TSHL',
    right: 'TR', 'slight right': 'TSLR', 'sharp right': 'TSHR',
    uturn: 'TU', 'u-turn': 'TU', straight: 'C',
  };
  if (!['turn', 'new name', 'continue', 'merge', 'fork', 'on ramp', 'off ramp', 'end of road'].includes(type)) return undefined;
  return commands[modifier];
}
export function buildOsrmTurnHints(legs: unknown): RastroxTripTurnHint[] {
  if (!Array.isArray(legs)) return [];
  const hints: RastroxTripTurnHint[] = [];
  for (const legValue of legs) {
    const steps = record(legValue)?.['steps'];
    if (!Array.isArray(steps)) continue;
    for (const stepValue of steps) {
      const step = record(stepValue), maneuver = record(step?.['maneuver']);
      const location = finitePair(maneuver?.['location']);
      if (!step || !maneuver || !location) continue;
      const longitude = location[0], latitude = location[1];
      if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) continue;
      const command = osrmCommand(String(maneuver['type'] ?? ''), String(maneuver['modifier'] ?? ''));
      if (!command) continue;
      const exitNumber = Number(maneuver['exit'] ?? 0), distance = Number(step['distance'] ?? 0);
      hints.push({
        latitude, longitude, command,
        exitNumber: Number.isInteger(exitNumber) && exitNumber > 0 ? exitNumber : 0,
        message: typeof step['name'] === 'string' ? step['name'].slice(0, 240) : undefined,
        distanceToNextMeters: Number.isFinite(distance) ? Math.max(0, distance) : 0,
        trackIndex: -1,
      });
    }
  }
  return hints;
}
