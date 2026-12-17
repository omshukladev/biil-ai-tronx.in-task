import express from "express";
import cors from "cors";
import billRoutes from "./routes/bill.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import { errorHandler } from "./middleware/error.js";

const app = express();

const corsOrigin = (process.env.CORS_ORIGIN || "http://localhost:5173").trim();
const corsOptions =
  corsOrigin === "*"
    ? { origin: "*" }
    : { origin: corsOrigin.split(",").map((origin) => origin.trim().replace(/\/+$/, "")) };

app.use(cors(corsOptions));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.use("/api", billRoutes);
app.use("/api", chatRoutes);
app.use("/api", notificationRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use(errorHandler);

export default app;
