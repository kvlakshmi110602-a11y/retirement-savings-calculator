// Zero-dependency Node.js REST API + static demo server.
const http = require("http"); const fs = require("fs"); const path = require("path");
const { LIMITS, project, compareScenarios, saveScenario, listScenarios } = require("../lib/retirement");
const PORT = process.env.PORT || 3007;
const sendJson = (res, s, b) => { res.writeHead(s, { "Content-Type": "application/json" }); res.end(JSON.stringify(b)); };
function readJson(req, res, handler) { let body = ""; req.on("data", c => { body += c; if (body.length > 10000) req.destroy(); }); req.on("end", () => { let d; try { d = JSON.parse(body || "{}"); } catch { return sendJson(res, 400, { error: "Invalid JSON." }); } handler(d); }); }
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/" && req.method === "GET") { res.writeHead(200, { "Content-Type": "text/html" }); return res.end(fs.readFileSync(path.join(__dirname, "..", "public", "index.html"))); }
  if (url.pathname === "/api/health") return sendJson(res, 200, { status: "ok", sampleDataOnly: true });
  if (url.pathname === "/api/meta" && req.method === "GET") return sendJson(res, 200, { limits: LIMITS, sampleDataOnly: true, disclaimer: "Hypothetical sample projection only — not financial advice." });
  if (url.pathname === "/api/projections" && req.method === "POST") return readJson(req, res, d => { const r = project(d); sendJson(res, r.ok ? 200 : 422, r); });
  if (url.pathname === "/api/projections/compare" && req.method === "POST") return readJson(req, res, d => { const r = compareScenarios(d); sendJson(res, r.ok ? 200 : 422, r); });
  if (url.pathname === "/api/scenarios" && req.method === "GET") return sendJson(res, 200, { scenarios: listScenarios(), sampleDataOnly: true });
  if (url.pathname === "/api/scenarios" && req.method === "POST") return readJson(req, res, d => { const r = saveScenario(d.name, d.input || d); sendJson(res, r.ok ? 201 : 422, r); });
  sendJson(res, 404, { error: "Not found." });
});
if (require.main === module) server.listen(PORT, () => console.log(`Retirement Savings Calculator at http://localhost:${PORT}`));
module.exports = server;
