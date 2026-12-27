import Invite from "../models/Invite.js";
import User from "../models/User.js";
import { clearAuthCookie, setAuthCookie } from "../utils/authCookie.js";
import generateToken from "../utils/generateToken.js";

const ALLOWED_THEMES = ["dark", "light"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  themePreference: user.themePreference,
  isActive: user.isActive,
});

export const register = async (req, res) => {
  let claimedInviteId = null;

  try {
    const { name, email, password, token } = req.body || {};

    if (!name || !email || !password || !token) {
      return res
        .status(400)
        .json({ message: "Name, email, password, and invite token are required" });
    }

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof token !== "string"
    ) {
      return res.status(400).json({ message: "Invalid registration input types" });
    }

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedToken = token.trim();

    if (!trimmedName) {
      return res.status(400).json({ message: "Name is required" });
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ message: "Please provide a valid email address" });
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters long" });
    }

    const invite = await Invite.findOne({ token: trimmedToken });

    if (!invite) {
      return res.status(400).json({ message: "Invalid invite token" });
    }
    if (invite.usedAt) {
      return res.status(400).json({ message: "Invite token has already been used" });
    }
    if (new Date(invite.expiresAt) <= new Date()) {
      return res.status(400).json({ message: "Invite token has expired" });
    }
    if (invite.email && invite.email.toLowerCase() !== normalizedEmail) {
      return res
        .status(400)
        .json({ message: "Invite token does not match this email" });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res
        .status(409)
        .json({ message: "An account with this email already exists" });
    }

    // Atomically mark invite as used to prevent concurrent duplicate registrations
    const claimedInvite = await Invite.findOneAndUpdate(
      {
        _id: invite._id,
        usedAt: null,
        expiresAt: { $gt: new Date() },
      },
      { $set: { usedAt: new Date() } },
      { returnDocument: "after" }
    );

    if (!claimedInvite) {
      return res
        .status(400)
        .json({ message: "Invite token has already been used or expired" });
    }
    claimedInviteId = claimedInvite._id;

    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      password,
      role: "employee",
      themePreference: "dark",
    });

    const jwtToken = generateToken(user._id, user.role, user.tokenVersion ?? 0);
    setAuthCookie(res, jwtToken);

    return res.status(201).json({
      message: "Registration successful",
      user: formatUser(user),
    });
  } catch (error) {
    if (claimedInviteId) {
      await Invite.findByIdAndUpdate(claimedInviteId, { $set: { usedAt: null } }).catch(
        (rollbackErr) => console.error("Invite rollback error:", rollbackErr)
      );
    }

    if (error.code === 11000) {
      return res
        .status(409)
        .json({ message: "An account with this email already exists" });
    }
    if (error.name === "ValidationError") {
      const message = Object.values(error.errors)
        .map((e) => e.message)
        .join(", ");
      return res.status(400).json({ message });
    }

    console.error("Register error:", error);
    return res.status(500).json({ message: "Server error during registration" });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password || typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user || !user.isActive) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const jwtToken = generateToken(user._id, user.role, user.tokenVersion ?? 0);
    setAuthCookie(res, jwtToken);

    return res.status(200).json({
      message: "Login successful",
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Server error during login" });
  }
};

export const getMe = async (req, res) => {
  return res.status(200).json({ user: formatUser(req.user) });
};

export const updatePreferences = async (req, res) => {
  try {
    const { themePreference } = req.body || {};
    if (!ALLOWED_THEMES.includes(themePreference)) {
      return res.status(400).json({ message: "Invalid theme preference" });
    }

    req.user.themePreference = themePreference;
    await req.user.save();

    return res.status(200).json({
      user: formatUser(req.user),
    });
  } catch (error) {
    console.error("Update preferences error:", error);
    return res.status(500).json({ message: "Failed to update preferences" });
  }
};

export const logout = async (_req, res) => {
  clearAuthCookie(res);
  return res.status(200).json({ message: "Logged out" });
};

export const logoutAll = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
    clearAuthCookie(res);
    return res.status(200).json({ message: "Logged out from all devices" });
  } catch (error) {
    console.error("Logout all error:", error);
    return res.status(500).json({ message: "Failed to revoke sessions" });
  }
};
