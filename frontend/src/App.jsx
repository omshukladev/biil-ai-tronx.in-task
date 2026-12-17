import { useState } from "react";
import Dashboard from "./pages/Dashboard.jsx";
import Notifications from "./pages/Notifications.jsx";
import Chat from "./pages/Chat.jsx";

const TABS = [
  { id: "dashboard", label: "Dashboard", Component: Dashboard },
  { id: "notifications", label: "Notifications", Component: Notifications },
  { id: "chat", label: "Chat", Component: Chat }
];

export default function App() {
  const [tab, setTab] = useState("dashboard");
  const Active = TABS.find((t) => t.id === tab).Component;

  return (
    <div className="app">
      <header className="topbar">
        <h1>BillAI</h1>
        <nav className="tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tab${tab === t.id ? " active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>
      <main>
        <Active />
      </main>
    </div>
  );
}
