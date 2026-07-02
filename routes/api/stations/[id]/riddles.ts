import { define } from "@/utils.ts";
import { riddles } from "@/lib/repos.ts";

export const handler = define.handlers({
  GET(ctx) {
    const stationRiddles = riddles().findByStation(ctx.params.id);
    return Response.json(stationRiddles);
  },
});
