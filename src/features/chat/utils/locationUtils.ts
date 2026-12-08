export function isValidCoords(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function buildSafeGoogleMapsUrl(lat: number, lng: number): string {
  const safeLat = Number.isFinite(lat) ? Number(lat.toFixed(6)) : 0;
  const safeLng = Number.isFinite(lng) ? Number(lng.toFixed(6)) : 0;
  return `https://www.google.com/maps?q=${encodeURIComponent(`${safeLat},${safeLng}`)}`;
}

/**
 * Parses "lat, lng" coordinate strings and Google Maps, Apple Maps, or OpenStreetMap URLs.
 */
export function parseCoordinatesOrMapUrl(
  rawInput?: string | null,
): { lat: number; lng: number } | null {
  const raw = (rawInput || '').trim();
  if (!raw) return null;

  const direct = raw.match(
    /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/,
  );
  if (direct) {
    const lat = Number(direct[1]);
    const lng = Number(direct[2]);
    if (isValidCoords(lat, lng)) {
      return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
    }
  }

  const bang = raw.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
  if (bang) {
    const lat = Number(bang[1]);
    const lng = Number(bang[2]);
    if (isValidCoords(lat, lng)) {
      return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
    }
  }

  const atMatch = raw.match(/@(-?\d{1,2}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidCoords(lat, lng)) {
      return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
    }
  }

  try {
    const parsed = new URL(raw);
    for (const key of ['q', 'query', 'll', 'sll', 'center']) {
      const val = parsed.searchParams.get(key);
      if (val) {
        const inner = val.match(/(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/);
        if (inner) {
          const lat = Number(inner[1]);
          const lng = Number(inner[2]);
          if (isValidCoords(lat, lng)) {
            return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
          }
        }
      }
    }
    const mlat = parsed.searchParams.get('mlat');
    const mlon = parsed.searchParams.get('mlon');
    if (mlat && mlon) {
      const lat = Number(mlat);
      const lng = Number(mlon);
      if (isValidCoords(lat, lng)) {
        return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
      }
    }
    const hashMap = parsed.hash.match(
      /#map=\d+\/(-?\d{1,2}(?:\.\d+)?)\/(-?\d{1,3}(?:\.\d+)?)/,
    );
    if (hashMap) {
      const lat = Number(hashMap[1]);
      const lng = Number(hashMap[2]);
      if (isValidCoords(lat, lng)) {
        return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
      }
    }
  } catch {
    // Non-URL input
  }

  return null;
}
