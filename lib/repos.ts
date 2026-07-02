import { getDb } from "./db.ts";
import { StationRepository } from "./stations.ts";
import { RiddleRepository } from "./riddles.ts";
import { HuntRepository } from "./hunts.ts";
import { SessionRepository } from "./sessions.ts";

let _stations: StationRepository;
let _riddles: RiddleRepository;
let _hunts: HuntRepository;
let _sessions: SessionRepository;

export function stations(): StationRepository {
  return _stations ??= new StationRepository(getDb());
}

export function riddles(): RiddleRepository {
  return _riddles ??= new RiddleRepository(getDb());
}

export function hunts(): HuntRepository {
  return _hunts ??= new HuntRepository(getDb());
}

export function sessions(): SessionRepository {
  return _sessions ??= new SessionRepository(getDb());
}
