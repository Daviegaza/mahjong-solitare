import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Trophy } from 'lucide-react';
import { EmptyState } from '@/components/common';
import { useProgressStore } from '@/stores/useProgressStore';
import type { AchievementRarity } from '@/types';
import styles from './AchievementsPage.module.css';

/** Rarity → module class carrying that rarity's colour custom properties. */
const RARITY_CLASS: Record<AchievementRarity, string> = {
  bronze: styles.bronze,
  silver: styles.silver,
  gold: styles.gold,
  diamond: styles.diamond,
  legendary: styles.legendary,
};

const RARITY_TABS: { key: AchievementRarity | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'bronze', label: 'Bronze' },
  { key: 'silver', label: 'Silver' },
  { key: 'gold', label: 'Gold' },
  { key: 'diamond', label: 'Diamond' },
  { key: 'legendary', label: 'Legendary' },
];

const listMotion = { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } };
const itemMotion = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
};

export const AchievementsPage: React.FC = () => {
  const navigate = useNavigate();
  const [rarity, setRarity] = useState<AchievementRarity | 'all'>('all');
  const { achievements } = useProgressStore();

  const filtered = rarity === 'all' ? achievements : achievements.filter(a => a.rarity === rarity);
  const unlockedCount = achievements.filter(a => a.unlocked).length;

  return (
    <div className={`page-container ${styles.page}`}>
      <div className="page-content">
        <div className={styles.header}>
          <button
            onClick={() => navigate('/lobby')}
            className={`${styles.backButton} press-scale`}
            aria-label="Back"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="page-title">Achievements</h1>
          <span className={styles.counter}>{unlockedCount}/{achievements.length}</span>
        </div>

        <div className={`scrollable-row ${styles.tabs}`}>
          {RARITY_TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setRarity(t.key)}
              className={[
                styles.tab,
                'press-scale',
                t.key === 'all' ? '' : RARITY_CLASS[t.key],
                rarity === t.key ? styles.tabActive : '',
              ].filter(Boolean).join(' ')}
              aria-pressed={rarity === t.key}
            >
              {t.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className={styles.emptyWrap}>
            <EmptyState
              icon="🏆"
              title="Nothing here yet"
              description={`No ${rarity} achievements to show. Keep playing to earn them.`}
            />
          </div>
        ) : (
          <motion.div
            className={styles.list}
            variants={listMotion}
            initial="hidden"
            animate="visible"
          >
            {filtered.map(achievement => (
              <motion.div
                key={achievement.id}
                variants={itemMotion}
                className={[
                  styles.card,
                  RARITY_CLASS[achievement.rarity],
                  achievement.unlocked ? styles.cardUnlocked : styles.cardLocked,
                  'glass-panel',
                  'press-scale',
                ].join(' ')}
              >
                <div className={styles.medallion}>
                  {achievement.unlocked ? <Trophy size={22} /> : achievement.icon}
                </div>
                <div className={styles.cardBody}>
                  <div className={styles.titleRow}>
                    <span className={styles.title}>{achievement.title}</span>
                    <span className={styles.rarityBadge}>{achievement.rarity.toUpperCase()}</span>
                  </div>
                  <div className={styles.description}>{achievement.description}</div>
                  <div className={`progress-bar ${styles.progress}`}>
                    <motion.div
                      className="progress-bar-fill gold"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (achievement.progress / achievement.target) * 100)}%` }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                    />
                  </div>
                  <div className={styles.meta}>
                    {achievement.progress}/{achievement.target}
                    {achievement.unlockedAt ? ` · Unlocked ${new Date(achievement.unlockedAt).toLocaleDateString()}` : ''}
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default AchievementsPage;
