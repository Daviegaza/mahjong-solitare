// ─── Tile Face ─────────────────────────────────────────────
// Renders just the face content of a mahjong tile (suit symbol and
// value) without the tile chrome (border, 3D edge, shadows). The
// chrome lives in `MahjongTile`.

import type { Dragon, MahjongTile, Wind } from '@/types';
import styles from './TileFace.module.css';

export interface TileFaceProps {
  tile: MahjongTile;
  /** Enlarge all symbols for accessibility ("large print" tile set). */
  largePrint?: boolean;
  /** Maximum-contrast colors for accessibility. */
  highContrast?: boolean;
}

export const WIND_CHARS: Record<Wind, string> = {
  east: '東',
  south: '南',
  west: '西',
  north: '北',
};

export const WIND_LETTERS: Record<Wind, string> = {
  east: 'E',
  south: 'S',
  west: 'W',
  north: 'N',
};

export const DRAGON_CHARS: Record<Dragon, string> = {
  red: '中',
  green: '發',
  white: '白',
};

const CHARACTER_SUFFIX = '萬';
const FLOWER_ICON = '🌸';
const SEASON_ICON = '🍂';

const FLOWER_ORDER = ['plum', 'orchid', 'chrysanthemum', 'bamboo'] as const;
const SEASON_ORDER = ['spring', 'summer', 'autumn', 'winter'] as const;

/**
 * Flowers and seasons are generated with a `bonusName` but no numeric value;
 * derive their display number (1-4) from the kind order, falling back to the
 * tile's value when one is present (e.g. extended layouts).
 */
function getBonusNumber(tile: MahjongTile): number {
  if (tile.value != null) return tile.value;
  const names: readonly string[] = tile.suit === 'seasons' ? SEASON_ORDER : FLOWER_ORDER;
  const index = names.indexOf(tile.bonusName ?? '');
  return index >= 0 ? index + 1 : 1;
}

/**
 * Dice-style ● positions (row, column) inside a 3x3 grid, used to lay out
 * dots tiles for values 1-9.
 */
const DOT_LAYOUTS: Record<number, ReadonlyArray<readonly [number, number]>> = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [0, 2],
    [2, 0],
    [2, 2],
  ],
  5: [
    [0, 0],
    [0, 2],
    [1, 1],
    [2, 0],
    [2, 2],
  ],
  6: [
    [0, 0],
    [0, 1],
    [0, 2],
    [2, 0],
    [2, 1],
    [2, 2],
  ],
  7: [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 1],
    [2, 0],
    [2, 1],
    [2, 2],
  ],
  8: [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 0],
    [1, 2],
    [2, 0],
    [2, 1],
    [2, 2],
  ],
  9: [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 0],
    [1, 1],
    [1, 2],
    [2, 0],
    [2, 1],
    [2, 2],
  ],
};

/** Human-readable description of a tile kind, e.g. "Character 5". */
export function describeTileKind(tile: MahjongTile): string {
  switch (tile.suit) {
    case 'characters':
      return `Character ${tile.value}`;
    case 'bamboo':
      return `Bamboo ${tile.value}`;
    case 'dots':
      return `Dots ${tile.value}`;
    case 'winds': {
      const wind = tile.wind ?? 'east';
      return `${WIND_LETTERS[wind]} wind (${WIND_CHARS[wind]})`;
    }
    case 'dragons':
      return `${tile.dragon ?? 'red'} dragon`;
    case 'flowers':
      return tile.bonusName ? `Flower ${tile.bonusName}` : 'Flower';
    case 'seasons':
      return tile.bonusName ? `Season ${tile.bonusName}` : 'Season';
  }
}

export function TileFace({ tile, largePrint = false, highContrast = false }: TileFaceProps) {
  const className = [
    styles.face,
    largePrint ? styles.largePrint : '',
    highContrast ? styles.highContrast : '',
  ]
    .filter(Boolean)
    .join(' ');

  switch (tile.suit) {
    case 'characters':
      return (
        <div className={className} aria-hidden="true">
          <span className={styles.characterNumber}>{tile.value}</span>
          <span
            className={`${styles.characterSuffix} ${(tile.copyIndex ?? 0) < 4 ? styles.characterSuffixRed : ''}`}
          >
            {CHARACTER_SUFFIX}
          </span>
        </div>
      );

    case 'bamboo':
      return (
        <div className={className} aria-hidden="true">
          <span className={styles.bambooNumber}>{tile.value}</span>
          <span className={styles.bambooStalk} aria-hidden="true">
            <span className={styles.bambooSegment} />
            <span className={`${styles.bambooSegment} ${styles.bambooSegmentLight}`} />
            <span className={styles.bambooSegment} />
          </span>
        </div>
      );

    case 'dots': {
      const value = Math.min(9, Math.max(1, tile.value ?? 1));
      const layout = DOT_LAYOUTS[value] ?? DOT_LAYOUTS[1];
      return (
        <div className={className} aria-hidden="true">
          <span className={styles.dotsNumber}>{value}</span>
          <span className={styles.dotsPattern}>
            {layout.map(([row, col], index) => (
              <span
                key={index}
                className={styles.dotCell}
                style={{ gridRow: row + 1, gridColumn: col + 1 }}
              >
                <span className={styles.dot}>●</span>
              </span>
            ))}
          </span>
        </div>
      );
    }

    case 'winds': {
      const wind = tile.wind ?? 'east';
      const windClass =
        wind === 'east'
          ? styles.windEast
          : wind === 'south'
            ? styles.windSouth
            : wind === 'west'
              ? styles.windWest
              : styles.windNorth;
      return (
        <div className={className} aria-hidden="true">
          <span className={`${styles.windChar} ${windClass}`}>{WIND_CHARS[wind]}</span>
          <span className={styles.windLetter}>{WIND_LETTERS[wind]}</span>
        </div>
      );
    }

    case 'dragons': {
      const dragon = tile.dragon ?? 'red';
      const dragonClass =
        dragon === 'red'
          ? styles.dragonRed
          : dragon === 'green'
            ? styles.dragonGreen
            : styles.dragonWhite;
      return (
        <div className={className} aria-hidden="true">
          <span className={`${styles.dragonChar} ${dragonClass}`}>{DRAGON_CHARS[dragon]}</span>
        </div>
      );
    }

    case 'flowers':
      return (
        <div className={className} aria-hidden="true">
          <span className={styles.bonusIcon} aria-hidden="true">
            {FLOWER_ICON}
          </span>
          <span className={styles.bonusNumber}>{getBonusNumber(tile)}</span>
        </div>
      );

    case 'seasons':
      return (
        <div className={className} aria-hidden="true">
          <span className={styles.bonusIcon} aria-hidden="true">
            {SEASON_ICON}
          </span>
          <span className={styles.bonusNumber}>{getBonusNumber(tile)}</span>
        </div>
      );
  }
}
