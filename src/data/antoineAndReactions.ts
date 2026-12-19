export interface AntoinePreset {
  id: string;
  name: string;
  formula: string;
  A: number;
  B: number;
  C: number;
  tMinC: number;
  tMaxC: number;
  unitNote: string;
}

/**
 * Constantes de Antoine con P_sat en mmHg y T en °C:
 * log10(P_mmHg) = A - B / (T_C + C)
 * Fuente: literatura estándar (Poling, Prausnitz & O'Connell / NIST).
 */
export const ANTOINE_PRESETS: AntoinePreset[] = [
  {
    id: 'agua',
    name: 'Agua',
    formula: 'H₂O',
    A: 8.07131,
    B: 1730.63,
    C: 233.426,
    tMinC: 1,
    tMaxC: 100,
    unitNote: '1 – 100 °C (mmHg)',
  },
  {
    id: 'agua-alta',
    name: 'Agua (alta T)',
    formula: 'H₂O',
    A: 8.14019,
    B: 1810.94,
    C: 244.485,
    tMinC: 99,
    tMaxC: 374,
    unitNote: '99 – 374 °C (mmHg)',
  },
  {
    id: 'etanol',
    name: 'Etanol',
    formula: 'C₂H₅OH',
    A: 8.20417,
    B: 1642.89,
    C: 230.3,
    tMinC: -57,
    tMaxC: 80,
    unitNote: '-57 – 80 °C (mmHg)',
  },
  {
    id: 'benceno',
    name: 'Benceno',
    formula: 'C₆H₆',
    A: 6.90565,
    B: 1211.033,
    C: 220.79,
    tMinC: 8,
    tMaxC: 103,
    unitNote: '8 – 103 °C (mmHg)',
  },
  {
    id: 'acetona',
    name: 'Acetona',
    formula: 'CH₃COCH₃',
    A: 7.02447,
    B: 1161.0,
    C: 224.0,
    tMinC: -12,
    tMaxC: 55,
    unitNote: '-12 – 55 °C (mmHg)',
  },
  {
    id: 'metanol',
    name: 'Metanol',
    formula: 'CH₃OH',
    A: 8.08097,
    B: 1582.271,
    C: 239.726,
    tMinC: 15,
    tMaxC: 84,
    unitNote: '15 – 84 °C (mmHg)',
  },
  {
    id: 'tolueno',
    name: 'Tolueno',
    formula: 'C₇H₈',
    A: 6.95464,
    B: 1344.8,
    C: 219.482,
    tMinC: 6,
    tMaxC: 137,
    unitNote: '6 – 137 °C (mmHg)',
  },
  {
    id: 'hexano',
    name: 'n-Hexano',
    formula: 'C₆H₁₄',
    A: 6.87776,
    B: 1171.53,
    C: 224.366,
    tMinC: -25,
    tMaxC: 92,
    unitNote: '-25 – 92 °C (mmHg)',
  },
];

export interface ReactionPreset {
  id: string;
  name: string;
  equation: string;
  reactantA: { name: string; coeff: number; molarMass: number };
  reactantB: { name: string; coeff: number; molarMass: number };
  productC: { name: string; coeff: number; molarMass: number };
  productD?: { name: string; coeff: number; molarMass: number };
}

export const REACTION_PRESETS: ReactionPreset[] = [
  {
    id: 'haber',
    name: 'Síntesis de amoníaco (Haber-Bosch)',
    equation: 'N₂ + 3 H₂ → 2 NH₃',
    reactantA: { name: 'N₂', coeff: 1, molarMass: 28.014 },
    reactantB: { name: 'H₂', coeff: 3, molarMass: 2.016 },
    productC: { name: 'NH₃', coeff: 2, molarMass: 17.031 },
  },
  {
    id: 'ch4-comb',
    name: 'Combustión completa de metano',
    equation: 'CH₄ + 2 O₂ → CO₂ + 2 H₂O',
    reactantA: { name: 'CH₄', coeff: 1, molarMass: 16.043 },
    reactantB: { name: 'O₂', coeff: 2, molarMass: 31.999 },
    productC: { name: 'CO₂', coeff: 1, molarMass: 44.01 },
    productD: { name: 'H₂O', coeff: 2, molarMass: 18.015 },
  },
  {
    id: 'c3h8-comb',
    name: 'Combustión completa de propano',
    equation: 'C₃H₈ + 5 O₂ → 3 CO₂ + 4 H₂O',
    reactantA: { name: 'C₃H₈', coeff: 1, molarMass: 44.097 },
    reactantB: { name: 'O₂', coeff: 5, molarMass: 31.999 },
    productC: { name: 'CO₂', coeff: 3, molarMass: 44.01 },
    productD: { name: 'H₂O', coeff: 4, molarMass: 18.015 },
  },
  {
    id: 'so2-ox',
    name: 'Oxidación de SO₂ (proceso de contacto)',
    equation: '2 SO₂ + O₂ → 2 SO₃',
    reactantA: { name: 'SO₂', coeff: 2, molarMass: 64.066 },
    reactantB: { name: 'O₂', coeff: 1, molarMass: 31.999 },
    productC: { name: 'SO₃', coeff: 2, molarMass: 80.064 },
  },
  {
    id: 'neutralizacion',
    name: 'Neutralización NaOH + H₂SO₄',
    equation: '2 NaOH + H₂SO₄ → Na₂SO₄ + 2 H₂O',
    reactantA: { name: 'NaOH', coeff: 2, molarMass: 39.997 },
    reactantB: { name: 'H₂SO₄', coeff: 1, molarMass: 98.079 },
    productC: { name: 'Na₂SO₄', coeff: 1, molarMass: 142.04 },
    productD: { name: 'H₂O', coeff: 2, molarMass: 18.015 },
  },
];
