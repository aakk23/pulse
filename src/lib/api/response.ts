import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ApiError } from "./errors";

export function ok<T>(
  data: T,
  options?: {
    nextCursor?: string | null;
    meta?: Record<string, unknown>;
    status?: number;
    cacheControl?: string;
  }
) {
  const body: {
    data: T;
    nextCursor?: string | null;
    meta?: Record<string, unknown>;
  } = { data };

  if (options?.nextCursor !== undefined) {
    body.nextCursor = options.nextCursor;
  }
  if (options?.meta !== undefined) {
    body.meta = options.meta;
  }

  const headers = new Headers();
  if (options?.cacheControl) {
    headers.set("Cache-Control", options.cacheControl);
  }

  return NextResponse.json(body, { status: options?.status ?? 200, headers });
}

export function fail(err: unknown) {
  if (err instanceof ApiError) {
    const headers = new Headers();
    if (err.status === 429 && err.details && typeof err.details === "object") {
      const retryAfter = (err.details as { retryAfterSec?: number }).retryAfterSec;
      if (retryAfter) headers.set("Retry-After", String(retryAfter));
    }
    return NextResponse.json(
      {
        error: {
          code: err.code,
          message: err.message,
          ...(err.details !== undefined ? { details: err.details } : {}),
        },
      },
      { status: err.status, headers }
    );
  }

  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Request validation failed",
          details: err.flatten(),
        },
      },
      { status: 400 }
    );
  }

  const message =
    err instanceof Error ? err.message : "An unexpected error occurred";

  // Map common Postgres RPC error prefixes cleanly
  if (message.startsWith("not_found:")) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: message.replace("not_found:", "").trim() } },
      { status: 404 }
    );
  }
  if (message.startsWith("forbidden:")) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: message.replace("forbidden:", "").trim() } },
      { status: 403 }
    );
  }
  if (message.startsWith("invalid_")) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message } },
      { status: 400 }
    );
  }

  console.error("[API Error]", err);
  return NextResponse.json(
    { error: { code: "INTERNAL_ERROR", message: "Internal server error" } },
    { status: 500 }
  );
}
