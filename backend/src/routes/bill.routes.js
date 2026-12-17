import { Router } from "express";
import { listBills, getSummary } from "../controllers/bill.controller.js";

const router = Router();

router.get("/bills", listBills);
router.get("/summary", getSummary);

export default router;
