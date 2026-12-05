import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, ExternalLink, Globe, MapPin, Navigation } from 'lucide-react';
import type { DropoffLocation } from '@/shared/types';
import { LOCAL_RULES_DISCLAIMER } from '@/shared/rules';
import { Button, Card, Pill } from '@/shared/ui';
import { getDropoff } from './api';
import { CheckInButton } from './components/CheckInButton';
import { DropoffMap } from './components/DropoffMap';
import { CATEGORY_META, DROPOFF_TYPE_META } from './lib/categoryTags';
import { formatDistance } from './lib/geo';
import { parseOsmId } from './lib/overpass';

export default function DropoffDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const decodedId = id ? decodeURIComponent(id) : '';

  const [location, setLocation] = useState<DropoffLocation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    void getDropoff(decodedId).then((res) => {
      if (cancelled) return;
      setLocation(res ?? null);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [decodedId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-5 w-28 animate-pulse rounded bg-slate-200" />
        <div className="h-24 animate-pulse rounded-2xl bg-white shadow-sm ring-1 ring-slate-100" />
        <div className="h-44 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!location) {
    return (
      <div className="space-y-4">
        <Link
          to="/dropoff"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to map
        </Link>
        <Card className="space-y-3 py-8 text-center">
          <div className="text-4xl">📍</div>
          <p className="font-bold text-slate-800">Drop-off spot not found</p>
          <p className="text-sm text-slate-500">
            This location could not be loaded right now. Head back to the map to pick another spot.
          </p>
          <Button variant="secondary" onClick={() => navigate('/dropoff')}>
            Explore nearby spots
          </Button>
        </Card>
      </div>
    );
  }

  const typeMeta = DROPOFF_TYPE_META[location.type];
  const distanceText = formatDistance(location.distanceKm);
  const osmRef = location.source === 'osm' ? parseOsmId(location.id) : null;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${location.lat},${location.lng}`;
  const coordsText = `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`;

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      {/* Title & type */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Pill color={typeMeta.pillColor}>
            <span>{typeMeta.emoji}</span>
            <span>{typeMeta.label}</span>
          </Pill>
          {distanceText && <Pill color="slate">{distanceText} away</Pill>}
          {location.id.startsWith('sample-') && <Pill color="amber">Sample data</Pill>}
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{location.name}</h1>
      </div>

      {/* Primary check-in CTA */}
      <CheckInButton location={location} />

      {/* Details card */}
      <Card className="space-y-3">
        <div className="flex items-start gap-2.5 text-sm text-slate-700">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div>
            <p className="font-medium text-slate-800">{location.address ?? coordsText}</p>
            {location.address && <p className="text-xs text-slate-400">{coordsText}</p>}
          </div>
        </div>

        {location.hours && (
          <div className="flex items-start gap-2.5 text-sm text-slate-700">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <p>{location.hours}</p>
          </div>
        )}

        {location.url && (
          <div className="flex items-start gap-2.5 text-sm">
            <Globe className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <a
              href={location.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 truncate font-medium text-emerald-700 underline hover:text-emerald-800"
            >
              <span className="truncate">Official website</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          </div>
        )}

        {location.notes && (
          <p className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
            {location.notes}
          </p>
        )}

        <a
          href={directionsUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-100 px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-200 active:scale-[0.98]"
        >
          <Navigation className="h-4 w-4" />
          <span>Directions in Google Maps</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </Card>

      {/* Accepted materials */}
      <Card className="space-y-2.5">
        <h2 className="text-sm font-bold text-slate-900">Accepted materials</h2>
        {location.accepts.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {location.accepts.map((cat) => (
              <Pill key={cat} color="emerald" className="px-3 py-1 text-xs">
                <span>{CATEGORY_META[cat].emoji}</span>
                <span>{CATEGORY_META[cat].label}</span>
              </Pill>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Specific accepted materials aren&apos;t tagged on OpenStreetMap yet. Check signage on
            site or call ahead.
          </p>
        )}
      </Card>

      {/* Mini map */}
      <DropoffMap
        center={{ lat: location.lat, lng: location.lng }}
        locations={[location]}
        zoom={15}
        heightClass="h-44"
        showLegend={false}
        linkToDetail={false}
      />

      {/* Source attribution */}
      <div className="space-y-1 pb-2 text-center text-xs text-slate-400">
        {osmRef ? (
          <p>
            Source:{' '}
            <a
              href={`https://www.openstreetmap.org/${osmRef.osmType}/${osmRef.osmId}`}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-slate-500 underline hover:text-emerald-700"
            >
              OpenStreetMap ({osmRef.osmType}/{osmRef.osmId})
            </a>
          </p>
        ) : location.id.startsWith('seed-') ? (
          <p>Source: Philadelphia Sanitation Convenience Center (demo seed data)</p>
        ) : (
          <p>Source: Sample offline drop-off spot</p>
        )}
        <p>{LOCAL_RULES_DISCLAIMER}</p>
      </div>
    </div>
  );
}
