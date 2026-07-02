# Open Scavenger

A free, open-source GPS-guided treasure hunt platform. Create scavenger hunts with riddles that lead players through real-world locations using their phone's GPS.

## What is Open Scavenger?

Open Scavenger lets you design treasure hunts where players solve riddles and navigate to physical locations. Whether it's a family outing in a park, a team-building exercise, or a city exploration game, you create the stations, write the riddles, and share the hunt with anyone.

Everything runs in the browser — no app downloads needed. Players just open the link on their phone.

## How it works

### Creating a hunt

A hunt is a series of **stations** — real-world locations that players visit in order. Each station has GPS coordinates and any number of riddles attached to it.

#### Stations

A station is a point of interest on the map: a landmark, a statue, a park bench — anywhere you want players to go. When you add a station, you give it:

- A **name** and **description**
- **GPS coordinates** (or tap "Use my location" if you're standing there)
- **Riddles** — at least one is required, but you can add as many as you like

#### Two types of riddles

Each riddle is either a **discovery** or a **challenge**. You can add multiple riddles of each type to a station — there's no limit.

- **Discovery riddle** — A clue that leads players *to* the station. Players solve this riddle to figure out where to go next. The station's location stays hidden on the map until they get the answer right.

- **Challenge riddle** — A question players answer *at* the station. They've already arrived, and now they need to observe their surroundings to answer (e.g., "What year is on the plaque?" or "How many pillars hold up the entrance?").

Having multiple riddles of the same type gives you variety — different players or replay sessions can get different questions. Which riddle types get used depends on the hunt mode.

#### Three hunt modes

When you create a hunt, you choose how discovery and challenge riddles combine:

| Mode | What happens | Riddles used |
|------|-------------|--------------|
| **Discovery** | Solve a riddle to reveal each station's location, then walk there. | Discovery only |
| **Challenge** | Stations are revealed one at a time — walk there, then solve a riddle on site. | Challenge only |
| **Full** | Solve a riddle to find the station, walk there, then solve a challenge on arrival. | Both |

Only stations that have the required riddle type(s) can be added to a hunt. The hunt creation screen filters automatically — if you pick "Full" mode, only stations with both riddle types appear.

### Playing a hunt

Open a hunt link on your phone and the game starts automatically.

#### The play screen

- A **map** fills most of the screen, showing your live GPS position (blue dot) and any revealed stations (numbered green markers).
- A **bottom panel** shows the current riddle or navigation info.
- A **progress badge** in the header tracks how many stations you've completed.

#### Game flow (varies by mode)

**Discovery mode:**
1. Read the discovery riddle and type your answer.
2. If correct, the next station appears on the map with an animated dotted line showing the path.
3. Walk to the station. A live distance counter shows how far you are.
4. When you're within 50 meters, you automatically check in (or tap "I'm here" manually).
5. Repeat for the next station.

**Challenge mode:**
1. The next station appears on the map immediately.
2. Walk there using the GPS distance indicator.
3. On arrival, a challenge riddle appears — answer it to unlock the next station.

**Full mode:**
1. Solve the discovery riddle to reveal the station.
2. Walk there.
3. Solve the challenge riddle on site.
4. Repeat.

#### Map features

- **Pulsing green markers** for active/revealed stations.
- **Faded gray markers** for stations you've already completed.
- **Animated dotted route line** that draws itself between stations when a new one is revealed, then fades to a gray trail as you progress — giving you a visual breadcrumb of your journey.
- **Live GPS tracking** with your position shown as a blue dot.
- **Automatic zoom** to fit both the previous and next station in view during transitions.

#### Finishing

When you complete the final station, a "Treasure Found!" banner appears with your total station count.

### Answer verification

When you submit an answer, the system checks it against the riddle's verification criteria:

- **With AI**: If the host has enabled AI verification, your answer is evaluated by Claude (Anthropic's AI), which can understand paraphrasing, alternate spellings, and partial answers.
- **Without AI**: Falls back to simple text matching against the expected answer. Flexible enough for common variations.

Wrong answers show the riddle's hint (if one was set) to nudge you in the right direction.

### Station QR codes

Each station has its own page (`/s/{id}`) that can be linked from a QR code or NFC tag placed at the physical location. Scanning it shows the station name, description, and riddle count.

## Getting started

### Requirements

- [Deno](https://docs.deno.com/runtime/getting_started/installation) (v2.9+)

### Run locally

```bash
# Start the dev server
deno task dev

# Seed the database with a sample hunt (Wuhlheide Explorer, Berlin)
deno task seed

# Run tests
deno task test
```

The app runs at `http://localhost:5173` by default. Data is stored in a local SQLite database (`data/open-scavenger.db`) — no external database needed.

### Optional: AI-powered answer verification

Set the `ANTHROPIC_API_KEY` environment variable to enable smarter answer checking. Without it, the app uses simple text matching, which works fine for most riddles.

## Sample hunt: Wuhlheide Explorer

The included seed data creates a 6-station treasure hunt through Berlin's Volkspark Wuhlheide, featuring:

- S-Bahnhof Wuhlheide (the train station entrance)
- Modellpark Berlin-Brandenburg (miniature landmark park)
- Parkbühne Wuhlheide (open-air concert venue)
- FEZ Berlin (Europe's largest children's recreation center)
- Parkeisenbahn Wuhlheide (a children's railway)
- Sommerbad Wuhlheide (outdoor swimming pool)

Each station has both a discovery riddle and a challenge riddle. The hunt runs in Full mode — solve a clue to find each spot, then answer a question when you get there. Estimated time: ~90 minutes.

Run `deno task seed` to load it, then open the hunt from the home page.

## License

Open source. Free to use, modify, and share.
