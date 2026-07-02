import { define } from "@/utils.ts";
import { Head } from "fresh/runtime";
import { stations, riddles } from "@/lib/repos.ts";
import HuntForm from "@/islands/HuntForm.tsx";
import type { Station, RiddleType } from "@/lib/types.ts";

export default define.page(function CreateHunt() {
  const allStations: Station[] = stations().list();

  const stationRiddleTypes: Record<string, RiddleType[]> = {};
  for (const station of allStations) {
    const types = riddles().findByStation(station.id).map((r) => r.type);
    stationRiddleTypes[station.id] = [...new Set(types)];
  }

  return (
    <div class="container" style={{ paddingTop: "2rem", paddingBottom: "2rem" }}>
      <Head>
        <title>Create Hunt — Open Scavenger</title>
      </Head>

      <a href="/" style={{ color: "#16a34a", fontSize: "0.875rem", textDecoration: "none" }}>
        &larr; Back
      </a>

      <h1 style={{ fontSize: "1.5rem", fontWeight: 700, marginTop: "1rem", marginBottom: "1.5rem" }}>
        Create Hunt
      </h1>

      {allStations.length === 0
        ? (
          <div class="card" style={{ textAlign: "center", padding: "2rem", color: "#a8a29e" }}>
            <p>No stations yet. <a href="/station/create" style={{ color: "#16a34a" }}>Create one first.</a></p>
          </div>
        )
        : <HuntForm stations={allStations} stationRiddleTypes={stationRiddleTypes} />}
    </div>
  );
});
