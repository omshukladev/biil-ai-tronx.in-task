import { Router } from "express";
import { list, generate } from "../controllers/notification.controller.js";

const router = Router();

router.get("/notifications", list);
router.post("/notifications/generate", generate);

export default router;
