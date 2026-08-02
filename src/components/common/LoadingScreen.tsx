import styles from './LoadingScreen.module.css';

export interface LoadingScreenProps {
  /** Optional status text shown below the loading bar. */
  message?: string;
}

const TAGLINE = 'Mahjong Solitaire';

export function LoadingScreen({ message }: LoadingScreenProps) {
  return (
    <div className={styles.root} role="status" aria-live="polite">
      <span className={styles.logo} aria-hidden="true">
        🀄
      </span>
      <span className={styles.tagline}>{TAGLINE}</span>
      <div className={styles.bar}>
        <div className={styles.barFill} />
      </div>
      {message && <span className={styles.message}>{message}</span>}
    </div>
  );
}
