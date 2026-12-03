package org.trailence.routing;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import java.util.Arrays;
import java.util.Collections;

import org.junit.Test;

public class RastroxNavigationEngineTest {
  @Test
  public void projectsGpsPositionOntoTrackAndCalculatesProgress() {
    RastroxNavigationEngine.Route route = RastroxNavigationEngine.create(Collections.singletonList(
      Arrays.asList(
        new RastroxNavigationEngine.Point(-27.0, -55.0),
        new RastroxNavigationEngine.Point(-27.0, -54.99)
      )
    ));

    RastroxNavigationEngine.Guidance guidance = RastroxNavigationEngine.evaluate(
      route, new RastroxNavigationEngine.Point(-27.0, -54.995)
    );

    assertNotNull(guidance);
    assertTrue(guidance.distanceFromRouteMeters < 2.0);
    assertTrue(guidance.progress > 0.45 && guidance.progress < 0.55);
    assertTrue(guidance.distanceRemainingMeters > 450 && guidance.distanceRemainingMeters < 550);
  }

  @Test
  public void keepsSeparatedGpxSegmentsDisconnected() {
    RastroxNavigationEngine.Route route = RastroxNavigationEngine.create(Arrays.asList(
      Arrays.asList(
        new RastroxNavigationEngine.Point(-27.0, -55.0),
        new RastroxNavigationEngine.Point(-27.0, -54.999)
      ),
      Arrays.asList(
        new RastroxNavigationEngine.Point(-27.0, -54.99),
        new RastroxNavigationEngine.Point(-27.0, -54.989)
      )
    ));

    assertTrue("Segment gaps must not be counted as route distance", route.totalDistanceMeters < 250);
    assertEquals(2, route.segments.size());
  }

  @Test
  public void derivesLatinSpanishTurnCueFromRouteGeometry() {
    RastroxNavigationEngine.Route route = RastroxNavigationEngine.create(Collections.singletonList(
      Arrays.asList(
        new RastroxNavigationEngine.Point(-27.0, -55.0),
        new RastroxNavigationEngine.Point(-27.0, -54.999),
        new RastroxNavigationEngine.Point(-26.999, -54.999)
      )
    ));

    assertEquals(1, route.cues.size());
    assertEquals("a la izquierda", route.cues.get(0).direction);
    assertTrue(route.cues.get(0).distanceFromStartMeters > 90);
    assertTrue(route.cues.get(0).distanceFromStartMeters < 120);
  }

  @Test
  public void usesBRouterRoundaboutExitInstructions() {
    RastroxNavigationEngine.Route route = RastroxNavigationEngine.create(
      Collections.singletonList(Arrays.asList(
        new RastroxNavigationEngine.Point(-27.0, -55.0),
        new RastroxNavigationEngine.Point(-27.0, -54.999)
      )),
      Collections.singletonList(new RastroxNavigationEngine.Instruction(
        -27.0, -54.9995, "RNDB2", 2
      ))
    );

    assertEquals(1, route.cues.size());
    assertEquals("en la rotonda, tomá la segunda salida", route.cues.get(0).instruction);
  }

  @Test
  public void ignoresBRouterHintsFarAwayFromRoute() {
    RastroxNavigationEngine.Route route = RastroxNavigationEngine.create(
      Collections.singletonList(Arrays.asList(
        new RastroxNavigationEngine.Point(-27.0, -55.0),
        new RastroxNavigationEngine.Point(-27.0, -54.999)
      )),
      Collections.singletonList(new RastroxNavigationEngine.Instruction(
        -26.99, -54.9995, "TR", 0
      ))
    );

    assertTrue(route.cues.isEmpty());
  }

  @Test
  public void anchorsBRouterHintToTrackIndexWhenCoordinatesRepeat() {
    RastroxNavigationEngine.Route route = RastroxNavigationEngine.create(
      Collections.singletonList(Arrays.asList(
        new RastroxNavigationEngine.Point(-27.0, -55.0),
        new RastroxNavigationEngine.Point(-27.0, -54.999),
        new RastroxNavigationEngine.Point(-27.001, -54.999),
        new RastroxNavigationEngine.Point(-27.001, -55.0),
        new RastroxNavigationEngine.Point(-27.0, -55.0),
        new RastroxNavigationEngine.Point(-27.0, -54.999)
      )),
      Collections.singletonList(new RastroxNavigationEngine.Instruction(
        -27.0, -55.0, "TR", 0, 4, 92.0, 80.0, "Turn right"
      ))
    );

    assertEquals(1, route.cues.size());
    assertEquals(4, route.cues.get(0).pointIndex);
    assertEquals(92.0, route.cues.get(0).angle, 0.001);
    assertEquals(80.0, route.cues.get(0).distanceToNextMeters, 0.001);
    assertEquals("Turn right", route.cues.get(0).sourceMessage);
    assertTrue("The cue must use the second visit to the repeated coordinate",
      route.cues.get(0).distanceFromStartMeters > 400.0);
  }

  @Test
  public void keepsGpsProgressOnTheCurrentOccurrenceAtRepeatedCoordinates() {
    RastroxNavigationEngine.Route route = RastroxNavigationEngine.create(Collections.singletonList(Arrays.asList(
      new RastroxNavigationEngine.Point(-27.0, -55.0),
      new RastroxNavigationEngine.Point(-27.0, -54.999),
      new RastroxNavigationEngine.Point(-27.001, -54.999),
      new RastroxNavigationEngine.Point(-27.001, -55.0),
      new RastroxNavigationEngine.Point(-27.0, -55.0),
      new RastroxNavigationEngine.Point(-27.0, -54.999)
    )));
    RastroxNavigationEngine.Point repeatedCoordinate = new RastroxNavigationEngine.Point(-27.0, -55.0);

    RastroxNavigationEngine.Guidance guidance = RastroxNavigationEngine.evaluate(
      route, repeatedCoordinate, 380.0, 100.0
    );

    assertNotNull(guidance);
    assertTrue("GPS progress must not snap back to the first occurrence",
      guidance.distanceAlongRouteMeters > 400.0);
    assertTrue(guidance.distanceFromRouteMeters < 2.0);
  }

  @Test
  public void boundsGpsProgressToThePlausibleForwardWindow() {
    RastroxNavigationEngine.Route route = RastroxNavigationEngine.create(Collections.singletonList(Arrays.asList(
      new RastroxNavigationEngine.Point(-27.0, -55.0),
      new RastroxNavigationEngine.Point(-27.0, -54.999),
      new RastroxNavigationEngine.Point(-27.0, -54.998),
      new RastroxNavigationEngine.Point(-27.0, -54.997)
    )));
    RastroxNavigationEngine.Guidance guidance = RastroxNavigationEngine.evaluate(
      route, new RastroxNavigationEngine.Point(-27.0, -54.997), 80.0, 50.0
    );

    assertNotNull(guidance);
    assertTrue("A single fix must not jump several hundred meters forward",
      guidance.distanceAlongRouteMeters <= 130.1);
    assertTrue("A GPS jump outside the plausible window must not trigger a turn cue",
      !guidance.progressWindowMatched);
  }

  @Test
  public void firstGpsFixWithinStartWindowCanMatchTheSuppliedCourse() {
    RastroxNavigationEngine.Route route = RastroxNavigationEngine.create(Collections.singletonList(Arrays.asList(
      new RastroxNavigationEngine.Point(-27.0, -55.0),
      new RastroxNavigationEngine.Point(-27.0, -54.999),
      new RastroxNavigationEngine.Point(-27.0, -54.998),
      new RastroxNavigationEngine.Point(-27.0, -54.997),
      new RastroxNavigationEngine.Point(-27.0, -54.996),
      new RastroxNavigationEngine.Point(-27.0, -54.995)
    )));
    RastroxNavigationEngine.Guidance guidance = RastroxNavigationEngine.evaluate(
      route, new RastroxNavigationEngine.Point(-27.0, -54.997), 0.0, 300.0
    );

    assertNotNull(guidance);
    assertTrue("A fix within the first 300 meters should match the start window",
      guidance.progressWindowMatched);
    assertTrue(guidance.distanceAlongRouteMeters <= 300.1);
  }

  @Test
  public void firstGpsFixMustStayNearTheStartOfTheSuppliedCourse() {
    RastroxNavigationEngine.Route route = RastroxNavigationEngine.create(Collections.singletonList(Arrays.asList(
      new RastroxNavigationEngine.Point(-27.0, -55.0),
      new RastroxNavigationEngine.Point(-27.0, -54.999),
      new RastroxNavigationEngine.Point(-27.0, -54.998),
      new RastroxNavigationEngine.Point(-27.0, -54.997),
      new RastroxNavigationEngine.Point(-27.0, -54.996),
      new RastroxNavigationEngine.Point(-27.0, -54.995)
    )));
    RastroxNavigationEngine.Guidance guidance = RastroxNavigationEngine.evaluate(
      route, new RastroxNavigationEngine.Point(-27.0, -54.996), 0.0, 300.0
    );

    assertNotNull(guidance);
    assertTrue("A replay beyond the first 300 meters should not jump to a middle section",
      !guidance.progressWindowMatched);
    assertTrue("The reported progress remains clamped near the start",
      guidance.distanceAlongRouteMeters <= 300.1);
  }

  @Test
  public void detectsAnOffRoutePosition() {
    RastroxNavigationEngine.Route route = RastroxNavigationEngine.create(Collections.singletonList(
      Arrays.asList(
        new RastroxNavigationEngine.Point(-27.0, -55.0),
        new RastroxNavigationEngine.Point(-27.0, -54.99)
      )
    ));

    RastroxNavigationEngine.Guidance guidance = RastroxNavigationEngine.evaluate(
      route, new RastroxNavigationEngine.Point(-26.99, -54.995)
    );

    assertNotNull(guidance);
    assertTrue(guidance.distanceFromRouteMeters > 900);
  }
}
