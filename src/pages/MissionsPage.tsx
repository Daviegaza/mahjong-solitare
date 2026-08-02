import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Gift } from 'lucide-react';
import { useProgressStore } from '@/stores/progressStore';
import type { MissionCategory, Reward } from '@/types';

const TABS: { key: MissionCategory; label: string }[] = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'career', label: 'Career' },
  { key: 'event', label: 'Event' },
];

/** Chips for every reward field the mission grants. */
function RewardChips({ reward }: { reward: Reward }) {
  const chips: { label: string; color: string }[] = [];
  if (reward.coins) chips.push({ label: `🪙${reward.coins}`, color: 'var(--color-gold)' });
  if (reward.gems) chips.push({ label: `💎${reward.gems}`, color: '#9b59b6' });
  if (reward.hintTokens) chips.push({ label: `💡${reward.hintTokens}`, color: 'var(--color-info)' });
  if (reward.shuffleTokens) chips.push({ label: `🔀${reward.shuffleTokens}`, color: '#e67e22' });
  if (reward.xp) chips.push({ label: `✨${reward.xp} XP`, color: 'var(--color-gold-light)' });
  return (
    <>
      {chips.map((chip) => (
        <span
          key={chip.label}
          style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, color: chip.color }}
        >
          {chip.label}
        </span>
      ))}
    </>
  );
}

export const MissionsPage: React.FC = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<MissionCategory>('daily');
  const { missions, claimMission } = useProgressStore();

  const filtered = missions.filter(m => m.category === tab);

  const handleClaim = (missionId: string) => {
    // claimMission grants the full reward and marks the mission as claimed.
    claimMission(missionId);
  };

  return (
    <div className="page-container">
      <div style={{ padding: 'var(--space-4)', maxWidth: 480, margin: '0 auto', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
          <button onClick={() => navigate('/lobby')} style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', color: 'white' }} aria-label="Back">
            <ArrowLeft size={20} />
          </button>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-text-inverse)', margin: 0 }}>Missions</h1>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              style={{
                padding: '6px 16px', borderRadius: 'var(--radius-full)', fontSize: 'var(--font-size-sm)',
                fontWeight: 600, border: 'none', cursor: 'pointer',
                background: tab === t.key ? 'var(--color-jade)' : 'rgba(255,255,255,0.08)',
                color: tab === t.key ? 'white' : 'rgba(255,255,255,0.5)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 'var(--space-12)', color: 'rgba(255,255,255,0.3)' }}>
              <div style={{ fontSize: '2rem', marginBottom: 'var(--space-2)' }}>📋</div>
              <div>No {tab} missions available</div>
            </div>
          ) : (
            filtered.map(mission => (
              <div
                key={mission.id}
                style={{
                  padding: 'var(--space-4)', borderRadius: 'var(--radius-lg)',
                  background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>
                  <span style={{ fontSize: '1.5rem' }}>{mission.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600, color: 'white' }}>{mission.title}</div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'rgba(255,255,255,0.5)' }}>{mission.description}</div>
                  </div>
                  <RewardChips reward={mission.reward} />
                </div>
                <div className="progress-bar" style={{ marginBottom: 'var(--space-2)' }}>
                  <div className="progress-bar-fill jade" style={{ width: `${Math.min(100, (mission.progress / mission.target) * 100)}%` }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 'var(--font-size-xs)', color: 'rgba(255,255,255,0.4)' }}>
                    {mission.progress}/{mission.target}
                  </span>
                  {mission.completed && !mission.claimed ? (
                    <button onClick={() => handleClaim(mission.id)} className="btn btn-gold btn-sm">
                      <Gift size={14} /> Claim
                    </button>
                  ) : mission.claimed ? (
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-jade)' }}>✓ Claimed</span>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default MissionsPage;
