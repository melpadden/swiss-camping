import proj4 from "proj4";
import type {
  CampingProvider,
  MapOverlay,
  ProtectedZoneHit,
  RiskCheckResult,
  Severity,
} from "./types";

proj4.defs(
  "EPSG:2056",
  "+proj=somerc +lat_0=46.9524055555556 +lon_0=7.43958333333333 +k_0=1 +x_0=2600000 +y_0=1200000 +ellps=bessel +towgs84=674.374,15.056,405.346,0,0,0,0 +units=m +no_defs",
);

const wgs84ToLv95 = (lng: number, lat: number): [number, number] =>
  proj4("EPSG:4326", "EPSG:2056", [lng, lat]) as [number, number];

const SWISS_BOUNDS: [number, number, number, number] = [5.9, 45.8, 10.5, 47.9];
const LV95_BOUNDS = "2420000,1030000,2900000,1350000";

type LayerSpec = {
  id: string;
  label: string;
  severity: Severity;
  restrictionPrefix?: string;
};

const RISK_LAYERS: LayerSpec[] = [
  {
    id: "ch.bafu.schutzgebiete-paerke_nationaler_bedeutung",
    label: "Parks of national importance",
    severity: "restricted",
  },
  {
    id: "ch.bafu.bundesinventare-jagdbanngebiete",
    label: "Federal hunting reserves",
    severity: "prohibited",
  },
  {
    id: "ch.bafu.wrz-wildruhezonen_portal",
    label: "Wildlife rest zones",
    severity: "prohibited",
    restrictionPrefix: "Seasonal",
  },
  {
    id: "ch.bafu.bundesinventare-bln",
    label: "BLN federal landscape inventory",
    severity: "caution",
  },
  {
    id: "ch.bafu.schutzgebiete-wasser_und_zugvoegel",
    label: "Water & migratory bird reserves",
    severity: "prohibited",
  },
];

const OVERLAYS: MapOverlay[] = RISK_LAYERS.map<MapOverlay>((layer) => ({
  id: layer.id,
  label: layer.label,
  type: "wms",
  url: "https://wms.geo.admin.ch/",
  params: {
    LAYERS: layer.id,
    FORMAT: "image/png",
    TRANSPARENT: "true",
    VERSION: "1.3.0",
  },
  attribution: "© swisstopo, BAFU",
  defaultVisible: layer.severity !== "caution",
}));

const pickFirst = <T,>(obj: Record<string, unknown>, keys: string[]): T | undefined => {
  for (const k of keys) {
    const v = obj[k];
    if (v !== undefined && v !== null && v !== "") return v as T;
  }
  return undefined;
};

const SEVERITY_RANK: Record<Severity, number> = {
  ok: 0,
  caution: 1,
  restricted: 2,
  prohibited: 3,
};

const worst = (a: Severity, b: Severity): Severity =>
  SEVERITY_RANK[a] >= SEVERITY_RANK[b] ? a : b;

interface IdentifyResult {
  layerBodId: string;
  layerName: string;
  properties: Record<string, unknown>;
}

const mapHit = (raw: IdentifyResult): ProtectedZoneHit | null => {
  const layer = RISK_LAYERS.find((l) => l.id === raw.layerBodId);
  if (!layer) return null;
  const p = raw.properties ?? {};
  const zoneName =
    pickFirst<string>(p, [
      "wrz_name",
      "name",
      "objektname",
      "obj_name",
      "label",
      "bezeichnung",
    ]) ?? raw.layerName;
  const restriction = pickFirst<string>(p, ["best_en", "best_de", "best_fr", "best_it", "bestimmung"]);
  const season = pickFirst<string>(p, ["schutzzeit"]);
  const legalBasis = pickFirst<string>(p, ["grundlage", "rechtsgrundlage"]);
  const jurisdiction = pickFirst<string>(p, ["kanton", "kantone"]);
  const externalUrl = pickFirst<string>(p, ["url_kanton", "url", "link"]);
  return {
    providerId: "ch",
    layerId: raw.layerBodId,
    layerLabel: layer.label,
    zoneName,
    severity: layer.severity,
    restriction,
    season,
    legalBasis,
    jurisdiction,
    externalUrl,
    raw: p,
  };
};

const riskCheck = async (lng: number, lat: number): Promise<RiskCheckResult> => {
  const [x, y] = wgs84ToLv95(lng, lat);
  const layers = RISK_LAYERS.map((l) => l.id).join(",");
  const url = new URL("https://api3.geo.admin.ch/rest/services/api/MapServer/identify");
  url.search = new URLSearchParams({
    geometry: `${x},${y}`,
    geometryType: "esriGeometryPoint",
    imageDisplay: "1920,953,96",
    mapExtent: LV95_BOUNDS,
    tolerance: "10",
    layers: `all:${layers}`,
    geometryFormat: "geojson",
    sr: "2056",
    returnGeometry: "false",
  }).toString();
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`identify failed: ${res.status}`);
  const data = (await res.json()) as { results: IdentifyResult[] };
  const hits = data.results
    .map(mapHit)
    .filter((h): h is ProtectedZoneHit => h !== null);
  const worstSeverity = hits.reduce<Severity>((acc, h) => worst(acc, h.severity), "ok");
  const notes: string[] = [];
  if (worstSeverity === "ok") {
    notes.push(
      "No federal protected-area overlap. Cantonal & communal rules still apply — check the local geoportal before camping.",
    );
  }
  return {
    providerId: "ch",
    point: { lng, lat },
    hits,
    worstSeverity,
    notes,
  };
};

export const swissProvider: CampingProvider = {
  id: "ch",
  label: "Switzerland",
  country: "CH",
  bounds: SWISS_BOUNDS,
  attribution: "© swisstopo, BAFU",
  overlays: OVERLAYS,
  riskCheck,
};
