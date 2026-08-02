// ─── Gameplay Modals ────────────────────────────────────────────────────────
// In-game overlay components shown during a Mahjong Solitaire game.

export { PauseModal } from './PauseModal';
export type { PauseModalProps } from './PauseModal';

export { NoMovesModal } from './NoMovesModal';
export type { NoMovesModalProps } from './NoMovesModal';

export { WinModal } from './WinModal';
export type { WinModalProps } from './WinModal';

export { ResultsCard } from './ResultsCard';
export type { ResultsCardProps } from './ResultsCard';

export { HintOverlay } from './HintOverlay';
export type { HintOverlayProps } from './HintOverlay';

export { BlockedTileInfo } from './BlockedTileInfo';
export type { BlockedTileInfoProps } from './BlockedTileInfo';

// Shared result helpers (also useful for pages that render results).
export { computeStars, getResultBadges, useCountUp } from './resultUtils';
export type { ResultBadge } from './resultUtils';
