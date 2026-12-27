import { NextResponse } from "next/server";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function problem(status: number, title: string, detail?: string) {
  return NextResponse.json(
    { title, status, detail: detail ?? title },
    { status },
  );
}

export function handleError(err: unknown) {
  if (err instanceof ApiError) {
    return problem(err.status, err.message);
  }
  console.error(err);
  return problem(500, "Internal Server Error", "Something went wrong.");
}
