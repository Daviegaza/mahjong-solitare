import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Play, Compass, Gift, User } from 'lucide-react';
import styles from './BottomNavigation.module.css';

const NAV_ITEMS = [
  { path: '/lobby', icon: Home, label: 'Home' },
  { path: '/modes', icon: Play, label: 'Play', primary: true },
  { path: '/adventure', icon: Compass, label: 'Adventure' },
  { path: '/rewards', icon: Gift, label: 'Rewards' },
  { path: '/profile', icon: User, label: 'Profile' },
];

export const BottomNavigation: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => location.pathname.startsWith(path);

  return (
    <nav className={styles.nav} aria-label="Main navigation">
      {NAV_ITEMS.map(({ path, icon: Icon, label, primary }) => (
        <button
          key={path}
          className={`${styles.navItem} ${isActive(path) ? styles.active : ''} ${primary ? styles.primary : ''}`}
          onClick={() => navigate(path)}
          aria-label={label}
          aria-current={isActive(path) ? 'page' : undefined}
        >
          {primary ? (
            <span className={styles.primaryButton}>
              <Icon size={24} />
            </span>
          ) : (
            <Icon size={22} />
          )}
          <span className={styles.label}>{label}</span>
        </button>
      ))}
    </nav>
  );
};
