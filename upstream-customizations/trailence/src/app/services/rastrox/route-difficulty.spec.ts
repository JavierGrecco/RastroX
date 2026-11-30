import { TrailActivity } from '@trailence/model/dto/trail-activity';
import { evaluateRouteDifficulty, RouteDifficultySegment } from './route-difficulty';

function sampleSegment(elevations: number[], distances: number[] = elevations.slice(1).map(() => 10)): RouteDifficultySegment {
  return {
    points: elevations.map((elevation, index) => ({
      distanceFromPreviousMeters: index === 0 ? 0 : distances[index - 1] ?? 10,
      elevationFromPreviousMeters: index === 0 ? undefined : elevation - elevations[index - 1],
    })),
  };
}

describe('evaluateRouteDifficulty', () => {
  it('grades a short flat walk as easy', () => {
    const assessment = evaluateRouteDifficulty(TrailActivity.WALKING, {
      distanceMeters: 3000,
      ascentMeters: 10,
      descentMeters: 10,
      segments: [sampleSegment([100, 100, 100, 100])],
    });
    expect(assessment?.level).toBe('easy');
  });

  it('uses cumulative climb and sustained grades for hiking difficulty', () => {
    const assessment = evaluateRouteDifficulty(TrailActivity.HIKING, {
      distanceMeters: 8000,
      ascentMeters: 900,
      descentMeters: 700,
      segments: [sampleSegment([100, 106, 112, 118, 124, 130, 136, 142])],
    });
    expect(assessment?.ascentPerKm).toBeCloseTo(112.5, 1);
    expect(assessment?.maxUphillGradePercent).toBeGreaterThan(10);
    expect(assessment?.level).toBe('very_difficult');
  });

  it('does not bridge missing elevation samples when measuring sustained grade', () => {
    const assessment = evaluateRouteDifficulty(TrailActivity.HIKING, {
      distanceMeters: 90,
      ascentMeters: 30,
      descentMeters: 0,
      segments: [{
        points: [
          {distanceFromPreviousMeters: 0},
          {distanceFromPreviousMeters: 15, elevationFromPreviousMeters: 15},
          {distanceFromPreviousMeters: 15, elevationFromPreviousMeters: undefined},
          {distanceFromPreviousMeters: 15, elevationFromPreviousMeters: 15},
        ],
      }],
    });
    expect(assessment?.maxUphillGradePercent).toBeUndefined();
  });

  it('measures a sustained gradient on a contiguous segment', () => {
    const assessment = evaluateRouteDifficulty(TrailActivity.HIKING, {
      distanceMeters: 60,
      segments: [sampleSegment([100, 106, 112, 118, 124, 130, 136])],
    });
    expect(assessment?.maxUphillGradePercent).toBeCloseTo(60, 1);
  });

  it('uses a different profile for road cycling and mountain biking', () => {
    const input = {
      distanceMeters: 30000,
      ascentMeters: 1050,
      descentMeters: 1050,
      segments: [sampleSegment([100, 100.6, 101.2, 101.8, 102.4])],
    };
    const road = evaluateRouteDifficulty(TrailActivity.ROAD_BIKING, input);
    const mountain = evaluateRouteDifficulty(TrailActivity.MOUNTAIN_BIKING, input);
    expect(road?.level).toBe('difficult');
    expect(mountain?.level).toBe('moderate');
  });

  it('marks distance-only routes as partial estimates', () => {
    const assessment = evaluateRouteDifficulty(TrailActivity.WALKING, {
      distanceMeters: 9000,
      segments: [{points: [{distanceFromPreviousMeters: 0}, {distanceFromPreviousMeters: 9000}]}],
    });
    expect(assessment?.partial).toBeTrue();
    expect(assessment?.level).toBe('moderate');
  });

  it('does not infer vehicle difficulty from elevation alone', () => {
    const assessment = evaluateRouteDifficulty(TrailActivity.FOUR_WHEEL_DRIVE, {
      distanceMeters: 20000,
      ascentMeters: 900,
      descentMeters: 900,
      segments: [sampleSegment([100, 115, 130, 145])],
    });
    expect(assessment?.level).toBe('not_assessed');
    expect(assessment?.explanation).toBe('vehicle');
  });

  it('does not infer kayaking or fishing difficulty from land elevation', () => {
    for (const activity of [TrailActivity.KAYAK, TrailActivity.FISHING, TrailActivity.BOAT]) {
      const assessment = evaluateRouteDifficulty(activity, {
        distanceMeters: 10000,
        ascentMeters: 100,
        descentMeters: 100,
        segments: [sampleSegment([100, 105, 110])],
      });
      expect(assessment?.level).toBe('not_assessed');
      expect(assessment?.explanation).toBe('water');
    }
  });

  it('does not grade technical activities from distance and elevation alone', () => {
    const assessment = evaluateRouteDifficulty(TrailActivity.VIA_FERRATA, {
      distanceMeters: 5000,
      ascentMeters: 300,
      descentMeters: 100,
      segments: [],
    });
    expect(assessment?.level).toBe('not_assessed');
    expect(assessment?.explanation).toBe('technical');
  });

  it('never grades missing activity metadata', () => {
    expect(evaluateRouteDifficulty(undefined, {
      distanceMeters: 1000,
      segments: [],
    })).toBeUndefined();
  });
});
