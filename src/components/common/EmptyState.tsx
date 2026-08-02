import { PrimaryButton } from './PrimaryButton';
import styles from './EmptyState.module.css';

export interface EmptyStateProps {
  /** Emoji rendered large and centered. */
  icon: string;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className={styles.root}>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.description}>{description}</p>
      {action && (
        <div className={styles.action}>
          <PrimaryButton variant="primary" onClick={action.onClick}>
            {action.label}
          </PrimaryButton>
        </div>
      )}
    </div>
  );
}
