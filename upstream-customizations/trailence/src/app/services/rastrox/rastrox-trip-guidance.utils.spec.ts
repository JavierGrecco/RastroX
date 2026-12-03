import {buildOpenRouteServiceTurnHints, buildOsrmTurnHints} from './rastrox-trip-guidance.utils';

describe('RastroX trip turn-by-turn hint conversion', () => {
  it('maps ORS step way-points to the matching route vertices', () => {
    const hints = buildOpenRouteServiceTurnHints([{steps: [
      {type: 0, way_points: [2, 3], instruction: 'Turn left', distance: 120},
      {type: 7, way_points: [4, 5], instruction: 'Enter roundabout', exit_number: 2},
      {type: 99, way_points: [5, 6]},
    ]}], [
      [-54.5, -27.0], [-54.4, -27.1], [-54.3, -27.2],
      [-54.2, -27.3], [-54.1, -27.4], [-54.0, -27.5],
    ]);
    expect(hints.length).toBe(2);
    expect(hints[0]).toEqual(jasmine.objectContaining({latitude: -27.2, longitude: -54.3, command: 'TL', trackIndex: 2, distanceToNextMeters: 120}));
    expect(hints[1]).toEqual(jasmine.objectContaining({latitude: -27.4, longitude: -54.1, command: 'RNDB', exitNumber: 2, trackIndex: 4}));
  });
  it('rejects invalid ORS geometry references', () => {
    expect(buildOpenRouteServiceTurnHints([{steps: [
      {type: 1, way_points: [9, 10]}, {type: 1, way_points: [0, 1]},
    ]}], [[999, 999], [-54.4, -27.1]])).toEqual([]);
  });
  it('converts OSRM turn, sharp-turn and roundabout maneuvers', () => {
    const hints = buildOsrmTurnHints([{steps: [
      {maneuver: {type: 'turn', modifier: 'right', location: [-54.4, -27.1]}, distance: 80, name: 'Ruta 12'},
      {maneuver: {type: 'turn', modifier: 'sharp left', location: [-54.3, -27.2]}},
      {maneuver: {type: 'roundabout', modifier: 'right', exit: 3, location: [-54.2, -27.3]}},
      {maneuver: {type: 'arrive', location: [-54.1, -27.4]}},
    ]}]);
    expect(hints.length).toBe(3);
    expect(hints.map(hint => hint.command)).toEqual(['TR', 'TSHL', 'RNDB']);
    expect(hints[2].exitNumber).toBe(3);
    expect(hints[0].trackIndex).toBe(-1);
    expect(hints[0].latitude).toBe(-27.1);
  });
});
