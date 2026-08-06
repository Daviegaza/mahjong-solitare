import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight, Shield } from 'lucide-react';
import { MobileHeader } from '@/components/navigation/MobileHeader';
import { ConfirmationDialog, PrimaryButton, useToast } from '@/components/common';
import { Toggle } from '@/components/common/Toggle';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { usePlayerStore } from '@/stores/playerStore';
import { deleteSave } from '@/engine/persistence';
import type { ConfirmationDialogData } from '@/types';
import styles from './SettingsPage.module.css';

const GAME_VERSION = '1.0.0';

const ANIMATION_SPEED_OPTIONS = [
  { value: 'slow', label: 'Slow' },
  { value: 'normal', label: 'Normal' },
  { value: 'fast', label: 'Fast' },
] as const;

const GRAPHICS_QUALITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
] as const;

const DOUBLE_TAP_OPTIONS = [
  { value: 'quick-match', label: 'Quick Match' },
  { value: 'zoom-reset', label: 'Zoom Reset' },
] as const;

const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文 · Chinese' },
  { code: 'ja', label: '日本語 · Japanese' },
  { code: 'ko', label: '한국어 · Korean' },
  { code: 'es', label: 'Español · Spanish' },
  { code: 'fr', label: 'Français · French' },
  { code: 'de', label: 'Deutsch · German' },
  { code: 'it', label: 'Italiano · Italian' },
  { code: 'pt', label: 'Português · Portuguese' },
  { code: 'ru', label: 'Русский · Russian' },
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      <div className={styles.group}>{children}</div>
    </section>
  );
}

interface RowProps {
  label: string;
  description?: string;
  control: React.ReactNode;
}

function Row({ label, description, control }: RowProps) {
  return (
    <div className={styles.row}>
      <div className={styles.rowText}>
        <span className={styles.rowLabel}>{label}</span>
        {description != null && <span className={styles.rowDescription}>{description}</span>}
      </div>
      {control}
    </div>
  );
}

function VolumeSlider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className={styles.sliderRow}>
      <div className={styles.sliderHeader}>
        <span className={styles.rowLabel}>{label}</span>
        <span className={styles.valuePill}>{Math.round(value * 100)}%</span>
      </div>
      <input
        type="range"
        className={styles.slider}
        min={0}
        max={100}
        step={1}
        value={Math.round(value * 100)}
        onChange={(event) => onChange(Number(event.target.value) / 100)}
        aria-label={label}
      />
    </div>
  );
}

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div className={styles.rowColumn}>
      <span className={styles.rowLabel}>{label}</span>
      <div className={styles.segmented} role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            className={`${styles.segment} ${option.value === value ? styles.segmentActive : ''}`}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Settings — audio, display, gameplay, accessibility, language, data and
 * about sections. Every control writes through the persisted settings store.
 */
export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const settings = useSettingsStore((state) => state.settings);
  const updateSettings = useSettingsStore((state) => state.updateSettings);
  const resetSettings = useSettingsStore((state) => state.resetSettings);
  const resetPlayer = usePlayerStore((state) => state.resetPlayer);

  const [resetDialog, setResetDialog] = useState<ConfirmationDialogData | null>(null);

  const confirmReset = () => {
    deleteSave();
    resetPlayer();
    resetSettings();
    setResetDialog(null);
    toast.success('All progress has been reset');
  };

  return (
    <div className={styles.page}>
      <MobileHeader
        title="Settings"
        showBack
        backTo="/profile"
        rightAction={<span aria-hidden="true" />}
        dark
      />

      <div className={styles.content}>
        {/* ── Audio ────────────────────────────────────────── */}
        <Section title="Audio">
          <VolumeSlider
            label="Music Volume"
            value={settings.musicVolume}
            onChange={(value) => updateSettings({ musicVolume: value })}
          />
          <VolumeSlider
            label="Sound Volume"
            value={settings.soundVolume}
            onChange={(value) => updateSettings({ soundVolume: value })}
          />
          <div className={styles.toggleWrap}>
            <Toggle
              id="setting-haptics"
              label="Haptic Feedback"
              description="Subtle vibration when tiles match"
              checked={settings.hapticFeedback}
              onChange={(checked) => updateSettings({ hapticFeedback: checked })}
            />
          </div>
        </Section>

        {/* ── Display ──────────────────────────────────────── */}
        <Section title="Display">
          <Segmented
            label="Tile Animation Speed"
            value={settings.tileAnimationSpeed}
            options={ANIMATION_SPEED_OPTIONS}
            onChange={(value) => updateSettings({ tileAnimationSpeed: value })}
          />
          <div className={styles.toggleWrap}>
            <Toggle
              id="setting-reduced-motion"
              label="Reduced Motion"
              description="Minimize animations and transitions"
              checked={settings.reducedMotion}
              onChange={(checked) => updateSettings({ reducedMotion: checked })}
            />
          </div>
          <div className={styles.toggleWrap}>
            <Toggle
              id="setting-high-contrast"
              label="High Contrast"
              description="Stronger tile contrast for readability"
              checked={settings.highContrast}
              onChange={(checked) => updateSettings({ highContrast: checked })}
            />
          </div>
          <div className={styles.toggleWrap}>
            <Toggle
              id="setting-large-symbols"
              label="Large Tile Symbols"
              description="Bigger symbols on every tile"
              checked={settings.largeTileSymbols}
              onChange={(checked) => updateSettings({ largeTileSymbols: checked })}
            />
          </div>
          <div className={styles.toggleWrap}>
            <Toggle
              id="setting-autofit"
              label="Auto-fit Board"
              description="Automatically frame the board on screen"
              checked={settings.autoFitBoard}
              onChange={(checked) => updateSettings({ autoFitBoard: checked })}
            />
          </div>
          <Segmented
            label="Graphics Quality"
            value={settings.graphicsQuality}
            options={GRAPHICS_QUALITY_OPTIONS}
            onChange={(value) => updateSettings({ graphicsQuality: value })}
          />
        </Section>

        {/* ── Gameplay ─────────────────────────────────────── */}
        <Section title="Gameplay">
          <div className={styles.toggleWrap}>
            <Toggle
              id="setting-pinch-zoom"
              label="Pinch Zoom"
              description="Pinch to zoom the board in and out"
              checked={settings.pinchZoom}
              onChange={(checked) => updateSettings({ pinchZoom: checked })}
            />
          </div>
          <Segmented
            label="Double-tap Behavior"
            value={settings.doubleTapBehavior}
            options={DOUBLE_TAP_OPTIONS}
            onChange={(value) => updateSettings({ doubleTapBehavior: value })}
          />
          <div className={styles.toggleWrap}>
            <Toggle
              id="setting-hint-confirm"
              label="Hint Confirmation"
              description="Ask before spending a hint token"
              checked={settings.hintConfirmation}
              onChange={(checked) => updateSettings({ hintConfirmation: checked })}
            />
          </div>
          <div className={styles.toggleWrap}>
            <Toggle
              id="setting-shuffle-confirm"
              label="Shuffle Confirmation"
              description="Ask before spending a shuffle token"
              checked={settings.shuffleConfirmation}
              onChange={(checked) => updateSettings({ shuffleConfirmation: checked })}
            />
          </div>
          <div className={styles.toggleWrap}>
            <Toggle
              id="setting-blocked-reason"
              label="Show Blocked Reason"
              description="Explain why a tile can't be selected"
              checked={settings.showBlockedReason}
              onChange={(checked) => updateSettings({ showBlockedReason: checked })}
            />
          </div>
          <div className={styles.toggleWrap}>
            <Toggle
              id="setting-available-glow"
              label="Show Available Glow"
              description="Glow highlight on free tiles"
              checked={settings.showAvailableGlow}
              onChange={(checked) => updateSettings({ showAvailableGlow: checked })}
            />
          </div>
        </Section>

        {/* ── Accessibility ────────────────────────────────── */}
        <Section title="Accessibility">
          <div className={styles.toggleWrap}>
            <Toggle
              id="setting-left-handed"
              label="Left-handed Controls"
              description="Mirror the layout of in-game controls"
              checked={settings.leftHandedControls}
              onChange={(checked) => updateSettings({ leftHandedControls: checked })}
            />
          </div>
        </Section>

        {/* ── Language ─────────────────────────────────────── */}
        <Section title="Language">
          <div className={styles.selectWrap}>
            <select
              className={styles.select}
              value={settings.language}
              onChange={(event) => updateSettings({ language: event.target.value })}
              aria-label="Language"
            >
              {LANGUAGE_OPTIONS.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown size={18} className={styles.selectIcon} aria-hidden="true" />
          </div>
        </Section>

        {/* ── Data ─────────────────────────────────────────── */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Data</h2>
          <div className={styles.dangerGroup}>
            <p className={styles.resetText}>
              This permanently deletes your player profile, statistics, history, missions,
              achievements and settings from this device. This cannot be undone.
            </p>
            <PrimaryButton
              variant="danger"
              fullWidth
              onClick={() =>
                setResetDialog({
                  title: 'Reset Progress?',
                  message:
                    'All of your progress — profile, statistics, match history, missions and achievements — will be permanently deleted. This cannot be undone.',
                  confirmLabel: 'Delete Everything',
                  cancelLabel: 'Cancel',
                  onConfirm: confirmReset,
                  onCancel: () => setResetDialog(null),
                  destructive: true,
                })
              }
            >
              Reset Progress
            </PrimaryButton>
          </div>
        </section>

        {/* ── About ────────────────────────────────────────── */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>About</h2>
          <div className={styles.group}>
            <div style={{ padding: 'var(--space-3) 0' }}>
              <p className={styles.aboutText}>
                <Shield size={14} style={{ display: 'inline', verticalAlign: '-2px' }} />{' '}
                Mahjong Solitaire stores all of your data locally on this device. No personal
                information is collected, and nothing is ever shared with third parties.
              </p>
            </div>
            <button
              type="button"
              className={styles.linkRow}
              onClick={() => navigate('/how-to-play')}
            >
              <span className={styles.linkLabel}>How to Play</span>
              <ChevronRight size={18} className={styles.linkIcon} aria-hidden="true" />
            </button>
            <div className={styles.versionRow}>
              <span className={styles.versionLabel}>Version</span>
              <span className={styles.versionValue}>{GAME_VERSION}</span>
            </div>
          </div>
        </section>
      </div>

      <ConfirmationDialog data={resetDialog} />
    </div>
  );
};

export default SettingsPage;
