import { Router } from "express";
import protect from "../middlewares/authMiddleware.js";
import { requireAdmin } from "../middlewares/roleMiddleware.js";
import { uploadPdf } from "../middlewares/uploadMiddleware.js";
import { uploadDocument } from "../controllers/documentController.js";

const router = Router();

router.post("/upload", protect, requireAdmin, uploadPdf.single("file"), uploadDocument);

export default router;
