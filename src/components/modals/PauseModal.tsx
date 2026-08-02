import { useEffect, useState } from 'react';
import { LogOut, Pause, Play, RotateCcw } from 'lucide-react';
import type { ConfirmationDialogData, Settings } from '@/types';
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog';
import { Modal } from '@/components/common/Modal';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { Toggle } from '@/components/common/Toggle';
import styles from './PauseModal.module.css';

export interface PauseModalProps {
  open: boolean;
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
  settings: Settings;
  onUpdateSettings: (settings: Settings) => void;
}

/**
 * Volumes restored when the sound/music toggle is switched back on after
 * being muted (mirrors the default settings in `@/stores/settingsStore`).
 */
const SOUND_VOLUME_WHEN_ON = 0.8;
const MUSIC_VOLUME_WHEN_ON = 0.7;

type ConfirmAction = 'restart' | 'quit' | null;

/**
 * In-game pause menu: resume, quick settings (sound/music/haptics and
 * display options), restart and quit — each destructive action is guarded
 * by a confirmation dialog.
 */
export function PauseModal({
  open,
  onResume,
  onRestart,
  onQuit,
  settings,
  onUpdateSettings,
}: PauseModalProps) {
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);

  // Drop any pending confirmation when the pause menu itself closes.
  useEffect(() => {
    if (!open) setConfirmAction(null);
  }, [open]);

  const update = (patch: Partial<Settings>) => onUpdateSettings({ ...settings, ...patch });

  const soundOn = settings.soundVolume > 0;
  const musicOn = settings.musicVolume > 0;

  const confirmData: ConfirmationDialogData | null =
    confirmAction === 'restart'
      ? {
          title: 'Restart game?',
          message: 'Restarting resets the board and your current progress will be lost.',
          confirmLabel: 'Restart',
          cancelLabel: 'Keep Playing',
          onConfirm: () => {
            setConfirmAction(null);
            onRestart();
          },
          onCancel: () => setConfirmAction(null),
        }
      : confirmAction === 'quit'
        ? {
            title: 'Quit to lobby?',
            message: 'Quitting abandons the game and your current progress will be lost.',
            confirmLabel: 'Quit',
            cancelLabel: 'Keep Playing',
            onConfirm: () => {
              setConfirmAction(null);
              onQuit();
            },
            onCancel: () => setConfirmAction(null),
            destructive: true,
          }
        : null;

  return (
    <>
      <Modal open={open} onClose={onResume} title="Game Paused">
        <div className={styles.resume}>
          <PrimaryButton
            size="lg"
            fullWidth
            onClick={onResume}
            leftIcon={<Play size={18} aria-hidden="true" />}
          >
            Resume
          </PrimaryButton>
        </div>

        <fieldset className={styles.group}>
          <legend className={styles.groupTitle}>Game</legend>
          <div className={styles.toggles}>
            <Toggle
              id="pause-sound"
              label="Sound"
              checked={soundOn}
              onChange={(on) => update({ soundVolume: on ? SOUND_VOLUME_WHEN_ON : 0 })}
            />
            <Toggle
              id="pause-music"
              label="Music"
              checked={musicOn}
              onChange={(on) => update({ musicVolume: on ? MUSIC_VOLUME_WHEN_ON : 0 })}
            />
            <Toggle
              id="pause-haptics"
              label="Haptics"
              checked={settings.hapticFeedback}
              onChange={(on) => update({ hapticFeedback: on })}
            />
          </div>
        </fieldset>

        <fieldset className={styles.group}>
          <legend className={styles.groupTitle}>Display</legend>
          <div className={styles.toggles}>
            <Toggle
              id="pause-high-contrast"
              label="High Contrast"
              checked={settings.highContrast}
              onChange={(on) => update({ highContrast: on })}
            />
            <Toggle
              id="pause-large-print"
              label="Large Print"
              checked={settings.largeTileSymbols}
              onChange={(on) => update({ largeTileSymbols: on })}
            />
            <Toggle
              id="pause-reduced-motion"
              label="Reduced Motion"
              checked={settings.reducedMotion}
              onChange={(on) => update({ reducedMotion: on })}
            />
          </div>
        </fieldset>

        <div className={styles.actions}>
          <PrimaryButton
            variant="secondary"
            fullWidth
            onClick={() => setConfirmAction('restart')}
            leftIcon={<RotateCcw size={18} aria-hidden="true" />}
          >
            Restart
          </PrimaryButton>
          <PrimaryButton
            variant="danger"
            fullWidth
            onClick={() => setConfirmAction('quit')}
            leftIcon={<LogOut size={18} aria-hidden="true" />}
          >
            Quit to Lobby
          </PrimaryButton>
        </div>
      </Modal>

      <ConfirmationDialog data={confirmData} />
    </>
  );
}
