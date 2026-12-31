import cloudinary, { ensureCloudinaryConfigured } from "../config/cloudinary.js";

const PDF_FOLDER = "knowflow-ai/pdfs";

const buildPublicId = (originalName = "document.pdf") => {
  const baseName = originalName
    .replace(/\.pdf$/i, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 80);

  return `${Date.now()}-${baseName || "document"}.pdf`;
};

export const uploadPdfToCloudinary = (buffer, originalName) => {
  return new Promise((resolve, reject) => {
    try {
      ensureCloudinaryConfigured();
    } catch (error) {
      return reject(error);
    }

    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
      const error = new Error("PDF file buffer is empty");
      error.statusCode = 400;
      return reject(error);
    }

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: PDF_FOLDER,
        resource_type: "raw",
        public_id: buildPublicId(originalName),
        overwrite: false,
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result?.secure_url || !result?.public_id) {
          return reject(new Error("Cloudinary returned an incomplete upload response"));
        }
        return resolve({
          fileUrl: result.secure_url,
          cloudinaryPublicId: result.public_id,
        });
      }
    );

    stream.on("error", reject);
    stream.end(buffer);
  });
};

export const deleteFromCloudinary = async (publicId) => {
  if (!publicId) return null;
  ensureCloudinaryConfigured();
  return cloudinary.uploader.destroy(publicId, { resource_type: "raw" });
};
