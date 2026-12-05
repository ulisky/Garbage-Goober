import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import clsx from 'clsx';
import type { DropoffLocation, LatLng } from '@/shared/types';
import { DROPOFF_TYPE_META } from '../lib/categoryTags';
import { formatDistance } from '../lib/geo';

function RecenterMap({ center, zoom }: { center: LatLng; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng], zoom, { animate: true });
  }, [map, center.lat, center.lng, zoom]);
  return null;
}

interface DropoffMapProps {
  center: LatLng;
  locations: DropoffLocation[];
  userLocation?: LatLng;
  userLabel?: string;
  zoom?: number;
  heightClass?: string;
  showLegend?: boolean;
  linkToDetail?: boolean;
}

export function DropoffMap({
  center,
  locations,
  userLocation,
  userLabel = 'Your location',
  zoom = 12,
  heightClass = 'h-[46vh] min-h-[260px] max-h-[420px]',
  showLegend = true,
  linkToDetail = true,
}: DropoffMapProps) {
  return (
    <div
      className={clsx(
        'relative z-0 isolate w-full overflow-hidden rounded-2xl bg-slate-100 shadow-sm ring-1 ring-slate-200',
        heightClass,
      )}
    >
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={zoom}
        scrollWheelZoom={false}
        className="h-full w-full"
      >
        <RecenterMap center={center} zoom={zoom} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {userLocation && (
          <>
            <CircleMarker
              center={[userLocation.lat, userLocation.lng]}
              radius={14}
              pathOptions={{
                color: '#3b82f6',
                weight: 1,
                fillColor: '#3b82f6',
                fillOpacity: 0.18,
              }}
            />
            <CircleMarker
              center={[userLocation.lat, userLocation.lng]}
              radius={6}
              pathOptions={{
                color: '#ffffff',
                weight: 2.5,
                fillColor: '#2563eb',
                fillOpacity: 1,
              }}
            >
              <Popup>
                <div className="text-xs font-semibold text-slate-800">📍 {userLabel}</div>
              </Popup>
            </CircleMarker>
          </>
        )}

        {locations.map((loc) => {
          const typeMeta = DROPOFF_TYPE_META[loc.type];
          return (
            <CircleMarker
              key={loc.id}
              center={[loc.lat, loc.lng]}
              radius={loc.type === 'center' ? 9 : 7}
              pathOptions={{
                color: '#ffffff',
                weight: 2,
                fillColor: typeMeta.markerColor,
                fillOpacity: 0.92,
              }}
            >
              <Popup>
                <div className="min-w-[160px] space-y-1 text-xs">
                  <p className="font-bold text-slate-900">{loc.name}</p>
                  <p className="text-slate-500">
                    {typeMeta.emoji} {typeMeta.label}
                    {loc.distanceKm != null ? ` · ${formatDistance(loc.distanceKm)}` : ''}
                  </p>
                  {loc.hours && <p className="text-slate-500">🕒 {loc.hours}</p>}
                  {linkToDetail && (
                    <Link
                      to={`/dropoff/${encodeURIComponent(loc.id)}`}
                      className="mt-1 inline-block font-semibold text-emerald-700 underline"
                    >
                      Details →
                    </Link>
                  )}
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {showLegend && (
        <div className="pointer-events-none absolute bottom-2 left-2 z-[400] flex flex-wrap items-center gap-2 rounded-xl bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-sm backdrop-blur">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            Center
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-600" />
            Bin
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-pink-600" />
            Donation
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
            Store
          </span>
        </div>
      )}
    </div>
  );
}
