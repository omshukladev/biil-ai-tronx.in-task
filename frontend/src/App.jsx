import { useEffect, useRef, useState } from "react";
import Dashboard from "./pages/Dashboard.jsx";
import Notifications from "./pages/Notifications.jsx";
import Chat from "./pages/Chat.jsx";
import Icon from "./components/Icon.jsx";

const VIEWS = [
  { id: "dashboard", index: "01", label: "Daily sales", title: "Daily sales", icon: "ledger", Component: Dashboard },
  { id: "notifications", index: "02", label: "Briefings", title: "Briefings", icon: "briefing", Component: Notifications },
  { id: "chat", index: "03", label: "Ask BillAI", title: "Ask BillAI", icon: "ask", Component: Chat }
];

export default function App() {
  const [view, setView] = useState("dashboard");
  const firstRender = useRef(true);
  const mainRef = useRef(null);
  const active = VIEWS.find((v) => v.id === view);
  const Active = active.Component;

  useEffect(() => {
    document.title = `${active.title} · BillAI`;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const heading = mainRef.current?.querySelector("h1");
    heading?.focus();
  }, [active]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="rail">
        <div className="brand" translate="no">
          <span className="brand-mark" aria-hidden="true">
            <Icon name="ledger" size={20} />
          </span>
          <span className="brand-name">BillAI</span>
        </div>
        <span className="rail-context">{active.label}</span>
        <nav className="nav" aria-label="Primary">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`nav-item${view === v.id ? " is-active" : ""}`}
              aria-current={view === v.id ? "page" : undefined}
              onClick={() => {
                if (v.id !== view) setView(v.id);
              }}
            >
              <span className="nav-icon"><Icon name={v.icon} size={20} /></span>
              <span className="nav-index" aria-hidden="true">{v.index}</span>
              <span className="nav-label">{v.label}</span>
            </button>
          ))}
        </nav>
        <p className="rail-foot">Tools compute the figures. The model only narrates them.</p>
      </header>
      <main id="main" className="main" ref={mainRef}>
        <div className={`sheet${view === "chat" ? " sheet-chat" : ""}`}>
          <Active />
        </div>
      </main>
    </div>
  );
}
