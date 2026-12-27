import { Router } from "express";
import {
  getMe,
  login,
  logout,
  logoutAll,
  register,
  updatePreferences,
} from "../controllers/authController.js";
import protect from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.patch("/preferences", protect, updatePreferences);
router.post("/logout", logout);
router.post("/logout-all", protect, logoutAll);

export default router;
