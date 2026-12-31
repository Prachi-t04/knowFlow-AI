import mongoose from "mongoose";
import Document from "../models/Document.js";
import {
  deleteFromCloudinary,
  uploadPdfToCloudinary,
} from "../services/cloudinaryService.js";

const ALLOWED_STATUSES = ["uploaded", "processing", "processed", "failed"];

const isValidPdfBuffer = (buffer) =>
  Buffer.isBuffer(buffer) &&
  buffer.length >= 5 &&
  buffer.subarray(0, 5).toString("ascii") === "%PDF-";

const formatDocument = (doc) => {
  const plain = typeof doc.toObject === "function" ? doc.toObject() : doc;
  return {
    ...plain,
    viewUrl: plain.fileUrl || null,
    downloadUrl: plain.fileUrl || null,
  };
};

export const uploadDocument = async (req, res) => {
  let cloudinaryPublicId = null;

  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ message: "Please attach a PDF file under field 'file'" });
    }

    if (!isValidPdfBuffer(req.file.buffer)) {
      return res
        .status(400)
        .json({ message: "Uploaded file is not a valid PDF document" });
    }

    // 1. Upload PDF to Cloudinary first so we have fileUrl + public_id
    const uploaded = await uploadPdfToCloudinary(
      req.file.buffer,
      req.file.originalname
    );
    cloudinaryPublicId = uploaded.cloudinaryPublicId;

    // 2. Create MongoDB record with fileUrl already attached
    const doc = await Document.create({
      uploadedBy: req.user._id,
      originalName: req.file.originalname,
      fileUrl: uploaded.fileUrl,
      cloudinaryPublicId,
      fileSize: req.file.size,
      status: "uploaded",
      chunkCount: 0,
      errorMessage: null,
    });

    // Checkpoint 5+ will run RAG ingestion -> chunk -> upsert Pinecone -> set status: "processed"
    return res.status(201).json({ document: formatDocument(doc) });
  } catch (error) {
    // Clean up orphaned Cloudinary file if DB creation failed after upload
    if (cloudinaryPublicId) {
      await deleteFromCloudinary(cloudinaryPublicId).catch((cleanupError) => {
        console.error("Cloudinary cleanup error:", cleanupError.message);
      });
    }

    console.error("Upload error:", error);
    const statusCode =
      error.statusCode && error.statusCode >= 400 ? error.statusCode : 500;
    return res.status(statusCode).json({
      message: error.message || "Failed to upload PDF",
    });
  }
};

export const listDocuments = async (req, res) => {
  try {
    const isAdmin = req.user.role === "admin";
    const filter = {};

    if (isAdmin) {
      if (req.query.status !== undefined && req.query.status !== "") {
        const requestedStatus = String(req.query.status).trim().toLowerCase();
        if (!ALLOWED_STATUSES.includes(requestedStatus)) {
          return res.status(400).json({
            message: `Invalid status filter. Allowed values: ${ALLOWED_STATUSES.join(", ")}`,
          });
        }
        filter.status = requestedStatus;
      }
    } else {
      filter.status = "processed";
    }

    const docs = await Document.find(filter)
      .populate("uploadedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      documents: docs.map(formatDocument),
    });
  } catch (error) {
    console.error("List documents error:", error);
    return res.status(500).json({ message: "Failed to load documents" });
  }
};

export const getDocumentById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid document ID" });
    }

    const doc = await Document.findById(req.params.id).populate(
      "uploadedBy",
      "name email"
    );

    if (!doc) {
      return res.status(404).json({ message: "Document not found" });
    }

    if (req.user.role !== "admin" && doc.status !== "processed") {
      return res.status(403).json({ message: "You do not have access to this document" });
    }

    return res.status(200).json({
      document: formatDocument(doc),
    });
  } catch (error) {
    console.error("Get document error:", error);
    return res.status(500).json({ message: "Failed to load document" });
  }
};
