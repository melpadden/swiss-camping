export type Severity = "prohibited" | "restricted" | "caution" | "ok";

export interface ProtectedZoneHit {
  providerId: string;
  layerId: string;
  layerLabel: string;
  zoneName: string;
  severity: Severity;
  restriction?: string;
  season?: string;
  legalBasis?: string;
  jurisdiction?: string;
  externalUrl?: string;
  raw?: unknown;
}

export interface RiskCheckResult {
  providerId: string;
  point: { lng: number; lat: number };
  hits: ProtectedZoneHit[];
  worstSeverity: Severity;
  notes?: string[];
}

export interface MapOverlay {
  id: string;
  label: string;
  type: "wms" | "raster" | "vector";
  url: string;
  params?: Record<string, string>;
  attribution?: string;
  defaultVisible?: boolean;
}

export interface CampingProvider {
  id: string;
  label: string;
  country: string;
  bounds: [number, number, number, number];
  attribution: string;
  overlays: MapOverlay[];
  riskCheck(lng: number, lat: number): Promise<RiskCheckResult>;
}
