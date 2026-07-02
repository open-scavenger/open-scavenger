import { useSignal, useComputed } from "@preact/signals";
import type { Station, RiddleType, HuntMode } from "@/lib/types.ts";

interface Props {
  stations: Station[];
  stationRiddleTypes: Record<string, RiddleType[]>;
}

const MODE_REQUIRES: Record<HuntMode, RiddleType[]> = {
  discovery: ["discovery"],
  challenge: ["challenge"],
  full: ["discovery", "challenge"],
};

export default function HuntForm({ stations, stationRiddleTypes }: Props) {
  const selectedIds = useSignal<string[]>([]);
  const mode = useSignal<HuntMode>("discovery");
  const saving = useSignal(false);
  const error = useSignal("");

  const compatibleStations = useComputed(() => {
    const required = MODE_REQUIRES[mode.value];
    return stations.filter((s) => {
      const types = stationRiddleTypes[s.id] ?? [];
      return required.every((r) => types.includes(r));
    });
  });

  const incompatibleCount = useComputed(() =>
    stations.length - compatibleStations.value.length
  );

  function onModeChange(newMode: HuntMode) {
    mode.value = newMode;
    const compatible = new Set(compatibleStations.peek().map((s) => s.id));
    selectedIds.value = selectedIds.value.filter((id) => compatible.has(id));
  }

  function toggleStation(id: string) {
    const current = selectedIds.value;
    selectedIds.value = current.includes(id)
      ? current.filter((s) => s !== id)
      : [...current, id];
  }

  function moveUp(index: number) {
    if (index === 0) return;
    const arr = [...selectedIds.value];
    [arr[index - 1], arr[index]] = [arr[index], arr[index - 1]];
    selectedIds.value = arr;
  }

  function moveDown(index: number) {
    if (index >= selectedIds.value.length - 1) return;
    const arr = [...selectedIds.value];
    [arr[index], arr[index + 1]] = [arr[index + 1], arr[index]];
    selectedIds.value = arr;
  }

  async function handleSubmit(e: Event) {
    e.preventDefault();
    if (selectedIds.value.length < 2) {
      error.value = "Select at least 2 stations.";
      return;
    }

    saving.value = true;
    error.value = "";

    const form = e.target as HTMLFormElement;
    const data = new FormData(form);

    const body = {
      title: data.get("title") as string,
      description: data.get("description") as string,
      stationIds: selectedIds.value,
      mode: mode.value,
      createdBy: "anonymous",
    };

    try {
      const res = await fetch("/api/hunts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed to save");
      const hunt = await res.json();
      globalThis.location.href = `/hunt/${hunt.id}`;
    } catch {
      error.value = "Failed to create hunt. Please try again.";
      saving.value = false;
    }
  }

  const stationMap = new Map(stations.map((s) => [s.id, s]));

  function riddleTypeBadges(id: string) {
    const types = stationRiddleTypes[id] ?? [];
    return (
      <span style={{ display: "flex", gap: "0.25rem" }}>
        {types.includes("discovery") && <span class="badge" style={{ fontSize: "0.625rem" }}>D</span>}
        {types.includes("challenge") && <span class="badge" style={{ fontSize: "0.625rem" }}>C</span>}
      </span>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      {error.value && (
        <div style={{ color: "#dc2626", fontSize: "0.875rem", marginBottom: "1rem" }}>
          {error.value}
        </div>
      )}

      <div class="card" style={{ marginBottom: "1rem" }}>
        <div style={{ marginBottom: "0.75rem" }}>
          <label class="label" for="title">Hunt title</label>
          <input class="input" id="title" name="title" required placeholder="Pirate's Treasure Trail" />
        </div>

        <div style={{ marginBottom: "0.75rem" }}>
          <label class="label" for="description">Description</label>
          <textarea
            class="input"
            id="description"
            name="description"
            rows={2}
            placeholder="Follow the clues through the old town..."
          />
        </div>

        <div>
          <label class="label" for="mode">Hunt mode</label>
          <select
            class="input"
            id="mode"
            name="mode"
            value={mode.value}
            onChange={(e) => onModeChange((e.target as HTMLSelectElement).value as HuntMode)}
          >
            <option value="discovery">Discovery — solve riddles to find stations</option>
            <option value="challenge">Challenge — go to stations, solve riddles there</option>
            <option value="full">Full — solve riddles to find stations, then solve challenges there</option>
          </select>
        </div>
      </div>

      <div class="card" style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.5rem" }}>
          Stations ({selectedIds.value.length} selected)
        </h2>

        {incompatibleCount.value > 0 && (
          <p style={{ fontSize: "0.8125rem", color: "#a8a29e", marginBottom: "0.75rem" }}>
            {incompatibleCount.value} station{incompatibleCount.value > 1 ? "s" : ""} hidden — missing required riddle type for {mode.value} mode.
          </p>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1rem" }}>
          {compatibleStations.value.map((station) => {
            const selected = selectedIds.value.includes(station.id);
            return (
              <button
                key={station.id}
                type="button"
                onClick={() => toggleStation(station.id)}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.75rem",
                  border: `1px solid ${selected ? "#16a34a" : "#e7e5e4"}`,
                  borderRadius: "0.5rem",
                  background: selected ? "#f0fdf4" : "white",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <span style={{ fontWeight: selected ? 500 : 400 }}>{station.name}</span>
                <span style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  {riddleTypeBadges(station.id)}
                  <span style={{ fontSize: "0.75rem", color: "#a8a29e" }}>
                    {station.lat.toFixed(4)}, {station.lng.toFixed(4)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {selectedIds.value.length > 0 && (
          <div>
            <p class="label">Station order (drag or use arrows):</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
              {selectedIds.value.map((id, i) => {
                const station = stationMap.get(id);
                return (
                  <div
                    key={id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      padding: "0.5rem",
                      background: "#fafaf9",
                      borderRadius: "0.375rem",
                      fontSize: "0.875rem",
                    }}
                  >
                    <span style={{ color: "#a8a29e", fontWeight: 600, width: "1.5rem" }}>{i + 1}</span>
                    <span style={{ flex: 1 }}>{station?.name ?? id}</span>
                    <button type="button" onClick={() => moveUp(i)} style={{ padding: "0.25rem", opacity: i === 0 ? 0.3 : 1 }}>
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveDown(i)}
                      style={{ padding: "0.25rem", opacity: i >= selectedIds.value.length - 1 ? 0.3 : 1 }}
                    >
                      ↓
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <button type="submit" class="btn btn-primary" disabled={saving.value}>
        {saving.value ? "Creating..." : "Create Hunt"}
      </button>
    </form>
  );
}
