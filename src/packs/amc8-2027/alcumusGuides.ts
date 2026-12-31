import type { AlcumusFocusGuide } from '../../domain/types/pack';

export const AMC8_ALCUMUS_GUIDES: readonly AlcumusFocusGuide[] = [
  {
    domainId: 'arithmetic',
    subject: 'Prealgebra',
    topicChips: ['Fractions', 'Decimals', 'Exponents', 'Square Roots'],
    tip: 'Check signs and estimate the size of the answer before doing long multiplication.',
  },
  {
    domainId: 'number-theory',
    subject: 'Number Theory',
    topicChips: ['Primes & Composites', 'Multiples & Divisors', 'Divisibility Rules', 'Modular Arithmetic'],
    tip: 'Prime-factorize early whenever a problem mentions divisors, factors, or trailing zeros.',
  },
  {
    domainId: 'algebra',
    subject: 'Algebra',
    topicChips: ['Linear Equations', 'Word Problems', 'Ratios & Proportions', 'Systems of Equations'],
    tip: 'Pick a clear variable first, or test the answer choices if the equation looks messy.',
  },
  {
    domainId: 'ratios',
    subject: 'Prealgebra',
    topicChips: ['Ratios & Rates', 'Percents', 'Speed & Distance', 'Averages'],
    tip: 'Write units on every fraction and track total distance = sum of parts, never average two speeds blindly.',
  },
  {
    domainId: 'counting-prob',
    subject: 'Counting & Probability',
    topicChips: ['Casework', 'Complementary Counting', 'Permutations & Combinations', 'Basic Probability'],
    tip: 'Always check whether "total minus bad cases" is cleaner than listing all good cases.',
  },
  {
    domainId: 'geometry',
    subject: 'Geometry',
    topicChips: ['Angles', 'Area & Perimeter', 'Right Triangles', 'Circles & Volume'],
    tip: 'Look for shaded = big shape minus unshaded parts, and scan for (3,4,5), (5,12,13), or (8,15,17).',
  },
  {
    domainId: 'data-logic',
    subject: 'Prealgebra',
    topicChips: ['Data & Statistics', 'Mean / Median / Mode', 'Word Problems', 'Logic Puzzles'],
    tip: 'Re-read the exact row/column labels and check if mean/median shifts require sorting first.',
  },
];
