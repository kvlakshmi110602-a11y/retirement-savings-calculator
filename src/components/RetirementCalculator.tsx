import { useEffect, useState } from "react";
import type { Projection, RetirementInput, ScenarioResult } from "../types";

const money = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
const FIELDS: Array<[keyof RetirementInput, string]> = [
  ["currentAge", "Current age"], ["retirementAge", "Retirement age"],
  ["currentSavings", "Current savings ($)"], ["monthlyContribution", "Monthly contribution ($)"],
  ["annualReturnPct", "Assumed annual return (%)"], ["annualIncreasePct", "Yearly contribution increase (%)"],
  ["employerMatchPct", "Employer match (% of yours)"], ["goalAmount", "Savings goal ($, 0 = none)"]
];

// Accessible retirement calculator: labelled inputs, alert error summary,
// live-region result, and a data table so chart values are never color-only.
// Hypothetical sample projection only — not financial advice.
export default function RetirementCalculator() {
  const [form, setForm] = useState<RetirementInput>({
    currentAge: 32, retirementAge: 65, currentSavings: 25000, monthlyContribution: 600,
    annualReturnPct: 6, annualIncreasePct: 2, employerMatchPct: 50, goalAmount: 1000000
  });
  const [result, setResult] = useState<Projection | null>(null);
  const [scenarios, setScenarios] = useState<ScenarioResult[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function calculate() {
    const res = await fetch("/api/projections", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const data = await res.json();
    if (!res.ok) { setErrors(data.errors || {}); return; }
    setErrors({}); setResult(data);
  }
  async function compare() {
    const res = await fetch("/api/projections/compare", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const data = await res.json();
    if (!res.ok) { setErrors(data.errors || {}); return; }
    setErrors({}); setScenarios(data.scenarios);
  }
  useEffect(() => { calculate(); }, []);

  const shown = result?.yearly.filter((_, i) => i % 5 === 0 || i === result.yearly.length - 1) ?? [];
  return (
    <main>
      <h1>Retirement Savings Calculator</h1>
      <p>Sample data only — hypothetical projection, not financial advice.</p>
      {Object.keys(errors).length > 0 && (
        <div role="alert" tabIndex={-1}><h2>Please fix:</h2>
          <ul>{Object.entries(errors).map(([k, m]) => <li key={k}>{k}: {m}</li>)}</ul></div>
      )}
      <form onSubmit={e => { e.preventDefault(); calculate(); }}>
        {FIELDS.map(([key, label]) => (
          <label key={key}>{label}
            <input type="number" value={form[key]}
              onChange={e => setForm({ ...form, [key]: Number(e.target.value) })} />
          </label>
        ))}
        <button type="submit">Calculate projection</button>
        <button type="button" onClick={compare}>Compare return scenarios</button>
      </form>
      {result && (
        <section aria-label="Projection">
          <p aria-live="polite">
            At age {result.input.retirementAge}: <strong>{money(result.finalBalance)}</strong> —
            you contribute {money(result.totalEmployee)}, employer match {money(result.totalEmployerMatch)},
            growth {money(result.totalGrowth)}.
            {result.goalAmount > 0 && ` Goal ${money(result.goalAmount)}: ${result.goalProgressPct}% reached.`}
          </p>
          {scenarios.length > 0 && (
            <ul>{scenarios.map(s => <li key={s.label}>{s.label} at {s.annualReturnPct}%: <strong>{money(s.finalBalance)}</strong></li>)}</ul>
          )}
          <table>
            <caption>Year-by-year projection (every 5 years plus retirement year)</caption>
            <thead><tr><th>Age</th><th>Balance</th><th>Contributed</th><th>Growth</th></tr></thead>
            <tbody>{shown.map(y => (
              <tr key={y.age}><td>{y.age}</td><td>{money(y.balance)}</td><td>{money(y.contributed)}</td><td>{money(y.growth)}</td></tr>
            ))}</tbody>
          </table>
        </section>
      )}
    </main>
  );
}
