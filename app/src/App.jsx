import { useEffect, useState } from "react";
import FlowMapDebugDirectory from "./features/FlowMapDebug/Directory.jsx";
import Logo from "./assets/TAT Logo.svg";
import "./App.css";

const THEME_STORAGE_KEY = "flowmap.ui.theme.v1";

export default function App() {
  const [theme, setTheme] = useState(() => {
    if (typeof window === "undefined") return "dark";
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "light" ? "light" : "dark";
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  return (
    <div className="app-page">
      <header className="app-hero">
        <div className="app-hero-left">
          <img src={Logo} alt="TAT Logo" className="logo" />
          <div>
            <h1 className="app-title">FlowMap</h1>
            <p className="app-subtitle">Track the flow of energy in your body</p>
            <p className="app-subtitle app-subtitle--secondary">Powered by TryAngleTree</p>
          </div>
        </div>
        <div>
          <div className="app-theme-group">
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`app-theme-btn${theme === "dark" ? " app-theme-btn--active" : ""}`}
            >
              Dark
            </button>
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`app-theme-btn${theme === "light" ? " app-theme-btn--active" : ""}`}
            >
              Light
            </button>
          </div>
        </div>
      </header>
      <main className="app-shell">
        <FlowMapDebugDirectory theme={theme} />
      </main>
    </div>
  );
}
