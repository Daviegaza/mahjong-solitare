import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, ChevronDown } from 'lucide-react';
import { PrimaryButton } from '@/components/common';
import { defaultAvatars, defaultCountries, createDefaultPlayer } from '@/data/mock/player';
import { usePlayerStore } from '@/stores/playerStore';
import type { PlayerProfile } from '@/types';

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
    <div
      className="page-container no-nav"
      style={{
        background: 'linear-gradient(180deg, #f8f6f0 0%, #efe6d6 100%)',
      }}
    >
      <div className="page-content" style={{ maxWidth: 520 }}>
        <motion.div variants={staggerVariants} initial="hidden" animate="show">
          {/* Back + welcome */}
          <motion.div variants={itemVariants}>
            <button
              type="button"
              onClick={() => navigate('/onboarding')}
              aria-label="Back to onboarding"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                color: 'var(--color-text-secondary)',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 600,
                padding: '8px 4px',
              }}
            >
              <ArrowLeft size={18} />
              Back
            </button>

            <h1
              style={{
                margin: '18px 0 4px',
                fontSize: 'var(--font-size-4xl)',
                fontWeight: 800,
                color: 'var(--color-text-primary)',
              }}
            >
              Welcome! 👋
            </h1>
            <p style={{ margin: 0, fontSize: 'var(--font-size-base)', color: 'var(--color-text-secondary)' }}>
              Let's set up your player profile.
            </p>
          </motion.div>

          {/* Name */}
          <motion.section variants={itemVariants} style={{ marginTop: 26 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <label
                htmlFor="player-name"
                style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-primary)' }}
              >
                Your Name
              </label>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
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
              style={{
                marginTop: 8,
                width: '100%',
                padding: '14px 16px',
                fontSize: 'var(--font-size-md)',
                borderRadius: 'var(--radius-lg)',
                background: 'var(--color-surface)',
                border: `2px solid ${showNameError ? 'var(--color-error)' : 'var(--color-ivory-dark)'}`,
                boxShadow: 'var(--shadow-sm)',
                outline: 'none',
                transition: 'border-color var(--transition-fast)',
              }}
              aria-invalid={showNameError || undefined}
              aria-describedby={showNameError ? 'name-error' : undefined}
            />
            {showNameError && (
              <p
                id="name-error"
                role="alert"
                style={{ margin: '6px 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-error)' }}
              >
                Name must be {NAME_MIN_LENGTH}–{NAME_MAX_LENGTH} characters.
              </p>
            )}
          </motion.section>

          {/* Avatar grid */}
          <motion.section variants={itemVariants} style={{ marginTop: 26 }}>
            <label
              style={{ display: 'block', fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 10 }}
            >
              Choose an Avatar
            </label>
            <div
              role="radiogroup"
              aria-label="Choose an avatar"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 10,
              }}
            >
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
                    style={{
                      position: 'relative',
                      aspectRatio: '1 / 1',
                      borderRadius: 'var(--radius-lg)',
                      background: selected ? '#fffaf0' : 'var(--color-surface)',
                      border: `2px solid ${selected ? 'var(--color-gold)' : 'var(--color-ivory-dark)'}`,
                      boxShadow: selected ? 'var(--shadow-gold)' : 'var(--shadow-sm)',
                      fontSize: 28,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all var(--transition-fast)',
                      transform: selected ? 'scale(1.04)' : 'scale(1)',
                    }}
                  >
                    <span aria-hidden="true">{avatar.emoji}</span>
                    {selected && (
                      <span
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          top: -6,
                          right: -6,
                          width: 20,
                          height: 20,
                          borderRadius: 'var(--radius-full)',
                          background: 'linear-gradient(135deg, var(--color-gold), #b8963c)',
                          color: '#4a2c18',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Check size={12} strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.section>

          {/* Country */}
          <motion.section variants={itemVariants} style={{ marginTop: 26 }}>
            <label
              style={{ display: 'block', fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 8 }}
            >
              Country
            </label>
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setCountryOpen((open) => !open)}
                aria-haspopup="listbox"
                aria-expanded={countryOpen}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-lg)',
                  background: 'var(--color-surface)',
                  border: '2px solid var(--color-ivory-dark)',
                  boxShadow: 'var(--shadow-sm)',
                  fontSize: 'var(--font-size-md)',
                  color: 'var(--color-text-primary)',
                  fontWeight: 600,
                }}
              >
                <span aria-hidden="true" style={{ fontSize: 20 }}>
                  {selectedCountry.flag}
                </span>
                <span style={{ flex: 1, textAlign: 'left' }}>{selectedCountry.name}</span>
                <ChevronDown
                  size={18}
                  style={{ color: 'var(--color-text-muted)', transform: countryOpen ? 'rotate(180deg)' : 'none', transition: 'transform var(--transition-fast)' }}
                />
              </button>

              {countryOpen && (
                <>
                  {/* Tap-away overlay */}
                  <div
                    style={{ position: 'fixed', inset: 0, zIndex: 90 }}
                    onClick={() => setCountryOpen(false)}
                  />
                  <div
                    role="listbox"
                    aria-label="Select country"
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 6px)',
                      left: 0,
                      right: 0,
                      zIndex: 100,
                      maxHeight: 260,
                      overflowY: 'auto',
                      background: 'var(--color-surface)',
                      borderRadius: 'var(--radius-lg)',
                      border: '1px solid var(--color-ivory-dark)',
                      boxShadow: 'var(--shadow-lg)',
                      padding: 6,
                    }}
                  >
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
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: '10px 12px',
                            borderRadius: 'var(--radius-md)',
                            fontSize: 'var(--font-size-sm)',
                            fontWeight: selected ? 700 : 500,
                            color: 'var(--color-text-primary)',
                            background: selected ? 'var(--color-ivory)' : 'transparent',
                            textAlign: 'left',
                          }}
                        >
                          <span aria-hidden="true" style={{ fontSize: 18 }}>
                            {country.flag}
                          </span>
                          {country.name}
                          {selected && <Check size={14} style={{ marginLeft: 'auto', color: 'var(--color-jade)' }} strokeWidth={3} />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </motion.section>

          {/* Tile style */}
          <motion.section variants={itemVariants} style={{ marginTop: 26 }}>
            <label
              style={{ display: 'block', fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 10 }}
            >
              Tile Style
            </label>
            <div
              role="radiogroup"
              aria-label="Choose a tile style"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}
            >
              {TILE_STYLE_OPTIONS.map((style) => {
                const selected = style.id === tileStyleId;
                return (
                  <button
                    key={style.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setTileStyleId(style.id)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      padding: '14px 8px',
                      borderRadius: 'var(--radius-lg)',
                      background: selected ? '#fffaf0' : 'var(--color-surface)',
                      border: `2px solid ${selected ? 'var(--color-gold)' : 'var(--color-ivory-dark)'}`,
                      boxShadow: selected ? 'var(--shadow-gold)' : 'var(--shadow-sm)',
                      transition: 'all var(--transition-fast)',
                    }}
                  >
                    <span aria-hidden="true" style={{ fontSize: 26 }}>
                      {style.emoji}
                    </span>
                    <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                      {style.label}
                    </span>
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', lineHeight: 1.3, textAlign: 'center' }}>
                      {style.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.section>

          {/* Actions */}
          <motion.div variants={itemVariants} style={{ marginTop: 32, display: 'flex', flexDirection: 'column', gap: 14 }}>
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
            <button
              type="button"
              onClick={handleGuest}
              style={{
                fontSize: 'var(--font-size-sm)',
                fontWeight: 600,
                color: 'var(--color-text-secondary)',
                textDecoration: 'underline',
                padding: '8px 4px',
                alignSelf: 'center',
              }}
            >
              Continue as Guest
            </button>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default ProfileSetupPage;
