import { useEffect, useMemo, useState } from "react";
import Layout from "./components/Layout.jsx";
import BodyMapCanvas from "./components/BodyMapCanvas.jsx";
import DetailsPanel from "./components/DetailsPanel.jsx";
import HistoryPanel from "./components/HistoryPanel.jsx";
import MobileTabBar from "./components/MobileTabBar.jsx";
import JsonBlock from "./components/JsonBlock.jsx";
import { loadTatGraph } from "./tat/tatAdapter.js";
import { loadCheckins, saveCheckins } from "./storage/checkinsStorage.js";
import {
  getCanonicalRegions,
  getConceptsForPathways,
  getRegionPathways,
} from "./tat/flowmapQueries.js";
import { getInsightsForRegion } from "./tat/insightEngine.js";
import "./Directory.css";

const rootTatUrl = "/tat/flowmap/root.tat";
const MERIDIANS_OVERLAY_STORAGE_KEY = "flowmap.ui.showMeridiansOverlay.v1";
const HISTORY_STORAGE_KEY = "flowmap.history.v1";
const MOBILE_BREAKPOINT_QUERY = "(max-width: 899px)";

function loadHistory() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function sortByScanOrder(list) {
  const withIndex = list.map((region, idx) => ({ ...region, __idx: idx }));
  withIndex.sort((a, b) => {
    const aOrder = Number.isFinite(a.scanOrder) ? a.scanOrder : Number.POSITIVE_INFINITY;
    const bOrder = Number.isFinite(b.scanOrder) ? b.scanOrder : Number.POSITIVE_INFINITY;
    if (aOrder !== bOrder) return aOrder - bOrder;
    return a.__idx - b.__idx;
  });
  return withIndex;
}

function ErrorPanel({ error }) {
  return (
    <div className="directory-error-wrap">
      <h2 className="directory-error-title">FlowMap Debug unavailable</h2>
      <p className="directory-error-text">{error?.message || "Unknown error"}</p>
      <p className="directory-error-text">
        Implement <code>loadTatGraph()</code> in <code>tatAdapter.js</code> and return the
        normalized graph shape.
      </p>
      <JsonBlock data={{ rootTatUrl }} />
    </div>
  );
}

export default function FlowMapDebugDirectory({ theme = "dark" }) {
  const [graph, setGraph] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedRegionId, setSelectedRegionId] = useState("");
  const [view, setView] = useState("front");
  const [scanIndex, setScanIndex] = useState(0);
  const [checkins, setCheckins] = useState(() => loadCheckins());
  const [history, setHistory] = useState(() => loadHistory());
  const [mobileTab, setMobileTab] = useState("body");
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia(MOBILE_BREAKPOINT_QUERY).matches;
  });
  const [enabledPacks, setEnabledPacks] = useState({
    "overlay.anatomy.systems": true,
    "overlay.chakra.7classic": true,
    "overlay.tcm.meridians": true,
  });
  const [showMeridiansOverlay, setShowMeridiansOverlay] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(MERIDIANS_OVERLAY_STORAGE_KEY) === "1";
  });

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const nextGraph = await loadTatGraph({ rootTatUrl });
        if (!active) {
          return;
        }
        setGraph(nextGraph);
      } catch (err) {
        if (!active) {
          return;
        }
        setError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(
      MERIDIANS_OVERLAY_STORAGE_KEY,
      showMeridiansOverlay ? "1" : "0",
    );
  }, [showMeridiansOverlay]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const media = window.matchMedia(MOBILE_BREAKPOINT_QUERY);
    const onChange = (event) => setIsMobile(event.matches);
    setIsMobile(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  }, [history]);

  const regions = useMemo(() => getCanonicalRegions(graph), [graph]);
  const guidedOrderedRegions = useMemo(() => {
    const front = sortByScanOrder(regions.filter((region) => region.side === "front"));
    const back = sortByScanOrder(regions.filter((region) => region.side === "back"));
    return [...front, ...back];
  }, [regions]);

  useEffect(() => {
    if (!selectedRegionId && regions.length > 0) {
      setSelectedRegionId(regions[0].id);
    }
  }, [regions, selectedRegionId]);

  useEffect(() => {
    if (guidedOrderedRegions.length === 0) return;
    const selectedIndex = guidedOrderedRegions.findIndex((region) => region.id === selectedRegionId);
    const nextIndex =
      selectedIndex >= 0 ? selectedIndex : scanIndex < guidedOrderedRegions.length ? scanIndex : 0;
    setScanIndex(nextIndex);
    const nextRegion = guidedOrderedRegions[nextIndex];
    if (!nextRegion || nextRegion.id === selectedRegionId) return;
    setView(nextRegion.side);
    setSelectedRegionId(nextRegion.id);
  }, [guidedOrderedRegions, selectedRegionId, scanIndex]);

  const pathways = useMemo(() => {
    if (!selectedRegionId) {
      return [];
    }
    return getRegionPathways(graph, selectedRegionId);
  }, [graph, selectedRegionId]);

  const concepts = useMemo(
    () => getConceptsForPathways(graph, pathways),
    [graph, pathways],
  );
  const selectedRegionName = useMemo(() => {
    if (!selectedRegionId) return "";
    const selectedRegion = regions.find((region) => region.id === selectedRegionId);
    return selectedRegion?.name || selectedRegionId;
  }, [regions, selectedRegionId]);
  const insights = useMemo(
    () => getInsightsForRegion(graph, selectedRegionId),
    [graph, selectedRegionId],
  );
  const activePathways = insights?.activePathways || [];

  function onTogglePack(packId) {
    setEnabledPacks((prev) => ({ ...prev, [packId]: !prev[packId] }));
  }

  function onUpdateCheckin(regionId, patch) {
    if (!regionId) return;
    setCheckins((prev) => {
      const previous = prev?.[regionId] || {};
      const next = {
        ...(prev || {}),
        [regionId]: {
          ...previous,
          ...(patch || {}),
          updatedAt: new Date().toISOString(),
        },
      };
      saveCheckins(next);
      return next;
    });
  }

  function onSaveSession(payload) {
    if (!selectedRegionId) return;
    const entry = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      view,
      regionId: selectedRegionId,
      regionName: selectedRegionName || selectedRegionId,
      intensity: Number(payload?.intensity) || 0,
      notes: String(payload?.notes || ""),
      chakras: Array.isArray(payload?.chakras) ? payload.chakras : [],
      meridians: Array.isArray(payload?.meridians) ? payload.meridians : [],
    };
    setHistory((prev) => [entry, ...(prev || [])]);
  }

  function onDeleteHistoryEntry(entryId) {
    setHistory((prev) => (prev || []).filter((entry) => entry?.id !== entryId));
  }

  function onClearHistory() {
    if (typeof window !== "undefined" && !window.confirm("Clear all history entries?")) return;
    setHistory([]);
  }

  function selectRegion(nextRegionId) {
    setSelectedRegionId(nextRegionId);
    const selectedRegion = regions.find((region) => region.id === nextRegionId);
    if (selectedRegion?.side && selectedRegion.side !== view) {
      setView(selectedRegion.side);
    }
    const idx = guidedOrderedRegions.findIndex((region) => region.id === nextRegionId);
    if (idx >= 0) setScanIndex(idx);
  }

  function onGuidedNext() {
    if (!guidedOrderedRegions.length) return;
    const nextIndex = (scanIndex + 1) % guidedOrderedRegions.length;
    const nextRegion = guidedOrderedRegions[nextIndex];
    if (!nextRegion) return;
    setScanIndex(nextIndex);
    setView(nextRegion.side);
    setSelectedRegionId(nextRegion.id);
  }

  function onGuidedPrev() {
    if (!guidedOrderedRegions.length) return;
    const prevIndex = (scanIndex - 1 + guidedOrderedRegions.length) % guidedOrderedRegions.length;
    const prevRegion = guidedOrderedRegions[prevIndex];
    if (!prevRegion) return;
    setScanIndex(prevIndex);
    setView(prevRegion.side);
    setSelectedRegionId(prevRegion.id);
  }

  function onGuidedRestart() {
    if (!guidedOrderedRegions.length) return;
    setScanIndex(0);
    setView(guidedOrderedRegions[0].side);
    setSelectedRegionId(guidedOrderedRegions[0].id);
  }

  if (error) {
    return <ErrorPanel error={error} />;
  }

  if (loading) {
    return <div className="directory-status">Loading FlowMap graph...</div>;
  }

  const bodyPanel = (
    <BodyMapCanvas
      regions={regions}
      graph={graph}
      selectedId={selectedRegionId}
      onSelect={selectRegion}
      view={view}
      onViewChange={setView}
      activePathways={activePathways}
      enabledPacks={enabledPacks}
      onTogglePack={onTogglePack}
      showMeridiansOverlay={showMeridiansOverlay}
      onToggleMeridiansOverlay={() => setShowMeridiansOverlay((v) => !v)}
    />
  );

  const insightsPanel = (
    <div className="directory-insights-column">
      <DetailsPanel
        selectedRegionId={selectedRegionId}
        selectedRegionName={selectedRegionName}
        onGuidedPrev={onGuidedPrev}
        onGuidedNext={onGuidedNext}
        onGuidedRestart={onGuidedRestart}
        scanIndex={scanIndex}
        scanCount={guidedOrderedRegions.length}
        pathways={pathways}
        concepts={concepts}
        insights={insights}
        graph={graph}
        checkins={checkins}
        onUpdateCheckin={onUpdateCheckin}
        onSaveSession={onSaveSession}
      />
    </div>
  );

  const historyPanel = (
    <HistoryPanel
      history={history}
      onDeleteEntry={onDeleteHistoryEntry}
      onClearAll={onClearHistory}
    />
  );

  if (isMobile) {
    return (
      <div className="directory-mobile">
        <div className="directory-mobile__panel">
          {mobileTab === "body" ? (
            <div className="directory-mobile-panel directory-mobile-panel--body">{bodyPanel}</div>
          ) : null}
          {mobileTab === "insights" ? (
            <div className="directory-mobile-panel directory-mobile-panel--insights">{insightsPanel}</div>
          ) : null}
          {mobileTab === "history" ? (
            <div className="directory-mobile-panel directory-mobile-panel--history">{historyPanel}</div>
          ) : null}
        </div>
        <MobileTabBar activeTab={mobileTab} onChange={setMobileTab} />
      </div>
    );
  }

  return (
    <Layout
      theme={theme}
      left={bodyPanel}
      middle={insightsPanel}
      right={historyPanel}
    />
  );
}
