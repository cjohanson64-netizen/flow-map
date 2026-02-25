# FlowMap

**Track the flow of energy in your body.**
A local-first interactive body mapping tool for reflective practice.

FlowMap allows users to explore physical regions of the body, view energetic overlays (chakras and meridians), and generate structured insights — all stored locally with no backend required.

---

## ✨ Features

### 🧍 Interactive Body Map

* Front and back views
* Region-based selection
* Guided Scan mode (top → bottom progression)

### 🌈 Energetic Overlays

* Seven classic chakra centers
* Twelve Chinese meridians (mirrored for back view)
* Color-coded elemental tagging (Fire, Wood, Earth, etc.)

### 🧠 Insight Engine

* Deterministic mapping from:

  * Region → Anatomy systems
  * Region → Chakras
  * Region → Meridians
* Reflection prompts generated from structured ontology
* No AI hallucination — fully rule-based

### 📝 Session Tracking

* Intensity scale (0–10)
* Custom notes
* Tag selection (Calm, Tight, Warm, etc.)
* Save sessions locally
* Persistent history (localStorage)

---

## 🏗 Architecture

FlowMap is built around a structural separation principle:

* **TAT (TryAngleTree)** → Structure & semantic relationships
* **JSX (React)** → Rendering & projection
* **CSS** → Visual aesthetic & theme

All body regions, overlays, and conceptual mappings are defined in TAT files and interpreted at runtime.

### Core Systems

* Canonical body models (front + back)
* Chakra overlay system
* Meridian overlay system
* Anatomy concept system
* Deterministic analysis engine
* Local session history

No backend. No authentication. No external database.

---

## 🗂 Project Structure

```
app/
  src/
    features/
      FlowMapDebug/
        components/
    tat/
      flowmap/
        canonical/
        overlays/
        concepts/
```

* `canonical/` → body region geometry
* `overlays/` → chakras, meridians, anatomy pathways
* `concepts/` → insight definitions & prompts

---

## 🚀 Getting Started

### Install

```bash
cd app
npm install
```

### Run locally

```bash
npm run dev
```

### Build

```bash
npm run build
```

---

## 🌍 Deployment

Recommended: **Vercel**

* Root directory: `app`
* Build command: `npm run build`
* Output directory: `dist`

FlowMap is fully client-side and deploys easily to any static host.

---

## 📦 Data Persistence

All session data is stored locally:

```
localStorage key: flowmap.history.v1
```

No data leaves the user’s device.

---

## 🧭 Design Philosophy

FlowMap is designed as:

* A reflective tool, not a diagnostic system
* Structurally explicit
* Deterministic rather than generative
* Private-first and offline-capable

The goal is to support awareness, not provide medical claims.

---

## 🔮 Future Directions

* Trend analytics over time
* Session summaries
* PDF export
* Practitioner customization layer
* Expanded energetic schools

---

## 📄 License

(Choose one — MIT is common for open tools.)

---

## 👤 Author

Carl Biggers-Johanson
Built with TryAngle Systems
