import ChatBox from "../components/ChatBox.jsx";

export default function Chat() {
  return (
    <section>
      <div className="page-head">
        <div>
          <h2>Ask BillAI</h2>
          <p className="muted">Answers and predictions grounded in your billing data.</p>
        </div>
      </div>
      <ChatBox />
    </section>
  );
}
