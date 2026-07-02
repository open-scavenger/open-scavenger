import { getDb } from "./db.ts";
import { StationRepository } from "./stations.ts";
import { RiddleRepository } from "./riddles.ts";
import { HuntRepository } from "./hunts.ts";
import type { Station, Riddle, Hunt } from "./types.ts";

const db = getDb();
const stations = new StationRepository(db);
const riddles = new RiddleRepository(db);
const hunts = new HuntRepository(db);

const stationData: {
  station: Omit<Station, "id" | "createdAt">;
  discovery: Omit<Riddle, "id" | "stationId" | "type">;
  challenge: Omit<Riddle, "id" | "stationId" | "type">;
}[] = [
  {
    station: {
      name: "S-Bahnhof Wuhlheide",
      description: "The main transit gateway to the park.",
      lat: 52.4686,
      lng: 13.5543,
      createdBy: "seed",
    },
    discovery: {
      question: "Your adventure begins where the trains stop and the forest starts. Find the station named after the woods it serves — listen for the S-Bahn!",
      answerType: "text",
      verificationCriteria: "The answer is Wuhlheide — the S-Bahn station named after the Wuhlheide forest. Accept: Wuhlheide, S Wuhlheide, S-Bahnhof Wuhlheide.",
      hint: "The station shares its name with the park itself.",
      difficulty: "easy",
    },
    challenge: {
      question: "How many platforms does this S-Bahn station have? Look around and count!",
      answerType: "text",
      verificationCriteria: "The station has 2 platforms (one in each direction). Accept: 2, two, zwei.",
      hint: "One for each direction on the S3 line.",
      difficulty: "easy",
    },
  },
  {
    station: {
      name: "Modellpark Berlin-Brandenburg",
      description: "A 3-hectare miniature wonderland with 80+ replicas of famous regional landmarks at 1:25 scale.",
      lat: 52.4675,
      lng: 13.5278,
      createdBy: "seed",
    },
    discovery: {
      question: "Somewhere in this park, the whole city has been shrunk down to the size of a sandbox. Famous buildings you'd normally need a car to visit are all just a few steps apart. Find the place where giants walk among tiny landmarks.",
      answerType: "text",
      verificationCriteria: "The answer is Modellpark or Modellpark Berlin-Brandenburg — the miniature park with scale models of famous buildings.",
      hint: "Think miniature, model, small scale...",
      difficulty: "medium",
    },
    challenge: {
      question: "What is the scale of the models in this park? Check the info sign at the entrance!",
      answerType: "text",
      verificationCriteria: "The scale is 1:25. Accept: 1:25, 1 to 25, one to twenty-five.",
      hint: "It's a ratio — something to twenty-five.",
      difficulty: "medium",
    },
  },
  {
    station: {
      name: "Parkbühne Wuhlheide",
      description: "An open-air concert venue nestled among the trees, seating up to 17,000 people.",
      lat: 52.4619,
      lng: 13.5453,
      createdBy: "seed",
    },
    discovery: {
      question: "Deep in the woods hides a place where thousands gather on summer nights to hear music under the stars. The trees are the walls, the sky is the roof. Find the forest stage!",
      answerType: "text",
      verificationCriteria: "The answer is Parkbühne or Parkbühne Wuhlheide — the open-air concert venue in the forest. Also accept: Parkbuehne, Freilichtbühne, the stage.",
      hint: "Bühne means stage in German. It's in the park...",
      difficulty: "medium",
    },
    challenge: {
      question: "How many people can this open-air venue seat at full capacity? Look for a sign or plaque!",
      answerType: "text",
      verificationCriteria: "The venue seats up to 17,000 people. Accept: 17000, 17.000, seventeen thousand, 17,000.",
      hint: "It's a five-digit number starting with 17.",
      difficulty: "hard",
    },
  },
  {
    station: {
      name: "FEZ Berlin",
      description: "Europe's largest non-profit children's, youth, and family recreation center.",
      lat: 52.4613,
      lng: 13.5490,
      createdBy: "seed",
    },
    discovery: {
      question: "Europe's biggest playground for kids isn't a theme park — it's hiding right here in the Wuhlheide. Three letters mark the entrance to a world of fun, creativity, and adventure. What are they?",
      answerType: "text",
      verificationCriteria: "The answer is FEZ — the Freizeit- und Erholungszentrum, Europe's largest non-profit children's recreation center. Accept: FEZ, FEZ Berlin.",
      hint: "Three capital letters. The first stands for Freizeit (leisure).",
      difficulty: "easy",
    },
    challenge: {
      question: "What do the three letters FEZ stand for? Find the full name on the building!",
      answerType: "text",
      verificationCriteria: "FEZ stands for Freizeit- und Erholungszentrum (Leisure and Recreation Center). Accept: Freizeit- und Erholungszentrum, Freizeit und Erholungszentrum.",
      hint: "F = Freizeit (leisure), E = Erholungs... (recreation), Z = Zentrum (center).",
      difficulty: "medium",
    },
  },
  {
    station: {
      name: "Parkeisenbahn Wuhlheide",
      description: "A charming narrow-gauge railway with a 7.5 km loop through the forest, operated by young volunteers.",
      lat: 52.4589,
      lng: 13.5528,
      createdBy: "seed",
    },
    discovery: {
      question: "All aboard! A tiny train chugs through the forest on narrow tracks — and the conductors, engineers, and ticket inspectors are all kids! Find where this miniature railway departs.",
      answerType: "text",
      verificationCriteria: "The answer is Parkeisenbahn or Parkeisenbahn Wuhlheide — the children's narrow-gauge railway. Accept: Parkeisenbahn, park railway, children's railway, the train.",
      hint: "Park + Eisenbahn (railway) = ?",
      difficulty: "easy",
    },
    challenge: {
      question: "How long is the railway loop through the forest? Check the info board at the station!",
      answerType: "text",
      verificationCriteria: "The railway loop is 7.5 km long. Accept: 7.5 km, 7.5, 7,5 km.",
      hint: "It's between 5 and 10 kilometers.",
      difficulty: "medium",
    },
  },
  {
    station: {
      name: "Sommerbad Wuhlheide",
      description: "A public outdoor swimming pool on the park's western edge — the perfect finish on a warm day.",
      lat: 52.4705,
      lng: 13.5195,
      createdBy: "seed",
    },
    discovery: {
      question: "Your final destination: after all that walking, what could be better than a splash? Find where the locals cool off on hot Berlin summer days, right at the edge of the park.",
      answerType: "text",
      verificationCriteria: "The answer is Sommerbad or Sommerbad Wuhlheide — the public outdoor swimming pool. Accept: Sommerbad, swimming pool, Freibad, the pool.",
      hint: "Sommer (summer) + Bad (bath/pool) = ?",
      difficulty: "easy",
    },
    challenge: {
      question: "What are the opening months of this Sommerbad? Check the sign at the entrance!",
      answerType: "text",
      verificationCriteria: "The Sommerbad is typically open from May to September. Accept: May to September, Mai bis September, May-September.",
      hint: "It covers the warm months of the year.",
      difficulty: "easy",
    },
  },
];

const createdStationIds: string[] = [];

for (const { station, discovery, challenge } of stationData) {
  const s: Station = {
    ...station,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  stations.create(s);
  createdStationIds.push(s.id);

  const dr: Riddle = {
    ...discovery,
    type: "discovery",
    id: crypto.randomUUID(),
    stationId: s.id,
  };
  riddles.create(dr);

  const cr: Riddle = {
    ...challenge,
    type: "challenge",
    id: crypto.randomUUID(),
    stationId: s.id,
  };
  riddles.create(cr);

  console.log(`  Station: ${s.name} (${s.id})`);
}

const hunt: Hunt = {
  id: crypto.randomUUID(),
  title: "Wuhlheide Explorer",
  description: "A family-friendly treasure hunt through Berlin's Volkspark Wuhlheide — solve riddles to discover hidden locations, then complete challenges at each station.",
  stationIds: createdStationIds,
  mode: "full",
  theme: "adventure",
  estimatedDuration: 90,
  ageRange: [6, 99],
  createdBy: "seed",
  createdAt: new Date().toISOString(),
};
hunts.create(hunt);

console.log(`\n  Hunt: ${hunt.title} (${hunt.id})`);
console.log(`  ${createdStationIds.length} stations, full mode (discovery + challenge), ~90 min`);
console.log(`  Play it at: /hunt/${hunt.id}`);
