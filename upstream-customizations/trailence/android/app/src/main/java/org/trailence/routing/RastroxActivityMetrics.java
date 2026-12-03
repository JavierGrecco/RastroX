package org.trailence.routing;

import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.Locale;

/** Activity-specific GPS plausibility limits and human-readable measurement units. */
final class RastroxActivityMetrics {
  enum Type {
    WALKING("walking", 6.0, 1000.0),
    CYCLING("cycling", 25.0, 5000.0),
    KAYAK("kayak", 8.0, 1000.0),
    DRIVING("driving", 65.0, 10000.0);

    final String id;
    final double maximumSpeedMetersPerSecond;
    final double splitDistanceMeters;

    Type(String id, double maximumSpeedMetersPerSecond, double splitDistanceMeters) {
      this.id = id;
      this.maximumSpeedMetersPerSecond = maximumSpeedMetersPerSecond;
      this.splitDistanceMeters = splitDistanceMeters;
    }
  }

  private RastroxActivityMetrics() {}

  static Type from(String value) {
    if (value == null) return Type.WALKING;
    for (Type type : Type.values()) if (type.id.equalsIgnoreCase(value.trim())) return type;
    return Type.WALKING;
  }

  static boolean isPlausibleInterval(Type type, double distanceMeters, double elapsedSeconds,
                                     double accuracyMeters) {
    if (!Double.isFinite(distanceMeters) || distanceMeters < 0 ||
        !Double.isFinite(elapsedSeconds) || elapsedSeconds <= 0 || elapsedSeconds > 30) return false;
    if (distanceMeters < 2.0) return false;
    double accuracyAllowance = Double.isFinite(accuracyMeters)
      ? Math.max(4.0, Math.min(12.0, accuracyMeters * 0.15)) : 6.0;
    return distanceMeters <= type.maximumSpeedMetersPerSecond * elapsedSeconds + accuracyAllowance;
  }

  static String label(Type type) {
    switch (type) {
      case WALKING: return "Caminata";
      case CYCLING: return "Bicicleta";
      case KAYAK: return "Kayak";
      case DRIVING: return "Auto";
      default: return "Actividad";
    }
  }

  static String measurement(Type type, double speedMetersPerSecond) {
    if (!Double.isFinite(speedMetersPerSecond) || speedMetersPerSecond <= 0.2) return "sin velocidad estable";
    switch (type) {
      case WALKING:
        long secondsPerKm = Math.round(1000.0 / speedMetersPerSecond);
        return "ritmo " + (secondsPerKm / 60) + ":" + twoDigits(secondsPerKm % 60) + " min/km";
      case KAYAK:
        return "velocidad " + decimal(speedMetersPerSecond * 1.943844) + " nudos";
      case CYCLING:
      case DRIVING:
      default:
        return "velocidad " + decimal(speedMetersPerSecond * 3.6) + " km/h";
    }
  }

  static String twoDigits(long value) {
    return value < 10 ? "0" + value : String.valueOf(value);
  }

  static String decimal(double value) {
    DecimalFormatSymbols symbols = new DecimalFormatSymbols(new Locale("es", "AR"));
    return new DecimalFormat("0.0", symbols).format(value);
  }
}
