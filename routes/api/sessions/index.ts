import { define } from "@/utils.ts";
import { sessions, hunts } from "@/lib/repos.ts";
import type { PlaySession } from "@/lib/types.ts";

export const handler = define.handlers({
  POST(ctx) {
    return parseJson<{ huntId: string }>(ctx.req, (body) => {
      const hunt = hunts().get(body.huntId);
      if (!hunt) {
        return Response.json({ error: "Hunt not found" }, { status: 404 });
      }

      const existing = sessions().findActive(body.huntId, ctx.state.playerId);
      if (existing) {
        return Response.json(existing);
      }

      const session: PlaySession = {
        id: crypto.randomUUID(),
        huntId: body.huntId,
        playerId: ctx.state.playerId,
        completedStationIds: [],
        currentStationIndex: 0,
        startedAt: new Date().toISOString(),
      };
      sessions().create(session);
      return Response.json(session, { status: 201 });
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
