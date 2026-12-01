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
