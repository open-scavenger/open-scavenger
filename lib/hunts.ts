import type { DatabaseSync } from "node:sqlite";
import { Repository } from "./repository.ts";
import type { Hunt, MapOverlay } from "./types.ts";

type BindValue = string | number | null | bigint | ArrayBuffer;

const COLUMNS = {
  id: "id",
  title: "title",
  description: "description",
  stationIds: "station_ids",
  mode: "mode",
  mapOverlay: "map_overlay",
  theme: "theme",
  estimatedDuration: "estimated_duration",
  createdBy: "created_by",
  createdAt: "created_at",
};

export class HuntRepository extends Repository<Hunt> {
  constructor(db: DatabaseSync) {
    super(db, "hunts", COLUMNS);
  }

  protected override toEntity(row: Record<string, unknown>): Hunt {
    const hunt = super.toEntity(row);
    hunt.stationIds = JSON.parse(row["station_ids"] as string || "[]");
    if (row["map_overlay"]) {
      hunt.mapOverlay = JSON.parse(row["map_overlay"] as string) as MapOverlay;
    }
    if (row["age_range_min"] != null && row["age_range_max"] != null) {
      hunt.ageRange = [row["age_range_min"] as number, row["age_range_max"] as number];
    }
    return hunt;
  }

  protected override toRow(entity: Partial<Hunt>): Record<string, BindValue> {
    const row = super.toRow(entity);
    if (entity.ageRange) {
      row["age_range_min"] = entity.ageRange[0];
      row["age_range_max"] = entity.ageRange[1];
    }
    return row;
  }
}
