import styles from './CurrencyBadge.module.css';

export type CurrencyType =
  | 'coins'
  | 'gems'
  | 'hint-tokens'
  | 'shuffle-tokens'
  | 'stars'
  | 'xp';

export type CurrencyBadgeSize = 'sm' | 'md';

export interface CurrencyBadgeProps {
  type: CurrencyType;
  amount: number;
  size?: CurrencyBadgeSize;
}

const CURRENCY_ICONS: Record<CurrencyType, string> = {
  coins: '🪙',
  gems: '💎',
  'hint-tokens': '💡',
  'shuffle-tokens': '🔀',
  stars: '⭐',
  xp: '✨',
};

const SIZE_CLASS: Record<CurrencyBadgeSize, string> = {
  sm: styles.badgeSm,
  md: styles.badgeMd,
};

export function CurrencyBadge({ type, amount, size = 'md' }: CurrencyBadgeProps) {
  return (
    <span className={`${styles.badge} ${SIZE_CLASS[size]}`}>
      <span className={styles.icon} aria-hidden="true">
        {CURRENCY_ICONS[type]}
      </span>
      <span>{amount.toLocaleString()}</span>
    </span>
  );
}
