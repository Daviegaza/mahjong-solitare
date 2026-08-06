import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Lock } from 'lucide-react';
import { EmptyState, useToast } from '@/components/common';
import { ShopHeader } from '@/components/shop/ShopHeader';
import { PurchaseModal } from '@/components/shop/PurchaseModal';
import { usePlayerStore } from '@/stores/playerStore';
import type { Theme, ThemeCategory } from '@/types';
import styles from './ThemesPage.module.css';

type ThemeTab = 'all' | ThemeCategory;

const TABS: { id: ThemeTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'nature', label: 'Nature' },
  { id: 'royal', label: 'Royal' },
  { id: 'modern', label: 'Modern' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'cultural', label: 'Cultural' },
  { id: 'fantasy', label: 'Fantasy' },
];

const CATEGORY_EMOJI: Record<ThemeCategory, string> = {
  nature: '🌿',
  royal: '👑',
  modern: '🌆',
  minimal: '🤍',
  cultural: '🏯',
  fantasy: '🪐',
};

function Price({ price }: { price: { coins?: number; gems?: number } }) {
  if (price.gems) {
    return (
      <>
        💎 {price.gems.toLocaleString()} gems
      </>
    );
  }
  if (price.coins) {
    return (
      <>
        🪙 {price.coins.toLocaleString()} coins
      </>
    );
  }
  return <>Free</>;
}

function ThemeCard({
  theme,
  level,
  onSelect,
}: {
  theme: Theme;
  level: number;
  onSelect: (theme: Theme) => void;
}) {
  const lockedByLevel = !theme.purchased && level < theme.unlockLevel;

  // Live preview straight from the theme's board variables, so the card
  // shows the actual in-game table gradient, panel and accent colors.
  const vars = theme.cssVariables;
  const bgTop = vars['--board-bg-top'] ?? theme.previewColor;
  const bgMid = vars['--board-bg'] ?? theme.previewColor;
  const bgBottom = vars['--board-bg-bottom'] ?? 'rgba(0, 0, 0, 0.55)';
  const accent = vars['--board-accent'] ?? '#c9a84c';
  const panel = vars['--board-panel'] ?? 'rgba(0, 0, 0, 0.4)';
  const panelBorder = vars['--board-panel-border'] ?? 'rgba(255, 255, 255, 0.25)';
  const text = vars['--board-text'] ?? '#ffffff';

  const meta = theme.equipped
    ? 'Currently equipped'
    : theme.purchased
      ? 'Owned — tap to equip'
      : lockedByLevel
        ? `Unlocks at level ${theme.unlockLevel}`
        : <Price price={theme.price} />;

  return (
    <motion.button
      type="button"
      className={`${styles.card} ${theme.equipped ? styles.equipped : ''}`}
      onClick={() => onSelect(theme)}
      whileTap={{ scale: 0.96 }}
      aria-label={`${theme.name}${theme.equipped ? ', currently equipped' : theme.purchased ? ', owned' : ', locked'}`}
    >
      <div
        className={styles.preview}
        style={{
          background: `linear-gradient(160deg, ${bgTop} 0%, ${bgMid} 55%, ${bgBottom} 100%)`,
        }}
      >
        <span className={styles.previewEmoji} aria-hidden="true">
          {CATEGORY_EMOJI[theme.category]}
        </span>
        <span
          className={styles.previewChip}
          style={{ background: panel, borderColor: panelBorder }}
          aria-hidden="true"
        >
          <span className={styles.previewDot} style={{ background: accent }} />
          <span className={styles.previewLine} style={{ background: text }} />
          <span
            className={`${styles.previewLine} ${styles.previewLineShort}`}
            style={{ background: accent }}
          />
        </span>
        {theme.equipped && (
          <motion.span
            className={styles.equippedBadge}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 18 }}
          >
            <Check size={12} /> Equipped
          </motion.span>
        )}
        {!theme.purchased && (
          <span className={styles.lockOverlay} aria-hidden="true">
            <Lock size={18} />
          </span>
        )}
      </div>
      <div className={styles.cardBody}>
        <span className={styles.cardName}>{theme.name}</span>
        <span className={styles.cardMeta}>{meta}</span>
      </div>
    </motion.button>
  );
}

/**
 * Themes shop / collection — category tabs, a grid of theme cards with
 * previews, prices and purchase/equip flow backed by the player store.
 */
export const ThemesPage: React.FC = () => {
  const toast = useToast();
  const themes = usePlayerStore((state) => state.themes);
  const player = usePlayerStore((state) => state.player);
  const purchaseTheme = usePlayerStore((state) => state.purchaseTheme);
  const equipTheme = usePlayerStore((state) => state.equipTheme);

  const [activeTab, setActiveTab] = useState<ThemeTab>('all');
  const [purchaseTarget, setPurchaseTarget] = useState<Theme | null>(null);

  const filtered = useMemo(
    () =>
      activeTab === 'all'
        ? themes
        : themes.filter((theme) => theme.category === activeTab),
    [themes, activeTab],
  );

  const handleSelect = (theme: Theme) => {
    if (theme.equipped) {
      toast.info(`"${theme.name}" is already equipped`);
      return;
    }
    if (!theme.purchased) {
      setPurchaseTarget(theme);
      return;
    }
    equipTheme(theme.id);
    toast.success(`Equipped "${theme.name}"`);
  };

  const handleConfirmPurchase = () => {
    if (!purchaseTarget) return;
    const purchased = purchaseTheme(purchaseTarget.id);
    if (!purchased) {
      toast.error(`Not enough currency to buy "${purchaseTarget.name}"`);
      setPurchaseTarget(null);
      return;
    }
    equipTheme(purchaseTarget.id);
    toast.success(`Purchased and equipped "${purchaseTarget.name}"!`);
    setPurchaseTarget(null);
  };

  return (
    <div className={`page-container ${styles.page}`}>
      <ShopHeader title="Themes" />

      <div className={styles.tabsRow} role="tablist" aria-label="Theme categories">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon="🎨"
          title="No themes here"
          description="New themes arrive regularly. Check back soon!"
        />
      ) : (
        <div className={styles.grid}>
          {filtered.map((theme) => (
            <ThemeCard
              key={theme.id}
              theme={theme}
              level={player?.level ?? 1}
              onSelect={handleSelect}
            />
          ))}
        </div>
      )}

      <PurchaseModal
        open={purchaseTarget !== null}
        title={purchaseTarget?.name ?? ''}
        description={purchaseTarget?.description}
        price={purchaseTarget?.price ?? {}}
        balanceCoins={player?.coins ?? 0}
        balanceGems={player?.gems ?? 0}
        requiredLevel={purchaseTarget?.unlockLevel ?? 1}
        level={player?.level ?? 1}
        onConfirm={handleConfirmPurchase}
        onClose={() => setPurchaseTarget(null)}
      />
    </div>
  );
};

export default ThemesPage;
