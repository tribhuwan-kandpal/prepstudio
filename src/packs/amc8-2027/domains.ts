import type { DomainDefinition } from '../../domain/types/pack';

export const AMC8_DOMAINS: readonly DomainDefinition[] = [
  {
    id: 'arithmetic',
    name: 'Arithmetic & Number Sense',
    shortName: 'Arithmetic',
    description: 'Estimation, fractions, decimals, exponents, order of operations, and unit checks.',
  },
  {
    id: 'number-theory',
    name: 'Number Theory',
    shortName: 'Number Theory',
    description: 'Primes, prime factorization, divisibility rules, GCD/LCM, divisors, and remainders.',
  },
  {
    id: 'algebra',
    name: 'Algebra',
    shortName: 'Algebra',
    description: 'Linear equations, word-problem translation, systems, sequences, and quick substitutions.',
  },
  {
    id: 'ratios',
    name: 'Ratios & Proportional Reasoning',
    shortName: 'Ratios & Rates',
    description: 'Percents, rates, distance-rate-time, averages, and scaling.',
  },
  {
    id: 'counting-prob',
    name: 'Counting & Probability',
    shortName: 'Counting & Prob',
    description: 'Casework, complementary counting, permutations, combinations, and basic probability.',
  },
  {
    id: 'geometry',
    name: 'Geometry & Spatial Reasoning',
    shortName: 'Geometry',
    description: 'Angles, triangles, area dissection, circles, coordinate grids, and 3D volume/surface area.',
  },
  {
    id: 'data-logic',
    name: 'Data & Logical Reasoning',
    shortName: 'Data & Logic',
    description: 'Charts, tables, mean/median/mode, Venn diagrams, and elimination puzzles.',
  },
];
