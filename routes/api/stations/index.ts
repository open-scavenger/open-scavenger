import { define } from "@/utils.ts";
import { stations, riddles } from "@/lib/repos.ts";
import type { Station, Riddle, RiddleType } from "@/lib/types.ts";

type RiddleInput = Omit<Riddle, "id" | "stationId"> & { type?: RiddleType };

export const handler = define.handlers({
  GET(_ctx) {
    return Response.json(stations().list());
  },

  POST(ctx) {
    return parseJson<{
      station: Omit<Station, "id" | "createdAt">;
      riddles?: RiddleInput[];
    }>(
      ctx.req,
      (body) => {
        const valid = (body.riddles ?? []).filter(
          (r) => r.question?.trim() && r.verificationCriteria?.trim(),
        );

        if (valid.length === 0) {
          return Response.json({ error: "At least one riddle is required" }, { status: 400 });
        }

        const station: Station = {
          ...body.station,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        };
        stations().create(station);

        const types = new Set<RiddleType>();

        for (const input of valid) {
          const type: RiddleType = input.type === "challenge" ? "challenge" : "discovery";
          riddles().create({
            ...input,
            type,
            id: crypto.randomUUID(),
            stationId: station.id,
          });
          types.add(type);
        }

        return Response.json({ ...station, riddleTypes: [...types] }, { status: 201 });
      },
    );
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
