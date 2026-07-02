import type { DatabaseSync } from "node:sqlite";
import { Repository } from "./repository.ts";
import type { PlaySession } from "./types.ts";

const COLUMNS = {
  id: "id",
  huntId: "hunt_id",
  playerId: "player_id",
  completedStationIds: "completed_station_ids",
  currentStationIndex: "current_station_index",
  startedAt: "started_at",
  completedAt: "completed_at",
};

export class SessionRepository extends Repository<PlaySession> {
  constructor(db: DatabaseSync) {
    super(db, "play_sessions", COLUMNS);
  }

  protected override toEntity(row: Record<string, unknown>): PlaySession {
    const session = super.toEntity(row);
    session.completedStationIds = JSON.parse(
      row["completed_station_ids"] as string || "[]",
    );
    return session;
  }

  findActive(huntId: string, playerId: string): PlaySession | null {
    const row = this.db.prepare(
      "SELECT * FROM play_sessions WHERE hunt_id = ? AND player_id = ? AND completed_at IS NULL",
    ).get(huntId, playerId) as Record<string, unknown> | undefined;
    return row ? this.toEntity(row) : null;
  }

  completeStation(sessionId: string, stationId: string): PlaySession | null {
    const session = this.get(sessionId);
    if (!session) return null;

    const completed = [...session.completedStationIds, stationId];
    return this.update(sessionId, {
      completedStationIds: completed,
      currentStationIndex: session.currentStationIndex + 1,
    } as Partial<PlaySession>);
  }

  finish(sessionId: string): PlaySession | null {
    return this.update(sessionId, {
      completedAt: new Date().toISOString(),
    } as Partial<PlaySession>);
  }
}
