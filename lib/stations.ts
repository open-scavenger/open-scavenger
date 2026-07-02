import type { DatabaseSync } from "node:sqlite";
import { Repository } from "./repository.ts";
import type { Station } from "./types.ts";

const COLUMNS = {
  id: "id",
  name: "name",
  description: "description",
  lat: "lat",
  lng: "lng",
  imageUrl: "image_url",
  audioUrl: "audio_url",
  createdBy: "created_by",
  createdAt: "created_at",
};

export class StationRepository extends Repository<Station> {
  constructor(db: DatabaseSync) {
    super(db, "stations", COLUMNS);
  }

  findNear(lat: number, lng: number, radiusKm: number): Station[] {
    const all = this.list();
    return all.filter((s) => haversineKm(s.lat, s.lng, lat, lng) <= radiusKm);
  }
}

function haversineKm(
  lat1: number, lng1: number,
  lat2: number, lng2: number,
): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg: number): number {
  return deg * Math.PI / 180;
}
