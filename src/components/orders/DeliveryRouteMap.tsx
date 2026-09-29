"use client";

import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, Polyline, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import { geocodeAddressQuery } from "@/services/locationService";
import "leaflet/dist/leaflet.css";

export interface MapCoord {
  latitude: number;
  longitude: number;
}

type LatLngTuple = [number, number];

const FALLBACK: LatLngTuple = [13.0827, 80.2707];

function isPoint(point?: MapCoord | null): point is MapCoord {
  return (
    !!point &&
    Number.isFinite(point.latitude) &&
    Number.isFinite(point.longitude) &&
    Math.abs(point.latitude) <= 90 &&
    Math.abs(point.longitude) <= 180
  );
}

function tuple(point?: MapCoord | null): LatLngTuple | null {
  return isPoint(point) ? [point.latitude, point.longitude] : null;
}

function pin(color: string, glyph: string) {
  return L.divIcon({
    className: "leaflet-div-icon delivery-map-pin",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `<span style="display:flex;height:34px;width:34px;align-items:center;justify-content:center;border-radius:12px;background:${color};color:#fff;font-size:16px;box-shadow:0 6px 16px rgba(0,0,0,.18)">${glyph}</span>`,
  });
}

const STORE_PIN = pin("#1f9d4a", "🛍️");
const HOME_PIN = pin("#1a1c16", "⌂");
const RIDER_PIN = pin("#f5b942", "🛵");

function along(from: LatLngTuple, to: LatLngTuple, t: number): LatLngTuple {
  const p = Math.min(0.92, Math.max(0.06, t));
  return [from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p];
}

function Frame({ points }: { points: LatLngTuple[] }) {
  const map = useMap();
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        map.invalidateSize();
        map.attributionControl?.setPosition("bottomleft");
        const first = points[0];
        if (!first) return;
        if (points.length === 1) {
          map.setView(first, 15, { animate: false });
          return;
        }
        map.fitBounds(points, { padding: [40, 40], animate: false, maxZoom: 16 });
      } catch {
        /* map unmounted */
      }
    }, 60);
    return () => window.clearTimeout(id);
  }, [map, points]);
  return null;
}

export function DeliveryRouteMap({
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
  progress?: number;
}) {
  const [geocoded, setGeocoded] = useState<MapCoord | null>(null);
  const drop = tuple(destination) ?? tuple(geocoded);
  const hub = tuple(store);
  const liveRider = tuple(rider);

  const destLat = destination?.latitude;
  const destLng = destination?.longitude;

  useEffect(() => {
    if (typeof destLat === "number" && typeof destLng === "number" && Number.isFinite(destLat) && Number.isFinite(destLng)) {
      return;
    }
    const address = query?.trim();
    if (!address) return;
    let cancelled = false;
    void geocodeAddressQuery(address).then((hit) => {
      if (cancelled || !hit) return;
      setGeocoded({ latitude: hit.latitude, longitude: hit.longitude });
    });
    return () => {
      cancelled = true;
    };
  }, [destLat, destLng, query]);

  const riderPoint = useMemo(() => {
    if (liveRider) return liveRider;
    if (hub && drop && progress < 0.98) return along(hub, drop, progress);
    return null;
  }, [drop, hub, liveRider, progress]);

  const framePoints = useMemo(() => {
    const pts: LatLngTuple[] = [];
    if (hub) pts.push(hub);
    if (drop) pts.push(drop);
    if (liveRider) pts.push(liveRider);
    return pts.length > 0 ? pts : [FALLBACK];
    // Tuples are rebuilt each render; the joined key keeps the array stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hub?.[0], hub?.[1], drop?.[0], drop?.[1], liveRider?.[0], liveRider?.[1]]);

  const center = framePoints[0] ?? FALLBACK;

  return (
    <MapContainer
      center={center}
      zoom={14}
      zoomControl={false}
      scrollWheelZoom={false}
      className="h-full w-full"
      style={{ height: "100%", width: "100%", background: "#e7eef2" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Frame points={framePoints} />
      {hub && drop ? (
        <Polyline
          positions={riderPoint ? [hub, riderPoint, drop] : [hub, drop]}
          pathOptions={{ color: "#2f6bff", weight: 5, opacity: 0.95 }}
        />
      ) : null}
      {hub ? <Marker position={hub} icon={STORE_PIN} /> : null}
      {drop ? <Marker position={drop} icon={HOME_PIN} /> : null}
      {riderPoint ? <Marker position={riderPoint} icon={RIDER_PIN} /> : null}
    </MapContainer>
  );
}
