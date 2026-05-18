import { useEffect, useMemo, useState } from "react";
import { CampingMap } from "./features/map/CampingMap";
import { RiskPanel } from "./features/risk-check/RiskPanel";
import { defaultProvider, providers } from "./providers";
import type { CampingProvider, RiskCheckResult } from "./providers";
import "./App.css";

const App = () => {
  const [provider, setProvider] = useState<CampingProvider>(defaultProvider);
  const [enabledOverlays, setEnabledOverlays] = useState<Set<string>>(
    () => new Set(provider.overlays.filter((o) => o.defaultVisible).map((o) => o.id)),
  );
  const [pickedPoint, setPickedPoint] = useState<{ lng: number; lat: number } | null>(null);
  const [result, setResult] = useState<RiskCheckResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!pickedPoint) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    provider
      .riskCheck(pickedPoint.lng, pickedPoint.lat)
      .then((r) => !cancelled && setResult(r))
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : String(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [pickedPoint, provider]);

  const toggleOverlay = (id: string) => {
    setEnabledOverlays((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const overlayList = useMemo(() => provider.overlays, [provider]);

  return (
    <div className="app">
      <aside className="sidebar">
        <header className="brand">
          <h1>Wildpitch</h1>
          <p className="tagline">Where can I legally camp tonight?</p>
        </header>

        <section className="section">
          <label className="section-label">Region</label>
          <select
            value={provider.id}
            onChange={(e) => {
              const p = providers.find((x) => x.id === e.target.value);
              if (p) {
                setProvider(p);
                setEnabledOverlays(
                  new Set(p.overlays.filter((o) => o.defaultVisible).map((o) => o.id)),
                );
                setResult(null);
                setPickedPoint(null);
              }
            }}
          >
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <p className="muted small">
            More regions coming. Each is a pluggable provider.
          </p>
        </section>

        <section className="section">
          <label className="section-label">Protected-area overlays</label>
          <ul className="overlay-list">
            {overlayList.map((o) => (
              <li key={o.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={enabledOverlays.has(o.id)}
                    onChange={() => toggleOverlay(o.id)}
                  />
                  <span>{o.label}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        <RiskPanel loading={loading} result={result} error={error} />

        <footer className="footnote">
          <span>{provider.attribution}</span>
        </footer>
      </aside>

      <main className="map-wrap">
        <CampingMap
          provider={provider}
          enabledOverlays={enabledOverlays}
          onPick={(lng, lat) => setPickedPoint({ lng, lat })}
          pickedPoint={pickedPoint}
        />
      </main>
    </div>
  );
};

export default App;
