import ChatBox from "../components/ChatBox.jsx";

export default function Chat() {
  return (
    <section className="view view-chat" aria-labelledby="ask-title">
      <header className="view-head">
        <div>
          <h1 id="ask-title" tabIndex={-1}>Ask BillAI</h1>
          <p className="view-sub">
            Answers grounded in your billing data. Each reply lists the tools and dates behind it.
          </p>
        </div>
      </header>
      <ChatBox />
    </section>
  );
}
