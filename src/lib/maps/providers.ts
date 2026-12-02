/** Map provider ids and labels — shared by the client health manager and server (admin) pages. */
export type Provider = "g2d" | "g3d" | "places" | "embed" | "mlSat" | "mlTerrain";
export const PROVIDERS: Provider[] = ["g2d", "g3d", "places", "embed", "mlSat", "mlTerrain"];
export const PROVIDER_LABEL: Record<Provider, string> = {
  g2d: "Google Maps 2D (Maps JavaScript API)",
  g3d: "Google Maps 3D (Photorealistic 3D, Maps JavaScript API)",
  places: "Google Places API (New)",
  embed: "Google Maps Embed API",
  mlSat: "MapLibre satellite (open imagery)",
  mlTerrain: "MapLibre terrain (AWS Terrain Tiles)",
};
