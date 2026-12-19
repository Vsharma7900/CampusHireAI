import multer from 'multer';

export const MAX_RESUME_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

function pdfFileFilter(req, file, cb) {
  if (file?.mimetype !== 'application/pdf') {
    const err = new Error('Only PDF files (application/pdf) are allowed.');
    err.statusCode = 400;
    return cb(err, false);
  }
  return cb(null, true);
}

/**
 * Multer memory-only PDF uploader (strictly <= 5MB, never writes to disk).
 */
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_RESUME_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: pdfFileFilter,
});

export default upload;
