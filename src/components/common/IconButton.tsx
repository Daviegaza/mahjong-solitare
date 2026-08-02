import type { ReactNode } from 'react';
import styles from './IconButton.module.css';

export type IconButtonVariant = 'default' | 'primary' | 'gold' | 'danger' | 'ghost';
export type IconButtonSize = 'sm' | 'md' | 'lg';

export interface IconButtonProps {
  icon: ReactNode;
  /** Accessible label for the button. */
  label: string;
  onClick?: () => void;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  disabled?: boolean;
  /** Optional count rendered as a badge in the corner; hidden when 0 or negative. */
  badge?: number;
  className?: string;
}

const VARIANT_CLASS: Record<IconButtonVariant, string> = {
  default: styles.variantDefault,
  primary: styles.variantPrimary,
  gold: styles.variantGold,
  danger: styles.variantDanger,
  ghost: styles.variantGhost,
};

const SIZE_CLASS: Record<IconButtonSize, string> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
};

export function IconButton({
  icon,
  label,
  onClick,
  variant = 'default',
  size = 'md',
  disabled = false,
  badge = 0,
  className,
}: IconButtonProps) {
  const visibleBadge = badge > 0;
  const badgeText = visibleBadge ? (badge > 99 ? '99+' : String(badge)) : '';

  return (
    <button
      type="button"
      className={[
        styles.button,
        VARIANT_CLASS[variant],
        SIZE_CLASS[size],
        className,
      ]
        .filter((c): c is string => Boolean(c))
        .join(' ')}
      onClick={onClick}
      disabled={disabled}
      aria-label={visibleBadge ? `${label} (${badge})` : label}
    >
      <span className={styles.icon}>{icon}</span>
      {visibleBadge && (
        <span className={styles.badge} aria-hidden="true">
          {badgeText}
        </span>
      )}
    </button>
  );
}
