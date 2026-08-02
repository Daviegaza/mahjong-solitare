import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trophy } from 'lucide-react';
import { useProgressStore } from '@/stores/progressStore';
import type { AchievementRarity } from '@/types';

const RARITY_COLORS: Record<AchievementRarity, string> = {
  bronze: '#CD7F32', silver: '#C0C0C0', gold: '#FFD700', diamond: '#B9F2FF', legendary: '#FF6B35',
};

const RARITY_TABS: { key: AchievementRarity | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'bronze', label: 'Bronze' },
  { key: 'silver', label: 'Silver' },
  { key: 'gold', label: 'Gold' },
  { key: 'diamond', label: 'Diamond' },
  { key: 'legendary', label: 'Legendary' },
];

export const AchievementsPage: React.FC = () => {
  const navigate = useNavigate();
  const [rarity, setRarity] = useState<AchievementRarity | 'all'>('all');
  const { achievements } = useProgressStore();

  const filtered = rarity === 'all' ? achievements : achievements.filter(a => a.rarity === rarity);
  const unlockedCount = achievements.filter(a => a.unlocked).length;

  return (
    <div className="page-container">
      <div style={{ padding: 'var(--space-4)', maxWidth: 480, margin: '0 auto', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
          <button onClick={() => navigate('/lobby')} style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', color: 'white' }} aria-label="Back">
            <ArrowLeft size={20} />
          </button>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-text-inverse)', margin: 0 }}>Achievements</h1>
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'rgba(255,255,255,0.4)' }}>{unlockedCount}/{achievements.length}</span>
        </div>

        <div className="scrollable-row" style={{ marginBottom: 'var(--space-4)' }}>
          {RARITY_TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setRarity(t.key)}
              style={{
                padding: '4px 12px', borderRadius: 'var(--radius-full)', fontSize: 'var(--font-size-xs)',
                fontWeight: 600, border: 'none', cursor: 'pointer', whiteSpace: 'nowrap',
                background: rarity === t.key ? (t.key === 'all' ? 'var(--color-jade)' : RARITY_COLORS[t.key]) : 'rgba(255,255,255,0.08)',
                color: rarity === t.key ? (t.key === 'legendary' ? '#4a2c18' : 'white') : 'rgba(255,255,255,0.5)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {filtered.map(achievement => (
            <div
              key={achievement.id}
              style={{
                display: 'flex', alignItems: 'center', gap: 'var(--space-3)',
                padding: 'var(--space-4)', borderRadius: 'var(--radius-lg)',
                background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
                opacity: achievement.unlocked ? 1 : 0.55,
              }}
            >
              <div style={{
                width: 48, height: 48, borderRadius: '50%',
                background: achievement.unlocked ? RARITY_COLORS[achievement.rarity] : 'rgba(255,255,255,0.08)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1.3rem', flexShrink: 0,
              }}>
                {achievement.unlocked ? <Trophy size={22} color="white" /> : achievement.icon}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600, color: achievement.unlocked ? 'white' : 'rgba(255,255,255,0.5)' }}>
                    {achievement.title}
                  </span>
                  <span style={{
                    fontSize: 9, padding: '1px 6px', borderRadius: 'var(--radius-full)',
                    background: RARITY_COLORS[achievement.rarity], color: achievement.rarity === 'legendary' ? '#4a2c18' : 'white',
                    fontWeight: 700,
                  }}>
                    {achievement.rarity.toUpperCase()}
                  </span>
                </div>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>
                  {achievement.description}
                </div>
                <div className="progress-bar" style={{ marginTop: 'var(--space-2)' }}>
                  <div className="progress-bar-fill gold" style={{ width: `${Math.min(100, (achievement.progress / achievement.target) * 100)}%` }} />
                </div>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'rgba(255,255,255,0.3)', marginTop: 2 }}>
                  {achievement.progress}/{achievement.target}
                  {achievement.unlockedAt ? ` · Unlocked ${new Date(achievement.unlockedAt).toLocaleDateString()}` : ''}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AchievementsPage;
