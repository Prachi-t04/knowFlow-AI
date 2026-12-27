import mongoose from "mongoose";

const inviteSchema = new mongoose.Schema(
  {
    token: {
      type: String,
      unique: true,
      trim: true,
      required: true,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    usedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const inviteModel = mongoose.model("Invite", inviteSchema);
export default inviteModel;
