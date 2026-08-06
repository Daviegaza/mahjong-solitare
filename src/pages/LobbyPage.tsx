import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CalendarDays,
  ChevronRight,
  CircleUserRound,
  Clock3,
  Coins,
  Flame,
  Flower2,
  Gem,
  Gift,
  Layers3,
  Map,
  Play,
  Settings,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { useDailyChallenge, useResumeGame } from '@/hooks';
import { usePlayerStore } from '@/stores/playerStore';
import { useRewardStore } from '@/stores/useRewardStore';
import { createDefaultPlayer } from '@/data/mock/player';
import { xpForLevel } from '@/utils';
import gardenArt from '@/assets/moonlit-jade-garden.webp';
import styles from './LobbyPage.module.css';

const featuredWorlds = [
  { id: 'beginner-flat', name: 'Jade Garden', kicker: 'Featured path', symbol: '春', tone: 'jade', stars: 5 },
  { id: 'temple', name: 'Moonlit Pavilion', kicker: 'Night collection', symbol: '月', tone: 'moon', stars: 4 },
  { id: 'dragon', name: 'Golden Dynasty', kicker: 'Master collection', symbol: '龍', tone: 'gold', stars: 5 },
] as const;

const featureCards = [
  { id: 'daily', title: 'Daily challenge', subtitle: 'A fresh board awaits', icon: CalendarDays, path: '/daily-challenge', tone: 'jade' },
  { id: 'adventure', title: 'Adventure', subtitle: 'Journey through 40 levels', icon: Map, path: '/adventure', tone: 'blue' },
  { id: 'rewards', title: 'Rewards', subtitle: 'Your daily gift is ready', icon: Gift, path: '/rewards', tone: 'plum' },
  { id: 'collection', title: 'Collection', subtitle: 'Themes and tile sets', icon: Layers3, path: '/tile-sets', tone: 'amber' },
] as const;

type RewardPreview = ReturnType<ReturnType<typeof useRewardStore.getState>['getDailyReward']>;

function rewardLabel(reward: RewardPreview) {
  if (!reward) return 'Daily surprise';
  const parts: string[] = [];
  if (reward.coins) parts.push(`${reward.coins} coins`);
  if (reward.gems) parts.push(`${reward.gems} gems`);
  if (reward.hintTokens) parts.push(`${reward.hintTokens} hint`);
  if (reward.shuffleTokens) parts.push(`${reward.shuffleTokens} shuffle`);
  return parts.join(' + ');
}

const listMotion = { hidden: {}, visible: { transition: { staggerChildren: 0.055 } } };
const itemMotion = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.42, ease: 'easeOut' as const } },
};

export const LobbyPage: React.FC = () => {
  const navigate = useNavigate();
  const player = usePlayerStore((state) => state.player);
  const createPlayer = usePlayerStore((state) => state.createPlayer);
  const { todayChallenge, isCompleted, streak, timeUntilNext } = useDailyChallenge();
  const { hasActiveGame, savedSession } = useResumeGame();
  const loginStreak = useRewardStore((state) => state.loginStreak);
  const canClaimDailyReward = useRewardStore((state) => state.canClaimDailyReward);
  const claimDailyReward = useRewardStore((state) => state.claimDailyReward);
  const getDailyReward = useRewardStore((state) => state.getDailyReward);
  const [rewardNotice, setRewardNotice] = useState('');

  useEffect(() => {
    if (!player) createPlayer(createDefaultPlayer());
  }, [createPlayer, player]);

  const dailyRewardIndex = Math.min(Math.max(loginStreak - 1, 0), 6);
  const dailyReward = getDailyReward(dailyRewardIndex);
  const dailyClaimable = canClaimDailyReward(dailyRewardIndex);

  const levelProgress = useMemo(() => {
    if (!player) return 0;
    const floor = xpForLevel(player.level);
    const ceiling = xpForLevel(player.level + 1);
    if (ceiling <= floor) return 1;
    return Math.min(1, Math.max(0, (player.xp - floor) / (ceiling - floor)));
  }, [player]);

  if (!player) return null;

  const handlePrimaryPlay = () => navigate(hasActiveGame ? '/game' : '/game?mode=quick-play');

  const handleClaim = () => {
    const reward = claimDailyReward(dailyRewardIndex);
    if (!reward) {
      navigate('/rewards');
      return;
    }
    setRewardNotice(`Claimed ${rewardLabel(reward)}`);
    window.setTimeout(() => setRewardNotice(''), 2600);
  };

  const progressPercent = savedSession
    ? Math.round((savedSession.pairsMatched / Math.max(savedSession.totalPairs, 1)) * 100)
    : 0;

  return (
    <main className={styles.page} style={{ '--garden-art': `url(${gardenArt})` } as React.CSSProperties}>
      <div className={styles.art} aria-hidden="true" />
      <div className={styles.scrim} aria-hidden="true" />
      <motion.div className={styles.shell} variants={listMotion} initial="hidden" animate="visible">
        <motion.header className={styles.header} variants={itemMotion}>
          <button className={styles.profile} onClick={() => navigate('/profile')} aria-label="Open profile">
            <span className={styles.avatar}>
              <CircleUserRound size={30} strokeWidth={1.65} />
              <span className={styles.levelBadge}>{player.level}</span>
            </span>
            <span className={styles.profileCopy}>
              <span className={styles.playerName}>{player.name}</span>
              <span className={styles.rank}><Sparkles size={12} /> Jade Explorer</span>
              <span className={styles.xpTrack} aria-label={`${Math.round(levelProgress * 100)} percent to next level`}>
                <span style={{ width: `${levelProgress * 100}%` }} />
              </span>
            </span>
          </button>

          <div className={styles.headerActions}>
            <button className={styles.currency} onClick={() => navigate('/rewards')} aria-label={`${player.coins} coins`}>
              <span className={`${styles.currencyIcon} ${styles.coin}`}><Coins size={18} /></span>
              <strong>{player.coins.toLocaleString()}</strong>
              <span className={styles.plus}>+</span>
            </button>
            <button className={styles.currency} onClick={() => navigate('/rewards')} aria-label={`${player.gems} gems`}>
              <span className={`${styles.currencyIcon} ${styles.gem}`}><Gem size={18} /></span>
              <strong>{player.gems.toLocaleString()}</strong>
              <span className={styles.plus}>+</span>
            </button>
            <button className={styles.settings} onClick={() => navigate('/settings')} aria-label="Settings">
              <Settings size={23} />
            </button>
          </div>
        </motion.header>

        <motion.section className={styles.hero} variants={itemMotion}>
          <div className={styles.lotusMark}><Flower2 size={32} /></div>
          <p className={styles.eyebrow}>A timeless game of calm and clarity</p>
          <h1>Mahjong</h1>
          <div className={styles.titleRule}><span />Solitaire<span /></div>
          <p className={styles.heroIntro}>Find the free pairs. Clear the garden. Master your flow.</p>
          <button className={styles.playButton} onClick={handlePrimaryPlay}>
            <span className={styles.playShine} aria-hidden="true" />
            <Play size={28} fill="currentColor" />
            <span>{hasActiveGame ? 'Continue' : 'Play now'}</span>
            <small>{hasActiveGame ? `${progressPercent}% cleared` : 'Start a new journey'}</small>
          </button>
          <button className={styles.modeLink} onClick={() => navigate('/modes')}>
            Choose game mode <ChevronRight size={15} />
          </button>
        </motion.section>

        {hasActiveGame && savedSession && (
          <motion.button className={styles.resumeStrip} variants={itemMotion} onClick={() => navigate('/game')}>
            <span className={styles.resumeIcon}><Play size={19} fill="currentColor" /></span>
            <span className={styles.resumeCopy}>
              <strong>Continue your last board</strong>
              <small>{savedSession.totalPairs - savedSession.pairsMatched} pairs remaining</small>
            </span>
            <span className={styles.resumeProgress}><span style={{ width: `${progressPercent}%` }} /></span>
            <ChevronRight size={20} />
          </motion.button>
        )}

        <motion.section className={styles.featureGrid} variants={itemMotion} aria-label="Game features">
          {featureCards.map(({ id, title, subtitle, icon: Icon, path, tone }, index) => (
            <button key={id} className={`${styles.featureCard} ${styles[tone]}`} onClick={() => navigate(path)}>
              <span className={styles.featureIcon}><Icon size={27} /></span>
              <span className={styles.featureCopy}>
                <strong>{title}</strong>
                <small>{id === 'daily' && isCompleted ? `Next in ${timeUntilNext}` : subtitle}</small>
              </span>
              {index < 3 && <span className={styles.noticeDot} aria-label="New" />}
              {id === 'daily' && <span className={styles.miniBadge}><Flame size={12} /> {Math.max(streak, player.currentStreak)} day</span>}
              <ChevronRight className={styles.cardArrow} size={17} />
            </button>
          ))}
        </motion.section>

        <motion.section className={styles.collections} variants={itemMotion}>
          <div className={styles.sectionHeading}>
            <div><p>Curated journeys</p><h2>Featured collections</h2></div>
            <button onClick={() => navigate('/layouts')}>View all <ChevronRight size={16} /></button>
          </div>
          <div className={styles.worldGrid}>
            {featuredWorlds.map((world) => (
              <button key={world.id} className={`${styles.worldCard} ${styles[world.tone]}`} onClick={() => navigate(`/game?mode=classic&layout=${world.id}`)}>
                <span className={styles.worldGlow} aria-hidden="true" />
                <span className={styles.worldKicker}>{world.kicker}</span>
                <span className={styles.worldSymbol}>{world.symbol}</span>
                <span className={styles.worldTitle}>{world.name}</span>
                <span className={styles.stars} aria-label={`${world.stars} stars`}>
                  {Array.from({ length: 5 }).map((_, index) => <Star key={index} size={13} fill={index < world.stars ? 'currentColor' : 'none'} />)}
                </span>
                <span className={styles.worldPlay}><Play size={14} fill="currentColor" /> Play</span>
              </button>
            ))}
          </div>
        </motion.section>

        <motion.section className={styles.bottomGrid} variants={itemMotion}>
          <div className={styles.dailyBonus}>
            <div className={styles.bonusArt} aria-hidden="true"><Gift size={34} /></div>
            <div className={styles.bonusCopy}>
              <span>Day {Math.max(loginStreak, 1)} reward</span>
              <strong>{dailyClaimable ? 'Daily bonus ready' : 'Come back tomorrow'}</strong>
              <small>{dailyClaimable ? rewardLabel(dailyReward) : 'Your next gift is waiting'}</small>
            </div>
            <button onClick={handleClaim}>{dailyClaimable ? 'Claim' : 'View'}</button>
          </div>

          <button className={styles.challengeCard} onClick={() => navigate('/daily-challenge')}>
            <span className={styles.challengeIcon}><Trophy size={24} /></span>
            <span><small>Today’s challenge</small><strong>{todayChallenge?.layoutId.replace(/-/g, ' ') ?? 'Mystery garden'}</strong></span>
            <span className={styles.challengeTime}><Clock3 size={14} /> {timeUntilNext}</span>
            <ChevronRight size={18} />
          </button>
        </motion.section>
      </motion.div>
      {rewardNotice && <div className={styles.toast} role="status"><Sparkles size={17} /> {rewardNotice}</div>}
    </main>
  );
};

export default LobbyPage;