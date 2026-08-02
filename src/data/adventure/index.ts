import type {
  AdventureLevel,
  AdventureRegion,
  ChallengeObjective,
  RewardChest,
} from '@/types';

// ─── Objective helpers ─────────────────────────────────────

const clearBoard: ChallengeObjective = {
  type: 'clear-board',
  description: 'Clear the entire board',
};

const noHints: ChallengeObjective = {
  type: 'no-hints',
  target: 1,
  description: 'Clear the board without using any hints',
};

const noShuffle: ChallengeObjective = {
  type: 'no-shuffle',
  target: 1,
  description: 'Clear the board without shuffling',
};

const noUndo: ChallengeObjective = {
  type: 'no-undo',
  target: 1,
  description: 'Clear the board without undoing a move',
};

function targetScore(target: number): ChallengeObjective {
  return {
    type: 'target-score',
    target,
    description: `Score at least ${target.toLocaleString()} points`,
  };
}

function underTime(target: number): ChallengeObjective {
  return {
    type: 'under-time',
    target,
    description: `Finish within ${target} seconds`,
  };
}

function maintainCombo(target: number): ChallengeObjective {
  return {
    type: 'maintain-combo',
    target,
    description: `Reach a combo chain of ${target}`,
  };
}

function limitedShuffles(target: number): ChallengeObjective {
  return {
    type: 'limited-shuffles',
    target,
    description: `Use no more than ${target} shuffle${target === 1 ? '' : 's'}`,
  };
}

// ─── Region / level builder ────────────────────────────────

interface LevelSpec {
  name: string;
  layoutId: string;
  objectives: ChallengeObjective[];
}

function createLevels(regionId: string, specs: LevelSpec[]): AdventureLevel[] {
  return specs.map((spec, index) => {
    const isBoss = index === 4 || index === specs.length - 1;
    return {
      id: `${regionId}-level-${index + 1}`,
      regionId,
      index: index + 1,
      name: spec.name,
      layoutId: spec.layoutId,
      objectives: spec.objectives,
      stars: 0,
      completed: false,
      unlocked: index < 3,
      isBoss,
      bestScore: 0,
      bestTime: null,
      lockedMessage: isBoss
        ? 'Complete the previous levels to challenge the boss of this region.'
        : 'Complete the previous levels to unlock this one.',
    };
  });
}

function createChest(
  id: string,
  name: string,
  regionName: string,
  rewards: RewardChest['rewards'],
): RewardChest {
  return {
    id,
    name,
    description: `Complete every level in ${regionName} with at least 1 star to claim this chest.`,
    rewards,
    claimed: false,
    unlockCondition: `Earn at least 1 star on every level in ${regionName}`,
  };
}

// ─── Regions ───────────────────────────────────────────────

export const ADVENTURE_REGIONS: AdventureRegion[] = [
  {
    id: 'bamboo-garden',
    name: 'Bamboo Garden',
    description:
      'A peaceful grove where the wind rustles through endless bamboo. Perfect for learning the art of mahjong.',
    icon: '🌿',
    color: '#4caf50',
    unlocked: true,
    completed: false,
    starsEarned: 0,
    totalStars: 18,
    rewardChest: createChest(
      'chest-bamboo-garden',
      'Bamboo Grove Chest',
      'Bamboo Garden',
      { coins: 500, gems: 10, xp: 150 },
    ),
    levels: createLevels('bamboo-garden', [
      {
        name: 'Gentle Beginnings',
        layoutId: 'beginner-flat',
        objectives: [clearBoard],
      },
      {
        name: 'Little Turtle',
        layoutId: 'mini-turtle',
        objectives: [clearBoard, noShuffle],
      },
      {
        name: 'Butterfly Meadows',
        layoutId: 'butterfly',
        objectives: [clearBoard, targetScore(5000)],
      },
      {
        name: 'The Bamboo Stack',
        layoutId: 'classic-stack',
        objectives: [clearBoard, underTime(360)],
      },
      {
        name: 'Turtle Guardian',
        layoutId: 'turtle',
        objectives: [clearBoard, noHints, noShuffle, underTime(300)],
      },
      {
        name: 'Heart of the Garden',
        layoutId: 'heart',
        objectives: [clearBoard, targetScore(12000), maintainCombo(4)],
      },
    ]),
  },
  {
    id: 'mountain-temple',
    name: 'Mountain Temple',
    description:
      'Monks carved these stone halls into the mountainside. Only the patient may pass through the temple gates.',
    icon: '⛩️',
    color: '#8d6e63',
    unlocked: false,
    completed: false,
    starsEarned: 0,
    totalStars: 18,
    rewardChest: createChest(
      'chest-mountain-temple',
      'Temple Relic Chest',
      'Mountain Temple',
      { coins: 800, gems: 15, xp: 250 },
    ),
    levels: createLevels('mountain-temple', [
      {
        name: 'Temple Steps',
        layoutId: 'temple',
        objectives: [clearBoard, targetScore(4000)],
      },
      {
        name: 'The Spiral Path',
        layoutId: 'spiral',
        objectives: [clearBoard, noUndo],
      },
      {
        name: 'Stone Stack',
        layoutId: 'classic-stack',
        objectives: [clearBoard, underTime(360)],
      },
      {
        name: 'Cloud Bridge',
        layoutId: 'bridge',
        objectives: [clearBoard, targetScore(6000)],
      },
      {
        name: 'Temple Guardian',
        layoutId: 'pyramid',
        objectives: [clearBoard, noHints, targetScore(15000), underTime(300)],
      },
      {
        name: 'High Pagoda',
        layoutId: 'pagoda',
        objectives: [clearBoard, maintainCombo(5), noShuffle],
      },
    ]),
  },
  {
    id: 'desert-palace',
    name: 'Desert Palace',
    description:
      'Golden sands hide a palace of legend. Caravans whisper of treasures buried beneath every dune.',
    icon: '🏜️',
    color: '#e6a23c',
    unlocked: false,
    completed: false,
    starsEarned: 0,
    totalStars: 21,
    rewardChest: createChest(
      'chest-desert-palace',
      'Caravan Treasure Chest',
      'Desert Palace',
      { coins: 1000, gems: 20, xp: 350 },
    ),
    levels: createLevels('desert-palace', [
      {
        name: 'Dune Pyramid',
        layoutId: 'pyramid',
        objectives: [clearBoard, targetScore(5000)],
      },
      {
        name: 'Sand Fortress',
        layoutId: 'fortress',
        objectives: [clearBoard, limitedShuffles(1)],
      },
      {
        name: 'Whirling Dunes',
        layoutId: 'spiral',
        objectives: [clearBoard, noUndo],
      },
      {
        name: 'Caravan Stack',
        layoutId: 'classic-stack',
        objectives: [clearBoard, underTime(300)],
      },
      {
        name: 'Mirage Fish',
        layoutId: 'fish',
        objectives: [clearBoard, noHints, targetScore(18000)],
      },
      {
        name: 'Desert Crossing',
        layoutId: 'bridge',
        objectives: [clearBoard, maintainCombo(4)],
      },
      {
        name: 'Sand Dragon',
        layoutId: 'dragon',
        objectives: [clearBoard, noShuffle, targetScore(25000), underTime(300)],
      },
    ]),
  },
  {
    id: 'ocean-pavilion',
    name: 'Ocean Pavilion',
    description:
      'A shimmering pavilion rising from the tides. Coral and pearl adorn every beam of this underwater court.',
    icon: '🌊',
    color: '#2196f3',
    unlocked: false,
    completed: false,
    starsEarned: 0,
    totalStars: 18,
    rewardChest: createChest(
      'chest-ocean-pavilion',
      'Pearl Crown Chest',
      'Ocean Pavilion',
      { coins: 1200, gems: 25, xp: 400 },
    ),
    levels: createLevels('ocean-pavilion', [
      {
        name: 'Coral Fish',
        layoutId: 'fish',
        objectives: [clearBoard, targetScore(6000)],
      },
      {
        name: 'Sea Butterflies',
        layoutId: 'butterfly',
        objectives: [clearBoard, underTime(330)],
      },
      {
        name: 'Tide Heart',
        layoutId: 'heart',
        objectives: [clearBoard, maintainCombo(3)],
      },
      {
        name: 'The Whirlpool',
        layoutId: 'spiral',
        objectives: [clearBoard, noUndo, targetScore(8000)],
      },
      {
        name: 'Sunken Temple',
        layoutId: 'temple',
        objectives: [clearBoard, noHints, noShuffle],
      },
      {
        name: 'Dragon Bridge',
        layoutId: 'bridge',
        objectives: [clearBoard, targetScore(30000), maintainCombo(6), underTime(240)],
      },
    ]),
  },
  {
    id: 'moonlit-village',
    name: 'Moonlit Village',
    description:
      'Under a silver moon, the village lanterns glow. Fireflies guide players through winding streets of stories.',
    icon: '🌙',
    color: '#5c6bc0',
    unlocked: false,
    completed: false,
    starsEarned: 0,
    totalStars: 21,
    rewardChest: createChest(
      'chest-moonlit-village',
      'Moon Lantern Chest',
      'Moonlit Village',
      { coins: 1400, gems: 30, xp: 450 },
    ),
    levels: createLevels('moonlit-village', [
      {
        name: 'Lantern Stack',
        layoutId: 'classic-stack',
        objectives: [clearBoard, targetScore(5000)],
      },
      {
        name: 'Village Hearts',
        layoutId: 'heart',
        objectives: [clearBoard, underTime(330)],
      },
      {
        name: 'Firefly Wings',
        layoutId: 'butterfly',
        objectives: [clearBoard, maintainCombo(4)],
      },
      {
        name: 'Spiral Alley',
        layoutId: 'spiral',
        objectives: [clearBoard, noUndo],
      },
      {
        name: 'Moon Temple',
        layoutId: 'temple',
        objectives: [clearBoard, noHints, targetScore(22000)],
      },
      {
        name: 'Koi Pond',
        layoutId: 'fish',
        objectives: [clearBoard, targetScore(9000), underTime(300)],
      },
      {
        name: 'Dragon Lantern',
        layoutId: 'dragon',
        objectives: [clearBoard, noShuffle, noHints, targetScore(35000)],
      },
    ]),
  },
  {
    id: 'frozen-pagoda',
    name: 'Frozen Pagoda',
    description:
      'A palace of ice where the wind never rests. Frost coats every tile, and only steady hands prevail.',
    icon: '❄️',
    color: '#81d4fa',
    unlocked: false,
    completed: false,
    starsEarned: 0,
    totalStars: 15,
    rewardChest: createChest(
      'chest-frozen-pagoda',
      'Frost Jewel Chest',
      'Frozen Pagoda',
      { coins: 1600, gems: 35, xp: 500 },
    ),
    levels: createLevels('frozen-pagoda', [
      {
        name: 'Frost Pagoda',
        layoutId: 'pagoda',
        objectives: [clearBoard, targetScore(7000)],
      },
      {
        name: 'Ice Turtle',
        layoutId: 'mini-turtle',
        objectives: [clearBoard, underTime(300)],
      },
      {
        name: 'Snow Stack',
        layoutId: 'classic-stack',
        objectives: [clearBoard, noUndo],
      },
      {
        name: 'Blizzard Spiral',
        layoutId: 'spiral',
        objectives: [clearBoard, maintainCombo(5)],
      },
      {
        name: 'Glacier Pyramid',
        layoutId: 'pyramid',
        objectives: [clearBoard, noHints, noShuffle, targetScore(28000)],
      },
    ]),
  },
  {
    id: 'dragon-summit',
    name: 'Dragon Summit',
    description:
      'The highest peak, where the great dragons roost. Storm clouds gather for those brave enough to climb.',
    icon: '🐉',
    color: '#f44336',
    unlocked: false,
    completed: false,
    starsEarned: 0,
    totalStars: 18,
    rewardChest: createChest(
      'chest-dragon-summit',
      'Dragon Hoard Chest',
      'Dragon Summit',
      { coins: 1800, gems: 40, xp: 600 },
    ),
    levels: createLevels('dragon-summit', [
      {
        name: 'Dragon Ascent',
        layoutId: 'dragon',
        objectives: [clearBoard, targetScore(9000)],
      },
      {
        name: 'Summit Fortress',
        layoutId: 'fortress',
        objectives: [clearBoard, limitedShuffles(1)],
      },
      {
        name: 'Cloud Stack',
        layoutId: 'classic-stack',
        objectives: [clearBoard, underTime(270)],
      },
      {
        name: 'Storm Spiral',
        layoutId: 'spiral',
        objectives: [clearBoard, maintainCombo(5), targetScore(12000)],
      },
      {
        name: 'Sky Pagoda',
        layoutId: 'pagoda',
        objectives: [clearBoard, noHints, noShuffle, underTime(240)],
      },
      {
        name: 'Dragon Heart',
        layoutId: 'heart',
        objectives: [clearBoard, targetScore(45000), maintainCombo(8)],
      },
    ]),
  },
  {
    id: 'celestial-realm',
    name: 'Celestial Realm',
    description:
      'Beyond the clouds lies the realm of the gods. Only true masters may walk these golden halls.',
    icon: '✨',
    color: '#ffd700',
    unlocked: false,
    completed: false,
    starsEarned: 0,
    totalStars: 24,
    rewardChest: createChest(
      'chest-celestial-realm',
      'Celestial Crown Chest',
      'Celestial Realm',
      { gems: 100, title: 'Celestial Master', avatarId: 'unicorn' },
    ),
    levels: createLevels('celestial-realm', [
      {
        name: 'Celestial Dragon',
        layoutId: 'dragon',
        objectives: [clearBoard, targetScore(10000)],
      },
      {
        name: 'Heavenly Wings',
        layoutId: 'butterfly',
        objectives: [clearBoard, underTime(270)],
      },
      {
        name: 'Jade Temple',
        layoutId: 'temple',
        objectives: [clearBoard, noUndo, targetScore(14000)],
      },
      {
        name: 'Golden Pagoda',
        layoutId: 'pagoda',
        objectives: [clearBoard, maintainCombo(6)],
      },
      {
        name: "Heaven's Gate",
        layoutId: 'fortress',
        objectives: [clearBoard, noHints, noShuffle, targetScore(50000)],
      },
      {
        name: 'Eternal Pyramid',
        layoutId: 'pyramid',
        objectives: [clearBoard, targetScore(18000), underTime(240)],
      },
      {
        name: 'Cosmic Spiral',
        layoutId: 'spiral',
        objectives: [clearBoard, maintainCombo(8), noUndo],
      },
      {
        name: 'Celestial Dragon King',
        layoutId: 'dragon',
        objectives: [
          clearBoard,
          noHints,
          noShuffle,
          noUndo,
          targetScore(75000),
        ],
      },
    ]),
  },
];

/**
 * Look up an adventure region by its id.
 */
export function getRegionById(id: string): AdventureRegion | undefined {
  return ADVENTURE_REGIONS.find((region) => region.id === id);
}

/**
 * Look up a level by id across all regions.
 */
export function getLevelById(id: string): AdventureLevel | undefined {
  for (const region of ADVENTURE_REGIONS) {
    const level = region.levels.find((candidate) => candidate.id === id);
    if (level) {
      return level;
    }
  }
  return undefined;
}
