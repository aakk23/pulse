export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function unauthorized(message = "Authentication required"): ApiError {
  return new ApiError(401, "UNAUTHORIZED", message);
}

export function forbidden(message = "You do not have permission to perform this action"): ApiError {
  return new ApiError(403, "FORBIDDEN", message);
}

export function notFound(message = "Resource not found"): ApiError {
  return new ApiError(404, "NOT_FOUND", message);
}

export function badRequest(message = "Invalid request", details?: unknown): ApiError {
  return new ApiError(400, "BAD_REQUEST", message, details);
}

export function conflict(message = "Conflict"): ApiError {
  return new ApiError(409, "CONFLICT", message);
}

export function tooManyRequests(retryAfterSec: number): ApiError {
  return new ApiError(
    429,
    "RATE_LIMITED",
    "Too many requests. Please slow down and try again.",
    { retryAfterSec }
  );
}

export function serviceUnavailable(message = "Service temporarily unavailable"): ApiError {
  return new ApiError(503, "SERVICE_UNAVAILABLE", message);
}
