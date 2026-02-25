import { useMemo, useState } from "react";
import "./HistoryPanel.css";

function formatDate(timestamp) {
  if (!Number.isFinite(Number(timestamp))) return "Unknown date";
  return new Date(Number(timestamp)).toLocaleString();
}

function toViewLabel(view) {
  return view === "back" ? "Back" : "Front";
}

function toOrganLabel(parts) {
  if (!Array.isArray(parts) || !parts.length) return "";
  return parts.map((part) => String(part).replace(/_/g, " ")).join(" / ");
}

export default function HistoryPanel({ history = [], onDeleteEntry = () => {}, onClearAll = () => {} }) {
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const items = useMemo(
    () => [...history].sort((a, b) => Number(b?.timestamp || 0) - Number(a?.timestamp || 0)),
    [history],
  );

  function toggleExpanded(entryId) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(entryId)) next.delete(entryId);
      else next.add(entryId);
      return next;
    });
  }

  return (
    <div className="history-panel">
      <div className="history-panel__header">
        <span>Session History</span>
        <button type="button" className="history-panel__clear-btn" onClick={onClearAll}>
          Clear All
        </button>
      </div>

      <div className="history-panel__list">
        {!items.length ? (
          <div className="history-panel__empty">No saved sessions yet.</div>
        ) : (
          items.map((entry) => {
            const expanded = expandedIds.has(entry.id);
            return (
              <article key={entry.id} className="history-panel__item">
                <div className="history-panel__item-head">
                  <button
                    type="button"
                    className="history-panel__expand-btn"
                    onClick={() => toggleExpanded(entry.id)}
                  >
                    {expanded ? "Hide" : "Show"}
                  </button>
                  <div className="history-panel__item-meta">
                    <div className="history-panel__date">{formatDate(entry.timestamp)}</div>
                    <div className="history-panel__region">
                      {entry.regionName || entry.regionId} ({toViewLabel(entry.view)})
                    </div>
                  </div>
                  <div className="history-panel__intensity">{Number(entry.intensity) || 0}/10</div>
                  <button
                    type="button"
                    className="history-panel__delete-btn"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label="Delete history entry"
                  >
                    🗑
                  </button>
                </div>

                {expanded ? (
                  <div className="history-panel__item-body">
                    {entry.notes ? <div className="history-panel__notes">{entry.notes}</div> : null}
                    <div className="history-panel__section">
                      <div className="history-panel__section-title">Chakras</div>
                      {!entry.chakras?.length ? (
                        <div className="history-panel__empty-inline">None</div>
                      ) : (
                        <div className="history-panel__chip-wrap">
                          {entry.chakras.map((chakra) => (
                            <span key={chakra.id} className="history-panel__chip">
                              <svg className="history-panel__dot" viewBox="0 0 10 10" aria-hidden="true">
                                <circle cx="5" cy="5" r="5" fill={chakra.color || "#999"} />
                              </svg>
                              {chakra.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="history-panel__section">
                      <div className="history-panel__section-title">Meridians</div>
                      {!entry.meridians?.length ? (
                        <div className="history-panel__empty-inline">None</div>
                      ) : (
                        <div className="history-panel__stack">
                          {entry.meridians.map((meridian) => (
                            <div key={meridian.id} className="history-panel__meridian-row">
                              <span>{meridian.name}</span>
                              {meridian.element ? (
                                <span className="history-panel__element">{meridian.element}</span>
                              ) : null}
                              {toOrganLabel(meridian.organPair) ? (
                                <div className="history-panel__organ">{toOrganLabel(meridian.organPair)}</div>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
