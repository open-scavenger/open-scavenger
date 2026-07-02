import { define } from "@/utils.ts";
import { hunts } from "@/lib/repos.ts";
import type { Hunt } from "@/lib/types.ts";

export const handler = define.handlers({
  GET(_ctx) {
    return Response.json(hunts().list());
  },

  POST(ctx) {
    return parseJson<Omit<Hunt, "id" | "createdAt">>(ctx.req, (body) => {
      const hunt: Hunt = {
        ...body,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      hunts().create(hunt);
      return Response.json(hunt, { status: 201 });
    });
  },
});

async function parseJson<T>(req: Request, handler: (body: T) => Response): Promise<Response> {
  try {
    const body = await req.json() as T;
    return handler(body);
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
}
