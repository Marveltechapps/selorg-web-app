"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export interface MapCoord {
  latitude: number;
  longitude: number;
}

type LatLng = { lat: number; lng: number };

type GoogleMap = {
  fitBounds: (bounds: { extend: (point: LatLng) => void }, padding: number) => void;
  setCenter: (point: LatLng) => void;
  setZoom: (zoom: number) => void;
};

type GooglePolyline = {
  setMap: (map: GoogleMap | null) => void;
  setPath: (path: LatLng[]) => void;
  set: (key: string, value: unknown) => void;
};

type MapPin = {
  setMap: (map: GoogleMap | null) => void;
  setPosition: (point: LatLng) => void;
  draw: () => void;
};

type DirectionsResult = {
  routes?: Array<{
    overview_path?: Array<{ lat: () => number; lng: () => number }>;
  }>;
};

type GoogleMapsApi = {
  Map: new (el: HTMLElement, opts: Record<string, unknown>) => GoogleMap;
  Polyline: new (opts: Record<string, unknown>) => GooglePolyline;
  LatLng: new (lat: number, lng: number) => unknown;
  LatLngBounds: new () => { extend: (point: LatLng) => void };
  DirectionsService: new () => {
    route: (
      request: { origin: LatLng; destination: LatLng; travelMode: string },
      callback: (result: DirectionsResult | null, status: string) => void,
    ) => void;
  };
  TravelMode: { DRIVING: string };
  OverlayView: new () => {
    setMap: (map: GoogleMap | null) => void;
    getPanes: () => { overlayMouseTarget: HTMLElement } | null;
    getProjection: () => {
      fromLatLngToDivPixel: (latLng: unknown) => { x: number; y: number } | null;
    } | null;
    onAdd: () => void;
    draw: () => void;
    onRemove: () => void;
  };
};

declare global {
  interface Window {
    google?: { maps: GoogleMapsApi };
  }
}

const MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

let mapsLoader: Promise<void> | null = null;

function loadGoogleMaps(key: string): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.google?.maps) return Promise.resolve();
  if (mapsLoader) return mapsLoader;
  mapsLoader = new Promise((resolve, reject) => {
    const callback = `__selorgMapsReady`;
    const win = window as Window & { __selorgMapsReady?: () => void };
    win.__selorgMapsReady = () => {
      win.__selorgMapsReady = undefined;
      resolve();
    };
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&loading=async&callback=${callback}`;
    script.async = true;
    script.onerror = () => {
      mapsLoader = null;
      reject(new Error("Google Maps failed to load"));
    };
    document.head.appendChild(script);
  });
  return mapsLoader;
}

function coord(point?: MapCoord | null): string | null {
  if (!point) return null;
  if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) return null;
  return `${point.latitude.toFixed(5)},${point.longitude.toFixed(5)}`;
}

function latLng(point?: MapCoord | null): LatLng | null {
  if (!point || !Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) return null;
  return { lat: point.latitude, lng: point.longitude };
}

function embedFor(destination?: MapCoord | null, store?: MapCoord | null, rider?: MapCoord | null, query?: string) {
  const dest = coord(destination);
  const origin = coord(store) ?? coord(rider);
  const place = dest ?? origin;
  const search = query?.trim();

  if (origin && dest && origin !== dest) {
    return {
      embedSrc: `https://maps.google.com/maps?saddr=${origin}&daddr=${dest}&output=embed`,
      openHref: `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=driving`,
      caption: rider ? "Rider route on Google Maps" : "Store to your address on Google Maps",
    };
  }
  if (place) {
    return {
      embedSrc: `https://maps.google.com/maps?q=${place}&z=16&output=embed`,
      openHref: `https://www.google.com/maps/search/?api=1&query=${place}`,
      caption: "Delivery location on Google Maps",
    };
  }
  if (search) {
    const q = encodeURIComponent(search);
    return {
      embedSrc: `https://maps.google.com/maps?q=${q}&z=15&output=embed`,
      openHref: `https://www.google.com/maps/search/?api=1&query=${q}`,
      caption: "Delivery location on Google Maps",
    };
  }
  return {
    embedSrc: "https://maps.google.com/maps?q=Bengaluru&z=12&output=embed",
    openHref: "https://www.google.com/maps/search/?api=1&query=Bengaluru",
    caption: "Google Maps",
  };
}

/**
 * Live Google Map for delivery tracking. Uses the Maps JavaScript API when
 * NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set, and Google's map embed otherwise.
 */
const STORE_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8V6.5A3 3 0 0 1 12 3.5 3 3 0 0 1 15 6.5V8"/></svg>`;
const HOME_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="#fff"><path d="M3.2 11 12 3.8 20.8 11V20a1 1 0 0 1-1 1h-5.1v-6.1H9.3V21H4.2a1 1 0 0 1-1-1V11z"/></svg>`;
const RIDER_ICON = `<svg viewBox="0 0 72 40" width="52" height="30" fill="none"><circle cx="16" cy="28" r="7.5" fill="#1c1c1c"/><circle cx="16" cy="28" r="3" fill="#f4f4f4"/><circle cx="54" cy="28" r="7.5" fill="#1c1c1c"/><circle cx="54" cy="28" r="3" fill="#f4f4f4"/><path d="M18 27h16l6-11h12" stroke="#f0b429" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="24" y="12" width="16" height="11" rx="2" fill="#2f9e44"/><circle cx="46" cy="9" r="4.2" fill="#f6c445"/><path d="M44 13.5 40 22" stroke="#243024" stroke-width="2.2" stroke-linecap="round"/></svg>`;

function lerpPoint(a: LatLng, b: LatLng, t: number): LatLng {
  return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t };
}

function pinElement(kind: "store" | "home" | "rider", glyph: string): HTMLElement {
  const root = document.createElement("div");
  root.className = `map-pin map-pin--${kind}`;
  root.innerHTML =
    kind === "rider"
      ? `<span class="map-pin__vehicle">${glyph}</span>`
      : `<span class="map-pin__dot">${glyph}</span>`;
  return root;
}

/** Street-like bend used until a real driving route arrives. */
function routePath(from: LatLng, to: LatLng): LatLng[] {
  const bend = {
    lat: from.lat + (to.lat - from.lat) * 0.42,
    lng: from.lng,
  };
  const bend2 = { lat: bend.lat, lng: to.lng };
  return [from, bend, bend2, to];
}

async function drivingRoute(from: LatLng, to: LatLng): Promise<LatLng[] | null> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      routes?: Array<{ geometry?: { coordinates?: Array<[number, number]> } }>;
    };
    const coords = data.routes?.[0]?.geometry?.coordinates;
    if (!coords?.length) return null;
    return coords.map(([lng, lat]) => ({ lat, lng }));
  } catch {
    return null;
  }
}

function pointAlong(path: LatLng[], t: number): LatLng {
  const fallback = path[0] ?? { lat: 0, lng: 0 };
  const clamped = Math.min(1, Math.max(0, t));
  const lengths: number[] = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const curr = path[i];
    const prev = path[i - 1];
    if (!curr || !prev) break;
    const seg = Math.hypot(curr.lat - prev.lat, curr.lng - prev.lng);
    lengths.push(seg);
    total += seg;
  }
  if (total === 0) return fallback;
  let remain = total * clamped;
  for (let i = 1; i < path.length; i++) {
    const seg = lengths[i - 1];
    const prev = path[i - 1];
    const curr = path[i];
    if (seg == null || !prev || !curr) break;
    if (remain <= seg || i === path.length - 1) {
      const u = seg === 0 ? 0 : Math.min(1, remain / seg);
      return {
        lat: prev.lat + (curr.lat - prev.lat) * u,
        lng: prev.lng + (curr.lng - prev.lng) * u,
      };
    }
    remain -= seg;
  }
  return path[path.length - 1] ?? fallback;
}

function makePin(maps: GoogleMapsApi, position: LatLng, el: HTMLElement): MapPin {
  const pin = new maps.OverlayView() as MapPin & {
    position: LatLng;
    el: HTMLElement;
    getPanes: () => { overlayMouseTarget: HTMLElement } | null;
    getProjection: () => {
      fromLatLngToDivPixel: (latLng: unknown) => { x: number; y: number } | null;
    } | null;
    onAdd: () => void;
    onRemove: () => void;
  };
  pin.position = position;
  pin.el = el;
  pin.onAdd = function onAdd() {
    this.getPanes()?.overlayMouseTarget.appendChild(this.el);
  };
  pin.draw = function draw() {
    const point = this.getProjection()?.fromLatLngToDivPixel(
      new maps.LatLng(this.position.lat, this.position.lng),
    );
    if (!point) return;
    this.el.style.left = `${point.x}px`;
    this.el.style.top = `${point.y}px`;
  };
  pin.onRemove = function onRemove() {
    this.el.remove();
  };
  pin.setPosition = function setPosition(next: LatLng) {
    this.position = next;
    this.draw();
  };
  return pin;
}

export function GoogleDeliveryMap({
  destination,
  store,
  rider,
  query,
  progress = 0,
}: {
  destination?: MapCoord | null;
  store?: MapCoord | null;
  rider?: MapCoord | null;
  query?: string;
  /** 0 at the store, 1 at the door. Live GPS overrides this for the rider. */
  progress?: number;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [interactive, setInteractive] = useState(Boolean(MAPS_KEY));
  const links = useMemo(
    () => embedFor(destination, store, rider, query),
    [destination, query, rider, store],
  );

  const destLat = destination?.latitude;
  const destLng = destination?.longitude;
  const storeLat = store?.latitude;
  const storeLng = store?.longitude;
  const progressRef = useRef(progress);
  const riderRef = useRef(rider);
  const motionStarted = useRef(0);
  progressRef.current = progress;
  riderRef.current = rider;
  if (motionStarted.current === 0 && typeof performance !== "undefined") {
    motionStarted.current = performance.now();
  }

  useEffect(() => {
    if (!MAPS_KEY || !hostRef.current) return;
    let cancelled = false;
    let frame = 0;
    const cleanups: Array<{ setMap: (map: null) => void }> = [];
    const drop = latLng(
      destLat != null && destLng != null ? { latitude: destLat, longitude: destLng } : null,
    );
    const hub = latLng(
      storeLat != null && storeLng != null ? { latitude: storeLat, longitude: storeLng } : null,
    );
    const courier = latLng(riderRef.current);

    void loadGoogleMaps(MAPS_KEY)
      .then(() => {
        if (cancelled || !hostRef.current || !window.google?.maps) return;
        const maps = window.google.maps;
        const points = [hub, drop, courier].filter((point): point is LatLng => point != null);
        const focus = points[0] ?? { lat: 12.9716, lng: 77.5946 };

        const map = new maps.Map(hostRef.current, {
          center: focus,
          zoom: 15,
          disableDefaultUI: true,
          zoomControl: false,
          gestureHandling: "greedy",
          clickableIcons: false,
          backgroundColor: "#e8eef2",
        });

        const route = { path: hub && drop ? routePath(hub, drop) : null as LatLng[] | null };

        if (hub) {
          const storePin = makePin(maps, hub, pinElement("store", STORE_ICON));
          storePin.setMap(map);
          cleanups.push(storePin);
        }
        if (drop) {
          const homePin = makePin(maps, drop, pinElement("home", HOME_ICON));
          homePin.setMap(map);
          cleanups.push(homePin);
        }

        const riderStart =
          courier ??
          (route.path ? pointAlong(route.path, progressRef.current) : hub ?? drop);
        let riderPin: MapPin | null = null;
        if (riderStart && progressRef.current < 0.98) {
          riderPin = makePin(maps, riderStart, pinElement("rider", RIDER_ICON));
          riderPin.setMap(map);
          cleanups.push(riderPin);
        }

        let routeLine: GooglePolyline | null = null;
        if (route.path) {
          routeLine = new maps.Polyline({
            map,
            path: route.path,
            strokeColor: "#1a73e8",
            strokeOpacity: 1,
            strokeWeight: 6,
            zIndex: 1,
          });
          cleanups.push(routeLine);
          const applyRoad = (path: LatLng[]) => {
            if (cancelled || path.length < 2) return;
            route.path = path;
            routeLine?.setPath(path);
            const bounds = new maps.LatLngBounds();
            path.forEach((point) => bounds.extend(point));
            map.fitBounds(bounds, 64);
          };
          const directions = new maps.DirectionsService();
          directions.route(
            { origin: hub!, destination: drop!, travelMode: maps.TravelMode.DRIVING },
            (result, status) => {
              const overview = result?.routes?.[0]?.overview_path;
              if (!cancelled && status === "OK" && overview && overview.length > 1) {
                applyRoad(overview.map((point) => ({ lat: point.lat(), lng: point.lng() })));
                return;
              }
              void drivingRoute(hub!, drop!).then((path) => {
                if (path) applyRoad(path);
              });
            },
          );
        }

        if (points.length > 1) {
          const bounds = new maps.LatLngBounds();
          points.forEach((point) => bounds.extend(point));
          map.fitBounds(bounds, 72);
        } else {
          map.setCenter(focus);
          map.setZoom(15);
        }

        let riderPos = riderStart;
        const tick = () => {
          if (cancelled) return;
          const live = latLng(riderRef.current);
          const elapsedMin = motionStarted.current
            ? (performance.now() - motionStarted.current) / 60000
            : 0;
          const creep = Math.min(0.45, elapsedMin / 8);
          const along = Math.min(0.96, Math.max(0, progressRef.current) + (live ? 0 : creep));
          const target = live ?? (route.path ? pointAlong(route.path, along) : riderPos);
          if (riderPin && target && riderPos) {
            riderPos = lerpPoint(riderPos, target, 0.08);
            riderPin.setPosition(riderPos);
          }
          frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      })
      .catch(() => {
        if (!cancelled) setInteractive(false);
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      cleanups.forEach((overlay) => overlay.setMap(null));
    };
  }, [destLat, destLng, storeLat, storeLng]);

  return (
    <div className="absolute inset-0">
      {interactive ? (
        <div ref={hostRef} className="h-full w-full" />
      ) : (
        <iframe
          title="Google Maps delivery tracking"
          src={links.embedSrc}
          className="h-full w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      )}
    </div>
  );
}
