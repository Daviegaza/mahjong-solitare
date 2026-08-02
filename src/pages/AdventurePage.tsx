import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ChevronRight, Lock, Map as MapIcon, Star, Trophy } from 'lucide-react';
import { IconButton, PrimaryButton, useToast } from '@/components/common';
import { useAdventureStore } from '@/stores/useAdventureStore';
import { usePlayerStore } from '@/stores/playerStore';
import { getLayoutMeta } from '@/data/layouts';
import { saveData } from '@/engine/persistence';
import type { AdventureLevel, AdventureRegion, Reward } from '@/types';

/** localStorage key consumed by the results screen after a game. */
const ACTIVE_ADVENTURE_KEY = 'mahjong-solitaire:active-adventure';

/** Human-readable summary of a reward object. */
function rewardSummary(reward: Reward): string {
  const parts: string[] = [];
  if (reward.coins) parts.push(`${reward.coins} coins`);
  if (reward.gems) parts.push(`${reward.gems} gems`);
  if (reward.xp) parts.push(`${reward.xp} XP`);
  if (reward.hintTokens) parts.push(`${reward.hintTokens} hint token${reward.hintTokens === 1 ? '' : 's'}`);
  if (reward.shuffleTokens) parts.push(`${reward.shuffleTokens} shuffle token${reward.shuffleTokens === 1 ? '' : 's'}`);
  if (reward.stars) parts.push(`${reward.stars} stars`);
  if (reward.title) parts.push(`Title: ${reward.title}`);
  if (reward.avatarId) parts.push(`Avatar: ${reward.avatarId}`);
  return parts.length > 0 ? parts.join(', ') : 'a mystery';
}

function Stars({ count, size = 16 }: { count: number; size?: number }) {
  return (
    <span
      role="img"
      aria-label={`${count} of 3 stars`}
      style={{ display: 'inline-flex', gap: 2, color: 'var(--color-gold)', fontSize: size }}
    >
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          aria-hidden="true"
          style={{ opacity: index < count ? 1 : 0.25, filter: index < count ? 'none' : 'grayscale(1)' }}
        >
          ★
        </span>
      ))}
    </span>
  );
}

function LevelNode({
  level,
  region,
  onPlay,
}: {
  level: AdventureLevel;
  region: AdventureRegion;
  onPlay: (level: AdventureLevel) => void;
}) {
  const isBoss = level.isBoss;
  return (
    <motion.li
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
      style={{ position: 'relative', paddingLeft: 34 }}
    >
      {/* Connecting line */}
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 13,
          top: -16,
          bottom: -16,
          width: 2,
          background: level.completed
            ? 'rgba(39, 174, 96, 0.4)'
            : 'rgba(255, 255, 255, 0.1)',
        }}
      />
      <button
        type="button"
        onClick={() => onPlay(level)}
        disabled={!level.unlocked}
        aria-label={
          level.unlocked
            ? `Play ${level.name}`
            : `${level.name}, locked — ${level.lockedMessage ?? 'complete the previous level'}`
        }
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          width: '100%',
          padding: '12px 14px',
          borderRadius: 16,
          textAlign: 'left',
          background: level.completed
            ? 'rgba(39, 174, 96, 0.1)'
            : isBoss
              ? 'rgba(224, 86, 138, 0.12)'
              : 'rgba(255, 255, 255, 0.055)',
          border: `1px solid ${
            level.completed
              ? 'rgba(39, 174, 96, 0.35)'
              : isBoss
                ? 'rgba(224, 86, 138, 0.4)'
                : 'rgba(255, 255, 255, 0.09)'
          }`,
          opacity: level.unlocked ? 1 : 0.5,
          transition: 'transform var(--transition-fast)',
        }}
      >
        <span
          style={{
            width: 26,
            height: 26,
            borderRadius: 'var(--radius-full)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 'var(--font-size-xs)',
            fontWeight: 800,
            flexShrink: 0,
            background: level.completed
              ? 'var(--color-jade)'
              : isBoss
                ? '#e0568a'
                : 'rgba(255, 255, 255, 0.12)',
            color: '#fff',
          }}
          aria-hidden="true"
        >
          {level.completed ? '✓' : level.isBoss ? '👑' : level.index}
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 'var(--font-size-sm)', fontWeight: 700, color: '#f5f0e8' }}>
            {level.name}
          </span>
          <span style={{ display: 'block', fontSize: 'var(--font-size-xs)', color: 'rgba(245, 240, 232, 0.5)' }}>
            {level.unlocked
              ? `${getLayoutMeta(level.layoutId).name} · ${level.objectives.length} objective${level.objectives.length === 1 ? '' : 's'}`
              : (level.lockedMessage ?? 'Locked')}
          </span>
        </span>
        {level.completed ? (
          <Stars count={level.stars} />
        ) : level.unlocked ? (
          <ChevronRight size={18} color="var(--color-gold-light)" aria-hidden="true" />
        ) : (
          <Lock size={16} color="rgba(245, 240, 232, 0.4)" aria-hidden="true" />
        )}
      </button>
    </motion.li>
  );
}

/**
 * Adventure map — region tabs on top, a vertical path of level nodes below.
 * Completed levels show stars, boss levels are marked with a crown, and
 * fully completed regions unlock a reward chest.
 */
export const AdventurePage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const player = usePlayerStore((state) => state.player);
  const { regions, claimRegionChest } = useAdventureStore();

  const [activeRegionId, setActiveRegionId] = useState<string>(() => regions[0]?.id ?? '');

  useEffect(() => {
    if (!player) navigate('/profile-setup', { replace: true });
  }, [player, navigate]);

  const activeRegion = useMemo(
    () => regions.find((region) => region.id === activeRegionId) ?? regions[0],
    [regions, activeRegionId],
  );

  const unlockedLevels = useMemo(
    () => (activeRegion ? activeRegion.levels.filter((level) => level.unlocked).length : 0),
    [activeRegion],
  );

  if (!player) return null;
  if (!activeRegion) {
    return (
      <div className="page-container" style={{ background: 'var(--color-bg-dark)' }}>
        <div className="page-content">
          <p style={{ color: 'var(--color-text-muted)' }}>No adventure regions available.</p>
        </div>
      </div>
    );
  }

  const handlePlayLevel = (level: AdventureLevel) => {
    if (!level.unlocked) {
      toast.info(level.lockedMessage ?? 'Complete the previous level to unlock this one.');
      return;
    }
    // Sidecar the results screen reads to record the completion.
    saveData(ACTIVE_ADVENTURE_KEY, { regionId: activeRegion.id, levelId: level.id });
    navigate(`/game?mode=adventure&layout=${level.layoutId}`);
  };

  const handleClaimChest = () => {
    const reward = claimRegionChest(activeRegion.id);
    if (reward) {
      toast.success(`Chest opened! You received ${rewardSummary(reward)}.`);
    } else {
      toast.info('This chest is already opened.');
    }
  };

  const chest = activeRegion.rewardChest;
  const chestAvailable = activeRegion.completed && chest !== null && !chest.claimed;

  return (
    <div
      className="page-container"
      style={{ background: 'linear-gradient(180deg, #1a2a3e 0%, #141428 100%)' }}
    >
      <div
        className="page-content"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          color: 'var(--color-text-inverse)',
        }}
      >
        <header style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <IconButton
            icon={<ArrowLeft size={20} />}
            label="Go back"
            variant="ghost"
            onClick={() => navigate('/modes')}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: 'var(--font-size-2xl)', fontWeight: 800, color: '#f5f0e8' }}>
              Adventure
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-sm)', color: 'rgba(245, 240, 232, 0.55)' }}>
              {regions.filter((region) => region.completed).length} of {regions.length} regions completed
            </p>
          </div>
        </header>

        {/* ── Region tabs ──────────────────────────────────── */}
        <div className="scrollable-row" role="tablist" aria-label="Adventure regions">
          {regions.map((region) => {
            const active = region.id === activeRegion.id;
            return (
              <button
                key={region.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveRegionId(region.id)}
                disabled={!region.unlocked}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-full)',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: 700,
                  color: active ? '#f5f0e8' : 'rgba(245, 240, 232, 0.55)',
                  background: active ? `${region.color}33` : 'rgba(255, 255, 255, 0.05)',
                  border: `1px solid ${active ? region.color : 'rgba(255, 255, 255, 0.08)'}`,
                  opacity: region.unlocked ? 1 : 0.45,
                }}
              >
                <span aria-hidden="true">{region.icon}</span>
                <span style={{ whiteSpace: 'nowrap' }}>{region.name}</span>
                {region.completed && (
                  <span aria-hidden="true" style={{ color: 'var(--color-gold)' }}>
                    ★
                  </span>
                )}
                {!region.unlocked && <Lock size={12} aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        {/* ── Region summary ───────────────────────────────── */}
        <section
          style={{
            padding: '16px',
            borderRadius: 18,
            background: `${activeRegion.color}1f`,
            border: `1px solid ${activeRegion.color}55`,
          }}
          aria-label={`${activeRegion.name} summary`}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 'var(--radius-lg)',
                background: `${activeRegion.color}33`,
                border: `1px solid ${activeRegion.color}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 26,
                flexShrink: 0,
              }}
              aria-hidden="true"
            >
              {activeRegion.icon}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h2 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 800, color: '#f5f0e8' }}>
                {activeRegion.name}
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-xs)', color: 'rgba(245, 240, 232, 0.55)' }}>
                {unlockedLevels} of {activeRegion.levels.length} levels unlocked
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', fontWeight: 800, color: 'var(--color-gold-light)' }}>
                ★ {activeRegion.starsEarned}/{activeRegion.totalStars}
              </p>
              <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'rgba(245, 240, 232, 0.5)' }}>
                {activeRegion.completed ? 'Completed' : 'In progress'}
              </p>
            </div>
          </div>
          <p style={{ margin: '12px 0 0', fontSize: 'var(--font-size-sm)', color: 'rgba(245, 240, 232, 0.6)', lineHeight: 1.5 }}>
            {activeRegion.description}
          </p>

          <div className="progress-bar" style={{ marginTop: 12, background: 'rgba(0, 0, 0, 0.3)' }}>
            <div
              className="progress-bar-fill gold"
              style={{
                width: `${Math.min(100, (activeRegion.starsEarned / Math.max(1, activeRegion.totalStars)) * 100)}%`,
              }}
            />
          </div>

          {/* ── Reward chest ───────────────────────────────── */}
          {chest && (
            <div
              style={{
                marginTop: 14,
                padding: '12px 14px',
                borderRadius: 14,
                background: chest.claimed
                  ? 'rgba(255, 255, 255, 0.04)'
                  : 'rgba(201, 168, 76, 0.12)',
                border: `1px solid ${chest.claimed ? 'rgba(255, 255, 255, 0.08)' : 'rgba(201, 168, 76, 0.4)'}`,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <span style={{ fontSize: 26 }} aria-hidden="true">
                {chest.claimed ? '📦' : '🎁'}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', fontWeight: 700, color: '#f5e7b2' }}>
                  {chest.name}
                </p>
                <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-xs)', color: 'rgba(245, 240, 232, 0.55)' }}>
                  {chest.claimed ? 'Opened' : chest.unlockCondition}
                </p>
              </div>
              {chestAvailable && (
                <PrimaryButton variant="gold" size="sm" onClick={handleClaimChest}>
                  Open
                </PrimaryButton>
              )}
            </div>
          )}
        </section>

        {/* ── Level path ───────────────────────────────────── */}
        <ul style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 0, margin: 0 }}>
          {activeRegion.levels.map((level) => (
            <LevelNode key={level.id} level={level} region={activeRegion} onPlay={handlePlayLevel} />
          ))}
        </ul>

        {/* ── Overall progress ─────────────────────────────── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 14px',
            borderRadius: 16,
            background: 'rgba(255, 255, 255, 0.045)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <Trophy size={18} color="var(--color-gold)" aria-hidden="true" />
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'rgba(245, 240, 232, 0.7)', flex: 1 }}>
            Total stars across all regions
          </span>
          <Star size={15} color="var(--color-gold)" aria-hidden="true" />
          <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 800, color: '#f5e7b2' }}>
            {regions.reduce((sum, region) => sum + region.starsEarned, 0)}/
            {regions.reduce((sum, region) => sum + region.totalStars, 0)}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <MapIcon size={16} color="var(--color-gold-light)" aria-hidden="true" />
          <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'rgba(245, 240, 232, 0.45)' }}>
            Completing a level with a high score and fast time earns up to 3 stars.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdventurePage;
