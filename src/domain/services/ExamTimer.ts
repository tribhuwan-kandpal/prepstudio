import { FINAL_WARNING_MS } from '../constants/rules';
import type { TimerState } from '../types/attempt';
import type { PacingCueRule } from '../types/pack';

export function createTimer(durationMs: number): TimerState {
  return {
    durationMs: Math.max(0, durationMs),
    startedAtMs: null,
    accumulatedPausedMs: 0,
    pausedAtMs: null,
    endedAtMs: null,
    status: 'idle',
    pauseCount: 0,
  };
}

export function getElapsedMs(timer: TimerState, nowMs: number): number {
  if (timer.startedAtMs === null || timer.status === 'idle') {
    return 0;
  }
  const effectiveNow = resolveEffectiveNow(timer, nowMs);
  const rawElapsed = effectiveNow - timer.startedAtMs - timer.accumulatedPausedMs;
  return Math.max(0, Math.min(timer.durationMs, rawElapsed));
}

function resolveEffectiveNow(timer: TimerState, nowMs: number): number {
  if (timer.status === 'paused' && timer.pausedAtMs !== null) {
    return timer.pausedAtMs;
  }
  if (
    (timer.status === 'completed' || timer.status === 'expired') &&
    timer.endedAtMs !== null
  ) {
    return timer.endedAtMs;
  }
  return nowMs;
}

export function getRemainingMs(timer: TimerState, nowMs: number): number {
  if (timer.status === 'expired') {
    return 0;
  }
  return Math.max(0, timer.durationMs - getElapsedMs(timer, nowMs));
}

export function startTimer(timer: TimerState, nowMs: number): TimerState {
  if (timer.status !== 'idle') {
    return syncTimer(timer, nowMs);
  }
  return {
    ...timer,
    startedAtMs: nowMs,
    accumulatedPausedMs: 0,
    pausedAtMs: null,
    endedAtMs: null,
    status: timer.durationMs === 0 ? 'expired' : 'running',
  };
}

export function syncTimer(timer: TimerState, nowMs: number): TimerState {
  if (timer.status !== 'running' || timer.startedAtMs === null) {
    return timer;
  }
  const elapsed = nowMs - timer.startedAtMs - timer.accumulatedPausedMs;
  if (elapsed >= timer.durationMs) {
    return {
      ...timer,
      endedAtMs: timer.startedAtMs + timer.accumulatedPausedMs + timer.durationMs,
      pausedAtMs: null,
      status: 'expired',
    };
  }
  return timer;
}

export function pauseTimer(timer: TimerState, nowMs: number): TimerState {
  const synced = syncTimer(timer, nowMs);
  if (synced.status !== 'running') {
    return synced;
  }
  return {
    ...synced,
    pausedAtMs: nowMs,
    status: 'paused',
    pauseCount: (synced.pauseCount ?? 0) + 1,
  };
}

export function resumeTimer(timer: TimerState, nowMs: number): TimerState {
  // Completed or expired timers never silently restart.
  if (timer.status !== 'paused' || timer.pausedAtMs === null) {
    return syncTimer(timer, nowMs);
  }
  const pauseDelta = Math.max(0, nowMs - timer.pausedAtMs);
  const resumed: TimerState = {
    ...timer,
    accumulatedPausedMs: timer.accumulatedPausedMs + pauseDelta,
    pausedAtMs: null,
    status: 'running',
  };
  return syncTimer(resumed, nowMs);
}

export function completeTimer(timer: TimerState, nowMs: number): TimerState {
  if (timer.status === 'completed' || timer.status === 'expired') {
    return timer;
  }
  const synced = syncTimer(timer, nowMs);
  if (synced.status === 'expired') {
    return synced;
  }
  const effectiveEnd =
    synced.status === 'paused' && synced.pausedAtMs !== null
      ? synced.pausedAtMs
      : nowMs;
  return {
    ...synced,
    endedAtMs: effectiveEnd,
    pausedAtMs: null,
    status: 'completed',
  };
}

export function getPacingCue(
  timer: TimerState,
  nowMs: number,
  pacingCues: readonly PacingCueRule[],
): string | null {
  if (timer.status === 'idle' || timer.status === 'completed') {
    return null;
  }
  if (timer.status === 'expired') {
    return 'Time is up. Click Finish & Grade when you are ready.';
  }
  const remainingMs = getRemainingMs(timer, nowMs);
  if (timer.durationMs > FINAL_WARNING_MS && remainingMs <= FINAL_WARNING_MS) {
    return 'No guessing penalty. Fill in every blank!';
  }
  const elapsedMinutes = getElapsedMs(timer, nowMs) / 60000;
  let activeCue: string | null = null;
  for (const cue of pacingCues) {
    if (elapsedMinutes >= cue.elapsedMinutes) {
      activeCue = cue.message;
    }
  }
  return activeCue;
}
