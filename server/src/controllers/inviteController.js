import crypto from "crypto";
import mongoose from "mongoose";
import Invite from "../models/Invite.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const createInvite = async (req, res) => {
  try {
    const { email, expiresInDays = 7 } = req.body || {};
    const days = Number(expiresInDays);

    if (!Number.isFinite(days) || days < 1 || days > 90) {
      return res.status(400).json({ message: "expiresInDays must be between 1 and 90" });
    }

    let normalizedEmail = null;
    if (email !== undefined && email !== null && email !== "") {
      if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim().toLowerCase())) {
        return res.status(400).json({ message: "Please provide a valid email address" });
      }
      normalizedEmail = email.trim().toLowerCase();
    }

    const token = crypto.randomBytes(16).toString("hex");
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    const invite = await Invite.create({
      token,
      email: normalizedEmail,
      createdBy: req.user._id,
      expiresAt,
      usedAt: null,
    });

    return res.status(201).json({ invite });
  } catch (error) {
    console.error("Create invite error:", error);
    return res.status(500).json({ message: "Failed to create invite" });
  }
};

export const listInvites = async (_req, res) => {
  try {
    const invites = await Invite.find()
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({ invites });
  } catch (error) {
    console.error("List invites error:", error);
    return res.status(500).json({ message: "Failed to load invites" });
  }
};

export const deleteInvite = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid invite ID" });
    }

    const invite = await Invite.findByIdAndDelete(req.params.id);
    if (!invite) {
      return res.status(404).json({ message: "Invite not found" });
    }

    return res.status(200).json({ message: "Invite deleted" });
  } catch (error) {
    console.error("Delete invite error:", error);
    return res.status(500).json({ message: "Failed to delete invite" });
  }
};
