import { describe, expect, it } from 'vitest';
import { amc82027Pack } from '../../packs/amc8-2027';
import type { MistakeLogEntry } from '../types/mistake';
import { analyzeWeakSpots } from './WeakSpotAnalyzer';

describe('WeakSpotAnalyzer', () => {
  const today = '2027-01-15';

  it('aggregates by (domainId, rootCause), applies 3/2/1 weights and 1.5x recency multiplier', () => {
    const mistakes: MistakeLogEntry[] = [
      // Q4 (early=3.0), recent (<=7d, 1.5x) => 4.5
      {
        id: 'm1',
        packId: amc82027Pack.id,
        year: 2024,
        problemNumber: 4,
        domainId: 'algebra',
        rootCause: 'concept_gap',
        trickNote: 'Translate words carefully.',
        wasLuckyGuess: false,
        loggedAt: '2027-01-12',
      },
      // Q14 (mid=2.0), older (>7d, 1.0x) => 2.0
      {
        id: 'm2',
        packId: amc82027Pack.id,
        year: 2024,
        problemNumber: 14,
        domainId: 'algebra',
        rootCause: 'concept_gap',
        trickNote: '',
        wasLuckyGuess: true,
        loggedAt: '2027-01-01',
      },
      // Q22 (late=1.0), recent (1.5x) => 1.5
      {
        id: 'm3',
        packId: amc82027Pack.id,
        year: 2024,
        problemNumber: 22,
        domainId: 'geometry',
        rootCause: 'ran_out_of_time',
        trickNote: '',
        wasLuckyGuess: false,
        loggedAt: '2027-01-14',
      },
    ];

    const summary = analyzeWeakSpots({
      mistakes,
      pack: amc82027Pack,
      today,
    });

    expect(summary).toHaveLength(2);
    expect(summary[0].domainId).toBe('algebra');
    expect(summary[0].rootCause).toBe('concept_gap');
    expect(summary[0].count).toBe(2);
    expect(summary[0].luckyGuessCount).toBe(1);
    expect(summary[0].priorityScore).toBe(6.5);
    expect(summary[0].prescription.kind).toBe('alcumus_guide');
    expect(summary[0].prescription.guide?.subject).toBe('Algebra');

    expect(summary[1].domainId).toBe('geometry');
    expect(summary[1].priorityScore).toBe(1.5);
    expect(summary[1].prescription.kind).toBe('speed_pass');
  });

  it('keeps distinct root causes in the same domain separate and prescribes accuracy sprint for careless/misread', () => {
    const mistakes: MistakeLogEntry[] = [
      {
        id: 'm1',
        packId: amc82027Pack.id,
        year: 2024,
        problemNumber: 5,
        domainId: 'arithmetic',
        rootCause: 'careless_arithmetic',
        trickNote: '',
        wasLuckyGuess: false,
        loggedAt: '2027-01-15',
      },
      {
        id: 'm2',
        packId: amc82027Pack.id,
        year: 2024,
        problemNumber: 6,
        domainId: 'arithmetic',
        rootCause: 'misread_question',
        trickNote: '',
        wasLuckyGuess: false,
        loggedAt: '2027-01-15',
      },
    ];

    const summary = analyzeWeakSpots({ mistakes, pack: amc82027Pack, today });
    expect(summary).toHaveLength(2);
    for (const s of summary) {
      expect(s.prescription.kind).toBe('accuracy_sprint');
      expect(s.prescription.preflightChecklist).toEqual([
        'Scratch paper ready',
        'Re-read what the question asks',
      ]);
    }
  });
});
