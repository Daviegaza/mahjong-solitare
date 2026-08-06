import { useCallback, useEffect, useRef, useState } from 'react';
import { SoundService } from '@/services/audio';
import { useSettingsStore } from '@/stores/useSettingsStore';

/**
 * Sound effects hook. All sounds are generated programmatically with the Web
 * Audio API via `SoundService` (no audio files). The hook keeps the service
 * in sync with the settings store's `soundVolume` and skips playback when
 * the volume is 0 or the hook is muted.
 */
export function useSound() {
  const soundVolume = useSettingsStore((state) => state.soundVolume);
  const [muted, setMutedState] = useState(false);

  const volumeRef = useRef(soundVolume);
  const mutedRef = useRef(muted);

  // Keep the service in sync with the settings store.
  useEffect(() => {
    volumeRef.current = soundVolume;
    SoundService.setVolume(soundVolume);
  }, [soundVolume]);

  useEffect(() => {
    mutedRef.current = muted;
    SoundService.setMuted(muted);
  }, [muted]);

  /** Guards every play call: silent when muted or volume is 0. */
  const guard = useCallback((): boolean => {
    if (mutedRef.current || volumeRef.current <= 0) return false;
    return true;
  }, []);

  const playTileSelect = useCallback(() => {
    if (!guard()) return;
    SoundService.playTileSelect();
  }, [guard]);

  const playTileMatch = useCallback(() => {
    if (!guard()) return;
    SoundService.playTileMatch();
  }, [guard]);

  const playMismatch = useCallback(() => {
    if (!guard()) return;
    SoundService.playMismatch();
  }, [guard]);

  const playInvalid = useCallback(() => {
    if (!guard()) return;
    SoundService.playInvalid();
  }, [guard]);

  const playHint = useCallback(() => {
    if (!guard()) return;
    SoundService.playHint();
  }, [guard]);

  const playShuffle = useCallback(() => {
    if (!guard()) return;
    SoundService.playShuffle();
  }, [guard]);

  const playUndo = useCallback(() => {
    if (!guard()) return;
    SoundService.playUndo();
  }, [guard]);

  const playCombo = useCallback(
    (level: number) => {
      if (!guard()) return;
      SoundService.playCombo(level);
    },
    [guard],
  );

  /** Metronome tick for the final seconds of a timed round. */
  const playCountdownTick = useCallback(
    (urgent = false) => {
      if (!guard()) return;
      SoundService.playCountdownTick(urgent);
    },
    [guard],
  );

  /** Rising "ping" for the cascading coin payout on the win screen. */
  const playCoinPop = useCallback(
    (index = 0) => {
      if (!guard()) return;
      SoundService.playCoinPop(index);
    },
    [guard],
  );

  /** Impact for the "BOARD CLEARED!" stamp landing. */
  const playStamp = useCallback(() => {
    if (!guard()) return;
    SoundService.playStamp();
  }, [guard]);

  const playWin = useCallback(() => {
    if (!guard()) return;
    SoundService.playWin();
  }, [guard]);

  const playButtonTap = useCallback(() => {
    if (!guard()) return;
    SoundService.playButtonTap();
  }, [guard]);

  const playReward = useCallback(() => {
    if (!guard()) return;
    SoundService.playReward();
  }, [guard]);

  const playLevelUp = useCallback(() => {
    if (!guard()) return;
    SoundService.playLevelUp();
  }, [guard]);

  const setMuted = useCallback((nextMuted: boolean) => setMutedState(nextMuted), []);

  return {
    playTileSelect,
    playTileMatch,
    playMismatch,
    playInvalid,
    playHint,
    playShuffle,
    playUndo,
    playCombo,
    playCountdownTick,
    playCoinPop,
    playStamp,
    playWin,
    playButtonTap,
    playReward,
    playLevelUp,
    setMuted,
  };
}
