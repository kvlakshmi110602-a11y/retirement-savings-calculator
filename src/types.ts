export interface RetirementInput {
  currentAge: number; retirementAge: number; currentSavings: number;
  monthlyContribution: number; annualReturnPct: number;
  annualIncreasePct: number; employerMatchPct: number; goalAmount: number;
}
export interface YearPoint { age: number; year: number; balance: number; contributed: number; growth: number; }
export interface Projection {
  ok: boolean; input: RetirementInput; years: number; yearly: YearPoint[];
  finalBalance: number; totalEmployee: number; totalEmployerMatch: number;
  totalContributed: number; totalGrowth: number; goalAmount: number;
  goalMet: boolean | null; goalProgressPct: number | null;
  requiredMonthlyForGoal: number | null; disclaimer: string;
}
export interface ScenarioResult { label: string; annualReturnPct: number; finalBalance: number; totalGrowth: number; }
