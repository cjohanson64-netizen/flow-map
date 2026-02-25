import "./Layout.css";

export default function Layout({ left, middle, right, theme = "dark" }) {
  return (
    <div className={`flow-layout flow-layout--${theme}`}>
      <div className="flow-layout__left">{left}</div>
      <div className="flow-layout__middle">{middle}</div>
      <div className="flow-layout__right">{right}</div>
    </div>
  );
}
