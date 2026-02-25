import { useEffect, useMemo, useState } from "react";
import "./SessionReport.css";

const CLIENT_NAME_KEY = "flowmap.clientName.v1";

function normalizeCheckin(entry) {
  const intensity = Number.isFinite(Number(entry?.intensity)) ? Number(entry.intensity) : 0;
  const note = typeof entry?.note === "string" ? entry.note : "";
  const tags = Array.isArray(entry?.tags) ? entry.tags.filter((tag) => typeof tag === "string") : [];
  const updatedAt = typeof entry?.updatedAt === "string" ? entry.updatedAt : "";
  return { intensity, note, tags, updatedAt };
}

function hasMeaningfulContent(row) {
  return row.intensity > 0 || row.note.trim() !== "" || row.tags.length > 0;
}

function buildRows(regions, checkins, view) {
  return (regions || []).map((region) => {
    const checkin = normalizeCheckin(checkins?.[region.id] || {});
    return {
      regionId: region.id,
      name: region.name || region.id,
      view,
      scanOrder: Number.isFinite(region.scanOrder) ? region.scanOrder : null,
      intensity: checkin.intensity,
      tags: checkin.tags,
      note: checkin.note,
      updatedAt: checkin.updatedAt,
    };
  });
}

function rowsToCsv(rows) {
  const header = [
    "regionId",
    "name",
    "view",
    "scanOrder",
    "intensity",
    "tags",
    "note",
    "updatedAt",
  ];
  const lines = [header.join(",")];
  for (const row of rows) {
    const fields = [
      row.regionId,
      row.name,
      row.view,
      row.scanOrder ?? "",
      row.intensity ?? 0,
      row.tags.join("|"),
      row.note,
      row.updatedAt,
    ].map((value) => `"${String(value).replaceAll('"', '""')}"`);
    lines.push(fields.join(","));
  }
  return lines.join("\n");
}

function downloadText(filename, text, mimeType) {
  const blob = new Blob([text], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function intensityClass(value) {
  const safe = Math.max(0, Math.min(10, Math.round(Number(value) || 0)));
  return `session-report__intensity-bar--${safe}`;
}

export default function SessionReport({
  checkins = {},
  orderedFrontRegions = [],
  orderedBackRegions = [],
}) {
  const [clientName, setClientName] = useState("");
  const [sessionIntention, setSessionIntention] = useState("");
  const [persistClientName, setPersistClientName] = useState(false);
  const generatedAt = useMemo(() => new Date(), []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      const saved = window.localStorage.getItem(CLIENT_NAME_KEY);
      if (!saved) return;
      setClientName(saved);
      setPersistClientName(true);
    } catch {
      // ignore read failures
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      if (!persistClientName) return;
      window.localStorage.setItem(CLIENT_NAME_KEY, clientName || "");
    } catch {
      // ignore write failures
    }
  }, [persistClientName, clientName]);

  const frontRows = useMemo(
    () => buildRows(orderedFrontRegions, checkins, "front").filter(hasMeaningfulContent),
    [orderedFrontRegions, checkins],
  );
  const backRows = useMemo(
    () => buildRows(orderedBackRegions, checkins, "back").filter(hasMeaningfulContent),
    [orderedBackRegions, checkins],
  );
  const allRows = [...frontRows, ...backRows];
  const totalCheckins = allRows.length;
  const intensityRows = allRows.filter((row) => row.intensity > 0);
  const avgIntensity = intensityRows.length
    ? intensityRows.reduce((sum, row) => sum + row.intensity, 0) / intensityRows.length
    : 0;
  const top3 = useMemo(
    () =>
      allRows
        .filter((row) => row.intensity > 0)
        .sort((a, b) => b.intensity - a.intensity || a.name.localeCompare(b.name))
        .slice(0, 3),
    [allRows],
  );

  return (
    <div className="session-report reportRoot">
      <div className="session-report__actions noPrint">
        <button type="button" className="session-report__btn" onClick={() => window.print()}>
          Print / Save PDF
        </button>
        <button
          type="button"
          className="session-report__btn"
          onClick={() =>
            downloadText("flowmap-session-report.csv", rowsToCsv(allRows), "text/csv;charset=utf-8")
          }
        >
          Export CSV
        </button>
      </div>

      <header className="session-report__header">
        <h2 className="session-report__title">FlowMap Session Report</h2>
        <div className="session-report__sub">Generated: {generatedAt.toLocaleString()}</div>

        <div className="session-report__report-line">
          <strong>Client:</strong>{" "}
          <span className="printValue">{clientName.trim() || "—"}</span>
        </div>
        <div className="session-report__report-line">
          <strong>Intention:</strong>{" "}
          <span className="printValue">{sessionIntention.trim() || "—"}</span>
        </div>

        <div className="session-report__inputs-wrap noPrint">
          <label className="session-report__session-label">
            Client Name
            <input
              type="text"
              value={clientName}
              onChange={(event) => setClientName(event.target.value)}
              placeholder="Optional client name"
              className="session-report__session-input"
            />
          </label>
          <label className="session-report__session-label">
            Session Intention
            <textarea
              rows={2}
              value={sessionIntention}
              onChange={(event) => setSessionIntention(event.target.value)}
              placeholder="What is the focus of this session?"
              className="session-report__session-input"
            />
          </label>
          <label className="session-report__persist-toggle">
            <input
              type="checkbox"
              checked={persistClientName}
              onChange={(event) => setPersistClientName(event.target.checked)}
            />
            Save Client Name for next session
          </label>
        </div>
      </header>

      <section className="session-report__section">
        <h3 className="session-report__section-title">Summary</h3>
        <div className="session-report__summary-grid">
          <div>Total check-ins: {totalCheckins}</div>
          <div>Average intensity: {avgIntensity.toFixed(1)}</div>
        </div>
      </section>

      <section className="session-report__section">
        <h3 className="session-report__section-title">Session Highlights</h3>
        {top3.length === 0 ? <div className="session-report__empty">No high-intensity regions recorded.</div> : null}
        {top3.map((row) => {
          const notePreview =
            row.note.length > 100 ? `${row.note.slice(0, 100).trimEnd()}...` : row.note;
          return (
            <article key={`top3-${row.regionId}`} className="session-report__region-block regionBlock">
              <div className="session-report__region-head">
                <strong>{row.name}</strong>
                <span>{row.intensity}/10</span>
              </div>
              <div className="session-report__tags">View: {row.view === "front" ? "Front" : "Back"}</div>
              {notePreview ? <div className="session-report__note">{notePreview}</div> : null}
            </article>
          );
        })}
      </section>

      <section className="session-report__section">
        <h3 className="session-report__section-title">Front View</h3>
        {frontRows.length === 0 ? <div className="session-report__empty">No front check-ins yet.</div> : null}
        {frontRows.map((row) => (
          <article key={row.regionId} className="session-report__region-block regionBlock">
            <div className="session-report__region-head">
              <strong>{row.name}</strong>
              <span>{row.intensity}/10</span>
            </div>
            <div className="session-report__intensity-bar-wrap">
              <div className={`session-report__intensity-bar ${intensityClass(row.intensity)}`} />
            </div>
            {row.tags.length ? <div className="session-report__tags">Tags: {row.tags.join(", ")}</div> : null}
            {row.note.trim() ? <div className="session-report__note">{row.note}</div> : null}
          </article>
        ))}
      </section>

      <section className="session-report__section">
        <h3 className="session-report__section-title">Back View</h3>
        {backRows.length === 0 ? <div className="session-report__empty">No back check-ins yet.</div> : null}
        {backRows.map((row) => (
          <article key={row.regionId} className="session-report__region-block regionBlock">
            <div className="session-report__region-head">
              <strong>{row.name}</strong>
              <span>{row.intensity}/10</span>
            </div>
            <div className="session-report__intensity-bar-wrap">
              <div className={`session-report__intensity-bar ${intensityClass(row.intensity)}`} />
            </div>
            {row.tags.length ? <div className="session-report__tags">Tags: {row.tags.join(", ")}</div> : null}
            {row.note.trim() ? <div className="session-report__note">{row.note}</div> : null}
          </article>
        ))}
      </section>

      <footer className="session-report__footer">Exported from FlowMap</footer>
    </div>
  );
}
