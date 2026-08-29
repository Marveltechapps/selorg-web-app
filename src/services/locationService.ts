import { LOCATION_DETECT_MS } from "@/lib/constants";

/** Simulated device-location detection delay. */
export function detectLocation(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, LOCATION_DETECT_MS));
}
