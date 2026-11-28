export function notFoundHandler(req, res) {
  return res.status(404).json({
    message: `No route matches ${req.method} ${req.originalUrl}.`,
  });
}

export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) return;

  if (error?.name === "ZodError") {
    return res.status(400).json({
      message: "Some submitted information is invalid.",
      errors: error.flatten?.().fieldErrors || [],
    });
  }

  if (error?.name === "MulterError") {
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "The uploaded file is too large."
        : "The uploaded file could not be accepted.";

    return res.status(400).json({ message });
  }

  if (error?.code === "23505") {
    return res.status(409).json({ message: "A record with that value already exists." });
  }

  if (error?.code === "23503") {
    return res.status(400).json({ message: "A referenced record does not exist." });
  }

  if (error?.code === "23514") {
    return res.status(400).json({ message: "The submitted value violates a data rule." });
  }

  const status = Number.isInteger(error?.status) ? error.status : 500;

  if (status >= 500) {
    console.error(error);
  }

  return res.status(status).json({
    message: status >= 500 ? "An unexpected server error occurred." : error.message,
  });
}