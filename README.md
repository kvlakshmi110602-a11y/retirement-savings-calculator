# Retirement Savings Calculator

An accessible, full-stack sample project by **Venkata Lakshmi Kothapalli** (Full Stack Developer) that projects retirement savings with monthly compounding — with **fictional sample data only**. It is a hypothetical illustration, **not financial advice**: assumed returns are constant and not guaranteed. No real customer, employer, or proprietary data.

![Architecture diagram](docs/architecture.svg)

## Features
- Inputs: current/retirement age, current savings, monthly contribution, assumed annual return, yearly contribution increase, employer match %, and an optional savings goal — all range-validated on the server (`422` with per-field errors)
- Monthly compounding engine: balance grows each month, then employee + employer-match contributions land; contributions rise once a year
- Breakdown of the final balance into your contributions, employer match, and investment growth
- Stacked bar chart (contributed vs growth by age) with every value repeated in a data table — never color-only
- Goal check: progress % toward the goal plus a **required-monthly solver** (binary search reusing the same projection function, so the answer can never disagree with the chart)
- Return-scenario comparison: conservative (-2%), base, and optimistic (+2%)
- Saved sample scenarios via the API, each returned with its projected balance
- Accessible UI (WCAG): every field labelled, `role="alert"` error summary, live-region result, visible focus

Example (defaults): age 32 → 65, $25,000 saved, $600/month rising 2%/year, 50% employer match, 6% assumed return → **$1,587,944** at 65 ($332,003 from you, $166,002 match, $1,064,939 growth); $350/month would reach a $1,000,000 goal under the same assumptions.

## Tech stack
React.js, TypeScript, JavaScript (ES6+), HTML5, CSS3, Node.js (built-in `http` REST API), REST APIs, WCAG accessibility. Tests use Node's built-in test runner; the same logic is structured for Jest / React Testing Library in a larger app.

## Architecture / flowchart
```mermaid
flowchart LR
  A[Calculator UI<br/>React + TypeScript] -->|POST /api/projections| B[Validation<br/>ranges · age order]
  B -->|422 field errors| A
  B --> C[Projection engine<br/>monthly compounding<br/>match + yearly raises]
  C --> D[Chart + data table<br/>contributed vs growth]
  C --> E[Goal solver<br/>binary search]
  C --> F[Scenarios<br/>-2% · base · +2%]
```

## Run it (zero install)
```bash
node server/server.js
# open http://localhost:3007
```
The Node server serves a demo page (`public/index.html`) plus the API, so it runs with no dependencies. The React/TypeScript source for the same calculator lives in `src/` (`App.tsx`, `components/RetirementCalculator.tsx`, `types.ts`).

Try it: calculate with the defaults, then set the employer match to 0 and recalculate to see the match's effect; use **Compare return scenarios**; finally raise the goal to $2,000,000 and read the required monthly amount.

## API
- `GET /api/meta` — input limits and disclaimer
- `POST /api/projections` — projection with yearly series, breakdown, goal progress, required monthly → `200` or `422 { ok: false, errors }`
- `POST /api/projections/compare` — conservative/base/optimistic return scenarios
- `GET /api/scenarios` — saved sample scenarios with projected balances
- `POST /api/scenarios` — `{ name, input }` → `201 { ok, scenario, projection }` or `422`
- `GET /api/health` — `{ status: "ok", sampleDataOnly: true }`

## Tests
```bash
npm test   # node --test tests/retirement.test.js
```
11 tests cover validation (age order, ranges, non-numeric), the zero-return identity (balance = contributions), employer-match math, yearly-series shape and growth identity, contribution increases, goal-solver agreement with the projection, scenario ordering, scenario saving, and money formatting.

## What this demonstrates
A single shared calculation core (`lib/retirement.js`) used by the API, the solver, and the tests; turning a financial formula into an explainable breakdown (contributed vs growth); inverse-problem solving by binary search over the forward model; and accessible data visualization with a table equivalent — the core patterns behind retirement-planning tools in insurance/finance.
