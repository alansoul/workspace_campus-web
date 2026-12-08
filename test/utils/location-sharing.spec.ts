import { describe, expect, it } from 'vitest';
import {
  buildSafeGoogleMapsUrl,
  isValidCoords,
  parseCoordinatesOrMapUrl,
} from '@/features/chat/utils/locationUtils';

describe('Northstar Web Location Sharing Helpers', () => {
  it('parses coordinate strings and Google/OpenStreetMap URLs', () => {
    expect(parseCoordinatesOrMapUrl('28.6139, 77.2090')).toEqual({
      lat: 28.6139,
      lng: 77.209,
    });
    expect(
      parseCoordinatesOrMapUrl('https://www.google.com/maps?q=19.0760,72.8777'),
    ).toEqual({ lat: 19.076, lng: 72.8777 });
    expect(
      parseCoordinatesOrMapUrl(
        'https://www.google.com/maps/place/Test/@12.9716,77.5946,15z',
      ),
    ).toEqual({ lat: 12.9716, lng: 77.5946 });
    expect(
      parseCoordinatesOrMapUrl(
        'https://www.openstreetmap.org/#map=16/51.5074/-0.1278',
      ),
    ).toEqual({ lat: 51.5074, lng: -0.1278 });
    expect(parseCoordinatesOrMapUrl('javascript:alert(1)')).toBeNull();
    expect(isValidCoords(91, 10)).toBe(false);
    expect(isValidCoords(21.1285, 81.7662)).toBe(true);
  });

  it('builds safe Google Maps HTTPS URLs from numeric coordinates', () => {
    expect(buildSafeGoogleMapsUrl(21.1285, 81.7662)).toBe(
      'https://www.google.com/maps?q=21.1285%2C81.7662',
    );
  });
});
