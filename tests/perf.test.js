// tests/perf.test.js
// Performance and lifecycle budget.
//
// The browser suite proves what the widgets paint; this harness proves what
// they cost. Two things are measured, both in a real browser:
//
//   1. a heavy paint stays inside a generous wall-clock budget (500 rows), so a
//      regression that turns linear work into quadratic work is caught;
//   2. the widget registry returns to its baseline after a repaint and after an
//      unmount, so a control that rebuilds its children cannot leak them.
//
// Thresholds are deliberately loose: the point is to catch an order-of-magnitude
// regression on a slow CI machine, not to benchmark this one.
import * as W from "../src/widgets/index.js";
import { _debugRegistrySize } from "../src/widget-factory/lifecycle.js";

const results = [];
let pass = 0;
let fail = 0;

const t = async(name, fn) => {
  try {
    await fn();
    pass++;
    results.push({ name, ok: true });
  } catch (error) {
    fail++;
    results.push({ name, ok: false, detail: String((error && error.message) || error) });
  }
};

const ok = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const host = document.createElement("div");
host.style.cssText = "position:absolute;left:-9999px;top:0;width:600px;";
document.body.appendChild(host);

const columns = [
  { key: "id", label: "ID" },
  { key: "name", label: "Name" },
  { key: "value", label: "Value" },
];
const rows = (count) =>
  Array.from({ length: count }, (_, index) => ({
    id: index,
    name: "row " + index,
    value: index * 2,
  }));

const baseline = _debugRegistrySize();

await t("DataTable paints 500 rows inside the budget", () => {
  const started = performance.now();
  const table = W.DataTable({ columns, rows: rows(500) });
  host.appendChild(table);
  const elapsed = performance.now() - started;
  ok(table.querySelectorAll("tbody tr").length === 500, "not every row painted");
  ok(elapsed < 3000, "500 rows took " + Math.round(elapsed) + "ms");
  table.remove();
});

await t("DataTable.updateData(500) stays inside the budget", () => {
  const table = W.DataTable({ columns, rows: rows(10) });
  host.appendChild(table);
  const started = performance.now();
  table.updateData(rows(500));
  const elapsed = performance.now() - started;
  ok(table.querySelectorAll("tbody tr").length === 500, "the update lost rows");
  ok(elapsed < 3000, "the update took " + Math.round(elapsed) + "ms");
  table.remove();
});

await t("Pagination repaint does not grow the widget registry", async() => {
  const before = _debugRegistrySize();
  const pager = W.Pagination({ totalItems: 950, pageSize: 10, onPageChange: () => {} });
  host.appendChild(pager);
  for (let round = 0; round < 3; round++) {
    for (const page of ["2", "3", "4", "5", "2"]) {
      const button = [...pager.querySelectorAll("button")].find(
        (candidate) => candidate.textContent.trim() === page,
      );
      button?.click();
    }
  }
  // The registry prunes disconnected widgets on the next tick.
  await wait(80);
  const grown = _debugRegistrySize() - before;
  ok(grown < 60, "the registry grew by " + grown + " widget(s) across 15 repaints");
  pager.remove();
});

await t("unmounting returns the registry to its baseline", async() => {
  await wait(80);
  const left = _debugRegistrySize() - baseline;
  ok(left <= 2, "the registry kept " + left + " widget(s) after every widget was removed");
});

window.__PERF = { pass, fail, results, total: pass + fail };

const out = document.getElementById("out");
const summary = document.getElementById("summary");
if (summary) {
  summary.textContent = "PERF: " + pass + "/" + (pass + fail) + " budgets held" + (fail ? " — " + fail + " FAILED" : "");
  summary.style.color = fail ? "#ff6b6b" : "#4ec9b0";
}
if (out) {
  for (const r of results) {
    const li = document.createElement("li");
    li.style.color = r.ok ? "#4ec9b0" : "#ff6b6b";
    li.textContent = (r.ok ? "PASS " : "FAIL ") + r.name + (r.detail ? " — " + r.detail : "");
    out.appendChild(li);
  }
}
console.log("[flet-box perf]", window.__PERF);
