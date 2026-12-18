import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ status: "ok", data }, { status });
}

export function created<T>(data: T): NextResponse {
  return NextResponse.json({ status: "ok", data }, { status: 201 });
}

export function handleControllerError(err: unknown): NextResponse {
  if (err instanceof HttpError) {
    return NextResponse.json(
      { status: "error", message: err.message, details: err.details },
      { status: err.statusCode }
    );
  }

  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        status: "error",
        message: "Validation failed",
        details: err.flatten(),
      },
      { status: 400 }
    );
  }

  const message =
    err instanceof Error ? err.message : "Unexpected internal server error";
  return NextResponse.json(
    { status: "error", message },
    { status: 500 }
  );
}
