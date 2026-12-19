const test = require("node:test"); const assert = require("node:assert/strict");
const { validateInput, project, compareScenarios, saveScenario, listScenarios, formatMoney } = require("../lib/retirement");
const valid = { currentAge: 32, retirementAge: 65, currentSavings: 25000, monthlyContribution: 600, annualReturnPct: 6, annualIncreasePct: 2, employerMatchPct: 50, goalAmount: 1000000 };

test("accepts a valid sample input", () => { assert.equal(validateInput(valid).ok, true); });
test("rejects retirement age at or before current age", () => {
  assert.ok(validateInput({ ...valid, retirementAge: 32 }).errors.retirementAge);
  assert.ok(validateInput({ ...valid, retirementAge: 30 }).errors.retirementAge);
});
test("rejects out-of-range and non-numeric fields", () => {
  const r = validateInput({ ...valid, monthlyContribution: -5, annualReturnPct: "high", currentAge: 12 });
  assert.ok(r.errors.monthlyContribution); assert.ok(r.errors.annualReturnPct); assert.ok(r.errors.currentAge);
});
test("zero return: final balance equals contributions exactly", () => {
  const r = project({ ...valid, currentAge: 60, retirementAge: 65, currentSavings: 10000, monthlyContribution: 100, annualReturnPct: 0, annualIncreasePct: 0, employerMatchPct: 0, goalAmount: 0 });
  assert.equal(r.finalBalance, 10000 + 100 * 12 * 5);
  assert.equal(r.totalGrowth, 0);
});
test("employer match adds on top of employee contributions", () => {
  const base = { ...valid, annualReturnPct: 0, annualIncreasePct: 0, goalAmount: 0 };
  const noMatch = project({ ...base, employerMatchPct: 0 });
  const match = project({ ...base, employerMatchPct: 50 });
  assert.equal(match.totalEmployerMatch, Math.round(noMatch.totalEmployee * 0.5 * 100) / 100);
  assert.ok(match.finalBalance > noMatch.finalBalance);
});
test("yearly series spans the horizon and growth is balance minus contributed", () => {
  const r = project(valid);
  assert.equal(r.yearly.length, 34); // age 32..65 inclusive
  const last = r.yearly[r.yearly.length - 1];
  assert.equal(last.age, 65);
  assert.ok(Math.abs(last.growth - (last.balance - last.contributed)) < 0.02);
  assert.ok(r.finalBalance > r.totalContributed); // positive return compounds
});
test("contribution increases raise the outcome vs flat contributions", () => {
  const flat = project({ ...valid, annualIncreasePct: 0 });
  const rising = project({ ...valid, annualIncreasePct: 3 });
  assert.ok(rising.finalBalance > flat.finalBalance);
});
test("goal progress and required monthly solver agree with the projection", () => {
  const r = project(valid);
  assert.equal(r.goalProgressPct, Math.round(r.finalBalance / valid.goalAmount * 100));
  assert.ok(r.requiredMonthlyForGoal > 0);
  const check = project({ ...valid, monthlyContribution: r.requiredMonthlyForGoal });
  assert.ok(check.finalBalance >= valid.goalAmount);
  const under = project({ ...valid, monthlyContribution: Math.max(0, r.requiredMonthlyForGoal - 25) });
  assert.ok(under.finalBalance < valid.goalAmount + 20000); // near the threshold, not wildly over
});
test("scenario comparison orders conservative < base < optimistic", () => {
  const r = compareScenarios(valid);
  assert.equal(r.ok, true);
  assert.ok(r.scenarios[0].finalBalance < r.scenarios[1].finalBalance);
  assert.ok(r.scenarios[1].finalBalance < r.scenarios[2].finalBalance);
  assert.equal(r.scenarios[1].annualReturnPct, valid.annualReturnPct);
});
test("saveScenario validates name/input and lists with a projection", () => {
  const before = listScenarios().length;
  assert.equal(saveScenario("x", valid).ok, false);
  assert.equal(listScenarios().length, before);
  const saved = saveScenario("Sample: test plan", valid);
  assert.equal(saved.ok, true); assert.match(saved.scenario.id, /^SCN-\d+$/);
  assert.ok(listScenarios()[0].finalBalance > 0);
});
test("formatMoney renders whole dollars", () => {
  assert.equal(formatMoney(1234567.89), "$1,234,568");
  assert.equal(formatMoney(0), "$0");
});
