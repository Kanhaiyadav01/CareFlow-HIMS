import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
export class Failure extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function fail(message: string, status = 400): never {
  throw new Failure(message, status);
}
export function response(error: unknown) {
  let e = new Failure("Request failed. Please try again.", 500);
  if (error instanceof Failure) e = error;
  else if (error instanceof SyntaxError) e = new Failure("Invalid JSON");
  else if (error instanceof ZodError) {
    const issue = error.issues[0];
    e = new Failure(issue.path.join(".") + " — " + issue.message);
  } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2025":
        e = new Failure("Record not found", 404);
        break;
      case "P2003":
        e = new Failure("Invalid related record");
        break;
      case "P2002":
        e = new Failure("A matching record already exists.", 409);
        break;
      case "P2034":
        e = new Failure("Record changed. Refresh and retry.", 409);
    }
  }
  if (e.status === 500)
    console.error(
      "CareFlow request failed",
      error instanceof Error ? error.name : "unknown",
    );
  return Response.json({ error: e.message }, { status: e.status });
}
