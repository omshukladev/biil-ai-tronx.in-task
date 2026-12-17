import { Router } from "express";
import { ask, getHistory } from "../controllers/chat.controller.js";

const router = Router();

router.post("/chat", ask);
router.get("/chat/history", getHistory);

export default router;
