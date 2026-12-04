export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly expose: boolean;

  constructor(
    message: string,
    statusCode = 500,
    code = "INTERNAL_ERROR",
    expose = true
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.expose = expose;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, code = "VALIDATION_ERROR") {
    super(message, 400, code, true);
    this.name = "ValidationError";
  }
}

export class AuthError extends AppError {
  constructor(message = "Authentication required", code = "UNAUTHORIZED") {
    super(message, 401, code, true);
    this.name = "AuthError";
  }
}

export class ForbiddenError extends AppError {
  constructor(
    message = "You do not have permission to access this meeting",
    code = "FORBIDDEN"
  ) {
    super(message, 403, code, true);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found", code = "NOT_FOUND") {
    super(message, 404, code, true);
    this.name = "NotFoundError";
  }
}

export class MissingCredentialError extends AppError {
  constructor(provider: string, envVar: string) {
    super(
      `${provider} credentials are not configured (${envVar} is missing).`,
      503,
      "MISSING_PROVIDER_CREDENTIALS",
      true
    );
    this.name = "MissingCredentialError";
  }
}

export class ProviderError extends AppError {
  readonly provider: string;

  constructor(
    provider: string,
    message: string,
    statusCode = 502,
    code = "PROVIDER_ERROR"
  ) {
    super(`${provider}: ${message}`, statusCode, code, true);
    this.name = "ProviderError";
    this.provider = provider;
  }
}

export class ProviderTimeoutError extends ProviderError {
  constructor(provider: string, timeoutMs: number) {
    super(
      provider,
      `Request timed out after ${timeoutMs}ms`,
      504,
      "PROVIDER_TIMEOUT"
    );
    this.name = "ProviderTimeoutError";
  }
}
