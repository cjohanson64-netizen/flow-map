import "./MobileTabBar.css";

const TABS = [
  { id: "body", label: "Body" },
  { id: "insights", label: "Insights" },
  { id: "history", label: "History" },
];

export default function MobileTabBar({ activeTab = "body", onChange = () => {} }) {
  return (
    <nav className="mobile-tab-bar" aria-label="FlowMap mobile tabs">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={`mobile-tab-bar__btn${activeTab === tab.id ? " mobile-tab-bar__btn--active" : ""}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
