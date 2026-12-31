import { Router } from "express";
import * as auth from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { loginLimiter, registerLimiter } from "../middleware/security.js";

export const authRoutes = Router()
  .post("/register", registerLimiter, auth.register)
  .post("/login", loginLimiter, auth.login)
  .post("/logout", auth.logout)
  .get("/google", auth.startGoogle)
  .get("/google/callback", auth.finishGoogle)
  .get("/me", requireAuth, auth.me)
  .patch("/me", requireAuth, auth.updateProfile)
  .put("/password", requireAuth, loginLimiter, auth.changePassword);
