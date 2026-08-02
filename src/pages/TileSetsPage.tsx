import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Contrast, Lock, Type } from 'lucide-react';
import { EmptyState, useToast } from '@/components/common';
import { ShopHeader } from '@/components/shop/ShopHeader';
import { PurchaseModal } from '@/components/shop/PurchaseModal';
import { usePlayerStore } from '@/stores/playerStore';
import type { AchievementRarity, TileSet } from '@/types';
import styles from './TileSetsPage.module.css';

const RARITY_LABEL: Record<AchievementRarity, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
  diamond: 'Diamond',
  legendary: 'Legendary',
};

const RARITY_COLOR: Record<AchievementRarity, string> = {
  bronze: '#cd7f32',
  silver: '#a8b0ba',
  gold: '#d4af37',
  diamond: '#4fc3f7',
  legendary: '#b388ff',
};

interface TilePreviewSpec {
  glyphs: string[];
  bg: string;
  border: string;
  text: string;
}

/** Presentation-only preview styling per tile set id. */
const TILE_PREVIEWS: Record<string, TilePreviewSpec> = {
  'classic-ivory': { glyphs: ['萬', '中', '發'], bg: '#f5f0e8', border: '#c9b896', text: '#2c1810' },
  jade: { glyphs: ['萬', '筒', '條'], bg: '#1f7a4d', border: '#0f4d2e', text: '#e0c878' },
  bamboo: { glyphs: ['竹', '梅', '兰'], bg: '#a8c686', border: '#6f9652', text: '#243b16' },
  porcelain: { glyphs: ['瓷', '花', '月'], bg: '#eef4ff', border: '#3a6ea5', text: '#1e4a7a' },
  'royal-gold': { glyphs: ['皇', '龍', '王'], bg: '#b8963c', border: '#8a6a1f', text: '#4a2c18' },
  obsidian: { glyphs: ['黑', '月', '影'], bg: '#1c1c22', border: '#55555f', text: '#cfcfd6' },
  neon: { glyphs: ['光', '電', '虹'], bg: '#14043a', border: '#ff2ec4', text: '#00e5ff' },
  crystal: { glyphs: ['晶', '冰', '雪'], bg: '#e2f4ff', border: '#8fd0f0', text: '#2a6b9a' },
  minimal: { glyphs: ['一', '二', '三'], bg: '#fafaf8', border: '#d8d8d0', text: '#33333a' },
  'large-print': { glyphs: ['中', '發', '東'], bg: '#f5f0e8', border: '#c9b896', text: '#1a1a2e' },
  'high-contrast': { glyphs: ['中', '一', '九'], bg: '#ffffff', border: '#000000', text: '#000000' },
  'kenyan-pattern': { glyphs: ['◆', '▲', '●'], bg: '#b5651d', border: '#5c2e0a', text: '#f5e6c8' },
};

const DEFAULT_PREVIEW: TilePreviewSpec = {
  glyphs: ['中'],
  bg: '#f5f0e8',
  border: '#c9b896',
  text: '#2c1810',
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

function TileSetCard({
  tileSet,
  level,
  onSelect,
}: {
  tileSet: TileSet;
  level: number;
  onSelect: (tileSet: TileSet) => void;
}) {
  const preview = TILE_PREVIEWS[tileSet.id] ?? DEFAULT_PREVIEW;
  const lockedByLevel = !tileSet.purchased && level < tileSet.unlockLevel;

  const meta = tileSet.equipped
    ? 'Currently equipped'
    : tileSet.purchased
      ? 'Owned — tap to equip'
      : lockedByLevel
        ? `Unlocks at level ${tileSet.unlockLevel}`
        : <Price price={tileSet.price} />;

  return (
    <motion.button
      type="button"
      className={`${styles.card} ${tileSet.equipped ? styles.equipped : ''}`}
      onClick={() => onSelect(tileSet)}
      whileTap={{ scale: 0.96 }}
      aria-label={`${tileSet.name}${tileSet.equipped ? ', currently equipped' : tileSet.purchased ? ', owned' : ', locked'}`}
    >
      <div className={styles.miniTiles}>
        {preview.glyphs.slice(0, 3).map((glyph, index) => (
          <span
            key={`${glyph}-${index}`}
            className={styles.miniTile}
            style={{ background: preview.bg, borderColor: preview.border, color: preview.text }}
            aria-hidden="true"
          >
            {glyph}
          </span>
        ))}
        {tileSet.equipped && (
          <motion.span
            className={styles.equippedBadge}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 18 }}
          >
            <Check size={12} /> Equipped
          </motion.span>
        )}
        {!tileSet.purchased && (
          <span
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(8, 10, 18, 0.55)',
              color: '#ffffff',
            }}
            aria-hidden="true"
          >
            <Lock size={18} />
          </span>
        )}
      </div>
      <div className={styles.cardBody}>
        <div className={styles.cardTop}>
          <span className={styles.cardName}>{tileSet.name}</span>
          <span
            className={styles.rarityBadge}
            style={{
              background: `${RARITY_COLOR[tileSet.rarity]}26`,
              color: RARITY_COLOR[tileSet.rarity],
              border: `1px solid ${RARITY_COLOR[tileSet.rarity]}55`,
            }}
          >
            {RARITY_LABEL[tileSet.rarity]}
          </span>
        </div>
        {(tileSet.largePrint || tileSet.highContrast) && (
          <div className={styles.a11yRow}>
            {tileSet.largePrint && (
              <span className={styles.a11yBadge}>
                <Type size={11} /> Large Print
              </span>
            )}
            {tileSet.highContrast && (
              <span className={styles.a11yBadge}>
                <Contrast size={11} /> High Contrast
              </span>
            )}
          </div>
        )}
        <span className={styles.cardMeta}>{meta}</span>
      </div>
    </motion.button>
  );
}

/**
 * Tile sets shop / collection — grid of tile set cards with mini tile
 * previews, rarity and accessibility badges, plus the same purchase/equip
 * flow as the themes page.
 */
export const TileSetsPage: React.FC = () => {
  const toast = useToast();
  const tileSets = usePlayerStore((state) => state.tileSets);
  const player = usePlayerStore((state) => state.player);
  const purchaseTileSet = usePlayerStore((state) => state.purchaseTileSet);
  const equipTileSet = usePlayerStore((state) => state.equipTileSet);

  const [purchaseTarget, setPurchaseTarget] = useState<TileSet | null>(null);

  const sorted = useMemo(
    () => [...tileSets].sort((a, b) => Number(a.equipped) - Number(b.equipped)),
    [tileSets],
  );

  const handleSelect = (tileSet: TileSet) => {
    if (tileSet.equipped) {
      toast.info(`"${tileSet.name}" is already equipped`);
      return;
    }
    if (!tileSet.purchased) {
      setPurchaseTarget(tileSet);
      return;
    }
    equipTileSet(tileSet.id);
    toast.success(`Equipped "${tileSet.name}"`);
  };

  const handleConfirmPurchase = () => {
    if (!purchaseTarget) return;
    const purchased = purchaseTileSet(purchaseTarget.id);
    if (!purchased) {
      toast.error(`Not enough currency to buy "${purchaseTarget.name}"`);
      setPurchaseTarget(null);
      return;
    }
    equipTileSet(purchaseTarget.id);
    toast.success(`Purchased and equipped "${purchaseTarget.name}"!`);
    setPurchaseTarget(null);
  };

  return (
    <div className="page-container">
      <ShopHeader title="Tile Sets" />

      {sorted.length === 0 ? (
        <EmptyState
          icon="🀄"
          title="No tile sets here"
          description="New tile sets arrive regularly. Check back soon!"
        />
      ) : (
        <div className={styles.grid}>
          {sorted.map((tileSet) => (
            <TileSetCard
              key={tileSet.id}
              tileSet={tileSet}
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

export default TileSetsPage;
