import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/errors";
import { safeLogger } from "../utils/logger";

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    safeLogger.warn("Handled application error", {
      path: req.path,
      method: req.method,
      code: err.code,
      statusCode: err.statusCode,
      message: err.message,
    });
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.expose ? err.message : "Request failed",
      },
    });
  }

  safeLogger.error("Unhandled server error", {
    path: req.path,
    method: req.method,
    error: err instanceof Error ? err.message : "Unknown error",
  });

  return res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected internal error occurred.",
    },
  });
}
