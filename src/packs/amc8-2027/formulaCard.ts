import type { FormulaCardSection } from '../../domain/types/pack';

export const AMC8_FORMULA_CARD: readonly FormulaCardSection[] = [
  {
    id: 'arithmetic-estimation',
    title: 'Arithmetic & Estimation',
    items: [
      { label: 'Unit & Sign Check', content: 'Match units (minutes vs hours, feet vs inches) and estimate order of magnitude first.' },
      { label: 'Sum of 1..n', content: '1 + 2 + ... + n = n(n + 1) / 2. Sum of first n odd numbers = n².' },
      { label: 'Percent Change', content: '(new − old) / old × 100%. Two sequential changes multiply: ×(1 + a)(1 − b).' },
    ],
  },
  {
    id: 'number-theory',
    title: 'Number Theory',
    items: [
      { label: 'Divisor Count', content: 'If n = p^a · q^b · r^c, number of positive divisors = (a+1)(b+1)(c+1).' },
      { label: 'Divisibility Quick Checks', content: '3 or 9: digit sum. 4: last 2 digits. 8: last 3 digits. 11: alternating digit sum.' },
      { label: 'Primes & GCD/LCM', content: '2 is the only even prime. 1 is NOT prime. gcd(a,b) · lcm(a,b) = a · b.' },
    ],
  },
  {
    id: 'algebra-checks',
    title: 'Algebra Quick Checks',
    items: [
      { label: 'Plug Back In', content: 'On linear word problems, plug your final answer back into the English sentence.' },
      { label: 'Difference of Squares', content: 'a² − b² = (a − b)(a + b). Useful for mental multiplication (e.g., 23·17 = 20² − 3²).' },
      { label: 'Test Answer Choices', content: 'If algebra feels slow, try choice (C) first to narrow down the answer.' },
    ],
  },
  {
    id: 'ratios-rates',
    title: 'Ratios, Rates & Averages',
    items: [
      { label: 'Average Speed', content: 'Total Distance ÷ Total Time. Never take the plain average of two speeds unless times match.' },
      { label: 'Sum = Avg × Count', content: 'Convert every "average" statement into a total sum right away.' },
      { label: 'Work Rates', content: 'Add rates (jobs/hr), never times: 1/A + 1/B = 1/together.' },
    ],
  },
  {
    id: 'counting-prob',
    title: 'Counting & Probability',
    items: [
      { label: 'Complementary Counting', content: 'P(at least one) = 1 − P(none). Count good = Total − Bad.' },
      { label: 'Clean Casework', content: 'Split into non-overlapping cases that cover everything, then add.' },
      { label: 'Combinations (nCr)', content: 'Order does NOT matter: C(n, r) = n! / (r!(n − r)!). Always double-check for overcounting.' },
    ],
  },
  {
    id: 'geometry-3d',
    title: 'Geometry & 3D',
    items: [
      { label: 'Pythagorean Triples', content: '(3, 4, 5), (5, 12, 13), (8, 15, 17), and their multiples (6, 8, 10), (9, 12, 15).' },
      { label: 'Area Dissection', content: 'Triangle = ½bh. Trapezoid = ½(b₁ + b₂)h. Shaded = Outer − Unshaded cutouts.' },
      { label: 'Circles & 3D', content: 'Circle C = 2πr, A = πr². Cylinder V = πr²h. Cone/Pyramid V = ⅓Bh. Sphere V = 4/3 πr³.' },
      { label: 'Angle Sums', content: 'Triangle = 180°. n-gon interior sum = (n − 2) × 180°. Exterior sum = 360°.' },
    ],
  },
  {
    id: 'two-pass-pacing',
    title: 'Two-Pass Pacing Rules',
    items: [
      { label: 'Pass 1 (Q1-Q10)', content: 'Target ~12 minutes. Read carefully and avoid simple arithmetic slips.' },
      { label: 'Pass 1 (Q11-Q15)', content: 'Target ~22 minutes elapsed. Stuck > 90s? Press F (Flag) and move on.' },
      { label: 'Final 2 Minutes', content: 'No guessing penalty on AMC 8. Fill in every blank before time runs out!' },
    ],
  },
];
