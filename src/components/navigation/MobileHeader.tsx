import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Settings } from 'lucide-react';
import styles from './MobileHeader.module.css';

interface MobileHeaderProps {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
  backTo?: string;
  rightAction?: React.ReactNode;
  transparent?: boolean;
  /** Use on pages whose body is dark — keeps the header on the same surface. */
  dark?: boolean;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  title,
  showBack = false,
  onBack,
  backTo,
  rightAction,
  transparent = false,
  dark = false,
}) => {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (backTo) {
      navigate(backTo);
    } else {
      navigate(-1);
    }
  };

  return (
    <header
      className={`${styles.header} ${transparent ? styles.transparent : ''} ${dark ? styles.dark : ''}`}
      role="banner"
    >
      <div className={styles.left}>
        {showBack && (
          <button
            className={styles.backButton}
            onClick={handleBack}
            aria-label="Go back"
          >
            <ArrowLeft size={22} />
          </button>
        )}
      </div>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.right}>
        {rightAction || (
          <button
            className={styles.iconButton}
            onClick={() => navigate('/settings')}
            aria-label="Settings"
          >
            <Settings size={20} />
          </button>
        )}
      </div>
    </header>
  );
};
