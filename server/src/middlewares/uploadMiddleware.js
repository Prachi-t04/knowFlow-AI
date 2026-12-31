import multer from "multer";

export const MAX_PDF_FILE_SIZE = 15 * 1024 * 1024; // 15 MB

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const hasPdfMime = file.mimetype === "application/pdf";
  const hasPdfExt = file.originalname.toLowerCase().endsWith(".pdf");

  if (!hasPdfMime || !hasPdfExt) {
    const error = new Error("Only PDF files (.pdf) are allowed");
    error.statusCode = 400;
    return cb(error, false);
  }

  return cb(null, true);
};

export const uploadPdf = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_PDF_FILE_SIZE, files: 1 },
});
