import { useSignal } from "@preact/signals";
import type { RiddleType } from "@/lib/types.ts";

interface RiddleEntry {
  key: number;
  type: RiddleType;
}

let nextKey = 1;

export default function StationForm() {
  const saving = useSignal(false);
  const error = useSignal("");
  const riddleEntries = useSignal<RiddleEntry[]>([
    { key: nextKey++, type: "discovery" },
    { key: nextKey++, type: "challenge" },
  ]);

  function addRiddle() {
    riddleEntries.value = [...riddleEntries.value, { key: nextKey++, type: "discovery" }];
  }

  function removeRiddle(key: number) {
    riddleEntries.value = riddleEntries.value.filter((r) => r.key !== key);
  }

  function setRiddleType(key: number, type: RiddleType) {
    riddleEntries.value = riddleEntries.value.map((r) =>
      r.key === key ? { ...r, type } : r
    );
  }

  async function handleSubmit(e: Event) {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const data = new FormData(form);

    const riddles = riddleEntries.value
      .map((entry) => {
        const q = (data.get(`r${entry.key}-question`) as string)?.trim();
        const c = (data.get(`r${entry.key}-criteria`) as string)?.trim();
        if (!q || !c) return null;
        return {
          type: entry.type,
          question: q,
          answerType: data.get(`r${entry.key}-answerType`) as string,
          verificationCriteria: c,
          hint: (data.get(`r${entry.key}-hint`) as string)?.trim() || undefined,
          difficulty: data.get(`r${entry.key}-difficulty`) as string,
        };
      })
      .filter(Boolean);

    if (riddles.length === 0) {
      error.value = "Fill in at least one riddle.";
      return;
    }

    saving.value = true;
    error.value = "";

    const body = {
      station: {
        name: data.get("name") as string,
        description: data.get("description") as string,
        lat: parseFloat(data.get("lat") as string),
        lng: parseFloat(data.get("lng") as string),
        createdBy: "anonymous",
      },
      riddles,
    };

    try {
      const res = await fetch("/api/stations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed to save");
      globalThis.location.href = "/";
    } catch {
      error.value = "Failed to save station. Please try again.";
      saving.value = false;
    }
  }

  function useMyLocation() {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latInput = document.getElementById("lat") as HTMLInputElement;
        const lngInput = document.getElementById("lng") as HTMLInputElement;
        latInput.value = pos.coords.latitude.toFixed(6);
        lngInput.value = pos.coords.longitude.toFixed(6);
      },
      () => {
        error.value = "Could not get your location.";
      },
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
        <h2 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "1rem" }}>Location</h2>

        <div style={{ marginBottom: "0.75rem" }}>
          <label class="label" for="name">Name</label>
          <input class="input" id="name" name="name" required placeholder="The Old Oak Tree" />
        </div>

        <div style={{ marginBottom: "0.75rem" }}>
          <label class="label" for="description">Description</label>
          <textarea
            class="input"
            id="description"
            name="description"
            rows={2}
            placeholder="A hidden spot near the park entrance..."
          />
        </div>

        <div style={{ display: "flex", gap: "0.75rem", marginBottom: "0.75rem" }}>
          <div style={{ flex: 1 }}>
            <label class="label" for="lat">Latitude</label>
            <input class="input" id="lat" name="lat" type="number" step="any" required placeholder="52.5200" />
          </div>
          <div style={{ flex: 1 }}>
            <label class="label" for="lng">Longitude</label>
            <input class="input" id="lng" name="lng" type="number" step="any" required placeholder="13.4050" />
          </div>
        </div>

        <button type="button" class="btn btn-secondary" onClick={useMyLocation} style={{ fontSize: "0.8125rem" }}>
          Use my location
        </button>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
        <h2 style={{ fontSize: "1rem", fontWeight: 600 }}>Riddles</h2>
        <button
          type="button"
          class="btn btn-secondary"
          style={{ fontSize: "0.8125rem" }}
          onClick={addRiddle}
        >
          + Add riddle
        </button>
      </div>
      <p style={{ fontSize: "0.8125rem", color: "#78716c", marginBottom: "0.75rem" }}>
        At least one riddle is required. Add both types to use this station in any hunt mode.
      </p>

      {riddleEntries.value.map((entry, i) => (
        <div class="card" key={entry.key} style={{ marginBottom: "1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
            <h3 style={{ fontSize: "0.9375rem", fontWeight: 600 }}>
              Riddle {i + 1}
            </h3>
            {riddleEntries.value.length > 1 && (
              <button
                type="button"
                onClick={() => removeRiddle(entry.key)}
                style={{
                  background: "none", border: "none", color: "#dc2626",
                  fontSize: "0.8125rem", cursor: "pointer", padding: "0.25rem 0.5rem",
                }}
              >
                Remove
              </button>
            )}
          </div>

          <div style={{ marginBottom: "0.75rem" }}>
            <label class="label" for={`r${entry.key}-type`}>Type</label>
            <select
              class="input"
              id={`r${entry.key}-type`}
              value={entry.type}
              onChange={(e) => setRiddleType(entry.key, (e.target as HTMLSelectElement).value as RiddleType)}
            >
              <option value="discovery">Discovery — leads players to this station</option>
              <option value="challenge">Challenge — solved at this station</option>
            </select>
          </div>

          <div style={{ marginBottom: "0.75rem" }}>
            <label class="label" for={`r${entry.key}-question`}>Question</label>
            <textarea
              class="input"
              id={`r${entry.key}-question`}
              name={`r${entry.key}-question`}
              rows={2}
              placeholder={entry.type === "discovery"
                ? "Where the trains stop and the forest starts..."
                : "How many platforms does this station have?"}
            />
          </div>

          <div style={{ display: "flex", gap: "0.75rem", marginBottom: "0.75rem" }}>
            <div style={{ flex: 1 }}>
              <label class="label" for={`r${entry.key}-answerType`}>Answer type</label>
              <select class="input" id={`r${entry.key}-answerType`} name={`r${entry.key}-answerType`}>
                <option value="text">Text</option>
                <option value="photo">Photo</option>
                <option value="voice">Voice</option>
                <option value="video">Video</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label class="label" for={`r${entry.key}-difficulty`}>Difficulty</label>
              <select class="input" id={`r${entry.key}-difficulty`} name={`r${entry.key}-difficulty`}>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: "0.75rem" }}>
            <label class="label" for={`r${entry.key}-criteria`}>Correct answer / criteria</label>
            <input class="input" id={`r${entry.key}-criteria`} name={`r${entry.key}-criteria`} placeholder="The plaque reads: 'Founded 1842'" />
          </div>

          <div>
            <label class="label" for={`r${entry.key}-hint`}>Hint</label>
            <input class="input" id={`r${entry.key}-hint`} name={`r${entry.key}-hint`} placeholder="Look at the base of the statue" />
          </div>
        </div>
      ))}

      <button type="submit" class="btn btn-primary" disabled={saving.value} style={{ marginTop: "0.5rem" }}>
        {saving.value ? "Saving..." : "Create Station"}
      </button>
    </form>
  );
}
