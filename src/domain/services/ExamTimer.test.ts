import { describe, expect, it } from 'vitest';
import { amc82027Pack } from '../../packs/amc8-2027';
import {
  completeTimer,
  createTimer,
  getElapsedMs,
  getPacingCue,
  getRemainingMs,
  pauseTimer,
  resumeTimer,
  startTimer,
  syncTimer,
} from './ExamTimer';

describe('ExamTimer (wall-clock timestamps)', () => {
  const FORTY_MIN = 40 * 60 * 1000;

  it('transitions idle -> running -> paused -> running -> expired accurately', () => {
    const t0 = 1_000_000;
    let timer = createTimer(FORTY_MIN);
    expect(timer.status).toBe('idle');

    timer = startTimer(timer, t0);
    expect(timer.status).toBe('running');
    expect(getRemainingMs(timer, t0 + 10 * 60_000)).toBe(30 * 60_000);

    // Pause at +12 min
    timer = pauseTimer(timer, t0 + 12 * 60_000);
    expect(timer.status).toBe('paused');
    expect(timer.pauseCount).toBe(1);
    expect(getElapsedMs(timer, t0 + 25 * 60_000)).toBe(12 * 60_000);
    expect(getRemainingMs(timer, t0 + 25 * 60_000)).toBe(28 * 60_000);

    // Pausing again while already paused does not increment pauseCount.
    expect(pauseTimer(timer, t0 + 15 * 60_000).pauseCount).toBe(1);

    // Resume after 10 min pause (at +22 min wall time)
    timer = resumeTimer(timer, t0 + 22 * 60_000);
    expect(timer.status).toBe('running');
    expect(timer.accumulatedPausedMs).toBe(10 * 60_000);
    expect(getRemainingMs(timer, t0 + 22 * 60_000)).toBe(28 * 60_000);

    // Final 2-minute cue triggers at +48 min wall time (38 min active elapsed)
    const cue = getPacingCue(timer, t0 + 48 * 60_000, amc82027Pack.pacingCues);
    expect(cue).toBe('No guessing penalty. Fill in every blank!');

    // Sync after total active elapsed reaches 40 min (+50 min wall time)
    timer = syncTimer(timer, t0 + 50 * 60_000);
    expect(timer.status).toBe('expired');
    expect(getRemainingMs(timer, t0 + 99 * 60_000)).toBe(0);

    // Expired timer never silently restarts on resume or start.
    expect(resumeTimer(timer, t0 + 55 * 60_000).status).toBe('expired');
    expect(startTimer(timer, t0 + 55 * 60_000).status).toBe('expired');
    expect(pauseTimer(timer, t0 + 55 * 60_000).pauseCount).toBe(1);
  });

  it('never restarts a completed timer', () => {
    const t0 = 500_000;
    let timer = startTimer(createTimer(FORTY_MIN), t0);
    timer = completeTimer(timer, t0 + 5 * 60_000);
    expect(timer.status).toBe('completed');
    expect(resumeTimer(timer, t0 + 10 * 60_000).status).toBe('completed');
    expect(startTimer(timer, t0 + 10 * 60_000).status).toBe('completed');
  });
});
