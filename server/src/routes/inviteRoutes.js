// server/src/routes/inviteRoutes.js
import { Router } from "express";
import {
  createInvite,
  deleteInvite,
  listInvites,
} from "../controllers/inviteController.js";
import protect from "../middlewares/authMiddleware.js";
import { requireAdmin } from "../middlewares/roleMiddleware.js";

const router = Router();

router.use(protect, requireAdmin);
router.post("/", createInvite);
router.get("/", listInvites);
router.delete("/:id", deleteInvite);

export default router;
