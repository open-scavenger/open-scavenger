import type { Station } from "@/lib/types.ts";

interface Props {
  station: Station;
  index?: number;
}

export function StationCard({ station, index }: Props) {
  return (
    <div class="card" style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
      {index != null && (
        <span style={{
          width: "2rem", height: "2rem", borderRadius: "50%",
          background: "#16a34a", color: "white",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontWeight: 700, fontSize: "0.875rem", flexShrink: 0,
        }}>
          {index + 1}
        </span>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <h3 style={{ fontSize: "0.9375rem", fontWeight: 500 }}>{station.name}</h3>
        {station.description && (
          <p style={{
            fontSize: "0.8125rem", color: "#78716c", marginTop: "0.125rem",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {station.description}
          </p>
        )}
      </div>
      <span style={{ fontSize: "0.75rem", color: "#a8a29e", flexShrink: 0 }}>
        {station.lat.toFixed(4)}, {station.lng.toFixed(4)}
      </span>
    </div>
  );
}
