import styles from './PlayerAvatar.module.css';

export type PlayerAvatarSize = 'sm' | 'md' | 'lg';

export interface PlayerAvatarProps {
  /** Emoji or short text shown inside the circular frame. */
  avatarId: string;
  /** Player display name. */
  name: string;
  /** Player level, rendered as a badge below the avatar. */
  level: number;
  size?: PlayerAvatarSize;
  /** Whether to show the player name below the level badge. */
  showName?: boolean;
}

const FALLBACK_AVATAR = '🎮';

const FRAME_CLASS: Record<PlayerAvatarSize, string> = {
  sm: styles.frameSm,
  md: styles.frameMd,
  lg: styles.frameLg,
};

const EMOJI_CLASS: Record<PlayerAvatarSize, string> = {
  sm: styles.emojiSm,
  md: styles.emojiMd,
  lg: styles.emojiLg,
};

export function PlayerAvatar({
  avatarId,
  name,
  level,
  size = 'md',
  showName = false,
}: PlayerAvatarProps) {
  const emoji = avatarId.trim() !== '' ? avatarId : FALLBACK_AVATAR;

  return (
    <div className={styles.avatar} role="img" aria-label={`${name}, level ${level}`}>
      <span className={`${styles.frame} ${FRAME_CLASS[size]}`}>
        <span className={`${styles.emoji} ${EMOJI_CLASS[size]}`} aria-hidden="true">
          {emoji}
        </span>
      </span>
      <span className={styles.levelBadge}>Lv {level}</span>
      {showName && <span className={styles.name}>{name}</span>}
    </div>
  );
}
