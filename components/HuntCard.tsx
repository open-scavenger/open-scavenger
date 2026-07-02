import type { Hunt } from "@/lib/types.ts";

interface Props {
  hunt: Hunt;
}

export function HuntCard({ hunt }: Props) {
  return (
    <a
      href={`/hunt/${hunt.id}`}
      class="card"
      style={{ textDecoration: "none", color: "inherit", display: "block" }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
        <div>
          <h2 style={{ fontSize: "1.0625rem", fontWeight: 600 }}>{hunt.title}</h2>
          {hunt.description && (
            <p style={{ fontSize: "0.875rem", color: "#78716c", marginTop: "0.25rem" }}>
              {hunt.description}
            </p>
          )}
        </div>
        <span class="badge">{hunt.stationIds.length} stations</span>
      </div>

      <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.75rem", fontSize: "0.75rem", color: "#a8a29e" }}>
        <span>{hunt.mode === "full" ? "Full" : hunt.mode === "challenge" ? "Challenge" : "Discovery"}</span>
        {hunt.theme && <span>{hunt.theme}</span>}
        {hunt.estimatedDuration && <span>~{hunt.estimatedDuration} min</span>}
      </div>
    </a>
  );
}
