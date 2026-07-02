import { define } from "@/utils.ts";
import { Head } from "fresh/runtime";
import { hunts, stations, riddles } from "@/lib/repos.ts";
import HuntPlayer from "@/islands/HuntPlayer.tsx";
import type { Station, Riddle } from "@/lib/types.ts";

export default define.page(function PlayHunt(ctx) {
  const hunt = hunts().get(ctx.params.id);
  if (!hunt) {
    return (
      <div class="container" style={{ paddingTop: "4rem", textAlign: "center" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>Hunt not found</h1>
        <a href="/" style={{ color: "#16a34a", marginTop: "1rem", display: "inline-block" }}>
          Browse hunts
        </a>
      </div>
    );
  }

  const huntStations: Station[] = hunt.stationIds
    .map((id) => stations().get(id))
    .filter(Boolean) as Station[];

  const stationRiddles: Record<string, Riddle[]> = {};
  for (const station of huntStations) {
    stationRiddles[station.id] = riddles().findByStation(station.id);
  }

  return (
    <div>
      <Head>
        <title>{hunt.title} — Open Scavenger</title>
        <link
          rel="stylesheet"
          href="https://unpkg.com/maplibre-gl@5/dist/maplibre-gl.css"
        />
      </Head>

      <HuntPlayer
        hunt={hunt}
        stations={huntStations}
        riddles={stationRiddles}
        playerId={ctx.state.playerId}
      />
    </div>
  );
});
