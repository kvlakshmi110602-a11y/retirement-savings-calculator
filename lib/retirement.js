// Shared retirement-projection logic: validation, compound-growth projection,
// scenario comparison, goal check, and required-contribution solver.
// Fictional sample data only. Hypothetical illustration, not financial advice.
const LIMITS = {
  currentAge: [18, 80], retirementAge: [40, 90],
  currentSavings: [0, 10000000], monthlyContribution: [0, 20000],
  annualReturnPct: [-5, 15], annualIncreasePct: [0, 10],
  employerMatchPct: [0, 100], goalAmount: [0, 20000000]
};
const SAMPLE_SCENARIOS = [
  { id: "SCN-1001", name: "Sample: steady saver", input: { currentAge: 32, retirementAge: 65, currentSavings: 25000, monthlyContribution: 600, annualReturnPct: 6, annualIncreasePct: 2, employerMatchPct: 50, goalAmount: 1000000 } },
  { id: "SCN-1002", name: "Sample: late start, higher saving", input: { currentAge: 45, retirementAge: 67, currentSavings: 80000, monthlyContribution: 1200, annualReturnPct: 5, annualIncreasePct: 3, employerMatchPct: 25, goalAmount: 1000000 } },
  { id: "SCN-1003", name: "Sample: early start, small steps", input: { currentAge: 24, retirementAge: 65, currentSavings: 3000, monthlyContribution: 250, annualReturnPct: 7, annualIncreasePct: 2, employerMatchPct: 50, goalAmount: 750000 } }
];
let nextId = 1004;
const scenarios = SAMPLE_SCENARIOS.map(s => ({ ...s, input: { ...s.input } }));

function validateInput(input = {}) {
  const errors = {}; const value = {};
  for (const [field, [min, max]] of Object.entries(LIMITS)) {
    const n = Number(input[field]);
    if (input[field] === "" || input[field] === undefined || !Number.isFinite(n)) errors[field] = "Enter a number.";
    else if (n < min || n > max) errors[field] = `Must be between ${min} and ${max}.`;
    else value[field] = n;
  }
  if (!errors.currentAge && !errors.retirementAge && value.retirementAge <= value.currentAge)
    errors.retirementAge = "Retirement age must be greater than current age.";
  if (!errors.currentAge && !errors.retirementAge && value.retirementAge - value.currentAge > 60)
    errors.retirementAge = "Projection horizon must be 60 years or fewer.";
  return { ok: Object.keys(errors).length === 0, errors, value };
}

// Monthly compounding: balance grows, then employee + employer-match
// contribution lands. Contribution rises once per year by annualIncreasePct.
function project(input) {
  const v = validateInput(input);
  if (!v.ok) return { ok: false, errors: v.errors };
  const { currentAge, retirementAge, currentSavings, annualReturnPct, annualIncreasePct, employerMatchPct, goalAmount } = v.value;
  const years = retirementAge - currentAge;
  const monthlyRate = annualReturnPct / 100 / 12;
  let balance = currentSavings, employeeTotal = 0, employerTotal = 0;
  let monthly = v.value.monthlyContribution;
  const yearly = [{ age: currentAge, year: 0, balance: round(balance), contributed: round(currentSavings), growth: 0 }];
  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) {
      balance *= (1 + monthlyRate);
      const match = monthly * employerMatchPct / 100;
      balance += monthly + match;
      employeeTotal += monthly; employerTotal += match;
    }
    monthly *= (1 + annualIncreasePct / 100);
    const contributed = currentSavings + employeeTotal + employerTotal;
    yearly.push({ age: currentAge + y, year: y, balance: round(balance), contributed: round(contributed), growth: round(balance - contributed) });
  }
  const contributed = currentSavings + employeeTotal + employerTotal;
  return {
    ok: true, input: v.value, years, yearly,
    finalBalance: round(balance), totalEmployee: round(employeeTotal),
    totalEmployerMatch: round(employerTotal), totalContributed: round(contributed),
    totalGrowth: round(balance - contributed),
    goalAmount, goalMet: goalAmount > 0 ? balance >= goalAmount : null,
    goalProgressPct: goalAmount > 0 ? Math.round(balance / goalAmount * 100) : null,
    requiredMonthlyForGoal: goalAmount > 0 ? requiredMonthly(v.value) : null,
    sampleDataOnly: true, disclaimer: "Hypothetical sample projection only — not financial advice. Returns are assumed constant and are not guaranteed."
  };
}

// Binary search the starting monthly contribution that reaches the goal,
// reusing project() so the solver can never disagree with the projection.
function requiredMonthly(value) {
  const reaches = monthly => {
    const r = project({ ...value, monthlyContribution: monthly, goalAmount: 0 });
    return r.ok && r.finalBalance >= value.goalAmount;
  };
  if (reaches(0)) return 0;
  if (!reaches(LIMITS.monthlyContribution[1])) return null; // unreachable within limits
  let lo = 0, hi = LIMITS.monthlyContribution[1];
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (reaches(mid)) hi = mid; else lo = mid; }
  return Math.ceil(hi);
}

function compareScenarios(input) {
  const v = validateInput(input);
  if (!v.ok) return { ok: false, errors: v.errors };
  const mk = (label, delta) => {
    const rate = Math.max(LIMITS.annualReturnPct[0], Math.min(LIMITS.annualReturnPct[1], v.value.annualReturnPct + delta));
    const r = project({ ...v.value, annualReturnPct: rate, goalAmount: 0 });
    return { label, annualReturnPct: rate, finalBalance: r.finalBalance, totalGrowth: r.totalGrowth };
  };
  return { ok: true, scenarios: [mk("Conservative (-2%)", -2), mk("Base case", 0), mk("Optimistic (+2%)", 2)] };
}

function saveScenario(name, input) {
  const clean = String(name || "").trim();
  const v = validateInput(input);
  const errors = { ...v.errors };
  if (clean.length < 3 || clean.length > 60) errors.name = "Name the scenario (3-60 characters).";
  if (Object.keys(errors).length) return { ok: false, errors };
  const scenario = { id: `SCN-${nextId++}`, name: clean, input: v.value };
  scenarios.unshift(scenario);
  return { ok: true, scenario, projection: project(v.value) };
}
function listScenarios() {
  return scenarios.map(s => ({ ...s, finalBalance: project(s.input).finalBalance }));
}
function round(n) { return Math.round(n * 100) / 100; }
function formatMoney(n) {
  return "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
}
module.exports = { LIMITS, scenarios, validateInput, project, requiredMonthly, compareScenarios, saveScenario, listScenarios, formatMoney };
