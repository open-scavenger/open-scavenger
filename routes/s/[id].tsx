import { define } from "@/utils.ts";
import { Head } from "fresh/runtime";
import { stations, riddles } from "@/lib/repos.ts";

export default define.page(function StationPage(ctx) {
  const station = stations().get(ctx.params.id);
  if (!station) {
    return (
      <div class="container" style={{ paddingTop: "4rem", textAlign: "center" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>Station not found</h1>
        <a href="/" style={{ color: "#16a34a", marginTop: "1rem", display: "inline-block" }}>
          Browse hunts
        </a>
      </div>
    );
  }

  const stationRiddles = riddles().findByStation(station.id);

  return (
    <div class="container" style={{ paddingTop: "2rem", paddingBottom: "2rem" }}>
      <Head>
        <title>{station.name} — Open Scavenger</title>
      </Head>

      <div class="card">
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>{station.name}</h1>
        <p style={{ color: "#78716c", marginTop: "0.5rem" }}>
          {station.description}
        </p>

        <div style={{ marginTop: "1.5rem", padding: "1rem", background: "#fafaf9", borderRadius: "0.5rem" }}>
          <p style={{ fontSize: "0.875rem", fontWeight: 500 }}>This is a station in Open Scavenger</p>
          <p style={{ fontSize: "0.875rem", color: "#78716c", marginTop: "0.25rem" }}>
            {stationRiddles.length} riddle{stationRiddles.length !== 1 ? "s" : ""} at this location
          </p>
          <p style={{ fontSize: "0.75rem", color: "#a8a29e", marginTop: "0.5rem" }}>
            {station.lat.toFixed(5)}, {station.lng.toFixed(5)}
          </p>
        </div>

        <a href="/" class="btn btn-primary" style={{ marginTop: "1.5rem" }}>
          Find hunts with this station
        </a>
      </div>
    </div>
  );
});
