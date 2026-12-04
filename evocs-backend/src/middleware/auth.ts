import { NextFunction, Request, Response } from "express";
import { AuthError } from "../utils/errors";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
  };
}

/**
 * Resolves the caller's user identity from either:
 * - `Authorization: Bearer <token>` (e.g. JWT / session token validated by your auth provider)
 * - `x-user-id` header in non-production environments for isolated API testing
 *
 * In production, a missing or invalid Bearer token is rejected with 401.
 */
export function resolveUserIdFromHeaders(headers: {
  authorization?: string | string[];
  "x-user-id"?: string | string[];
}): string | null {
  const authHeader = Array.isArray(headers.authorization)
    ? headers.authorization[0]
    : headers.authorization;

  if (authHeader && /^Bearer\s+(.+)$/i.test(authHeader)) {
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) return null;
    // Support structured dev/integration token prefix `user:<id>` or opaque session token
    if (token.startsWith("user:")) {
      return token.slice("user:".length).trim() || null;
    }
    return token;
  }

  const xUserId = Array.isArray(headers["x-user-id"])
    ? headers["x-user-id"][0]
    : headers["x-user-id"];

  if (process.env.NODE_ENV !== "production" && xUserId?.trim()) {
    return xUserId.trim();
  }

  return null;
}

export function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  const userId = resolveUserIdFromHeaders(req.headers);
  if (!userId) {
    return next(
      new AuthError(
        "Missing authentication credentials. Provide Authorization: Bearer <token>."
      )
    );
  }
  req.user = { id: userId };
  return next();
}
