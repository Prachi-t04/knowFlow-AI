import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { clearAuthCookie, extractCookieToken } from "../utils/authCookie.js";

const protect = async (req, res, next) => {
  try {
    const token = extractCookieToken(req);
    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not set in environment variables");
      return res.status(500).json({ message: "Server authentication misconfigured" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) {
      clearAuthCookie(res);
      return res.status(401).json({ message: "User not found or inactive" });
    }

    const currentTokenVersion = user.tokenVersion ?? 0;
    if (
      typeof decoded.tokenVersion !== "number" ||
      decoded.tokenVersion !== currentTokenVersion
    ) {
      clearAuthCookie(res);
      return res.status(401).json({ message: "Session expired, please log in again" });
    }

    req.user = user;
    return next();
  } catch (_error) {
    clearAuthCookie(res);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

export default protect;
