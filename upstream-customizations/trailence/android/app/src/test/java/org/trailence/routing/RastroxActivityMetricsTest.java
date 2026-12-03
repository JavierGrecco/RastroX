package org.trailence.routing;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class RastroxActivityMetricsTest {
  @Test
  public void parsesKnownActivityProfilesAndDefaultsSafely() {
    assertEquals(RastroxActivityMetrics.Type.WALKING, RastroxActivityMetrics.from(null));
    assertEquals(RastroxActivityMetrics.Type.CYCLING, RastroxActivityMetrics.from("cycling"));
    assertEquals(RastroxActivityMetrics.Type.KAYAK, RastroxActivityMetrics.from("kayak"));
    assertEquals(RastroxActivityMetrics.Type.DRIVING, RastroxActivityMetrics.from("driving"));
    assertEquals(RastroxActivityMetrics.Type.WALKING, RastroxActivityMetrics.from("unknown"));
  }

  @Test
  public void appliesDifferentPlausibleSpeedLimitsByActivity() {
    assertTrue(RastroxActivityMetrics.isPlausibleInterval(
      RastroxActivityMetrics.Type.WALKING, 4, 1, 5
    ));
    assertFalse(RastroxActivityMetrics.isPlausibleInterval(
      RastroxActivityMetrics.Type.WALKING, 25, 1, 5
    ));
    assertTrue(RastroxActivityMetrics.isPlausibleInterval(
      RastroxActivityMetrics.Type.CYCLING, 25, 1, 5
    ));
    assertTrue(RastroxActivityMetrics.isPlausibleInterval(
      RastroxActivityMetrics.Type.KAYAK, 10, 1, 5
    ));
    assertTrue(RastroxActivityMetrics.isPlausibleInterval(
      RastroxActivityMetrics.Type.DRIVING, 50, 1, 5
    ));
  }

  @Test
  public void rejectsLongGpsGapsAndImpossibleJumps() {
    assertFalse(RastroxActivityMetrics.isPlausibleInterval(
      RastroxActivityMetrics.Type.DRIVING, 800, 60, 5
    ));
    assertFalse(RastroxActivityMetrics.isPlausibleInterval(
      RastroxActivityMetrics.Type.CYCLING, 1000, 10, 5
    ));
    assertFalse(RastroxActivityMetrics.isPlausibleInterval(
      RastroxActivityMetrics.Type.WALKING, 1, 1, 5
    ));
  }

  @Test
  public void formatsActivityMeasurementsInModeAppropriateUnits() {
    assertEquals("ritmo 5:00 min/km",
      RastroxActivityMetrics.measurement(RastroxActivityMetrics.Type.WALKING, 3.333333));
    assertEquals("velocidad 18,0 km/h",
      RastroxActivityMetrics.measurement(RastroxActivityMetrics.Type.CYCLING, 5.0));
    assertEquals("velocidad 1,9 nudos",
      RastroxActivityMetrics.measurement(RastroxActivityMetrics.Type.KAYAK, 1.0));
    assertEquals("velocidad 72,0 km/h",
      RastroxActivityMetrics.measurement(RastroxActivityMetrics.Type.DRIVING, 20.0));
  }
}
