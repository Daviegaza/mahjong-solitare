# 🀄 Mahjong Solitaire

A premium, mobile-first Mahjong Solitaire tile-matching puzzle game built with React, TypeScript, and Vite.

## Features

### Core Gameplay
- **Authentic Mahjong Solitaire** — Match pairs of identical free tiles to clear the board
- **Free-Tile Detection Engine** — Accurate availability calculation using bounding-box intersection
- **Multiple Tile Categories** — Characters, Bamboo, Dots, Winds, Dragons, Flowers, Seasons
- **Solvability Validation** — DFS-based solver ensures playable boards
- **Intelligent Hint System** — Suggests optimal pairs that expose the most new tiles
- **Safe Shuffle System** — Redistributes remaining tiles while preserving solvability
- **Undo/Redo** — Full move history with state snapshots
- **Combo System** — Chain quick matches for score multipliers
- **Progressive Scoring** — Base score, combo bonuses, time bonuses, difficulty multipliers

### Game Modes
- **Classic** — Standard Mahjong Solitaire with customizable difficulty
- **Quick Play** — Jump right into a random layout
- **Daily Challenge** — Unique seeded puzzle every day, global leaderboard
- **Time Attack** — Clear before time runs out
- **Zen Mode** — No pressure, unlimited undo, relaxing atmosphere
- **Limited Shuffle** — Strategic mode with fixed shuffle count
- **Memory Mode** — Tiles briefly revealed then face-down
- **Adventure Mode** — Journey through 8 themed regions, 40+ levels

### 15+ Layouts
Turtle, Pyramid, Dragon, Fortress, Butterfly, Heart, Fish, Temple, Pagoda, Bridge, Spiral, Classic Stack, Mini Turtle, Beginner Flat, and more.

### Progression
- Player levels with XP
- Daily and weekly missions
- 30+ achievements across 5 rarity tiers
- 7-day login rewards
- Stars on every layout and adventure level
- Virtual currencies: Coins, Gems, Hint Tokens, Shuffle Tokens

### Customization
- 12 background themes (Bamboo Garden, Royal Palace, Galaxy, etc.)
- 12 tile sets (Classic Ivory, Jade, Porcelain, Large Print, High Contrast, etc.)
- Shop with simulated purchases using earned currencies

### Accessibility
- Keyboard navigation
- Screen reader labels with tile status
- High contrast mode
- Large print tile symbols
- Reduced motion support
- Large touch targets (44px minimum)

## Tech Stack

| Technology | Purpose |
|---|---|
| React 18 | UI framework |
| TypeScript 5.6 | Type safety |
| Vite 6 | Build tool |
| Zustand 5 | State management |
| React Router 6 | Routing |
| Framer Motion 11 | Animations |
| Lucide React | Icons |
| Web Audio API | Sound effects |
| Pointer Events | Touch/mouse input |
| LocalStorage | Persistence |
| Vitest | Testing |

## Getting Started

### Prerequisites
- Node.js 18+ or 20+
- npm 9+

### Installation
```bash
npm install
```

### Development
```bash
npm run dev
```
Opens at `http://localhost:5173`

### Build
```bash
npm run build
```

### Preview Production Build
```bash
npm run preview
```

### Lint
```bash
npm run lint
```

### Test
```bash
npm run test
```

## Project Structure

```
src/
├── assets/           # Static assets (audio, images, icons)
├── components/       # Reusable UI components
│   ├── common/       # Buttons, cards, modals, badges
│   ├── navigation/   # Header, bottom nav
│   ├── game/         # Board, toolbar, score display
│   ├── tiles/        # MahjongTile, TileFace, TileStack
│   └── modals/       # Pause, Win, NoMoves, Results
├── constants/        # Game constants, scoring, design tokens
├── data/             # Static data
│   ├── layouts/      # 15+ layout position definitions
│   ├── tiles/        # Tile set definitions
│   ├── adventure/    # Adventure mode regions and levels
│   └── mock/         # Mock leaderboards, events, notifications
├── engine/           # Game logic (framework-agnostic)
│   ├── availability/ # Free-tile detection
│   ├── matching/     # Pair validation
│   ├── generation/   # Tile generation
│   ├── solvability/  # Solution path finding
│   ├── shuffle/      # Safe shuffle
│   ├── hints/        # Hint engine
│   ├── scoring/      # Score calculation
│   └── persistence/  # Save/load
├── hooks/            # React hooks
├── pages/            # Route pages
├── services/         # Service layer abstractions
├── stores/           # Zustand state stores
├── styles/           # Global CSS and design tokens
├── types/            # TypeScript type definitions
├── utils/            # Utility functions
├── App.tsx           # Root component with routes
└── main.tsx          # Entry point
```

## Mahjong Solitaire Rules

### Objective
Remove all tiles from the board by matching identical pairs.

### Free Tile Rule
A tile is **free** (removable) only when:
1. No tile is covering it (on a higher layer overlapping its area)
2. At least one horizontal side (left or right) is open

### Matching Rules
- **Suited Tiles** (Characters, Bamboo, Dots): Must match exactly — same suit AND same value
- **Wind Tiles**: Must match exactly — same wind direction
- **Dragon Tiles**: Must match exactly — same dragon color
- **Flower Tiles**: Any flower matches any other flower 🌸
- **Season Tiles**: Any season matches any other season 🍂

### Tile Set
- Characters 1–9: 4 copies each (36 tiles)
- Bamboo 1–9: 4 copies each (36 tiles)
- Dots 1–9: 4 copies each (36 tiles)
- Winds (E, S, W, N): 4 copies each (16 tiles)
- Dragons (Red, Green, White): 4 copies each (12 tiles)
- Flowers (4 types): 4 tiles
- Seasons (4 types): 4 tiles
- **Total**: 144 tiles (72 pairs)

## How It Works

### Free-Tile Detection
The engine uses bounding-box intersection to determine:
- **Covered**: A tile is covered if any non-removed tile on a higher layer overlaps its bounding box
- **Left-blocked**: Another non-removed tile exists to the immediate left on the same layer
- **Right-blocked**: Another non-removed tile exists to the immediate right on the same layer
- **Free**: Not covered AND (not left-blocked OR not right-blocked)

### Solvability
The solver uses depth-first search with backtracking to verify a complete solution path exists. For randomized tile assignments, if the initial layout isn't solvable, tiles are redistributed until a valid board is found.

### Shuffle
Shuffle preserves tile positions and removed-state while redistributing remaining tile identities. It validates that at least one valid pair exists after shuffling and prefers solvable resulting boards.

### Hint System
Hints evaluate all valid pairs and score them by:
1. Number of new tiles that become free after removing the pair
2. Strategic value (exposing high-value or blocking tiles)
3. Avoiding previously hinted pairs

## Mobile Gestures

- **Tap**: Select a free tile
- **Second Tap**: Match with selected tile (if compatible)
- **Tap Blocked Tile**: See why it's unavailable
- **Pinch**: Zoom in/out
- **Drag**: Pan the board (when zoomed)
- **Double-tap**: Quick match or reset view (configurable)

## Adding Content

### Adding a Layout
1. Create a new file in `src/data/layouts/`
2. Export a `LayoutDefinition` with positions array
3. Register it in `src/data/layouts/index.ts`

### Adding a Tile Set
1. Add entry to the array in `src/data/tiles/index.ts`
2. Include color/style CSS variables if needed

### Adding a Theme
1. Add entry to the themes array in the inventory store initializer
2. Define CSS variable overrides for the theme

### Adding Adventure Levels
1. Edit `src/data/adventure/index.ts`
2. Add levels to existing regions or create new regions

### Replacing Mock Data with a Backend
All mock data functions are in `src/data/mock/`. Replace them with API calls. The store interfaces remain the same — just swap the data source.

## Limitations (Frontend-Only)

- All data is stored in localStorage (cleared if browser data is cleared)
- Leaderboards use mock data
- No real multiplayer
- No real purchases
- No cross-device sync
- No push notifications
- Daily challenges use the same seed for all players (simulated)

## Future Improvements

- Service Worker for offline play
- IndexedDB for larger save data
- Canvas-based board rendering for complex layouts
- Real backend with user accounts
- Cross-platform mobile apps (React Native / Capacitor)
- Social features (friend challenges, share replays)
- Custom layout editor
- More tile art variations
- Sound effect recordings
- Localization (i18n)

---

Built with ❤️ using React, TypeScript, and Vite.
