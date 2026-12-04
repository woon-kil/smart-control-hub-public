package com.sch.poc02.geo;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Distinguish null (unset) from explicit 0.0; reject out-of-range values. */
public final class GeoValidation {
  private GeoValidation() {}

  public static boolean hasCoordinates(Double lat, Double lon) {
    return lat != null && lon != null;
  }

  public static void validateOptional(Double lat, Double lon) {
    if (lat == null && lon == null) {
      return;
    }
    if (lat == null || lon == null) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "latitude and longitude must both be set or both null");
    }
    if (lat < -90.0 || lat > 90.0) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "latitude out of range");
    }
    if (lon < -180.0 || lon > 180.0) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "longitude out of range");
    }
  }
}
