import { apiGet } from "./api";

export interface LocationSuggestion {
  description?: string;
  mainText?: string;
  secondaryText?: string;
  placeId?: string;
  latitude?: number;
  longitude?: number;
}

export interface GeoCoordinates {
  latitude: number;
  longitude: number;
}

/** GET /locations/suggestions?q= — address autocomplete (min 2 chars). */
export async function searchLocations(
  query: string,
  opts?: { latitude?: number; longitude?: number },
): Promise<LocationSuggestion[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const params = new URLSearchParams({ q });
  if (opts?.latitude != null) params.set("latitude", String(opts.latitude));
  if (opts?.longitude != null) params.set("longitude", String(opts.longitude));
  try {
    return await apiGet<LocationSuggestion[]>(`/locations/suggestions?${params.toString()}`, {
      skipAuth: true,
    });
  } catch {
    return [];
  }
}

/** GET /locations/approximate — IP-based approximate location (503 if unavailable). */
export async function getApproximateLocation(): Promise<GeoCoordinates | null> {
  try {
    return await apiGet<GeoCoordinates>("/locations/approximate", { skipAuth: true });
  } catch {
    return null;
  }
}

/**
 * Detect device location: browser Geolocation API first, then backend approximate
 * location as a fallback when the user denies permission or GPS is unavailable.
 */
export async function detectLocation(): Promise<GeoCoordinates | null> {
  if (typeof navigator !== "undefined" && navigator.geolocation) {
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 12_000,
          maximumAge: 60_000,
        });
      });
      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
    } catch {
      // fall through to approximate API
    }
  }
  return getApproximateLocation();
}
