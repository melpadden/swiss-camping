import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { CampingProvider, MapOverlay } from "../../providers";

interface Props {
  provider: CampingProvider;
  enabledOverlays: Set<string>;
  onPick: (lng: number, lat: number) => void;
  pickedPoint: { lng: number; lat: number } | null;
}

const overlaySourceId = (o: MapOverlay) => `overlay-src-${o.id}`;
const overlayLayerId = (o: MapOverlay) => `overlay-lyr-${o.id}`;

const buildStyle = (): maplibregl.StyleSpecification => ({
  version: 8,
  sources: {
    swisstopo: {
      type: "raster",
      tiles: [
        "https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/{z}/{x}/{y}.jpeg",
      ],
      tileSize: 256,
      attribution: "© swisstopo",
      maxzoom: 19,
    },
  },
  layers: [
    {
      id: "swisstopo",
      type: "raster",
      source: "swisstopo",
    },
  ],
});

const buildOverlaySource = (o: MapOverlay): maplibregl.RasterSourceSpecification => {
  if (o.type !== "wms") throw new Error(`unsupported overlay type ${o.type}`);
  const params = new URLSearchParams({
    SERVICE: "WMS",
    REQUEST: "GetMap",
    STYLES: "",
    CRS: "EPSG:3857",
    WIDTH: "256",
    HEIGHT: "256",
    ...o.params,
  });
  params.set("BBOX", "{bbox-epsg-3857}");
  const tileUrl = `${o.url}?${params.toString()}`;
  return {
    type: "raster",
    tiles: [tileUrl],
    tileSize: 256,
    attribution: o.attribution ?? "",
  };
};

export const CampingMap = ({ provider, enabledOverlays, onPick, pickedPoint }: Props) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: buildStyle(),
      center: [
        (provider.bounds[0] + provider.bounds[2]) / 2,
        (provider.bounds[1] + provider.bounds[3]) / 2,
      ],
      zoom: 7,
    });
    map.addControl(new maplibregl.NavigationControl({}), "top-right");
    map.addControl(
      new maplibregl.GeolocateControl({ trackUserLocation: false }),
      "top-right",
    );
    map.on("click", (e) => onPick(e.lngLat.lng, e.lngLat.lat));
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      for (const o of provider.overlays) {
        const sourceId = overlaySourceId(o);
        const layerId = overlayLayerId(o);
        const shouldShow = enabledOverlays.has(o.id);
        if (shouldShow && !map.getSource(sourceId)) {
          map.addSource(sourceId, buildOverlaySource(o));
          map.addLayer({
            id: layerId,
            type: "raster",
            source: sourceId,
            paint: { "raster-opacity": 0.65 },
          });
        }
        if (!shouldShow && map.getLayer(layerId)) {
          map.removeLayer(layerId);
          map.removeSource(sourceId);
        }
      }
    };
    if (map.isStyleLoaded()) apply();
    else map.once("load", apply);
  }, [provider, enabledOverlays]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
    if (pickedPoint) {
      markerRef.current = new maplibregl.Marker({ color: "#ef4444" })
        .setLngLat([pickedPoint.lng, pickedPoint.lat])
        .addTo(map);
    }
  }, [pickedPoint]);

  return <div ref={containerRef} className="map-canvas" />;
};
