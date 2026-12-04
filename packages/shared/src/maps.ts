export interface GeoCoordinates {
  latitude: number;
  longitude: number;
}

export interface NavigationLinks {
  googleMaps: string;
  appleMaps: string;
  waze: string;
}

export interface PlaceRecord {
  id: string;
  name: string;
  privacy: "public" | "private";
  ownerGroupId: string | null;
  provider: "manual" | "google_places" | "apple_maps" | "osm";
  providerPlaceId: string | null;
  formattedAddress: string;
  latitude: number;
  longitude: number;
  category: string;
}

export interface PublicOrAuthorizedPlaceView {
  id: string;
  name: string;
  privacy: "public" | "private";
  addressHidden: boolean;
  formattedAddress: string | null;
  latitude: number | null;
  longitude: number | null;
  category: string;
  navigation: NavigationLinks | null;
}

/**
 * Gera deep links universais para Google Maps, Apple Maps e Waze a partir de
 * coordenadas validadas (ADR 002).
 */
export function buildNavigationLinks(coords: GeoCoordinates, label?: string): NavigationLinks {
  const lat = coords.latitude.toFixed(6);
  const lng = coords.longitude.toFixed(6);
  const encodedLabel = label ? encodeURIComponent(label) : "";

  const googleQuery = label ? `${encodeURIComponent(label)}&query_place_id=` : `${lat},${lng}`;
  const googleMaps = label
    ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
    : `https://www.google.com/maps/search/?api=1&query=${googleQuery}`;

  const appleMaps = encodedLabel
    ? `https://maps.apple.com/?ll=${lat},${lng}&q=${encodedLabel}`
    : `https://maps.apple.com/?ll=${lat},${lng}`;

  const waze = `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`;

  return { googleMaps, appleMaps, waze };
}

/**
 * Invariante 2 (ADR 002): locais privados só revelam endereço, coordenadas e
 * links de rota para membros ativos do grupo dono ou participantes confirmados.
 */
export function redactPlaceForViewer(
  place: PlaceRecord,
  canSeePrivateAddress: boolean,
): PublicOrAuthorizedPlaceView {
  if (place.privacy === "private" && !canSeePrivateAddress) {
    return {
      id: place.id,
      name: place.name,
      privacy: place.privacy,
      addressHidden: true,
      formattedAddress: null,
      latitude: null,
      longitude: null,
      category: place.category,
      navigation: null,
    };
  }

  return {
    id: place.id,
    name: place.name,
    privacy: place.privacy,
    addressHidden: false,
    formattedAddress: place.formattedAddress,
    latitude: place.latitude,
    longitude: place.longitude,
    category: place.category,
    navigation: buildNavigationLinks(
      { latitude: place.latitude, longitude: place.longitude },
      place.name,
    ),
  };
}
