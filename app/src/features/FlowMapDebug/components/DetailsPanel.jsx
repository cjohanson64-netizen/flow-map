import { useEffect, useMemo, useState } from "react";
import { getEnergeticConnections } from "../analysis/analysisEngine.js";
import { getAnatomyMatchDebug } from "../tat/insightEngine.js";
import "./DetailsPanel.css";

const CHECKIN_TAGS = ["Calm", "Tight", "Warm", "Cool", "Sharp", "Dull", "Tingling"];

function formatCheckinBodyPart(name, regionId) {
  const base = name || regionId || "";
  const viewLabel = String(regionId || "").startsWith("region.back.") ? "Back" : "Front";
  if (/\((Front|Back)\)\s*$/i.test(base)) return base;
  return `${base} (${viewLabel})`;
}

export default function DetailsPanel({
  selectedRegionId,
  selectedRegionName,
  onGuidedPrev = () => {},
  onGuidedNext = () => {},
  onGuidedRestart = () => {},
  scanIndex = 0,
  scanCount = 0,
  insights,
  graph,
  checkins = {},
  onUpdateCheckin = () => {},
  onSaveSession = () => {},
}) {
  const selectedCheckin = selectedRegionId ? checkins?.[selectedRegionId] || null : null;
  const intensity = Number.isFinite(Number(selectedCheckin?.intensity))
    ? Number(selectedCheckin?.intensity)
    : 0;
  const savedNote = typeof selectedCheckin?.note === "string" ? selectedCheckin.note : "";
  const savedTags = Array.isArray(selectedCheckin?.tags)
    ? selectedCheckin.tags.filter((tag) => typeof tag === "string")
    : [];
  const [noteDraft, setNoteDraft] = useState(savedNote);
  const energeticConnections = useMemo(
    () => getEnergeticConnections(graph, selectedRegionId),
    [graph, selectedRegionId],
  );
  const anatomyDebug = useMemo(
    () => getAnatomyMatchDebug(graph, selectedRegionId),
    [graph, selectedRegionId],
  );
  const showAnatomyDebug =
    typeof window !== "undefined" &&
    window.localStorage?.getItem("flowmap.debug.anatomyMatches") === "1";

  useEffect(() => {
    setNoteDraft(savedNote);
  }, [selectedRegionId, savedNote]);

  useEffect(() => {
    if (!selectedRegionId) return undefined;
    const timeout = window.setTimeout(() => {
      if (noteDraft === savedNote) return;
      onUpdateCheckin(selectedRegionId, { note: noteDraft });
    }, 400);
    return () => window.clearTimeout(timeout);
  }, [noteDraft, savedNote, selectedRegionId, onUpdateCheckin]);

  function onChangeIntensity(value) {
    if (!selectedRegionId) return;
    onUpdateCheckin(selectedRegionId, { intensity: Number(value) });
  }

  function onClearCheckin() {
    if (!selectedRegionId) return;
    setNoteDraft("");
    onUpdateCheckin(selectedRegionId, { intensity: 0, note: "", tags: [] });
  }

  function onToggleTag(tag) {
    if (!selectedRegionId) return;
    const hasTag = savedTags.includes(tag);
    const nextTags = hasTag ? savedTags.filter((item) => item !== tag) : [...savedTags, tag];
    onUpdateCheckin(selectedRegionId, { tags: nextTags });
  }

  const checkinBodyPart = formatCheckinBodyPart(selectedRegionName, selectedRegionId);

  function onSaveCurrentSession() {
    if (!selectedRegionId) return;
    onSaveSession({
      intensity,
      notes: noteDraft,
      chakras: energeticConnections.chakras.map((chakra) => ({
        id: chakra.id,
        name: chakra.name,
        color: chakra.color,
        index: chakra.index,
      })),
      meridians: energeticConnections.meridians.map((meridian) => ({
        id: meridian.id,
        name: meridian.name,
        element: meridian.element,
        organPair: Array.isArray(meridian.organPair) ? meridian.organPair : [],
      })),
    });
  }

  return (
    <div className="details-panel">
      <div className="details-panel__header">FlowMap</div>
      <div className="details-panel__body">
        <section className="details-panel__guided-bar">
          <button type="button" onClick={onGuidedPrev} className="details-panel__guided-btn">
            Prev
          </button>
          <button type="button" onClick={onGuidedNext} className="details-panel__guided-btn">
            Next
          </button>
          <button type="button" onClick={onGuidedRestart} className="details-panel__guided-btn">
            Restart
          </button>
          <span className="details-panel__guided-meta">
            {scanCount ? `${scanIndex + 1}/${scanCount}` : "0/0"}
          </span>
        </section>

        {selectedRegionId ? (
          <section className="details-panel__checkin-card">
            <h3 className="details-panel__h3">Check-in: {checkinBodyPart}</h3>
            <label className="details-panel__checkin-label">
              <span>
                Intensity <strong>{intensity}/10</strong>
              </span>
              <div className="details-panel__intensity-grid" role="group" aria-label="Intensity 1 to 10">
                {Array.from({ length: 10 }, (_, index) => {
                  const value = index + 1;
                  const active = value <= intensity;
                  return (
                    <button
                      key={value}
                      type="button"
                      className={`details-panel__intensity-box${active ? " details-panel__intensity-box--active" : ""}`}
                      onClick={() => onChangeIntensity(value)}
                      aria-pressed={active}
                      aria-label={`Set intensity to ${value}`}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
            </label>
            <label className="details-panel__checkin-label">
              <span>Note</span>
              <textarea
                rows={3}
                value={noteDraft}
                onChange={(event) => setNoteDraft(event.target.value)}
                placeholder="What do you notice here?"
                className="details-panel__note-input"
              />
            </label>
            <div className="details-panel__checkin-label">
              <span>Tags</span>
              <div className="details-panel__tag-row">
                {CHECKIN_TAGS.map((tag) => {
                  const active = savedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => onToggleTag(tag)}
                      className={`details-panel__tag-chip${active ? " details-panel__tag-chip--active" : ""}`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="details-panel__checkin-footer">
              <button type="button" onClick={onClearCheckin} className="details-panel__clear-btn">
                Clear
              </button>
            </div>
          </section>
        ) : null}

        <section>
          <div className="details-panel__insights-head">
            <h3 className="details-panel__h3">Insights</h3>
            <button
              type="button"
              className="details-panel__save-session-btn"
              onClick={onSaveCurrentSession}
              disabled={!selectedRegionId}
            >
              Save Session
            </button>
          </div>
          {!insights?.groups?.length ? (
            <div className="details-panel__empty">No insight groups for this region yet.</div>
          ) : (
            <div className="details-panel__groups">
              {insights.groups.map((group) => (
                <section key={group.packId} className="details-panel__group">
                  <div className="details-panel__group-header">
                    <div className="details-panel__group-title">
                      {group.packName || group.packId}{" "}
                      <span className="details-panel__group-meta">
                        ({group.category || "uncategorized"})
                      </span>
                    </div>
                  </div>

                 

                  <div className="details-panel__cards">
                    {group.concepts.map((concept) => (
                      <article key={concept.id} className="details-panel__card">
                        <div className="details-panel__meta-title">{concept.title || concept.id}</div>
                        {Array.isArray(concept.tags) && concept.tags.length > 0 ? (
                          <div className="details-panel__meta">tags: {concept.tags.join(", ")}</div>
                        ) : null}
                        {concept.description ? (
                          <div className="details-panel__description">{concept.description}</div>
                        ) : null}
                        {Array.isArray(concept.prompts) && concept.prompts.length > 0 ? (
                          <div className="details-panel__prompts">
                            {concept.prompts.slice(0, 3).map((prompt) => (
                              <div key={prompt} className="details-panel__prompt">
                                • {prompt}
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </section>

        {showAnatomyDebug ? (
          <section className="details-panel__group">
            <h3 className="details-panel__h3">Anatomy Match Debug</h3>
            <div className="details-panel__meta">
              selectedRegionId: {anatomyDebug.selectedRegionId || "—"}
            </div>
            <div className="details-panel__meta">currentView: {anatomyDebug.currentView || "—"}</div>
            <div className="details-panel__meta">
              matchedAnatomyPathwaysCount: {anatomyDebug.matchedAnatomyPathwaysCount}
            </div>
            <div className="details-panel__cards">
              {anatomyDebug.candidates.map((candidate) => (
                <article key={candidate.pathwayId} className="details-panel__card">
                  <div className="details-panel__meta-title">{candidate.pathwayId}</div>
                  <div className="details-panel__meta">view: {candidate.view || "—"}</div>
                  <div className="details-panel__meta">type: {candidate.type || "—"}</div>
                  <div className="details-panel__meta">typeof(regions): {candidate.regionsType}</div>
                  <div className="details-panel__meta">
                    Array.isArray(regions): {String(candidate.isArray)}
                  </div>
                  <div className="details-panel__meta">
                    firstTwo: {candidate.firstTwo.length ? candidate.firstTwo.join(", ") : "—"}
                  </div>
                  <div className="details-panel__meta">
                    matches: {candidate.matchesRegion ? "yes" : "no"}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <section className="details-panel__connection-card">
          <h3 className="details-panel__h3">Energetic Connections</h3>
          {!energeticConnections.chakras.length && !energeticConnections.meridians.length ? (
            <div className="details-panel__empty">No energetic overlays intersect this region.</div>
          ) : (
            <div className="details-panel__connection-body">
              {energeticConnections.chakras.length ? (
                <div>
                  <div className="details-panel__connection-heading">Chakras</div>
                  <div className="details-panel__connection-list">
                    {energeticConnections.chakras.map((chakra) => (
                      <div key={chakra.id} className="details-panel__connection-row">
                        <svg className="details-panel__chakra-dot" viewBox="0 0 10 10" aria-hidden="true">
                          <circle cx="5" cy="5" r="5" fill={chakra.color || "#999"} />
                        </svg>
                        <span>{chakra.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {energeticConnections.meridians.length ? (
                <div>
                  <div className="details-panel__connection-heading">Meridians</div>
                  <div className="details-panel__connection-list">
                    {energeticConnections.meridians.map((meridian) => (
                      <div key={meridian.id} className="details-panel__connection-row-stack">
                        <div className="details-panel__connection-row">
                          <span>{meridian.name}</span>
                          {meridian.element ? (
                            <span
                              className={`details-panel__element-badge details-panel__element-badge--${String(meridian.element).toLowerCase()}`}
                            >
                              {meridian.element}
                            </span>
                          ) : null}
                        </div>
                        {Array.isArray(meridian.organPair) && meridian.organPair.length ? (
                          <div className="details-panel__connection-meta">
                            Pair: {meridian.organPair.map((part) => String(part).replace(/_/g, " ")).join(" / ")}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {energeticConnections.prompts.length ? (
                <div>
                  <div className="details-panel__connection-heading">Reflection</div>
                  <div className="details-panel__connection-list">
                    {energeticConnections.prompts.map((prompt) => (
                      <div key={prompt} className="details-panel__prompt">
                        • {prompt}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
