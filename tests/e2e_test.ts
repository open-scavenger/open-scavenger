import { assertEquals, assertExists, assert } from "jsr:@std/assert";

const TEST_PORT = 4567;
const BASE = `http://127.0.0.1:${TEST_PORT}`;
const TEST_DB = "data/test.db";
const PLAYER_ID = "test-player-001";

let serverProcess: Deno.ChildProcess;

async function waitForServer(maxRetries = 40): Promise<void> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const res = await fetch(BASE);
      if (res.ok) {
        await res.body?.cancel();
        return;
      }
      await res.body?.cancel();
    } catch {
      // not ready yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Server did not start in time");
}

async function api<T>(
  path: string,
  options?: { method?: string; body?: unknown },
): Promise<{ status: number; data: T }> {
  const res = await fetch(`${BASE}${path}`, {
    method: options?.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      "X-Player-Id": PLAYER_ID,
    },
    body: options?.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json() as T;
  return { status: res.status, data };
}

async function page(path: string): Promise<{ status: number; html: string }> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "X-Player-Id": PLAYER_ID },
  });
  const html = await res.text();
  return { status: res.status, html };
}

Deno.test({
  name: "e2e: full hunt lifecycle",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn(t) {
    // Clean slate
    try { Deno.removeSync(TEST_DB); } catch { /* ok */ }

    serverProcess = new Deno.Command("deno", {
      args: ["task", "dev", "--port", String(TEST_PORT)],
      env: { ...Deno.env.toObject(), DATABASE_PATH: TEST_DB },
      stdout: "piped",
      stderr: "piped",
    }).spawn();

    try {
      await waitForServer();

      const stationIds: string[] = [];
      let huntId = "";
      let sessionId = "";

      // ---- Landing page ----

      await t.step("landing page shows empty state", async () => {
        const { status, html } = await page("/");
        assertEquals(status, 200);
        assert(html.includes("Open Scavenger"));
        assert(html.includes("No hunts yet"));
      });

      // ---- Create stations ----

      await t.step("create station A with both riddle types", async () => {
        const { status, data } = await api<{ id: string; riddleTypes: string[] }>("/api/stations", {
          method: "POST",
          body: {
            station: {
              name: "Station Alpha",
              description: "First test station",
              lat: 52.4686,
              lng: 13.5543,
              createdBy: "test",
            },
            riddles: [
              {
                type: "discovery",
                question: "What is 2 + 2?",
                answerType: "text",
                verificationCriteria: "4",
                hint: "It's an even number",
                difficulty: "easy",
              },
              {
                type: "challenge",
                question: "Name the shape with 4 equal sides",
                answerType: "text",
                verificationCriteria: "square",
                difficulty: "easy",
              },
            ],
          },
        });
        assertEquals(status, 201);
        assertExists(data.id);
        assertEquals(data.riddleTypes.length, 2);
        stationIds.push(data.id);
      });

      await t.step("create station B with discovery riddle only", async () => {
        const { status, data } = await api<{ id: string; riddleTypes: string[] }>("/api/stations", {
          method: "POST",
          body: {
            station: {
              name: "Station Beta",
              description: "Second test station",
              lat: 52.4619,
              lng: 13.5453,
              createdBy: "test",
            },
            riddles: [
              {
                type: "discovery",
                question: "What color is the sky?",
                answerType: "text",
                verificationCriteria: "blue",
                difficulty: "easy",
              },
            ],
          },
        });
        assertEquals(status, 201);
        assertEquals(data.riddleTypes.length, 1);
        stationIds.push(data.id);
      });

      await t.step("reject station with no riddles", async () => {
        const { status, data } = await api<{ error: string }>("/api/stations", {
          method: "POST",
          body: {
            station: {
              name: "Empty Station",
              description: "No riddles",
              lat: 52.0,
              lng: 13.0,
              createdBy: "test",
            },
          },
        });
        assertEquals(status, 400);
        assertEquals(data.error, "At least one riddle is required");
      });

      await t.step("list stations returns both", async () => {
        const { status, data } = await api<{ id: string; name: string }[]>("/api/stations");
        assertEquals(status, 200);
        assertEquals(data.length, 2);
      });

      // ---- Station page (QR/NFC target) ----

      await t.step("station page renders for valid ID", async () => {
        const { status, html } = await page(`/s/${stationIds[0]}`);
        assertEquals(status, 200);
        assert(html.includes("Station Alpha"));
        assert(html.includes("2 riddle"));
      });

      await t.step("station page shows not-found for bad ID", async () => {
        const { html } = await page("/s/nonexistent-uuid");
        assert(html.includes("Station not found"));
      });

      // ---- Riddles endpoint ----

      await t.step("get riddles for a station", async () => {
        const { status, data } = await api<{ id: string; question: string; type: string }[]>(
          `/api/stations/${stationIds[0]}/riddles`,
        );
        assertEquals(status, 200);
        assertEquals(data.length, 2);
        const types = data.map((r) => r.type).sort();
        assertEquals(types, ["challenge", "discovery"]);
      });

      // ---- Create hunt ----

      await t.step("create a hunt from both stations", async () => {
        const { status, data } = await api<{ id: string }>("/api/hunts", {
          method: "POST",
          body: {
            title: "E2E Test Hunt",
            description: "An automated test hunt",
            stationIds,
            mode: "discovery",
            createdBy: "test",
          },
        });
        assertEquals(status, 201);
        assertExists(data.id);
        huntId = data.id;
      });

      await t.step("list hunts returns the hunt", async () => {
        const { data } = await api<{ id: string; stationIds: string[] }[]>("/api/hunts");
        assertEquals(data.length, 1);
        assertEquals(data[0].stationIds.length, 2);
      });

      await t.step("landing page now shows the hunt", async () => {
        const { html } = await page("/");
        assert(html.includes("E2E Test Hunt"));
        assert(html.includes("2 stations"));
      });

      // ---- Hunt play page ----

      await t.step("hunt play page renders with map", async () => {
        const { status, html } = await page(`/hunt/${huntId}`);
        assertEquals(status, 200);
        assert(html.includes("E2E Test Hunt"));
      });

      await t.step("hunt not-found for bad ID", async () => {
        const { html } = await page("/hunt/nonexistent-uuid");
        assert(html.includes("Hunt not found"));
      });

      // ---- Play session ----

      await t.step("start a play session", async () => {
        const { status, data } = await api<{
          id: string;
          huntId: string;
          completedStationIds: string[];
          currentStationIndex: number;
        }>("/api/sessions", {
          method: "POST",
          body: { huntId },
        });
        assertEquals(status, 201);
        assertEquals(data.huntId, huntId);
        assertEquals(data.completedStationIds.length, 0);
        assertEquals(data.currentStationIndex, 0);
        sessionId = data.id;
      });

      await t.step("duplicate session start returns same session", async () => {
        const { data } = await api<{ id: string }>("/api/sessions", {
          method: "POST",
          body: { huntId },
        });
        assertEquals(data.id, sessionId);
      });

      await t.step("session rejects nonexistent hunt", async () => {
        const { status, data } = await api<{ error: string }>("/api/sessions", {
          method: "POST",
          body: { huntId: "nonexistent" },
        });
        assertEquals(status, 404);
        assertEquals(data.error, "Hunt not found");
      });

      // ---- Riddle verification ----

      await t.step("verify rejects nonexistent riddle", async () => {
        const { status, data } = await api<{ error: string }>("/api/verify", {
          method: "POST",
          body: { riddleId: "nonexistent", sessionId, answer: "test" },
        });
        assertEquals(status, 404);
        assertEquals(data.error, "Riddle not found");
      });

      await t.step("verify with correct answer passes (fallback)", async () => {
        const { data: riddles } = await api<{ id: string; type: string }[]>(
          `/api/stations/${stationIds[0]}/riddles`,
        );
        const discoveryRiddle = riddles.find((r) => r.type === "discovery")!;

        const { status, data } = await api<{ passed: boolean; feedback: string }>("/api/verify", {
          method: "POST",
          body: { riddleId: discoveryRiddle.id, sessionId, answer: "4" },
        });
        assertEquals(status, 200);
        assertEquals(data.passed, true);
        assert(data.feedback.length > 0);
      });

      await t.step("verify with wrong answer fails (fallback)", async () => {
        const { data: riddles } = await api<{ id: string; type: string }[]>(
          `/api/stations/${stationIds[1]}/riddles`,
        );
        const riddleId = riddles.find((r) => r.type === "discovery")!.id;

        const { data } = await api<{ passed: boolean; hint?: string }>("/api/verify", {
          method: "POST",
          body: { riddleId, sessionId, answer: "wrong" },
        });
        assertEquals(data.passed, false);
        assertExists(data.hint);
      });

    } finally {
      serverProcess.kill("SIGTERM");
      await serverProcess.status;
      try { Deno.removeSync(TEST_DB); } catch { /* ok */ }
    }
  },
});
