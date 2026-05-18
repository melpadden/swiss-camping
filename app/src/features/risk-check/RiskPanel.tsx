import type { RiskCheckResult, Severity } from "../../providers";

interface Props {
  loading: boolean;
  result: RiskCheckResult | null;
  error: string | null;
}

const severityCopy: Record<Severity, { label: string; tone: string; advice: string }> = {
  prohibited: {
    label: "Camping prohibited",
    tone: "tone-prohibited",
    advice:
      "This point lies inside a zone where camping or off-trail access is forbidden. Move elsewhere.",
  },
  restricted: {
    label: "Restricted area",
    tone: "tone-restricted",
    advice:
      "Camping is heavily restricted. Check the linked authority for exact rules and any permit options.",
  },
  caution: {
    label: "Sensitive area",
    tone: "tone-caution",
    advice:
      "Not strictly off-limits, but a protected landscape. Be discreet, one-night max, no fires, no trace.",
  },
  ok: {
    label: "No federal restriction hit",
    tone: "tone-ok",
    advice:
      "No federal protected-area match. Cantonal and communal rules still apply — verify locally.",
  },
};

export const RiskPanel = ({ loading, result, error }: Props) => {
  if (loading) {
    return (
      <div className="panel">
        <div className="muted">Checking restrictions…</div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="panel">
        <div className="error">Risk check failed: {error}</div>
      </div>
    );
  }
  if (!result) {
    return (
      <div className="panel">
        <h2>Risk check</h2>
        <p className="muted">Click anywhere on the map to test a proposed camping spot.</p>
      </div>
    );
  }
  const copy = severityCopy[result.worstSeverity];
  return (
    <div className="panel">
      <h2>Risk check</h2>
      <div className={`severity-banner ${copy.tone}`}>
        <div className="severity-label">{copy.label}</div>
        <div className="severity-coords">
          {result.point.lat.toFixed(5)}, {result.point.lng.toFixed(5)}
        </div>
      </div>
      <p>{copy.advice}</p>
      {result.hits.length > 0 ? (
        <ul className="hits">
          {result.hits.map((h, i) => (
            <li key={`${h.layerId}-${i}`} className={`hit hit-${h.severity}`}>
              <div className="hit-zone">{h.zoneName}</div>
              <div className="hit-layer">{h.layerLabel}</div>
              {h.restriction && <div className="hit-detail">Restriction: {h.restriction}</div>}
              {h.season && <div className="hit-detail">Season: {h.season}</div>}
              {h.jurisdiction && <div className="hit-detail">Canton: {h.jurisdiction}</div>}
              {h.legalBasis && <div className="hit-detail muted">{h.legalBasis}</div>}
              {h.externalUrl && (
                <a className="hit-link" href={h.externalUrl} target="_blank" rel="noreferrer">
                  Cantonal map →
                </a>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">No overlap with any federal protected layer.</p>
      )}
      {result.notes?.map((n, i) => (
        <p key={i} className="note">
          {n}
        </p>
      ))}
    </div>
  );
};
