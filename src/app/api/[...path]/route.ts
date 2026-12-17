import {
  getSession,
  requireAuth,
  login,
  logout,
  checkOrigin,
} from "@/lib/auth";
import { db } from "@/lib/db";
import { response, fail } from "@/lib/errors";
import { mutate } from "@/services/operations";
import { read } from "@/services/records";

type Context = { params: Promise<{ path: string[] }> };
const json = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function GET(req: Request, ctx: Context) {
  try {
    const { path } = await ctx.params;
    if (path.join("/") === "health") {
      await db.$queryRaw`SELECT 1`;
      return json({ status: "ok" });
    }
    if (path.join("/") === "auth/me")
      return json((await getSession()) ?? fail("Please sign in", 401));
    return json(await read(await requireAuth(), path));
  } catch (error) {
    return response(error);
  }
}
export async function POST(req: Request, ctx: Context) {
  try {
    const { path } = await ctx.params;
    const action = path.join("/");
    if (action === "auth/login" && req.method === "POST") {
      checkOrigin(req);
      return json(await login(await req.json(), req));
    }
    if (action === "auth/logout" && req.method === "POST") {
      checkOrigin(req);
      return json(await logout());
    }
    const user = await requireAuth();
    checkOrigin(req);
    const result = await mutate(user, req.method, path, await req.json());
    return json(result, req.method === "POST" ? 201 : 200);
  } catch (error) {
    return response(error);
  }
}
export const PATCH = POST;
