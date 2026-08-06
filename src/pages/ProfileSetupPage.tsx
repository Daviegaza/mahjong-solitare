import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, ChevronDown } from 'lucide-react';
import { PrimaryButton } from '@/components/common';
import { defaultAvatars, defaultCountries, createDefaultPlayer } from '@/data/mock/player';
import { usePlayerStore } from '@/stores/playerStore';
import type { PlayerProfile } from '@/types';
import styles from './ProfileSetupPage.module.css';

const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 20;

const AVATAR_OPTIONS = defaultAvatars.slice(0, 12);

const TILE_STYLE_OPTIONS = [
  { id: 'classic-ivory', label: 'Classic', emoji: '🀄', description: 'Traditional ivory tiles' },
  { id: 'modern', label: 'Modern', emoji: '🎴', description: 'Clean, flat and vibrant' },
  { id: 'large-print', label: 'Large Print', emoji: '🔍', description: 'Bigger symbols for easy reading' },
] as const;

const DEFAULT_COUNTRY_CODE = 'US';

const staggerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
};

/**
 * Player profile setup: name, avatar, country and tile style. Creating the
 * profile routes to the lobby; "Continue as Guest" uses the defaults.
 */
export const ProfileSetupPage: React.FC = () => {
  const navigate = useNavigate();
  const createPlayer = usePlayerStore((state) => state.createPlayer);

  const [name, setName] = useState('');
  const [avatarId, setAvatarId] = useState(AVATAR_OPTIONS[0].id);
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [tileStyleId, setTileStyleId] = useState<string>(TILE_STYLE_OPTIONS[0].id);
  const [countryOpen, setCountryOpen] = useState(false);

  const trimmedName = name.trim();
  const nameValid = trimmedName.length >= NAME_MIN_LENGTH && trimmedName.length <= NAME_MAX_LENGTH;
  const showNameError = name.trim().length > 0 && !nameValid;

  const selectedCountry = useMemo(
    () => defaultCountries.find((country) => country.code === countryCode) ?? defaultCountries[0],
    [countryCode],
  );

  const handleStart = () => {
    if (!nameValid) return;
    const profile: PlayerProfile = {
      ...createDefaultPlayer(),
      name: trimmedName,
      avatarId,
      country: countryCode,
      equippedTileSetId: tileStyleId,
      onboardingCompleted: true,
    };
    createPlayer(profile);
    navigate('/lobby', { replace: true });
  };

  const handleGuest = () => {
    createPlayer(createDefaultPlayer());
    navigate('/lobby', { replace: true });
  };

  return (
    <div className={`page-container no-nav ${styles.page}`}>
      <div className={`page-content ${styles.content}`}>
        <motion.div variants={staggerVariants} initial="hidden" animate="show">
          {/* Back + welcome */}
          <motion.div variants={itemVariants}>
            <button
              type="button"
              onClick={() => navigate('/onboarding')}
              aria-label="Back to onboarding"
              className={`${styles.back} press-scale`}
            >
              <ArrowLeft size={18} />
              Back
            </button>

            <h1 className={styles.title}>Welcome! 👋</h1>
            <p className={styles.subtitle}>Let's set up your player profile.</p>
          </motion.div>

          {/* Name */}
          <motion.section variants={itemVariants} className={styles.section}>
            <div className={styles.labelRow}>
              <label htmlFor="player-name" className={styles.label}>
                Your Name
              </label>
              <span className={styles.counter}>
                {name.length}/{NAME_MAX_LENGTH}
              </span>
            </div>
            <input
              id="player-name"
              type="text"
              value={name}
              maxLength={NAME_MAX_LENGTH}
              placeholder="e.g. Jade Dragon"
              autoComplete="nickname"
              onChange={(event) => setName(event.target.value)}
              className={`${styles.input} ${showNameError ? styles.inputError : ''}`}
              aria-invalid={showNameError || undefined}
              aria-describedby={showNameError ? 'name-error' : undefined}
            />
            {showNameError && (
              <p id="name-error" role="alert" className={styles.errorText}>
                Name must be {NAME_MIN_LENGTH}–{NAME_MAX_LENGTH} characters.
              </p>
            )}
          </motion.section>

          {/* Avatar grid */}
          <motion.section variants={itemVariants} className={styles.section}>
            <label className={`${styles.label} ${styles.labelSpaced}`}>Choose an Avatar</label>
            <div role="radiogroup" aria-label="Choose an avatar" className={styles.avatarGrid}>
              {AVATAR_OPTIONS.map((avatar) => {
                const selected = avatar.id === avatarId;
                return (
                  <button
                    key={avatar.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={avatar.label}
                    onClick={() => setAvatarId(avatar.id)}
                    className={`${styles.avatar} ${selected ? styles.avatarSelected : ''} press-scale`}
                  >
                    <span aria-hidden="true">{avatar.emoji}</span>
                    {selected && (
                      <span aria-hidden="true" className={styles.checkBead}>
                        <Check size={12} strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.section>

          {/* Country */}
          <motion.section variants={itemVariants} className={styles.section}>
            <label className={`${styles.label} ${styles.labelSpaced}`}>Country</label>
            <div className={styles.selectWrapper}>
              <button
                type="button"
                onClick={() => setCountryOpen((open) => !open)}
                aria-haspopup="listbox"
                aria-expanded={countryOpen}
                className={`${styles.selectTrigger} press-scale`}
              >
                <span aria-hidden="true" className={styles.flag}>
                  {selectedCountry.flag}
                </span>
                <span className={styles.selectValue}>{selectedCountry.name}</span>
                <ChevronDown
                  size={18}
                  className={`${styles.chevron} ${countryOpen ? styles.chevronOpen : ''}`}
                />
              </button>

              {countryOpen && (
                <>
                  {/* Tap-away overlay */}
                  <div className={styles.tapAway} onClick={() => setCountryOpen(false)} />
                  <div role="listbox" aria-label="Select country" className={styles.listbox}>
                    {defaultCountries.map((country) => {
                      const selected = country.code === countryCode;
                      return (
                        <button
                          key={country.code}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            setCountryCode(country.code);
                            setCountryOpen(false);
                          }}
                          className={`${styles.option} ${selected ? styles.optionSelected : ''}`}
                        >
                          <span aria-hidden="true" className={styles.optionFlag}>
                            {country.flag}
                          </span>
                          {country.name}
                          {selected && <Check size={14} className={styles.optionCheck} strokeWidth={3} />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </motion.section>

          {/* Tile style */}
          <motion.section variants={itemVariants} className={styles.section}>
            <label className={`${styles.label} ${styles.labelSpaced}`}>Tile Style</label>
            <div role="radiogroup" aria-label="Choose a tile style" className={styles.styleGrid}>
              {TILE_STYLE_OPTIONS.map((style) => {
                const selected = style.id === tileStyleId;
                return (
                  <button
                    key={style.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setTileStyleId(style.id)}
                    className={`${styles.styleCard} ${selected ? styles.styleCardSelected : ''} press-scale`}
                  >
                    <span aria-hidden="true" className={styles.styleEmoji}>
                      {style.emoji}
                    </span>
                    <span className={styles.styleLabel}>{style.label}</span>
                    <span className={styles.styleDescription}>{style.description}</span>
                  </button>
                );
              })}
            </div>
          </motion.section>

          {/* Actions */}
          <motion.div variants={itemVariants} className={styles.actions}>
            <PrimaryButton
              variant="gold"
              size="lg"
              fullWidth
              onClick={handleStart}
              disabled={!nameValid}
              aria-disabled={!nameValid}
            >
              Start Playing
            </PrimaryButton>
            <button type="button" onClick={handleGuest} className={`${styles.guest} press-scale`}>
              Continue as Guest
            </button>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default ProfileSetupPage;
