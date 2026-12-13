export type Draw = { round: number; date: string; numbers: number[]; bonus: number };
export type RuleKey = 'lastDraw' | 'recent5' | 'recent10' | 'gap' | 'lastDigit' | 'frequency';
export type Weights = Record<RuleKey, number>;
export type ScoreDetail = { n: number; score: number; factors: Record<RuleKey, number> };
export type Recommendation = {
  targetRound: number; generatedAt: string; top10: number[]; counts: number[];
  combos: number[][]; actual: number[] | null; hits: number | null;
};
