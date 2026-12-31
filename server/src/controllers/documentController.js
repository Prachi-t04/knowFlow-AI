import Document from "../models/Document.js";
import {
  deleteFromCloudinary,
  uploadPdfToCloudinary,
} from "../services/cloudinaryService.js";

const isValidPdfBuffer = (buffer) =>
  Buffer.isBuffer(buffer) &&
  buffer.length >= 5 &&
  buffer.subarray(0, 5).toString("ascii") === "%PDF-";

export const uploadDocument = async (req, res) => {
  let cloudinaryPublicId = null;

  try {
    if (!req.file) {
      return res.status(400).json({ message: "Please attach a PDF file under field 'file'" });
    }

    if (!isValidPdfBuffer(req.file.buffer)) {
      return res.status(400).json({ message: "Uploaded file is not a valid PDF document" });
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

    // Checkpoint 4.3+ will add metadata routes and RAG ingestion pipeline
    return res.status(201).json({ document: doc });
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
