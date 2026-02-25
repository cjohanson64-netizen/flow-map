import { useMemo, useState } from "react";
import JsonBlock from "./JsonBlock.jsx";
import "./GraphInspector.css";
import {
  allKinds,
  allLabels,
  budsForNode,
  groupEdges,
  inEdges,
  leavesForNode,
  outEdges,
} from "../tat/graphSelectors.js";

function edgeMatchesText(edge, text) {
  if (!text) return true;
  const q = text.toLowerCase();
  return [edge.from, edge.to, edge.label, edge.key]
    .filter(Boolean)
    .some((part) => String(part).toLowerCase().includes(q));
}

function filterEdges(edges, text) {
  return edges.filter((edge) => edgeMatchesText(edge, text));
}

function GroupedEdges({ title, grouped }) {
  const kinds = Object.keys(grouped);

  return (
    <section>
      <h3 className="graph-inspector__h3">{title}</h3>
      {kinds.length === 0 ? (
        <div className="graph-inspector__empty">No edges.</div>
      ) : (
        kinds.map((kind) => {
          const labels = Object.keys(grouped[kind]);

          return (
            <details key={kind} className="graph-inspector__details" open>
              <summary className="graph-inspector__summary">
                {kind} ({labels.reduce((count, label) => count + grouped[kind][label].length, 0)})
              </summary>
              <div className="graph-inspector__details-body">
                {labels.map((label) => (
                  <details key={`${kind}-${label}`} className="graph-inspector__details-inner">
                    <summary className="graph-inspector__summary-inner">
                      {label} ({grouped[kind][label].length})
                    </summary>
                    <JsonBlock data={grouped[kind][label]} />
                  </details>
                ))}
              </div>
            </details>
          );
        })
      )}
    </section>
  );
}

export default function GraphInspector({ graph, selectedId }) {
  const [kindFilter, setKindFilter] = useState("all");
  const [labelFilter, setLabelFilter] = useState("all");
  const [textFilter, setTextFilter] = useState("");

  const kindOptions = useMemo(() => allKinds(graph), [graph]);
  const labelOptions = useMemo(() => allLabels(graph), [graph]);

  const edgeFilter = useMemo(
    () => ({
      ...(kindFilter !== "all" ? { kind: kindFilter } : {}),
      ...(labelFilter !== "all" ? { label: labelFilter } : {}),
    }),
    [kindFilter, labelFilter],
  );

  const outgoing = useMemo(
    () => filterEdges(outEdges(graph, selectedId, edgeFilter), textFilter),
    [graph, selectedId, edgeFilter, textFilter],
  );
  const incoming = useMemo(
    () => filterEdges(inEdges(graph, selectedId, edgeFilter), textFilter),
    [graph, selectedId, edgeFilter, textFilter],
  );

  const groupedOut = useMemo(() => groupEdges(outgoing), [outgoing]);
  const groupedIn = useMemo(() => groupEdges(incoming), [incoming]);

  const leaves = useMemo(() => leavesForNode(graph, selectedId), [graph, selectedId]);
  const buds = useMemo(() => budsForNode(graph, selectedId), [graph, selectedId]);

  return (
    <div>
      <div className="graph-inspector__header">Graph Inspector</div>
      <div className="graph-inspector__body">
        <section>
          <h3 className="graph-inspector__h3">Selected Node ID</h3>
          <div className="graph-inspector__value">{selectedId || "(none)"}</div>
        </section>

        <section className="graph-inspector__filters">
          <label className="graph-inspector__label">
            Kind
            <select
              className="graph-inspector__select"
              value={kindFilter}
              onChange={(event) => setKindFilter(event.target.value)}
            >
              <option value="all">All</option>
              {kindOptions.map((kind) => (
                <option key={kind} value={kind}>
                  {kind}
                </option>
              ))}
            </select>
          </label>

          <label className="graph-inspector__label">
            Label
            <select
              className="graph-inspector__select"
              value={labelFilter}
              onChange={(event) => setLabelFilter(event.target.value)}
            >
              <option value="all">All</option>
              {labelOptions.map((label) => (
                <option key={label} value={label}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label className="graph-inspector__label">
            Text
            <input
              className="graph-inspector__input"
              type="text"
              value={textFilter}
              onChange={(event) => setTextFilter(event.target.value)}
              placeholder="from/to/label"
            />
          </label>
        </section>

        <section>
          <h3 className="graph-inspector__h3">Leaves</h3>
          <JsonBlock data={leaves} />
        </section>

        <section>
          <h3 className="graph-inspector__h3">Buds</h3>
          <JsonBlock data={buds} />
        </section>

        <GroupedEdges title="Outgoing Edges" grouped={groupedOut} />
        <GroupedEdges title="Incoming Edges" grouped={groupedIn} />
      </div>
    </div>
  );
}
