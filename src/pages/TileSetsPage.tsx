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

/** Flavor glyphs shown on each set's mini-tile preview. */
const PREVIEW_GLYPHS: Record<string, string[]> = {
  'classic-ivory': ['萬', '中', '發'],
  jade: ['萬', '筒', '條'],
  bamboo: ['竹', '梅', '兰'],
  porcelain: ['瓷', '花', '月'],
  'royal-gold': ['皇', '龍', '王'],
  obsidian: ['黑', '月', '影'],
  neon: ['光', '電', '虹'],
  crystal: ['晶', '冰', '雪'],
  minimal: ['一', '二', '三'],
  'large-print': ['中', '發', '東'],
  'high-contrast': ['中', '一', '九'],
  'kenyan-pattern': ['◆', '▲', '●'],
};

const DEFAULT_GLYPHS = ['中', '發', '東'];

/**
 * Live mini-tile styling straight from the set's style block, so the shop
 * card previews exactly what equipping the set will look like in-game.
 */
function miniTileStyle(tileSet: TileSet): React.CSSProperties {
  const { style } = tileSet;
  const [top, mid, bottom] = style.faceGradient;
  return {
    background: `linear-gradient(155deg, ${top} 0%, ${mid} 55%, ${bottom} 100%)`,
    borderColor: style.borderColor,
    color: style.symbolPrimary ?? style.textColor,
    boxShadow: `1.5px 3px 0 ${style.edgeColor}, 0 2px 5px rgba(0, 0, 0, 0.35)`,
    textShadow: style.symbolGlow ? `0 0 6px ${style.symbolGlow}` : undefined,
  };
}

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
  const glyphs = PREVIEW_GLYPHS[tileSet.id] ?? DEFAULT_GLYPHS;
  const previewStyle = miniTileStyle(tileSet);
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
        {glyphs.slice(0, 3).map((glyph, index) => (
          <span
            key={`${glyph}-${index}`}
            className={styles.miniTile}
            style={previewStyle}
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
    <div className={`page-container ${styles.page}`}>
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
