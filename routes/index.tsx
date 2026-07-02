import { define } from "@/utils.ts";
import { hunts } from "@/lib/repos.ts";
import { HuntCard } from "@/components/HuntCard.tsx";

export default define.page(function Home() {
  const allHunts = hunts().list();

  return (
    <div class="container" style={{ paddingTop: "2rem", paddingBottom: "2rem" }}>
      <header style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "1.875rem", fontWeight: 700 }}>
          Open Scavenger
        </h1>
        <p style={{ color: "#78716c", marginTop: "0.25rem" }}>
          GPS-guided treasure hunts with hand-drawn maps
        </p>
      </header>

      <div style={{ display: "flex", gap: "0.75rem", marginBottom: "2rem" }}>
        <a href="/hunt/create" class="btn btn-primary">Create Hunt</a>
        <a href="/station/create" class="btn btn-secondary">Add Station</a>
      </div>

      {allHunts.length === 0
        ? (
          <div class="card" style={{ textAlign: "center", padding: "3rem 1.25rem", color: "#a8a29e" }}>
            <p style={{ fontSize: "1.125rem" }}>No hunts yet</p>
            <p style={{ fontSize: "0.875rem", marginTop: "0.5rem" }}>
              Create stations, then assemble them into a hunt.
            </p>
          </div>
        )
        : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {allHunts.map((hunt) => <HuntCard key={hunt.id} hunt={hunt} />)}
          </div>
        )}
    </div>
  );
});
