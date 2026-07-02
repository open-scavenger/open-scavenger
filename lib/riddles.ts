import type { DatabaseSync } from "node:sqlite";
import { Repository } from "./repository.ts";
import type { Riddle } from "./types.ts";

const COLUMNS = {
  id: "id",
  stationId: "station_id",
  type: "type",
  question: "question",
  answerType: "answer_type",
  verificationCriteria: "verification_criteria",
  hint: "hint",
  difficulty: "difficulty",
};

export class RiddleRepository extends Repository<Riddle> {
  constructor(db: DatabaseSync) {
    super(db, "riddles", COLUMNS);
  }

  findByStation(stationId: string): Riddle[] {
    const rows = this.db.prepare(
      "SELECT * FROM riddles WHERE station_id = ?",
    ).all(stationId) as Record<string, unknown>[];
    return rows.map((r) => this.toEntity(r));
  }

  findByStationAndType(stationId: string, type: string): Riddle[] {
    const rows = this.db.prepare(
      "SELECT * FROM riddles WHERE station_id = ? AND type = ?",
    ).all(stationId, type) as Record<string, unknown>[];
    return rows.map((r) => this.toEntity(r));
  }
}
