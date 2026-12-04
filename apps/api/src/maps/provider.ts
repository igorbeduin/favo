import { type NavigationLinks, buildNavigationLinks } from "@favo/shared";
import type { ApiConfig } from "../config.js";

export interface MapSearchResult {
  provider: "google_places" | "manual";
  providerPlaceId: string;
  name: string;
  formattedAddress: string;
  latitude: number;
  longitude: number;
  category: string;
  navigation: NavigationLinks;
}

export interface MapProvider {
  searchPlaces(params: {
    query: string;
    latitude?: number;
    longitude?: number;
  }): Promise<MapSearchResult[]>;
}

interface GooglePlacesResponse {
  places?: Array<{
    id?: string;
    displayName?: { text?: string };
    formattedAddress?: string;
    location?: { latitude?: number; longitude?: number };
    primaryType?: string;
  }>;
}

export function createGooglePlacesProvider(apiKey: string): MapProvider {
  return {
    async searchPlaces({ query, latitude, longitude }) {
      const body: Record<string, unknown> = {
        textQuery: query,
        languageCode: "pt-BR",
        maxResultCount: 8,
      };
      if (latitude !== undefined && longitude !== undefined) {
        body.locationBias = {
          circle: {
            center: { latitude, longitude },
            radius: 15_000,
          },
        };
      }

      const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "places.id,places.displayName,places.formattedAddress,places.location,places.primaryType",
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        throw new Error(`Google Places error: HTTP ${res.status}`);
      }

      const data = (await res.json()) as GooglePlacesResponse;
      const results: MapSearchResult[] = [];
      for (const item of data.places ?? []) {
        const lat = item.location?.latitude;
        const lng = item.location?.longitude;
        const name = item.displayName?.text;
        if (!item.id || !name || lat === undefined || lng === undefined) {
          continue;
        }
        results.push({
          provider: "google_places",
          providerPlaceId: item.id,
          name,
          formattedAddress: item.formattedAddress ?? "",
          latitude: lat,
          longitude: lng,
          category: item.primaryType ?? "other",
          navigation: buildNavigationLinks({ latitude: lat, longitude: lng }, name),
        });
      }
      return results;
    },
  };
}

const STUB_CATALOG: ReadonlyArray<Omit<MapSearchResult, "navigation">> = [
  {
    provider: "manual",
    providerPlaceId: "stub-lgs-central",
    name: "Taverna das Cartas",
    formattedAddress: "CLS 405 Bloco B, Asa Sul, Brasília - DF",
    latitude: -15.8142,
    longitude: -47.8935,
    category: "game_store",
  },
  {
    provider: "manual",
    providerPlaceId: "stub-cafe-leitura",
    name: "Café & Folha Livraria",
    formattedAddress: "CLN 206 Bloco C, Asa Norte, Brasília - DF",
    latitude: -15.7712,
    longitude: -47.8841,
    category: "cafe",
  },
  {
    provider: "manual",
    providerPlaceId: "stub-bar-varanda",
    name: "Bar da Varanda",
    formattedAddress: "CLS 109 Bloco A, Asa Sul, Brasília - DF",
    latitude: -15.8235,
    longitude: -47.9052,
    category: "bar",
  },
];

export function createStubMapProvider(): MapProvider {
  return {
    async searchPlaces({ query }) {
      const q = query.trim().toLowerCase();
      const filtered = STUB_CATALOG.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.formattedAddress.toLowerCase().includes(q),
      );
      const list = filtered.length > 0 ? filtered : STUB_CATALOG;
      return list.map((item) => ({
        ...item,
        navigation: buildNavigationLinks(
          { latitude: item.latitude, longitude: item.longitude },
          item.name,
        ),
      }));
    },
  };
}

export function createMapProvider(config: ApiConfig): MapProvider {
  if (config.googlePlacesApiKey) {
    return createGooglePlacesProvider(config.googlePlacesApiKey);
  }
  return createStubMapProvider();
}
