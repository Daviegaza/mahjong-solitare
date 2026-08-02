// ─── Shop Header ──────────────────────────────────────────────────────────────
// Sticky page header for shop pages (themes / tile sets): back button, title
// and the player's coin + gem balances.

import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CurrencyBadge, IconButton } from '@/components/common';
import { usePlayerStore } from '@/stores/playerStore';

export interface ShopHeaderProps {
  title: string;
}

export function ShopHeader({ title }: ShopHeaderProps) {
  const navigate = useNavigate();
  const player = usePlayerStore((state) => state.player);

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-2)',
        minHeight: 'var(--header-height)',
        padding: 'var(--space-2) var(--space-3)',
        paddingTop: 'calc(var(--space-2) + var(--safe-area-top))',
        background: 'var(--color-surface)',
        borderBottom: '1px solid rgba(0, 0, 0, 0.08)',
      }}
    >
      <IconButton
        icon={<ArrowLeft size={20} />}
        label="Go back"
        variant="ghost"
        onClick={() => navigate(-1)}
      />
      <h1
        style={{
          flex: 1,
          textAlign: 'center',
          margin: 0,
          fontSize: 'var(--font-size-md)',
          fontWeight: 'var(--font-weight-semibold)',
          color: 'var(--color-text-primary)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {title}
      </h1>
      <div style={{ display: 'flex', gap: 4, flexShrink: 0 }} aria-label="Your currencies">
        <CurrencyBadge type="coins" amount={player?.coins ?? 0} size="sm" />
        <CurrencyBadge type="gems" amount={player?.gems ?? 0} size="sm" />
      </div>
    </header>
  );
}
