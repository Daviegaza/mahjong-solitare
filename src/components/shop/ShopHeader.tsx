// ─── Shop Header ──────────────────────────────────────────────────────────────
// Sticky page header for shop pages (themes / tile sets): back button, title
// and the player's coin + gem balances.

import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CurrencyBadge, IconButton } from '@/components/common';
import { usePlayerStore } from '@/stores/playerStore';
import styles from './ShopHeader.module.css';

export interface ShopHeaderProps {
  title: string;
}

export function ShopHeader({ title }: ShopHeaderProps) {
  const navigate = useNavigate();
  const player = usePlayerStore((state) => state.player);

  return (
    <header className={styles.header}>
      <span className={styles.backSlot}>
        <IconButton
          icon={<ArrowLeft size={20} />}
          label="Go back"
          variant="ghost"
          onClick={() => navigate(-1)}
        />
      </span>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.wallet} aria-label="Your currencies">
        <CurrencyBadge type="coins" amount={player?.coins ?? 0} size="sm" />
        <CurrencyBadge type="gems" amount={player?.gems ?? 0} size="sm" />
      </div>
    </header>
  );
}
