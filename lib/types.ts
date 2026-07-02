export interface Station {
  id: string;
  name: string;
  description: string;
  lat: number;
  lng: number;
  imageUrl?: string;
  audioUrl?: string;
  createdBy: string;
  createdAt: string;
}

export type RiddleType = "discovery" | "challenge";

export interface Riddle {
  id: string;
  stationId: string;
  type: RiddleType;
  question: string;
  answerType: "photo" | "video" | "voice" | "text";
  verificationCriteria: string;
  hint?: string;
  difficulty: "easy" | "medium" | "hard";
}

export type HuntMode = "discovery" | "challenge" | "full";

export interface Hunt {
  id: string;
  title: string;
  description: string;
  stationIds: string[];
  mode: HuntMode;
  mapOverlay?: MapOverlay;
  theme?: string;
  estimatedDuration?: number;
  ageRange?: [number, number];
  createdBy: string;
  createdAt: string;
}

export interface MapOverlay {
  imageUrl: string;
  corners: [[number, number], [number, number], [number, number], [number, number]];
}

export interface PlaySession {
  id: string;
  huntId: string;
  playerId: string;
  completedStationIds: string[];
  currentStationIndex: number;
  startedAt: string;
  completedAt?: string;
}

export interface VerificationResult {
  passed: boolean;
  feedback: string;
  hint?: string;
}
