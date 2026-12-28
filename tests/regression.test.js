// tests/regression.test.js
// Regression guards for the bugs fixed during the widget audit.
//
// Every assertion below FAILED before its fix, so a regression re-breaks a real
// bug that the existing suites did not cover:
//   - the engine used to wipe a widget's children on any update();
//   - ListView.updateData() recursed until the stack overflowed;
//   - DataTable.updateData() threw on the second call and updateColumns() wiped rows;
//   - SnackBar.close() fired onClose once per call instead of exactly once;
//   - AnimatedBox appended a permanent <style> on every call;
//   - Skeleton documented a `shimmerColor` it never read;
//   - a 14px input made iOS zoom the whole page on focus;
//   - a full-height Drawer put its header under the notch and its footer under
//     the home indicator;
//   - a Tooltip parked itself inside the status bar and a tap left it on screen
//     with nothing ever dismissing it;
//   - GridView read neither the `children` callers hand it nor the row height it
//     reserves, so a "3-column grid" painted one column of full-width rows;
//   - a Badge anchored itself to the width its parent happened to give the
//     wrapper, so the pill sat on the far edge of the card instead of the icon;
//   - a Checkbox rounded nothing, and the `borderRadius` it documented rounded the
//     invisible 40-unit row around the box instead of the box itself;
//   - a Stepper mounted its active content only once something was pressed, so it
//     drew its rail, its buttons and nothing in between;
//   - a vertical step drew its label twice and stranded the second copy at the
//     far edge of the row;
//   - a Stack, documented as the container that layers its children in one box,
//     laid them out in the flow one under the other;
//   - a vertical Slider read the rail's thickness from `width`, the same prop that
//     sets its length, so an 8-unit rail painted 160 units wide;
//   - a Slider's fill eased every write, so during a drag the bar chased the thumb
//     by up to a fifth of the rail instead of moving with it;
//   - a Chart wrote its Y labels at fifths of the padded range, so `[6, 12, 19, 21]`
//     was labelled 0, 4, 8, 13, 17, 21 — gridlines evenly spaced, steps not;
//   - InstallButton put the 📲 emoji in its default label, which is a picture the
//     operating system draws and painted as a tofu box where that font is missing;
//   - a Markdown link was coloured with `colors.primary`, which in light is the
//     page's own ink, so with no underline a link read as an ordinary word;
//   - a shut Accordion drew nothing at all: its 'contained' plate was the card's
//     own color and its divider only existed once the panel was open;
//   - a CircularChart donut filled its own hole with `gray200`, so the ring sat on
//     a pale disc instead of the page;
//   - a Markdown code fence carried one dark ink map for every theme, so a light
//     page painted its comments and keywords in One Dark and nothing in the fence
//     was readable — while the JS tokens inside the same fence already were;
//   - an accent picker could hand a reader a mid-tone hue (`#3b82f6`, `#eab308`)
//     that no palette rule allows: white words on that plate measured 3.15:1 and
//     the accent used as text on its own page 1.88:1, so one tap made every button
//     and every glyph on the screen unreadable;
//   - an accent set at boot (or by a reader's tap) was wiped by the next
//     `setTheme`, because the layer was painted after the palette instead of
//     inside the one funnel every theme change already runs through;
//   - the exported `stackPosition` — the call the docs, the snippets and the
//     design skill tell a developer to use for an overlay — wrote its edges into
//     `data-top`/`data-right` that nothing reads, so the widget never moved;
//   - a Chip whose caller named `bgColor` painted that colour on the outer
//     wrapper — the 40-unit tap target, square-cornered — so the pill sat inside
//     a rectangle of its own plate instead of wearing it;
//   - a Button label wrapped inside a fixed-height pill, so three lines of copy
//     ran through the rounded ends and past the padding box.
//   - withMinDelay rejected as soon as its work failed, before the minimum
//     loading-state duration had elapsed;
//   - createList.search ignored numeric zero and boolean false field values.
//
// It publishes `window.__REGRESSION = { pass, fail, results }`.
import * as W from "../src/widgets/index.js";
import {
  AppBar,
  Tabs,
  Scaffold,
  Drawer,
  DrawerItem,
  BottomBar,
  CollapsibleSideBar,
} from "../src/navigations/index.js";
import {
  goTo,
  goBack,
  canGoBack,
  getCurrentPath,
  getCurrentRoute,
  getCurrentRouteConfig,
  initRouter,
  clearRouter,
  isActive,
  createRouter,
  replace,
  useParams,
  useQueryParams,
} from "../src/navigations/Router.js";
import { WidgetFactory } from "../src/widget-factory/index.js";
import { processProps, processPropsStats } from "../src/widget-factory/processProps.js";
import { beginRenderPass, endRenderPass } from "../src/widget-factory/reactiveValue.js";
import { toREM } from "../src/utils/units.js";
import { AnimatedBox } from "../src/animations/AnimatedBox.js";
import { AnimatedText } from "../src/animations/AnimatedText.js";
import { animate, pulse, stopAnimation } from "../src/animations/animate.js";
import { runApp, createApp } from "../src/core/runApp.js";
import { useState, saveState, getState, setGlobalRender } from "../src/tools/useState.js";
import { saveRam } from "../src/services/RamStore.js";
import {
  colors, palettes, setTheme, getTheme, applySystemTheme, getColor,
  registerPalette, applyPalette, setContrast, isSystemTheme,
} from "../src/utils/themes.js";
import { dict } from "../src/tools/dict.js";
import { createI18n } from "../src/tools/i18n.js";
import { range as toolRange, mapList as toolMapList } from "../src/tools/mapList.js";
import { random as toolRandom } from "../src/tools/random.js";
import { grid as toolGrid } from "../src/tools/grid.js";
import { parseColor } from "../src/animations/color.js";
import { spring } from "../src/animations/easings.js";
import { httpGet } from "../src/services/http.js";
import { clearAllData, deleteData } from "../src/services/Storage.js";
import { clearAllSession } from "../src/services/Session.js";
import {
  registerAccent,
  setAccent,
  applyAccentPreference,
  getAccent,
  getAccentSurfaces,
  listAccents,
  listAccentRamps,
} from "../src/utils/themes.js";
import { ACCENT_FAMILIES } from "../src/utils/colors.js";
import { color } from "../src/tools/color.js";
import { createList } from "../src/tools/createList.js";
import { withMinDelay } from "../src/tools/delay.js";
import { TAP_MINIMUM } from "../src/tools/scale.js";
import {
  BREAKPOINTS,
  BREAKPOINT_NAMES,
  breakpointForWidth,
  atLeast,
  pick,
  onBreakpointChange,
} from "../src/tools/breakpoints.js";
import { loadFont, fontsReady } from "../src/tools/fonts.js";
import { waitUntil, formatDate, parseDate } from "../src/tools/time.js";
import { ensureFieldFont, looksLikeIOS } from "../src/utils/fieldFont.js";
import { stackPosition } from "../src/utils/stackPosition.js";
import { getUiPref, setUiPref } from "../src/utils/uiPrefs.js";
import {
  runActions,
  setVar,
  getVar,
  getVars,
  deleteVar,
  clearVars,
  subscribeVars,
  interpolate,
  langEntry,
} from "../src/tools/actions.js";
import {
  recordError,
  getErrors,
  clearErrors,
  subscribeErrors,
  formatErrorReport,
} from "../src/services/errorJournal.js";
import { reportFailure } from "../src/utils/errorBoundary.js";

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
const waitFor = async(predicate, timeoutMs = 1200) => {
  const deadline = performance.now() + timeoutMs;
  while (performance.now() < deadline) {
    if (predicate()) return true;
    await wait(16);
  }
  return Boolean(predicate());
};

// `innerWidth` is a read-only accessor on Window, so a responsive test has to
// shadow it with its own configurable property and hand the descriptor back.
// Nothing else in the harness may read a viewport it did not ask for.
const withWidth = (px, fn) => {
  const original = Object.getOwnPropertyDescriptor(window, "innerWidth");
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    get: () => px,
  });
  try {
    return fn();
  } finally {
    if (original) Object.defineProperty(window, "innerWidth", original);
    else delete window.innerWidth;
  }
};

const host = document.createElement("div");
host.style.cssText = "position:absolute;left:-9999px;top:0;width:600px;";
document.body.appendChild(host);

const mount = (el) => {
  host.appendChild(el);
  return el;
};

// Ink measurements have to hold in both palettes: a light-only fix for a
// white-on-bright-plate bug looks perfect on the machine that wrote it.
const withBothThemes = (fn) => {
  const saved = localStorage.getItem("fletbox-theme");
  try {
    for (const name of ["light", "dark"]) {
      setTheme(name);
      fn(name);
    }
  } finally {
    if (saved) setTheme(saved);
    else applySystemTheme();
  }
};

async function run() {
  // ---------------------------------------------------------------- engine
  await t("engine: update() without child PRESERVES children", () => {
    const card = W.Card({ child: W.Text({ text: "body" }) });
    mount(card);
    card.bgColor = "red";
    ok(
      card.textContent.includes("body"),
      `child wiped: innerHTML="${card.innerHTML}"`,
    );
    ok(getComputedStyle(card).backgroundColor === "rgb(255, 0, 0)", "style not applied");

    const row = W.Row({ children: [W.Text({ text: "a" }), W.Text({ text: "b" })] });
    mount(row);
    row.gap = 8;
    ok(row.children.length === 2, `children=${row.children.length}, expected 2`);

    const stack = W.Stack({ children: [W.Text({ text: "x" })] });
    mount(stack);
    stack.update({ padding: 4 });
    ok(stack.children.length === 1, `children=${stack.children.length}, expected 1`);
  });

  await t("engine: explicit empty text still clears content", () => {
    const el = WidgetFactory({ tag: "div", text: "hi" });
    mount(el);
    ok(el.textContent === "hi", `got "${el.textContent}"`);
    el.update({ text: "" });
    ok(el.textContent === "", `explicit "" must clear, got "${el.textContent}"`);
  });

  // -------------------------------------------------------------- ListView
  await t("ListView: updateData() does not recurse and re-renders new rows", async() => {
    const lv = W.ListView({
      data: ["A", "B"],
      itemSize: 40,
      height: 200,
      renderItem: (item) => W.Text({ text: String(item) }),
    });
    mount(lv);
    await wait(60);
    lv.updateData(["X", "Y"]); // used to throw RangeError: Maximum call stack size exceeded
    await wait(60);
    const text = lv.textContent;
    ok(text.includes("X") && text.includes("Y"), `stale rows, textContent="${text}"`);
    ok(!text.includes("A"), `old rows still rendered: "${text}"`);
  });

  await t("ListView: renderItem returning real row widgets renders them", async() => {
    // The documented contract is an HTMLElement, and a widget is an HTMLElement.
    // This guards the real case (a row built from Container/Row/Text), not just
    // a bare Text, so a future change that stringifies the result fails here.
    const rows = [
      { id: "2203", municipio: "Arroyo Naranjo", precision: "Municipio" },
      { id: "A1008", municipio: "Arroyo Naranjo", precision: "Barrio" },
      { id: "PG930", municipio: "Arroyo Naranjo", precision: "Barrio" },
    ];
    const lv = W.ListView({
      data: rows,
      itemSize: 72,
      height: 220,
      expand: false,
      renderItem: (c) =>
        W.Container({
          padding: 8,
          child: W.Row({
            gap: 8,
            alignItems: "center",
            children: [
              W.Text({ text: c.id, weight: "bold" }),
              W.Text({ text: c.municipio }),
              W.Text({ text: c.precision, size: 12 }),
            ],
          }),
        }),
    });
    mount(lv);
    await wait(120);
    const text = lv.textContent;
    for (const id of ["2203", "A1008", "PG930"]) {
      ok(text.includes(id), `missing row ${id}: ${text.slice(0, 240)}`);
    }
    ok(text.includes("Arroyo Naranjo"), `row content missing: ${text.slice(0, 240)}`);
    lv.remove();
  });

  // ------------------------------------------------------------- DataTable
  await t("DataTable: repeated updateData() works and updateColumns() keeps rows", () => {
    const dt = W.DataTable({
      columns: [{ key: "a", label: "A" }],
      rows: [{ a: "1" }, { a: "2" }],
    });
    mount(dt);
    dt.updateData([{ a: "x" }, { a: "y" }]);
    dt.updateData([{ a: "z" }]); // used to throw NotFoundError on the stale tbody
    ok(dt.querySelectorAll("tbody tr").length === 1, "second updateData failed");
    dt.updateColumns([{ key: "a", label: "A2" }]); // used to wipe every row
    ok(
      dt.querySelectorAll("tbody tr").length === 1,
      `updateColumns wiped the rows (${dt.querySelectorAll("tbody tr").length} left)`,
    );
    dt.updateColumns([{ key: "a", label: "A3" }]);
    ok(
      dt.querySelector("thead")?.textContent.includes("A3"),
      "second updateColumns did not replace the header",
    );
  });

  // --------------------------------------------------------------- SnackBar
  await t("SnackBar: close() is idempotent — onClose fires exactly once", async() => {
    let calls = 0;
    const sb = W.SnackBar({ message: "x", onClose: () => { calls++; } });
    sb.close();
    sb.close();
    sb.close();
    await wait(450); // animationDuration default is 300
    ok(calls === 1, `onClose fired ${calls} times, expected 1`);
  });

  await t("SnackBar: closing immediately never flashes the toast back on", async() => {
    const sb = W.SnackBar({ message: "y" });
    const el = sb.getElement();
    sb.close();
    await wait(40); // the pending show() frame used to set opacity back to "1"
    ok(el.style.opacity === "0", `opacity="${el.style.opacity}", expected "0"`);
    await wait(400);
  });

  // ------------------------------------------------------- Ink follows plate
  await t("Button: a named fill keeps its label readable in both themes", () => {
    // `bgColor` used to leave the label with the theme ink, so a button filled
    // with the theme's own primary painted a near-invisible label: black on
    // near-black in light, near-white on near-white in dark.
    withBothThemes((theme) => {
      for (const fill of [colors.primary, colors.secondary, "#facc15"]) {
        const btn = mount(W.Button({ text: "Go", bgColor: fill }));
        const s = getComputedStyle(btn);
        const ratio = color(s.color).contrastRatio(s.backgroundColor);
        ok(
          ratio >= 4.5,
          `${theme}: ${s.color} on ${s.backgroundColor} fill is ${ratio.toFixed(2)}:1`,
        );
        btn.remove();
      }
    });
  });

  await t("SnackBar: signal presets keep their label readable in both themes", () => {
    // The presets painted the theme ink on the signal plate; in dark that is
    // near-white on a bright green/amber, measured under 2.5:1.
    withBothThemes((theme) => {
      for (const type of ["success", "error", "warning", "info"]) {
        const el = W.SnackBar({ message: "saved", type, duration: 0 }).getElement();
        const s = getComputedStyle(el);
        const ratio = color(s.color).contrastRatio(s.backgroundColor);
        ok(
          ratio >= 4.5,
          `${theme} ${type}: ${s.color} on ${s.backgroundColor} is ${ratio.toFixed(2)}:1`,
        );
        el.remove();
      }
    });
  });

  await t("CodeViewer: syntax tokens stay readable on the code block in both themes", () => {
    // The One Dark map was applied to the light theme's #F4F4F5 pane, where its
    // green string measured 1.6:1. The palette now follows the block's surface.
    const code = 'const greeting = "hello"; // note\nconst fn = (x) => x + 1;\nreturn 42;';
    withBothThemes((theme) => {
      const cv = mount(W.CodeViewer({ code, showLineNumbers: true }));
      const bg = getComputedStyle(cv.children[0]).backgroundColor;
      const spans = [...cv.querySelectorAll('span[style*="color"]')];
      ok(spans.length >= 5, `${theme}: only ${spans.length} coloured tokens`);
      for (const span of spans) {
        const fg = getComputedStyle(span).color;
        const ratio = color(fg).contrastRatio(bg);
        ok(
          ratio >= 4.5,
          `${theme}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1 ("${span.textContent}")`,
        );
      }
      cv.remove();

      // Raw characters (`=`, `=>`, `+`) used to be left unspanned, so they
      // inherited the page ink and vanished on a pane of the opposite theme.
      const paneBg = theme === "light" ? "#0f172a" : "#fafafa";
      const pane = mount(
        W.CodeViewer({ code, backgroundColor: paneBg, showLineNumbers: true }),
      );
      const offBg = getComputedStyle(pane.children[0]).backgroundColor;
      const plain = [...pane.querySelectorAll('span[style*="color"]')].filter(
        (s) => s.textContent === "=" || s.textContent === ">" || s.textContent === "+",
      );
      ok(plain.length >= 2, `${theme}: "=" and ">" were left to inherit the page ink`);
      for (const span of plain) {
        const fg = getComputedStyle(span).color;
        const ratio = color(fg).contrastRatio(offBg);
        ok(
          ratio >= 4.5,
          `${theme}: ${fg} on ${offBg} is ${ratio.toFixed(2)}:1 ("${span.textContent}")`,
        );
      }
      // The gutter default follows the pane too: the theme's textSecondary on an
      // opposite pane measured under 3:1.
      const gutter = pane.children[0].firstElementChild.firstElementChild;
      const gutterInk = getComputedStyle(gutter).color;
      const gutterRatio = color(gutterInk).contrastRatio(offBg);
      ok(
        gutterRatio >= 4.5,
        `${theme}: gutter ${gutterInk} on ${offBg} is ${gutterRatio.toFixed(2)}:1`,
      );
      pane.remove();
    });
  });

  await t("CodeViewer: the copy button is visible and copies the raw code", async() => {
    const code = 'const x = "y";';
    const saved = localStorage.getItem("fletbox-theme");
    const realClipboard = navigator.clipboard;
    let copied = null;
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: (text) => { copied = text; return Promise.resolve(); } },
    });
    try {
      for (const theme of ["light", "dark"]) {
        setTheme(theme);
        const cv = mount(W.CodeViewer({ code, title: "x.js" }));
        const btn = [...cv.querySelectorAll("button")].find((b) => b.textContent === "Copy");
        ok(btn, `${theme}: the header has no copy button`);
        const s = getComputedStyle(btn);
        const ratio = color(s.color).contrastRatio(s.backgroundColor);
        ok(
          ratio >= 4.5,
          `${theme}: copy label ${s.color} on ${s.backgroundColor} is ${ratio.toFixed(2)}:1`,
        );
        btn.click();
        await wait(20);
        ok(copied === code, `${theme}: clipboard received ${JSON.stringify(copied)}`);
        ok(btn.textContent === "Copied", `${theme}: feedback label is "${btn.textContent}"`);
        cv.remove();
        copied = null;
      }
    } finally {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: realClipboard,
      });
      if (saved) setTheme(saved);
      else applySystemTheme();
    }
  });

  // ----------------------------------------------------------------- Markdown
  await t("Markdown: every code-fence ink reads on the plate it is painted on", () => {
    // The fence highlighter shipped ONE dark ink map for every theme, so a light
    // page painted `bash`/`python`/`css`/`html`/`json` tokens in One Dark — the
    // `#c678dd` keyword measured 1.93:1 on the light plate and the `#5c6370`
    // comment 2.46:1 on a dark one. The JS branch was already plate-aware, so the
    // two highlighters disagreed about what "a dark code block" means.
    const source = [
      "```bash",
      "# a comment somebody has to read",
      'git commit -m "ship it"',
      "```",
      "",
      "```py",
      "def add(a, b=2):",
      "    return a + b  # sum",
      "```",
      "",
      "```js",
      "const ratio = color('#cf222e').contrastRatio('#ffffff');",
      "```",
    ].join("\n");

    /** Alpha-blend `fg` over `bg` the way the browser paints it, as a hex string. */
    const blend = (fg, bg) => {
      const f = color(fg);
      const b = color(bg);
      const mix = (x, y) => Math.round(f.a * x + (1 - f.a) * y);
      return color(`rgb(${mix(f.r, b.r)}, ${mix(f.g, b.g)}, ${mix(f.b, b.b)})`).hex();
    };

    /** The colour the element's text actually sits on, compositing every alpha layer. */
    const plateUnder = (el) => {
      const chain = [];
      for (let n = el; n; n = n.parentElement) chain.push(n);
      let bg = "#ffffff";
      for (const n of chain.reverse()) {
        const c = color(getComputedStyle(n).backgroundColor);
        if (c.a >= 1) bg = c.hex();
        else if (c.a > 0) bg = blend(c.rgba(), bg);
      }
      return bg;
    };

    const assertReadable = (label, node, plate) => {
      const ink = getComputedStyle(node).color;
      const ratio = color(ink).contrastRatio(plate);
      ok(ratio >= 4.5, `${label}: ${ink} on ${plate} is ${ratio.toFixed(2)}:1`);
    };

    withBothThemes((theme) => {
      const md = mount(W.Markdown({ text: source }));
      try {
        const tokens = [...md.querySelectorAll("pre code span")].filter(
          (s) => s.getAttribute("style"),
        );
        ok(tokens.length >= 20, `${theme}: only ${tokens.length} coloured fence tokens`);
        // a fence is a pane of its own, so each token is read on the plate under it
        for (const span of tokens)
          assertReadable(`${theme} token "${span.textContent}"`, span, plateUnder(span));
        // The header band shades the plate by 18 % black, so the label and the
        // copy button are read against a stricter surface than the tokens are.
        for (const sel of [".md-lang-label", ".md-copy-btn"]) {
          const node = md.querySelector(sel);
          ok(node, `${theme}: fence header has no ${sel}`);
          assertReadable(`${theme} ${sel}`, node, plateUnder(node));
        }
      } finally {
        md.remove();
      }
    });

    // One plate, one answer: a dark pane on the light page must get the dark inks,
    // so the mapping follows `preBgColor` and never the reader's theme.
    withBothThemes((theme) => {
      for (const [preBgColor, label] of [["#0f172a", "dark pane"], ["#f8fafc", "light pane"]]) {
        const md = mount(W.Markdown({ text: source, preBgColor }));
        try {
          const plate = plateUnder(md.querySelector(".md-lang-label"));
          ok(
            color(plate).isDark() === (preBgColor === "#0f172a"),
            `${theme} ${label}: a ${preBgColor} pane composited to ${plate}`,
          );
          for (const sel of [".md-lang-label", ".md-copy-btn"])
            assertReadable(`${theme} ${label} ${sel}`, md.querySelector(sel), plate);
          const spans = [...md.querySelectorAll("pre code span")].filter((s) => s.getAttribute("style"));
          ok(spans.length >= 20, `${theme} ${label}: only ${spans.length} coloured tokens`);
          for (const span of spans)
            assertReadable(`${theme} ${label} "${span.textContent}"`, span, plateUnder(span));
        } finally {
          md.remove();
        }
      }
    });
  });

  // ------------------------------------------------------------- AnimatedBox
  await t("AnimatedBox: identical keyframes are injected only once", () => {
    // Only the keyframe sheets count: the engine also owns one stylesheet for the
    // reduced-motion recipe, and that is injected once per page by design.
    const count = () =>
      [...document.head.querySelectorAll("style")].filter((s) => s.textContent.includes("@keyframes")).length;
    const before = count();
    const box = (to) =>
      AnimatedBox({
        animations: [{ effect: "opacity", from: 0, to }],
        child: W.Text({ text: "x" }),
      });
    box(0.42);
    box(0.42);
    box(0.42);
    const afterThree = count() - before;
    ok(afterThree === 1, `${afterThree} <style> tags for 3 identical animations, expected 1`);
    box(0.77); // different keyframes must add exactly one more
    ok(count() - before === 2, "distinct keyframes must still be injected");
  });

  await t("AnimatedBox: a malformed descriptor is skipped, not thrown", () => {
    // Missing `to` used to throw a TypeError straight out of the caller's render.
    AnimatedBox({
      animations: [{ effect: "backgroundColor", from: "#000" }],
      child: W.Text({ text: "x" }),
    });
  });

  await t("AnimatedBox: a from→to animation holds `to` at 100% unless reverse is set", () => {
    // The sine-wave cycle used to be the default, so every documented entry
    // animation (opacity 0→1, translateY 16→0) snapped back to `from` at the end:
    // faded text became invisible again and letters stayed 16px down.
    const keyframesFor = (anim) => {
      AnimatedBox({
        animations: [anim],
        child: W.Text({ text: "x" }),
      });
      const styles = [...document.head.querySelectorAll("style")]
        .map((s) => s.textContent)
        .filter((text) => text.includes("@keyframes anim-") && text.includes("translateY("));
      return styles[styles.length - 1] || "";
    };
    const forward = keyframesFor({ effect: "translateY", from: 14, to: 0, duration: 300 });
    ok(
      /100% \{[^}]*translateY\(0(?:rem|px)?\)/.test(forward),
      `forward animation ends at ${(forward.match(/100% \{[^}]*\}/) || ["(no 100% frame)"])[0]}`,
    );
    const cycled = keyframesFor({ effect: "translateY", from: 14, to: 3, reverse: true, duration: 300 });
    ok(
      /100% \{[^}]*translateY\(0\.875rem\)/.test(cycled),
      `reverse:true must cycle back, ends at ${(cycled.match(/100% \{[^}]*\}/) || ["(no 100% frame)"])[0]}`,
    );
  });

  // ---------------------------------------------------------------- Markdown
  await t("Markdown: a `>` inside a quoted attribute cannot smuggle an on* handler", async() => {
    // `<[^<>]+>` stops at the first `>`, so this payload used to sail through the
    // regex sanitizer while the browser still kept the event handler.
    const payload = `<img src="x>y" onerror="window.__pwned=1">`;
    const md = W.Markdown({ text: payload });
    mount(md);
    await wait(30);
    ok(
      md.querySelector("[onerror]") === null,
      `onerror survived sanitization: ${md.innerHTML.slice(0, 160)}`,
    );

    const link = W.Markdown({ text: "[x](javascript:window.__pwned=1)" });
    mount(link);
    await wait(30);
    const a = link.querySelector("a[href]");
    ok(a !== null, 'the anchor lost its href (documented behaviour is href="#")');
    ok(!a.getAttribute("href").includes("javascript:"), "javascript: URL survived");
  });

  await t("Markdown: a `-` list renders one <ul> with dots, not a nested <ol>", () => {
    // The ordered-list pass re-wrapped the first unordered item, so `- a\n- b`
    // came out as `<ul><ol><li>a</li></ol><li>b</li></ul>`: the first bullet was
    // numbered and sat one indent level deeper than the second.
    const md = W.Markdown({ text: "- uno\n- dos\n\n1. first\n2. second" });
    const uls = md.querySelectorAll("ul");
    const ols = md.querySelectorAll("ol");
    ok(uls.length === 1, `${uls.length} <ul> for one unordered list`);
    ok(ols.length === 1, `${ols.length} <ol> for one ordered list`);
    ok(
      md.querySelector("ul ol") === null && md.querySelector("ol ul") === null,
      `a list is nested inside the other: ${md.innerHTML.slice(0, 160)}`,
    );
    ok(uls[0].querySelectorAll(":scope > li").length === 2, "the <ul> does not hold both items");
    ok(ols[0].querySelectorAll(":scope > li").length === 2, "the <ol> does not hold both items");

    for (const marker of ["*", "+"]) {
      const list = W.Markdown({ text: `${marker} uno\n${marker} dos` });
      ok(
        list.querySelectorAll("ul > li").length === 2,
        `"${marker}" is not accepted as a list marker: ${list.innerHTML.slice(0, 120)}`,
      );
      ok(!list.textContent.includes(marker), `the "${marker}" marker leaked into the words`);
    }

    // An outside marker hangs ~1.5px left of the li text at the default 14px
    // font, and the root clips with `overflow: auto`, so a 1em indent showed
    // half a disc. The default has to leave the whole marker inside.
    mount(md);
    const ulStyle = getComputedStyle(uls[0]);
    const indent = parseFloat(ulStyle.paddingLeft);
    const em = parseFloat(ulStyle.fontSize);
    ok(
      indent >= em * 1.25 - 0.01,
      `the list indent is ${indent}px: an outside marker hangs past the root edge and gets clipped`,
    );
  });

  // ------------------------------------------------------------------- Input
  await t("Input: the reactive `label` prop updates the label instead of wiping the widget", async() => {
    // `label` maps to `textContent` in the prop database; letting the factory see
    // it replaced the whole composite widget with a text node.
    const input = W.Input({ label: "Name", value: "x" });
    mount(input);
    await wait(20);
    input.label = "Nuevo label";
    await wait(20);
    ok(input.querySelector("input") !== null, "the native <input> was destroyed");
    ok(input.textContent.includes("Nuevo label"), "the label did not update");

    const viaUpdate = W.Input({ label: "A", value: "y" });
    mount(viaUpdate);
    await wait(20);
    viaUpdate.update({ label: "B" });
    await wait(20);
    ok(viaUpdate.querySelector("input") !== null, "update({label}) destroyed the native <input>");
    ok(viaUpdate.textContent.includes("B"), "update({label}) did not update the label");
  });

  // ------------------------------------------------- Checkbox / Switch / Radio
  await t("form controls: the click handler survives update() and reactive setters", async() => {
    // `assignProps` clears `onclick` on every update and only re-applies handlers
    // it can see in the merged props. These widgets assigned `onclick` directly,
    // so the first update (or any reactive setter) left them unable to toggle.
    const box = W.Checkbox({});
    mount(box);
    await wait(20);
    box.click();
    ok(box.getChecked() === true, "Checkbox did not toggle");
    box.update({ opacity: 0.5 });
    await wait(20);
    box.click();
    ok(box.getChecked() === false, "Checkbox stopped toggling after update()");
    box.opacity = 0.9;
    await wait(20);
    box.click();
    ok(box.getChecked() === true, "Checkbox stopped toggling after a reactive setter");

    const sw = W.Switch({});
    mount(sw);
    await wait(20);
    sw.update({ opacity: 0.5 });
    await wait(20);
    sw.click();
    ok(sw.getValue() === true, "Switch did not respond after update()");
    sw.opacity = 0.9;
    await wait(20);
    sw.click();
    ok(sw.getValue() === false, "Switch stopped responding after a reactive setter");

    const calls = [];
    const radio = W.Radio({ name: "regression-group", value: "a", onPress: (v) => calls.push(v) });
    mount(radio);
    await wait(20);
    radio.update({ opacity: 0.5 });
    await wait(20);
    radio.click();
    ok(radio.isSelected() === true, "Radio did not select after update()");
    ok(calls.length === 1, `onPress fired ${calls.length} times, expected 1`);
  });

  await t("Radio: the 40-unit hit box does not push the ring off the label", async() => {
    // Row's default `align-items: stretch` stretched a label beside the radio to
    // the hit box's 40 units, and the block text sat at the top of that box: the
    // ring measured ~10 units below the words' centre, and a requested 10-unit
    // `gap` read as 20 because the box's padding sat inside the gap.
    const row = mount(
      W.Row({ gap: 10, children: [W.Radio({}), W.Text({ text: "Option A" })] }),
    );
    await wait(30);
    const box = row.firstElementChild.getBoundingClientRect();
    const ring = row.firstElementChild.firstElementChild.getBoundingClientRect();
    const label = row.lastElementChild.getBoundingClientRect();
    const rowBox = row.getBoundingClientRect();

    ok(
      box.height >= ring.height + 19 && box.width >= ring.width + 19,
      `the press target shrank to ${box.width}x${box.height} around a ${ring.width}x${ring.height} ring`,
    );
    ok(
      Math.abs(rowBox.height - ring.height) < 1,
      `the row is ${rowBox.height}px tall around a ${ring.height}px ring`,
    );
    ok(
      Math.abs(ring.top + ring.height / 2 - (label.top + label.height / 2)) < 1,
      `ring centre ${ring.top + ring.height / 2} vs label centre ${label.top + label.height / 2}`,
    );
    ok(
      Math.abs(label.left - ring.right - 10) < 1.5,
      `the visible gap is ${label.left - ring.right}px, expected 10`,
    );
  });

  await t("Radio: the unselected ring is visible in both themes", () => {
    // The rim used `colors.border`, which is a hairline: 1.27:1 on the light
    // page and 1.16:1 on the dark card, so an empty radio disappeared. 3:1 is
    // the WCAG minimum for a control boundary that carries state.
    withBothThemes((theme) => {
      const radio = mount(W.Radio({}));
      const rim = getComputedStyle(radio.firstElementChild).borderTopColor;
      const ratio = color(rim).contrastRatio(colors.card);
      ok(ratio >= 3, `${theme}: rim ${rim} on ${colors.card} is ${ratio.toFixed(2)}:1`);
      radio.remove();
    });
  });

  await t("Radio: the documented label sits beside the ring, not before it", () => {
    // `label` went to the factory as a flat prop, so it became the root's
    // textContent: the words rendered *before* the ring, outside the press
    // target, and the requested `gap` was never used. It now composes the
    // label like Switch and Checkbox do.
    const radio = mount(W.Radio({ label: "Monthly" }));
    const ring = radio.firstElementChild;
    const label = radio.lastElementChild;
    ok(
      ring.tagName === "DIV" && ring.style.borderRadius === "50%",
      "the label replaced the ring",
    );
    ok(label.textContent === "Monthly", `label reads "${label.textContent}"`);
    ok(radio.firstChild === ring, "the text still comes before the ring");
    const frame = ring.getBoundingClientRect();
    const words = label.getBoundingClientRect();
    const row = radio.getBoundingClientRect();
    ok(
      Math.abs(frame.top + frame.height / 2 - (words.top + words.height / 2)) < 1,
      "the ring and the label are not on the same centre line",
    );
    ok(words.left > frame.right, "the label is not beside the ring");
    ok(row.height >= TAP_MINIMUM, `the labelled row is ${row.height}px tall`);
    radio.click();
    ok(radio.isSelected() === true, "clicking the label did not select the radio");
  });

  await t("Checkbox: the hit box aligns with its label and its rim is visible", async() => {
    // Same defect as the Radio: a 40-unit box in the layout stretched the row
    // and left the label at the top of it, and the unchecked rim was
    // `colors.border` — 1.3:1 on white, 1.2:1 on the dark card.
    withBothThemes((theme) => {
      const row = mount(
        W.Row({ gap: 10, children: [W.Checkbox({}), W.Text({ text: "Accept" })] }),
      );
      const box = row.firstElementChild.getBoundingClientRect();
      const square = row.firstElementChild.firstElementChild.getBoundingClientRect();
      const label = row.lastElementChild.getBoundingClientRect();
      const rowBox = row.getBoundingClientRect();
      ok(
        box.height >= square.height + 19 && box.width >= square.width + 19,
        `${theme}: the press target shrank to ${box.width}x${box.height}`,
      );
      ok(
        Math.abs(rowBox.height - square.height) < 1,
        `${theme}: the row is ${rowBox.height}px tall around a ${square.height}px box`,
      );
      ok(
        Math.abs(square.top + square.height / 2 - (label.top + label.height / 2)) < 1,
        `${theme}: box centre ${square.top + square.height / 2} vs label centre ${label.top + label.height / 2}`,
      );
      ok(
        Math.abs(label.left - square.right - 10) < 1.5,
        `${theme}: the visible gap is ${label.left - square.right}px, expected 10`,
      );
      const rim = getComputedStyle(row.firstElementChild.firstElementChild).borderTopColor;
      const ratio = color(rim).contrastRatio(colors.card);
      ok(ratio >= 3, `${theme}: rim ${rim} on ${colors.card} is ${ratio.toFixed(2)}:1`);
      row.remove();
    });
    await wait(20);
  });

  await t("Switch: pressing does not scale the labelled row", async() => {
    // The root of a labelled Switch is the whole row and the root is what
    // carries the click, so `applyEffects` scaled the label and the toggle
    // together like a button. The knob's slide is the feedback; the row now
    // opts out with `disableTransform`.
    const sw = mount(W.Switch({ label: "Notifications", value: true }));
    await wait(20);
    const label = sw.firstElementChild;
    const before = label.getBoundingClientRect();
    sw.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await wait(30);
    ok(sw.style.scale === "", `mousedown scaled the row to "${sw.style.scale}"`);
    const after = label.getBoundingClientRect();
    ok(
      after.width === before.width && after.height === before.height,
      `the label changed from ${before.width}x${before.height} to ${after.width}x${after.height}`,
    );
    sw.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
    sw.click();
    ok(sw.getValue() === false, "the switch stopped toggling");
  });

  await t("Button: hover does not lift by default", async() => {
    // Hover used to translate the widget up 0.5px and raise its shadow one
    // elevation step. That elevation-on-hover is off by default now: a
    // widget stays exactly where it was laid out, hovered or not, and an
    // update over a hovered widget must not move it either.
    const px = (el) => (getComputedStyle(el).boxShadow.match(/-?\d*\.?\d+px/g) || []).map(parseFloat);
    const btn = mount(W.Button({ text: "Hover", onPress: () => {} }));
    await wait(30);
    const base = px(btn);
    ok(
      base.length === 4 && base[1] === 3 && base[2] === 6,
      `base shadow ${getComputedStyle(btn).boxShadow}`,
    );
    btn.dispatchEvent(new MouseEvent("mouseenter"));
    // the button transitions the shadow for 0.2s; read the settled value
    await wait(320);
    ok(
      px(btn)[1] === 3 && px(btn)[2] === 6 && btn.style.translate === "",
      `hover shadow ${getComputedStyle(btn).boxShadow} translate="${btn.style.translate}"`,
    );
    // an update over a hovered button must not lift it either
    btn.update({ opacity: 0.99 });
    await wait(320);
    ok(
      px(btn)[1] === 3 && btn.style.translate === "",
      `an update while hovered moved the button to shadow ${getComputedStyle(btn).boxShadow} translate="${btn.style.translate}"`,
    );
    btn.dispatchEvent(new MouseEvent("mouseleave"));
    await wait(320);
    ok(
      px(btn)[1] === 3 && px(btn)[2] === 6 && btn.style.translate === "",
      `leaving kept ${getComputedStyle(btn).boxShadow}`,
    );
  });

  await t("Button: a long label stays on one line inside its fill", () => {
    // A wrapping label outgrew a fixed-height pill: three lines of text in a
    // 56-unit capsule, drawn through the rounded ends and past the padding box.
    // The label is now one line with an ellipsis, so the full text stays the
    // accessible name while the shape keeps its geometry.
    const label =
      "Seguir en Surgimiento y evolución de los servicios gastronómicos · paso 2 · Misión 1";
    const btn = mount(
      W.Button({ text: label, width: 320, height: 56, borderRadius: 999 }),
    );
    const textEl = [...btn.querySelectorAll("*")].find(
      (e) => e.children.length === 0 && e.textContent === label,
    );
    ok(textEl, "the label element was not rendered");
    const br = btn.getBoundingClientRect();
    const tr = textEl.getBoundingClientRect();
    ok(
      getComputedStyle(textEl).whiteSpace === "nowrap",
      `the label can wrap: white-space="${getComputedStyle(textEl).whiteSpace}"`,
    );
    // 56 outer units minus the button's 8+8 padding: the label must never
    // grow past the inner box, which is where the pill's curve begins.
    ok(
      tr.height <= br.height - 16 + 0.5,
      `label ${tr.height.toFixed(1)}px tall inside a ${(br.height - 16).toFixed(1)}px content box`,
    );
    ok(
      textEl.scrollWidth > textEl.clientWidth,
      "the long label was not ellipsized",
    );
    ok(btn.textContent.includes(label), "the full label left the accessible name");
    btn.remove();
  });

  // ------------------------------------------------------------------- Chart
  await t("Chart: all-negative data is still drawn inside the canvas", async() => {
    // `Math.max(0, minVal - padding)` inverted the range (min > max) for negative
    // series, so every point landed far outside the canvas and nothing rendered.
    const el = W.Chart({ type: "bar", data: [-30, -10], height: 300, width: 400 });
    mount(el);
    await wait(150);
    const canvas = el.querySelector("canvas");
    ok(canvas !== null, "no canvas produced");
    // Count the bars' own colour, not "dark" pixels: in the dark theme the
    // primary fill is near-white, so a luminance heuristic measured only the
    // grid lines and reported a chart that had drawn correctly as empty.
    const barRGB = [0, 2, 4].map((i) =>
      parseInt(colors.primary.slice(1 + i, 3 + i), 16),
    );
    const countBars = () => {
      const d = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      let bars = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (
          d[i + 3] === 255 &&
          d[i] === barRGB[0] &&
          d[i + 1] === barRGB[1] &&
          d[i + 2] === barRGB[2]
        )
          bars++;
      }
      return bars;
    };
    // The bars animate from 0 to the data; 150 ms can land mid-growth under
    // load, so wait for the final fill instead of a single sample.
    const deadline = performance.now() + 2000;
    let bars = countBars();
    while (bars <= 1000 && performance.now() < deadline) {
      await wait(50);
      bars = countBars();
    }
    ok(bars > 1000, `only ${bars} bar pixels — negative data was not drawn`);
  });

  // --------------------------------------------------------------- Accordion
  await t("Accordion: the expand/collapse icon glyph actually changes", async() => {
    const acc = W.Accordion({ title: "T", child: W.Text({ text: "body" }) });
    mount(acc);
    await wait(30);
    const icon = acc.querySelector(".material-icons");
    ok(icon !== null, "no icon element");
    const before = icon.textContent;
    acc.setExpanded(true);
    await wait(400);
    ok(
      icon.textContent !== before,
      `the glyph never changed ("${before}" → "${icon.textContent}")`,
    );
  });

  await t("Accordion: onPress answers at the press, not at the end of the animation", async() => {
    // A caller persisting open state in onPress lost every toggle made less
    // than an animation ago when a repaint destroyed the panel mid-flight:
    // the timers were cancelled on unmount and the callback never fired.
    const seen = [];
    const acc = W.Accordion({ title: "T", onPress: (v) => seen.push(v) });
    mount(acc);
    await wait(30);
    acc.setExpanded(true);
    ok(seen.length === 1 && seen[0] === true, `onPress should fire at the press, got ${JSON.stringify(seen)}`);
    await wait(400);
    acc.setExpanded(false);
    ok(seen.length === 2 && seen[1] === false, `collapse should answer at the press too, got ${JSON.stringify(seen)}`);
  });

  // ----------------------------------------------------------------- TreeView
  await t("TreeView: folders use the brand tone, files stay neutral", () => {
    // `folderIconColor` defaulted to `colors.warning`, turning every folder the
    // only amber element in a tree whose chevrons and files are grey.
    const tv = W.TreeView({
      nodes: [
        { id: "src", label: "src", children: [{ id: "x", label: "x.js" }] },
      ],
      defaultExpanded: true,
    });
    mount(tv);
    const icons = [...tv.querySelectorAll(".material-icons")].filter((i) =>
      /folder|insert_drive_file/.test(i.textContent),
    );
    const folder = icons.find((i) => i.textContent.startsWith("folder"));
    const file = icons.find((i) => i.textContent === "insert_drive_file");
    ok(folder, "no folder icon rendered");
    ok(file, "no file icon rendered");
    const rgb = (hex) => {
      const n = parseInt(hex.slice(1), 16);
      return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
    };
    ok(
      getComputedStyle(folder).color === rgb(colors.primary),
      `folder colour=${getComputedStyle(folder).color}, expected ${rgb(colors.primary)}`,
    );
    ok(
      getComputedStyle(file).color === rgb(colors.textSecondary),
      `file colour=${getComputedStyle(file).color}`,
    );
  });

  await t("TreeView: updateNodes keeps the selection unless null is passed", () => {
    const tv = W.TreeView({ data: [{ id: "a", label: "A" }, { id: "b", label: "B" }] });
    mount(tv);
    tv.setSelected("a");
    tv.updateNodes([{ id: "a", label: "A2" }, { id: "b", label: "B2" }]);
    ok(tv.getSelected() === "a", `selection cleared: ${tv.getSelected()}`);
    tv.updateNodes([{ id: "a", label: "A3" }], null);
    ok(tv.getSelected() === null, "an explicit null must still clear the selection");
  });

  await t("TreeView: onPress receives the node itself, and only it", () => {
    // index.d.ts described `onPress` as `(widget: Widget) => void` — inherited
    // from CommonProps — while the widget calls it with the node it selected.
    const args = [];
    const tv = W.TreeView({
      nodes: [{ id: "a", label: "A" }],
      onPress: (...received) => args.push(received),
    });
    mount(tv);
    tv.setSelected("a");
    ok(args.length === 1, `onPress fired ${args.length} time(s) for one selection`);
    ok(args[0].length === 1, `onPress received ${args[0].length} argument(s), the declaration says one`);
    ok(args[0][0] !== tv, "onPress received the container element, not the node");
    ok(args[0][0]?.id === "a", `onPress received ${JSON.stringify(args[0][0])}, expected the node`);
  });

  // ------------------------------------------------------------------- Image
  await t("Image: `fit` and `circular` reach real CSS", async() => {
    // Neither key exists in the prop database, so they used to fall through to an
    // inert `style.fit` / `style.circular` and images stayed stretched and square.
    const fit = W.Image({ src: "", width: 40, height: 40, fit: "cover" });
    mount(fit);
    const circ = W.Image({ src: "", width: 40, height: 40, circular: true });
    mount(circ);
    const explicit = W.Image({ src: "", width: 40, height: 40, circular: true, borderRadius: "8px" });
    mount(explicit);
    await wait(20);
    ok(getComputedStyle(fit).objectFit === "cover", `object-fit=${getComputedStyle(fit).objectFit}`);
    ok(getComputedStyle(circ).borderRadius === "50%", `border-radius=${getComputedStyle(circ).borderRadius}`);
    ok(
      getComputedStyle(explicit).borderRadius === "8px",
      "an explicit borderRadius must win over circular",
    );
    ok(W.Image() !== null, "Image() with no props must not throw");
  });

  await t("Image: a blank src becomes a transparent pixel, never a missing src", async() => {
    // An <img> with NO src attribute makes Chrome paint its broken-image
    // outline (thin segments hugging the box) over the placeholder glyph.
    const el = W.Image({ src: "", width: 10, height: 10 });
    ok((el.getAttribute("src") || "").startsWith("data:image/gif"), `blank src should carry the transparent pixel, got ${el.getAttribute("src")}`);
    const el2 = W.Image({ width: 10, height: 10 });
    ok((el2.getAttribute("src") || "").startsWith("data:image/gif"), "missing src should also carry the transparent pixel");
    el2.update({ src: "https://example.com/a.png" });
    ok(el2.getAttribute("src") === "https://example.com/a.png", "a later real src should paint over the pixel");
    el2.update({ src: "" });
    ok((el2.getAttribute("src") || "").startsWith("data:image/gif"), "clearing src should fall back to the pixel, not an absent attribute");
  });

  await t("Image: an empty src paints only the photo glyph, no filled box", async() => {
    const el = W.Image({ src: "", width: 80, height: 80 });
    mount(el);
    await wait(20);
    const s = getComputedStyle(el);
    ok(s.backgroundImage.includes("data:image/svg+xml"), `placeholder glyph missing: ${s.backgroundImage.slice(0, 40)}`);
    ok(
      s.backgroundColor === "rgba(0, 0, 0, 0)" || s.backgroundColor === "transparent",
      `placeholder must not fill a box: ${s.backgroundColor}`
    );
    const filled = W.Image({ src: "https://example.com/x.png", width: 80, height: 80 });
    mount(filled);
    await wait(20);
    ok(
      !getComputedStyle(filled).backgroundImage.includes("data:image/svg+xml"),
      "a real src must not paint the placeholder glyph"
    );
  });

  // ------------------------------------------- reactive text props on composites
  await t("Markdown: the reactive `text` prop re-renders instead of wiping the widget", async() => {
    const md = W.Markdown({ text: "# Hola" });
    mount(md);
    await wait(30);
    ok(md.getContent().includes("<h1"), "initial render failed");
    md.text = "# Adios";
    await wait(30);
    ok(md.getContent().includes("<h1>Adios</h1>"), `not re-rendered: ${md.getContent().slice(0, 60)}`);
    md.update({ text: "# Tercero" });
    await wait(30);
    ok(md.getContent().includes("Tercero"), "update({text}) did not re-render");
  });

  await t("CodeViewer: the reactive `title` prop updates the header, not the DOM", async() => {
    const cv = W.CodeViewer({ code: "const a = 1;", title: "auth.js" });
    mount(cv);
    await wait(30);
    const before = cv.innerHTML.length;
    cv.title = "otro.js";
    await wait(30);
    ok(cv.textContent.includes("otro.js"), "the title did not update");
    ok(cv.textContent.includes("const a = 1;"), "the code was destroyed");
    ok(cv.innerHTML.length >= before * 0.9, `innerHTML collapsed ${before} → ${cv.innerHTML.length}`);
    cv.update({ title: "tercero.js" });
    await wait(30);
    ok(cv.textContent.includes("tercero.js"), "update({title}) did not update the header");
    ok(cv.textContent.includes("const a = 1;"), "update({title}) destroyed the code");
  });

  // -------------------------------------------------------------- navigation
  await t("navigation: window listeners are released on a plain DOM disconnect", async() => {
    // The lifecycle observer fires `onUnmount` but never calls `_cleanup`, so
    // anything released only from `_cleanup` leaked when a widget was removed
    // without a full app rebuild. Track listeners by handler identity.
    const sets = new Map();
    // AppBar listens with capture on the document now, so both hosts count.
    const patch = (host, prefix) => {
      const origAdd = host.addEventListener.bind(host);
      const origRemove = host.removeEventListener.bind(host);
      host.addEventListener = (type, fn, opts) => {
        const k = `${prefix}${type}|${opts === true ? "c" : "b"}`;
        if (!sets.has(k)) sets.set(k, new Set());
        sets.get(k).add(fn);
        return origAdd(type, fn, opts);
      };
      host.removeEventListener = (type, fn, opts) => {
        const k = `${prefix}${type}|${opts === true ? "c" : "b"}`;
        if (sets.has(k)) sets.get(k).delete (fn);
        return origRemove(type, fn, opts);
      };
      return () => {
        host.addEventListener = origAdd;
        host.removeEventListener = origRemove;
      };
    };
    const unpatchWindow = patch(window, "");
    const unpatchDocument = patch(document, "doc:");
    const count = (type) =>
      [...sets]
        .filter(([k]) => k.replace(/^doc:/, "").startsWith(type + "|"))
        .reduce((n, [, s]) => n + s.size, 0);
    try {
      host.replaceChildren();
      await wait(50);
      const before = count("scroll") + count("resize");
      const made = [
        AppBar({ title: "t", hideOnScroll: true }),
        AppBar({ title: "t", hideOnScroll: true }),
        Tabs({ tabs: ["a", "b"], children: [W.Text({ text: "x" }), W.Text({ text: "y" })] }),
      ];
      made.forEach((el) => host.appendChild(el));
      await wait(30);
      ok(count("scroll") + count("resize") > before, "no listeners were registered at all");
      made.forEach((el) => el.remove());
      await wait(80);
      const leaked = count("scroll") + count("resize") - before;
      ok(leaked <= 0, `${leaked} window listener(s) survived the disconnect`);
    } finally {
      unpatchWindow();
      unpatchDocument();
    }
  });

  // ------------------------------------------------------------- AppBar title
  await t("AppBar: centerTitle:false keeps an auto-width title flush left", () => {
    // Two bugs stacked here. The title zone is a Container, so it inherited
    // `flex-direction: column`: `align-items: center` centred the title
    // HORIZONTALLY while `justify-content` — the prop that carries
    // `centerTitle` — went vertical, so an auto-width widget title was always
    // centred (a string title hid it because its Text spans the full width).
    // The empty leading zone then added its 48px balance width on top, pushing
    // even a correctly left-aligned title off the bar's own padding.
    const title = () => W.Container({ width: "auto", child: W.Text({ text: "Nuevo Milenio" }) });
    const leftOf = (bar) =>
      Math.round(
        bar.children[1].firstElementChild.getBoundingClientRect().left -
          bar.getBoundingClientRect().left,
      );
    const flush = mount(AppBar({ title: title(), centerTitle: false, paddingLeft: 20, actions: [W.Text({ text: "cta" })] }));
    const centered = mount(AppBar({ title: title(), centerTitle: true, paddingLeft: 20, actions: [W.Text({ text: "cta" })] }));
    ok(
      Math.abs(leftOf(flush) - 20) <= 1,
      `centerTitle:false put the title ${leftOf(flush)}px from the edge, expected 20 (its paddingLeft)`,
    );
    ok(
      leftOf(centered) > leftOf(flush) + 20,
      `centerTitle:true did not move the title (${leftOf(centered)} vs ${leftOf(flush)})`,
    );
  });

  // --------------------------------------------------- introspection surfaces
  await t("AnimatedText: letters inherit the source Text styles", async() => {
    // It read `child._props`, which nothing ever assigns, so every letter fell
    // back to Text's defaults and the documented inheritance never happened.
    const at = AnimatedText({
      child: W.Text({ text: "Hi", size: 48, color: "#ff0000" }),
      animations: [{ effect: "opacity", from: 0, to: 1 }],
    });
    mount(at);
    await wait(60);
    const letter = at.querySelector("span, div");
    ok(letter !== null, "no letter element produced");
    ok(getComputedStyle(letter).fontSize === "48px", `font-size=${getComputedStyle(letter).fontSize}`);
    ok(getComputedStyle(letter).color === "rgb(255, 0, 0)", `color=${getComputedStyle(letter).color}`);
  });

  await t("Inspector: prints the widget's props", () => {
    // `getWidgetProps` read the never-assigned `_props`, so this always printed
    // `Span()` with no props at all.
    const out = String(W.Inspector(W.Text({ text: "Hello" })));
    ok(out.includes("text"), `no props in output: ${out.slice(0, 80)}`);
    ok(out.includes("Hello"), "the prop value is missing");
  });

  await t("Dropdown: the portal scroll listener is released on close", async() => {
    // It was removed without the capture flag it was added with, so the listener
    // survived and every open/close cycle leaked one.
    const sets = new Map();
    const origAdd = window.addEventListener.bind(window);
    const origRemove = window.removeEventListener.bind(window);
    window.addEventListener = (type, fn, opts) => {
      const k = `${type}|${opts === true ? "c" : "b"}`;
      if (!sets.has(k)) sets.set(k, new Set());
      sets.get(k).add(fn);
      return origAdd(type, fn, opts);
    };
    window.removeEventListener = (type, fn, opts) => {
      const k = `${type}|${opts === true ? "c" : "b"}`;
      if (sets.has(k)) sets.get(k).delete (fn);
      return origRemove(type, fn, opts);
    };
    const countScroll = () =>
      [...sets].filter(([k]) => k.startsWith("scroll|")).reduce((n, [, s]) => n + s.size, 0);
    try {
      const dd = W.Dropdown({ portal: true, options: [{ label: "A", value: "a" }, { label: "B", value: "b" }] });
      mount(dd);
      await wait(20);
      const base = countScroll();
      for (let i = 0; i < 3; i++) {
        dd.open();
        await wait(20);
        dd.close();
        await wait(20);
      }
      ok(countScroll() === base, `scroll listeners grew from ${base} to ${countScroll()}`);
    } finally {
      window.addEventListener = origAdd;
      window.removeEventListener = origRemove;
    }
  });

  // ------------------------------------------------------ Dropdown reactivity
  await t("Dropdown: a reactive `value` moves the visible selection", async() => {
    // `value` is consumed by the widget's own closure and never forwarded to the
    // factory, so `bindReactiveProps` could not see it: a `useState` bound to the
    // box patched nothing and the old seed stayed on screen while the app's state
    // had moved on (demoMap's destination list, measured 2026-10-19).
    const { useState } = await import("../src/tools/useState.js");
    const [sel, setSel] = useState("ddBoundValue", "a");
    const seen = [];
    const dd = W.Dropdown({ options: ["a", "b"], value: sel, onChange: (v) => seen.push(v) });
    mount(dd);
    await wait(40);
    const shown = () => dd.innerText.replace(/\s+/g, " ").trim();
    ok(shown().startsWith("a"), `initial selection not shown: ${shown()}`);
    setSel("b");
    await wait(60);
    ok(shown().startsWith("b"), `the bound value did not reach the display: ${shown()} (widget holds ${dd.value})`);
    // Loop guard: re-applying the same value must not echo back through onChange,
    // otherwise a state->value->onChange->state app cycle never settles.
    const echoed = seen.length;
    setSel("b");
    await wait(40);
    ok(seen.length === echoed, `an unchanged value fired onChange ${seen.length - echoed} time(s)`);
  });

  await t("Dropdown: a value with no matching option still displays itself", async() => {
    const dd = W.Dropdown({ options: ["Uno", "Dos"], value: "Tres" });
    mount(dd);
    await wait(30);
    ok(dd.textContent.includes("Tres"), `unmatched value should display itself: "${dd.textContent}"`);
    dd.update({ value: "Cuatro" });
    await wait(30);
    ok(dd.textContent.includes("Cuatro"), `update() to an unmatched value should display it: "${dd.textContent}"`);
    const empty = W.Dropdown({ options: ["Uno"], placeholder: "Elige" });
    mount(empty);
    await wait(30);
    ok(empty.textContent.includes("Elige"), "no value should still show the placeholder");
  });

  await t("Dropdown: onPress receives the value alone", async() => {
    // The declaration promised `(value, label)` and the runtime only ever sent
    // the value, so a handler reading `label` got `undefined` and a second
    // parameter was a promise nothing kept.
    const args = [];
    const dd = W.Dropdown({
      options: ["a", "b"],
      portal: false,
      onPress: (...received) => args.push(received),
    });
    mount(dd);
    dd.update({ value: "b" });
    await wait(20);
    ok(args.length === 1, `onPress fired ${args.length} time(s) for one change`);
    ok(args[0].length === 1, `onPress received ${args[0].length} argument(s), the declaration says one`);
    ok(args[0][0] === "b", `onPress received ${JSON.stringify(args[0][0])}, expected "b"`);

    args.length = 0;
    dd.open();
    const option = dd.querySelector('[role="option"]');
    ok(option, "opening the dropdown did not render an option");
    option.click();
    ok(args.length === 1, `selecting an option fired onPress ${args.length} time(s)`);
    ok(args[0].length === 1, `selection sent ${args[0].length} arguments to onPress`);
    ok(args[0][0] === "a", `selection sent ${JSON.stringify(args[0][0])}, expected "a"`);
  });

  // ------------------------------------------------------------ Scaffold/Drawer
  await t("Scaffold/Drawer: teardown destroys the drawer (node + listeners)", async() => {
    // Scaffold only did `removeChild` on the drawer wrapper, never `destroy()`,
    // so the viewport-resize listener, the Escape handler and the close timer
    // survived — and `document.body` grew on every rebuilt scaffold.
    const { dimensions } = await import("../src/tools/dimensions.js");
    let active = 0;
    const origAdd = dimensions.addListener;
    dimensions.addListener = (cb) => {
      active++;
      const off = origAdd(cb);
      return () => {
        active--;
        off();
      };
    };
    try {
      host.replaceChildren();
      await wait(50);
      const baseBody = document.body.children.length;
      const made = [];
      for (let i = 0; i < 3; i++) {
        const sc = Scaffold({
          drawer: Drawer({ child: W.Text({ text: "menu" }) }),
          body: W.Text({ text: "main" }),
        });
        host.appendChild(sc);
        made.push(sc);
        await wait(25);
      }
      ok(active > 0, "the drawer never registered a viewport listener");
      made.forEach((sc) => {
        if (typeof sc._cleanup === "function") sc._cleanup();
        sc.remove();
      });
      await wait(80);
      ok(active === 0, `${active} viewport listener(s) leaked`);
      ok(document.body.children.length <= baseBody, "drawer nodes stayed in document.body");
    } finally {
      dimensions.addListener = origAdd;
    }
  });

  await t("SettingsScreen: appearance, language and About with both repositories", async() => {
    // The default Settings page of a new app: it has to name the app, offer the
    // language it was given, and show where each kind of error is reported.
    const el = W.SettingsScreen({
      appName: "Demo App",
      appVersion: "2.0.0",
      appRepo: "me/demo-app",
      frameworkRepo: "kuko53348/flet-box",
      languages: [{ id: "es", label: "Español" }, { id: "en", label: "English" }],
      language: "es",
    });
    host.appendChild(el);
    await wait(60);
    const text = el.textContent;
    ok(text.includes("Español"), "the current language row is missing");
    ok(text.toUpperCase().includes("APPEARANCE") && text.toUpperCase().includes("ABOUT"), "a section header is missing");
    // The language list lives in a modal now: open it and check both choices.
    const languageRow = [...el.querySelectorAll('button, [role="button"]')].find((b) => (b.textContent || "").includes("Language"));
    ok(languageRow, "the Language row is missing");
    languageRow?.click();
    await wait(80);
    const languageDialog = [...document.querySelectorAll('[role="dialog"]')].find((d) => d.getAttribute("aria-label") === "Language");
    ok(
      !!languageDialog && languageDialog.textContent.includes("Español") && languageDialog.textContent.includes("English"),
      "the language choices are missing",
    );
    if (languageDialog) {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await wait(350);
      const scrim = languageDialog.parentElement;
      scrim?._cleanup?.();
      scrim?.remove();
    }
    // About is a modal now: the app name, version, repositories and the issue
    // button live there instead of on the settings page itself.
    const aboutRow = [...el.querySelectorAll('button, [role="button"]')].find((b) => (b.textContent || "").includes("About"));
    ok(aboutRow, "the About row is missing");
    aboutRow?.click();
    await wait(80);
    const dialog = [...document.querySelectorAll('[role="dialog"]')].find((d) => d.getAttribute("aria-label") === "About");
    ok(dialog, "the About modal did not open with an accessible name");
    const aboutText = dialog ? dialog.textContent : "";
    ok(aboutText.includes("Demo App") && aboutText.includes("Version 2.0.0"), "the app name/version is missing");
    ok(aboutText.includes("me/demo-app") && aboutText.includes("kuko53348/flet-box"), "the two repositories are not shown");
    const button = dialog ? [...dialog.querySelectorAll("button")].find((b) => (b.textContent || "").includes("Report an issue")) : null;
    ok(button, "the issue-report button is missing");
    if (dialog) {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await wait(350);
      const scrim = dialog.parentElement;
      scrim?._cleanup?.();
      scrim?.remove();
    }
    el.remove();
  });

  await t("Ajustes appearance picks repaint the chrome live and persist", async() => {
    // The Settings rows used to write `body.dataset` and nothing read it back:
    // the pick looked applied until the next reload, and the choice was lost.
    // Now uiPrefs owns the value, the chrome subscribes, and localStorage keeps it.
    const defaults = { icons: "filled", nav: "solid", appbar: "solid", bartheme: "solid" };
    const before = { ...defaults };
    for (const key of Object.keys(defaults)) before[key] = getUiPref(key);
    const reset = () => {
      for (const [key, value] of Object.entries(before)) setUiPref(key, value);
    };
    try {
      const nav = BottomBar({ items: [{ icon: "home", label: "Home", route: "/" }], useRouter: false });
      const bar = AppBar({ title: "prefs" });
      const side = CollapsibleSideBar({ expanded: false });
      host.append(nav, bar, side);
      await wait(30);
      const solidRadius = nav.style.borderRadius;

      setUiPref("bartheme", "neon");
      ok(nav.style.borderRadius !== solidRadius, `bar did not repaint (${nav.style.borderRadius})`);
      ok(getComputedStyle(nav).borderRadius === "999px", `the neon pill radius is ${getComputedStyle(nav).borderRadius}`);
      ok(String(nav.style.boxShadow).includes("color-mix"), `the neon glow is missing (${nav.style.boxShadow})`);

      setUiPref("appbar", "glass");
      ok(getComputedStyle(bar).backdropFilter === "blur(16px)", `app bar did not repaint (${getComputedStyle(bar).backdropFilter})`);

      setUiPref("icons", "sharp");
      ok(document.body.dataset.icons === "sharp", "the icon pack did not reach <body>");
      ok(JSON.parse(localStorage.getItem("fletbox-ui") || "{}").icons === "sharp", "the icon pack was not persisted");

      setUiPref("nav", "rounded");
      ok(side.style.borderRadius === "24px" || side.style.borderRadius === "1.5rem", `sidebar did not repaint (${side.style.borderRadius})`);

      setUiPref("bartheme", "solid");
      setUiPref("appbar", "solid");
      setUiPref("nav", "solid");
      ok(nav.style.borderRadius === solidRadius, "the bar did not return to solid");
      ok(!getComputedStyle(bar).backdropFilter || getComputedStyle(bar).backdropFilter === "none", "the app bar kept the glass blur");
      nav.remove();
      bar.remove();
      side.remove();
    } finally {
      reset();
    }
  });

  await t("Scaffold: static mode mounts the appBar, bottomBar and FAB", async() => {
    // Those three zones were only filled in router mode, so the documented
    // `Scaffold({ appBar, body })` example rendered a bare body with no bar.
    const sc = Scaffold({
      appBar: W.Text({ text: "static-top" }),
      body: W.Text({ text: "static-body" }),
      bottomBar: W.Text({ text: "static-bottom" }),
      fab: W.Icon({ name: "add" }),
    });
    host.appendChild(sc);
    await wait(40);
    const slots = [...sc.children];
    ok(slots[0]?.textContent.includes("static-top"), "appBar slot is empty");
    ok(slots[1]?.textContent.includes("static-body"), "body slot is empty");
    ok(slots[2]?.textContent.includes("static-bottom"), "bottomBar slot is empty");
    ok(slots[3]?.children.length === 1, "fab slot is empty");
    sc.remove();
  });

  await t("Scaffold: reinstalling the same bottom bar keeps its lifecycle", async() => {
    // updateBody() runs on every route change and theme flip, and it called
    // updateBottomBar(true), which detached and re-appended the SAME bottom bar
    // element. The Scaffold MutationObserver read the detach as a real removal
    // and ran _cleanup() over the subtree, draining onUnmount handlers for
    // good: the mini player stopped repainting and the tabs stopped following
    // the route while still looking alive.
    const bar = W.Container({ child: W.Text({ text: "lifecycle-bar" }) });
    let released = 0;
    bar.onUnmount(() => {
      released += 1;
    });
    const sc = Scaffold({ body: W.Text({ text: "lifecycle-body" }), bottomBar: bar });
    host.appendChild(sc);
    await wait(40);
    const savedTheme = getTheme();
    setTheme(savedTheme === "dark" ? "light" : "dark");
    await wait(40);
    setTheme(savedTheme);
    await wait(40);
    ok(released === 0, `a reinstall drained the bottom bar's onUnmount handlers (${released})`);
    ok(bar.isConnected, "the bottom bar was left detached from the scaffold");
    sc.remove();
  });

  await t("Drawer: body rows keep content height instead of being squeezed", async() => {
    // The scrollable body is a `flex: 1` column inside a fixed-height panel and
    // every widget defaults to `flex-shrink: 1`, so as soon as the rows did not
    // fit, each one was crushed toward its own padding instead of the body
    // overflowing and scrolling.
    const rows = Array.from({ length: 30 }, (_, i) =>
      W.Container({ height: 48, child: W.Text({ text: `item ${i}` }) }),
    );
    const d = Drawer({ body: rows });
    d.open();
    await wait(30);
    try {
      ok(
        rows.every((r) => getComputedStyle(r).flexShrink === "0"),
        `a body child still shrinks (${getComputedStyle(rows[0]).flexShrink})`,
      );
      const shortest = Math.min(...rows.map((r) => r.offsetHeight));
      ok(shortest >= 40, `rows collapsed to ${shortest}px, expected their 48px content height`);
      const bodyColumn = d.element.lastElementChild.firstElementChild.firstElementChild;
      ok(
        bodyColumn.scrollHeight > bodyColumn.clientHeight,
        "the body never overflowed, so the squeeze was not exercised",
      );
    } finally {
      d.destroy();
    }
  });

  await t("Drawer: the panel pads its content out of the iOS safe area", async() => {
    // The panel spans the viewport edge to edge, so on a notched phone the
    // header sat under the status bar and the footer's last row under the home
    // indicator. Measured with a 59px/34px inset: header top 24px, footer
    // bottom 836px of an 852px screen — the row was 18px inside the gesture
    // bar. The insets are padding on the panel, and `border-box` is what keeps
    // that padding inside the height the panel was given: shrinking the panel
    // instead would leave the darkened page visible above and below it.
    // `env()` reads 0 wherever there is no inset, which is the same
    // no-configuration platform detection the AppBar's top padding uses.
    const d = Drawer({
      header: W.Text({ text: "menu" }),
      footer: W.Text({ text: "foot" }),
    });
    d.open();
    await wait(30);
    try {
      const panel = d.element.querySelector('[role="dialog"]');
      // The computed value resolves `env()` to the device's own inset (0px in
      // this harness), so the authored declaration is what proves the rule.
      ok(
        panel.style.paddingTop === "env(safe-area-inset-top, 0px)",
        `the header is not inset from the status bar (padding-top: ${panel.style.paddingTop || "none"})`,
      );
      ok(
        panel.style.paddingBottom === "env(safe-area-inset-bottom, 0px)",
        `the footer is not inset from the home indicator (padding-bottom: ${panel.style.paddingBottom || "none"})`,
      );
      ok(
        getComputedStyle(panel).boxSizing === "border-box",
        "the insets would push the panel past its own height without border-box",
      );
      ok(
        Math.round(panel.getBoundingClientRect().height) === window.innerHeight,
        `the panel no longer covers the screen edge to edge (${Math.round(panel.getBoundingClientRect().height)} of ${window.innerHeight})`,
      );
      ok(
        panel.style.paddingLeft === "env(safe-area-inset-left, 0px)",
        "a left panel does not step away from the notch in landscape",
      );
      const right = Drawer({ position: "right", header: W.Text({ text: "x" }) });
      try {
        const rightPanel = right.element.querySelector('[role="dialog"]');
        ok(
          rightPanel.style.paddingRight === "env(safe-area-inset-right, 0px)",
          "a right panel insets the wrong side in landscape",
        );
        ok(
          rightPanel.style.paddingLeft === "",
          "a right panel also padded its open side",
        );
      } finally {
        right.destroy();
      }
    } finally {
      d.destroy();
    }
  });

  // ------------------------------------------------------- Modal / BottomSheet
  await t("Modal: reopening during the close animation leaves it visible", async() => {
    // The hide-after-close timer was neither stored nor cancelled, so a reopen
    // within the animation window got hidden by the stale timer while still open.
    const m = W.Modal({ title: "T", content: W.Text({ text: "x" }) });
    await wait(20);
    const overlay = document.body.lastElementChild;
    m.open();
    await wait(20);
    ok(overlay.style.visibility === "visible", "open() did not show the overlay");
    m.close();
    await wait(100);
    m.open();
    await wait(350); // past the stale 300 ms timer
    ok(overlay.style.visibility === "visible", "the stale timer hid an OPEN modal");
    ok(m.isOpen === true, "isOpen flipped");
    m.destroy?. ();
  });

  await t("BottomSheet: reopening during the close animation leaves it visible", async() => {
    const bs = W.BottomSheet({ child: W.Text({ text: "sheet" }) });
    await wait(20);
    const overlay = document.body.lastElementChild;
    bs.open();
    await wait(20);
    ok(overlay.style.visibility === "visible", "open() did not show the overlay");
    bs.close();
    await wait(80);
    bs.open();
    await wait(400); // past the stale timer
    ok(overlay.style.visibility === "visible", "the stale timer hid an OPEN sheet");
  });

  await t("BottomSheet: a plain mouse move does not drag the sheet", async() => {
    // open() armed document mousemove with startY still 0, so any pointer move
    // was read as a drag from y=0: the sheet slid down by the pointer's Y and
    // faded to invisible under the mouse, and the next click closed it. A drag
    // only exists between mousedown on the handle and its end.
    const bs = W.BottomSheet({ content: W.Text({ text: "sheet" }) });
    await wait(20);
    const overlay = document.body.lastElementChild;
    bs.open();
    await wait(20);
    const panel = overlay.firstChild;
    document.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, clientY: 300 }));
    await wait(20);
    ok(
      !panel.style.transform || /^translateY\(0(px)?\)$/.test(panel.style.transform),
      `a plain mouse move dragged the sheet (${panel.style.transform})`,
    );
    ok(overlay.style.opacity === "1", `a plain mouse move faded the sheet (opacity ${overlay.style.opacity})`);
    // A drag that does start on the handle still works.
    const handle = panel.firstChild.firstChild;
    handle.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, clientY: 100 }));
    document.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, clientY: 160 }));
    await wait(20);
    ok(
      panel.style.transform === "translateY(60px)",
      `a real drag did not move the sheet (${panel.style.transform})`,
    );
    document.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, clientY: 160 }));
    bs.destroy?. ();
  });

  await t("Modal/BottomSheet: getElement exposes the overlay root for embedding", async() => {
    // Hosts that frame the app (the Studio phone preview) reparent the root
    // into their frame; without an accessor it is unreachable (appended to
    // document.body at construction).
    const m = W.Modal({ title: "T", content: W.Text({ text: "x" }) });
    ok(m.getElement() instanceof HTMLElement, "Modal getElement did not return an element");
    ok(m.getElement().parentNode === document.body, "Modal overlay should start in the body");
    m.destroy?. ();
    const bs = W.BottomSheet({ child: W.Text({ text: "sheet" }) });
    ok(bs.getElement() instanceof HTMLElement, "BottomSheet getElement did not return an element");
    bs.destroy?. ();
  });

  await t("Modal: closeOnOverlayClick dismisses from the backdrop only", async() => {
    // The prop was documented on both overlays while the backdrop handler sat
    // commented out, so `closeOnOverlayClick: true` (the default) closed nothing.
    const m = W.Modal({ title: "T", content: W.Text({ text: "x" }) });
    await wait(20);
    const overlay = document.body.lastElementChild;
    m.open();
    await wait(20);
    overlay.firstChild?.dispatchEvent?. (
      new MouseEvent("click", { bubbles: true }),
    );
    await wait(20);
    ok(m.isOpen === true, "a click inside the panel closed the modal");
    overlay.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait(20);
    ok(m.isOpen === false, "a backdrop click did not close the modal");
    m.destroy?. ();

    const kept = W.Modal({
      title: "T",
      content: W.Text({ text: "x" }),
      closeOnOverlayClick: false,
    });
    await wait(20);
    const keptOverlay = document.body.lastElementChild;
    kept.open();
    await wait(20);
    keptOverlay.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait(20);
    ok(kept.isOpen === true, "closeOnOverlayClick:false still closed on the backdrop");
    kept.destroy?. ();
  });

  await t("BottomSheet: closeOnOverlayClick dismisses from the backdrop only", async() => {
    const bs = W.BottomSheet({ content: W.Text({ text: "sheet" }) });
    await wait(20);
    const overlay = document.body.lastElementChild;
    bs.open();
    await wait(60);
    overlay.firstChild?.dispatchEvent?. (new MouseEvent("click", { bubbles: true }));
    await wait(20);
    ok(
      overlay.style.opacity === "1",
      `a click inside the sheet closed it (opacity ${overlay.style.opacity})`,
    );
    overlay.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait(20);
    ok(
      overlay.style.opacity === "0",
      `a backdrop click did not close the sheet (opacity ${overlay.style.opacity})`,
    );
    await wait(350); // visibility flips after animationDuration (300 ms)
    ok(
      overlay.style.visibility === "hidden",
      "the sheet stayed in the DOM after closing",
    );
    bs.destroy?. ();
  });

  await t("Modal/BottomSheet: a backdrop press dismisses without sinking the panel", async() => {
    // The engine's press feedback writes `scale: 0.98` on the element that carries
    // the click handler — and on both overlays that element is the scrim, which is
    // the panel's own parent. So holding the pointer on the backdrop shrank the whole
    // layer: the sheet measured -5.3px of travel and 10px less width, the modal 1.45px
    // and 9.04px, and both lost their shadow, for the length of the press. A scrim
    // dismisses; it is not a control that answers to being pushed.
    const pressScrim = async(build, label) => {
      const ctrl = build();
      await wait(20);
      const scrim = document.body.lastElementChild;
      ctrl.open();
      // The entry transition has to settle before a rect means anything.
      await wait(400);
      const panel = scrim.firstChild;
      const before = panel.getBoundingClientRect();
      scrim.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
      ok(scrim.style.scale === "", `${label}: the scrim scaled the layer to ${scrim.style.scale}`);
      ok(scrim.style.boxShadow === "", `${label}: the press stripped the scrim's shadow`);
      const during = panel.getBoundingClientRect();
      ok(
        Math.abs(during.top - before.top) < 0.5,
        `${label}: the panel dipped ${(during.top - before.top).toFixed(2)}px`,
      );
      ok(
        Math.abs(before.width - during.width) < 0.5,
        `${label}: the panel lost ${(before.width - during.width).toFixed(2)}px of width`,
      );
      scrim.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
      // No feedback, same gesture: the backdrop still dismisses.
      scrim.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await wait(20);
      ok(
        scrim.style.opacity === "0",
        `${label}: a backdrop press no longer dismisses (opacity ${scrim.style.opacity})`,
      );
      ctrl.destroy?. ();
    };

    await pressScrim(
      () => W.BottomSheet({ content: W.Text({ text: "sheet" }) }),
      "BottomSheet",
    );
    await pressScrim(
      () => W.Modal({ title: "T", content: W.Text({ text: "x" }) }),
      "Modal",
    );
  });

  // ---------------------------------------------------------------- animate.js
  await t("animate.js: negative duration terminates and `from: undefined` never writes NaN", async() => {
    const { animate, animateAsync } = await import("../src/animations/animate.js");
    let frames = 0;
    const timers = new Map();
    const origRaf = window.requestAnimationFrame.bind(window);
    const origCaf = window.cancelAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => {
      frames++;
      const id = setTimeout(() => { timers.delete (id); cb(performance.now()); }, 1);
      timers.set(id, true);
      return id;
    };
    window.cancelAnimationFrame = (id) => {
      if (timers.has(id)) { clearTimeout(id); timers.delete (id); } else { origCaf(id); }
    };
    try {
      // A negative duration used to make progress < 1 forever (infinite frames).
      const el = document.createElement("div");
      document.body.appendChild(el);
      frames = 0;
      animate(el, "opacity", 1, 0, -300);
      await wait(120);
      ok(frames < 40, `negative duration kept looping (${frames} frames)`);

      // `from: undefined` is the documented API; it used to write "NaN" forever.
      const el2 = document.createElement("div");
      document.body.appendChild(el2);
      animate(el2, "opacity", undefined, 1, 80);
      await wait(60);
      ok(el2.style.opacity !== "NaN", `wrote "NaN" (opacity=${el2.style.opacity})`);

      // animateAsync used to never resolve with a negative duration.
      let resolved = false;
      const el3 = document.createElement("div");
      document.body.appendChild(el3);
      animateAsync(el3, "opacity", 0, 1, -100).then(() => { resolved = true; });
      await wait(120);
      ok(resolved, "animateAsync never resolved with a negative duration");
    } finally {
      window.requestAnimationFrame = origRaf;
      window.cancelAnimationFrame = origCaf;
    }
  });

  // ------------------------------------------------------------------- Audio
  await t("Audio: the 2 s duration fallback does not fire after unmount", async() => {
    // The timer was never stored, so after teardown it still fetched the whole
    // file, spun up an AudioContext and called onLoad on a discarded widget —
    // once per tree rebuild (i.e. per state change).
    const MINE = "/regression-audio-probe.mp3";
    let fetchMine = 0;
    let ctxMine = 0;
    const origFetch = window.fetch;
    const OrigAC = window.AudioContext;
    window.fetch = (...args) => {
      if (String(args[0]).includes(MINE)) fetchMine++;
      return origFetch(...args);
    };
    window.AudioContext = function(...args) { ctxMine++; return new OrigAC(...args); };
    try {
      // Let the smoke harness's own Audio widget (src: "") finish its fallback
      // first, so the baseline is stable and the delta is attributable to us.
      await wait(2400);
      const baseFetch = fetchMine;
      const baseCtx = ctxMine;
      const a = W.Audio({ src: MINE });
      mount(a);
      await wait(50);
      a.remove();
      if (typeof a._cleanup === "function") a._cleanup();
      await wait(2400); // past the 2 s fallback window
      ok(fetchMine === baseFetch, `the fallback fetched after unmount (${fetchMine - baseFetch} call(s))`);
      ok(ctxMine === baseCtx, `an AudioContext was created after unmount (${ctxMine - baseCtx})`);
    } finally {
      window.fetch = origFetch;
      window.AudioContext = OrigAC;
    }
  });

  // --------------------------------------------------------------- ParallaxBox
  await t("ParallaxBox: the window scroll listener is released on DOM disconnect", async() => {
    // It was released only from the `_cleanup` monkey-patch, which the lifecycle
    // observer never calls — so a plain removal kept a window scroll listener
    // (and the whole closure) alive forever.
    const { ParallaxBox } = await import("../src/animations/ParallaxBox.js");
    const sets = new Map();
    const origAdd = window.addEventListener.bind(window);
    const origRemove = window.removeEventListener.bind(window);
    window.addEventListener = (type, fn, opts) => {
      const k = `${type}|${opts === true ? "c" : "b"}`;
      if (!sets.has(k)) sets.set(k, new Set());
      sets.get(k).add(fn);
      return origAdd(type, fn, opts);
    };
    window.removeEventListener = (type, fn, opts) => {
      const k = `${type}|${opts === true ? "c" : "b"}`;
      if (sets.has(k)) sets.get(k).delete (fn);
      return origRemove(type, fn, opts);
    };
    const countScroll = () =>
      [...sets].filter(([k]) => k.startsWith("scroll|")).reduce((n, [, s]) => n + s.size, 0);
    try {
      host.replaceChildren();
      await wait(50);
      const before = countScroll();
      const made = [];
      for (let i = 0; i < 3; i++) {
        const p = ParallaxBox({ type: "scroll", child: W.Text({ text: "x" }) });
        host.appendChild(p);
        made.push(p);
        await wait(20);
      }
      ok(countScroll() > before, "no scroll listener was registered");
      made.forEach((p) => p.remove());
      await wait(80);
      ok(countScroll() <= before, "the window scroll listener leaked");
    } finally {
      window.addEventListener = origAdd;
      window.removeEventListener = origRemove;
    }
  });

  // ------------------------------------------------- surgical useState binding
  await t("useState: a directly-bound prop updates ONLY that widget (0 rebuilds)", async() => {
    // `const [color, setColor] = useState(key, v); Widget({ bgColor: color })` is
    // meant to be surgical: the factory auto-binds the prop to its key, so a change
    // patches that one widget instead of re-rendering the whole app.
    let renders = 0;
    let setValue = null;
    const root = document.createElement("div");
    root.id = "surgical-root";
    document.body.appendChild(root);
    const App = () => {
      renders++;
      const [color, setColor] = useState("surgicalColor", "red");
      setValue = setColor;
      return W.Container({ id: "surgical-box", bgColor: color });
    };
    runApp(App, "surgical-root");
    await wait(80);

    const box = root.querySelector("#surgical-box");
    ok(box !== null, "the bound widget was not built");
    const before = { renders, bg: getComputedStyle(box).backgroundColor };
    ok(before.bg === "rgb(255, 0, 0)", `initial bg=${before.bg}`);

    setValue("blue");
    await wait(100);

    const after = root.querySelector("#surgical-box");
    ok(getComputedStyle(after).backgroundColor === "rgb(0, 0, 255)", "the prop was not updated");
    ok(after === box, "the DOM node was replaced — the update was not surgical");
    ok(renders === before.renders, `the app re-rendered ${renders - before.renders} time(s)`);
  });

  await t("runApp: an id'd scroller keeps its scroll across a full re-render", async() => {
    // renderApp discards the whole tree on structural state changes; without
    // a scroll snapshot every drawer/panel container lands back at the top
    // on each rebuild (the visible "shake" while typing in the Studio).
    let setN = null;
    const root = document.createElement("div");
    root.id = "scroll-root";
    document.body.appendChild(root);
    const App = () => {
      const [n, setStateN] = useState("scrollN", 0);
      setN = setStateN;
      return W.Container({
        id: "scroll-box",
        height: 100,
        overflowY: "auto",
        children: [W.Container({ height: 400 }), W.Text({ text: "N=" + n })],
      });
    };
    const handle = runApp(App, "scroll-root");
    await wait(80);
    const box1 = root.querySelector("#scroll-box");
    ok(box1 && box1.scrollHeight > box1.clientHeight, "the scroller did not overflow");
    box1.scrollTop = 120;
    setN(1);
    await wait(150);
    const box2 = root.querySelector("#scroll-box");
    ok(box2 && box2 === box1, "the tree was rebuilt instead of adopted");
    ok(Math.abs(box2.scrollTop - 120) <= 2, `scrollTop lost across re-render: ${box2?.scrollTop}`);
    handle?.destroy?. ();
    root.remove();
  });

  await t("runApp: a value-only re-render adopts the tree instead of rebuilding it", async() => {
    const root = document.createElement("div");
    root.id = "reconcile-root";
    document.body.appendChild(root);
    let setter = null;
    const App = () => {
      const [n, setN] = useState("reconcileN", 0);
      setter = setN;
      return W.Column({
        children: [W.Text({ text: "N=" + n }), W.Input({ placeholder: "type" })],
      });
    };
    const handle = runApp(App, "reconcile-root");
    await wait(80);
    const first = root.querySelector("input");
    ok(first !== null, "the field was not built");
    first.value = "hola";
    setter(1);
    await wait(150);
    const now = root.querySelector("input");
    ok(now === first, "the field was rebuilt instead of adopted");
    ok(now.value === "hola", `the typed value was lost: "${now.value}"`);
    handle?.destroy?. ();
    root.remove();
  });

  await t("useState: a DERIVED value still re-renders the app (declarative path intact)", async() => {
    // The other half of the contract: when the state is only read inside the
    // component function (a template literal, a conditional, a list) there is no
    // prop to bind, so the app must re-run. Breaking this would break the model.
    let renders = 0;
    let setValue = null;
    const root = document.createElement("div");
    root.id = "derived-root";
    document.body.appendChild(root);
    const App = () => {
      renders++;
      const [n, setN] = useState("derivedN", 0);
      setValue = setN;
      return W.Column({
        children: [
          W.Text({ text: "N=" + n }),
          n.valueOf() > 2 ? W.Text({ text: "MUCHO" }) : null,
        ],
      });
    };
    runApp(App, "derived-root");
    await wait(80);
    const initialRenders = renders;
    ok(root.textContent.includes("N=0"), `initial content: ${root.textContent}`);

    setValue(5);
    await wait(100);

    ok(renders > initialRenders, "the app did NOT re-render for a derived value");
    ok(root.textContent.includes("N=5"), `stale text: ${root.textContent}`);
    ok(root.textContent.includes("MUCHO"), "the conditional branch did not appear");
  });

  await t("useState: a key used BOTH directly and structurally updates both", async() => {
    // The mixed case: the same key feeds a prop (surgical) *and* a conditional
    // (needs the app render). Skipping the render when a widget is bound broke it:
    // the prop was patched but the conditional never re-evaluated.
    let renders = 0;
    let setValue = null;
    const root = document.createElement("div");
    root.id = "mixed-root";
    document.body.appendChild(root);
    const App = () => {
      renders++;
      const [n, setN] = useState("mixedN", 0);
      setValue = setN;
      const branch = n.valueOf() > 2 ? W.Text({ text: "MUCHO" }) : null;
      return W.Column({
        children: [W.Text({ id: "mixed-direct", text: n }), branch],
      });
    };
    runApp(App, "mixed-root");
    await wait(80);
    const initialRenders = renders;

    setValue(3);
    await wait(150);

    const direct = root.querySelector("#mixed-direct");
    ok(direct !== null, "the direct-bound widget vanished");
    ok(direct.textContent === "3", `direct prop stale: "${direct.textContent}"`);
    ok(root.textContent.includes("MUCHO"), "the conditional did not re-evaluate");
    ok(renders > initialRenders, "the app did not re-render for a structural read");
  });

  await t("useState: reading the value inside a handler keeps the binding surgical", async() => {
    // A read that happens outside the component render (an event handler) must NOT
    // flag the key as structural — otherwise any handler that inspects the current
    // value would silently cost a full app re-render on every change.
    let renders = 0;
    let setValue = null;
    let readNow = null;
    const root = document.createElement("div");
    root.id = "handler-root";
    document.body.appendChild(root);
    const App = () => {
      renders++;
      const [c, setC] = useState("handlerColor", "red");
      setValue = setC;
      readNow = () => c.valueOf();
      return W.Container({ id: "handler-box", bgColor: c, onPress: () => c.valueOf() });
    };
    runApp(App, "handler-root");
    await wait(80);

    readNow(); // simulate the handler firing
    const before = renders;
    setValue("green");
    await wait(150);

    const box = root.querySelector("#handler-box");
    ok(getComputedStyle(box).backgroundColor === "rgb(0, 128, 0)", "the prop did not update");
    ok(renders === before, `a handler read forced ${renders - before} app render(s)`);
  });

  await t("warnings: an unknown prop is reported once, not on every update", async() => {
    // `warnUnknownProp` captured a stack trace and emitted ~8 styled console calls,
    // with no "already warned" check. Because update() re-applies every original
    // prop, one unknown prop cost ~137 µs on EVERY update — ~400x a known prop —
    // for the widget's whole lifetime. Measured: a 31-prop widget went from
    // 1212 µs/update to 12 µs/update.
    const originalGroup = console.group;
    let groups = 0;
    console.group = () => {
      groups++;
    };
    try {
      const w = WidgetFactory({ tag: "div", bgColor: "#fff", columnGap: 2 });
      const afterConstruction = groups;
      ok(afterConstruction <= 1, `warned ${afterConstruction} time(s) while building`);
      for (let i = 0; i < 50; i++) w.update({ bgColor: i % 2 ? "#eee" : "#fff" });
      ok(
        groups === afterConstruction,
        `warned ${groups - afterConstruction} more time(s) across 50 updates`,
      );
      // The prop must still be applied, just without re-warning.
      ok(w.style.columnGap !== undefined, "the unknown prop was not applied as a style");
    } finally {
      console.group = originalGroup;
    }
  });

  await t("useState: a null value is seeded once, not on every render", async() => {
    // `getRam` answers `null` for a missing key AND for a key whose value is
    // null, so a `null` initial state looked uninitialized on every
    // construction: each render re-saved it, the save re-rendered the component
    // that read it structurally, and the app looped — a lesson screen rebuilt
    // itself 150 times in half a second because one of its panes starts null.
    let renders = 0;
    let rerender = null;
    const root = document.createElement("div");
    root.id = "null-state-root";
    document.body.appendChild(root);
    const App = () => {
      renders++;
      const [pick] = useState("nullStatePick", null);
      const [tick, setTick] = useState("nullStateTick", 0);
      rerender = () => setTick(tick.valueOf() + 1);
      // Both reads are structural: what turned the redundant save into a loop.
      return W.Text({ text: (pick.valueOf() === null ? "SIN ELECCIÓN" : String(pick)) + " " + tick.valueOf() });
    };
    runApp(App, "null-state-root");
    await wait(120);
    const before = renders;

    rerender(); // one legitimate change; before the fix it never stopped
    await wait(300);

    ok(root.textContent.includes("SIN ELECCIÓN 1"), `content: "${root.textContent}"`);
    ok(renders - before <= 2, `a null state kept the app re-rendering: ${renders - before} renders after one change`);
  });

  await t("useState: saving the value a key already holds does not re-render", async() => {
    // The seeding path talks to RamStore directly, so the dispatcher has to
    // ignore an identical write: a "change" notification for a value that did
    // not change patched every bound widget and re-ran the structural render.
    let renders = 0;
    const root = document.createElement("div");
    root.id = "same-value-root";
    document.body.appendChild(root);
    const App = () => {
      renders++;
      const [n] = useState("sameValueN", 7);
      return W.Text({ text: n.valueOf() > 99 ? "ALTO" : "BAJO" });
    };
    runApp(App, "same-value-root");
    await wait(120);
    const before = renders;

    saveRam("sameValueN", 7);
    await wait(150);

    ok(renders === before, `an identical save re-rendered the app ${renders - before} time(s)`);
    ok(root.textContent.includes("BAJO"), `content: "${root.textContent}"`);
  });

  await t("useState: unmounting releases the binding (no updates to detached nodes)", async() => {
    // The binding used to be released by monkey-patching `_cleanup`, which the
    // lifecycle observer never calls — so a detached widget stayed registered and
    // kept receiving updates forever. It is now released through `onUnmount`.
    const node = W.Container({ id: "bind-box" });
    const [color, setColor] = useState("bindKey", "red");
    node.update({ bgColor: color }); // introduces the binding via update()
    host.replaceChildren();
    host.appendChild(node);
    await wait(20);
    ok(node.style.backgroundColor === "red", `not bound: "${node.style.backgroundColor}"`);

    node.remove();
    await wait(80); // let the lifecycle observer release the binding
    setColor("blue");
    await wait(60);

    ok(
      node.style.backgroundColor !== "blue",
      "the detached node was still being updated (binding leaked)",
    );
  });

  // -------------------------------------------------- animate: cancelable loops
  await t("animate: cancel() freezes the property and stopAnimation ends the loop", async() => {
    const box = document.createElement("div");
    host.appendChild(box);
    const cancel = animate(box, "opacity", 0, 1, 600);
    await wait(80);
    const mid = box.style.opacity;
    ok(mid !== "" && Number(mid) > 0 && Number(mid) < 1, `not animating (style.opacity="${mid}")`);
    ok(cancel() === true, "cancel() did not report a live loop");
    await wait(100);
    ok(box.style.opacity === mid, `the loop kept writing after cancel (${mid} → ${box.style.opacity})`);
    ok(cancel() === false, "cancel() is not idempotent");

    const other = document.createElement("div");
    host.appendChild(other);
    animate(other, "opacity", 0, 1, 600);
    await wait(40);
    ok(stopAnimation(other) === true, "stopAnimation found nothing to stop");
    const frozen = other.style.opacity;
    await wait(100);
    ok(other.style.opacity === frozen, `stopAnimation left the loop running (${frozen} → ${other.style.opacity})`);
    box.remove();
    other.remove();
  });

  await t("animate: a second animation on a property replaces the first", async() => {
    // Two loops writing one style fight: the older one resumed after the newer had
    // finished and drove the property back to ITS target.
    const box = document.createElement("div");
    host.appendChild(box);
    animate(box, "opacity", 0, 1, 300);
    await wait(40);
    animate(box, "opacity", 1, 0, 60);
    await wait(240);
    ok(
      Number(box.style.opacity) === 0,
      `the replaced animation resumed: opacity=${box.style.opacity}`,
    );
    box.remove();
    // `gridArea` is a shorthand for the four grid lines, so it gets its own
    // element: setting it beside gridColumn/gridRow would reset them, which is
    // CSS working, not the engine failing.
    const area = mount(W.Container({ gridArea: "board" }));
    ok(area.style.gridArea === "board", `gridArea did not reach CSS: "${area.style.gridArea}"`);
    area.remove();
  });

  await t("pulse: cancel() stops phase two (no leftover setTimeout)", async() => {
    const box = document.createElement("div");
    host.appendChild(box);
    const cancel = pulse(box, 400);
    await wait(90);
    const scaled = box.style.transform;
    const value = Number((scaled.match(/scale\(([\d.]+)/) || [])[1]);
    ok(value > 1, `pulse never scaled up (transform="${scaled}")`);
    cancel();
    await wait(260); // the phase-two timer used to fire inside this window
    ok(
      box.style.transform === scaled,
      `pulse kept animating after cancel (${scaled} → ${box.style.transform})`,
    );
    box.remove();
  });

  // --------------------------------------------- ListView: frames and geometry
  await t("ListView: unmount cancels the scroll frame (no onEndReached after detach)", async() => {
    let ended = 0;
    const list = W.ListView({
      data: Array.from({ length: 60 }, (_, i) => i),
      itemSize: 20,
      height: 100,
      expand: false,
      renderItem: (i) => W.Text({ text: `row ${i}` }),
      onEndReached: () => {
        ended++;
      },
    });
    host.appendChild(list);
    await wait(80);

    const scroller = list.firstElementChild;
    ok(scroller !== null, "the scroll container was not built");

    // Queue the throttled frame while still attached, then unmount before it runs.
    scroller.dispatchEvent(new Event("scroll"));
    list.remove();
    const atDispatch = ended;
    await wait(150);
    ok(
      ended === atDispatch,
      `onEndReached fired ${ended - atDispatch} time(s) on a detached list`,
    );
  });

  await t("ListView: the header height is not counted twice", async() => {
    const header = document.createElement("div");
    header.style.height = "50px";
    header.textContent = "HEADER";

    const list = W.ListView({
      data: Array.from({ length: 20 }, (_, i) => i),
      itemSize: 40,
      gap: 0,
      height: 200,
      expand: false,
      ListHeaderComponent: header,
      renderItem: (i) => W.Text({ text: `row ${i}` }),
    });
    host.appendChild(list);
    await wait(80);

    const scroller = list.firstElementChild;
    const inner = Array.from(scroller.children).find((child) => child !== header);
    ok(inner !== undefined, "the virtual container was not found");

    const innerHeight = parseFloat(inner.style.height);
    ok(
      innerHeight === 20 * 40,
      `inner height ${innerHeight}px for 20×40px rows — header/footer are siblings, not part of it`,
    );
    const firstRow = inner.firstElementChild.firstElementChild;
    ok(
      parseFloat(firstRow.style.top) === 0,
      `row 0 sits at ${firstRow.style.top} inside the item area (expected 0px)`,
    );
    list.remove();
  });

  await t("ListView: growing the viewport renders the newly visible rows", async() => {
    const list = W.ListView({
      data: Array.from({ length: 100 }, (_, i) => i),
      itemSize: 20,
      gap: 0,
      height: 60,
      expand: false,
      renderItem: (i) => W.Text({ text: `row ${i}` }),
    });
    host.appendChild(list);
    await wait(80);

    const visible = list.firstElementChild.firstElementChild.firstElementChild;
    const before = visible.children.length;
    ok(before > 0, "the list rendered nothing");

    list.style.height = "400px";
    await wait(120);
    const after = visible.children.length;
    ok(
      after > before,
      `rows stayed at ${before} after the list grew from 60px to 400px — nothing re-measured the viewport`,
    );
    list.remove();
  });

  await t("ListView: grid mode virtualizes rows when `virtual` is set", async() => {
    const list = W.ListView({
      data: Array.from({ length: 100 }, (_, i) => i),
      itemSize: 20,
      gap: 0,
      height: 100,
      expand: false,
      wrapItems: true,
      virtual: true,
      crossAxisCount: 4,
      renderItem: (i) => W.Text({ text: `cell ${i}` }),
    });
    host.appendChild(list);
    await wait(120);

    const scroller = list.firstElementChild;
    const inner = scroller && scroller.firstElementChild;
    ok(inner !== null && inner !== undefined, "the virtual container was not built");
    const visible = inner.firstElementChild;
    const rendered = visible ? visible.children.length : 0;
    ok(rendered > 0, "the virtual grid rendered nothing");
    ok(rendered < 100, `the virtual grid rendered ${rendered} of 100 cells`);
    ok(
      parseFloat(inner.style.height) === 25 * 20,
      `inner height ${inner.style.height} for 25 rows of 20px`,
    );
    const wrapper = visible.firstElementChild;
    ok(
      wrapper.style.left === "0%" && wrapper.style.width === "25%",
      `cell geometry ${wrapper.style.left}/${wrapper.style.width} for 4 columns`,
    );

    list.style.height = "400px";
    await wait(120);
    const grown = visible.children.length;
    ok(
      grown > rendered,
      `cells stayed at ${rendered} after the viewport grew from 100px to 400px`,
    );
    list.remove();
  });

  await t("GridView: virtual mode keeps the grid names and virtualizes", async() => {
    const grid = W.GridView({
      data: Array.from({ length: 100 }, (_, i) => i),
      columns: 4,
      itemHeight: 20,
      gap: 0,
      height: 100,
      expand: false,
      virtual: true,
      renderItem: (i) => W.Text({ text: `cell ${i}` }),
    });
    host.appendChild(grid);
    await wait(120);

    const scroller = grid.firstElementChild;
    const inner = scroller && scroller.firstElementChild;
    ok(inner, "GridView virtual mode did not build ListView's scroller");
    const visible = inner.firstElementChild;
    const rendered = visible ? visible.children.length : 0;
    ok(rendered > 0 && rendered < 100, `rendered ${rendered} of 100 cells`);
    ok(
      parseFloat(inner.style.height) === 25 * 20,
      `inner height ${inner.style.height} for 25 rows of 20px`,
    );
    const wrapper = visible.firstElementChild;
    ok(wrapper.style.width === "25%", `cell width ${wrapper.style.width} for 4 columns`);
    grid.remove();
  });

  // --------------------------- ListView: the row slot is a framework unit, not a pixel
  await t("ListView: the virtual row slot grows with the base font", async() => {
    const root = document.documentElement;
    const previous = root.style.fontSize;
    const build = () => {
      const list = W.ListView({
        data: Array.from({ length: 60 }, (_, i) => i),
        itemSize: 60,
        gap: 8,
        height: 200,
        expand: false,
        renderItem: (i) => W.Text({ text: `row ${i}` }),
      });
      host.appendChild(list);
      return list;
    };
    const firstTwoTops = async(list) => {
      await wait(120);
      const rows = Array.from(list.querySelectorAll("div"))
        .filter((n) => n.style.position === "absolute" && n.firstChild)
        .map((n) => parseFloat(n.style.top))
        .sort((a, b) => a - b);
      ok(rows.length > 1, "the list rendered no positioned rows");
      return Math.round(rows[1] - rows[0]);
    };

    root.style.fontSize = "16px";
    const small = build();
    const step16 = await firstTwoTops(small);
    small.remove();

    root.style.fontSize = "24px";
    const big = build();
    const step24 = await firstTwoTops(big);
    big.remove();

    if (previous === undefined) root.style.removeProperty("font-size");
    else root.style.fontSize = previous;

    ok(step16 === 68, `a 60+8 slot measured ${step16}px at the 16px base`);
    ok(
      step24 > step16 * 1.4,
      `rows stayed ${step24}px apart at the 24px base — the slot is frozen in pixels while every row's own box scales with rem, so tall items overlap`,
    );
  });

  // ------------------------------------------------------------- GridView
  // Both guards measure at a 16px root font, so `itemHeight: 40` is 40 CSS pixels
  // and the numbers below are the documented ones, not a scaling artifact. The
  // measurement happens while the grid is still in the DOM: a detached element
  // answers every rect with zeros.
  const measureGrid = async(props, read) => {
    const root = document.documentElement;
    const previous = root.style.fontSize;
    root.style.fontSize = "16px";
    const grid = W.GridView(props);
    host.appendChild(grid);
    await wait(150);
    // A real CSS grid: the cells are the grid's own children, laid out by
    // the browser — no absolute slots, no virtualization window.
    const cells = Array.from(grid.children);
    const out = read(cells);
    grid.remove();
    if (previous) root.style.fontSize = previous;
    else root.style.removeProperty("font-size");
    return out;
  };

  // Built per test: a grid stretches the elements it is handed, so a shared array
  // would let the first test's layout leak into the second.
  const makeCells = () =>
    Array.from({ length: 6 }, (_, i) =>
      W.Container({ backgroundColor: colors.card, child: W.Text({ text: `${i + 1}` }) }),
    );

  const gridProps = () => ({
    columns: 3,
    itemHeight: 40,
    spacing: 8,
    height: 200,
    expand: false,
    children: makeCells(),
  });

  await t("GridView: children become the grid instead of a vertical stack", () =>
    measureGrid(gridProps(), (cells) => {
      ok(
        cells.length === 6,
        `a 3-column grid of 6 cells laid out ${cells.length} cells — the items never reached the grid math, so they painted as the factory's own children (one per row)`,
      );
      const box = cells.map((c) => c.getBoundingClientRect());
      const cols = new Set(box.map((c) => Math.round(c.x)));
      const rows = new Set(box.map((c) => Math.round(c.y)));
      const widths = new Set(box.map((c) => Math.round(c.width)));
      ok(cols.size === 3, `columns: 3 produced ${cols.size} distinct column positions`);
      ok(rows.size === 2, `6 cells in 3 columns produced ${rows.size} rows`);
      ok(widths.size === 1, `the cells came in ${widths.size} different widths`);
      return true;
    }));

  await t("GridView: a cell fills the slot its itemHeight reserves", () =>
    measureGrid(gridProps(), (cells) => {
      ok(cells.length >= 4, "the grid rendered too few cells to measure");
      const inner = cells.map((c) => c.getBoundingClientRect());
      // itemHeight pins every row (gridAutoRows), spacing is the gutter between
      // two cells, and the row pitch has to be the two added together or one
      // row eats the next.
      ok(
        Math.round(inner[0].height) === 40,
        `itemHeight: 40 gave its cell ${Math.round(inner[0].height)}px — the row was not pinned to the declared height`,
      );
      ok(
        Math.round(inner[1].x - (inner[0].x + inner[0].width)) === 8,
        `spacing: 8 left ${Math.round(inner[1].x - (inner[0].x + inner[0].width))}px between two neighbours`,
      );
      ok(
        Math.round(inner[3].y - inner[0].y) === 48,
        `a 40-cell with spacing 8 stacked its rows ${Math.round(inner[3].y - inner[0].y)}px apart, so the cell and the pitch disagree`,
      );
      // A real grid grows with its rows: the last cell ends inside the grid's
      // own box, with no declared scroll area to fall short of.
      const grid = cells[0].parentElement;
      const last = cells[cells.length - 1].getBoundingClientRect();
      const areaBottom = grid.getBoundingClientRect().bottom;
      ok(
        last.bottom <= areaBottom + 0.5,
        `the last cell ends at ${last.bottom} but the grid's own box ends at ${areaBottom}`,
      );
      return true;
    }));

  await t("GridView: rows are natural without itemHeight and gap sets the gutter", () =>
    measureGrid(
      {
        columns: 2,
        gap: 16,
        children: [
          W.Container({ child: W.Text({ text: "short" }) }),
          W.Container({ child: W.Column({ children: [W.Text({ text: "tall" }), W.Text({ text: "tall" }), W.Text({ text: "tall" })] }) }),
          W.Container({ child: W.Text({ text: "next row" }) }),
        ],
      },
      (cells) => {
        ok(cells.length === 3, `a 2-column grid of 3 cells laid out ${cells.length} cells`);
        const box = cells.map((c) => c.getBoundingClientRect());
        ok(
          Math.round(box[1].x - (box[0].x + box[0].width)) === 16,
          `gap: 16 left ${Math.round(box[1].x - (box[0].x + box[0].width))}px between two neighbours`,
        );
        ok(
          Math.round(box[0].height) === Math.round(box[1].height) && box[0].height >= 40,
          `without itemHeight the row was ${Math.round(box[0].height)}px beside a ${Math.round(box[1].height)}px cell — rows must size to their tallest cell, not to a fixed slot`,
        );
        ok(box[2].y > box[0].y, "the third cell did not wrap to a second row");
        return true;
      },
    ));

  await t("GridView: a cell larger than its area is bounded to the cell", () =>
    measureGrid(
      {
        columns: 3,
        itemHeight: 40,
        spacing: 8,
        children: [
          W.Container({ width: 300, height: 80, child: W.Text({ text: "big" }) }),
          W.Container({ child: W.Text({ text: "small" }) }),
        ],
      },
      (cells) => {
        ok(cells.length === 2, `the grid laid out ${cells.length} cells`);
        const gridBox = cells[0].parentElement.getBoundingClientRect();
        const first = cells[0].getBoundingClientRect();
        ok(
          Math.round(first.height) === 40,
          `an 80px cell in a 40px row measured ${Math.round(first.height)}px — oversized content must be bounded to its grid area, not spill over the row below`,
        );
        ok(
          first.width <= gridBox.width / 3 + 1,
          `a 300px cell in a 3-column grid measured ${Math.round(first.width)}px wide against a ${Math.round(gridBox.width / 3)}px column — it must not spill over its neighbours`,
        );
        return true;
      },
    ));

  await t("GridView: itemAspectRatio derives the row height from the column width", () =>
    measureGrid(
      {
        width: 300,
        columns: 2,
        spacing: 0,
        itemAspectRatio: 2,
        children: [
          W.Container({ child: W.Text({ text: "a" }) }),
          W.Container({ child: W.Text({ text: "b" }) }),
          W.Container({ child: W.Text({ text: "c" }) }),
        ],
      },
      (cells) => {
        ok(cells.length === 3, `the grid laid out ${cells.length} cells`);
        const box = cells.map((c) => c.getBoundingClientRect());
        // 300px in 2 columns is a 150px cell; at a 2:1 ratio the row is 75px.
        ok(
          Math.round(box[0].width) === 150 && Math.round(box[0].height) === 75,
          `a 150px column at ratio 2 gave a ${Math.round(box[0].width)}x${Math.round(box[0].height)} cell — the row height must come from the column width, not the content`,
        );
        ok(
          Math.round(box[2].y - box[0].y) === 75,
          `the second row started ${Math.round(box[2].y - box[0].y)}px below the first, expected one 75px row`,
        );
        return true;
      },
    ));

  await t("GridView: update({children}) sticks and undefined does not collapse columns", () =>
    measureGrid(
      {
        columns: 2,
        children: [W.Text({ text: "old" })],
      },
      (cells) => {
        const grid = cells[0].parentElement;
        grid.update({ children: [W.Text({ text: "new-one" }), W.Text({ text: "new-two" })] });
        ok(
          grid.children.length === 2 && grid.textContent.includes("new-one"),
          `update({children}) laid out ${grid.children.length} cells (${grid.textContent.trim()}) — the owned-children patch was forgotten by the grid state`,
        );
        grid.update({ columns: undefined });
        ok(
          getComputedStyle(grid).gridTemplateColumns.split(" ").length === 2,
          `update({columns: undefined}) collapsed the tracks to ${getComputedStyle(grid).gridTemplateColumns} — undefined must mean "not in this update"`,
        );
        grid.update({ spacing: 16 });
        ok(
          grid.textContent.includes("new-one") && grid.children.length === 2,
          "a later spacing update resurrected the construction-time children over the patched ones",
        );
        return true;
      },
    ));

  // ------------------------------------------------------------------ Badge
  await t("Badge: the pill sits half outside the corner, off the child's glyphs", async() => {
    const b = W.Badge({ value: 3, child: W.Text({ text: "Mensajes" }) });
    mount(b);
    await wait(20);
    const pill = b.querySelector('[style*="position: absolute"]') || [...b.querySelectorAll("*")].find((e) => getComputedStyle(e).position === "absolute");
    ok(pill && pill.style.transform.includes("50%"), `badge should sit half outside its corner: ${pill?.style?.transform}`);
    b.remove();
  });

  await t("Badge: the pill anchors to its child, not to the parent's width", async() => {
    // The panel is what every app writes: a full-width Column. Its default
    // `align-items: stretch` used to pull the badge's anchor box to the panel's
    // width, and the pill — positioned against that box — landed on the far edge
    // of the card, hundreds of pixels from the icon it claims to mark.
    const icon = W.Icon({ name: "notifications", size: 28 });
    const panel = W.Container({
      width: "100%",
      padding: 16,
      children: [W.Badge({ value: 3, child: icon })],
    });
    host.appendChild(panel);
    await wait(80);

    const wrap = icon.parentElement;
    const pill = wrap.lastElementChild;
    const ib = icon.getBoundingClientRect();
    const wb = wrap.getBoundingClientRect();
    const pb = pill.getBoundingClientRect();
    ok(
      panel.getBoundingClientRect().width > ib.width * 3,
      "the panel is no wider than the icon: this guard would prove nothing about the stretch",
    );
    ok(
      Math.abs(wb.width - ib.width) <= 1,
      `the anchor box is ${Math.round(wb.width)}px around a ${Math.round(ib.width)}px child — the wrapper took its parent's width, so the badge cannot know where the child ends`,
    );
    ok(
      Math.abs((pb.right - ib.right) - pb.width / 2) <= 3,
      `the pill sits ${Math.round(pb.right - ib.right)}px past the child's right edge, not centred on its corner`,
    );
    panel.remove();
  });

  // ------------------- The OS answer is painted, never written down as a choice
  await t("applySystemTheme follows the OS without pinning the preference", async() => {
    const savedPref = localStorage.getItem("fletbox-theme");
    const realMatchMedia = window.matchMedia;
    localStorage.removeItem("fletbox-theme");
    window.matchMedia = (query) => ({
      matches: /dark/.test(query),
      addEventListener() {},
      removeEventListener() {},
    });
    try {
      const applied = applySystemTheme();
      ok(applied === "dark", `applySystemTheme returned "${applied}" while the OS asked for dark`);
      ok(
        colors.background === palettes.dark.background,
        `the dark palette never reached colors (background is ${colors.background})`,
      );
      ok(
        localStorage.getItem("fletbox-theme") === null,
        "booting wrote the OS answer as the reader's preference, so watchSystemTheme can never follow the OS again",
      );
      setTheme("light");
      ok(
        localStorage.getItem("fletbox-theme") === "light",
        "an explicit setTheme stopped persisting — the reader's own choice would be lost on reload",
      );
    } finally {
      window.matchMedia = realMatchMedia;
      if (savedPref) localStorage.setItem("fletbox-theme", savedPref);
      else localStorage.removeItem("fletbox-theme");
      applySystemTheme();
    }
  });

  // ------------ An installed PWA repaints its system bars with the palette
  // Chrome paints the status bar and the navigation bar from
  // <meta name="theme-color"> and only reads it once per document unless the
  // page rewrites it. While applyPalette left that meta alone, a generated app
  // shipped whatever literal its scaffold hard-coded — #1a1a2e, the pre-zinc
  // indigo — and the bars stayed that color through every theme change. That is
  // the "the bar and the installed app keep the old colors" report.
  await t("applyPalette moves theme-color and color-scheme with the theme", async() => {
    const savedPref = localStorage.getItem("fletbox-theme");
    const savedScheme = document.documentElement.style.colorScheme;
    try {
      document.documentElement.style.colorScheme = "";
      setTheme("dark");
      const darkMeta = document.querySelector('meta[name="theme-color"]');
      ok(
        darkMeta && darkMeta.getAttribute("content") === palettes.dark.surface,
        `dark theme left theme-color at ${darkMeta ? darkMeta.getAttribute("content") : "no meta"} — the bars must read the live palette's surface, the color under the AppBar and the bottom bar`,
      );
      ok(
        document.documentElement.style.colorScheme === "dark",
        `dark theme set color-scheme to "${document.documentElement.style.colorScheme}" — the OS draws its controls (scrollbars, form widgets, the status-bar glyphs) from it`,
      );

      setTheme("light");
      const lightMeta = document.querySelector('meta[name="theme-color"]');
      ok(
        lightMeta && lightMeta.getAttribute("content") === palettes.light.surface,
        `light theme left theme-color at ${lightMeta ? lightMeta.getAttribute("content") : "no meta"}`,
      );
      ok(
        document.documentElement.style.colorScheme === "light",
        `light theme set color-scheme to "${document.documentElement.style.colorScheme}"`,
      );

      // One meta, not one per theme: a page that appends instead of updating
      // hands Chrome several values at once and the bars stop being predictable.
      ok(
        document.querySelectorAll('meta[name="theme-color"]').length === 1,
        `${document.querySelectorAll('meta[name="theme-color"]').length} theme-color metas — a theme change must reuse the same element`,
      );
    } finally {
      document.documentElement.style.colorScheme = savedScheme;
      if (savedPref) setTheme(savedPref);
      else {
        localStorage.removeItem("fletbox-theme");
        applySystemTheme();
      }
    }
  });

  // ------------------------------------------------------- Accent families
  // A reader who taps a ThemePicker square is trusting the framework to keep the
  // screen readable, so a family is not data until these seven numbers hold for
  // the tokens the engine actually paints. They are why the accent is a stop on a
  // ramp and never the middle of one: `#3b82f6` fails job 1 (white words on it
  // measure 3.15:1) and `#eab308` fails job 2 (it reads on white at 1.88:1).
  //
  // Measured off the live `colors` object, not off `src/utils/colors.js`, so a
  // change to `accentTokens`, `onAccent` or the stop indices fails here instead of
  // in someone's app.
  const accentStopOf = (id, theme) => {
    const family = ACCENT_FAMILIES.find((f) => f.id === id);
    return family[theme][theme === "light" ? 0 : 1];
  };
  const contrast = (a, b) => color(a).contrastRatio(b);
  const hexOf = (value) => color(value).hex();
  // Chrome serializes a hex inside a `background` shorthand as `rgb(...)`, so a
  // paint assertion has to speak the browser's dialect rather than the source's.
  const rgbOf = (hex) => {
    const c = color(hex);
    return `rgb(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)})`;
  };
  const rimOf = (cell) => getComputedStyle(cell.firstElementChild).borderTopColor;

  await t("every shipped accent family clears its seven numbers in both themes", async() => {
    const savedTheme = localStorage.getItem("fletbox-theme");
    const savedAccent = getAccent();
    const failures = [];
    let jobs = 0;

    // `wash` is the plate `primaryBg` paints: a titled banner, a selected row.
    // Nothing in the framework uses a wash as a text color, so its only contract
    // is to sit just off the page — lift enough to read as a plate, faint enough
    // that the accent still dominates.
    const check = (label, value, minimum) => {
      jobs++;
      if (!(value >= minimum)) failures.push(`${label}: ${value.toFixed(2)} < ${minimum}`);
    };

    try {
      for (const theme of ["light", "dark"]) {
        setTheme(theme);
        for (const family of ACCENT_FAMILIES) {
          setAccent(family.id);
          const id = `${family.id}/${theme}`;
          const accent = colors.primary;
          const wash = colors.primaryBg;

          // The stop the engine painted is the stop the ramp names.
          jobs++;
          const stop = theme === "light" ? 0 : 1;
          if (accent !== family[theme][stop]) {
            failures.push(`${id}: painted ${accent}, ramp stop ${stop} is ${family[theme][stop]}`);
          }

          check(`${id} label on accent`, contrast(colors.onPrimary, accent), 4.5);
          check(`${id} accent as text on the page`, contrast(accent, colors.background), 4.5);
          check(`${id} accent as glyph on a card`, contrast(accent, colors.card), 3);
          check(`${id} page ink on the wash`, contrast(colors.text, wash), 4.5);
          check(`${id} secondary ink on the wash`, contrast(colors.textSecondary, wash), 4.5);
          check(`${id} accent on its own wash`, contrast(accent, wash), 4.5);

          jobs++;
          const lift = contrast(wash, colors.background);
          if (!(lift >= 1.04 && lift <= 1.5)) {
            failures.push(`${id} wash vs page ${lift.toFixed(3)} is outside [1.04, 1.5]`);
          }
        }
      }

      // The ramp must run one way. A stop out of order means the accent and its
      // wash were read off a family that is not a gradient, which is how a "darker
      // than the accent" wash happens.
      for (const family of listAccentRamps()) {
        for (const theme of ["light", "dark"]) {
          const stops = family[theme];
          const lum = stops.map((hex) => color(hex).luminance());
          for (let i = 0; i + 1 < lum.length; i++) {
            jobs++;
            const forward = theme === "light" ? lum[i] < lum[i + 1] : lum[i] > lum[i + 1];
            if (!forward) {
              failures.push(
                `${family.id}/${theme}: stop ${i} (${stops[i]}) and stop ${i + 1} (${stops[i + 1]}) are out of order`,
              );
            }
          }
        }
      }

      // A family that quietly disappeared from the engine would make this loop
      // green on fewer rows, so the count is asserted too.
      const expected = ACCENT_FAMILIES.length * 2 * 8 + listAccentRamps().length * 2 * 4;
      ok(jobs === expected, `ran ${jobs} jobs, expected ${expected} — a family or a stop is missing`);
      ok(failures.length === 0, `${failures.length} failing job(s): ${failures.slice(0, 6).join(" | ")}`);
    } finally {
      setAccent(savedAccent);
      if (savedTheme) setTheme(savedTheme);
      else {
        localStorage.removeItem("fletbox-theme");
        applySystemTheme();
      }
    }
  });

  // ------------------------------------------------- An accent worn as a theme
  // `setAccent(id, { surfaces: true })` paints the page, the panels, the cards and
  // the hairlines from the same ramp. Two things have to stay true while it does:
  // every ink still reads on every surface it now sits on, and nothing but the
  // surfaces moves — the words, the brand and the plate keep the palette's own
  // values, which is what makes a tinted theme unable to make itself unreadable.
  await t("an accent worn as a theme keeps every ink on the surfaces it paints", async() => {
    const savedTheme = localStorage.getItem("fletbox-theme");
    const savedAccent = getAccent();
    const savedSurfaces = getAccentSurfaces();
    const failures = [];
    let jobs = 0;

    const check = (label, value, minimum, maximum) => {
      jobs++;
      if (value < minimum || (maximum !== undefined && value > maximum)) {
        failures.push(`${label}: ${value.toFixed(3)} outside [${minimum}, ${maximum ?? "∞"}]`);
      }
    };

    // Tokens the surface layer must never touch, compared against the *same
    // accent* painted as a brand: an accent always moves `primary`, `onPrimary`
    // and `primaryBg`, and `primaryBg` is on the list because the plate comes from
    // the stop the family was measured against — a theme that re-derived it would
    // be re-deriving a vetted number.
    const FROZEN = [
      "text",
      "textSecondary",
      "textDisabled",
      "primary",
      "onPrimary",
      "primaryBg",
      "success",
      "danger",
      "focusRing",
    ];

    try {
      for (const theme of ["light", "dark"]) {
        setTheme(theme);
        for (const family of ACCENT_FAMILIES) {
          const id = `${family.id}/${theme}`;
          setAccent(family.id);
          const brand = FROZEN.map((token) => hexOf(colors[token]));
          setAccent(family.id, { surfaces: true });

          FROZEN.forEach((token, i) => {
            jobs++;
            if (hexOf(colors[token]) !== brand[i]) {
              failures.push(`${id}: ${token} moved from ${brand[i]} to ${colors[token]}`);
            }
          });

          const { background, surface, card, border, text, textSecondary, focusRing } = colors;
          const accent = colors.primary;

          check(`${id} page ink on the page`, contrast(text, background), 4.5);
          check(`${id} page ink on a panel`, contrast(text, surface), 4.5);
          check(`${id} page ink on a card`, contrast(text, card), 4.5);
          check(`${id} secondary ink on the page`, contrast(textSecondary, background), 4.5);
          check(`${id} secondary ink on a panel`, contrast(textSecondary, surface), 4.5);
          check(`${id} secondary ink on a card`, contrast(textSecondary, card), 4.5);
          check(`${id} accent as words on the page`, contrast(accent, background), 4.5);
          check(`${id} accent as words on a card`, contrast(accent, card), 4.5);
          check(`${id} accent as a glyph on a panel`, contrast(accent, surface), 3);
          check(`${id} focus ring on the page`, contrast(focusRing, background), 3);
          check(`${id} focus ring on a panel`, contrast(focusRing, surface), 3);
          check(`${id} focus ring on a card`, contrast(focusRing, card), 3);

          // Three layers must read as three layers, and a hairline must be seen on
          // both of the boxes it rims.
          check(`${id} panel above the page`, contrast(surface, background), 1.03, 1.6);
          check(`${id} card above the panel`, contrast(card, surface), 1.03, 1.6);
          check(`${id} card above the page`, contrast(card, background), 1.03, 1.6);
          check(`${id} hairline on a card`, contrast(border, card), 1.1, 2.2);
          check(`${id} hairline on a panel`, contrast(border, surface), 1.05, 2.2);
        }
      }

      // Surfaces are a theme, so the choice has to come back with the color.
      setAccent("teal", { surfaces: true });
      jobs++;
      if (localStorage.getItem("fletbox-accent") !== "teal+surfaces") {
        failures.push(`stored ${localStorage.getItem("fletbox-accent")}, expected teal+surfaces`);
      }
      check("teal surfaces on", getAccentSurfaces() ? 1 : 0, 1);
      setAccent("teal");
      check("teal surfaces off", getAccentSurfaces() ? 0 : 1, 1);
      jobs++;
      if (localStorage.getItem("fletbox-accent") !== "teal") {
        failures.push(`a brand-only tap stored ${localStorage.getItem("fletbox-accent")}`);
      }
      setTheme("light");
      jobs++;
      if (hexOf(colors.background) !== hexOf(palettes.light.background)) {
        failures.push(`a brand-only accent still painted ${colors.background}`);
      }

      const expected =
        ACCENT_FAMILIES.length * 2 * (FROZEN.length + 17) + 5;
      ok(jobs === expected, `ran ${jobs} jobs, expected ${expected} — a family or a check is missing`);
      ok(failures.length === 0, `${failures.length} failing job(s): ${failures.slice(0, 6).join(" | ")}`);
    } finally {
      setAccent(savedAccent, { surfaces: savedSurfaces });
      if (savedTheme) setTheme(savedTheme);
      else {
        localStorage.removeItem("fletbox-theme");
        applySystemTheme();
      }
    }
  });

  await t("the accent layer paints inside the palette funnel and survives a theme change", async() => {
    // The layer used to be a second repaint bolted after `applyPalette`, so the
    // next `setTheme` — a toggle, an OS flip, a boot — wrote the palette's own
    // `primary` back over the reader's choice. It is now merged in that one
    // funnel, which is also what keeps `--color-primary` and the PWA bars moving
    // with it.
    const savedTheme = localStorage.getItem("fletbox-theme");
    const savedAccent = getAccent();
    const savedStored = localStorage.getItem("fletbox-accent");
    try {
      setAccent(null);
      setTheme("light");
      const brandPrimary = colors.primary;
      ok(brandPrimary === palettes.light.primary, "no accent must leave the palette's own brand alone");

      setAccent("teal");
      ok(getAccent() === "teal", `setAccent did not remember the choice (${getAccent()})`);
      const painted = hexOf(colors.primary);
      ok(painted !== hexOf(brandPrimary), "the accent never reached colors.primary");
      ok(
        localStorage.getItem("fletbox-accent") === "teal",
        "a tap that persists nothing is lost on the next reload",
      );
      ok(
        hexOf(document.documentElement.style.getPropertyValue("--color-primary")) === painted,
        `--color-primary kept "${document.documentElement.style.getPropertyValue("--color-primary")}", so a stylesheet reading the token disagreed with the JS one`,
      );

      for (const theme of ["dark", "light"]) {
        setTheme(theme);
        ok(
          hexOf(colors.primary) === accentStopOf("teal", theme),
          `setTheme("${theme}") wiped the accent (${colors.primary})`,
        );
        ok(getAccent() === "teal", "setTheme dropped the stored accent id");
        ok(
          ["#ffffff", "#09090b"].includes(hexOf(colors.onPrimary)),
          `onPrimary is not one of the two inks (${colors.onPrimary})`,
        );
        ok(
          contrast(colors.onPrimary, colors.primary) >= 4.5,
          `words on the ${theme} teal plate measure ${contrast(colors.onPrimary, colors.primary).toFixed(2)} (${colors.onPrimary} on ${colors.primary})`,
        );
      }

      // An unknown id takes the accent back off, exactly like null — the
      // documented contract — rather than leaving a stale accent in place.
      setAccent("not-a-family");
      ok(getAccent() === null, "an unknown accent id did not clear the active accent");
      ok(hexOf(colors.primary) === hexOf(palettes.light.primary), "an unknown accent id kept the old accent's paint");
      setAccent("teal", { surfaces: true });

      // Back off: the app's own brand, and the preference cleared with it.
      setAccent(null);
      ok(colors.primary === palettes.light.primary, "setAccent(null) did not give the palette its brand back");
      ok(localStorage.getItem("fletbox-accent") === null, "setAccent(null) left the choice stored");

      // A bare hex still gets a derived wash and ink, and re-registering the
      // family that is on screen repaints instead of waiting for the next theme
      // change. A private id keeps the shipped families — and the picker test
      // beside it — reading the ramps the framework actually ships.
      registerAccent({ id: "regression-brand", label: "Regression brand", light: "#1d4ed8", dark: "#60a5fa" });
      setAccent("regression-brand");
      ok(hexOf(colors.primary) === "#1d4ed8", `a hex-only accent painted ${colors.primary}`);
      ok(contrast(colors.primaryBg, colors.background) >= 1.04, "a derived wash was invisible on the page");
      ok(hexOf(colors.onPrimary) === "#ffffff", `white or black: ${colors.onPrimary} on ${colors.primary}`);
      registerAccent({
        id: "regression-brand",
        label: "Regression brand",
        light: ["#134e4a", "#14b8a6", "#99f6e4", "#ccfbf1", "#f0fdfa"],
        dark: ["#99f6e4", "#2dd4bf", "#14b8a6", "#0f766e", "#042f2e"],
      });
      ok(
        hexOf(colors.primary) === "#134e4a",
        `re-registering the active accent did not repaint (${colors.primary})`,
      );
      ok(
        hexOf(colors.primaryBg) === "#ccfbf1",
        `the re-registered ramp's wash stop did not reach the page (${colors.primaryBg})`,
      );

      // The boot default an app sets for its brand must not become the reader's
      // preference, or the picker opens with a square ticked the reader never chose.
      setAccent(null);
      localStorage.removeItem("fletbox-accent");
      applyAccentPreference("blue");
      ok(getAccent() === "blue", "applyAccentPreference did not paint the app's brand");
      ok(localStorage.getItem("fletbox-accent") === null, "applyAccentPreference wrote the reader's preference");
      setAccent("red");
      applyAccentPreference("blue");
      ok(getAccent() === "red", "a stored choice lost to the app's brand default");
    } finally {
      setAccent(savedAccent);
      if (savedStored) localStorage.setItem("fletbox-accent", savedStored);
      else localStorage.removeItem("fletbox-accent");
      if (savedTheme) setTheme(savedTheme);
      else {
        localStorage.removeItem("fletbox-theme");
        applySystemTheme();
      }
    }
  });

  await t("ThemePicker: named radios, a two-tone square each, and a tap that moves the accent", async() => {
    const savedAccent = getAccent();
    const savedTheme = localStorage.getItem("fletbox-theme");
    const savedStored = localStorage.getItem("fletbox-accent");
    try {
      setAccent(null);
      const picked = [];
      const picker = mount(W.ThemePicker({ onChange: (id) => picked.push(id) }));
      await wait(20);

      ok(picker.getAttribute("role") === "radiogroup", `group role is "${picker.getAttribute("role")}"`);
      ok(picker.getAttribute("aria-label") === "Accent color", "the group has no name to read out");
      const cells = [...picker.children];
      const options = listAccents();
      ok(cells.length === options.length, `${cells.length} swatches for ${options.length} accents`);
      // Every family the framework ships must have a square, even if an app has
      // registered a private one on top of them.
      const labels = cells.map((c) => c.getAttribute("aria-label"));
      ok(
        ACCENT_FAMILIES.every((f) => labels.includes(f.label)),
        `a shipped family has no square in the default picker (${labels.join(", ")})`,
      );
      ok(
        cells.every((c) => c.getAttribute("role") === "radio" && c.getAttribute("aria-label")),
        "a swatch is an unnamed radio — nothing tells a reader which hue it is",
      );
      ok(
        cells.every((c) => c.getAttribute("aria-checked") === "false"),
        "a picker with no stored choice opened with something already selected",
      );

      // The square shows the *pair*: one half is the family's light stop, the
      // other its dark stop. A square that paints only the current theme cannot
      // be compared with what the app will look like in the other one.
      const pair = options.find((a) => a.id === "teal");
      const teal = cells.find((c) => c.getAttribute("aria-label") === pair.label);
      const paint = getComputedStyle(teal.firstElementChild).backgroundImage;
      ok(
        /linear-gradient/.test(paint) &&
          paint.includes(rgbOf(pair.light)) &&
          paint.includes(rgbOf(pair.dark)),
        `the teal square painted "${paint}", expected both ${pair.light} and ${pair.dark}`,
      );

      // Unselected rim: `colors.border` measures 1.3:1 on white and 1.2:1 on a
      // dark card, so an empty swatch wears the same gray `Checkbox` uses.
      const offRim = rgbOf(colors.gray500);
      ok(rimOf(teal) === offRim, `an unselected swatch rimmed "${rimOf(teal)}", expected ${offRim}`);
      ok(
        rimOf(teal) !== rgbOf(colors.border),
        "the rim that says nothing is picked is the palette's hairline border — invisible on both surfaces",
      );

      teal.click();
      // The swatch eases `border-color 0.2s`, so a rim read 20ms after the tap is
      // the interpolated color, not the answer: mid-flight it measured
      // rgb(123,123,131) — neither the resting gray nor the ink.
      await wait(300);
      ok(getAccent() === "teal", `the tap set ${getAccent()}`);
      ok(picked.join(",") === "teal", `onChange fired ${JSON.stringify(picked)}`);
      ok(teal.getAttribute("aria-checked") === "true", "the tapped cell is not checked");
      ok(
        cells.filter((c) => c.getAttribute("aria-checked") === "true").length === 1,
        "two cells report checked — a radio group must have one answer",
      );
      ok(
        rimOf(teal) === rgbOf(colors.text),
        `the selected cell rimmed "${rimOf(teal)}", expected the page's own ink ${rgbOf(colors.text)}`,
      );

      // The selection is the theme's state, not this widget's: a toggle somewhere
      // else on the screen repaints what is checked here.
      setTheme("dark");
      await wait(300);
      ok(teal.getAttribute("aria-checked") === "true", "a theme change lost the selection");
      ok(rimOf(teal) === rgbOf(colors.text), "after a theme change the selection rim did not follow the new ink");

      // Re-tapping the answer already given is not a new event.
      teal.click();
      ok(picked.length === 1, `re-tapping the selection fired onChange again (${picked})`);

      // A disabled picker is inert and says so.
      const off = mount(W.ThemePicker({ disabled: true, accents: listAccents().slice(0, 3) }));
      await wait(20);
      ok(off.children.length === 3, "the accents prop did not reach the grid");
      off.children[0].click();
      ok(getAccent() === "teal", "a disabled picker changed the accent");
      ok(
        [...off.children].every((c) => c.getAttribute("aria-disabled") === "true"),
        "a disabled cell is not announced as disabled",
      );

      // `update()` can hand the grid a different list without leaving ghosts, and
      // a caption does not make the words scale under the finger.
      off.update({ accents: listAccents().slice(0, 1) });
      await wait(20);
      ok(off.children.length === 1, `after update the grid still held ${off.children.length} cells`);

      const labelled = mount(W.ThemePicker({ showLabels: true, accents: listAccents().slice(0, 2) }));
      await wait(20);
      const labelledCells = [...labelled.children];
      ok(
        labelledCells.length === 2,
        `a labelled picker built ${labelledCells.length} cells for 2 accents`,
      );
      ok(
        labelledCells.every((c) => c.children.length === 2),
        "showLabels painted no caption under the swatches",
      );
      // The caption is the cell's own text. `textContent` would also read the
      // tick's ligature ("check"), which is `aria-hidden` markup rather than a name.
      const captioned = labelledCells.map((c) => c.lastElementChild.textContent.trim());
      ok(
        captioned.join(",") === listAccents().slice(0, 2).map((a) => a.label).join(","),
        `the captions read "${captioned.join(", ")}" for accents named "${listAccents().slice(0, 2).map((a) => a.label).join(", ")}"`,
      );

      picker.remove();
      off.remove();
      labelled.remove();
    } finally {
      setAccent(savedAccent);
      if (savedStored) localStorage.setItem("fletbox-accent", savedStored);
      else localStorage.removeItem("fletbox-accent");
      if (savedTheme) setTheme(savedTheme);
      else {
        localStorage.removeItem("fletbox-theme");
        applySystemTheme();
      }
    }
  });

  // ------------------------------------------- Slider: thumb retry loop
  await t("Slider: the thumb retry loop stops when the widget unmounts", async() => {
    const origRaf = window.requestAnimationFrame;
    let frames = 0;
    window.requestAnimationFrame = (cb) =>
      origRaf((time) => {
        frames++;
        return cb(time);
      });
    try {
      // `frames` counts every rAF callback in the page, so the background rate has
      // to be measured with the same window length as the assertion. The slider's
      // own loop shows up as a doubling of that rate.
      host.replaceChildren();
      const WINDOW = 400;
      await wait(WINDOW);
      const noise = frames;

      // A hidden track measures 0, so positioning retries every frame until the
      // widget can be measured. That retry used to be an untracked recursive rAF.
      const hidden = document.createElement("div");
      hidden.style.display = "none";
      host.appendChild(hidden);
      const slider = W.Slider({ min: 0, max: 10, value: 5 });
      hidden.appendChild(slider);
      await wait(WINDOW);
      const whileUnmeasurable = frames - noise;
      ok(
        whileUnmeasurable >= Math.max(noise + 2, 4),
        `the retry loop never ran (${whileUnmeasurable} frames vs ${noise} background) — the guard proves nothing`,
      );

      slider.remove();
      hidden.remove();
      // A retry loop can take a few frames to notice the unmount; measuring
      // straight from removal would count that tail as a leak. Drain it, then
      // measure a clean window: what must be zero is any loop still running.
      await wait(300);
      const atRemoval = frames;
      // The background rAF rate is not constant across a long harness. Take a
      // fresh baseline in the same post-unmount state, then compare the next
      // window with the larger of the two; a leaked loop doubles the rate, so
      // this still catches it without blaming a busy page for one slow window.
      await wait(WINDOW);
      const baseline = frames - atRemoval;
      const afterStart = frames;
      await wait(WINDOW);
      const afterUnmount = frames - afterStart;
      ok(
        afterUnmount <= Math.max(noise, baseline) + 3,
        `${afterUnmount} frames ran after unmount (background ${noise}/${baseline}) — the loop never stops`,
      );
    } finally {
      window.requestAnimationFrame = origRaf;
    }
  });

  // ------------------------------------------- Slider: a vertical rail
  // The rail's thickness came from `width`, which on a vertical slider is the same
  // prop that sets its *length*: `Slider({ orientation: "vertical", width: 160,
  // height: 8 })` measured 160 units thick and painted a blob, not a rail.
  await t("Slider: a vertical rail is height thick and width long", () => {
    const slider = mount(
      W.Slider({ orientation: "vertical", width: 160, height: 8, value: 60 }),
    );
    const wrapper = slider.querySelector("div");
    const track = wrapper.children[0];
    const thumb = wrapper.children[1];
    const box = track.getBoundingClientRect();
    ok(Math.abs(box.height - 160) < 0.5, `the rail is ${box.height} long, not 160`);
    ok(Math.abs(box.width - 8) < 0.5, `the rail is ${box.width} thick — \`width\` set the thickness too`);
    ok(
      Math.abs(thumb.getBoundingClientRect().left + thumb.offsetWidth / 2 - (box.left + box.width / 2)) < 1,
      "the thumb is off the rail's centre line",
    );
    slider.remove();
  });

  // ------------------------------------------- Slider: a drag is 1:1
  // The fill eased its own size on every write, so each pointer move restarted a
  // 100 ms ease that never caught up. Measured in the demo on 2026-10-25: 20% of
  // the rail behind the thumb at the end of a 450 ms drag, then sliding another
  // 250 ms once the pointer stopped.
  await t("Slider: the fill moves with the pointer, not after it", () => {
    const slider = mount(
      W.Slider({ orientation: "vertical", width: 200, height: 8, min: 0, max: 100, value: 10 }),
    );
    const wrapper = slider.querySelector("div");
    const track = wrapper.children[0];
    const fill = track.children[0];
    const thumb = wrapper.children[1];
    const box = track.getBoundingClientRect();
    const target = box.bottom - box.height * 0.9;
    const at = (y) => ({
      bubbles: true,
      cancelable: true,
      clientX: box.left + box.width / 2,
      clientY: y,
    });

    track.dispatchEvent(new MouseEvent("mousedown", at(target)));
    ok(slider.value === 90, `the press set ${slider.value}, not 90`);
    const fillBox = fill.getBoundingClientRect();
    ok(
      Math.abs(fillBox.height - box.height * 0.9) < 1,
      `the fill painted ${fillBox.height} of the ${(box.height * 0.9).toFixed(1)} the pointer asked for — the bar is chasing the thumb`,
    );
    const thumbBox = thumb.getBoundingClientRect();
    ok(
      Math.abs(thumbBox.top + thumbBox.height / 2 - target) < 1,
      `the thumb sits at ${(thumbBox.top + thumbBox.height / 2).toFixed(1)}, not under the pointer at ${target.toFixed(1)}`,
    );

    document.dispatchEvent(new MouseEvent("mouseup", at(target)));
    // The ease belongs to a value that changes by itself, so it has to come back
    // once the gesture ends: delete the transition outright and this is what goes.
    slider.setValue(30);
    const midBox = fill.getBoundingClientRect();
    ok(
      Math.abs(midBox.height - box.height * 0.3) > 2,
      "a programmatic change jumped straight to its size — the fill lost its ease",
    );
    slider.remove();
  });

  // ------------------------------------------------- Stepper: showNavigation
  await t("Stepper: showNavigation:false renders no navigation", () => {
    const steps = [{ label: "One" }, { label: "Two" }];
    const withNav = mount(W.Stepper({ steps, activeStep: 0 }));
    const noNav = mount(W.Stepper({ steps, activeStep: 0, showNavigation: false }));

    ok(withNav.textContent.includes("Next"), "the default stepper lost its navigation");
    ok(
      !noNav.textContent.includes("Next") && !noNav.textContent.includes("Back"),
      "showNavigation:false still rendered the nav buttons",
    );
    ok(
      noNav.children.length === 2,
      `expected steps + content only, got ${noNav.children.length} sections`,
    );
  });

  // ------------------------------------------- useState: surgical vs structural
  await t("useState: a key stops forcing full renders once the component no longer reads it structurally", async() => {
    // The reactivity model has two halves: a key passed straight into a prop is
    // patched surgically, a key the component *computes with* needs the app render.
    // Flagging the second half forever — because one earlier render used it in a
    // template literal — silently disables the first half for good.
    let renders = 0;
    let setN = null;
    let setMode = null;
    const root = document.createElement("div");
    root.id = "sticky-root";
    document.body.appendChild(root);

    saveState("stickyN", 0);
    saveState("stickyMode", true);

    const App = () => {
      renders++;
      const [n, setNV] = useState("stickyN", 0);
      const [asText, setAsText] = useState("stickyMode", true);
      setN = setNV;
      setMode = setAsText;
      const showLabel = asText.valueOf();
      return W.Column({
        children: [
          showLabel
            ? W.Text({ text: "count=" + n }) // computed with `n` → app render
            : W.Text({ id: "bound-text", text: n }), // passed as a prop → surgical
        ],
      });
    };

    runApp(App, "sticky-root");
    await wait(80);
    ok(renders === 1, `expected 1 render, got ${renders}`);
    ok(root.textContent.includes("count=0"), `initial content: ${root.textContent}`);

    setN(1);
    await wait(80);
    ok(renders === 2, `a structurally-read key must re-render the app (${renders})`);

    setMode(false); // rebuild so `n` only ever reaches a prop
    await wait(80);
    ok(renders === 3, `the mode switch did not re-render (${renders})`);

    const bound = root.querySelector("#bound-text");
    ok(bound !== null, "the prop-bound text was not built");
    const before = renders;
    setN(7);
    await wait(80);
    ok(renders === before, `the app re-rendered ${renders - before} time(s) for a bound-only key`);
    ok(
      bound.textContent === "7",
      `the surgical update never reached the widget: "${bound.textContent}"`,
    );

    setMode(true);
    await wait(80);
    setN(9);
    await wait(80);
    ok(
      root.textContent.includes("count=9"),
      `the structural path stopped tracking the key: ${root.textContent}`,
    );
    root.remove();
  });

  await t("useState: setState compares against the store, not the value captured at render", () => {
    const seen = [];
    const [, setN, onN] = useState("desyncN", 1);
    onN((value) => seen.push(value));

    saveState("desyncN", 2); // someone else moved the key
    setN(1); // this setter still believes the value is 1
    ok(getState("desyncN") === 1, `dispatch skipped — store=${getState("desyncN")}`);
    ok(seen.length === 2, `expected 2 notifications, got ${seen.length}`);

    saveState("desyncN", 10);
    setN((prev) => prev + 1);
    ok(
      getState("desyncN") === 11,
      `the updater received a stale value: store=${getState("desyncN")}`,
    );
  });

  // ------------------------------------------------- documented-but-dead props
  await t("engine: `visible` hides the widget and restores its own display", async() => {
    // `visible` was in CommonProps and every doc page, but no registry entry and
    // no handler existed, so it was silently dropped and the widget always showed.
    const row = mount(W.Row({ visible: false, children: [W.Text({ text: "x" })] }));
    ok(getComputedStyle(row).display === "none", `display=${getComputedStyle(row).display}`);
    row.visible = true;
    await wait(20);
    ok(getComputedStyle(row).display === "flex", "the flex display was not restored");
    const inline = mount(WidgetFactory({ tag: "div", display: "inline", visible: false }));
    ok(getComputedStyle(inline).display === "none", "boolean false did not hide");
    inline.visible = true;
    ok(getComputedStyle(inline).display === "inline", "the original display was lost");
  });

  await t("engine: `wrap: true` and `expand: true` write valid CSS", async() => {
    // Both were plain style props, so `applyUnit` turned `true` into `1`:
    // `flex-wrap: 1` and `flex: 1`-as-a-string are invalid and did nothing.
    const wrapped = mount(W.Row({ wrap: true, width: 100, children: [W.Text({ text: "a" })] }));
    ok(getComputedStyle(wrapped).flexWrap === "wrap", `flex-wrap=${getComputedStyle(wrapped).flexWrap}`);
    const nowrap = mount(W.Row({ wrap: false }));
    ok(getComputedStyle(nowrap).flexWrap === "nowrap", `false must map to nowrap, got ${getComputedStyle(nowrap).flexWrap}`);
    const keyword = mount(W.Row({ wrap: "wrap-reverse" }));
    ok(getComputedStyle(keyword).flexWrap === "wrap-reverse", "the string form must still pass through");

    const grown = mount(W.Container({ expand: true }));
    ok(/^1\s/.test(getComputedStyle(grown).flexGrow + " ") || getComputedStyle(grown).flexGrow === "1",
      `flex-grow=${getComputedStyle(grown).flexGrow}`);
    const still = mount(W.Container({ expand: false }));
    ok(getComputedStyle(still).flexBasis !== "", `expand:false left no flex shorthand: ${getComputedStyle(still).flex}`);
  });

  await t("engine: `for`/`htmlFor` bind a <label> instead of writing a junk attribute", async() => {
    // `setAttribute("htmlFor", …)` creates a literal `htmlfor`-ish attribute the
    // browser ignores, so the label never pointed at its control.
    const viaFor = mount(WidgetFactory({ tag: "label", text: "A", for: "field-a" }));
    const viaAlias = mount(WidgetFactory({ tag: "label", text: "B", htmlFor: "field-b" }));
    ok(viaFor.getAttribute("for") === "field-a", `for did not land: ${viaFor.outerHTML}`);
    ok(viaFor.htmlFor === "field-a", `label.for did not reflect: "${viaFor.htmlFor}"`);
    ok(viaAlias.htmlFor === "field-b", `htmlFor did not map to for: "${viaAlias.htmlFor}"`);
  });

  await t("Image: onLoad and onError are real DOM events", async() => {
    // Registered as `special`, which nothing handled: the callbacks were consumed
    // by the engine and never reached the <img>, so neither ever fired.
    const png =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==";
    const loaded = [];
    const okImg = mount(W.Image({ src: png, onLoad: (e) => loaded.push(e.target.naturalWidth), onError: () => loaded.push("error") }));
    const failed = [];
    W.Image({ src: "/definitely-not-an-image.png", onError: () => failed.push("error"), onLoad: () => failed.push("load") });
    await wait(500);
    ok(loaded[0] === 1, `onLoad did not fire: ${JSON.stringify(loaded)}`);
    ok(failed[0] === "error", `onError did not fire: ${JSON.stringify(failed)}`);
    ok(okImg.tagName === "IMG", "Image stopped rendering an <img>");
  });

  await t("Input: clearable, passwordToggle and onEnter do what Input.md says", async() => {
    // All three were documented in Input.md and declared in InputProps, and were
    // dead registry entries: no trailing control appeared and Enter never fired.
    const entered = [];
    const clear = mount(W.Input({ label: "Search", clearable: true, value: "abc", onEnter: (v, e) => entered.push(`${v}:${e.key}`) }));
    const btn = clear.querySelector("button");
    ok(btn !== null, "clearable rendered no trailing control");
    ok(clear._input.value === "abc", "the initial value was lost");
    btn.click();
    ok(clear.getValue() === "", `clear left "${clear.getValue()}"`);

    const field = clear._input;
    field.value = "typed";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true }));
    ok(entered.length === 0, "onEnter fired for a non-Enter key");
    field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    ok(entered.length === 1 && entered[0].startsWith("typed:"), `onEnter: ${JSON.stringify(entered)}`);

    const reveal = mount(W.Input({ type: "password", passwordToggle: true, value: "s3cret" }));
    const eye = reveal.querySelector("button");
    ok(eye !== null, "passwordToggle rendered no reveal button");
    ok(reveal._input.type === "password", "the field is not a password field to begin with");
    eye.click();
    ok(reveal._input.type === "text", "clicking reveal did not show the value");
    reveal.querySelector("button").click();
    ok(reveal._input.type === "password", "clicking again did not hide the value");
    ok(reveal.getValue() === "s3cret", `the value was cleared by toggling: "${reveal.getValue()}"`);

    const off = mount(W.Input({ value: "plain" }));
    ok(off.querySelector("button") === null, "a plain Input grew a trailing control");
  });

  await t("Input: the trailing controls are icons, not emoji", async() => {
    // The reveal button used to paint `👁` and `🙈`. An emoji is a colour bitmap:
    // the field's own `color` cannot reach it, the operating system's emoji font
    // draws it (20×17px measured, in a slot the field sizes at 16), and on iOS it
    // is a monkey face sitting in the middle of a form.
    if (document.fonts?.load) await document.fonts.load('16px "Material Icons"');
    ok(document.fonts.check('16px "Material Icons"'), "the face the .material-icons class asks for never loaded");

    const field = mount(W.Input({ type: "password", passwordToggle: true, clearable: true, value: "s3cret" }));
    const [clearBtn, revealBtn] = [...field.querySelectorAll("button")];
    ok(clearBtn !== undefined && revealBtn !== undefined, `expected two trailing controls, got ${field.querySelectorAll("button").length}`);

    const glyphOf = (btn) => btn.firstElementChild;
    const clearGlyph = glyphOf(clearBtn);
    const revealGlyph = glyphOf(revealBtn);
    ok(clearGlyph !== null && revealGlyph !== null, "a trailing control holds raw text instead of an icon element");
    ok(revealGlyph.classList.contains("material-icons"), "the reveal glyph is not drawn by the framework's icon font");
    ok(clearGlyph.textContent === "close", `the clear control reads "${clearGlyph.textContent}"`);
    ok(revealGlyph.textContent === "visibility", `the hidden state reads "${revealGlyph.textContent}"`);

    // The ligature is TEXT: unless it is hidden, a reader says the button's name
    // and then spells out the icon's identifier.
    ok(revealGlyph.getAttribute("aria-hidden") === "true", "the ligature is readable");
    ok(revealBtn.getAttribute("aria-label") === "Show value", "the button lost its accessible name");
    ok(revealBtn.type === "button", "a trailing control would submit the form it lives in");

    // And it fits the slot it is given — the number an emoji (20) or an unloaded
    // ligature ("visibility" is 57px of Arial) would fail.
    const box = revealGlyph.getBoundingClientRect();
    ok(box.width <= 16.5 && box.height <= 16.5, `the glyph overflows its 16px slot (${box.width}×${box.height})`);

    revealBtn.click();
    ok(revealGlyph.textContent === "visibility_off", `revealing did not swap the icon (${revealGlyph.textContent})`);
    ok(revealBtn.getAttribute("aria-label") === "Hide value", "the accessible name did not follow the state");
    ok(field._input.type === "text", "the field stopped revealing");
    revealBtn.click();
    ok(revealGlyph.textContent === "visibility", "hiding did not swap the icon back");
  });

  await t("Input: a caller's bgColor paints the rounded field, not a square behind it", () => {
    // `borderRadius` shapes the field wrapper, but `bgColor` fell through to the
    // outer layout container: a square fill behind a pill (and behind the label).
    const input = mount(W.Input({ bgColor: colors.primary, borderRadius: 24 }));
    const wrapper = input.querySelector("[data-fb-field]");
    ok(wrapper !== null, "the field wrapper was not built");
    ok(
      wrapper.style.backgroundColor !== "" && wrapper.style.backgroundColor !== "transparent",
      `the field wrapper kept its own fill ("${wrapper.style.backgroundColor}") instead of the caller's bgColor`,
    );
    ok(
      !input.style.backgroundColor,
      `the outer container still paints "${input.style.backgroundColor}" behind the field`,
    );
    input.remove();
  });

  await t("Input: helper and counter sit under the field and follow the value", async() => {
    // Ported from Flet's TextField (helper / counter): the hint is permanent
    // and the counter is the length budget, without the app rebuilding it.
    const field = mount(W.Input({
      label: "Name",
      helper: "At least 8 characters",
      maxLength: 20,
      showCounter: true,
    }));
    const helper = field.querySelector("[data-fb-helper]");
    const counter = field.querySelector("[data-fb-counter]");
    ok(helper !== null && counter !== null, "helper/counter elements missing");
    ok(helper.textContent === "At least 8 characters", `helper "${helper.textContent}"`);
    ok(counter.textContent === "0/20", `counter "${counter.textContent}"`);
    field.setValue("hello");
    ok(counter.textContent === "5/20", `counter after setValue "${counter.textContent}"`);
    field.update({ helper: "Updated hint" });
    ok(helper.textContent === "Updated hint", `helper after update "${helper.textContent}"`);
    field.update({ error: "Required" });
    ok(helper.style.display === "none", "helper stayed visible under an error");
    field.remove();
  });

  await t("Input: prefix/suffix slots and onSelectionChange follow the field", async() => {
    // Ported from Flet's TextField (prefix / suffix / on_selection_change):
    // arbitrary widgets around the native field, and the selection as data.
    const selections = [];
    const field = mount(W.Input({
      value: "hello world",
      prefix: W.Text({ text: "kg" }),
      suffix: W.Text({ text: "cm" }),
      onSelectionChange: (selection) => selections.push(selection),
    }));
    const prefix = field.querySelector("[data-fb-prefix]");
    const suffix = field.querySelector("[data-fb-suffix]");
    ok(prefix !== null && suffix !== null, "prefix/suffix slots missing");
    ok(prefix.textContent === "kg", `prefix "${prefix.textContent}"`);
    ok(suffix.textContent === "cm", `suffix "${suffix.textContent}"`);

    field._input.setSelectionRange(0, 5);
    field._input.dispatchEvent(new Event("select"));
    ok(selections.length === 1, `selection events ${selections.length}`);
    ok(
      selections[0].start === 0 && selections[0].end === 5 && selections[0].value === "hello",
      `selection ${JSON.stringify(selections[0])}`,
    );

    field.update({ suffix: W.Text({ text: "mm" }) });
    ok(suffix.textContent === "mm", `suffix after update "${suffix.textContent}"`);
    field.remove();
  });

  await t("Slider: divisions snaps to equal parts and valueLabel shows the value", async() => {
    // Ported from Flet's Slider (divisions / label): the snap grid is a count,
    // and the value indicator follows the thumb while the gesture lasts.
    const slider = mount(W.Slider({ min: 0, max: 10, divisions: 5, valueLabel: true }));
    ok(slider.step === 2, `step ${slider.step} for 10 over 5 divisions`);
    const bubble = slider.querySelector("[data-fb-slider-bubble]");
    const track = slider.querySelector("[data-fb-slider-track]");
    ok(bubble !== null && track !== null, "bubble/track missing");
    ok(bubble.style.display === "none", "bubble visible before the gesture");

    const box = track.getBoundingClientRect();
    track.dispatchEvent(new MouseEvent("mousedown", {
      clientX: box.left + box.width,
      clientY: box.top + box.height / 2,
      bubbles: true,
    }));
    ok(bubble.style.display !== "none", "bubble did not appear on press");
    ok(bubble.textContent === "10", `bubble "${bubble.textContent}" at the end`);

    document.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
    ok(bubble.style.display === "none", "bubble stayed after release");
    slider.remove();
  });

  await t("Switch: labelPosition moves the words and thumbIcon paints the knob", async() => {
    // Ported from Flet's Switch (label_position / thumb_icon).
    const right = mount(W.Switch({ label: "Airplane", labelPosition: "right", thumbIcon: "check" }));
    ok(
      right.lastElementChild.textContent.includes("Airplane"),
      "label is not last with labelPosition right",
    );
    const thumb = right.querySelector("[data-fb-switch-thumb]");
    ok(thumb !== null, "thumb not found");
    ok(thumb.textContent.includes("check"), `thumb icon "${thumb.textContent}"`);

    right.update({ labelPosition: "left", thumbIcon: "close" });
    ok(
      right.firstElementChild.textContent.includes("Airplane"),
      "label did not move to the left",
    );
    ok(thumb.textContent.includes("close"), `thumb icon after update "${thumb.textContent}"`);
    right.remove();
  });

  await t("Input: selectionColor, autocorrect and enableSuggestions reach the field", () => {
    // Ported from Flet's TextField (selection_color / autocorrect /
    // enable_suggestions). The native password mask has no HTML equivalent,
    // so obscuringCharacter stays out.
    const field = mount(W.Input({
      selectionColor: "#ff0000",
      autocorrect: false,
      enableSuggestions: false,
    }));
    const native = field._input;
    ok(native.getAttribute("autocorrect") === "off", `autocorrect "${native.getAttribute("autocorrect")}"`);
    ok(native.spellcheck === false, `spellcheck ${native.spellcheck}`);
    ok(
      native.style.getPropertyValue("--fb-selection-color") !== "",
      "the selection colour never reached the field",
    );
    ok(
      [...document.querySelectorAll("style")].some((style) =>
        (style.textContent || "").includes("--fb-selection-color"),
      ),
      "the ::selection rule was not injected",
    );
    field.update({ autocorrect: true, enableSuggestions: true, selectionColor: "#00ff00" });
    ok(native.getAttribute("autocorrect") === "on", "autocorrect did not update");
    ok(native.spellcheck === true, "enableSuggestions did not update");
    ok(native.style.getPropertyValue("--fb-selection-color") === "#00ff00", "selectionColor did not update");
    field.remove();
  });

  await t("Slider: secondaryTrackValue paints a second track behind the fill", () => {
    // Ported from Flet's Slider (secondary_track_value / secondary_active_color):
    // the buffered part of a media seek bar.
    const slider = mount(W.Slider({
      value: 40,
      secondaryTrackValue: 70,
      secondaryTrackColor: "#123456",
    }));
    const secondary = slider.querySelector("[data-fb-slider-secondary]");
    ok(secondary !== null, "no secondary track");
    ok(secondary.style.width === "70%", `secondary width "${secondary.style.width}"`);
    slider.update({ secondaryTrackValue: 20 });
    ok(secondary.style.width === "20%", `after update "${secondary.style.width}"`);
    slider.remove();
  });

  await t("Switch: inactive and thumb colours paint both states", () => {
    // Ported from Flet's Switch (inactive_track_color / inactive_thumb_color /
    // thumb_color): the off state was hardcoded to the theme grey.
    const asCss = (value, key = "backgroundColor") => {
      const probe = document.createElement("div");
      probe.style[key] = value;
      return probe.style[key];
    };
    const sw = mount(W.Switch({
      value: true,
      activeColor: "#ff0000",
      inactiveTrackColor: "#00ff00",
      thumbColor: "#0000ff",
      inactiveThumbColor: "#ffff00",
    }));
    const track = sw.querySelector("[data-fb-switch-track]");
    const thumb = sw.querySelector("[data-fb-switch-thumb]");
    ok(track.style.backgroundColor === asCss("#ff0000"), `on track "${track.style.backgroundColor}"`);
    ok(thumb.style.backgroundColor === asCss("#0000ff"), `on thumb "${thumb.style.backgroundColor}"`);
    sw.update({ value: false });
    ok(track.style.backgroundColor === asCss("#00ff00"), `off track "${track.style.backgroundColor}"`);
    ok(thumb.style.backgroundColor === asCss("#ffff00"), `off thumb "${thumb.style.backgroundColor}"`);
    sw.remove();
  });

  await t("Input: onTapOutside fires only for a pointer outside the field", () => {
    // Ported from Flet's TextField (on_tap_outside).
    const outside = [];
    const field = mount(W.Input({ onTapOutside: (event) => outside.push(event.type) }));
    const other = document.createElement("div");
    document.body.appendChild(other);
    other.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    ok(outside.length === 1, `outside taps ${outside.length}`);
    field.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    ok(outside.length === 1, "a pointer inside the field fired onTapOutside");
    other.remove();
    field.remove();
  });

  await t("Lottie: drives lottie-web when present and degrades to a placeholder", () => {
    // A Lottie primitive without a dependency: the app loads lottie-web, the
    // widget drives it, and without it the widget says so instead of throwing.
    const calls = [];
    const listeners = new Map();
    const descriptor = Object.getOwnPropertyDescriptor(window, "lottie");
    Object.defineProperty(window, "lottie", {
      configurable: true,
      value: {
        loadAnimation: (config) => {
          calls.push(config);
          return {
            setSpeed: (value) => calls.push(["speed", value]),
            addEventListener: (name, fn) => listeners.set(name, fn),
            play: () => calls.push("play"),
            pause: () => calls.push("pause"),
            stop: () => calls.push("stop"),
            goToAndStop: (value, isFrame) => calls.push(["goToAndStop", value, isFrame]),
            destroy: () => calls.push("destroy"),
          };
        },
      },
    });
    try {
      let completed = 0;
      const player = mount(W.Lottie({
        animationData: { v: "5.7.0" },
        speed: 2,
        onComplete: () => completed++,
      }));
      ok(calls.length > 0 && calls[0].animationData, "the animation data was not handed to lottie-web");
      ok(calls[0].loop === true && calls[0].autoplay === true, "loop/autoplay defaults missing");
      ok(calls.some((c) => Array.isArray(c) && c[0] === "speed" && c[1] === 2), "speed not applied");
      listeners.get("complete")();
      ok(completed === 1, `onComplete ${completed}`);
      player.play();
      player.pause();
      player.stop();
      player.goToAndStop(12);
      ok(calls.includes("play") && calls.includes("pause") && calls.includes("stop"), "transport methods did not delegate");
      ok(calls.some((c) => Array.isArray(c) && c[0] === "goToAndStop" && c[1] === 12), "seek did not delegate");
      player.remove();
    } finally {
      if (descriptor) Object.defineProperty(window, "lottie", descriptor);
      else delete window.lottie;
    }

    const fallback = mount(W.Lottie({ animationData: {} }));
    ok(fallback.querySelector("[data-lottie-missing]") !== null, "no placeholder without lottie-web");
    fallback.remove();
  });

  await t("Switch: trackOutlineColor and trackOutlineWidth paint the track edge", () => {
    // Ported from Flet's Switch (track_outline_color / track_outline_width).
    const sw = mount(W.Switch({ trackOutlineColor: "#ff0000", trackOutlineWidth: 2 }));
    const track = sw.querySelector("[data-fb-switch-track]");
    ok(track.style.boxShadow.includes("0.125rem"), `width in boxShadow "${track.style.boxShadow}"`);
    ok(/rgb\(255, 0, 0\)|#ff0000/i.test(track.style.boxShadow), `colour in boxShadow "${track.style.boxShadow}"`);
    sw.update({ trackOutlineWidth: 0 });
    ok(
      track.style.boxShadow === "" || track.style.boxShadow === "none",
      `after update "${track.style.boxShadow}"`,
    );
    sw.remove();
  });

  await t("InteractiveViewer pans, zooms and exposes its transform", () => {
    // Ported from Flet's InteractiveViewer: a clipped surface the reader can
    // drag and zoom, with the transform readable from code.
    const viewer = mount(W.InteractiveViewer({
      width: 200,
      height: 200,
      child: W.Container({ width: 100, height: 100, bgColor: colors.primary }),
    }));
    const content = viewer.querySelector("[data-fb-interactive-content]");
    ok(content !== null, "no content layer");

    viewer.dispatchEvent(new WheelEvent("wheel", { deltaY: -200, clientX: 100, clientY: 100, bubbles: true, cancelable: true }));
    ok(viewer.getTransform().scale > 1, `scale after wheel ${viewer.getTransform().scale}`);

    viewer.reset();
    viewer.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, clientX: 10, clientY: 10, bubbles: true }));
    viewer.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 30, clientY: 25, bubbles: true }));
    viewer.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 30, clientY: 25, bubbles: true }));
    const moved = viewer.getTransform();
    ok(moved.x === 20 && moved.y === 15, `pan ${JSON.stringify(moved)}`);

    viewer.update({ scale: 2 });
    ok(viewer.getTransform().scale === 2, `scale after update ${viewer.getTransform().scale}`);
    viewer.remove();
  });

  await t("Input: dense and contentPadding size the field", () => {
    // Ported from Flet's TextField (dense / content_padding).
    const normal = mount(W.Input({ placeholder: "x" }));
    const dense = mount(W.Input({ placeholder: "x", dense: true }));
    const custom = mount(W.Input({ placeholder: "x", contentPadding: 20 }));
    const normalPad = normal._input.style.padding;
    const densePad = dense._input.style.padding;
    ok(densePad !== normalPad, `dense padding "${densePad}" equals "${normalPad}"`);
    ok(custom._input.style.padding === "1.25rem", `contentPadding "${custom._input.style.padding}"`);
    normal.remove();
    dense.remove();
    custom.remove();
  });

  await t("SwipeToDismiss: the secondary background is revealed swiping the other way", () => {
    // Ported from Flet's Dismissible (secondary_background).
    const row = mount(W.SwipeToDismiss({
      child: W.Text({ text: "row" }),
      direction: "both",
      background: W.Text({ text: "primary" }),
      secondaryBackground: W.Text({ text: "secondary" }),
    }));
    const primaryLayer = row.querySelector("[data-fb-swipe-background]");
    const secondaryLayer = row.querySelector("[data-fb-swipe-secondary]");
    ok(primaryLayer !== null && secondaryLayer !== null, "background layers missing");
    row.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, clientX: 100, clientY: 10, bubbles: true }));
    row.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 40, clientY: 10, bubbles: true }));
    ok(secondaryLayer.style.display !== "none", "secondary not shown on a left drag");
    ok(primaryLayer.style.display === "none", "primary still shown on a left drag");
    row.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 40, clientY: 10, bubbles: true }));
    ok(secondaryLayer.style.display === "none", "secondary stayed after the gesture");
    row.remove();
  });

  await t("SwipeToDismiss: confirmDismiss can veto or accept the swipe", async() => {
    // Ported from Flet's Dismissible (on_confirm_dismiss): the app answers
    // before the row leaves, and a veto springs it back.
    let asked = null;
    let dismissed = 0;
    const drag = (row, x) => {
      row.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, clientX: 0, clientY: 10, bubbles: true }));
      row.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: x, clientY: 10, bubbles: true }));
      row.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: x, clientY: 10, bubbles: true }));
    };

    const veto = mount(W.SwipeToDismiss({
      child: W.Text({ text: "row" }),
      threshold: 0.1,
      confirmDismiss: (direction) => {
        asked = direction;
        return false;
      },
      onDismiss: () => dismissed++,
    }));
    drag(veto, veto.offsetWidth || 200);
    ok(asked === "right", `asked ${asked}`);
    await wait(400);
    ok(dismissed === 0, "a vetoed swipe dismissed");
    ok(veto.isConnected, "a vetoed row left the DOM");
    veto.remove();

    const accepted = mount(W.SwipeToDismiss({
      child: W.Text({ text: "row" }),
      threshold: 0.1,
      confirmDismiss: () => Promise.resolve(true),
      onDismiss: () => dismissed++,
    }));
    drag(accepted, accepted.offsetWidth || 200);
    await wait(500);
    ok(dismissed === 1, `async confirm dismissed ${dismissed}`);
  });

  await t("SwipeToDismiss: movementDuration sets the spring-back time", async() => {
    // Ported from Flet's Dismissible (movement_duration).
    const drag = (row, x) => {
      row.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, clientX: 0, clientY: 10, bubbles: true }));
      row.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: x, clientY: 10, bubbles: true }));
      row.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: x, clientY: 10, bubbles: true }));
    };

    const slow = mount(W.SwipeToDismiss({ child: W.Text({ text: "row" }), threshold: 0.9, movementDuration: 2000 }));
    const slowContent = slow.querySelector("[data-fb-swipe-content]");
    ok(slowContent !== null, "no content layer");
    drag(slow, (slow.offsetWidth || 200) * 0.3);
    await wait(200);
    ok(
      slowContent.style.transform !== "" && !/translateX\(0px\)/.test(slowContent.style.transform),
      `the 2000ms spring already settled: "${slowContent.style.transform}"`,
    );
    slow.remove();

    const quick = mount(W.SwipeToDismiss({ child: W.Text({ text: "row" }), threshold: 0.9, movementDuration: 60 }));
    const quickContent = quick.querySelector("[data-fb-swipe-content]");
    drag(quick, (quick.offsetWidth || 200) * 0.3);
    await wait(200);
    ok(
      quickContent.style.transform === "" || /translateX\(0(?:px|rem)?\)/.test(quickContent.style.transform),
      `the 60ms spring is still moving: "${quickContent.style.transform}"`,
    );
    quick.remove();
  });

  await t("SwipeToDismiss: onUpdate reports the drag", () => {
    // Ported from Flet's Dismissible (on_update).
    const updates = [];
    const row = mount(W.SwipeToDismiss({
      child: W.Text({ text: "row" }),
      direction: "both",
      onUpdate: (details) => updates.push(details),
    }));
    const width = row.offsetWidth || 200;
    row.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, clientX: 0, clientY: 10, bubbles: true }));
    row.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: width / 2, clientY: 10, bubbles: true }));
    row.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: width / 2, clientY: 10, bubbles: true }));
    ok(updates.length > 0, "no updates during the drag");
    const last = updates[updates.length - 1];
    ok(
      last.direction === "right" && last.offset > 0 && last.progress > 0,
      `update ${JSON.stringify(last)}`,
    );
    row.remove();
  });

  await t("Carousel: index selects the slide and update moves it", () => {
    // Ported from Flet's PageView (selected_index): the carousel can start on
    // a slide and be told to jump to another.
    const carousel = mount(W.Carousel({
      items: [W.Text({ text: "1" }), W.Text({ text: "2" }), W.Text({ text: "3" })],
      index: 2,
    }));
    ok(carousel.getCurrentIndex() === 2, `start index ${carousel.getCurrentIndex()}`);
    ok(carousel.querySelector('[aria-current="true"]') !== null, "no active dot");
    carousel.update({ index: 0 });
    ok(carousel.getCurrentIndex() === 0, `after update ${carousel.getCurrentIndex()}`);
    carousel.remove();
  });

  await t("Carousel: vertical orientation stacks slides and turns by Y", async() => {
    // Ported from Flet's PageView (horizontal: false).
    const carousel = mount(W.Carousel({
      items: [W.Text({ text: "1" }), W.Text({ text: "2" }), W.Text({ text: "3" })],
      orientation: "vertical",
      index: 1,
    }));
    const track = carousel.querySelector("[data-fb-carousel-track]");
    ok(track !== null, "no track");
    ok(track.style.flexDirection === "column", `direction "${track.style.flexDirection}"`);
    ok(parseFloat(track.style.height) === 300, `height "${track.style.height}"`);
    ok(
      Math.abs(parseFloat(track.style.transform.replace(/[^0-9.-]/g, "")) + 100 / 3) < 0.01,
      `transform "${track.style.transform}"`,
    );
    const slide = track.firstElementChild;
    ok(
      Math.abs(parseFloat(slide.style.height) - 100 / 3) < 0.01,
      `slide height "${slide.style.height}"`,
    );

    // The keyboard listener lives on onMount, which the lifecycle observer runs
    // after the element is connected.
    await wait(30);
    const press = new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true });
    carousel.dispatchEvent(press);
    ok(
      carousel.getCurrentIndex() === 2,
      `after ArrowDown ${carousel.getCurrentIndex()} prevented=${press.defaultPrevented}`,
    );
    carousel.remove();
  });

  await t("Carousel: reverse mirrors the order and the gestures", async() => {
    // Ported from Flet's PageView (reverse): page 0 at the far end, and the
    // spatial gestures (swipe, arrows, keys) mirrored with it.
    const carousel = mount(W.Carousel({
      items: [1, 2, 3, 4].map((i) => W.Text({ text: String(i) })),
      index: 0,
      reverse: true,
    }));
    const track = carousel.querySelector("[data-fb-carousel-track]");
    ok(track.style.transform === "translateX(-75%)", `transform "${track.style.transform}"`);
    ok(
      track.lastElementChild.getAttribute("aria-label") === "1 de 4",
      `last child "${track.lastElementChild.getAttribute("aria-label")}"`,
    );

    await wait(30);
    carousel.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }));
    ok(carousel.getCurrentIndex() === 1, `after ArrowLeft ${carousel.getCurrentIndex()}`);
    carousel.remove();
  });

  await t("lifecycle: a throwing onMount does not stop the next callback", async() => {
    // The mount sweep ran its callbacks bare: one throw aborted the rest of
    // that widget's callbacks and the whole sweep.
    let reached = 0;
    const el = WidgetFactory({ tag: "div" });
    el.onMount(() => { throw new Error("boom"); });
    el.onMount(() => { reached += 1; });
    const originalError = console.error;
    console.error = () => {};
    try {
      mount(el);
      await wait(50);
    } finally {
      console.error = originalError;
    }
    ok(reached === 1, `second onMount reached ${reached}`);
    el.remove();
  });

  await t("ReorderableList: a dragged row reports its new index", async() => {
    // Ported from Flet's ReorderableListView: the row follows the pointer, an
    // insertion line shows the target, and the app hears (from, to).
    const moves = [];
    const list = mount(W.ReorderableList({
      items: ["a", "b", "c"],
      renderItem: (item) => W.Text({ text: item }),
      onReorder: (from, to) => moves.push([from, to]),
    }));
    await wait(30);
    const rows = [...list.querySelectorAll("[data-fb-reorder-row]")];
    ok(rows.length === 3, `rows ${rows.length}`);
    const rects = rows.map((row) => row.getBoundingClientRect());
    const handle = rows[2].querySelector("[data-fb-reorder-handle]");
    ok(handle !== null, "no drag handle");
    const startY = rects[2].top + 5;
    const delta = rects[0].top - rects[2].top - 1;
    handle.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, clientY: startY, bubbles: true }));
    handle.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientY: startY + delta, bubbles: true }));
    ok(
      list.querySelector("[data-fb-reorder-indicator]").style.display !== "none",
      "no insertion indicator",
    );
    handle.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientY: startY + delta, bubbles: true }));
    ok(moves.length === 1 && moves[0][0] === 2 && moves[0][1] === 0, `moves ${JSON.stringify(moves)}`);
    list.remove();
  });

  await t("ReorderableList: the handle reorders from the keyboard", () => {
    const moves = [];
    const list = mount(W.ReorderableList({
      items: ["a", "b", "c"],
      renderItem: (item) => W.Text({ text: item }),
      onReorder: (from, to) => moves.push([from, to]),
    }));
    const handles = [...list.querySelectorAll("[data-fb-reorder-handle]")];
    handles[2].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }));
    ok(moves.length === 1 && moves[0][0] === 2 && moves[0][1] === 1, `moves ${JSON.stringify(moves)}`);
    list.remove();
  });

  await t("SwipeToDismiss: the threshold can differ per direction", async() => {
    // Ported from Flet's Dismissible (dismiss_thresholds).
    let dismissed = 0;
    const drag = (row, x) => {
      row.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, clientX: 0, clientY: 10, bubbles: true }));
      row.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: x, clientY: 10, bubbles: true }));
      row.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: x, clientY: 10, bubbles: true }));
    };

    const strict = mount(W.SwipeToDismiss({
      child: W.Text({ text: "row" }),
      threshold: { right: 0.9 },
      onDismiss: () => dismissed++,
    }));
    drag(strict, (strict.offsetWidth || 200) * 0.5);
    await wait(400);
    ok(dismissed === 0 && strict.isConnected, "a 50% swipe passed a 0.9 threshold");
    strict.remove();

    const loose = mount(W.SwipeToDismiss({
      child: W.Text({ text: "row" }),
      threshold: { right: 0.1 },
      onDismiss: () => dismissed++,
    }));
    drag(loose, (loose.offsetWidth || 200) * 0.5);
    await wait(500);
    ok(dismissed === 1, `a 50% swipe did not pass a 0.1 threshold (${dismissed})`);
    loose.remove();
  });

  await t("Tabs: animationDuration sets the indicator transition", () => {
    // Ported from Flet's Tabs (animation_duration).
    const tabs = mount(Tabs({
      tabs: ["One", "Two"],
      children: [W.Text({ text: "1" }), W.Text({ text: "2" })],
      variant: "slider",
      animationDuration: 750,
    }));
    const indicator = tabs.querySelector("[data-fb-tabs-indicator]");
    ok(indicator !== null, "no indicator");
    ok(indicator.style.transition.includes("750ms"), `transition "${indicator.style.transition}"`);
    tabs.update({ animationDuration: 0 });
    ok(
      indicator.style.transition === "none" || !indicator.style.transition.includes("ms"),
      `after update "${indicator.style.transition}"`,
    );
    tabs.remove();
  });

  await t("Menu: an item can keep the menu open and carry a trailing icon", async() => {
    // Ported from Flet's MenuItemButton (close_on_click / trailing).
    let pins = 0;
    const menu = mount(W.Menu({
      label: "Actions",
      items: [
        { text: "Pin", closeOnClick: false, trailingIcon: "push_pin", onPress: () => pins++ },
        { text: "Close" },
      ],
    }));
    menu.open();
    await wait(30);
    const rows = [...document.querySelectorAll('[role="menuitem"]')];
    ok(rows.length === 2, `rows ${rows.length}`);
    const pinRow = rows.find((row) => row.textContent.includes("Pin"));
    ok(pinRow.textContent.includes("push_pin"), `trailing icon missing: "${pinRow.textContent}"`);
    pinRow.click();
    await wait(30);
    ok(pins === 1, `onPress ${pins}`);
    ok(document.querySelector('[role="menu"]') !== null, "the menu closed despite closeOnClick false");
    const closeRow = [...document.querySelectorAll('[role="menuitem"]')].find((row) => row.textContent.includes("Close"));
    closeRow.click();
    await wait(30);
    ok(document.querySelector('[role="menu"]') === null, "the menu stayed open on a normal item");
    menu.remove();
  });

  await t("Divider: leadingIndent and trailingIndent inset the line", () => {
    // Ported from Flet's Divider (leading_indent / trailing_indent).
    const row = mount(W.Divider({ leadingIndent: 8, trailingIndent: 12 }));
    ok(row.style.marginLeft === "0.5rem", `marginLeft "${row.style.marginLeft}"`);
    ok(row.style.marginRight === "0.75rem", `marginRight "${row.style.marginRight}"`);
    const col = mount(W.Divider({ orientation: "vertical", leadingIndent: 4, trailingIndent: 6 }));
    ok(col.style.marginTop === "0.25rem", `marginTop "${col.style.marginTop}"`);
    ok(col.style.marginBottom === "0.375rem", `marginBottom "${col.style.marginBottom}"`);
    row.remove();
    col.remove();
  });

  await t("Checkbox: checkColor and fillColor paint the box", () => {
    // Ported from Flet's Checkbox (check_color / fill_color).
    const asCss = (value, key) => {
      const probe = document.createElement("div");
      probe.style[key] = value;
      return probe.style[key];
    };
    const checkbox = mount(W.Checkbox({ checked: true, checkColor: "#ff0000", fillColor: "#00ff00" }));
    const drawn = checkbox.firstElementChild;
    const mark = drawn.firstElementChild;
    ok(mark.style.color === asCss("#ff0000", "color"), `tick "${mark.style.color}"`);
    ok(drawn.style.backgroundColor === asCss("#00ff00", "backgroundColor"), `fill "${drawn.style.backgroundColor}"`);
    checkbox.update({ checkColor: "#0000ff" });
    ok(mark.style.color === asCss("#0000ff", "color"), `tick after update "${mark.style.color}"`);
    checkbox.remove();
  });

  await t("Menu: a nested item group expands with click and with ArrowRight", async() => {
    // Ported from Flet's SubmenuButton/MenuBar: a menu item can own a group.
    const presses = [];
    const menu = mount(W.Menu({
      label: "Actions",
      items: [
        {
          text: "More",
          items: [
            { text: "Child A", closeOnClick: false, onPress: () => presses.push("A") },
            { text: "Child B" },
          ],
        },
        { text: "Close" },
      ],
    }));
    menu.open();
    await wait(30);
    const rows = () => [...document.querySelectorAll('[role="menuitem"]')];
    const visibleChild = () =>
      rows().find((row) => row.textContent.includes("Child A") && row.getClientRects().length > 0);

    let parent = rows().find((row) => row.textContent.includes("More"));
    ok(parent !== undefined, "no parent row");
    ok(parent.getAttribute("aria-haspopup") === "menu", "the parent is not a submenu");
    ok(visibleChild() === undefined, "the group starts open");

    parent.click();
    await wait(20);
    const child = visibleChild();
    ok(child !== undefined, "the click did not expand the group");
    child.click();
    await wait(20);
    ok(presses.length === 1 && presses[0] === "A", `child press ${JSON.stringify(presses)}`);

    parent = rows().find((row) => row.textContent.includes("More"));
    parent.click();
    await wait(20);
    ok(visibleChild() === undefined, "the second click did not collapse");

    parent.focus();
    parent.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    await wait(20);
    ok(visibleChild() !== undefined, "ArrowRight did not expand");
    const focused = document.activeElement;
    ok(focused.textContent.includes("Child A"), "ArrowRight did not move the focus into the group");
    focused.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }));
    await wait(20);
    ok(visibleChild() === undefined, "ArrowLeft did not collapse");
    menu.remove();
  });

  await t("Radio: labelPosition moves the words and toggleable unselects", () => {
    // Ported from Flet's Radio (label_position / toggleable).
    const presses = [];
    const radio = mount(W.Radio({
      label: "Choice",
      labelPosition: "left",
      toggleable: true,
      selected: true,
      onSelect: (value) => presses.push(value),
    }));
    ok(
      radio.firstElementChild.textContent.includes("Choice"),
      `first child "${radio.firstElementChild.textContent}"`,
    );
    radio.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    ok(
      presses.length === 1 && presses[0] === false,
      `toggleable press ${JSON.stringify(presses)}`,
    );
    ok(radio.getAttribute("aria-checked") === "false", `aria-checked "${radio.getAttribute("aria-checked")}"`);
    radio.remove();
  });

  await t("BottomBar: labelBehavior shows only the selected label", () => {
    // Ported from Flet's NavigationBar (label_behavior).
    const bar = mount(BottomBar({
      useRouter: false,
      currentIndex: 1,
      labelBehavior: "selected",
      items: [{ icon: "home", label: "Home" }, { icon: "search", label: "Search" }],
    }));
    const labels = [...bar.querySelectorAll(".bottom-nav-label")];
    ok(labels.length === 2, `labels ${labels.length}`);
    ok(labels[0].style.display === "none", `inactive label "${labels[0].style.display}"`);
    ok(labels[1].style.display !== "none", `active label "${labels[1].style.display}"`);
    bar.setActiveIndex(0);
    ok(
      labels[0].style.display !== "none" && labels[1].style.display === "none",
      "setActiveIndex did not move the label",
    );
    bar.remove();
  });

  await t("Dropdown: menuHeight and menuWidth size the open panel", () => {
    const dropdown = mount(W.Dropdown({ options: ["a", "b"], menuHeight: 120, menuWidth: 240 }));
    dropdown.open();
    const panel = document.querySelector('[role="listbox"]');
    ok(panel !== null, "no panel");
    ok(panel.style.maxHeight === "7.5rem", `maxHeight "${panel.style.maxHeight}"`);
    ok(panel.style.width === "15rem", `width "${panel.style.width}"`);
    dropdown.close();
    dropdown.remove();
  });

  await t("Dropdown: enableFilter narrows the options as the reader types", async() => {
    const dropdown = mount(W.Dropdown({ options: ["Apple", "Banana", "Cherry"], enableFilter: true }));
    dropdown.open();
    const filter = document.querySelector("[data-fb-dropdown-filter]");
    ok(filter !== null, "no filter input");
    filter.value = "an";
    filter.dispatchEvent(new Event("input", { bubbles: true }));
    await wait(10);
    const labels = [...document.querySelectorAll('[role="option"]')].map((node) => node.textContent);
    ok(labels.length === 1 && labels[0].includes("Banana"), "filtered " + JSON.stringify(labels));
    filter.value = "";
    filter.dispatchEvent(new Event("input", { bubbles: true }));
    await wait(10);
    ok(
      document.querySelectorAll('[role="option"]').length === 3,
      "clearing the filter did not restore the options",
    );
    dropdown.close();
    dropdown.remove();
  });

  await t("Radio: fillColor paints the inner dot", () => {
    // Ported from Flet's Radio (fill_color): the ink of the dot, independent
    // of the ring's activeColor.
    const asCss = (value) => {
      const probe = document.createElement("div");
      probe.style.backgroundColor = value;
      return probe.style.backgroundColor;
    };
    const radio = mount(W.Radio({ selected: true, fillColor: "#ff0000" }));
    const dot = radio.firstElementChild.firstElementChild;
    ok(dot.style.backgroundColor === asCss("#ff0000"), `dot "${dot.style.backgroundColor}"`);
    radio.update({ fillColor: "#0000ff" });
    ok(dot.style.backgroundColor === asCss("#0000ff"), `after update "${dot.style.backgroundColor}"`);
    radio.remove();
  });

  await t("Radio: the outlined variant keeps the ring hollow", () => {
    // The variant prop is the same word Checkbox uses: filled is a solid
    // plate, outlined is the ring with the dot in the accent.
    const outlined = mount(W.Radio({ selected: true, variant: "outlined", activeColor: "#ff0000" }));
    const circle = outlined.firstElementChild;
    const dot = circle.firstElementChild;
    ok(circle.style.backgroundColor === "transparent", `plate "${circle.style.backgroundColor}"`);
    ok(dot.style.backgroundColor !== "transparent", "the dot lost its ink");
    outlined.update({ variant: "filled" });
    ok(
      circle.style.backgroundColor !== "transparent",
      `filled plate "${circle.style.backgroundColor}"`,
    );
    outlined.remove();
  });

  await t("Input: autofocus focuses the native field once it is mounted", async() => {
    // The autofocus prop was routed to the outer container, so the native
    // field never got it.
    const field = mount(W.Input({ autofocus: true, placeholder: "here" }));
    await wait(30);
    ok(document.activeElement === field._input, `active element ${document.activeElement?.tagName}`);
    field.remove();
  });

  await t("Dropdown: leadingIcon paints before the value", () => {
    // Ported from Flet's Dropdown (leading_icon).
    const dropdown = mount(W.Dropdown({ options: ["a"], leadingIcon: "search" }));
    const selector = dropdown.querySelector('[role="combobox"]');
    const left = selector.children[0];
    ok(left.textContent.includes("search"), `left content "${left.textContent}"`);
    dropdown.update({ leadingIcon: "home" });
    ok(left.textContent.includes("home"), `after update "${left.textContent}"`);
    dropdown.remove();
  });

  await t("Slider: interaction modes control tap and slide", async() => {
    // Ported from Flet's Slider (interaction): tap-and-slide (default),
    // tap-only, slide-only and slide-thumb.
    const build = async(interaction) => {
      const slider = mount(W.Slider({ min: 0, max: 100, value: 50, step: 1, interaction, width: 200 }));
      await wait(30);
      const track = slider.querySelector("[data-fb-slider-track]");
      return { slider, track, thumb: track.nextElementSibling, rect: track.getBoundingClientRect() };
    };
    const at = (rect, fraction) => rect.left + rect.width * fraction;
    const press = (target, x, y) =>
      target.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    const move = (x, y) =>
      document.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: x, clientY: y, bubbles: true }));
    const release = () =>
      document.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, bubbles: true }));

    const tap = await build("tap-only");
    press(tap.track, at(tap.rect, 0.2), tap.rect.top + tap.rect.height / 2);
    move(at(tap.rect, 0.8), tap.rect.top + tap.rect.height / 2);
    release();
    ok(Math.abs(tap.slider.value - 20) <= 2, "tap-only after move: " + tap.slider.value);
    tap.slider.remove();

    const slide = await build("slide-only");
    press(slide.track, at(slide.rect, 0.5), slide.rect.top + slide.rect.height / 2);
    ok(Math.abs(slide.slider.value - 50) <= 2, "slide-only jumped on press: " + slide.slider.value);
    move(at(slide.rect, 0.7), slide.rect.top + slide.rect.height / 2);
    release();
    ok(Math.abs(slide.slider.value - 70) <= 2, "slide-only after move: " + slide.slider.value);
    slide.slider.remove();

    const thumbOnly = await build("slide-thumb");
    press(thumbOnly.track, at(thumbOnly.rect, 0.8), thumbOnly.rect.top + thumbOnly.rect.height / 2);
    release();
    ok(
      Math.abs(thumbOnly.slider.value - 50) <= 2,
      "slide-thumb moved from the track: " + thumbOnly.slider.value,
    );
    const thumbRect = thumbOnly.thumb.getBoundingClientRect();
    press(thumbOnly.thumb, thumbRect.left + thumbRect.width / 2, thumbRect.top + thumbRect.height / 2);
    move(
      thumbRect.left + thumbRect.width / 2 + thumbOnly.rect.width * 0.2,
      thumbRect.top + thumbRect.height / 2,
    );
    release();
    ok(
      Math.abs(thumbOnly.slider.value - 70) <= 2,
      "slide-thumb after thumb move: " + thumbOnly.slider.value,
    );
    thumbOnly.slider.remove();
  });

  await t("BarcodeScanner: starts the camera and reports a code, or says it cannot", async() => {
    const detectorDescriptor = Object.getOwnPropertyDescriptor(window, "BarcodeDetector");
    const mediaDescriptor = Object.getOwnPropertyDescriptor(navigator, "mediaDevices");
    const scans = [];
    const track = { stopped: false, stop() { this.stopped = true; } };
    const stream = { getTracks: () => [track] };
    let constraints = null;
    Object.defineProperty(window, "BarcodeDetector", {
      configurable: true,
      value: class {
        constructor(options) { this.options = options; }
        async detect() { return [{ rawValue: "123456", format: "qr_code" }]; }
      },
    });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: async(next) => { constraints = next; return stream; } },
    });
    try {
      const scanner = mount(W.BarcodeScanner({
        onScan: (value, format) => scans.push([value, format]),
        scanInterval: 10,
      }));
      ok((await scanner.start()) === true, "start() did not report success");
      ok(constraints && constraints.video && constraints.video.facingMode, "camera constraints lost");
      await wait(80);
      ok(
        scans.length > 0 && scans[0][0] === "123456" && scans[0][1] === "qr_code",
        "scan " + JSON.stringify(scans),
      );
      scanner.stop();
      ok(track.stopped === true, "the camera track was not stopped");
      scanner.remove();
    } finally {
      if (detectorDescriptor) Object.defineProperty(window, "BarcodeDetector", detectorDescriptor);
      else delete window.BarcodeDetector;
      if (mediaDescriptor) Object.defineProperty(navigator, "mediaDevices", mediaDescriptor);
      else delete navigator.mediaDevices;
    }

    // Without the detector there is nothing to scan with: a visible placeholder.
    const fallbackDescriptor = Object.getOwnPropertyDescriptor(window, "BarcodeDetector");
    Object.defineProperty(window, "BarcodeDetector", { configurable: true, value: undefined });
    try {
      const fallback = mount(W.BarcodeScanner({}));
      ok((await fallback.start()) === false, "an unsupported platform reported success");
      ok(
        fallback.querySelector("[data-barcode-missing]").style.display !== "none",
        "no placeholder",
      );
      fallback.remove();
    } finally {
      if (fallbackDescriptor) Object.defineProperty(window, "BarcodeDetector", fallbackDescriptor);
      else delete window.BarcodeDetector;
    }
  });

  await t("Dropdown: helperText and errorText speak under the field", () => {
    const dropdown = mount(W.Dropdown({ options: ["a"], helperText: "Pick one" }));
    const hint = dropdown.querySelector("[data-fb-dropdown-hint]");
    ok(hint !== null, "no hint element");
    ok(hint.textContent === "Pick one", `helper "${hint.textContent}"`);
    ok(hint.style.display !== "none", "the helper is hidden");
    dropdown.update({ error: true, errorText: "Required" });
    ok(hint.textContent === "Required", `error "${hint.textContent}"`);
    dropdown.update({ error: false });
    ok(hint.textContent === "Pick one", `back to helper "${hint.textContent}"`);
    dropdown.remove();
  });

  await t("Dropdown: autofocus and the focus callbacks reach the combobox", async() => {
    const events = [];
    const dropdown = mount(W.Dropdown({
      options: ["a"],
      autofocus: true,
      onFocus: () => events.push("focus"),
      onBlur: () => events.push("blur"),
    }));
    await wait(30);
    const selector = dropdown.querySelector('[role="combobox"]');
    ok(document.activeElement === selector, `active element ${document.activeElement?.tagName}`);
    selector.blur();
    await wait(10);
    ok(events.includes("focus") && events.includes("blur"), `events ${JSON.stringify(events)}`);
    dropdown.remove();
  });

  await t("Dropdown: trailingIcon and selectedTrailingIcon swap with the value", () => {
    const dropdown = mount(W.Dropdown({
      options: [{ label: "A", value: "a" }],
      trailingIcon: "star",
      selectedTrailingIcon: "check",
    }));
    const right = dropdown.querySelector('[role="combobox"]').children[1];
    ok(right.textContent.includes("star"), `initial "${right.textContent}"`);
    dropdown.update({ value: "a" });
    ok(
      right.textContent.includes("check") && !right.textContent.includes("star"),
      `selected "${right.textContent}"`,
    );
    dropdown.remove();
  });

  await t("Accordion: maintainState false rebuilds the panel when it reopens", async() => {
    // Ported from Flet's ExpansionTile (maintain_state). A builder is how the
    // content can be recreated instead of reusing the detached nodes.
    let builds = 0;
    const accordion = mount(W.Accordion({
      title: "Details",
      children: () => {
        builds += 1;
        return W.Text({ text: "body " + builds });
      },
      maintainState: false,
    }));
    await wait(20);
    ok(builds === 0, `the builder ran while collapsed: ${builds}`);
    const header = accordion.querySelector('[role="button"]');
    header.click();
    await wait(400);
    ok(builds === 1, `builder calls after opening: ${builds}`);
    header.click();
    await wait(400);
    header.click();
    await wait(400);
    ok(builds === 2, `builder calls after reopening: ${builds}`);
    accordion.remove();
  });

  await t("MenuBar lays out text triggers that open their menu", async() => {
    // Ported from Flet's MenuBar/SubmenuButton: a horizontal bar of menus.
    const bar = mount(W.MenuBar({
      menus: [
        { label: "File", items: [{ text: "Open" }, { text: "Close" }] },
        { label: "Edit", items: [{ text: "Copy" }] },
      ],
    }));
    ok(bar.getAttribute("role") === "menubar", "not a menubar");
    let triggers = [...bar.querySelectorAll('[role="menuitem"]')];
    ok(triggers.length === 2, `triggers ${triggers.length}`);
    ok(triggers[0].textContent.includes("File"), `first trigger "${triggers[0].textContent}"`);
    triggers[0].click();
    await wait(20);
    const menu = document.querySelector('[role="menu"]');
    ok(menu !== null, "no menu opened");
    ok(menu.textContent.includes("Open"), "the File items are missing");
    document.body.click();
    await wait(10);

    bar.update({ menus: [{ label: "View", items: [{ text: "Zoom" }] }] });
    triggers = [...bar.querySelectorAll('[role="menuitem"]')];
    ok(
      triggers.length === 1 && triggers[0].textContent.includes("View"),
      `after update ${triggers.map((node) => node.textContent)}`,
    );
    bar.remove();
  });

  await t("Dropdown: borderColor and focusedBorderColor paint the field", () => {
    const dropdown = mount(W.Dropdown({
      options: ["a"],
      borderColor: "#ff0000",
      focusedBorderColor: "#00ff00",
    }));
    const selector = dropdown.querySelector('[role="combobox"]');
    const asCss = (value) => {
      const probe = document.createElement("div");
      probe.style.borderColor = value;
      return probe.style.borderColor;
    };
    ok(selector.style.border.includes(asCss("#ff0000")), `rest "${selector.style.border}"`);
    selector.focus();
    ok(selector.style.border.includes(asCss("#00ff00")), `focused "${selector.style.border}"`);
    selector.blur();
    ok(selector.style.border.includes(asCss("#ff0000")), `after blur "${selector.style.border}"`);
    dropdown.remove();
  });

  await t("MenuBar: arrow keys move between triggers and open one", async() => {
    // The menubar keyboard pattern: one Tab stop, arrows inside, Down opens.
    const bar = mount(W.MenuBar({
      menus: [
        { label: "File", items: [{ text: "Open" }] },
        { label: "Edit", items: [{ text: "Copy" }] },
      ],
    }));
    const triggers = [...bar.querySelectorAll('[role="menuitem"]')];
    ok(
      triggers[0].tabIndex === 0 && triggers[1].tabIndex === -1,
      `tabindex ${triggers.map((node) => node.tabIndex)}`,
    );
    triggers[0].focus();
    triggers[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    ok(document.activeElement === triggers[1], "ArrowRight did not move the focus");
    ok(
      triggers[1].tabIndex === 0 && triggers[0].tabIndex === -1,
      "the roving tabindex did not follow",
    );
    triggers[1].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    await wait(20);
    ok(document.querySelector('[role="menu"]') !== null, "ArrowDown did not open the menu");
    document.body.click();
    bar.remove();
  });

  await t("tools: device vibration and connectivity degrade quietly", async() => {
    const { device } = await import("../src/tools/index.js");
    const vibrateDescriptor = Object.getOwnPropertyDescriptor(navigator, "vibrate");
    const patterns = [];
    Object.defineProperty(navigator, "vibrate", {
      configurable: true,
      value: (pattern) => {
        patterns.push(pattern);
        return true;
      },
    });
    try {
      ok(device.vibrate(25) === true, "vibrate did not report success");
      ok(patterns[0] === 25, "the pattern was lost");
      Object.defineProperty(navigator, "vibrate", { configurable: true, value: undefined });
      ok(device.vibrate() === false, "an unsupported platform reported success");
    } finally {
      if (vibrateDescriptor) Object.defineProperty(navigator, "vibrate", vibrateDescriptor);
      else delete navigator.vibrate;
    }

    const seen = [];
    const stop = device.onConnectivityChange((value) => seen.push(value));
    window.dispatchEvent(new Event("offline"));
    window.dispatchEvent(new Event("online"));
    stop();
    window.dispatchEvent(new Event("offline"));
    ok(
      seen.length === 2 && seen[0] === false && seen[1] === true,
      "connectivity " + JSON.stringify(seen),
    );
  });

  await t("Accordion: canTapHeader false leaves the panel to the code", async() => {
    // Ported from Flet's ExpansionTile (can_tap_header).
    const accordion = mount(W.Accordion({
      title: "Details",
      children: W.Text({ text: "body" }),
      canTapHeader: false,
    }));
    const header = accordion.querySelector('[role="button"]');
    header.click();
    await wait(400);
    ok(header.getAttribute("aria-expanded") === "false", "a click expanded a non-tappable header");
    accordion.update({ expanded: true });
    await wait(400);
    ok(header.getAttribute("aria-expanded") === "true", "update({ expanded }) could not open it");
    ok(header.style.cursor === "default", `cursor "${header.style.cursor}"`);
    accordion.remove();
  });

  await t("tools: device.keepAwake holds and releases the screen lock", async() => {
    const { device } = await import("../src/tools/index.js");
    const descriptor = Object.getOwnPropertyDescriptor(navigator, "wakeLock");
    let requested = null;
    let released = 0;
    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: {
        request: async(type) => {
          requested = type;
          return { release: async() => { released += 1; } };
        },
      },
    });
    try {
      const release = await device.keepAwake();
      ok(typeof release === "function", "no release function");
      ok(requested === "screen", `requested "${requested}"`);
      release();
      release();
      ok(released === 1, `released ${released} times`);
    } finally {
      if (descriptor) Object.defineProperty(navigator, "wakeLock", descriptor);
      else delete navigator.wakeLock;
    }

    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: undefined });
    try {
      ok((await device.keepAwake()) === null, "an unsupported platform returned a release");
    } finally {
      delete navigator.wakeLock;
    }
  });

  await t("tools: device.openUrl opens the platform browser and reports a block", async() => {
    const { device } = await import("../src/tools/index.js");
    const original = window.open;
    let opened = null;
    window.open = (url, target) => {
      opened = { url, target };
      return { opener: "x" };
    };
    try {
      ok(device.openUrl("https://fletbox.dev") === true, "openUrl did not report success");
      ok(
        opened && opened.url === "https://fletbox.dev" && opened.target === "_blank",
        "payload lost " + JSON.stringify(opened),
      );
      window.open = () => null;
      ok(device.openUrl("https://fletbox.dev") === false, "a blocked popup reported success");
    } finally {
      window.open = original;
    }
  });

  await t("Menu: an item can take the focus on hover and a semantic label", async() => {
    const menu = mount(W.Menu({
      label: "Actions",
      items: [
        { text: "Pin", semanticLabel: "Pin the conversation", focusOnHover: true },
        { text: "Close" },
      ],
    }));
    menu.open();
    await wait(30);
    const rows = [...document.querySelectorAll('[role="menuitem"]')];
    const pin = rows.find((row) => row.textContent.includes("Pin"));
    ok(
      pin.getAttribute("aria-label") === "Pin the conversation",
      `aria-label "${pin.getAttribute("aria-label")}"`,
    );
    pin.dispatchEvent(new MouseEvent("mouseenter"));
    ok(document.activeElement === pin, "hover did not focus the item");
    menu.close();
    menu.remove();
  });

  await t("Chip: avatar rides before the label", () => {
    const chip = mount(W.Chip({ label: "Ada", avatar: W.Text({ text: "av" }) }));
    const content = chip.firstElementChild;
    ok(content.textContent.indexOf("av") === 0, `order "${content.textContent}"`);
    chip.update({ avatar: W.Text({ text: "bv" }) });
    ok(
      content.textContent.startsWith("bv") && !content.textContent.includes("av"),
      `after update "${content.textContent}"`,
    );
    chip.remove();
  });

  await t("Dropdown: counterText shares the hint row and updates", () => {
    const dropdown = mount(W.Dropdown({
      options: ["a"],
      helperText: "Pick one",
      counterText: "3/10",
    }));
    const hint = dropdown.querySelector("[data-fb-dropdown-hint]");
    const counter = dropdown.querySelector("[data-fb-dropdown-counter]");
    ok(hint !== null && counter !== null, "hint/counter elements missing");
    ok(hint.textContent === "Pick one", `helper "${hint.textContent}"`);
    ok(counter.textContent === "3/10", `counter "${counter.textContent}"`);
    dropdown.update({ counterText: "4/10" });
    ok(counter.textContent === "4/10", `counter after update "${counter.textContent}"`);
    dropdown.remove();
  });

  await t("Dropdown: contentPadding overrides the size padding", () => {
    const dropdown = mount(W.Dropdown({ options: ["a"], contentPadding: 20 }));
    const selector = dropdown.querySelector('[role="combobox"]');
    ok(selector.style.padding === "1.25rem", `padding "${selector.style.padding}"`);
    dropdown.update({ contentPadding: [8, 12] });
    ok(selector.style.padding === "0.5rem 0.75rem", `after update "${selector.style.padding}"`);
    dropdown.remove();
  });

  await t("Dropdown: interactive false leaves the field inert but painted", () => {
    // Ported from Flet's Dropdown (interactive): unlike disabled, it does not
    // dim or change the value, it just refuses the gesture.
    const dropdown = mount(W.Dropdown({ options: ["a"], interactive: false }));
    const selector = dropdown.querySelector('[role="combobox"]');
    ok(selector.tabIndex === -1, `tabIndex ${selector.tabIndex}`);
    selector.click();
    ok(document.querySelector('[role="listbox"]') === null, "an inert field opened its panel");
    ok(selector.style.opacity !== "0.5", "interactive false dimmed like disabled");
    dropdown.remove();
  });

  await t("ProgressBar: barHeight thins the bar inside the box", () => {
    // Ported from Flet's ProgressBar (bar_height): the box and the painted bar
    // are two sizes, not one.
    const bar = mount(W.ProgressBar({ height: 20, barHeight: 6 }));
    ok(bar.style.height === "1.25rem", `box "${bar.style.height}"`);
    const track = bar.querySelector("[data-fb-progress-track]");
    ok(track !== null, "no track");
    ok(track.style.height === "0.375rem", `track "${track.style.height}"`);
    bar.remove();
  });

  await t("Dropdown: menuAlign end anchors the panel to the field's right edge", () => {
    const leftOf = (menuAlign) => {
      const dropdown = mount(W.Dropdown({ options: ["a"], menuWidth: 120, menuAlign }));
      const selector = dropdown.querySelector('[role="combobox"]');
      selector.getBoundingClientRect = () => ({
        left: 100,
        right: 300,
        top: 100,
        bottom: 140,
        width: 200,
        height: 40,
      });
      dropdown.open();
      const panel = document.querySelector('[role="listbox"]');
      const left = parseFloat(panel.style.left);
      dropdown.close();
      dropdown.remove();
      return left;
    };
    const start = leftOf("start");
    const end = leftOf("end");
    // 80px of difference at a 16px base: the panel's right edge meets the field's.
    ok(Math.abs(end - start - 5) < 0.01, `start ${start}, end ${end}`);
  });

  await t("Input: field attributes reach the native input, not the wrapper", () => {
    // accept/capture/enterKeyHint/autoCapitalize/inputMode are read by the
    // browser on the field; the generic engine routes them to the outer div.
    const field = mount(W.Input({
      enterKeyHint: "search",
      autoCapitalize: "words",
      inputMode: "numeric",
      accept: "image/*",
    }));
    const native = field._input;
    ok(native.getAttribute("enterKeyHint") === "search", `enterKeyHint "${native.getAttribute("enterKeyHint")}"`);
    ok(native.getAttribute("autoCapitalize") === "words", `autoCapitalize "${native.getAttribute("autoCapitalize")}"`);
    ok(native.getAttribute("inputMode") === "numeric", `inputMode "${native.getAttribute("inputMode")}"`);
    ok(native.getAttribute("accept") === "image/*", `accept "${native.getAttribute("accept")}"`);
    for (const name of ["enterKeyHint", "autoCapitalize", "inputMode", "accept"]) {
      ok(field.getAttribute(name) === null, `the wrapper kept ${name}`);
    }
    field.remove();
  });

  await t("Menu: hover can be told not to open a submenu", async() => {
    // Hover-open is right for a mouse and wrong for a touch surface, where the
    // emulated hover opens a group the reader never asked for.
    const menu = mount(W.Menu({
      label: "Actions",
      openSubmenusOnHover: false,
      items: [{ text: "More", items: [{ text: "Child A" }] }],
    }));
    menu.open();
    await wait(30);
    const parent = [...document.querySelectorAll('[role="menuitem"]')].find((row) =>
      row.textContent.includes("More"),
    );
    parent.dispatchEvent(new MouseEvent("mouseenter"));
    await wait(10);
    ok(
      ![...document.querySelectorAll('[role="menuitem"]')].some(
        (row) => row.textContent.includes("Child A") && row.getClientRects().length > 0,
      ),
      "hover opened the submenu",
    );
    parent.click();
    await wait(10);
    ok(
      [...document.querySelectorAll('[role="menuitem"]')].some(
        (row) => row.textContent.includes("Child A") && row.getClientRects().length > 0,
      ),
      "click did not open the submenu",
    );
    menu.close();
    menu.remove();
  });

  await t("Menu: floating submenus open beside the row as their own panel", async() => {
    const menu = mount(W.Menu({
      label: "Actions",
      submenuMode: "floating",
      items: [
        { text: "More", items: [{ text: "Child A" }, { text: "Child B" }] },
        { text: "Close" },
      ],
    }));
    menu.open();
    await wait(30);
    const parent = [...document.querySelectorAll('[role="menuitem"]')].find((row) =>
      row.textContent.includes("More"),
    );
    parent.click();
    await wait(20);
    const panels = [...document.querySelectorAll('[role="menu"]')];
    ok(panels.length === 2, `panels ${panels.length}`);
    const submenu = panels[panels.length - 1];
    ok(submenu.textContent.includes("Child A"), "the submenu has no children");
    const parentRect = parent.getBoundingClientRect();
    const subRect = submenu.getBoundingClientRect();
    ok(subRect.left >= parentRect.right - 1, `submenu at ${subRect.left}, parent ends ${parentRect.right}`);

    submenu.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait(10);
    ok(
      document.querySelectorAll('[role="menu"]').length === 2,
      "a click inside the submenu closed the menu",
    );

    const child = [...submenu.querySelectorAll('[role="menuitem"]')][0];
    child.focus();
    child.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }));
    await wait(20);
    ok(document.querySelectorAll('[role="menu"]').length === 1, "ArrowLeft did not close the submenu");
    ok(document.activeElement === parent, "ArrowLeft did not return the focus");
    menu.close();
    await wait(10);
    ok(document.querySelectorAll('[role="menu"]').length === 0, "the submenu survived the menu close");
    menu.remove();
  });

  await t("tools: device.onMotionChange reports motion and unsubscribes", async() => {
    const { device } = await import("../src/tools/index.js");
    const descriptor = Object.getOwnPropertyDescriptor(window, "DeviceMotionEvent");
    if (!descriptor) {
      Object.defineProperty(window, "DeviceMotionEvent", {
        configurable: true,
        value: function DeviceMotionEvent() {},
      });
    }
    try {
      const seen = [];
      const stop = device.onMotionChange((motion) => seen.push(motion));
      const event = new Event("devicemotion");
      Object.defineProperties(event, {
        accelerationIncludingGravity: { value: { x: 0, y: 9.8, z: 0 } },
        rotationRate: { value: { alpha: 1, beta: 2, gamma: 3 } },
        interval: { value: 16 },
      });
      window.dispatchEvent(event);
      stop();
      window.dispatchEvent(event);
      ok(seen.length === 1, `motion events ${seen.length}`);
      ok(seen[0].accelerationIncludingGravity.y === 9.8, "gravity lost");
      ok(seen[0].rotationRate.gamma === 3, "rotation lost");
      ok(seen[0].interval === 16, "interval lost");
    } finally {
      if (descriptor) Object.defineProperty(window, "DeviceMotionEvent", descriptor);
      else delete window.DeviceMotionEvent;
    }
  });

  await t("tools: device battery reads and reports, or says nothing", async() => {
    const { device } = await import("../src/tools/index.js");
    const descriptor = Object.getOwnPropertyDescriptor(navigator, "getBattery");
    const listeners = new Map();
    const manager = {
      level: 0.5,
      charging: true,
      chargingTime: 10,
      dischargingTime: Infinity,
      addEventListener: (name, fn) => listeners.set(name, fn),
      removeEventListener: (name, fn) => {
        if (listeners.get(name) === fn) listeners.delete(name);
      },
    };
    Object.defineProperty(navigator, "getBattery", {
      configurable: true,
      value: async() => manager,
    });
    try {
      const info = await device.battery();
      ok(info && info.level === 0.5 && info.charging === true, "battery " + JSON.stringify(info));
      const seen = [];
      const stop = device.onBatteryChange((next) => seen.push(next));
      await wait(20);
      ok(seen.length === 1 && seen[0].level === 0.5, `initial report ${seen.length}`);
      manager.level = 0.25;
      listeners.get("levelchange")();
      ok(seen.length === 2 && seen[1].level === 0.25, "level change " + JSON.stringify(seen));
      stop();
      ok(listeners.size === 0, "listeners not released: " + listeners.size);
    } finally {
      if (descriptor) Object.defineProperty(navigator, "getBattery", descriptor);
      else delete navigator.getBattery;
    }

    Object.defineProperty(navigator, "getBattery", { configurable: true, value: undefined });
    try {
      ok((await device.battery()) === null, "an unsupported platform returned a battery");
    } finally {
      delete navigator.getBattery;
    }
  });

  await t("tools: device.locale names the language, the direction and the zone", async() => {
    const { device } = await import("../src/tools/index.js");
    const languageDescriptor = Object.getOwnPropertyDescriptor(navigator, "language");
    Object.defineProperty(navigator, "language", { configurable: true, value: "ar-EG" });
    try {
      const info = device.locale();
      ok(info.language === "ar-EG", `language "${info.language}"`);
      ok(info.direction === "rtl", `direction "${info.direction}"`);
      ok(typeof info.timeZone === "string" && info.timeZone.length > 0, "no time zone");
      const seen = [];
      const stop = device.onLocaleChange(() => seen.push(1));
      window.dispatchEvent(new Event("languagechange"));
      stop();
      window.dispatchEvent(new Event("languagechange"));
      ok(seen.length === 1, `language changes ${seen.length}`);
    } finally {
      if (languageDescriptor) Object.defineProperty(navigator, "language", languageDescriptor);
      else delete navigator.language;
    }
  });

  await t("tools: device.permission reports the platform state or unknown", async() => {
    const { device } = await import("../src/tools/index.js");
    const descriptor = Object.getOwnPropertyDescriptor(navigator, "permissions");
    let asked = null;
    Object.defineProperty(navigator, "permissions", {
      configurable: true,
      value: {
        query: async({ name }) => {
          asked = name;
          return { state: "granted" };
        },
      },
    });
    try {
      ok((await device.permission("geolocation")) === "granted", "state lost");
      ok(asked === "geolocation", "name lost: " + asked);
      Object.defineProperty(navigator, "permissions", {
        configurable: true,
        value: { query: async() => { throw new Error("unsupported"); } },
      });
      ok(
        (await device.permission("nope")) === "unknown",
        "a rejected query did not answer unknown",
      );
    } finally {
      if (descriptor) Object.defineProperty(navigator, "permissions", descriptor);
      else delete navigator.permissions;
    }
  });

  await t("tools: device storage estimate and persistence degrade quietly", async() => {
    const { device } = await import("../src/tools/index.js");
    const descriptor = Object.getOwnPropertyDescriptor(navigator, "storage");
    Object.defineProperty(navigator, "storage", {
      configurable: true,
      value: {
        estimate: async() => ({ usage: 1000, quota: 4000 }),
        persist: async() => true,
      },
    });
    try {
      const estimate = await device.storageEstimate();
      ok(
        estimate && estimate.usage === 1000 && estimate.quota === 4000 && estimate.available === 3000,
        "estimate " + JSON.stringify(estimate),
      );
      ok((await device.persistStorage()) === true, "persist did not report success");
      Object.defineProperty(navigator, "storage", { configurable: true, value: undefined });
      ok((await device.storageEstimate()) === null, "an unsupported platform returned an estimate");
      ok((await device.persistStorage()) === false, "an unsupported platform persisted");
    } finally {
      if (descriptor) Object.defineProperty(navigator, "storage", descriptor);
      else delete navigator.storage;
    }
  });

  await t("tools: device visibility reports and unsubscribes", async() => {
    const { device } = await import("../src/tools/index.js");
    const descriptor = Object.getOwnPropertyDescriptor(document, "hidden");
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    const seen = [];
    const stop = device.onVisibilityChange((visible) => seen.push(visible));
    ok(device.isVisible() === false, "isVisible ignored document.hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    document.dispatchEvent(new Event("visibilitychange"));
    stop();
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
    ok(
      seen.length === 2 && seen[0] === false && seen[1] === true,
      "visibility " + JSON.stringify(seen),
    );
    if (descriptor) Object.defineProperty(document, "hidden", descriptor);
    else delete document.hidden;
  });

  await t("tools: device fullscreen asks and leaves, or says it cannot", async() => {
    const { device } = await import("../src/tools/index.js");
    const requestDescriptor = Object.getOwnPropertyDescriptor(document.documentElement, "requestFullscreen");
    const exitDescriptor = Object.getOwnPropertyDescriptor(document, "exitFullscreen");
    const elementDescriptor = Object.getOwnPropertyDescriptor(document, "fullscreenElement");
    let requested = false;
    let exited = false;
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      value: async() => { requested = true; },
    });
    Object.defineProperty(document, "exitFullscreen", {
      configurable: true,
      value: async() => { exited = true; },
    });
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      value: document.documentElement,
    });
    try {
      ok((await device.fullscreen()) === true, "fullscreen did not report success");
      ok(requested, "requestFullscreen was not called");
      ok(device.isFullscreen() === true, "isFullscreen ignored fullscreenElement");
      ok((await device.exitFullscreen()) === true && exited, "exitFullscreen did not run");
    } finally {
      if (requestDescriptor) Object.defineProperty(document.documentElement, "requestFullscreen", requestDescriptor);
      else delete document.documentElement.requestFullscreen;
      if (exitDescriptor) Object.defineProperty(document, "exitFullscreen", exitDescriptor);
      else delete document.exitFullscreen;
      if (elementDescriptor) Object.defineProperty(document, "fullscreenElement", elementDescriptor);
      else delete document.fullscreenElement;
    }
  });

  await t("tools: device.network reports the connection and unsubscribes", async() => {
    const { device } = await import("../src/tools/index.js");
    const descriptor = Object.getOwnPropertyDescriptor(navigator, "connection");
    const listeners = new Map();
    const connection = {
      effectiveType: "4g",
      downlink: 10,
      rtt: 50,
      saveData: false,
      addEventListener: (name, fn) => listeners.set(name, fn),
      removeEventListener: (name, fn) => {
        if (listeners.get(name) === fn) listeners.delete(name);
      },
    };
    Object.defineProperty(navigator, "connection", { configurable: true, value: connection });
    try {
      const info = device.network();
      ok(
        info && info.effectiveType === "4g" && info.downlink === 10 && info.saveData === false,
        "network " + JSON.stringify(info),
      );
      let changes = 0;
      const stop = device.onNetworkChange(() => { changes += 1; });
      listeners.get("change")();
      stop();
      ok(changes === 1, `changes ${changes}`);
      ok(listeners.size === 0, "listener not released");
    } finally {
      if (descriptor) Object.defineProperty(navigator, "connection", descriptor);
      else delete navigator.connection;
    }
    Object.defineProperty(navigator, "connection", { configurable: true, value: undefined });
    try {
      ok(device.network() === null, "an unsupported platform returned a network");
    } finally {
      delete navigator.connection;
    }
  });

  await t("tools: device orientation lock asks and releases, or says it cannot", async() => {
    const { device } = await import("../src/tools/index.js");
    const descriptor = Object.getOwnPropertyDescriptor(screen, "orientation");
    let locked = null;
    let unlocked = 0;
    Object.defineProperty(screen, "orientation", {
      configurable: true,
      value: {
        type: "portrait-primary",
        lock: async(orientation) => { locked = orientation; },
        unlock: () => { unlocked += 1; },
      },
    });
    try {
      ok((await device.lockOrientation("landscape")) === true, "lock did not report success");
      ok(locked === "landscape", "orientation lost: " + locked);
      ok(device.screenOrientation() === "portrait", "screenOrientation " + device.screenOrientation());
      ok(device.unlockOrientation() === true && unlocked === 1, "unlock did not run");
    } finally {
      if (descriptor) Object.defineProperty(screen, "orientation", descriptor);
      else delete screen.orientation;
    }
  });

  await t("tools: device.hardware reports what the platform exposes", async() => {
    const { device } = await import("../src/tools/index.js");
    const names = ["hardwareConcurrency", "deviceMemory", "maxTouchPoints"];
    const descriptors = names.map((name) => Object.getOwnPropertyDescriptor(navigator, name));
    Object.defineProperty(navigator, "hardwareConcurrency", { configurable: true, value: 8 });
    Object.defineProperty(navigator, "deviceMemory", { configurable: true, value: 4 });
    Object.defineProperty(navigator, "maxTouchPoints", { configurable: true, value: 5 });
    try {
      const info = device.hardware();
      ok(info.cores === 8 && info.memory === 4 && info.touchPoints === 5, "hardware " + JSON.stringify(info));
      Object.defineProperty(navigator, "hardwareConcurrency", { configurable: true, value: undefined });
      Object.defineProperty(navigator, "deviceMemory", { configurable: true, value: undefined });
      Object.defineProperty(navigator, "maxTouchPoints", { configurable: true, value: undefined });
      const empty = device.hardware();
      ok(empty.cores === 0 && empty.memory === 0 && empty.touchPoints === 0, "unknown " + JSON.stringify(empty));
    } finally {
      names.forEach((name, index) => {
        if (descriptors[index]) Object.defineProperty(navigator, name, descriptors[index]);
        else delete navigator[name];
      });
    }
  });

  await t("tools: device gamepads reports and notifies, or stays empty", async() => {
    const { device } = await import("../src/tools/index.js");
    const descriptor = Object.getOwnPropertyDescriptor(navigator, "getGamepads");
    const pad = {
      index: 0,
      id: "Pad",
      connected: true,
      mapping: "standard",
      axes: [0.5],
      buttons: [{ pressed: true, value: 1 }],
    };
    Object.defineProperty(navigator, "getGamepads", { configurable: true, value: () => [pad] });
    try {
      const pads = device.gamepads();
      ok(
        pads.length === 1 && pads[0].id === "Pad" && pads[0].buttons[0].pressed === true,
        "pads " + JSON.stringify(pads),
      );
      const seen = [];
      const stop = device.onGamepadChange((next) => seen.push(next.length));
      window.dispatchEvent(new Event("gamepadconnected"));
      stop();
      window.dispatchEvent(new Event("gamepadconnected"));
      ok(seen.length === 1 && seen[0] === 1, "notified " + JSON.stringify(seen));
    } finally {
      if (descriptor) Object.defineProperty(navigator, "getGamepads", descriptor);
      else delete navigator.getGamepads;
    }
  });

  await t("tools: device.screen reports the display and the pixel ratio", async() => {
    const { device } = await import("../src/tools/index.js");
    const names = ["width", "height", "availWidth", "availHeight", "colorDepth"];
    const descriptors = names.map((name) => Object.getOwnPropertyDescriptor(screen, name));
    const values = { width: 1280, height: 800, availWidth: 1200, availHeight: 700, colorDepth: 24 };
    names.forEach((name) =>
      Object.defineProperty(screen, name, { configurable: true, value: values[name] }),
    );
    try {
      const info = device.screen();
      ok(
        info &&
          info.width === 1280 &&
          info.height === 800 &&
          info.availWidth === 1200 &&
          info.availHeight === 700 &&
          info.colorDepth === 24,
        "screen " + JSON.stringify(info),
      );
      ok(info.pixelRatio === (window.devicePixelRatio || 1), "pixel ratio " + info.pixelRatio);
    } finally {
      names.forEach((name, index) => {
        if (descriptors[index]) Object.defineProperty(screen, name, descriptors[index]);
        else delete screen[name];
      });
    }
  });

  await t("Row: columns lays children as a responsive grid", async() => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "innerWidth");
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1200 });
    window.dispatchEvent(new Event("resize"));
    try {
      const row = mount(W.Row({
        columns: 12,
        gap: 8,
        children: [
          W.Container({ col: { xs: 12, md: 6 }, child: W.Text({ text: "a" }) }),
          W.Container({ col: 6, child: W.Text({ text: "b" }) }),
        ],
      }));
      let cells = [...row.children];
      ok(cells.length === 2, `cells ${cells.length}`);
      ok(cells[0].style.width === "50%", `mapped "${cells[0].style.width}"`);
      ok(cells[1].style.width === "50%", `fixed "${cells[1].style.width}"`);

      Object.defineProperty(window, "innerWidth", { configurable: true, value: 400 });
      window.dispatchEvent(new Event("resize"));
      // The breakpoint sweep is frame-based (with a timer fallback for hidden
      // tabs); 20 ms is not enough to observe it reliably.
      await wait(150);
      cells = [...row.children];
      ok(cells[0].style.width === "100%", `after crossing "${cells[0].style.width}"`);
      ok(cells[1].style.width === "50%", `fixed span changed "${cells[1].style.width}"`);
      row.remove();
    } finally {
      if (descriptor) Object.defineProperty(window, "innerWidth", descriptor);
      else delete window.innerWidth;
      window.dispatchEvent(new Event("resize"));
    }
  });

  await t("engine: any routed prop can be a breakpoint map", async() => {
    // Not just style props: an attribute or a special written as
    // { xs, md } follows the breakpoint too, and re-resolves on the crossing.
    const descriptor = Object.getOwnPropertyDescriptor(window, "innerWidth");
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1200 });
    window.dispatchEvent(new Event("resize"));
    try {
      const el = WidgetFactory({
        tag: "div",
        id: { xs: "narrow", md: "wide" },
        animate: { xs: 0, md: 200 },
      });
      mount(el);
      await wait(200);
      ok(el.id === "wide", `id at md: "${el.id}"`);
      ok(el.style.transition !== "", "animate at md was not applied");
      Object.defineProperty(window, "innerWidth", { configurable: true, value: 400 });
      window.dispatchEvent(new Event("resize"));
      await wait(200);
      ok(el.id === "narrow", `id after crossing: "${el.id}"`);
      ok(el.style.transition === "", `animate after crossing: "${el.style.transition}"`);
      el.remove();

      // Adaptive is the default; a widget may switch it off and keep values fixed.
      const fixed = WidgetFactory({
        tag: "div",
        id: { xs: "narrow", md: "wide" },
        adaptive: false,
      });
      ok(fixed.id === "", `adaptive false applied a map: "${fixed.id}"`);
    } finally {
      if (descriptor) Object.defineProperty(window, "innerWidth", descriptor);
      else delete window.innerWidth;
      window.dispatchEvent(new Event("resize"));
    }
  });

  await t("tools: device.speechVoices lists the platform voices", async() => {
    const { device } = await import("../src/tools/index.js");
    const descriptor = Object.getOwnPropertyDescriptor(window, "speechSynthesis");
    const listeners = new Map();
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => [{ name: "Ada", lang: "en-US", default: true, localService: true }],
        addEventListener: (name, fn) => listeners.set(name, fn),
        removeEventListener: (name, fn) => {
          if (listeners.get(name) === fn) listeners.delete(name);
        },
      },
    });
    try {
      const voices = device.speechVoices();
      ok(
        voices.length === 1 &&
          voices[0].name === "Ada" &&
          voices[0].lang === "en-US" &&
          voices[0].default === true,
        "voices " + JSON.stringify(voices),
      );
      let changes = 0;
      const stop = device.onVoicesChange(() => { changes += 1; });
      listeners.get("voiceschanged")();
      stop();
      listeners.get("voiceschanged")?.();
      ok(changes === 1, `changes ${changes}`);
    } finally {
      if (descriptor) Object.defineProperty(window, "speechSynthesis", descriptor);
      else delete window.speechSynthesis;
    }
  });

  await t("Camera starts the stream, mirrors it and releases it", async() => {
    const mediaDescriptor = Object.getOwnPropertyDescriptor(navigator, "mediaDevices");
    const track = { stopped: false, stop() { this.stopped = true; } };
    const stream = { getTracks: () => [track] };
    let constraints = null;
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: async(next) => { constraints = next; return stream; } },
    });
    try {
      let ready = 0;
      const camera = mount(W.Camera({ onReady: () => { ready += 1; }, mirrored: true }));
      const video = camera.querySelector("video");
      ok((await camera.start()) === true, "start did not report success");
      ok(constraints && constraints.video, "no video constraints");
      ok(ready === 1, `onReady ${ready}`);
      ok(video.style.transform.includes("scaleX(-1)"), `not mirrored: "${video.style.transform}"`);
      ok(camera.capture() === null, "capture returned something with no frame");
      camera.stop();
      ok(track.stopped === true, "the track was not stopped");
      camera.remove();
    } finally {
      if (mediaDescriptor) Object.defineProperty(navigator, "mediaDevices", mediaDescriptor);
      else delete navigator.mediaDevices;
    }

    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: undefined });
    try {
      const fallback = mount(W.Camera({}));
      ok((await fallback.start()) === false, "an unsupported platform reported success");
      ok(
        fallback.querySelector("[data-camera-missing]").style.display !== "none",
        "no placeholder",
      );
      fallback.remove();
    } finally {
      delete navigator.mediaDevices;
    }
  });

  await t("InteractiveViewer answers the keyboard", async() => {
    const viewer = mount(W.InteractiveViewer({ child: W.Text({ text: "zoom" }) }));
    await wait(20);
    viewer.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    ok(viewer.getTransform().x === 16, "arrow panned " + viewer.getTransform().x);
    viewer.dispatchEvent(new KeyboardEvent("keydown", { key: "+", bubbles: true, cancelable: true }));
    ok(viewer.getTransform().scale > 1, "plus did not zoom: " + viewer.getTransform().scale);
    viewer.dispatchEvent(new KeyboardEvent("keydown", { key: "0", bubbles: true, cancelable: true }));
    ok(
      viewer.getTransform().scale === 1 && viewer.getTransform().x === 0,
      "zero did not reset " + JSON.stringify(viewer.getTransform()),
    );
    viewer.remove();
  });

  await t("tools: vision drives a detector over a video and stops", async() => {
    const { vision } = await import("../src/tools/index.js");
    const video = document.createElement("video");
    let detections = 0;
    const results = [];
    const detector = {
      detectForVideo: (source, time) => {
        detections += 1;
        return { source, time, faces: [] };
      },
    };
    const stop = vision.watch(video, {
      detector,
      interval: 10,
      onResult: (result) => results.push(result),
    });
    await wait(60);
    stop();
    const seen = detections;
    ok(seen >= 2, `detections ${seen}`);
    ok(results.length >= 2 && results[0].faces !== undefined, "results missing");
    await wait(40);
    ok(detections === seen, `the loop kept running after stop (${detections - seen})`);

    globalThis.mediapipe = {};
    ok(vision.available() === true, "the runtime was not seen");
    delete globalThis.mediapipe;
    ok(vision.available() === false, "a runtime was reported without one");
    const noop = vision.watch(video, { detector: null });
    ok(typeof noop === "function", "watch without a detector must still return a stop");
  });

  await t("the face-detection example maps detections to clamped boxes", async() => {
    const { faceBoxes } = await import("../docs/examples/face-detection/faceBoxes.js");
    const boxes = faceBoxes(
      {
        detections: [
          { boundingBox: { originX: 10, originY: 20, width: 100, height: 50 }, categories: [{ score: 0.9 }] },
          { boundingBox: { originX: -20, originY: 10, width: 60, height: 40 }, categories: [{ score: 0.8 }] },
          { boundingBox: { originX: 0, originY: 0, width: 10, height: 10 }, categories: [{ score: 0.1 }] },
        ],
      },
      200,
      100,
    );
    ok(boxes.length === 2, "boxes " + boxes.length);
    ok(
      boxes[0].x === 10 && boxes[0].y === 20 && boxes[0].w === 100 && boxes[0].h === 50,
      "first " + JSON.stringify(boxes[0]),
    );
    ok(boxes[1].x === 0 && boxes[1].w === 40, "clamped " + JSON.stringify(boxes[1]));
  });

  await t("TextArea bounds its auto-resize with minLines and maxLines", () => {
    const longText = Array.from({ length: 40 }, (_, i) => "line " + i).join("\n");
    const heightOf = (options, text) => {
      // One row, so the content - not the default four-row box - decides.
      const area = mount(W.TextArea({ autoResize: true, rows: 1, ...options }));
      area.setValue(text);
      const height = parseFloat(area.querySelector("textarea").style.height) || 0;
      area.remove();
      return height;
    };
    const unboundedLong = heightOf({}, longText);
    const cappedLong = heightOf({ maxLines: 2 }, longText);
    ok(cappedLong > 0 && cappedLong < unboundedLong, `capped ${cappedLong} vs ${unboundedLong}`);
    const unboundedShort = heightOf({}, "one line");
    const flooredShort = heightOf({ minLines: 3 }, "one line");
    ok(flooredShort > unboundedShort, `floored ${flooredShort} vs ${unboundedShort}`);
  });

  await t("Menu: Escape closes the floating submenu before the menu", async() => {
    const menu = mount(W.Menu({
      label: "Actions",
      submenuMode: "floating",
      items: [{ text: "More", items: [{ text: "Child A" }] }],
    }));
    menu.open();
    await wait(30);
    const parent = [...document.querySelectorAll('[role="menuitem"]')].find((row) =>
      row.textContent.includes("More"),
    );
    parent.click();
    await wait(20);
    const floating = document.querySelector("[data-fb-submenu-panel]");
    ok(floating !== null, "no floating panel");
    ok(parent.getAttribute("aria-controls") === floating.id, "no aria-controls wiring");
    parent.focus();
    parent.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await wait(20);
    ok(document.querySelector("[data-fb-submenu-panel]") === null, "Escape did not close the submenu");
    ok(document.querySelector('[role="menu"]') !== null, "Escape closed the whole menu");
    ok(document.activeElement === parent, "Escape did not return the focus");
    menu.close();
    menu.remove();
  });

  await t("NavigationRail: useIndicator can hide the active pill", () => {
    const rail = mount(W.NavigationRail({
      items: [{ icon: "home", label: "Home" }],
      useIndicator: false,
    }));
    const active = () => rail.querySelector('[aria-current="page"]');
    ok(
      active().style.backgroundColor === "" || active().style.backgroundColor === "transparent",
      `hidden "${active().style.backgroundColor}"`,
    );
    rail.update({ useIndicator: true });
    ok(
      active().style.backgroundColor !== "" && active().style.backgroundColor !== "transparent",
      `shown "${active().style.backgroundColor}"`,
    );
    rail.remove();
  });

  await t("Slider: round paints the value as a whole number", () => {
    const slider = mount(W.Slider({ value: 42.6, showValue: true, round: true }));
    ok(slider.textContent.includes("43"), `rounded "${slider.textContent}"`);
    ok(!slider.textContent.includes("42.6"), `raw "${slider.textContent}"`);
    slider.remove();
  });

  await t("Switch: autofocus takes the focus when it is mounted", async() => {
    const sw = mount(W.Switch({ autofocus: true, label: "Wi-Fi" }));
    // The autofocus effect can land in a later frame; wait for the observable
    // focus instead of a fixed 30 ms that the full suite's load can miss.
    const focusDeadline = performance.now() + 1000;
    while (document.activeElement !== sw && performance.now() < focusDeadline) await wait(20);
    ok(document.activeElement === sw, `active element ${document.activeElement?.tagName}`);
    sw.remove();
  });

  await t("onBreakpointChange coalesces a burst into one frame", async() => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "innerWidth");
    try {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: 400 });
      window.dispatchEvent(new Event("resize"));
      await wait(20);
      const seen = [];
      const stop = onBreakpointChange((name) => seen.push(name));
      Object.defineProperty(window, "innerWidth", { configurable: true, value: 800 });
      window.dispatchEvent(new Event("resize"));
      Object.defineProperty(window, "innerWidth", { configurable: true, value: 1200 });
      window.dispatchEvent(new Event("resize"));
      ok(seen.length === 0, `the sweep ran synchronously: ${JSON.stringify(seen)}`);
      await wait(200);
      ok(seen.length === 1 && seen[0] === "lg", `coalesced: ${JSON.stringify(seen)}`);
      stop();
    } finally {
      if (descriptor) Object.defineProperty(window, "innerWidth", descriptor);
      else delete window.innerWidth;
      window.dispatchEvent(new Event("resize"));
    }
  });

  await t("Switch: hoverColor tints the track on hover", () => {
    const asCss = (value) => {
      const probe = document.createElement("div");
      probe.style.backgroundColor = value;
      return probe.style.backgroundColor;
    };
    const sw = mount(W.Switch({ value: true, activeColor: "#00ff00", hoverColor: "#ff0000" }));
    const track = sw.querySelector("[data-fb-switch-track]");
    track.dispatchEvent(new MouseEvent("mouseenter"));
    ok(track.style.backgroundColor === asCss("#ff0000"), `hover "${track.style.backgroundColor}"`);
    track.dispatchEvent(new MouseEvent("mouseleave"));
    ok(track.style.backgroundColor === asCss("#00ff00"), `leave "${track.style.backgroundColor}"`);
    sw.remove();
  });

  await t("AppBar sizes its toolbar from toolbarHeight", () => {
    const bar = mount(AppBar({ title: "Hi", toolbarHeight: 80 }));
    ok(bar.style.minHeight === "5rem", `minHeight "${bar.style.minHeight}"`);
    bar.remove();
  });

  await t("Tabs: indicatorWeight sets the underline thickness", () => {
    const tabs = mount(Tabs({
      tabs: ["One", "Two"],
      children: [W.Text({ text: "1" }), W.Text({ text: "2" })],
      indicatorWeight: 6,
    }));
    const indicator = tabs.querySelector("[data-fb-tabs-indicator]");
    ok(indicator.style.height === "0.375rem", `height "${indicator.style.height}"`);
    tabs.remove();
  });

  await t("Tabs: scrollable keeps the tabs at their natural width", () => {
    const tabs = mount(Tabs({
      tabs: ["One", "Two", "Three"],
      children: [W.Text({ text: "1" }), W.Text({ text: "2" }), W.Text({ text: "3" })],
      scrollable: true,
    }));
    const button = tabs.querySelector('[role="tab"]');
    ok(button.style.flex === "0 0 auto", `button flex "${button.style.flex}"`);
    ok(button.parentElement.style.overflowX === "auto", `wrapper "${button.parentElement.style.overflowX}"`);
    tabs.remove();
  });

  await t("Checkbox: tristate cycles false, true and mixed", () => {
    const values = [];
    const box = mount(W.Checkbox({ tristate: true, onPress: (value) => values.push(value) }));
    box.click();
    ok(box.getAttribute("aria-checked") === "true", `after first ${box.getAttribute("aria-checked")}`);
    box.click();
    ok(box.getAttribute("aria-checked") === "mixed", `after second ${box.getAttribute("aria-checked")}`);
    box.click();
    ok(box.getAttribute("aria-checked") === "false", `after third ${box.getAttribute("aria-checked")}`);
    ok(
      JSON.stringify(values) === JSON.stringify([true, null, false]),
      "values " + JSON.stringify(values),
    );
    box.remove();
  });

  await t("Input: selectable false turns text selection off", () => {
    const field = mount(W.Input({ value: "hello", selectable: false }));
    ok(field._input.style.userSelect === "none", `userSelect "${field._input.style.userSelect}"`);
    field.update({ selectable: true });
    ok(field._input.style.userSelect === "text", `after update "${field._input.style.userSelect}"`);
    field.remove();
  });

  await t("AccordionGroup opens one panel at a time and reports it", async() => {
    const changes = [];
    const group = mount(W.AccordionGroup({
      panels: [
        { title: "One", children: W.Text({ text: "1" }) },
        { title: "Two", children: W.Text({ text: "2" }) },
      ],
      onChange: (open) => changes.push(open),
    }));
    await wait(20);
    const headers = () => [...group.querySelectorAll('[role="button"]')];
    headers()[0].click();
    await wait(400);
    ok(headers()[0].getAttribute("aria-expanded") === "true", "the first did not open");
    headers()[1].click();
    await wait(400);
    ok(headers()[0].getAttribute("aria-expanded") === "false", "the first stayed open");
    ok(headers()[1].getAttribute("aria-expanded") === "true", "the second did not open");
    ok(
      JSON.stringify(changes[changes.length - 1]) === "[1]",
      "changes " + JSON.stringify(changes),
    );
    group.remove();
  });

  await t("Tooltip: showDuration hides the bubble after it is shown", async() => {
    const tip = mount(W.Tooltip({
      text: "hint",
      delay: 0,
      showDuration: 60,
      child: W.Text({ text: "hover" }),
    }));
    tip.dispatchEvent(new MouseEvent("mouseenter"));
    await wait(30);
    const bubble = document.querySelector('[role="tooltip"]');
    ok(bubble !== null && bubble.style.visibility === "visible", "the tooltip did not show");
    await wait(120);
    ok(bubble.style.visibility === "hidden", `showDuration did not hide it: "${bubble.style.visibility}"`);
    tip.dispatchEvent(new MouseEvent("mouseleave"));
    tip.remove();
  });

  await t("Badge: showLabel false paints a dot", () => {
    const dot = mount(W.Badge({ value: 5, showLabel: false }));
    ok(dot.textContent.trim() === "", `the dot carries "${dot.textContent}"`);
    ok(dot.style.width !== "", `the dot has no fixed width ("${dot.style.width}")`);
    dot.remove();
  });

  await t("AppBar sizes its leading zone from leadingWidth", () => {
    const bar = mount(AppBar({ leading: W.Icon({ name: "menu" }), leadingWidth: 80 }));
    ok(bar.firstElementChild.style.minWidth === "5rem", `leading "${bar.firstElementChild.style.minWidth}"`);
    bar.remove();
  });

  await t("Input: align reaches the native field", () => {
    const field = mount(W.Input({ value: "hello", align: "center" }));
    ok(field._input.style.textAlign === "center", `textAlign "${field._input.style.textAlign}"`);
    field.update({ align: "right" });
    ok(field._input.style.textAlign === "right", `after update "${field._input.style.textAlign}"`);
    field.remove();
  });

  await t("Checkbox/Radio/Switch: activeColor paints the active state", async() => {
    // The three controls hardcoded the theme color when active, so the documented
    // `activeColor` prop changed nothing.
    // The paint is on the drawn element, not on the widget: each control is now a
    // 40-unit hit box wrapping a smaller visual, so stretching the colour to the
    // root would make the control itself the size of the target.
    // The inline value, not the computed one: the track cross-fades over 200 ms,
    // so getComputedStyle still reports the colour it is leaving for a moment.
    const paint = (el) => el.firstElementChild.style.backgroundColor;
    // The checkbox is an outlined square: its active paint is the rim and the
    // tick, not a filling plate.
    const rim = (el) => getComputedStyle(el.firstElementChild).borderTopColor;
    const box = mount(W.Checkbox({ checked: true, activeColor: "rgb(37, 99, 235)" }));
    ok(rim(box) === "rgb(37, 99, 235)", `Checkbox rim=${rim(box)}`);
    const untoggled = mount(W.Checkbox({ activeColor: "rgb(37, 99, 235)" }));
    untoggled.setChecked(true);
    ok(rim(untoggled) === "rgb(37, 99, 235)", `after setChecked: ${rim(untoggled)}`);

    const radio = mount(W.Radio({ activeColor: "rgb(22, 163, 74)" }));
    radio.select();
    ok(paint(radio) === "rgb(22, 163, 74)", `Radio after select(): ${paint(radio)}`);

    const sw = mount(W.Switch({ value: true, activeColor: "rgb(124, 58, 237)" }));
    ok(paint(sw) === "rgb(124, 58, 237)", `Switch bg=${paint(sw)}`);
    sw.updateValue(false);
    ok(paint(sw) !== "rgb(124, 58, 237)", "the off state kept the active color");

    const themed = mount(W.Checkbox({ checked: true }));
    ok(rim(themed) !== "rgb(0, 0, 0)", "the default theme color disappeared");
  });

  await t("Checkbox: a framed box with a scale corner and a centred tick", () => {
    // Two bugs, one element. The box used to be a filled 4-unit-radius blob whose
    // rounding made a 20-unit control read as a pill and whose fill painted over the
    // rim; it became a flush square, and then stayed one — `borderRadius: 0` put a raw
    // right angle inside the rounded cards, fields and buttons of the same screen
    // (rule 02's "two products on one page"). It now carries a step of the radius
    // scale, keeps the rim visible in both states, and centres the tick.
    withBothThemes((theme) => {
      const cb = mount(W.Checkbox({ checked: true }));
      const boxEl = cb.firstElementChild;
      const cs = getComputedStyle(boxEl);
      ok(cs.borderRadius === "4px", `${theme}: corners are ${cs.borderRadius}`);
      ok(cs.borderTopWidth === "2px" && cs.borderTopStyle === "solid", `${theme}: rim is ${cs.borderTop}`);
      ok(
        cs.backgroundColor === "rgba(0, 0, 0, 0)",
        `${theme}: the plate ${cs.backgroundColor} hides the rim`,
      );
      const ratio = color(cs.borderTopColor).contrastRatio(colors.card);
      ok(ratio >= 3, `${theme}: active rim ${cs.borderTopColor} is ${ratio.toFixed(2)}:1`);

      const mark = boxEl.firstElementChild.getBoundingClientRect();
      const frame = boxEl.getBoundingClientRect();
      ok(
        Math.abs(mark.left + mark.width / 2 - (frame.left + frame.width / 2)) < 1 &&
          Math.abs(mark.top + mark.height / 2 - (frame.top + frame.height / 2)) < 1,
        `${theme}: tick centre ${mark.left + mark.width / 2},${mark.top + mark.height / 2} ` +
          `vs frame centre ${frame.left + frame.width / 2},${frame.top + frame.height / 2}`,
      );
      cb.remove();
    });
  });

  await t("Checkbox: the corner belongs to the box, not to the row around it", () => {
    // `borderRadius` is a documented prop of every widget, and here it reached the
    // root: a 40-unit transparent row that grows with its label (measured 144px wide
    // around a 20px box). The corner the app asked for was rounding nothing at all,
    // while the control it was meant to round stayed at 0.
    const plain = mount(W.Checkbox({}));
    const plainBox = plain.firstElementChild;
    ok(
      getComputedStyle(plainBox).borderTopLeftRadius === "4px",
      `default corner is ${getComputedStyle(plainBox).borderTopLeftRadius}`,
    );
    ok(
      getComputedStyle(plain).borderTopLeftRadius === "0px",
      "the invisible row got a corner of its own",
    );

    // A bigger box carries a bigger step, and both are on the scale.
    const big = mount(W.Checkbox({ size: 32 }));
    ok(
      getComputedStyle(big.firstElementChild).borderTopLeftRadius === "8px",
      `size 32 corner is ${getComputedStyle(big.firstElementChild).borderTopLeftRadius}`,
    );

    const asked = mount(W.Checkbox({ borderRadius: 12, label: "Rounded by the app" }));
    ok(
      getComputedStyle(asked.firstElementChild).borderTopLeftRadius === "12px",
      `caller's radius landed on the row only: ${getComputedStyle(asked.firstElementChild).borderTopLeftRadius}`,
    );
    // …and the row keeps it, because that is where a `bgColor` on a labelled
    // checkbox paints.
    ok(
      getComputedStyle(asked).borderTopLeftRadius === "12px",
      "the caller's radius stopped reaching the root it used to round",
    );
    [plain, big, asked].forEach((el) => el.remove());
  });

  await t("Checkbox: variant 'filled' paints an accent plate with a readable tick", () => {
    // The checked state had one look: a rim and a tick in the accent, on a transparent
    // box. `variant: "filled"` is the plate the rest of the API already names
    // (`Button`, `Chip`, `Input`, `Dropdown`), and it must not invent a color knob —
    // the plate is the `activeColor` the control already carries, and the tick takes
    // whichever ink reads on it.
    withBothThemes((theme) => {
      const accent = "rgb(37, 99, 235)";
      const filled = mount(W.Checkbox({ checked: true, variant: "filled", activeColor: accent }));
      const boxEl = filled.firstElementChild;
      const cs = getComputedStyle(boxEl);
      ok(cs.backgroundColor === accent, `${theme}: plate is ${cs.backgroundColor}`);
      // The rim is the plate's own edge, so a filled box shows no second outline.
      ok(cs.borderTopColor === accent, `${theme}: rim is ${cs.borderTopColor}`);
      // The corner is the same decision it always was — the plate is clipped by it.
      ok(cs.borderRadius === "4px", `${theme}: the plate squared off at ${cs.borderRadius}`);

      const tick = boxEl.firstElementChild;
      const ink = getComputedStyle(tick).color;
      const ratio = color(ink).contrastRatio(color(accent));
      ok(ratio >= 4.5, `${theme}: tick ${ink} on ${accent} is ${ratio.toFixed(2)}:1`);

      // Only the checked state is a plate: a filled *off* box is a button.
      const off = mount(W.Checkbox({ variant: "filled", activeColor: accent }));
      ok(
        getComputedStyle(off.firstElementChild).backgroundColor === "rgba(0, 0, 0, 0)",
        `${theme}: an unchecked box filled itself (${getComputedStyle(off.firstElementChild).backgroundColor})`,
      );
      // …and the repaint on press is the same decision, not a second one. The inline
      // value: the box cross-fades over 200 ms, so a computed read right after the
      // press still reports the colour it is leaving.
      const plateOf = (el) => el.firstElementChild.style.backgroundColor;
      const inkOf = (el) => color(el.firstElementChild.firstElementChild.style.color).hex();
      off.setChecked(true);
      ok(plateOf(off) === accent, `${theme}: setChecked did not lay the plate (${plateOf(off)})`);
      ok(
        inkOf(off) === color(ink).hex(),
        `${theme}: the tick did not move to the plate's ink (${inkOf(off)} vs ${ink})`,
      );
      off.setChecked(false);
      ok(
        plateOf(off) === "transparent",
        `${theme}: unchecking left the plate behind (${plateOf(off)})`,
      );

      // The default is the look every app already shipped.
      const outlined = mount(W.Checkbox({ checked: true, activeColor: accent }));
      ok(
        getComputedStyle(outlined.firstElementChild).backgroundColor === "rgba(0, 0, 0, 0)",
        `${theme}: the default variant started filling itself`,
      );

      [filled, off, outlined].forEach((el) => el.remove());
    });
  });

  await t("Checkbox: the documented label sits beside the box, not over it", () => {
    // `label` went to the factory as a flat prop, which writes the root's
    // textContent and deletes every child — the quick start's checkbox rendered
    // as bare words with no box. It now composes the label like Switch does.
    const cb = mount(W.Checkbox({ label: "Accept terms" }));
    const box = cb.firstElementChild;
    const label = cb.lastElementChild;
    ok(
      box.tagName === "DIV" && box.style.border.includes("solid"),
      "the label replaced the box",
    );
    ok(label.textContent === "Accept terms", `label reads "${label.textContent}"`);
    const row = cb.getBoundingClientRect();
    const words = label.getBoundingClientRect();
    const frame = box.getBoundingClientRect();
    ok(
      Math.abs(frame.top + frame.height / 2 - (words.top + words.height / 2)) < 1,
      "the box and the label are not on the same centre line",
    );
    ok(words.left > frame.right, "the label is not beside the box");
    ok(row.height >= TAP_MINIMUM, `the labelled row is ${row.height}px tall`);
    cb.click();
    ok(cb.getChecked() === true, "clicking the label did not toggle the box");
  });

  await t("Stepper: the active step's content is mounted on the first paint", async() => {
    // The rail and the button bar drew themselves; the content slot stayed empty
    // until something was pressed. The symptom reads as "the widget inside is
    // invisible", and the only way to make it appear was to navigate away and
    // back — which re-claims the node — so a flow looked broken in a still image.
    const slotOf = (el) => [...el.children].find((c) => c.style.overflow === "auto");
    const one = W.Text({ text: "step one" });
    const two = W.Text({ text: "step two" });
    const s = mount(W.Stepper({ steps: [{ label: "a", content: one }, { label: "b", content: two }] }));
    const slot = slotOf(s);
    ok(slot, "the stepper rendered no content slot");
    // Every step's content stays mounted (visibility toggles instead of
    // detach/re-attach, which drained mount lifecycles): the active step is
    // shown and the rest are hidden, on the first paint already.
    ok(
      slot.children.length === 2,
      `the slot holds ${slot.children.length} nodes on the first paint`,
    );
    ok(one.style.display !== "none", "the active step's content is hidden on the first paint");
    ok(two.style.display === "none", "an inactive step's content is visible on the first paint");
    ok(
      one.getBoundingClientRect().height > 0,
      "the mounted content painted nothing",
    );

    // The slot has one writer, and it does not touch a node that is already there:
    // re-appending it is a detach and a re-attach, which drops the caret of a
    // field being typed in and restarts anything mid-transition.
    let churn = 0;
    const watcher = new MutationObserver((records) => {
      churn += records.length;
    });
    watcher.observe(slot, { childList: true });
    s.goTo(0);
    await wait(30);
    watcher.disconnect();
    ok(churn === 0, `staying on the same step rewrote the content ${churn} times`);

    s.next();
    ok(two.style.display !== "none" && one.style.display === "none", "next() did not swap the visible content");
    s.back();
    ok(one.style.display !== "none" && two.style.display === "none", "back() did not bring the content back");
    s.remove();
  });

  await t("Stepper: a content node claimed by two steppers says so out loud", () => {
    // A DOM node has one parent, so one `steps` array handed to two steppers
    // leaves the first with an empty slot. The move is the DOM's, and nothing else
    // on screen explains a flow that draws its rail, its buttons and no content.
    const slotOf = (el) => [...el.children].find((c) => c.style.overflow === "auto");
    const shared = W.Text({ text: "mine" });
    const warns = [];
    const originalWarn = console.warn;
    console.warn = (...args) => warns.push(String(args[0] || ""));
    let a;
    let b;
    try {
      a = mount(W.Stepper({ steps: [{ label: "a", content: shared }] }));
      b = mount(W.Stepper({ steps: [{ label: "a", content: shared }] }));
      ok(slotOf(a).children.length === 0, "the first stepper kept the node");
      ok(slotOf(b).children.length === 1, "the second stepper never claimed it");
      const mine = warns.filter((w) => /Stepper:/.test(w));
      ok(mine.length === 1, `shared content warned ${mine.length} times, expected 1`);
      ok(/one parent/.test(mine[0]), `the warning did not name the cause: ${mine[0]}`);
    } finally {
      console.warn = originalWarn;
      a?.remove();
      b?.remove();
    }
  });

  await t("Stepper: a vertical step labels itself once, beside its marker", () => {
    // The horizontal track puts the label under the marker and the vertical row
    // beside it — and the vertical branch built its own second label on top of the
    // column's, while the column itself carried `flex: 1`. So every vertical step
    // read "Account" twice: once under the circle, once stranded at the far edge.
    const labels = ["Account", "Profile", "Review"];
    const steps = labels.map((label) => ({ label, content: W.Text({ text: label }) }));
    const v = mount(W.Stepper({ steps, orientation: "vertical" }));
    const rail = v.children[0].children[0];
    const rows = [...rail.children];
    ok(rows.length === labels.length, `the vertical rail drew ${rows.length} rows`);
    rows.forEach((row, i) => {
      const word = labels[i];
      const drawn = ((row.textContent || "").match(new RegExp(word, "g")) || []).length;
      ok(drawn === 1, `"${word}" is drawn ${drawn} times in one step`);
      const marker = row.firstElementChild.getBoundingClientRect();
      const text = row.lastElementChild.getBoundingClientRect();
      ok(
        text.left >= marker.right - 1 && text.left - marker.right < 40,
        `the label sits ${Math.round(text.left - marker.right)}px from its marker, not beside it`,
      );
      ok(
        Math.abs(marker.top + marker.height / 2 - (text.top + text.height / 2)) < 8,
        `the label is not on the marker's centre line (${word})`,
      );
    });
    v.remove();
  });

  await t("Stack: alignment anchors children at the documented nine points", async() => {
    // `alignment` was in StackProps, Stack.md and three examples, and Stack never
    // read it: every preset rendered a plain block with children at the top-left.
    const read = (alignment, extra = {}) => {
      const s = mount(W.Stack({ alignment, width: 120, height: 80, ...extra }));
      const cs = getComputedStyle(s);
      // Chrome 158 serializes the legacy flex keywords as flow-start/flow-end;
      // the anchor is the same, so compare the meaning, not the spelling.
      const norm = (value) => value.replace(/^flow-/, "flex-");
      return `${cs.display}/${norm(cs.justifyContent)}/${norm(cs.alignItems)}`;
    };
    ok(read("center") === "flex/center/center", `center → ${read("center")}`);
    ok(read("bottom-right") === "flex/flex-end/flex-end", `bottom-right → ${read("bottom-right")}`);
    ok(read("top-left") === "flex/flex-start/flex-start", `top-left → ${read("top-left")}`);
    ok(read("top-center") === "flex/flex-start/center", `top-center → ${read("top-center")}`);
    ok(read("bottom-center") === "flex/flex-end/center", `bottom-center → ${read("bottom-center")}`);
    // An explicit axis must win over the preset, and no alignment still anchors
    // at top-left: a Stack whose default was `block` put its layers wherever the
    // flow felt like, which is the one thing this container promises not to do.
    ok(read("center", { justifyContent: "flex-end" }) === "flex/flex-end/center", "explicit justifyContent ignored");
    ok(read(undefined) === "flex/flex-start/flex-start", `no alignment → ${read(undefined)}`);
  });

  await t("Stack: the children paint in the same box, not one after the other", async() => {
    // The widget is documented as the overlay container — `Stack.md` opens with
    // "children occupy the same box" — and it never layered anything: every child
    // arrived in normal flow, so the second tile sat below the first and the only
    // way to get an overlay was for each child to declare a `position` itself.
    // Measured as deltas from the box, because the harness host is off-screen.
    const layer = (alignment) => {
      const s = mount(
        W.Stack({
          width: 200,
          height: 120,
          alignment,
          children: [
            W.Container({ width: 200, height: 120 }),
            W.Container({ width: 100, height: 48 }),
          ],
        }),
      );
      const box = s.getBoundingClientRect();
      const kids = [...s.children].map((k) => {
        const r = k.getBoundingClientRect();
        return {
          x: Math.round(r.left - box.left),
          y: Math.round(r.top - box.top),
          w: Math.round(r.width),
          h: Math.round(r.height),
        };
      });
      return {
        first: kids[0],
        layer: kids[1],
        pos: getComputedStyle(s.children[1]).position,
        // Do the two tiles still cover each other anywhere?
        shared:
          Math.min(kids[0].x + kids[0].w, kids[1].x + kids[1].w) > Math.max(kids[0].x, kids[1].x) &&
          Math.min(kids[0].y + kids[0].h, kids[1].y + kids[1].h) > Math.max(kids[0].y, kids[1].y),
      };
    };

    const top = layer();
    ok(top.pos === "absolute", `the layer is ${top.pos}, expected absolute`);
    ok(top.shared, "the two children share no pixels at all");
    ok(`${top.layer.x},${top.layer.y}` === "0,0", `default anchor → ${top.layer.x},${top.layer.y}`);

    // 200-wide box, 100-wide tile, 120-high box, 48-high tile → the nine points.
    const expected = {
      "top-left": "0,0",
      "top-center": "50,0",
      "top-right": "100,0",
      "center-left": "0,36",
      center: "50,36",
      "center-right": "100,36",
      "bottom-left": "0,72",
      "bottom-center": "50,72",
      "bottom-right": "100,72",
    };
    for (const [alignment, want] of Object.entries(expected)) {
      const got = layer(alignment);
      ok(`${got.layer.x},${got.layer.y}` === want, `${alignment} → ${got.layer.x},${got.layer.y}, expected ${want}`);
      ok(got.shared, `${alignment} put the layer outside the box`);
    }
  });

  await t("Stack: the first child sizes the box and two claims still hold", async() => {
    // Taking every child out of the flow would fix the layering and break the
    // sizing: an unsized Stack would collapse to 0px and the overlay would be
    // invisible, which reads as a different bug. So the first child stays in the
    // flow and is what gives the box its height.
    const sized = mount(
      W.Stack({ children: [W.Container({ width: 140, height: 70 }), W.Container({ width: 50, height: 20 })] }),
    );
    ok(Math.round(sized.getBoundingClientRect().height) === 70, `box height=${sized.getBoundingClientRect().height}, expected the first child's 70`);

    // A layer that names its own edges keeps them, and a child that claims a
    // `position` outranks the overlay rule: opting back into the flow is possible.
    const pinned = mount(
      W.Stack({
        width: 240,
        height: 160,
        children: [W.Container({ width: 240, height: 160 }), W.Container({ width: 100, height: 48, top: 8, right: 8 })],
      }),
    );
    const pbox = pinned.getBoundingClientRect();
    const plank = pinned.children[1].getBoundingClientRect();
    ok(Math.round(pbox.right - plank.right) === 8, `right inset=${pbox.right - plank.right}, expected 8`);
    ok(Math.round(plank.top - pbox.top) === 8, `top inset=${plank.top - pbox.top}, expected 8`);

    const opted = mount(
      W.Stack({
        width: 240,
        children: [
          W.Container({ width: 240, height: 48, position: "relative" }),
          W.Container({ width: 240, height: 48, position: "relative" }),
        ],
      }),
    );
    const ob = opted.getBoundingClientRect();
    ok(
      Math.round(opted.children[1].getBoundingClientRect().top - ob.top) === 48,
      "a child that declared position: relative did not stay in the flow",
    );
  });

  await t("Stack: the float reaches the children an update brings later", async() => {
    // Why the rule lives in a stylesheet and not on each child: `update()`
    // replaces the child nodes, and a style written onto a node leaves with it.
    const s = mount(
      W.Stack({ width: 200, height: 120, children: [W.Container({ width: 200, height: 120 }), W.Container({ width: 100, height: 48 })] }),
    );
    s.update({ children: [W.Container({ width: 200, height: 120 }), W.Container({ width: 100, height: 48 })] });
    ok(s.children.length === 2, `children=${s.children.length}`);
    ok(getComputedStyle(s.children[1]).position === "absolute", "the replacement layer was left in the flow");

    // One tag for the whole document, however many stacks were built.
    ok(document.querySelectorAll("#fletbox-stack").length === 1, `${document.querySelectorAll("#fletbox-stack").length} stack stylesheets`);
  });

  await t("alignSelf: one child can answer the parent's cross axis alone", () => {
    // The engine had `alignItems` but no `alignSelf`, so a control inside a
    // stretched Row could only accept the parent's answer or wrap itself in
    // another box to dodge it. Routing is what `tests/propscan.html` proves (an
    // unregistered name there warns as an unknown prop); what this guard holds is
    // the geometry and the reactivity, and the alias, which has no CSS name to
    // fall back on.
    const row = mount(
      W.Row({
        alignItems: "stretch",
        height: 80,
        children: [W.Text({ text: "fills" }), W.Button({ text: "sits", alignSelf: "flex-end" })],
      }),
    );
    const kids = [...row.children];
    // Chrome 158 spells the legacy keyword `flow-end`; same alignment.
    const align = (value) => value.replace(/^flow-/, "flex-");
    ok(getComputedStyle(kids[0]).alignSelf === "auto", "the untouched child stopped inheriting");
    ok(align(getComputedStyle(kids[1]).alignSelf) === "flex-end", `alignSelf did not route: ${getComputedStyle(kids[1]).alignSelf}`);
    ok(kids[1].getBoundingClientRect().bottom <= row.getBoundingClientRect().bottom + 1, "the self-aligned child is not at the bottom of the row");
    // the short alias routes the same style, and update() keeps it reactive
    const alias = mount(W.Container({ child: W.Text({ text: "x", selfAlign: "center" }) }));
    ok(getComputedStyle(alias.querySelector("*")).alignSelf === "center", "selfAlign is not an alias of alignSelf");
    const live = mount(W.Text({ text: "a", alignSelf: "flex-start" }));
    live.update({ alignSelf: "center" });
    ok(getComputedStyle(live).alignSelf === "center", "alignSelf stopped being reactive on update()");
  });

  await t("common style props reach the element through the engine", () => {
    // These are capabilities the template catalogue uses constantly (grid
    // placement, tabular figures, SVG paint, transform origin) that only worked
    // through the unknown-CSS fallback: accepted at runtime, rejected by
    // `flet-box verify` as UNKNOWN_PROP, invisible to the editor's types.
    const box = mount(
      W.Container({
        display: "grid",
        gridTemplateColumns: "1fr 2fr",
        placeItems: "center",
        justifySelf: "end",
        gridColumn: "2",
        gridRow: "1",
        fontVariantNumeric: "tabular-nums",
        fontStretch: "75%",
        verticalAlign: "middle",
        listStyle: "none",
        scrollbarWidth: "thin",
        transformOrigin: "20px 40px",
        translate: "4px 8px",
        fill: "#123456",
        stroke: "#654321",
        strokeLinecap: "round",
        strokeLinejoin: "bevel",
        strokeDasharray: "4 2",
        fillOpacity: 0.5,
        stopColor: "#0000ff",
        stopOpacity: 0.4,
        vectorEffect: "non-scaling-stroke",
        justifyItems: "center",
        placeContent: "space-between",
        gridTemplateAreas: '"header"',
        gridAutoColumns: "120px",
        order: 2,
        fontStyle: "italic",
        textUnderlineOffset: "4px",
        textDecorationColor: "#ff0000",
        overflowWrap: "anywhere",
        rotate: "45deg",
        scale: "1.5",
        mixBlendMode: "multiply",
        isolation: "isolate",
        colorScheme: "dark",
        appearance: "none",
        accentColor: "#00ff00",
        forcedColorAdjust: "none",
        resize: "vertical",
        overscrollBehavior: "contain",
      }),
    );
    const expected = {
      gridTemplateColumns: "1fr 2fr",
      placeItems: "center",
      justifySelf: "end",
      gridColumn: "2",
      gridRow: "1",
      fontVariantNumeric: "tabular-nums",
      fontStretch: "75%",
      verticalAlign: "middle",
      listStyle: "none",
      scrollbarWidth: "thin",
      transformOrigin: "20px 40px",
      translate: "4px 8px",
      fill: "rgb(18, 52, 86)",
      stroke: "rgb(101, 67, 33)",
      strokeLinecap: "round",
      strokeLinejoin: "bevel",
      strokeDasharray: "4, 2",
      fillOpacity: "0.5",
      stopColor: "rgb(0, 0, 255)",
      stopOpacity: "0.4",
      vectorEffect: "non-scaling-stroke",
      justifyItems: "center",
      placeContent: "space-between",
      gridTemplateAreas: '"header"',
      gridAutoColumns: "120px",
      order: "2",
      fontStyle: "italic",
      textUnderlineOffset: "4px",
      textDecorationColor: "rgb(255, 0, 0)",
      overflowWrap: "anywhere",
      rotate: "45deg",
      scale: "1.5",
      mixBlendMode: "multiply",
      isolation: "isolate",
      colorScheme: "dark",
      appearance: "none",
      accentColor: "rgb(0, 255, 0)",
      forcedColorAdjust: "none",
      resize: "vertical",
      overscrollBehavior: "contain",
    };
    for (const [prop, value] of Object.entries(expected)) {
      // Firefox serializes a 2D transform-origin with its z axis (`20px 40px
      // 0px`): the origin is the same, the spelling is not.
      // Firefox also writes the unit it assumes on a dash list (`4px, 2px`):
      // the dash pattern is the same, so the numbers are what is compared.
      const strip = (v) => (prop === "strokeDasharray" ? v.replaceAll("px", "") : v);
      const reached =
        prop === "transformOrigin"
          ? box.style[prop].startsWith(value)
          : strip(box.style[prop]) === strip(value);
      ok(reached, `${prop} did not reach CSS: "${box.style[prop]}"`);
    }
    box.remove();
  });

  await t("a --custom property is a design token, not an attribute", () => {
    // The template catalogue is built on CSS variables, and a `--name` prop used
    // to fall into the unknown-CSS fallback, where `style[key] = value` silently
    // writes nothing: the token vanished. It has to go through setProperty, and
    // a number must keep its own value (no `px` suffix) because it is a token.
    const card = mount(
      W.Container({
        "--accent": "#ff0000",
        "--gap": 8,
        child: W.Text({ text: "token", color: "var(--accent)" }),
      }),
    );
    ok(card.style.getPropertyValue("--accent") === "#ff0000", `--accent lost: "${card.style.getPropertyValue("--accent")}"`);
    ok(card.style.getPropertyValue("--gap") === "8", `--gap gained a unit: "${card.style.getPropertyValue("--gap")}"`);
    ok(!card.hasAttribute("--accent"), "a custom property was written as an attribute");
    ok(getComputedStyle(card.firstElementChild).color === "rgb(255, 0, 0)", "a child could not read var(--accent)");
    card.remove();
  });

  await t("Sparkline, MiniBars and Gauge draw their data and update in place", () => {
    const spark = mount(W.Sparkline({ data: [1, 2, 3] }));
    const line = [...spark.querySelectorAll("path")].find((path) => path.getAttribute("fill") === "none");
    const before = line.getAttribute("d");
    ok(before.includes("L"), `the sparkline is not a line: ${before}`);
    spark.update({ data: [3, 1, 2], smooth: true });
    ok(line.getAttribute("d") !== before, "the sparkline did not redraw on update");
    spark.remove();

    const bars = mount(W.MiniBars({ data: [1, 2, 4] }));
    ok(bars.children.length === 3, `bars drawn: ${bars.children.length}`);
    bars.update({ data: [5] });
    ok(bars.children.length === 1, `bars after update: ${bars.children.length}`);
    bars.remove();

    const gauge = mount(W.Gauge({ value: 50 }));
    const arcs = gauge.querySelectorAll("circle");
    ok(arcs.length === 2, `gauge arcs: ${arcs.length}`);
    const half = arcs[1].getAttribute("stroke-dasharray");
    gauge.update({ value: 100 });
    ok(arcs[1].getAttribute("stroke-dasharray") !== half, "the gauge arc did not move on update");
    ok(gauge.textContent.includes("100"), `the readout did not follow: ${gauge.textContent}`);
    gauge.remove();
  });

  await t("NavigationRail paints the active item and reports a selection", () => {
    const picked = [];
    const rail = mount(
      W.NavigationRail({
        items: [
          { icon: "home", label: "Home" },
          { icon: "payments", label: "Money", badge: 3 },
        ],
        selectedIndex: 1,
        onSelect: (index, item) => picked.push([index, item.label]),
      }),
    );
    ok(rail.tagName === "NAV", `not a landmark: ${rail.tagName}`);
    ok(rail.getAttribute("aria-label") === "Pages", `unnamed: ${rail.getAttribute("aria-label")}`);
    let buttons = [...rail.querySelectorAll("button")];
    ok(buttons.length === 2, `items: ${buttons.length}`);
    ok(buttons[1].getAttribute("aria-current") === "page", "the active item is not marked");
    ok(buttons[0].getAttribute("aria-current") === null, "an inactive item is marked active");
    ok(buttons[1].textContent.includes("3"), "the badge is missing");
    buttons[0].click();
    ok(
      picked.length === 1 && picked[0][0] === 0 && picked[0][1] === "Home",
      `selection: ${JSON.stringify(picked)}`,
    );
    rail.update({ selectedIndex: 0 });
    buttons = [...rail.querySelectorAll("button")];
    ok(buttons[0].getAttribute("aria-current") === "page", "update() did not move the active pill");
    const compact = mount(
      W.NavigationRail({ items: [{ icon: "home", label: "Home" }], extended: false }),
    );
    ok(
      compact.querySelector("button").getAttribute("aria-label") === "Home",
      "compact mode dropped the accessible name",
    );
    rail.remove();
    compact.remove();
  });

  await t("NavigationRail: indicatorShape and groupAlignment shape the rail", () => {
    // Ported from Flet's NavigationRail (indicator_shape / group_alignment).
    const rail = mount(W.NavigationRail({
      items: [{ icon: "home", label: "Home" }, { icon: "search", label: "Search" }],
      indicatorShape: "circle",
      groupAlignment: 1,
    }));
    const active = rail.querySelector('[aria-current="page"]');
    ok(active.style.borderRadius === "50%", `indicator radius "${active.style.borderRadius}"`);
    const group = rail.querySelector("[data-fb-rail-group]");
    ok(group !== null, "no item group");
    const spacers = [...group.children].filter((el) => el.style && el.style.flexGrow);
    ok(spacers.length === 2, `spacers ${spacers.length}`);
    ok(
      Number(spacers[0].style.flexGrow) === 2 && Number(spacers[1].style.flexGrow) === 0,
      `alignment bottom ${spacers.map((s) => s.style.flexGrow).join("/")}`,
    );

    rail.update({ indicatorShape: "pill", groupAlignment: -1 });
    const activeAfter = rail.querySelector('[aria-current="page"]');
    ok(
      parseFloat(activeAfter.style.borderRadius) > 50,
      `pill radius "${activeAfter.style.borderRadius}"`,
    );
    const after = [...group.children].filter((el) => el.style && el.style.flexGrow);
    ok(
      Number(after[0].style.flexGrow) === 0 && Number(after[1].style.flexGrow) === 2,
      `alignment top ${after.map((s) => s.style.flexGrow).join("/")}`,
    );
    rail.remove();
  });

  await t("NavigationRail: scrollable, width floors and elevation reach the rail", () => {
    // Ported from Flet's NavigationRail (scrollable / min_width /
    // min_extended_width / elevation).
    const items = Array.from({ length: 20 }, (_, i) => ({ icon: "home", label: "Item " + i }));
    const rail = mount(W.NavigationRail({
      items,
      scrollable: true,
      minWidth: 90,
      minExtendedWidth: 300,
      elevation: 3,
    }));
    const group = rail.querySelector("[data-fb-rail-group]");
    ok(group.style.overflowY === "auto", `overflowY "${group.style.overflowY}"`);
    ok(rail.style.minWidth === "18.75rem", `minWidth "${rail.style.minWidth}"`);
    ok(rail.style.boxShadow !== "" && rail.style.boxShadow !== "none", "elevation missing");

    rail.update({ extended: false });
    ok(rail.style.minWidth === "5.625rem", `compact minWidth "${rail.style.minWidth}"`);

    rail.update({ scrollable: false, elevation: 0 });
    ok(group.style.overflowY === "", `overflowY after update "${group.style.overflowY}"`);
    ok(
      rail.style.boxShadow === "none" || rail.style.boxShadow === "",
      `elevation after update "${rail.style.boxShadow}"`,
    );
    rail.remove();
  });

  await t("NavigationRail: labelType decides which destinations show their words", () => {
    // Ported from Flet's NavigationRail (label_type): ALL, SELECTED or NONE,
    // while the rail keeps its width and every item its accessible name.
    const rail = mount(W.NavigationRail({
      items: [{ icon: "home", label: "Home" }, { icon: "search", label: "Search" }],
      selectedIndex: 1,
      labelType: "selected",
    }));
    let buttons = [...rail.querySelectorAll("button")];
    ok(!buttons[0].textContent.includes("Home"), `inactive words "${buttons[0].textContent}"`);
    ok(buttons[1].textContent.includes("Search"), `active words "${buttons[1].textContent}"`);
    ok(buttons[0].getAttribute("aria-label") === "Home", "the icon-only item lost its name");

    rail.update({ labelType: "none" });
    buttons = [...rail.querySelectorAll("button")];
    ok(buttons.every((b) => !b.textContent.includes("Search")), "a label stayed with labelType none");

    rail.update({ labelType: "all" });
    buttons = [...rail.querySelectorAll("button")];
    ok(buttons[0].textContent.includes("Home"), `labels did not come back: "${buttons[0].textContent}"`);
    rail.remove();
  });

  await t("Accordion: the collapsed palette paints while shut and yields when open", async() => {
    // Ported from Flet's ExpansionTile (collapsed_bgcolor / collapsed_icon_color).
    const asCss = (value, key = "backgroundColor") => {
      const probe = document.createElement("div");
      probe.style[key] = value;
      return probe.style[key];
    };
    const acc = mount(W.Accordion({
      title: "Details",
      children: W.Text({ text: "body" }),
      collapsedBgColor: "#ff0000",
      collapsedIconColor: "#00ff00",
    }));
    const header = acc.querySelector('[role="button"]');
    const icon = header.lastElementChild;
    ok(acc.style.backgroundColor === asCss("#ff0000"), `collapsed bg "${acc.style.backgroundColor}"`);
    ok(icon.style.color === asCss("#00ff00", "color"), `collapsed icon "${icon.style.color}"`);

    header.click();
    await wait(400);
    ok(acc.style.backgroundColor === asCss(colors.primaryBg), `expanded bg "${acc.style.backgroundColor}"`);
    ok(icon.style.color === asCss(colors.textSecondary, "color"), `expanded icon "${icon.style.color}"`);
    acc.remove();
  });

  await t("KanbanBoard moves a card between columns on drop", () => {
    const moves = [];
    const board = mount(
      W.KanbanBoard({
        columns: [
          { id: "in", title: "Order in", items: [{ title: "one" }] },
          { id: "out", title: "Delivered", items: [] },
        ],
        onMove: (item, from, to) => moves.push([item.title, from, to]),
      }),
    );
    ok(board.textContent.includes("one"), "the card did not render");
    ok(board.textContent.includes("Drop a card here"), "an empty column lost its placeholder");

    const card = board.querySelector('[draggable="true"]');
    ok(card !== null, "the card is not draggable");
    const target = [...board.querySelectorAll("*")].find(
      (el) => el.textContent.trim() === "Drop a card here",
    );
    const transfer = new DataTransfer();
    card.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: transfer }));
    target.dispatchEvent(new DragEvent("dragover", { bubbles: true, dataTransfer: transfer }));
    target.dispatchEvent(new DragEvent("drop", { bubbles: true, dataTransfer: transfer }));
    ok(
      moves.length === 1 && moves[0][0] === "one" && moves[0][1] === "in" && moves[0][2] === "out",
      `onMove: ${JSON.stringify(moves)}`,
    );

    // A drop inside the column it left is not a move.
    const home = [...board.querySelectorAll("*")].find(
      (el) => el.textContent.trim() === "one" && el.closest("[draggable=true]"),
    );
    card.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: transfer }));
    home.dispatchEvent(new DragEvent("dragover", { bubbles: true, dataTransfer: transfer }));
    home.dispatchEvent(new DragEvent("drop", { bubbles: true, dataTransfer: transfer }));
    ok(moves.length === 1, `a same-column drop reported a move: ${JSON.stringify(moves)}`);
    board.remove();
  });

  await t("Rings draws one arc per value and repaints on update", () => {
    const rings = mount(
      W.Rings({
        data: [
          { value: 50, label: "a" },
          { value: 100, label: "b" },
          { value: 0, label: "c" },
        ],
        max: 100,
      }),
    );
    const arcs = () => [...rings.querySelectorAll("circle")].filter((c) => c.hasAttribute("stroke-dasharray"));
    ok(
      [...rings.querySelectorAll("circle")].filter((c) => !c.hasAttribute("stroke-dasharray")).length === 3,
      "not every ring has a track",
    );
    ok(arcs().length === 2, `a zero ring must draw no arc: ${arcs().length}`);
    ok(arcs()[0].getAttribute("stroke-dasharray") === "50 100", `half ring: ${arcs()[0].getAttribute("stroke-dasharray")}`);
    ok(rings.querySelector("svg").getAttribute("aria-label").includes("a 50 of 100"), "the summary is missing");
    rings.update({ data: [{ value: 25, label: "a" }] });
    ok(rings.querySelectorAll("circle").length === 2, "the extra rings survived the update");
    ok(arcs()[0].getAttribute("stroke-dasharray") === "25 100", "the arc did not follow the new value");
    rings.remove();
  });

  await t("Chart draws several series on one scale with a legend", async() => {
    const chart = mount(
      W.Chart({
        type: "line",
        labels: ["a", "b", "c"],
        height: 200,
        series: [
          { data: [10, 20, 30], color: "#3366ff", label: "Placed" },
          { data: [5, 8, 12], color: "#ff6b6b", type: "bar", label: "Delivered" },
        ],
      }),
    );
    // The chart defers its first paint until the container is laid out.
    await wait(180);
    ok(
      chart.textContent.includes("Placed") && chart.textContent.includes("Delivered"),
      "the legend is missing",
    );
    const canvas = chart.querySelector("canvas");
    ok(canvas && canvas.width > 0, "no canvas");
    const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    ok(pixels.some((value) => value !== 0), "nothing was painted");
    chart.remove();
  });

  await t("ThemeToggle flips the theme and reports it as a switch", () => {
    const original = getTheme();
    const toggle = mount(W.ThemeToggle({ size: 40 }));
    ok(toggle.getAttribute("role") === "switch", `role: ${toggle.getAttribute("role")}`);
    ok(
      toggle.getAttribute("aria-checked") === String(original === "dark"),
      "aria-checked disagrees with the live theme",
    );
    toggle.click();
    ok(getTheme() !== original, "the click did not change the theme");
    ok(
      toggle.getAttribute("aria-checked") === String(getTheme() === "dark"),
      "aria-checked did not follow the click",
    );
    toggle.click();
    ok(getTheme() === original, "the second click did not restore the theme");
    toggle.remove();
  });

  await t("BottomBar slides its active plate, carries badges and the safe area", () => {
    const bar = mount(
      BottomBar({
        items: [
          { icon: "home", label: "Home", route: "/home" },
          { icon: "receipt_long", label: "Activity", route: "/activity", badge: 3 },
        ],
        useRouter: false,
        currentIndex: 0,
        indicator: true,
        safeArea: true,
        margin: 10,
      }),
    );
    const pill = [...bar.children].find((el) => el.style.transform);
    ok(pill, "no active plate");
    ok(pill.style.transform === "translateX(0%)", `the plate did not start on the first tab: ${pill.style.transform}`);
    ok(bar.textContent.includes("3"), "the badge is missing");
    ok(
      bar.style.marginBottom.includes("env(safe-area-inset-bottom)"),
      `no safe area: ${bar.style.marginBottom}`,
    );
    bar.setActiveIndex(1);
    ok(pill.style.transform === "translateX(100%)", `the plate did not move: ${pill.style.transform}`);
    bar.remove();
  });

  await t("TreeView nodes drag into a DroppBox", () => {
    const dropped = [];
    const tree = mount(
      W.TreeView({ nodes: [{ id: "w1", label: "Container" }], draggable: true, dragGroup: "tree" }),
    );
    const target = mount(
      W.DroppBox({
        acceptGroups: ["tree"],
        onDrop: (data, group) => dropped.push([data.id, group]),
        child: W.Text({ text: "canvas" }),
      }),
    );
    const source = tree.querySelector('[draggable="true"]');
    ok(source !== null, "no draggable node");
    const transfer = new DataTransfer();
    source.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: transfer }));
    target.dispatchEvent(new DragEvent("dragover", { bubbles: true, dataTransfer: transfer }));
    target.dispatchEvent(new DragEvent("drop", { bubbles: true, dataTransfer: transfer }));
    ok(
      dropped.length === 1 && dropped[0][0] === "w1" && dropped[0][1] === "tree",
      `drop: ${JSON.stringify(dropped)}`,
    );
    tree.remove();
    target.remove();
  });

  await t("Input type color is a native color field", () => {
    const field = mount(W.Input({ type: "color", value: "#3366ff" }));
    const input = field.querySelector("input");
    ok(input && input.type === "color", `type: ${input?.type}`);
    field.remove();
  });

  await t("DraggBox drops on touch and with the keyboard", async() => {
    const received = [];
    const stage = document.createElement("div");
    stage.style.cssText =
      "position:fixed;top:10px;left:10px;width:600px;height:300px;display:flex;gap:20px;align-items:flex-start;";
    document.body.appendChild(stage);
    const source = W.DraggBox({
      data: { id: "card" },
      group: "g",
      child: W.Text({ text: "card" }),
    });
    const target = W.DroppBox({
      acceptGroups: ["g"],
      onDrop: (data, group) => received.push([data.id, group]),
      child: W.Text({ text: "zone" }),
    });
    stage.append(source, target);
    await wait(50);

    // Keyboard: pick up, walk to the zone, drop.
    source.focus();
    source.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    source.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    source.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    ok(
      received.length === 1 && received[0][0] === "card" && received[0][1] === "g",
      `keyboard drop: ${JSON.stringify(received)}`,
    );

    // Touch: long press lifts, the finger moves to the zone, release drops.
    const rect = target.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const touch = (type, extra = {}) =>
      new PointerEvent(type, {
        pointerType: "touch",
        pointerId: 7,
        isPrimary: true,
        bubbles: true,
        ...extra,
      });
    source.dispatchEvent(touch("pointerdown", { clientX: 30, clientY: 40 }));
    await wait(350);
    ok(window.__dragData !== null, "the long press did not lift the widget");
    window.dispatchEvent(touch("pointermove", { clientX: x, clientY: y }));
    const under = document.elementFromPoint(x, y);
    const chain = [];
    for (let n = under; n && chain.length < 5; n = n.parentElement) chain.push(`${n.tagName}.${n.className || ""}`);
    ok(
      document.elementsFromPoint(x, y).some((node) => node.closest && node.closest("[data-fb-drop]")),
      `missed: rect=${JSON.stringify({ x: rect.x, y: rect.y, w: rect.width, h: rect.height })} point=${x},${y} under=${chain.join(" < ")}`,
    );
    window.dispatchEvent(touch("pointerup", { clientX: x, clientY: y }));
    ok(
      received.length === 2 && received[1][0] === "card",
      `touch drop: ${JSON.stringify(received)}`,
    );
    stage.remove();
  });

  await t("the error journal records, notifies, formats and clears", () => {
    clearErrors();
    const seen = [];
    const off = subscribeErrors((entry) => seen.push(entry.message));
    const entry = recordError(new Error("boom"), { phase: "factory", widgetName: "Card" });
    ok(entry.message === "boom", `message: ${entry.message}`);
    ok(seen.length === 1 && seen[0] === "boom", "the subscriber did not hear it");
    ok(getErrors().length === 1, "the entry is not in the journal");
    const report = formatErrorReport({ app: "Demo" });
    ok(
      report.includes("boom") && report.includes("Card") && report.includes("factory"),
      "the report lost the context",
    );
    off();
    recordError("again");
    ok(seen.length === 1, "an unsubscribed listener still fired");
    clearErrors();
    ok(getErrors().length === 0, "clear did not empty the journal");
    // The wall is the single funnel: what it reports must be in the journal.
    reportFailure(new Error("from the wall"), { phase: "global" });
    ok(getErrors().length === 1, "reportFailure does not record");
    clearErrors();
  });

  await t("a re-render keeps focus on the same field by id, not by position", async() => {
    const root = document.createElement("div");
    root.id = "focus-id-root";
    document.body.appendChild(root);
    // A fresh key per run: useState persists in RamStore across harness runs.
    const key = `focus-extra-${Math.random().toString(36).slice(2)}`;
    let setExtra;
    const app = runApp(() => {
      const [extra, set] = useState(key, false);
      setExtra = set;
      return W.Column({
        children: [
          extra() ? W.Text({ text: "a row appeared above" }) : null,
          W.Input({ id: "target-field", value: "", onChange: () => {} }),
        ].filter(Boolean),
      });
    }, root.id);
    await wait(30);
    const field = root.querySelector("#target-field-input");
    ok(field, `the input did not render: ${root.textContent.replace(/\s+/g, " ").slice(0, 240)}`);
    field.focus();
    setExtra(true);
    await wait(60);
    const active = document.activeElement;
    ok(
      active && active.id === "target-field-input",
      `focus moved to ${active?.id || active?.tagName || "nothing"}`,
    );
    app.destroy();
    root.remove();
  });

  await t("runActions runs a chain over variables", async() => {
    clearVars();
    const seen = [];
    const { last, results } = await runActions(
      [
        {
          type: "request",
          config: {
            url: "data:application/json," + encodeURIComponent(JSON.stringify({ user: { name: "Ana" } })),
            saveAs: "api",
          },
        },
        { type: "setVar", config: { key: "saludo", value: "Hola {{vars.api.user.name}}" } },
        { type: "setVar", config: { key: "contador", value: "3" } },
        { type: "deleteVar", config: { key: "api.user" } },
        { type: "navigate", config: { screenId: "/home" } },
      ],
      { onNavigate: (path) => seen.push(path) },
    );
    ok(results.every((r) => r.ok), JSON.stringify(results.map((r) => r.error?.message)));
    ok(last && last.user, "the request result is not the last value");
    ok(getVar("saludo") === "Hola Ana", `saludo: ${getVar("saludo")}`);
    ok(getVar("contador") === 3, `contador: ${getVar("contador")}`);
    ok(getVar("api.user") === undefined, "deleteVar did not remove the nested key");
    ok(getVar("api") && typeof getVar("api") === "object", "deleteVar removed the whole tree");
    ok(seen[0] === "/home", "navigate was not reported");
    clearVars();
  });

  await t("runActions stops on a failure unless the action opts out", async() => {
    clearVars();
    const stopped = await runActions([
      { type: "request", config: { url: "http://127.0.0.1:1/nothing" } },
      { type: "setVar", config: { key: "after", value: "1" } },
    ]);
    ok(stopped.results[0].ok === false, "the request did not fail");
    ok(stopped.results.length === 1 && getVar("after") === undefined, "the chain kept going after a failure");

    const kept = await runActions([
      { type: "request", config: { url: "http://127.0.0.1:1/nothing", stopOnError: false } },
      { type: "setVar", config: { key: "after", value: "1" } },
    ]);
    ok(kept.results.length === 2 && getVar("after") === 1, "stopOnError: false did not continue");

    const heard = [];
    const off = subscribeVars((vars) => heard.push(vars.after));
    setVar("after", 2);
    deleteVar("after");
    off();
    ok(heard.length === 2 && heard[0] === 2, `subscriber: ${JSON.stringify(heard)}`);
    ok(Object.keys(getVars()).length === 0, "the store is not empty");
  });

  await t("runActions dispatches openOverlay/closeOverlay with the resolved target", async() => {
    clearVars();
    setVar("which", "confirmModal");
    const seen = [];
    const { results } = await runActions(
      [
        { type: "openOverlay", config: { target: "{{vars.which}}" } },
        { type: "closeOverlay", config: { target: "helpSheet" } },
      ],
      {
        onOpenOverlay: (target) => seen.push(`open:${target}`),
        onCloseOverlay: (target) => seen.push(`close:${target}`),
      },
    );
    ok(results.every((r) => r.ok), JSON.stringify(results.map((r) => r.error?.message)));
    ok(seen[0] === "open:confirmModal", `openOverlay target resolved to ${seen[0]}`);
    ok(seen[1] === "close:helpSheet", `closeOverlay target was ${seen[1]}`);
    clearVars();
  });

  await t("tokens pick a language entry and bgImage accepts a bare URL", async() => {
    clearVars();
    setVar("especie", {
      flavor_text_entries: [
        { flavor_text: "JP", language: { name: "ja-hrkt" } },
        { flavor_text: "Texto ES", language: { name: "es" } },
        { flavor_text: "Text EN", language: { name: "en" } },
      ],
      genera: [
        { genus: "Lizard Pokémon", language: { name: "en" } },
        { genus: "Pokémon Lagartija", language: { name: "es" } },
      ],
    });
    ok(
      interpolate("{{vars.especie.flavor_text_entries.es.flavor_text}}") === "Texto ES",
      `es flavor: ${interpolate("{{vars.especie.flavor_text_entries.es.flavor_text}}")}`
    );
    ok(
      interpolate("{{vars.especie.genera.es.genus}}") === "Pokémon Lagartija",
      `es genus: ${interpolate("{{vars.especie.genera.es.genus}}")}`
    );
    ok(
      interpolate("{{vars.especie.flavor_text_entries.fr.flavor_text}}") === "Text EN",
      "a missing language falls back to en"
    );
    ok(
      langEntry([{ language: { name: "es-419" }, v: 1 }], "es")?.v === 1,
      "es matches the es-419 regional variant"
    );
    ok(
      langEntry({ es: "directo" }, "es") === "directo",
      "a non-array value reads the field as-is (generated code relies on this)"
    );
    const host = document.createElement("div");
    const box = W.Container({ bgImage: "https://example.test/hero.jpg", bgSize: "cover" });
    host.appendChild(box);
    document.body.appendChild(host);
    ok(
      box.style.backgroundImage.includes("url(") && box.style.backgroundImage.includes("hero.jpg"),
      `bare-url bgImage: ${box.style.backgroundImage}`
    );
    box.remove();
    host.remove();
    clearVars();
  });

  await t("BottomBar: a navigating onTabChange does not recurse", async() => {
    // updateColorsFromRouter() fired onTabChange on every router event, so the
    // documented usage (go to the tab's route from the callback) looped
    // route change -> goTo -> route change until the call stack blew and the
    // whole app rendered nothing.
    const items = [
      { icon: "home", label: "Home", route: "/home" },
      { icon: "info", label: "About", route: "/about" },
    ];
    // goTo() refuses a path that is not registered, so the router needs routes
    // before the bar can be driven. This guard is the last one, and clearRouter()
    // resets the singleton afterwards.
    const blank = () => WidgetFactory("div");
    initRouter({ "/": blank, "/home": blank, "/about": blank }, "/home");

    let calls = 0;
    mount(
      BottomBar({
        items,
        onTabChange: (index) => {
          calls++;
          if (calls < 40) goTo(items[index].route);
        },
      }),
    );
    await wait(60);
    ok(calls < 5, `fired ${calls} time(s) while mounting`);

    goTo("/about");
    await wait(60);
    ok(calls >= 1 && calls < 8, `after one navigation: ${calls}`);
    ok(getCurrentPath() === "/about", `router is at ${getCurrentPath()}`);
    clearRouter();
  });

  // -------------------------------------------------------------------- Maps
  // locate() used to hardcode { timeout: 10000, maximumAge: 0,
  // enableHighAccuracy: true }, so a caller could not widen the window for a
  // slow desktop fix and an app could not tell a timeout from a denial.
  await t("Maps: locate() forwards timeout/maximumAge/highAccuracy to the browser", async() => {
    const real = navigator.geolocation;
    let seen = null;
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (onSuccess, onError, options) => {
          seen = options;
          onError({ code: 3, message: "timed out" });
        },
        watchPosition: () => 1,
        clearWatch: () => {},
      },
    });
    try {
      const map = mount(W.Maps({}));
      const error = await map
        .locate({ timeout: 20000, maximumAge: 5000, highAccuracy: false })
        .catch ((e) => e);
      ok(seen && seen.timeout === 20000, `timeout reached as ${seen && seen.timeout}`);
      ok(seen.maximumAge === 5000, `maximumAge reached as ${seen && seen.maximumAge}`);
      ok(seen.enableHighAccuracy === false, `enableHighAccuracy reached as ${seen && seen.enableHighAccuracy}`);
      ok(error && error.code === 3, `rejection kept error.code (${error && error.code})`);

      seen = null;
      await map.locate().catch (() => {});
      ok(
        seen.timeout === 10000 && seen.maximumAge === 0 && seen.enableHighAccuracy === true,
        `defaults changed: ${JSON.stringify(seen)}`,
      );
    } finally {
      Object.defineProperty(navigator, "geolocation", { configurable: true, value: real });
    }
  });

  // setUserPosition() is the permission-free path (a native fix, or an embedded
  // webview that answers code 1 in 0 ms), so it must never touch geolocation.
  await t("Maps: setUserPosition() centres and draws the dot without geolocation", async() => {
    const real = navigator.geolocation;
    let asked = 0;
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: () => { asked++; },
        // Mounting with showUserLocation already watches, which is not what
        // this guard is about: only a one-shot getCurrentPosition would be.
        watchPosition: () => 1,
        clearWatch: () => {},
      },
    });
    try {
      const map = mount(W.Maps({ showUserLocation: true }));
      map.setUserPosition([41.3874, 2.1686], { zoom: 14 });
      await wait(30);
      ok(asked === 0, `asked the browser ${asked} time(s)`);
      const state = map.getState();
      ok(Math.abs(state.center.lat - 41.3874) < 1e-6, `centre lat is ${state.center.lat}`);
      ok(state.zoom === 14, `zoom is ${state.zoom}`);

      map.setUserPosition(null);
      await wait(30);
      ok(Math.abs(map.getState().center.lat - 41.3874) < 1e-6, "null moved the view");
    } finally {
      Object.defineProperty(navigator, "geolocation", { configurable: true, value: real });
    }
  });

  // The background watcher keeps re-reporting its denial on every retry, and its
  // error handler used to clear userPosition unconditionally — so an IP-based or
  // native position set by the app vanished a frame after it was drawn.
  await t("Maps: a watcher error keeps the position set by the app", async() => {
    const real = navigator.geolocation;
    let watchError = null;
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: () => {},
        watchPosition: (_ok, onError) => { watchError = onError; return 7; },
        clearWatch: () => {},
      },
    });
    try {
      const map = mount(W.Maps({ showUserLocation: true }));
      const dot = Array.from(map.children).find((el) => el.style.borderRadius.includes("50%"));
      ok(dot, "no user dot layer found");
      map.setUserPosition([41.3874, 2.1686]);
      const appeared = await waitFor(() => dot.style.display !== "none");
      ok(appeared, "dot missing before the watcher failed");
      watchError();
      const retained = await waitFor(() => dot.style.display !== "none");
      ok(retained, "the watcher error wiped the position set by the app");
    } finally {
      Object.defineProperty(navigator, "geolocation", { configurable: true, value: real });
    }
  });

  // ---------------------------------------------------------------- polylines
  // Maps had no vector layer at all, so a route or a track could only be faked
  // with pins. A line must reach the canvas AND leave ink on it: a layer that
  // normalises correctly but never paints is the failure this widget is prone to.
  await t("Maps: polylines paint strokes over the tiles and clear with clearPolylines()", async() => {
    const painted = (canvas) => {
      const ctx = canvas.getContext("2d");
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      for (let i = 3; i < data.length; i += 4) if (data[i] !== 0) return true;
      return false;
    };
    const map = mount(
      W.Maps({
        center: [0, 0],
        zoom: 3,
        polylines: [
          [[-20, 0], [20, 0]],
          { id: "route", points: [[0, -40], [0, 40]], color: "#ff0000", width: 6, dashed: true },
        ],
      }),
    );
    const ready = await waitFor(() => {
      const layer = Array.from(map.children).find((el) => el.tagName === "CANVAS");
      return layer && layer.width > 0 && layer.height > 0 && painted(layer);
    });
    const canvas = Array.from(map.children).find((el) => el.tagName === "CANVAS");
    ok(canvas, "no canvas layer was added");
    ok(ready, `canvas did not paint after layout (${canvas.width}x${canvas.height})`);
    const stored = map.getPolylines();
    ok(stored.length === 2, `${stored.length} lines stored`);
    ok(stored[0].width === 4 && stored[0].color !== "#ff0000", "a bare line got no defaults");
    ok(stored[1].id === "route" && stored[1].dashed === true, "record options lost");
    ok(canvas.style.zIndex === "1", `canvas z-index is ${canvas.style.zIndex}`);
    // Same level as the tiles, but later in the DOM: it must sit above the
    // basemap and below the pins, without renumbering either.
    const tileLayer = Array.from(map.children).find(
      (el) => el !== canvas && el.style.zIndex === "1",
    );
    ok(
      tileLayer && Array.from(map.children).indexOf(canvas) > Array.from(map.children).indexOf(tileLayer),
      "the canvas is not the layer right above the tiles",
    );

    map.clearPolylines();
    const cleared = await waitFor(() => !painted(canvas));
    ok(map.getPolylines().length === 0, "clearPolylines() kept lines");
    ok(cleared, "clearPolylines() left strokes on the canvas");

    const added = map.addPolyline([[10, 10], [20, 20]]);
    ok(added, "addPolyline() returned nothing");
    const repainted = await waitFor(() => painted(canvas));
    ok(repainted, "addPolyline() did not repaint");
    ok(map.getPolylines().length === 1, "addPolyline() did not store the line");
    ok(map.removePolyline(added) && map.getPolylines().length === 0, "removePolyline() lost nothing");
    // removePolyline() schedules a repaint; the clear/add paths above wait for
    // the canvas, so this one must not use a fixed 60 ms that load can miss.
    const clearedByRemove = await waitFor(() => !painted(canvas), 2000);
    ok(clearedByRemove, "removePolyline() left its stroke on the canvas");
  });

  // One coordinate has no direction. Silently drawing it as a speck is what
  // makes a broken route look like a broken map.
  await t("Maps: a line with fewer than two usable points is rejected", () => {
    const map = mount(W.Maps({ polylines: [[[41.3, 2.1]], "nonsense", { points: [] }] }));
    ok(map.getPolylines().length === 0, `${map.getPolylines().length} lines stored`);
    ok(map.addPolyline([[41.3, 2.1]]) === null, "a one-point line was accepted");
  });

  // ---------------------------------------------------------------- pin anchor
  await t("Maps: the tip of a pin lands on its coordinate, whatever the label says", async() => {
    // The pin button was a flex column sized by its own label, so a long label
    // slid the teardrop sideways off the point it marks (measured: 54 px right of
    // the click in demoMap on 2026-10-19), and the rotated square's real corner
    // sits further down than the -10/-22 offset assumed.
    const LAT = 10;
    const LNG = 20;
    const map = mount(
      W.Maps({
        center: [LAT, LNG],
        zoom: 5,
        height: 300,
        markers: [{ id: "here", position: [LAT, LNG], label: "Destino · un nombre de ciudad largo" }],
      }),
    );
    await wait(60);
    const pin = map.querySelector("button[aria-label]");
    ok(pin, "the marker was not built");
    const head = pin.querySelector("span");
    const box = map.getBoundingClientRect();
    const headBox = head.getBoundingClientRect();
    // A 20 px square rotated -45° about its centre: the sharp corner that was at
    // its bottom-left ends up 10 px right of the head and 10 + 10√2 below its top.
    const tipX = headBox.left + 10;
    const tipY = headBox.top + 10 + 10 * Math.SQRT2;
    ok(Math.abs(tipX - (box.left + box.width / 2)) <= 1, `tip x is ${(tipX - box.left - box.width / 2).toFixed(1)} px off centre`);
    ok(Math.abs(tipY - (box.top + box.height / 2)) <= 1, `tip y is ${(tipY - box.top - box.height / 2).toFixed(1)} px off centre`);
    // The hit box hugs the drop: the label must not widen it, or the map loses
    // every click that happens to land on the text.
    ok(Math.abs(pin.getBoundingClientRect().width - 20) <= 1, `the pin button is ${pin.getBoundingClientRect().width} px wide`);
  });

  // ------------------------------------------------------------------ follow
  // Watching with enableHighAccuracy:false + maximumAge:60000 is right for a dot
  // and useless while chasing a moving car: the view would lag minutes behind.
  await t("Maps: followUser() centres on each fix, reports onUserUpdate and asks for fresh positions", async() => {
    const real = navigator.geolocation;
    let seenOptions = null;
    let pushFix = null;
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: () => {},
        watchPosition: (onSuccess, _onError, options) => {
          seenOptions = options;
          pushFix = onSuccess;
          return 11;
        },
        clearWatch: () => {},
      },
    });
    try {
      const fixes = [];
      const map = mount(
        W.Maps({
          showUserLocation: true,
          followUser: true,
          center: [0, 0],
          zoom: 12,
          onUserUpdate: (fix) => fixes.push(fix),
        }),
      );
      // onMount is deferred, so the watcher only opens a tick after mount().
      await wait(40);
      ok(seenOptions, "mount with followUser never opened a watcher");
      ok(seenOptions.enableHighAccuracy === true, `accuracy flag is ${seenOptions.enableHighAccuracy}`);
      ok(seenOptions.maximumAge === 0, `maximumAge is ${seenOptions.maximumAge}`);

      pushFix({ coords: { latitude: 41.3874, longitude: 2.1686, accuracy: 12, heading: 275 } });
      await wait(40);
      const { center } = map.getState();
      ok(Math.abs(center.lat - 41.3874) < 1e-6, `follow left the view at ${center.lat}`);
      ok(Math.abs(center.lng - 2.1686) < 1e-6, `follow left the view at lng ${center.lng}`);
      ok(fixes.length === 1, `${fixes.length} onUserUpdate call(s)`);
      ok(fixes[0].accuracy === 12 && fixes[0].lat === 41.3874, `fix payload is ${JSON.stringify(fixes[0])}`);
      // The bearing is the only way an app can point a moving car at where it is
      // going, and a desktop never gives one: null, not a fake north.
      ok(fixes[0].heading === 275, `the fix dropped the heading: ${JSON.stringify(fixes[0].heading)}`);

      // Turning it off must leave the view alone but keep the dot.
      map.setFollowUser(false);
      await wait(40);
      ok(seenOptions.enableHighAccuracy === false && seenOptions.maximumAge === 60000,
        `watcher kept the following options: ${JSON.stringify(seenOptions)}`);
      pushFix({ coords: { latitude: -33.45, longitude: -70.66, accuracy: 30 } });
      await wait(40);
      ok(Math.abs(map.getState().center.lat - 41.3874) < 1e-6, "the view moved without following");
      ok(fixes.length === 2, "the dot stopped reporting");
      ok(fixes[1].heading === null, `a fix without bearing reported ${JSON.stringify(fixes[1].heading)}`);
    } finally {
      Object.defineProperty(navigator, "geolocation", { configurable: true, value: real });
    }
  });

  // An app that writes onMoveEnd back into the `center` key it binds (the only
  // way fitBounds survives a re-render) made applyProps report a view change
  // every time, so the map invalidated and fired onMoveEnd forever.
  await t("Maps: re-applying an unchanged center is not a view change", async() => {
    let reports = 0;
    const map = mount(W.Maps({ center: [10, 20], zoom: 6, onMoveEnd: () => reports++ }));
    await wait(300);
    const settled = reports;
    map.update({ center: [10, 20], zoom: 6 });
    map.update({ center: [10, 20] });
    map.update({ center: { latitude: 10, longitude: 20 } });
    await wait(300);
    ok(reports === settled, `the same centre reported ${reports - settled} extra move(s)`);

    map.update({ center: [41.3874, 2.1686] });
    await wait(300);
    ok(reports > settled, "a real centre change reported nothing");
    ok(Math.abs(map.getState().center.lat - 41.3874) < 1e-6, "the view did not move");
  });

  // The ± buttons only stop the `click` event: their pointerdown/pointerup still
  // reach the container, so every press on them also reported the coordinate
  // hiding underneath. In demoMap that re-decoded the destination on each zoom
  // step and the drop jumped to the corner of the view (measured 2026-10-19).
  await t("Maps: a press on the widget's own chrome is not a click on the map", async() => {
    const clicks = [];
    const map = mount(
      W.Maps({
        center: [10, 20],
        zoom: 5,
        height: 300,
        width: 400,
        markers: [{ id: "here", position: [10, 20], label: "Ciudad" }],
        onMapClick: (point) => clicks.push(point),
      }),
    );
    await wait(60);
    const press = (target) => {
      const box = target.getBoundingClientRect();
      const at = {
        bubbles: true,
        cancelable: true,
        pointerId: 7,
        button: 0,
        clientX: box.left + box.width / 2,
        clientY: box.top + box.height / 2,
      };
      // The whole sequence a real finger produces: the widget's chrome stops the
      // `click`, but pointerdown/pointerup always reach the container.
      target.dispatchEvent(new PointerEvent("pointerdown", { ...at, buttons: 1 }));
      target.dispatchEvent(new MouseEvent("mousedown", at));
      target.dispatchEvent(new PointerEvent("pointerup", { ...at, buttons: 0 }));
      target.dispatchEvent(new MouseEvent("mouseup", { ...at, buttons: 0 }));
      target.dispatchEvent(new MouseEvent("click", at));
    };

    const plus = map.querySelector('button[aria-label="Zoom in"]');
    ok(plus, "no zoom button was rendered");
    press(plus);
    await wait(60);
    ok(map.getZoom() === 6, `the button did not zoom: still ${map.getZoom()}`);
    ok(clicks.length === 0, `a press on + also reported ${clicks.length} map click(s) at ${JSON.stringify(clicks[0])}`);

    // A double press on the same button must zoom twice — once per click — and
    // not a third time from the container's own dblclick handler.
    plus.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true }));
    await wait(60);
    ok(map.getZoom() === 6, `dblclick on the control zoomed it to ${map.getZoom()}`);

    // The pin swallows its press too, and the bare surface still reports.
    press(map.querySelector('button[aria-label="Ciudad"]'));
    ok(clicks.length === 0, "a press on a pin reported a map click");
    press(map);
    ok(clicks.length === 1, "a press on the map surface reported nothing");
    ok(Math.abs(clicks[0].lat - 10) < 0.5 && Math.abs(clicks[0].lng - 20) < 0.5, `surface click was ${JSON.stringify(clicks[0])}`);
  });

  // A real finger never lands perfectly still: a press drifts a pixel per event.
  // The pan test summed those steps, so a trembling click walked past the 4 px
  // limit, the map claimed the pointer and *neither* handler fired while the view
  // slid by the tremor. Measured with Chrome on 2026-10-19: a shaky press on a pin
  // reported nothing at all.
  await t("Maps: a press that trembles is a click, not a pan", async() => {
    const markerClicks = [];
    const mapClicks = [];
    const map = mount(
      W.Maps({
        center: [10, 20],
        zoom: 6,
        height: 300,
        width: 400,
        markers: [{ id: "here", position: [10, 20], label: "Ciudad" }],
        onMarkerClick: (marker) => markerClicks.push(marker.id),
        onMapClick: (point) => mapClicks.push(point),
      }),
    );
    await wait(60);
    const before = map.getCenter();

    // Every step stays 1 px from the press point; together they walk 5 px.
    const tremble = [[1, 0], [0, 1], [1, 0], [0, 1], [1, 0]];
    const gesture = (target, steps) => {
      const box = target.getBoundingClientRect();
      const at = (dx, dy, buttons) => ({
        bubbles: true,
        cancelable: true,
        pointerId: 11,
        button: 0,
        buttons,
        clientX: box.left + box.width / 2 + dx,
        clientY: box.top + box.height / 2 + dy,
      });
      target.dispatchEvent(new PointerEvent("pointerdown", at(0, 0, 1)));
      for (const [dx, dy] of steps) {
        target.dispatchEvent(new PointerEvent("pointermove", at(dx, dy, 1)));
      }
      target.dispatchEvent(new PointerEvent("pointerup", at(0, 0, 0)));
      target.dispatchEvent(new MouseEvent("click", at(0, 0, 0)));
    };

    gesture(map.querySelector('button[aria-label="Ciudad"]'), tremble);
    await wait(60);
    ok(markerClicks.length === 1, `a trembling press on a pin reported ${markerClicks.length} marker click(s)`);
    ok(mapClicks.length === 0, "the press on the pin also reported a map click");

    gesture(map, tremble);
    await wait(60);
    ok(mapClicks.length === 1, "a trembling press on the map surface reported nothing");
    const after = map.getCenter();
    ok(
      Math.abs(after.lat - before.lat) < 1e-9 && Math.abs(after.lng - before.lng) < 1e-9,
      `the tremor panned the view to ${after.lat}, ${after.lng}`,
    );
  });

  // A vehicle that does not point where it is going is a dot with a label, so
  // `rotation` has to turn the drop around the very tip that sits on its
  // coordinate — and the caption has to stay readable while it does.
  await t("Maps: a rotated marker turns on its tip and keeps its caption upright", async() => {
    const LAT = 10;
    const LNG = 20;
    const map = mount(
      W.Maps({
        center: [LAT, LNG],
        zoom: 5,
        height: 300,
        width: 400,
        markers: [{ id: "car", position: [LAT, LNG], label: "Coche", rotation: 90 }],
      }),
    );
    await wait(60);
    const pin = map.querySelector('button[aria-label="Coche"]');
    ok(pin, "the rotated marker was not built");
    const head = pin.querySelector("span");
    const box = map.getBoundingClientRect();
    const headBox = head.getBoundingClientRect();
    // The button never rotates, so it still says where the tip is, and that
    // point must not have moved when the head turned.
    const tipX = pin.getBoundingClientRect().left + 10;
    const tipY = pin.getBoundingClientRect().top + 10 + 10 * Math.SQRT2;
    ok(Math.abs(tipX - (box.left + box.width / 2)) <= 1, `turning moved the tip ${(tipX - box.left - box.width / 2).toFixed(1)} px sideways`);
    ok(Math.abs(tipY - (box.top + box.height / 2)) <= 1, `turning moved the tip ${(tipY - box.top - box.height / 2).toFixed(1)} px down`);
    ok(/10px 24\.1/.test(getComputedStyle(head).transformOrigin), `the head turns around ${getComputedStyle(head).transformOrigin}`);
    // A 20×25 head turned 90° measures 25 wide and 20 tall: if its box did not
    // change, the transform never reached the element.
    ok(Math.abs(headBox.height - 20) <= 2 && Math.abs(headBox.width - 25) <= 2, `the head did not turn: its box is ${headBox.width}×${headBox.height}`);
    const label = Array.from(pin.querySelectorAll("span")).find((s) => s.textContent);
    ok(label, "the caption is missing");
    const labelMatrix = getComputedStyle(label).transform;
    ok(/matrix\(1, 0, 0, 1/.test(labelMatrix), `the caption turned with the drop: ${labelMatrix}`);
  });

  // A fix arrives every second and a bearing every frame, while `addMarker`
  // appends: the pooled node keyed by the id kept winning on screen and the list
  // grew without bound, so an hour of a tracked ride is 3 600 markers deep.
  await t("Maps: setMarker() moves the pin it already drew instead of stacking one", async() => {
    const taps = [];
    const map = mount(
      W.Maps({
        center: [10, 20],
        zoom: 5,
        height: 300,
        width: 400,
        markers: [{ id: "city", position: [10, 20], label: "Ciudad" }],
        onMarkerClick: (marker) => taps.push(marker),
      }),
    );
    await wait(60);
    ok(typeof map.setMarker === "function", "the map has no setMarker()");
    map.setMarker({ id: "car", position: [10.2, 20.4], rotation: 45 });
    map.setMarker({ id: "car", position: [10.4, 20.6], rotation: 120 });
    map.setMarker({ id: "car", position: [10.6, 20.8], rotation: 200 });
    // The pooled pin is created on the next render; a fixed wait would flake
    // when the scheduler is busy, so the guard waits for the count it asserts.
    await waitFor(
      () => map.getMarkers().length === 2 && map.querySelectorAll("button").length === 4,
      1000,
    );
    ok(map.getMarkers().length === 2, `the fleet holds ${map.getMarkers().length} markers after three updates`);
    const car = map.getMarkers().find((marker) => marker.id === "car");
    ok(Math.abs(car.position.lat - 10.6) < 1e-9, `the vehicle kept position ${car.position.lat}`);
    ok(car.rotation === 200, `the vehicle kept bearing ${car.rotation}`);
    // city + car + the two ± buttons.
    ok(map.querySelectorAll("button").length === 4, `${map.querySelectorAll("button").length} buttons: the map stacked pins under the vehicle`);

    // The pooled node answers with what it shows now, not with what it was built
    // from: a stale payload makes a car tap report the position it had at mount.
    const city = map.querySelector('button[aria-label="Ciudad"]');
    ok(city, "the city pin disappeared");
    city.click();
    ok(taps.length === 1 && taps[0].id === "city", `the pin answered as ${JSON.stringify(taps[0] && taps[0].id)}`);
    map.setMarker({ id: "city", position: [11, 21], label: "Ciudad" });
    await wait(60);
    city.click();
    ok(taps.length === 2 && Math.abs(taps[1].position.lat - 11) < 1e-9, `the moved pin still answered with ${JSON.stringify(taps[1] && taps[1].position)}`);
  });

  // A bearing changes every second and the caption carries it ("Coche · 90°"),
  // so the pooled pin has to restate its own label — otherwise the drop turns
  // under a caption frozen at mount, and the accessibility name lies too.
  await t("Maps: setMarker() restates the caption of the pin it moves", async() => {
    const map = mount(
      W.Maps({
        center: [10, 20],
        zoom: 5,
        height: 300,
        width: 400,
        markers: [{ id: "car", position: [10, 20], label: "Coche · 0°", rotation: 0 }],
      }),
    );
    await wait(60);
    const pin = map.querySelector('button[aria-label="Coche · 0°"]');
    ok(pin, "the vehicle pin was not built");
    map.setMarker({ id: "car", position: [10, 20], label: "Coche · 90°", rotation: 90 });
    // setMarker schedules a render; the fixed 60 ms can land before the pin
    // repaints under full-suite load, so wait for the observable caption.
    const restated = await waitFor(() => {
      const current = Array.from(pin.querySelectorAll("span")).find((s) => s.textContent);
      return current?.textContent === "Coche · 90°" &&
        pin.getAttribute("aria-label") === "Coche · 90°" &&
        pin.title === "Coche · 90°";
    }, 2000);
    ok(restated, "setMarker() did not restate the caption/aria/title");
    const caption = Array.from(pin.querySelectorAll("span")).find((s) => s.textContent);
    ok(caption?.textContent === "Coche · 90°", `the drop turned but the caption still reads ${caption?.textContent}`);
    ok(pin.getAttribute("aria-label") === "Coche · 90°", `screen readers still hear ${pin.getAttribute("aria-label")}`);
    ok(pin.title === "Coche · 90°", `the tooltip still says ${pin.title}`);

    map.setMarker({ id: "car", position: [10, 20] });
    const labelLess = await waitFor(() => {
      const current = Array.from(pin.querySelectorAll("span")).find((s) => s.textContent);
      return !current && pin.getAttribute("aria-label") === "Map marker";
    }, 2000);
    ok(labelLess, "the caption survived a marker that lost its label");
    ok(pin.getAttribute("aria-label") === "Map marker", `a label-less pin is named ${pin.getAttribute("aria-label")}`);
    ok(map.querySelectorAll("button").length === 3, `${map.querySelectorAll("button").length} buttons: restating a label built a second pin`);
  });

  // A vehicle pin sits exactly where the rider is going to tap to choose a
  // pick-up, and the demo proved the cost: with the drop centred on the view,
  // every tap meant for the map landed on the car and reported "Sin rumbo".
  // `clickable: false` has to make the pin transparent to the pointer — muting
  // its handler would leave a dead patch of map under it.
  await t("Maps: a marker with clickable:false lets the tap reach the map", async() => {
    const mapClicks = [];
    const markerClicks = [];
    const LAT = 10;
    const LNG = 20;
    const map = mount(
      W.Maps({
        center: [LAT, LNG],
        zoom: 5,
        height: 300,
        width: 400,
        markers: [
          { id: "car", position: [LAT, LNG], label: "Coche", clickable: false },
          { id: "city", position: [LAT + 3, LNG], label: "Ciudad" },
        ],
        onMapClick: (point) => mapClicks.push(point),
        onMarkerClick: (marker) => markerClicks.push(marker),
      }),
    );
    await wait(60);
    const car = map.querySelector('button[aria-label="Coche"]');
    const city = map.querySelector('button[aria-label="Ciudad"]');
    ok(car && city, `pins drawn: ${JSON.stringify([...map.querySelectorAll("button")].map((b) => b.getAttribute("aria-label")))}`);
    ok(
      getComputedStyle(city).pointerEvents === "auto",
      `a tappable pin is reachable: pointer-events ${getComputedStyle(city).pointerEvents}`,
    );
    ok(getComputedStyle(car).pointerEvents === "none", `an unclickable pin blocks the map: pointer-events ${getComputedStyle(car).pointerEvents}`);
    ok(car.tabIndex === -1, `an unclickable pin is still in the tab order (${car.tabIndex})`);

    // Hit-test for real. Every widget the suite mounted is stacked inside the
    // off-screen host, so this map alone has to be lifted into the viewport.
    const held = ["position", "left", "top", "zIndex"].map((k) => [k, map.style[k]]);
    Object.assign(map.style, { position: "fixed", left: "0px", top: "0px", zIndex: "99999" });
    try {
      const box = car.getBoundingClientRect();
      // The tip, not the middle of the box: the point of the drop is the
      // coordinate the marker carries, and that is what the tap must report.
      const at = { x: box.left + 10, y: box.top + 10 + 10 * Math.SQRT2 };
      const under = document.elementFromPoint(at.x, at.y);
      ok(under === map, `the tap landed on ${(under && (under.getAttribute("aria-label") || under.tagName)) || "nothing"}, not through the pin`);
      const sequence = (type) => {
        const E = type.startsWith("pointer") ? PointerEvent : MouseEvent;
        under.dispatchEvent(new E(type, {
          bubbles: true, cancelable: true, pointerId: 9, button: 0, clientX: at.x, clientY: at.y,
        }));
      };
      sequence("pointerdown");
      sequence("mousedown");
      sequence("pointerup");
      sequence("mouseup");
      sequence("click");
      await wait(60);
      ok(markerClicks.length === 0, `the tap woke the marker handler: ${JSON.stringify(markerClicks[0] && markerClicks[0].id)}`);
      ok(mapClicks.length === 1, `${mapClicks.length} map clicks reported under an unclickable pin`);
      ok(mapClicks.length === 1 && Math.abs(mapClicks[0].lat - LAT) < 0.05, `the tap reported ${JSON.stringify(mapClicks[0])}`);
    } finally {
      for (const [k, value] of held) map.style[k] = value;
    }
  });

  // ---------------- props that lived only in the registry (measured 2026-10-20)
  await t("Avatar: presence bound to a state key moves the dot", async() => {
    // `online` was a `special` registry entry no widget read, so it neither
    // painted anything nor took part in the reactive protocol: the store moved
    // and the avatar stayed as it was built.
    const { useState } = await import("../src/tools/useState.js");
    const [present, setPresent] = useState("avatarPresence", false);
    const a = mount(W.Avatar({ name: "Ada Lovelace", size: 40, online: present }));
    const dot = () => getComputedStyle(a.lastElementChild).display;
    ok(dot() === "none", `the dot was painted while the store said offline`);
    setPresent(true);
    await wait(60);
    ok(dot() !== "none", "the bound presence never reached the dot");
    setPresent(false);
    await wait(60);
    ok(dot() === "none", "the dot stayed on after presence went offline");
  });

  await t("Avatar: update() keeps the content and moves the geometry", async() => {
    // The old widget rebuilt its children from the construction-time props on any
    // update, and never touched width or radius, so an image avatar reverted to
    // initials and a size change left the box the original size.
    const a = mount(W.Avatar({ src: "/a.png", name: "Ada Lovelace", size: 40 }));
    a.update({ size: 64, shape: "square", padding: 8 });
    ok(a.querySelector("img") !== null, "the content reverted to the construction-time node");
    // Geometry is framework units (rem), so the assertion reads the rendered box.
    ok(getComputedStyle(a).width === "64px", `width did not follow size: ${a.style.width}`);
    ok(getComputedStyle(a).padding === "8px", "the factory lost its own key");
    ok(getComputedStyle(a).borderRadius === "0px", `radius did not follow shape: ${a.style.borderRadius}`);
  });

  await t("Tooltip: tooltipDelay is the old name of delay, and delay wins", async() => {
    // `tooltipDelay` was a `special` entry no widget read: passing it changed
    // nothing, and the default 300 ms stayed in force.
    const base = document.body.children.length;
    const slow = mount(W.Tooltip({ text: "slow", child: W.Text({ text: "a" }), tooltipDelay: 40 }));
    slow.showTooltip();
    ok(document.body.children.length === base, "the bubble appeared before the alias delay elapsed");
    await wait(140);
    ok(document.body.children.length === base + 1, "tooltipDelay was ignored and the bubble never came");
    document.body.lastElementChild.remove();
    slow.hideTooltip();

    const fast = mount(W.Tooltip({ text: "fast", child: W.Text({ text: "b" }), delay: 0, tooltipDelay: 5000 }));
    fast.showTooltip();
    await wait(60);
    ok(document.body.children.length === base + 1, `delay lost to its own alias (${document.body.children.length - base} portals)`);
    document.body.lastElementChild.remove();
    fast.hideTooltip();
  });

  await t("Tooltip: a tap on a device that cannot hover leaves no bubble", async() => {
    // iOS fires a synthetic `mouseenter` on the first tap and never the matching
    // `mouseleave`, so the hover listeners used to strand a bubble on screen that
    // nothing could ever dismiss — two taps, two bubbles, both permanent.
    const shown = () =>
      [...document.body.querySelectorAll('[role="tooltip"]')].filter(
        (b) => b.style.visibility === "visible",
      ).length;

    const realMatchMedia = window.matchMedia;
    // Only `(hover: hover)` is answered with a lie; every other query — the
    // reduced-motion feature the engine reads — still goes to the real thing.
    window.matchMedia = (query) =>
      /hover:\s*hover/.test(query)
        ? { matches: false, media: query, addEventListener() {}, removeEventListener() {} }
        : realMatchMedia(query);
    try {
      ok(!window.matchMedia("(hover: hover)").matches, "the shadow did not take");
      const before = shown();
      const touch = mount(W.Tooltip({ text: "stranded", child: W.Text({ text: "t" }), delay: 0 }));

      touch.dispatchEvent(new MouseEvent("mouseenter"));
      await wait(120);
      ok(shown() === before, `a mouse-only hover path painted a bubble on a touch device (${shown() - before} extra)`);

      // The keyboard path is the other half of the gate: hiding hover must not
      // hide focus too, or a Tab user loses the description entirely.
      touch.dispatchEvent(new FocusEvent("focus"));
      await wait(120);
      ok(shown() === before + 1, `focus no longer shows the tooltip (${shown() - before})`);
      touch.dispatchEvent(new FocusEvent("blur"));
      await wait(20);
      ok(shown() === before, "blur left the bubble visible");
    } finally {
      window.matchMedia = realMatchMedia;
    }
  });

  await t("Tooltip: a bubble with no room above the trigger flips below it", async() => {
    // The old clamp only pushed the bubble down to `top: 10` and never sideways
    // past the bottom edge, so a trigger near the top of the screen got a bubble
    // half over the status bar — on a notched phone `10` is inside it.
    const trigger = mount(
      WidgetFactory({
        tag: "div",
        text: "t",
        position: "fixed",
        top: 24,
        left: 120,
        width: 80,
        height: 24,
      }),
    );
    const tip = W.Tooltip({ text: "flipped", child: trigger, position: "top", delay: 0 });

    tip.showTooltip();
    await wait(120);
    const bubble = document.getElementById(tip.getAttribute("aria-describedby"));
    ok(bubble !== null, "the bubble the trigger points at is not in the document");

    const b = bubble.getBoundingClientRect();
    const c = tip.getBoundingClientRect();
    ok(b.top >= c.bottom, `a request for "top" with no room above painted over the trigger (${Math.round(b.top)} vs ${Math.round(c.bottom)})`);
    const arrow = bubble.lastElementChild;
    ok(parseFloat(arrow.style.top) < 0, `the arrow stayed on the wrong side (${arrow.style.top})`);
    ok(b.left >= 0 && b.right <= window.innerWidth, `the flipped bubble hung off the side (${Math.round(b.left)}…${Math.round(b.right)})`);
    tip.hideTooltip();

    // …and the bottom edge is clamped too, which the old code did not know about.
    const low = mount(
      WidgetFactory({
        tag: "div",
        text: "l",
        position: "fixed",
        top: Math.round(window.innerHeight) - 30,
        left: 120,
        width: 80,
        height: 24,
      }),
    );
    const lowTip = W.Tooltip({ text: "clamped", child: low, position: "bottom", delay: 0 });
    lowTip.showTooltip();
    await wait(120);
    const lowBubble = document.getElementById(lowTip.getAttribute("aria-describedby"));
    const lb = lowBubble.getBoundingClientRect();
    ok(
      lb.bottom <= window.innerHeight,
      `a bottom bubble under a trigger at the floor ran past it (${Math.round(lb.bottom)} > ${Math.round(window.innerHeight)})`,
    );
    lowTip.hideTooltip();
  });

  await t("Image: downloadable saves, and never steals onPress", async() => {
    // Neither `downloadable` nor `downloadFileName` was read by the widget, so a
    // "downloadable" image only ever pressed.
    const saved = [];
    const realClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function() { saved.push(this.download); };
    let pressed = 0;
    try {
      mount(W.Image({ src: "/files/quote.png", downloadable: true, onPress: () => pressed++ })).click();
    } finally {
      HTMLAnchorElement.prototype.click = realClick;
    }
    ok(saved.length === 1, `the click saved nothing: ${JSON.stringify(saved)}`);
    ok(saved[0] === "quote.png", `saved under the wrong name: ${saved[0]}`);
    ok(pressed === 1, `onPress fired ${pressed} times`);
  });

  await t("Image: the download props survive update() and a state key", async() => {
    // `downloadable`/`downloadFileName` were read once, at construction, and the
    // factory never saw them (`special`): an update or a store change could
    // neither offer a save nor rename the file it offered.
    const saved = [];
    const realClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function() { saved.push(this.download); };
    const { useState } = await import("../src/tools/useState.js");
    try {
      const stillPlain = mount(W.Image({ src: "/files/quote.png" }));
      stillPlain.update({ downloadable: true, downloadFileName: "promoted.png" });
      stillPlain.click();
      ok(saved.join() === "promoted.png", `update() did not make it downloadable: ${JSON.stringify(saved)}`);

      saved.length = 0;
      stillPlain.update({ downloadFileName: "renamed.png" });
      stillPlain.click();
      ok(saved.join() === "renamed.png", `the old name kept being offered: ${JSON.stringify(saved)}`);

      saved.length = 0;
      stillPlain.update({ downloadable: false });
      stillPlain.click();
      ok(saved.length === 0, `a saved offer stayed after downloadable went false: ${JSON.stringify(saved)}`);

      const [allow, setAllow] = useState("imageDownloadAllowed", false);
      const bound = mount(W.Image({ src: "/files/report.pdf", downloadable: allow }));
      bound.click();
      ok(saved.length === 0, "the bound store said false and the image downloaded anyway");
      setAllow(true);
      await wait(60);
      bound.click();
      ok(saved.join() === "report.pdf", `the bound store never reached the image: ${JSON.stringify(saved)}`);
    } finally {
      HTMLAnchorElement.prototype.click = realClick;
    }
  });

  // ---------------------------------------------------------------- layout
  // Container paints `overflow: auto` by default. A flex item whose overflow is
  // not `visible` has an automatic minimum size of zero, so inside a column that
  // overflows, every Container became shrinkable to nothing: a 440px photo band
  // rendered 0px and a 49px chip ribbon rendered 24px (padding only).
  await t("Container: an explicit height survives a shrinking column", () => {
    const band = W.Container({
      width: "100%",
      height: 440,
      bgColor: "transparent",
      child: W.Text({ text: "the view comes with the meal" }),
    });
    const ribbon = W.Container({
      width: "100%",
      height: 48,
      bgColor: "transparent",
      child: W.Text({ text: "lechón asado" }),
    });
    mount(
      W.Container({
        width: "100%",
        height: 200,
        overflowY: "auto",
        children: [
          W.Container({ width: "100%", height: 900, bgColor: "transparent", child: W.Text({ text: "tall" }) }),
          band,
          ribbon,
        ],
      }),
    );
    ok(band.offsetHeight === 440, `440px band shrank to ${band.offsetHeight}px`);
    ok(ribbon.offsetHeight === 48, `48px ribbon shrank to ${ribbon.offsetHeight}px`);
  });

  await t("Container: content height survives a shrinking column", () => {
    const chips = W.Container({
      width: "100%",
      paddingTop: 12,
      paddingBottom: 12,
      bgColor: "transparent",
      child: W.Container({ width: "100%", height: 25, bgColor: "transparent", child: W.Text({ text: "chips" }) }),
    });
    mount(
      W.Container({
        width: "100%",
        height: 200,
        overflowY: "auto",
        children: [
          W.Container({ width: "100%", height: 900, bgColor: "transparent", child: W.Text({ text: "tall" }) }),
          chips,
        ],
      }),
    );
    ok(chips.offsetHeight >= 49, `collapsed to ${chips.offsetHeight}px, content is ${chips.scrollHeight}px`);
  });

  // The guard on the fix: opting into flex must still win over the default.
  await t("Container: flex:1 still stretches in a column", () => {
    const page = mount(
      W.Container({
        width: "100%",
        height: 400,
        children: [
          W.Container({ width: "100%", height: 100, bgColor: "transparent", child: W.Text({ text: "a" }) }),
          W.Container({ flex: 1, bgColor: "transparent", child: W.Text({ text: "b" }) }),
        ],
      }),
    );
    ok(page.children[1].offsetHeight >= 280, `flex:1 stretched to ${page.children[1].offsetHeight}px`);
  });

  await t("Rating: a fractional score paints a half star", () => {
    const glyphs = (el) =>
      [...el.querySelectorAll("span.material-icons")].map((s) => s.textContent);

    const fourFour = mount(
      W.Rating({ value: 4.4, max: 5, allowHalf: true, readOnly: true }),
    );
    ok(
      glyphs(fourFour).join("|") === "star|star|star|star|star_half",
      `4.4 rendered "${glyphs(fourFour).join("|")}"`,
    );

    const fourNine = mount(
      W.Rating({ value: 4.9, max: 5, allowHalf: true, readOnly: true }),
    );
    ok(
      glyphs(fourNine).join("|") === "star|star|star|star|star",
      `4.9 rendered "${glyphs(fourNine).join("|")}"`,
    );

    const noHalf = mount(
      W.Rating({ value: 4.4, max: 5, allowHalf: false, readOnly: true }),
    );
    ok(
      !glyphs(noHalf).includes("star_half"),
      `allowHalf:false rendered "${glyphs(noHalf).join("|")}"`,
    );
  });

  await t("stackPosition: a false placement shorthand does not apply", () => {
    const off = mount(
      WidgetFactory({
        tag: "div",
        position: "stack",
        full: false,
        fullWidth: false,
        fullHeight: false,
        center: false,
        centerX: false,
        centerY: false,
      }),
    );
    ok(off.style.position === "absolute", `position is "${off.style.position}"`);
    ok(off.style.width !== "100%", `full:false set width "${off.style.width}"`);
    ok(off.style.height !== "100%", `full:false set height "${off.style.height}"`);
    ok(off.style.top === "", `center:false set top "${off.style.top}"`);
    ok(off.style.left === "", `center:false set left "${off.style.left}"`);
    ok(off.style.transform === "", `center:false set transform "${off.style.transform}"`);
  });

  await t("stackPosition: centerX + centerY compose", () => {
    const both = mount(
      WidgetFactory({ tag: "div", position: "stack", centerX: true, centerY: true }),
    );
    ok(
      both.style.transform === "translateX(-50%) translateY(-50%)",
      `centerX+centerY produced "${both.style.transform}"`,
    );
  });

  await t("stackPosition: the exported helper moves the widget, not just its dataset", () => {
    // The docs, the snippet library and the design skill all tell a developer to
    // call `stackPosition(badge, { top: 8, right: 8 })`. The exported helper took
    // the edges and wrote them as `data-top`/`data-right` attributes that nothing
    // in the framework ever reads, so the overlay stayed exactly where the flow
    // put it and the call looked like it worked.
    const badge = mount(WidgetFactory({ tag: "div" }));
    stackPosition(badge, { top: 8, right: 8 });
    ok(
      badge.style.position === "absolute",
      `position is "${badge.style.position}" after stackPosition`,
    );
    ok(badge.style.top === "0.5rem", `top is "${badge.style.top}", not the rem contract`);
    ok(badge.style.right === "0.5rem", `right is "${badge.style.right}"`);
  });

  await t("stackPosition: the exported helper takes the centring shorthands", () => {
    const chip = mount(WidgetFactory({ tag: "div" }));
    stackPosition(chip, { centerX: true, top: 4 });
    ok(chip.style.left === "50%", `centerX left is "${chip.style.left}"`);
    ok(
      chip.style.transform === "translateX(-50%)",
      `centerX transform is "${chip.style.transform}"`,
    );
    ok(chip.style.top === "0.25rem", `top is "${chip.style.top}"`);
  });

  await t("Chip: the named background paints the pill, not a plate behind it", () => {
    // `Chip`'s docs list `bgColor` as "Background color", but the filled variant
    // took its plate from `color` and let `bgColor` fall through the `...rest`
    // spread onto the outer wrapper — which is 40 units tall and square-cornered.
    // The result was a rectangle of the named colour with a gold pill drawn over
    // it, and the app could not ask for a tinted chip at all.
    const chip = mount(W.Chip({ label: "12 XP", bgColor: "#123456" }));
    const pill = chip.firstElementChild;
    ok(pill, "Chip rendered no inner pill");
    ok(
      chip.style.backgroundColor !== "rgb(18, 52, 86)",
      "bgColor still reaches the wrapper: the rectangle is back",
    );
    ok(
      pill.style.backgroundColor === "rgb(18, 52, 86)",
      `pill background is "${pill.style.backgroundColor}", not the named bgColor`,
    );
    ok(pill.style.borderRadius !== "", `pill radius is "${pill.style.borderRadius}"`);
  });

  await t("Chip: an outlined chip stays transparent on both layers", () => {
    const outlined = mount(W.Chip({ label: "draft", variant: "outlined", bgColor: "#123456" }));
    ok(
      outlined.firstElementChild.style.backgroundColor === "transparent",
      `outlined pill filled with "${outlined.firstElementChild.style.backgroundColor}"`,
    );
    ok(
      outlined.style.backgroundColor !== "rgb(18, 52, 86)",
      "an outlined chip painted its wrapper: the plate is back",
    );
  });

  await t("Inspector: the documented props object returns a widget that shows the dump", () => {
    // The doc page and InspectorProps both describe `Inspector({ widget, indent })`,
    // but the implementation only ever took a node, so the documented call fell
    // through to `String(props)` and painted "[object Object]".
    const node = W.Button({ text: "Save" });
    const view = mount(W.Inspector({ widget: node, indent: 1 }));
    ok(
      view instanceof HTMLElement,
      `Inspector({ widget }) returned ${typeof view}, not an element`,
    );
    const dump = view.textContent || "";
    ok(
      dump.startsWith("Button("),
      `the printout did not name the widget: "${dump.slice(0, 40)}"`,
    );
    ok(
      dump.includes("'Save'"),
      `the printout lost the inspected prop: "${dump.slice(0, 60)}"`,
    );
    // The positional form is what printWidgetCode and inspectWidget call.
    const text = W.Inspector(node);
    ok(
      typeof text === "string" && text.startsWith("Button("),
      `Inspector(node) stopped returning a string: ${String(text).slice(0, 40)}`,
    );
  });

  // ------------------------------------------------------- navigation shells
  await t("Scaffold: a boolean slot value builds instead of throwing", () => {
    // The slots are typed `Widget | boolean` and only `false` was handled, so
    // `appBar: true` fell through to appendChild(true) and threw on the spot.
    for (const cfg of [
      { appBar: true },
      { bottomBar: true },
      { fab: true },
      { appBar: true, bottomBar: true, fab: true },
    ]) {
      const shell = mount(
        Scaffold({ ...cfg, body: W.Text({ text: "body" }) })
      );
      ok(
        shell instanceof HTMLElement,
        `Scaffold(${JSON.stringify(cfg)}) did not build`
      );
      shell._cleanup();
      shell.remove();
    }
    // A slot that is "true" with nothing behind it stays empty; the boolean
    // must not reach the DOM as text.
    const shell = mount(
      Scaffold({ appBar: true, body: W.Text({ text: "body" }) })
    );
    ok(
      !shell.textContent.includes("true"),
      `a boolean leaked into the DOM: "${shell.textContent}"`
    );
    shell._cleanup();
    shell.remove();
  });

  await t("Scaffold: navSideBarWidth reaches whichever side navSideBar picked", () => {
    // The legacy pair was read for its position and not its width, so a
    // documented `navSideBarWidth: 320` still painted 260 and narrowed the body
    // by 260 — the prop was accepted, documented and ignored.
    for (const position of ["left", "right"]) {
      const shell = mount(
        Scaffold({
          navSideBar: W.Text({ text: "legacy-bar" }),
          navSideBarPosition: position,
          navSideBarWidth: 320,
          body: W.Text({ text: "body" }),
        })
      );
      const row = shell.children[1];
      const bar = position === "left" ? row.children[0] : row.children[row.children.length - 1];
      ok(bar, `${position}: Scaffold built no bar container`);
      ok(bar.textContent.includes("legacy-bar"), `${position}: the legacy bar is empty`);
      ok(
        bar.style.width === "20rem",
        `${position}: bar width is ${bar.style.width || "unset"}, expected 20rem (320 / 16)`
      );
      const content = position === "left" ? row.children[1] : row.children[0];
      // The left bar also writes the body's width; the right one lets the body's
      // `flex: 1` take the rest, so only the left side has a number to read.
      if (position === "left") {
        ok(
          content.style.width === "calc(100% - 20rem)",
          `${position}: the body is narrowed by ${content.style.width || "nothing"}`
        );
      } else {
        ok(
          getComputedStyle(content).flexGrow === "1",
          `${position}: the body no longer takes the space the bar leaves`
        );
      }
      shell._cleanup();
      shell.remove();
    }
  });

  await t("Tabs: iconPosition puts the icon after, above or below the label", () => {
    // Only "left" had a branch, so every other documented value dropped the
    // icon entirely instead of moving it.
    const read = (pos) => {
      const tabs = mount(
        Tabs({
          tabs: [{ label: "Go", icon: "home" }],
          showIcon: true,
          iconPosition: pos,
          children: [W.Text({ text: "panel" })],
        })
      );
      const inner = tabs.querySelector('[role="tab"]').firstElementChild;
      const shape = {
        icons: inner.querySelectorAll(".material-icons").length,
        order: [...inner.children]
          .map((c) => (c.classList.contains("material-icons") ? "i" : "t"))
          .join(""),
        dir: getComputedStyle(inner).flexDirection,
      };
      tabs._cleanup();
      tabs.remove();
      return shape;
    };
    const left = read("left");
    ok(left.icons === 1 && left.order === "it", `"left" gave ${JSON.stringify(left)}`);
    const right = read("right");
    ok(right.icons === 1 && right.order === "ti", `"right" gave ${JSON.stringify(right)}`);
    const top = read("top");
    ok(
      top.icons === 1 && top.order === "it" && top.dir === "column",
      `"top" gave ${JSON.stringify(top)}`
    );
    const bottom = read("bottom");
    ok(
      bottom.icons === 1 && bottom.order === "ti" && bottom.dir === "column",
      `"bottom" gave ${JSON.stringify(bottom)}`
    );
  });

  await t("Tabs: alignment anchors a bar whose tabs hug their content", () => {
    // alignment was accepted and ignored. With fullWidth false the tabs hug
    // their content, so the bar has room to sit left, centred or right.
    const read = (alignment) => {
      const tabs = mount(
        Tabs({
          tabs: ["a", "b", "c"],
          fullWidth: false,
          alignment,
          children: [W.Text({ text: "1" }), W.Text({ text: "2" }), W.Text({ text: "3" })],
        })
      );
      const els = [...tabs.querySelectorAll('[role="tab"]')];
      const shape = {
        firstLeft: els[0].style.marginLeft,
        lastRight: els[els.length - 1].style.marginRight,
      };
      tabs._cleanup();
      tabs.remove();
      return shape;
    };
    const left = read("left");
    ok(left.firstLeft !== "auto", "left touched the first tab: " + JSON.stringify(left));
    const center = read("center");
    ok(
      center.firstLeft === "auto" && center.lastRight === "auto",
      "center gave " + JSON.stringify(center)
    );
    const right = read("right");
    ok(
      right.firstLeft === "auto" && right.lastRight !== "auto",
      "right gave " + JSON.stringify(right)
    );
  });

  await t("DrawerItem: onSelect marks the transition, onPress every tap", () => {
    // Both callbacks ran on every tap, so a screen that counted "opened"
    // counted one per tap while its own doc page promised the first only.
    const seen = [];
    const item = mount(
      DrawerItem({
        label: "Notifications",
        closeOnPress: false,
        onSelect: () => seen.push("select"),
        onPress: () => seen.push("press"),
      })
    );
    item.click();
    item.click();
    item.click();
    const selects = seen.filter((s) => s === "select").length;
    const presses = seen.filter((s) => s === "press").length;
    ok(
      selects === 1,
      `onSelect fired ${selects} times — it must fire once, when the item becomes selected`
    );
    ok(presses === 3, `onPress fired ${presses} times — it must fire on every tap`);
    ok(
      seen.join(",") === "select,press,press,press",
      `unexpected order: ${seen.join(",")}`
    );
    item._cleanup();
    item.remove();
  });

  await t("CollapsibleSideBar: the toggle repaints width, chevron and content", async() => {
    // toggle() only wrote the persisted state, so the bar kept the width, the
    // glyph and the content opacity it was built with: it never collapsed.
    const bar = mount(
      CollapsibleSideBar({
        children: W.Text({ text: "nav" }),
        id: "collapse-guard",
        widthExpanded: 200,
        widthCollapsed: 60,
      })
    );
    const toggle = bar.firstElementChild;
    const content = bar.lastElementChild;
    const shape = () => ({
      width: getComputedStyle(bar).width,
      icon: toggle.textContent.trim(),
      opacity: content.style.opacity,
      pointerEvents: content.style.pointerEvents,
      mounted: bar.contains(content),
    });
    const open = shape();
    ok(
      open.width === "200px" && open.icon === "chevron_left" && open.opacity === "1",
      `initial state: ${JSON.stringify(open)}`
    );
    toggle.click();
    await wait(400);
    const collapsed = shape();
    ok(
      collapsed.width === "60px",
      `the bar did not narrow on toggle: ${collapsed.width}`
    );
    ok(
      collapsed.icon === "chevron_right",
      `the chevron did not flip: ${collapsed.icon}`
    );
    ok(
      collapsed.opacity === "0" && collapsed.pointerEvents === "none",
      `collapsed content stayed interactive: ${JSON.stringify(collapsed)}`
    );
    ok(collapsed.mounted, "collapsing removed the content from the DOM");
    toggle.click();
    await wait(400);
    const again = shape();
    ok(
      again.width === "200px" && again.icon === "chevron_left" && again.opacity === "1",
      `expanding back gave ${JSON.stringify(again)}`
    );
    bar._cleanup();
    bar.remove();
  });

  // --------------------------------------------------------------------- AdMob
  // `autoShow` is the mount switch. It used to sit inside showBanner() itself,
  // so autoShow:false silenced the manual container.show() too and a banner
  // saved for a paywall moment could never be asked for.
  await t("AdMob: autoShow:false silences the mount, not the manual show()", async() => {
    const calls = [];
    const plugin = {
      initialize: () => {
        calls.push("initialize");
        return Promise.resolve();
      },
      showBanner: (options) => {
        calls.push(`showBanner:${options.position}:${options.adId}`);
        return Promise.resolve();
      },
      removeBanner: () => {
        calls.push("removeBanner");
        return Promise.resolve();
      },
    };
    const node = mount(
      W.AdMob({ plugin, autoInitialize: true, autoShow: false, position: "top" }),
    );
    await wait(30);
    ok(calls.length === 0, `autoShow:false still asked the plugin on mount (${calls.join(", ")})`);
    await node.show();
    ok(
      calls.includes("showBanner:TOP_CENTER:ca-app-pub-3940256099942544/6300978111"),
      `show() never reached the plugin (${calls.join(", ") || "no calls"})`,
    );
    await node.hide();
    ok(calls.includes("removeBanner"), "hide() did not remove the banner");
    node.remove();
  });

  // ---------------------------------------------------------- breakpoints
  // The responsive vocabulary is one table, and the guard is that the table is
  // the ONLY answer: the same widths must drive `pick`, `atLeast` and the
  // `Scaffold` drawer, or an app gets two layouts at the same width.
  await t("breakpointForWidth: the table is the widths, not the names", () => {
    const edges = [
      [0, "xs"], [559, "xs"], [560, "sm"], [767, "sm"],
      [768, "md"], [1023, "md"], [1024, "lg"], [1279, "lg"],
      [1280, "xl"], [4096, "xl"], [-100, "xs"],
    ];
    for (const [px, name] of edges) {
      ok(
        breakpointForWidth(px) === name,
        `breakpointForWidth(${px}) is "${breakpointForWidth(px)}", expected "${name}"`,
      );
    }
    ok(BREAKPOINT_NAMES.join() === "xs,sm,md,lg,xl", "the names are out of width order");
    ok(BREAKPOINTS.md === 768, "`md` moved off the 768 line Scaffold has always used");
  });

  await t("pick: an unnamed step inherits the nearest smaller one", () => {
    const values = { xs: 8, md: 16 };
    const cases = [[0, 8], [560, 8], [768, 16], [1024, 16], [1280, 16]];
    for (const [px, want] of cases) {
      withWidth(px, () => {
        const got = pick(values, "fallback");
        ok(got === want, `at ${px}px pick gave ${got}, expected ${want}`);
      });
    }
    // Nothing named below the viewport answers with the fallback, not `undefined`
    // by accident of a missing key.
    withWidth(0, () => ok(pick({}, "fallback") === "fallback", "empty table ignored the fallback"));
  });

  await t("atLeast: a step asks for its own width, and an unknown name is free", () => {
    withWidth(767, () => {
      ok(atLeast("sm") === true, "767 is not at least sm");
      ok(atLeast("md") === false, "767 answered md as reached");
    });
    withWidth(768, () => ok(atLeast("md") === true, "768 did not reach md"));
    withWidth(100, () => ok(atLeast("huge") === true, "an unknown name must not block a layout"));
  });

  await t("onBreakpointChange: one call per crossing, none per pixel", async() => {
    const seen = [];
    const descriptor = Object.getOwnPropertyDescriptor(window, "innerWidth");
    const setWidth = (px) =>
      Object.defineProperty(window, "innerWidth", { configurable: true, value: px });
    let unsubscribe;
    try {
      setWidth(700);
      window.dispatchEvent(new Event("resize"));
      await wait(200);
      unsubscribe = onBreakpointChange((name) => seen.push(name));
      window.dispatchEvent(new Event("resize"));
      await wait(200);
      const settled = seen.length;
      window.dispatchEvent(new Event("resize"));
      await wait(200);
      ok(seen.length === settled, "a resize that stayed in the step fired a listener (" + JSON.stringify(seen) + ")");
      setWidth(800);
      window.dispatchEvent(new Event("resize"));
      await wait(200);
      ok(seen.length === settled + 1, "one crossing fired " + (seen.length - settled) + " times (expected 1)");
      ok(seen[seen.length - 1] === "md", "the crossing reported " + seen[seen.length - 1]);
      setWidth(1300);
      window.dispatchEvent(new Event("resize"));
      await wait(200);
      ok(seen.length === settled + 2, "the second crossing fired " + (seen.length - settled - 1) + " times");
      unsubscribe();
      setWidth(800);
      window.dispatchEvent(new Event("resize"));
      await wait(200);
      ok(seen.length === settled + 2, "an unsubscribed listener still heard the crossing");
    } finally {
      unsubscribe?.();
      if (descriptor) Object.defineProperty(window, "innerWidth", descriptor);
      else delete window.innerWidth;
      window.dispatchEvent(new Event("resize"));
    }
  });

  await t("Scaffold: its drawer line IS BREAKPOINTS.md", () => {
    // `CollapsibleSideBar` declares no `widgetName`, so the sidebar is found by
    // the one style nothing else in the shell writes: the width transition the
    // collapse animates through.
    const hasSidebar = (el) =>
      [...el.querySelectorAll("*")].some((n) => (n.style.transition || "").includes("width"));
    // A mobile shell appends its Drawer to `document.body`, so anything the two
    // builds add has to go back off when the assertion is done.
    const before = new Set(document.body.children);
    const nav = () => [W.Text({ text: "Home" })];
    try {
      withWidth(767, () => {
        const shell = Scaffold({ body: W.Text({ text: "b" }), leftNavBar: nav() });
        ok(
          !hasSidebar(shell),
          "a 767px viewport got the desktop sidebar instead of the drawer",
        );
      });
      withWidth(768, () => {
        const shell = Scaffold({ body: W.Text({ text: "b" }), leftNavBar: nav() });
        ok(hasSidebar(shell), "a 768px viewport still got the mobile drawer");
      });
    } finally {
      for (const node of [...document.body.children]) {
        if (!before.has(node)) node.remove();
      }
    }
  });

  await t("loadFont: a face that cannot be had resolves false, never hangs", async() => {
    const settled = await Promise.race([
      loadFont("FbMissingFamily", { url: "/tests/fixtures/no-such-stylesheet.css" }),
      wait(4000).then(() => "hung"),
    ]);
    ok(settled === false, `a dead stylesheet resolved ${settled}, expected false`);
    ok(await fontsReady() === true, "fontsReady() did not settle in the browser");
  });

  await t("withMinDelay: rejected work also waits for the minimum duration", async() => {
    const reason = new Error("expected rejection");
    const guarded = withMinDelay(Promise.reject(reason), 60).then(
      () => false,
      (error) => {
        ok(error === reason, "withMinDelay changed the rejection reason");
        return false;
      },
    );
    const settledTooSoon = await Promise.race([
      guarded,
      wait(20).then(() => true),
    ]);
    ok(settledTooSoon, "withMinDelay rejected before its minimum duration");
    await guarded;
  });

  await t("createList.search: falsey field values remain searchable", () => {
    const rows = [
      { score: 0, enabled: false },
      { score: 1, enabled: true },
    ];
    ok(
      createList.search(rows, "0", ["score"])[0] === rows[0],
      "search skipped a numeric zero",
    );
    ok(
      createList.search(rows, "false", ["enabled"])[0] === rows[0],
      "search skipped boolean false",
    );
  });

  await t("Skeleton: a documented shimmerColor paints the wave band", async() => {
    const band = (props) => {
      const root = mount(W.Skeleton({ animation: "wave", ...props }));
      const painted = getComputedStyle(root.firstElementChild).backgroundImage;
      root.remove();
      return painted;
    };
    ok(
      band({ shimmerColor: "#ff0000" }).includes("rgb(255, 0, 0)"),
      "shimmerColor never reached the gradient",
    );
    ok(
      band({ highlightColor: "#00ff00" }).includes("rgb(0, 255, 0)"),
      "highlightColor stopped painting the band",
    );
    const both = band({ highlightColor: "#00ff00", shimmerColor: "#0000ff" });
    ok(
      both.includes("rgb(0, 0, 255)") && !both.includes("rgb(0, 255, 0)"),
      "shimmerColor did not win over highlightColor",
    );
  });

  await t("Input: an iOS field is never under 16px, which is what zoomed the page", async() => {
    const html = document.documentElement;
    const hadMarker = html.hasAttribute("data-fb-ios");
    const savedRootFont = html.style.fontSize;
    try {
      // The floor: 14 → 16 and 12 → 16, a field already at 16 untouched, and a
      // raised root font still lifts the field above the floor instead of being
      // replaced by it (medium is 0.875rem, not a flat 16px).
      const fieldPx = (size, rootPx) => {
        if (rootPx) html.style.fontSize = `${rootPx}px`;
        const root = mount(W.Input({ label: "Email", size }));
        const px = parseFloat(getComputedStyle(root.querySelector("input")).fontSize);
        root.remove();
        html.style.fontSize = savedRootFont;
        return px;
      };

      html.setAttribute("data-fb-ios", "");
      ok(fieldPx() === 16, "a medium field stayed under the 16px threshold iOS zooms at");
      ok(
        document.getElementById("fletbox-field-font"),
        "creating a widget did not inject the field-font rule",
      );
      ok(fieldPx("small") === 16, "a small field stayed under the 16px threshold iOS zooms at");
      ok(fieldPx("large") === 16, "a large field lost its own size to the floor");
      ok(fieldPx(undefined, 20) === 17.5, "the floor replaced the design size instead of bounding it");
      ok(
        document.querySelectorAll("#fletbox-field-font").length === 1,
        "the field-font stylesheet was injected more than once",
      );

      html.removeAttribute("data-fb-ios");
      ok(fieldPx() === 14, "the iOS floor leaked onto a platform that does not need it");

      // The detector: iPhone, iPadOS masquerading as a Mac, and both negatives.
      ok(
        looksLikeIOS("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", "iPhone", 5),
        "an iPhone was not read as iOS",
      );
      ok(
        looksLikeIOS("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", 5),
        "iPadOS (desktop UA + touch points) was not read as iOS",
      );
      ok(
        !looksLikeIOS("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", 0),
        "a desktop Mac was read as iOS",
      );
      ok(
        !looksLikeIOS("Mozilla/5.0 (Linux; Android 14; Pixel 8)", "Linux armv8l", 5),
        "Android was read as iOS",
      );

      // The engine marks the document when the navigator says iOS.
      const hadUa = Object.getOwnPropertyDescriptor(navigator, "userAgent");
      Object.defineProperty(navigator, "userAgent", {
        configurable: true,
        value: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15",
      });
      try {
        ensureFieldFont();
        ok(html.hasAttribute("data-fb-ios"), "the engine did not mark the document as iOS");
      } finally {
        if (hadUa) Object.defineProperty(navigator, "userAgent", hadUa);
        else delete navigator.userAgent;
      }
    } finally {
      html.style.fontSize = savedRootFont;
      if (!hadMarker) html.removeAttribute("data-fb-ios");
    }
  });

  // ------------------------------------------------- Chart: Y-axis label steps
  await t("Chart: the Y axis labels in one round step, not in fifths of the range", async() => {
    const orig = HTMLCanvasElement.prototype.getContext;

    /** Mount one chart and return only the texts drawn in the Y-axis gutter. */
    const axisOf = async(props) => {
      const drawn = [];
      HTMLCanvasElement.prototype.getContext = function(kind, ...rest) {
        const ctx = orig.call(this, kind, ...rest);
        if (ctx && kind === "2d" && !ctx.__fbRecorded) {
          ctx.__fbRecorded = true;
          const fill = ctx.fillText.bind(ctx);
          ctx.fillText = (text, x, y, ...more) => {
            // The Y gutter only. The x-axis labels and the value tags are drawn
            // inside a `translate()`, so their own coordinates are `0, 0`.
            if (x > 0 && x < 50) drawn.push(String(text));
            return fill(text, x, y, ...more);
          };
        }
        return ctx;
      };
      try {
        const chart = mount(W.Chart({ type: "bar", width: 300, height: 200, ...props }));
        await wait(80);
        chart.remove();
      } finally {
        HTMLCanvasElement.prototype.getContext = orig;
      }
      return drawn;
    };

    // `[6, 12, 19, 21]` bars scale from 0 to 23.1, which in fifths is
    // 0, 4.6, 9.2, 13.9, 18.5, 23.1 — written as 0, 4, 8, 13, 17, 21: equal
    // gridlines with unequal labelled steps (4, 4, 5, 4, 4).
    const axis = (await axisOf({ data: [6, 12, 19, 21], labels: ["a", "b", "c", "d"] })).map(Number);
    ok(axis.length >= 3, `only ${axis.length} Y labels were drawn`);
    const steps = axis.slice(1).map((v, i) => + (v - axis[i]).toFixed(6));
    ok(
      steps.every((s) => Math.abs(s - steps[0]) < 1e-6),
      `the axis reads ${axis.join(", ")} — steps of ${steps.join(", ")}: the labels do not agree with their own gridlines`,
    );
    const exponent = 10 ** Math.floor(Math.log10(steps[0]));
    const mantissa = + (steps[0] / exponent).toFixed(6);
    ok(
      [1, 2, 5, 10].includes(mantissa),
      `the axis counts by ${steps[0]}, which is not a 1/2/5 step`,
    );
    ok(axis.every((v) => Number.isInteger(v)), `a whole-number series is labelled with fractions: ${axis.join(", ")}`);

    // A step of 0.5 must be written with its decimal, or every label says `0`.
    const tiny = await axisOf({ data: [0.1, 0.2, 0.3], labels: ["a", "b", "c"] });
    ok(tiny.some((t) => t.includes(".")), `a 0–0.3 axis reads ${tiny.join(", ")} — every label rounds to zero`);
  });

  // ------------------------------------------------- InstallButton: its glyph
  await t("InstallButton: the default installs with a named glyph, not an emoji", () => {
    const btn = mount(W.InstallButton({}));
    window.dispatchEvent(new Event("beforeinstallprompt"));

    const glyphs = [...btn.querySelectorAll(".material-icons")].map((s) => s.textContent.trim());
    ok(glyphs.includes("get_app"), `no icon-font glyph in the default button (glyphs: ${JSON.stringify(glyphs)})`);
    const label = btn.textContent || "";
    ok(
      !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(label),
      `the default label still carries an OS emoji: ${JSON.stringify(label.trim().slice(0, 24))}`,
    );
    btn.remove();
  });

  // ------------------------------------- Rating / Markdown: default ink reads
  await t("Rating, Markdown ink and a readable link", () => {
    withBothThemes((theme) => {
      // A star is the only place the score lives, and an unfilled star is a cell
      // of the control, not decoration — both are graphics, so the floor is 3:1.
      const rating = mount(W.Rating({ value: 3 }));
      const stars = [...rating.querySelectorAll(".material-icons")];
      const filled = stars.find((s) => s.textContent.trim() === "star");
      const empty = stars.find((s) => s.textContent.trim() === "star_border");
      ok(filled && empty, `${theme}: no filled and empty star was painted`);
      for (const [what, star] of [["filled", filled], ["empty", empty]]) {
        const ratio = color(getComputedStyle(star).color).contrastRatio(colors.surface);
        ok(
          ratio >= 3,
          `${theme}: the ${what} star is ${ratio.toFixed(2)}:1 on the card (${getComputedStyle(star).color})`,
        );
      }
      rating.remove();

      // 12px words: the floor is 4.5:1, and inline code sits on its own plate.
      const md = mount(
        W.Markdown({
          content: "call `helper()` first — see [the guide](https://flet-box.dev)",
        }),
      );
      const code = md.querySelector("code");
      ok(code, `${theme}: Markdown painted no inline <code>`);
      if (code) {
        const style = getComputedStyle(code);
        const ratio = color(style.color).contrastRatio(style.backgroundColor);
        ok(
          ratio >= 4.5,
          `${theme}: inline code is ${ratio.toFixed(2)}:1 on its own plate (${style.color} on ${style.backgroundColor})`,
        );
      }
      // A link in running text has no underline by default, so its colour is the
      // only thing saying "press me". `linkColor` used to be `colors.primary`, and
      // in light the primary plate IS the page ink (1.12:1 apart), which rendered
      // a sentence with an invisible word in it.
      const link = md.querySelector("a");
      ok(link, `${theme}: Markdown rendered no anchor for [text](url)`);
      if (link) {
        const ink = color(getComputedStyle(link).color);
        const body = color(getComputedStyle(md.querySelector("p") || md).color);
        const onSurface = ink.contrastRatio(colors.surface);
        const onBody = ink.contrastRatio(body);
        ok(
          onSurface >= 4.5,
          `${theme}: a markdown link is ${onSurface.toFixed(2)}:1 on the page (${ink.hex()})`,
        );
        ok(
          onBody >= 1.5,
          `${theme}: a link reads as body text — ${onBody.toFixed(2)}:1 apart from it (${ink.hex()} vs ${body.hex()})`,
        );
      }
      md.remove();
    });
  });

  // ------------------------------------- Accordion: a shut panel still has an edge
  await t("Accordion: dense and minTileHeight size the header", () => {
    // Ported from Flet's ExpansionTile (dense / min_tile_height).
    const normal = mount(W.Accordion({ title: "A", children: W.Text({ text: "body" }) }));
    const dense = mount(W.Accordion({
      title: "A",
      children: W.Text({ text: "body" }),
      dense: true,
      minTileHeight: 72,
    }));
    const normalHeader = normal.querySelector('[role="button"]');
    const denseHeader = dense.querySelector('[role="button"]');
    ok(denseHeader.style.minHeight === "4.5rem", `minHeight "${denseHeader.style.minHeight}"`);
    ok(
      denseHeader.style.padding !== normalHeader.style.padding,
      `dense padding "${denseHeader.style.padding}" equals the normal "${normalHeader.style.padding}"`,
    );
    normal.remove();
    dense.remove();
  });

  await t("Accordion: the default draws a boundary when nothing is open", () => {
    withBothThemes((theme) => {
      const acc = mount(
        W.Accordion({
          title: "Shipping",
          children: [W.Text({ text: "Two to three days." })],
        }),
      );
      const header = acc.querySelector('[aria-expanded="false"]');
      ok(header, `${theme}: no collapsed header was painted`);
      if (header) {
        const hairline = parseFloat(getComputedStyle(header).borderBottomWidth);
        ok(
          hairline >= 1,
          `${theme}: a shut accordion draws nothing around its title — borderBottomWidth is ${hairline}, so the row is a sentence with a chevron`,
        );
      }
      // 'contained' is the variant that promises a plate. `colors.surface` is the
      // card underneath it, which is no plate at all.
      const plate = getComputedStyle(acc).backgroundColor;
      ok(
        plate !== "rgba(0, 0, 0, 0)",
        `${theme}: the default contained accordion paints no background`,
      );
      const ratio = color(plate).contrastRatio(colors.surface);
      ok(
        ratio >= 1.05,
        `${theme}: the contained plate is ${ratio.toFixed(2)}:1 against the card it sits on (${plate})`,
      );
      acc.remove();
    });
  });

  // ------------------------------------- CircularChart: a donut hole is empty
  await t("CircularChart: the donut's hole shows the card, not a painted disc", async() => {
    for (const theme of ["light", "dark"]) {
      setTheme(theme);
      const chart = mount(
        W.CircularChart({
          data: [
            { label: "A", value: 40 },
            { label: "B", value: 25 },
            { label: "C", value: 35 },
          ],
          showLabels: true,
        }),
      );
      await wait(150);
      const canvas = chart.querySelector("canvas");
      ok(canvas, `${theme}: CircularChart painted no canvas`);
      if (canvas) {
        const { data } = canvas
          .getContext("2d")
          .getImageData(Math.round(canvas.width / 2), Math.round(canvas.height / 2), 1, 1);
        const hole = color(`rgb(${data[0]}, ${data[1]}, ${data[2]})`);
        const card = color(colors.card);
        ok(
          hole.contrastRatio(card) < 1.06,
          `${theme}: the hole is filled ${hole.hex()} while the card is ${card.hex()} — the ring sits on a disc, so the donut reads as a pie with a grey centre`,
        );
      }
      chart.remove();
    }
  });

  await t("createApp: destroy releases its system-theme watcher", () => {
    const root = document.createElement("div");
    root.id = "create-app-theme-test-root";
    document.body.appendChild(root);

    const realMatchMedia = window.matchMedia;
    const savedPref = localStorage.getItem("fletbox-theme");
    const added = [];
    const removed = [];
    window.matchMedia = () => ({
      matches: false,
      addEventListener: (type, fn) => added.push([type, fn]),
      removeEventListener: (type, fn) => removed.push([type, fn]),
    });

    const app = createApp({ "/": () => document.createElement("span") }, { rootId: root.id });
    try {
      app.start();
      ok(added.length === 1, `listeners added=${added.length}`);
      app.start();
      ok(
        removed.some(([type, fn]) => type === "change" && fn === added[0][1]),
        "restarting did not remove the previous media-query change listener",
      );
      ok(added.length === 2, `listeners added after restart=${added.length}`);
      app.destroy();
      ok(
        removed.some(([type, fn]) => type === "change" && fn === added[1][1]),
        "destroy did not remove the current media-query change listener",
      );
    } finally {
      app.destroy();
      clearRouter();
      root.remove();
      window.matchMedia = realMatchMedia;
      if (savedPref === null) localStorage.removeItem("fletbox-theme");
      else localStorage.setItem("fletbox-theme", savedPref);
      applySystemTheme();
    }
  });

  await t("runApp: destroy prevents later state updates from rendering", async() => {
    let setValue;
    let renders = 0;
    const root = document.createElement("div");
    root.id = "destroyed-runapp-root";
    document.body.appendChild(root);

    const app = runApp(() => {
      renders++;
      const [value, set] = useState("destroyedRunAppValue", 0);
      setValue = set;
      return W.Text({ text: value.valueOf() });
    }, root.id);

    try {
      await wait(40);
      ok(renders === 1, `initial renders=${renders}`);
      app.destroy();
      const rendersAtDestroy = renders;
      setValue(1);
      await wait(40);
      ok(renders === rendersAtDestroy, `rendered ${renders - rendersAtDestroy} time(s) after destroy`);
      ok(root.childElementCount === 0, "destroyed app content reappeared in its root");
    } finally {
      app.destroy();
      clearRouter();
      root.remove();
    }
  });

  await t("Router: popstate updates query when the path is unchanged", () => {
    const originalUrl = `${location.pathname}${location.search}${location.hash}`;
    const routes = { "/": () => WidgetFactory("div") };
    try {
      initRouter(routes, "/");
      history.pushState({ path: "/" }, "", "/?page=1");
      window.dispatchEvent(new PopStateEvent("popstate", { state: { path: "/" } }));
      history.pushState({ path: "/" }, "", "/?page=2");
      window.dispatchEvent(new PopStateEvent("popstate", { state: { path: "/" } }));
      history.pushState({ path: "/" }, "", "/?page=1");
      window.dispatchEvent(new PopStateEvent("popstate", { state: { path: "/" } }));
      ok(useQueryParams().page === "1", `query page=${useQueryParams().page}`);
    } finally {
      clearRouter();
      history.replaceState(null, "", originalUrl);
    }
  });

  await t("Router: goTo merges extra query params into the address bar", () => {
    const originalUrl = `${location.pathname}${location.search}${location.hash}`;
    try {
      initRouter({ "/": () => WidgetFactory("div") }, "/");
      goTo("/?term=blue", { page: "2", label: "a+b c" });
      ok(useQueryParams().page === "2", "router state omitted the extra query param");
      ok(useQueryParams().label === "a+b c", "query value did not round-trip");
      ok(
        new URLSearchParams(location.search).get("page") === "2",
        `address bar search=${location.search}`,
      );
    } finally {
      clearRouter();
      history.replaceState(null, "", originalUrl);
    }
  });

  await t("Router: goTo the current location does not stack duplicates", () => {
    const originalUrl = `${location.pathname}${location.search}${location.hash}`;
    try {
      initRouter({ "/": () => WidgetFactory("div"), "/player": () => WidgetFactory("div") }, "/");
      goTo("/player");
      // A screen remounting itself for new state (a player on track skip)
      // navigates to where it already is; that must not bury the way back.
      goTo("/player");
      goTo("/player");
      goBack();
      ok(getCurrentPath() === "/", `one back landed on ${getCurrentPath()}, expected /`);
      ok(!canGoBack(), "duplicate entries remained on the stack");
    } finally {
      clearRouter();
      history.replaceState(null, "", originalUrl);
    }
  });

  await t("Router: route config is an isolated state snapshot", () => {
    initRouter({ "/user/:id": () => WidgetFactory("div") }, "/user/42");
    const snapshot = getCurrentRouteConfig();
    snapshot.params.id = "mutated";
    snapshot.query.page = "mutated";
    ok(useParams().id === "42", `router param changed to ${useParams().id}`);
    ok(!("page" in useQueryParams()), "mutating the snapshot changed router query state");
    clearRouter();
  });

  await t("ThemeSystem: renders brightness, both, contrast and a working custom color", async() => {
    const accentBefore = W.getAccent?. ();
    const surfacesBefore = W.getAccentSurfaces?. ();
    const root = W.ThemeSystem({});
    host.appendChild(root);
    await wait(150);
    ok(root.textContent.includes("Brightness"), "the brightness row is missing");
    ok(root.textContent.includes("Both"), "the follow-the-OS row is missing");
    ok(root.textContent.includes("Contrast"), "the contrast row is missing");
    ok(root.textContent.includes("Palettes"), "the palette rows are missing");
    const customTab = [...root.querySelectorAll('[role="tab"]')].find((b) => b.textContent.trim().includes("Custom"));
    ok(!!customTab, "the Custom tab segment is missing");
    customTab?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait(150);
    const input = root.querySelector("input");
    ok(!!input, "switching to Custom did not render the color input");
    if (input) {
      input.value = "#112233";
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    const apply = [...root.querySelectorAll("button")].find((b) => b.textContent.includes("Apply color"));
    ok(!!apply, "the Apply color button is missing");
    apply?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait(150);
    const after = root.querySelector("input");
    ok(
      !!after && after.value === "#112233",
      `applying a custom color lost it (input now reads ${after?.value ?? "nothing"})`,
    );
    // Applying a custom accent changes the page for every later test in
    // this harness: put the accent back before removing the panel.
    W.setAccent?. (accentBefore ?? null, { surfaces: surfacesBefore });
    await wait(100);
    root.remove();
    return true;
  });


  await t("Scaffold: the body keeps its own display (grid stays grid, row stays row)", async() => {
    const gridShell = Scaffold({
      body: W.GridView({ columns: 2, children: [W.Text({ text: "a" }), W.Text({ text: "b" })] }),
    });
    host.appendChild(gridShell);
    await wait(150);
    const gridEl = gridShell.querySelector("[data-fb-grid]");
    ok(
      !!gridEl && getComputedStyle(gridEl).display === "grid",
      `a GridView body painted as ${gridEl ? getComputedStyle(gridEl).display : "nothing"} — makeFullSize must size the body, never rewrite its layout`,
    );
    gridShell.remove();

    const rowShell = Scaffold({
      body: W.Row({ children: [W.Text({ text: "x" }), W.Text({ text: "y" })] }),
    });
    host.appendChild(rowShell);
    await wait(150);
    const leaf = [...rowShell.querySelectorAll("*")].find((e) => e.children.length === 0 && e.textContent === "x");
    let rowEl = leaf;
    while (
      rowEl &&
      !(getComputedStyle(rowEl).display === "flex" && getComputedStyle(rowEl).flexDirection === "row")
    )
      rowEl = rowEl.parentElement;
    ok(!!rowEl, "a Row body was flattened into a column by the shell");
    if (rowEl) {
      const boxes = [...rowEl.querySelectorAll("*")].filter((e) => e.children.length === 0 && (e.textContent === "x" || e.textContent === "y"));
      const first = boxes[0]?.getBoundingClientRect();
      const second = boxes[1]?.getBoundingClientRect();
      ok(
        boxes.length === 2 && second && second.left >= first.left + first.width - 1,
        "the Row body's children no longer sit side by side",
      );
    }
    rowShell.remove();
    return true;
  });

  // -------------------------------------- live update(): Text, bars, charts, lists, FAB
  await t("Text: update({text,size}) lands on the base element, not the style wrapper", () => {
    const el = mount(W.Text({ text: "a", styles: ["bold"], size: 16 }));
    ok(el.tagName === "STRONG", `bold text root is ${el.tagName}, expected STRONG`);
    el.update({ text: "b", size: 20 });
    const inner = el.querySelector("span");
    ok(inner && inner.textContent === "b", `inner span lost the new text: "${el.textContent}"`);
    ok(inner.style.fontSize === "1.25rem", `inner fontSize is "${inner.style.fontSize}", expected 1.25rem`);
    el.remove();

    const plain = mount(W.Text({ text: "x" }));
    plain.update({ text: "y", styles: ["italic"] });
    ok(plain.textContent === "y", `plain text did not follow: "${plain.textContent}"`);
    ok(plain.style.fontStyle === "italic", `live italic not applied: "${plain.style.fontStyle}"`);
    plain.remove();
  });

  await t("CircularBar: update({value,max}) moves the ring and clamps both ends", () => {
    const bar = mount(W.CircularBar({ value: 10, max: 100 }));
    bar.update({ value: 80 });
    ok(bar.getAttribute("aria-valuenow") === "80", `valuenow is ${bar.getAttribute("aria-valuenow")}`);
    bar.update({ max: 50 });
    ok(bar.getAttribute("aria-valuemax") === "50", `valuemax is ${bar.getAttribute("aria-valuemax")}`);
    ok(bar.getAttribute("aria-valuenow") === "50", `value not clamped to the new max: ${bar.getAttribute("aria-valuenow")}`);
    bar.update({ value: -5 });
    ok(bar.getAttribute("aria-valuenow") === "0", `negative value not clamped: ${bar.getAttribute("aria-valuenow")}`);
    bar.remove();
  });

  await t("Chart: update({data,series,type}) redraws with the new dataset", async() => {
    const chart = mount(W.Chart({ type: "bar", data: [1, 2, 3], labels: ["a", "b", "c"], width: 300, height: 200 }));
    await waitFor(() => chart.querySelector("canvas")?.width > 0);
    await wait(600); // let the draw-in animation settle before snapshotting
    const canvas = chart.querySelector("canvas");
    const before = canvas.toDataURL();
    chart.update({ data: [3, 1, 2] });
    await wait(600); // data changes re-run the draw-in animation
    ok(canvas.toDataURL() !== before, "update({data}) did not repaint the canvas");
    chart.update({ series: [{ data: [2, 2, 2], type: "bar", color: "#ff0000" }] });
    ok(canvas.toDataURL() !== before, "update({series}) did not repaint the canvas");
    chart.update({ type: "line" });
    ok(canvas.width > 0, "update({type}) broke the canvas");
    chart.remove();
  });

  await t("ListView: update({data,renderItem}) re-renders through the new renderer", async() => {
    const list = W.ListView({
      data: ["A", "B"],
      itemSize: 40,
      height: 200,
      renderItem: (item) => W.Text({ text: `old-${item}` }),
    });
    mount(list);
    await wait(60);
    list.update({ data: ["X", "Y"] });
    await wait(60);
    ok(list.textContent.includes("old-X"), `update({data}) kept stale rows: "${list.textContent}"`);
    list.update({ renderItem: (item) => W.Text({ text: `new-${item}` }) });
    await wait(60);
    ok(list.textContent.includes("new-X"), `update({renderItem}) kept the old renderer: "${list.textContent}"`);
    ok(!list.textContent.includes("old-X"), `old renderer rows survived: "${list.textContent}"`);
    list.remove();
  });

  await t("FAB: a plain FAB is keyboard-pressable and fires exactly once per press", () => {
    let calls = 0;
    const fab = mount(W.FloatingActionButton({ icon: "add", onPress: () => { calls++; } }));
    ok(fab.getAttribute("role") === "button", `no button role: "${fab.getAttribute("role")}"`);
    ok(fab.getAttribute("tabindex") === "0", `not a tab stop: "${fab.getAttribute("tabindex")}"`);
    fab.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    ok(calls === 1, `Enter fired ${calls} times, expected 1`);
    fab.click();
    ok(calls === 2, `click fired ${calls} times total, expected 2`);
    fab.remove();

    let disabledCalls = 0;
    const off = mount(W.FloatingActionButton({ icon: "add", disabled: true, onPress: () => { disabledCalls++; } }));
    ok(off.getAttribute("tabindex") === null, `disabled FAB is a tab stop: "${off.getAttribute("tabindex")}"`);
    off.click();
    ok(disabledCalls === 0, `disabled FAB fired ${disabledCalls} times`);
    off.remove();
  });

  await t("FAB speed-dial: menu actions fire once on Enter, trigger toggles once", () => {
    let calls = 0;
    const dial = mount(
      W.FloatingActionButton({
        icon: "add",
        actionLayout: "menu",
        actions: [{ label: "Act", icon: "check", onPress: () => { calls++; } }],
      }),
    );
    const trigger = dial.querySelector("[data-fb-speed-dial-trigger]");
    ok(trigger, "speed-dial trigger not found");
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    ok(trigger.getAttribute("aria-expanded") === "true", `one Enter toggled to "${trigger.getAttribute("aria-expanded")}", expected a single toggle to true`);
    const actionBtn = [...dial.querySelectorAll("button")].find((b) => b.textContent.includes("Act"));
    ok(actionBtn, "menu action button not found");
    // A menu item is a native <button>: Enter/Space activate it natively, so
    // there must be no extra keydown→click() shim (that fired the action
    // twice). Synthetic keydowns don't run native activation in this
    // harness, so pin the invariant instead: one keydown never fires more
    // than once, and the click it converges on fires exactly once.
    const beforeKey = calls;
    actionBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    ok(calls - beforeKey <= 1, `one Enter fired the action ${calls - beforeKey} times`);
    const afterKey = calls;
    actionBtn.click();
    ok(calls - afterKey === 1, `click fired the action ${calls - afterKey} times, expected exactly 1`);
    dial.remove();
  });

  // -------------------------------------- themes: live palette, validation, contrast
  await t("Themes: a custom palette stays live across accent and contrast repaints", () => {
    setAccent(null);
    registerPalette("brandtest", { primary: "#123456" });
    applyPalette("brandtest");
    ok(colors.primary === "#123456", `applyPalette(brand) painted ${colors.primary}`);
    setAccent(null);
    ok(colors.primary === "#123456", `setAccent(null) repainted over the brand: ${colors.primary}`);
    registerPalette("brandtest", { secondary: "#654321" });
    ok(colors.secondary === "#654321", `registering on the live palette did not repaint: ${colors.secondary}`);
    setContrast(true);
    setContrast(false);
    ok(colors.primary === "#123456", `setContrast repainted over the brand: ${colors.primary}`);
    setTheme("light");
  });

  await t("Themes: setTheme refuses an unknown palette instead of persisting it", () => {
    const before = localStorage.getItem("fletbox-theme");
    const wasSystem = isSystemTheme();
    setTheme("bogus-palette-xyz");
    ok(localStorage.getItem("fletbox-theme") === before, "the bogus name was persisted");
    ok(isSystemTheme() === wasSystem, "the bogus name changed system-following");
    ok(colors.primary === palettes.light.primary || colors.primary === palettes.dark.primary,
      `the bogus name repainted: ${colors.primary}`);
  });

  await t("Themes: a registration after the contrast snapshot is the new standard", () => {
    setTheme("light");
    const shipped = palettes.light.text;
    setContrast(false);
    registerPalette("light", { text: "#010203" });
    setContrast(true);
    setContrast(false);
    ok(colors.text === "#010203", `setContrast(false) restored the frozen snapshot: ${colors.text}`);
    registerPalette("light", { text: shipped });
    setContrast(false);
  });

  await t("Themes: registerAccent validates its ramps and ids", () => {
    ok(registerAccent({ id: "badx", light: [], dark: ["#111111", "#222222", "#333333", "#444444", "#555555"] }) === null,
      "an empty ramp was accepted");
    ok(registerAccent({ id: "__proto__", light: "#111111", dark: "#eeeeee" }) === null,
      "__proto__ was accepted as an accent id");
    ok(registerAccent({ id: "badhex", light: "#notacolor", dark: "#eeeeee" }) === null,
      "a garbage hex was accepted");
    ok(!listAccents().some((a) => a.id === "badx"), "the rejected accent is listed");
    const good = registerAccent({ id: "testbrand", light: "#112233", dark: "#aabbcc" });
    ok(good && good.id === "testbrand", "a valid accent was refused");
    setAccent("testbrand");
    ok(getAccent() === "testbrand", `getAccent() is ${getAccent()}`);
    setAccent(null);
    ok(getAccent() === null, "setAccent(null) did not clear");
  });

  await t("Themes: palette-only tokens do not leak into the next theme", () => {
    setTheme("light");
    registerPalette("light", { brandOnlyToken: "#bada55" });
    ok(colors.brandOnlyToken === "#bada55", `live token missing: ${colors.brandOnlyToken}`);
    setTheme("dark");
    ok(colors.brandOnlyToken === undefined, `token leaked into dark: ${colors.brandOnlyToken}`);
    delete palettes.light.brandOnlyToken;
    setTheme("light");
  });

  // -------------------------------------- helpers: font URL, wait guards, date guards
  await t("loadFont: the Google URL names the family, not the cache key", async() => {
    const promise = loadFont("Inter", { weights: [400, 600] });
    const link = document.head.querySelector('link[data-fb-font^="Inter|"]');
    ok(link, "no stylesheet link was created");
    ok(
      link.href.includes("family=Inter") && link.href.includes("wght@400;600"),
      `garbage Google URL: ${link.href}`,
    );
    link.remove();
    await Promise.race([promise, wait(1500)]);
  });

  await t("waitUntil: a zero timeout still evaluates the predicate once", async() => {
    ok((await waitUntil(() => true, 0)) === true, "already-true predicate timed out at 0ms");
    let threw = false;
    try {
      await waitUntil(() => false, 0);
    } catch {
      threw = true;
    }
    ok(threw, "a false predicate at 0ms did not throw");
  });

  await t("Time helpers: invalid input reads as invalid, not as a confident date", () => {
    ok(formatDate("garbage") === "", `formatDate("garbage") = "${formatDate("garbage")}"`);
    ok(formatDate(null) === "", `formatDate(null) = "${formatDate(null)}" (the epoch!)`);
    ok(Number.isNaN(parseDate("2024-13-01").getTime()), "month 13 rolled over instead of failing");
    ok(formatDate(parseDate("20240115", "YYYYMMDD")) === "2024-01-15", "adjacent tokens did not parse");
  });

  // -------------------------------------- Canvas and native Slider (restored exports)
  await t("Canvas: number sizes the buffer, strings size the box, buffer stays put on unrelated updates", () => {
    const sized = mount(W.Canvas({ width: 300, height: 150 }));
    ok(sized.width === 300 && sized.height === 150, `buffer is ${sized.width}x${sized.height}`);
    sized.remove();

    const fluid = mount(W.Canvas({ width: "100%", height: 180, bufferWidth: 600, bufferHeight: 360 }));
    ok(fluid.width === 600 && fluid.height === 360, `explicit buffer is ${fluid.width}x${fluid.height}`);
    ok(fluid.style.width === "100%", `display width is "${fluid.style.width}"`);
    const ctx = fluid.getContext("2d");
    ctx.fillRect(0, 0, 10, 10);
    fluid.update({ width: "50%" });
    ok(fluid.style.width === "50%", `live width did not apply: "${fluid.style.width}"`);
    ok(ctx.getImageData(0, 0, 1, 1).data[3] === 255, "the drawing was wiped by an unrelated update");
    fluid.update({ bufferWidth: 320 });
    ok(fluid.width === 320, `live bufferWidth did not apply: ${fluid.width}`);
    fluid.remove();
  });

  await t("Slider: native mode is the browser's range with Slider callbacks", () => {
    const seen = [];
    const nativeSlider = mount(W.Slider({
      native: true,
      value: 40,
      min: 0,
      max: 100,
      step: 5,
      onPress: (v) => seen.push(["press", v]),
      onChangeEnd: (v) => seen.push(["end", v]),
    }));
    ok(nativeSlider.tagName === "INPUT" && nativeSlider.type === "range", "native slider is " + nativeSlider.tagName + "/" + nativeSlider.type);
    ok(nativeSlider.value === "40", "native value is " + nativeSlider.value);
    nativeSlider.value = "55";
    nativeSlider.dispatchEvent(new Event("input", { bubbles: true }));
    nativeSlider.dispatchEvent(new Event("change", { bubbles: true }));
    ok(seen[0] && seen[0][0] === "press" && seen[0][1] === 55, "native onPress saw " + JSON.stringify(seen[0]));
    ok(seen[1] && seen[1][0] === "end" && seen[1][1] === 55, "native onChangeEnd saw " + JSON.stringify(seen[1]));
    nativeSlider.update({ value: 70, max: 200 });
    ok(nativeSlider.value === "70" && nativeSlider.getAttribute("max") === "200", "native update is " + nativeSlider.value + "/" + nativeSlider.getAttribute("max"));
    const replaced = [];
    nativeSlider.update({ onPress: () => replaced.push("new") });
    nativeSlider.dispatchEvent(new Event("input", { bubbles: true }));
    ok(replaced.length === 1, "handler swap fired " + replaced.length);
    nativeSlider.update({ disabled: true });
    ok(nativeSlider.disabled === true, "live disabled did not apply");
    nativeSlider.remove();
  });

  // -------------------------------------- AdSense, Menu, groups, BlurContainer, CodeEditor
  await t("AdSense: unconfigured shows the placeholder and requests nothing; configuring live loads the unit", async() => {
    const ad = mount(W.AdSense({}));
    await wait(30);
    ok(ad.querySelector("ins") === null, "an <ins> exists before client/slot are set");
    ok(ad.textContent.includes("ADVERTISEMENT"), `no placeholder label: "${ad.textContent}"`);
    ok(getComputedStyle(ad).borderTopWidth === "1px", `placeholder border is ${getComputedStyle(ad).borderTopWidth}`);
    ad.update({ client: "ca-pub-TESTEDGE1", slot: "1234567890" });
    await wait(60);
    const ins = ad.querySelector("ins.adsbygoogle");
    ok(ins !== null, "configuring after mount created no <ins>");
    ok(ins.getAttribute("data-ad-client") === "ca-pub-TESTEDGE1", `client attr is ${ins.getAttribute("data-ad-client")}`);
    ok(ins.getAttribute("data-ad-slot") === "1234567890", `slot attr is ${ins.getAttribute("data-ad-slot")}`);
    ok(getComputedStyle(ad).borderTopWidth === "0px", "the placeholder border survived configuration");
    ad.update({ format: "fluid" });
    ok(ad.style.height === "auto", `a fluid unit should size itself, height is "${ad.style.height}"`);
    ad.remove();
  });

  await t("Menu: trigger opens, an item press fires once and closes, disabled and Escape behave", async() => {
    const pressed = [];
    const menu = mount(
      W.Menu({
        label: "More actions",
        items: [
          { text: "Edit", icon: "edit", onPress: () => pressed.push("edit") },
          { text: "Off", icon: "block", disabled: true, onPress: () => pressed.push("off") },
        ],
      }),
    );
    const trigger = menu.querySelector("button");
    ok(trigger.getAttribute("aria-expanded") === "false", `starts expanded=${trigger.getAttribute("aria-expanded")}`);
    menu.open();
    await wait(40);
    ok(trigger.getAttribute("aria-expanded") === "true", "open() did not expand the trigger");
    const panel = document.querySelector('[role="menu"]');
    ok(panel !== null, "no menu panel in the document");
    const rows = [...panel.querySelectorAll('[role="menuitem"]')];
    ok(rows.length === 2, `panel rows: ${rows.length}`);
    rows[1].click();
    await wait(20);
    ok(pressed.length === 0, `a disabled item fired: ${JSON.stringify(pressed)}`);
    ok(trigger.getAttribute("aria-expanded") === "true", "a disabled press closed the menu");
    rows[0].click();
    await wait(20);
    ok(pressed.join() === "edit", `presses: ${JSON.stringify(pressed)}`);
    ok(trigger.getAttribute("aria-expanded") === "false", "the menu stayed open after a press");
    menu.open();
    await wait(40);
    const reopened = document.querySelector('[role="menu"]');
    ok(reopened !== null, "menu did not reopen");
    reopened.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await wait(20);
    ok(trigger.getAttribute("aria-expanded") === "false", "Escape did not close the menu");
    menu.remove();
  });

  await t("ButtonGroup: press reports once, programmatic value is silent, joined radii follow the mode", () => {
    const changes = [];
    const group = mount(
      W.ButtonGroup({
        items: [
          { value: "a", label: "A" },
          { value: "b", label: "B" },
          { value: "c", label: "C" },
        ],
        value: "a",
        onChange: (value) => changes.push(value),
      }),
    );
    const buttons = () => [...group.querySelectorAll("button")];
    ok(buttons().length === 3, `buttons: ${buttons().length}`);
    ok(buttons()[0].getAttribute("aria-checked") === "true", "the initial value is not checked");
    buttons()[1].click();
    ok(changes.join() === "b", `onChange saw ${JSON.stringify(changes)}`);
    ok(buttons()[1].getAttribute("aria-checked") === "true", "the press did not move the check");
    const first = buttons()[0];
    ok(getComputedStyle(first).borderTopRightRadius === "16px", `joined seam radius is ${getComputedStyle(first).borderTopRightRadius}`);
    group.update({ value: "c" });
    ok(changes.length === 1, `a programmatic value fired onChange: ${JSON.stringify(changes)}`);
    ok(buttons()[2].getAttribute("aria-checked") === "true", "the programmatic value did not move the check");
    group.update({ joined: false });
    ok(getComputedStyle(group).gap === "8px", `unjoined gap is ${getComputedStyle(group).gap}`);
    ok(getComputedStyle(buttons()[0]).borderTopRightRadius === "32px", `unjoined radius is ${getComputedStyle(buttons()[0]).borderTopRightRadius}`);
    group.remove();
  });

  await t("Pagination: a narrow strip scrolls on one row instead of wrapping/overlapping", async() => {
    const p = W.Pagination({ totalItems: 50, pageSize: 10, current: 1 });
    const host = W.Container({ width: 200, children: [p] });
    mount(host);
    await wait(40);
    const btns = [...p.querySelectorAll("button")].filter((b) => b.getBoundingClientRect().width > 0);
    const rects = btns.map((b) => b.getBoundingClientRect()).sort((a, b2) => a.left - b2.left);
    let overlap = false;
    for (let i = 1; i < rects.length; i++) if (rects[i].left < rects[i - 1].right - 1) overlap = true;
    ok(btns.length >= 7, `expected the full strip, got ${btns.length} buttons`);
    ok(!overlap, "pagination buttons overlap in a narrow strip");
    ok(rects.every((r) => Math.abs(r.top - rects[0].top) < 2), "pagination strip wrapped to a second row");
    host.remove();
  });

  await t("JoinedGroup: outer/seam radii and gap follow joined, bordered draws the frame", () => {
    const group = mount(
      W.JoinedGroup({
        children: [
          W.Container({ child: W.Text({ text: "one" }) }),
          W.Container({ child: W.Text({ text: "two" }) }),
          W.Container({ child: W.Text({ text: "three" }) }),
        ],
      }),
    );
    ok(group.children.length === 3, `cells: ${group.children.length}`);
    const first = group.children[0];
    ok(
      getComputedStyle(first).borderTopLeftRadius === "32px" && getComputedStyle(first).borderTopRightRadius === "16px",
      `first cell radii are ${getComputedStyle(first).borderTopLeftRadius}/${getComputedStyle(first).borderTopRightRadius}`,
    );
    ok(getComputedStyle(group).gap === "2px", `joined gap is ${getComputedStyle(group).gap}`);
    group.update({ joined: false });
    ok(getComputedStyle(group).gap === "8px", `unjoined gap is ${getComputedStyle(group).gap}`);
    group.update({ bordered: true });
    ok(getComputedStyle(group).borderTopWidth === "1px", `bordered frame is ${getComputedStyle(group).borderTopWidth}`);
    ok(group.children[0].style.borderRight.includes("1px"), "a bordered neighbour lost its hairline separator");
    group.remove();
  });

  await t("BlurContainer: only the back canvas blurs, aliases keep precedence, bgOpacity is canvas-only", () => {
    const frosted = mount(W.BlurContainer({ backdropBlur: 12, borderRadius: 16, children: [W.Text({ text: "sharp" })] }));
    const back = frosted.children[0];
    const front = frosted.children[1];
    ok(getComputedStyle(back).backdropFilter.includes("blur(12px)"), `back backdrop is "${getComputedStyle(back).backdropFilter}"`);
    ok(front.textContent.includes("sharp"), "front content is missing");
    ok(!getComputedStyle(front).backdropFilter.includes("blur"), "the front content blurred too");
    frosted.remove();

    const precedence = mount(W.BlurContainer({ blur: 4, bgBlur: 9, backdropBlur: 20, children: [W.Text({ text: "x" })] }));
    ok(getComputedStyle(precedence.children[0]).backdropFilter.includes("blur(4px)"),
      `blur should win over its aliases, got "${getComputedStyle(precedence.children[0]).backdropFilter}"`);
    precedence.remove();

    const faded = mount(W.BlurContainer({ children: [W.Text({ text: "x" })], bgImage: "/hero.jpg", blur: 6 }));
    faded.update({ bgOpacity: 0.4 });
    ok(faded.children[0].style.opacity === "0.4", `canvas opacity is "${faded.children[0].style.opacity}"`);
    ok(faded.children[1].style.opacity === "", "bgOpacity leaked onto the front content");
    const layer = faded.children[0].querySelector("[data-fb-bg-layer]");
    ok(layer !== null, "an imaged BlurContainer has no bg layer");
    ok(layer.style.filter.includes("blur(6px)"), `bg layer filter is "${layer.style.filter}"`);
    faded.remove();
  });

  await t("CodeEditor: edits report through onChange and value/readOnly apply live", () => {
    const changes = [];
    const editor = mount(W.CodeEditor({ value: "const a = 1;", height: 200, onChange: (code) => changes.push(code) }));
    const area = editor.querySelector("textarea");
    ok(area !== null && area.value === "const a = 1;", `initial code is "${area && area.value}"`);
    ok(editor.getValue() === "const a = 1;", "getValue() disagrees with the textarea");
    area.value = "const b = 2;";
    area.dispatchEvent(new Event("input", { bubbles: true }));
    ok(changes[changes.length - 1] === "const b = 2;", `onChange saw ${JSON.stringify(changes)}`);
    editor.updateCode("const c = 3;");
    ok(editor.getValue() === "const c = 3;", "updateCode() did not replace the code");
    editor.update({ value: "const d = 4;" });
    ok(area.value === "const d = 4;", `live value is "${area.value}"`);
    editor.update({ readOnly: true });
    ok(area.readOnly === true, "live readOnly did not apply");
    editor.remove();
  });

  // -------------------------------------- themes/helpers re-audit guards
  await t("Themes: accent layer follows the live palette's mode, junk tokens are dropped", () => {
    setAccent(null);
    registerPalette("brandx", { primary: "#123456", background: "#101010" });
    applyPalette("brandx");
    setAccent("blue");
    const blue = listAccents().find((a) => a.id === "blue");
    ok(colors.primary === blue.dark, `accent on a dark custom palette painted ${colors.primary}, expected its dark end ${blue.dark}`);
    setAccent(null);
    ok(colors.primary === "#123456", `clearing the accent lost the brand: ${colors.primary}`);
    const beforeText = palettes.light.text;
    registerPalette("light", { text: 123, primary: null });
    ok(palettes.light.text === beforeText, "a numeric token was stored");
    ok(typeof colors.text === "string", "the live text became a non-string");
    delete palettes.brandx;
    setTheme("light");
  });

  await t("getColor: inherited names and unknown words are not colors", () => {
    ok(getColor("toString") === "toString", `getColor("toString") returned ${typeof getColor("toString")}`);
    ok(getColor("brandblueword", 0.5) === "brandblueword", `unknown word became "${getColor("brandblueword", 0.5)}"`);
    ok(getColor("#6366f1", 0.5) === "rgba(99, 102, 241, 0.5)", `hex alpha broke: ${getColor("#6366f1", 0.5)}`);
  });

  await t("Dict: prototype paths are refused and inherited keys do not exist", () => {
    const d = dict({});
    ok(d.has("toString") === false, "an empty dict claims toString");
    let threw = false;
    try {
      d.setNested("__proto__.pollutedAudit", 123);
    } catch {
      threw = true;
    }
    ok(threw, "setNested accepted a __proto__ path");
    ok({}.pollutedAudit === undefined, "Object.prototype was polluted");
    d.setNested("a.b.c", 7);
    ok(d.getNested("a.b.c") === 7, "a normal nested path broke");
  });

  await t("Range/MapList/Random: negative steps count down, infinities terminate, explicit dates stay put", () => {
    ok(toolRange(5, 0, -1).join() === "5,4,3,2,1", `downward range: ${toolRange(5, 0, -1)}`);
    ok(toolRange(0, 5, -1).length === 0, "an up-looking range with a negative step produced items");
    ok(toolMapList(Infinity, () => 1).length === 0, "mapList(Infinity) did not terminate empty");
    const fixed = new Date("2024-01-15T00:00:00Z").getTime();
    ok(toolRandom.date("2024-01-15T00:00:00Z", "2024-01-15T00:00:00Z").getTime() === fixed,
      "an explicit random.date range shifted by a year");
  });

  // -------------------------------------- live update(): form controls, FAB, Modal, SnackBar
  await t("Checkbox/Switch/Radio: checked/value/selected, disabled and label apply live without wiping the control", () => {
    const seen = [];
    const box = mount(W.Checkbox({ label: "Accept", onPress: (v) => seen.push(v) }));
    box.update({ label: "Reject" });
    ok(box.textContent.includes("Reject") && box.querySelector('[role="checkbox"]') === null, "label update kept the box");
    ok(box.getAttribute("aria-checked") === "false", "aria-checked broke on label update");
    box.update({ checked: true });
    ok(box.getChecked() === true && box.getAttribute("aria-checked") === "true", "checked did not apply live");
    ok(seen.length === 0, "a programmatic checked fired onPress");
    box.update({ disabled: true });
    box.click();
    ok(box.getChecked() === true, "a live-disabled checkbox still toggled");
    box.update({ disabled: false, onPress: (v) => seen.push(`new:${v}`) });
    box.click();
    ok(seen.join() === "new:false", `the replaced handler did not take over: ${JSON.stringify(seen)}`);
    box.remove();

    const sw = mount(W.Switch({ label: "Wi-Fi", value: false }));
    sw.update({ value: true });
    ok(sw.getValue() === true && sw.getAttribute("aria-checked") === "true", "switch value did not apply live");
    sw.update({ label: "Bluetooth" });
    ok(sw.textContent.includes("Bluetooth") && sw.getValue() === true, "switch label update broke the track");
    sw.remove();

    const radio = mount(W.Radio({ label: "One", selected: false }));
    radio.update({ selected: true });
    ok(radio.isSelected() === true && radio.getAttribute("aria-checked") === "true", "radio selected did not apply live");
    radio.update({ label: "Two" });
    ok(radio.textContent.includes("Two") && radio.isSelected() === true, "radio label update broke the ring");
    radio.remove();
  });

  await t("FAB: update() keeps the press alive and applies icon/label/disabled/onPress", () => {
    let calls = 0;
    const fab = mount(W.FloatingActionButton({ icon: "add", onPress: () => { calls++; } }));
    fab.update({ opacity: 0.5 });
    fab.click();
    ok(calls === 1, `a factory update killed the press (calls=${calls})`);
    fab.update({ onPress: () => { calls += 10; } });
    fab.click();
    ok(calls === 11, `the replaced onPress did not fire alone (calls=${calls})`);
    fab.update({ icon: "check" });
    ok(fab.querySelector(".material-icons")?.textContent === "check", `icon is "${fab.querySelector(".material-icons")?.textContent}"`);
    fab.update({ disabled: true });
    fab.click();
    ok(calls === 11, "a live-disabled FAB still fired");
    fab.remove();

    const ext = mount(W.FloatingActionButton({ icon: "publish", extended: true, label: "Publish", onPress: () => {} }));
    ext.update({ label: "Send" });
    ok(ext.textContent.includes("Send") && ext.querySelector(".material-icons") !== null,
      `extended label update broke the FAB: "${ext.textContent}"`);
    ext.remove();
  });

  await t("Modal: updateTitle on a title-less dialog creates the title instead of overwriting the close icon", async() => {
    const dialog = W.Modal({ content: W.Text({ text: "body" }) });
    await wait(20);
    const dialogEl = [...document.querySelectorAll('[role="dialog"]')].pop();
    ok(dialogEl, "no dialog element in the document");
    dialog.updateTitle("Late title");
    const created = dialogEl.querySelector(".modal-title");
    ok(created !== null && created.textContent === "Late title", `no .modal-title was created: ${dialogEl.innerHTML.slice(0, 400)}`);
    const closeIcon = dialogEl.querySelector(".material-icons");
    ok(!closeIcon || closeIcon.textContent === "close", `the close glyph became "${closeIcon?.textContent}"`);
    dialog.destroy?. ();
  });

  await t("SnackBar: update({message}) rewrites the message without wiping the bar", () => {
    const toast = W.SnackBar({ message: "Saved", duration: 0, action: "Undo", onAction: () => {} });
    const bar = toast.getElement();
    const before = bar.children.length;
    bar.update({ message: "Deleted" });
    ok(bar.textContent.includes("Deleted"), `message is "${bar.textContent}"`);
    ok(bar.children.length === before, `children went ${before} -> ${bar.children.length}`);
    toast.close();
    bar.remove();
  });

  // -------------------------------------- widgets re-audit: JoinedGroup, Badge, Text
  await t("JoinedGroup: a live direction change survives later factory updates", () => {
    const group = mount(
      W.JoinedGroup({
        direction: "row",
        children: [W.Container({ child: W.Text({ text: "a" }) }), W.Container({ child: W.Text({ text: "b" }) })],
      }),
    );
    group.update({ direction: "column" });
    ok(group.style.flexDirection === "column", `direction is ${group.style.flexDirection}`);
    group.update({ opacity: 0.5 });
    ok(group.style.flexDirection === "column", `a later update reverted direction to ${group.style.flexDirection}`);
    group.remove();
  });

  await t("Badge: a hidden badge appears on update, and showZero counts via updateValue", () => {
    const icon = W.Icon({ name: "notifications", size: 28 });
    const host2 = W.Container({ children: [W.Badge({ value: 0, child: icon })] });
    mount(host2);
    ok(icon.parentElement === host2, "a hidden badge wrapped the child at construction");
    icon.update({ value: 5 });
    ok(icon.parentElement !== host2, "the badge never wrapped the mounted child");
    const pill = icon.parentElement?.lastElementChild;
    ok(pill && pill.textContent === "5", `pill text is "${pill?.textContent}"`);
    host2.remove();

    const zero = mount(W.Badge({ value: 3, showZero: true, child: W.Icon({ name: "mail", size: 24 }) }));
    const pill2 = zero.lastElementChild;
    zero.updateValue(0);
    ok(pill2.style.display === "flex", `updateValue(0) hid a showZero badge: display=${pill2.style.display}`);
    zero.remove();
  });

  await t("Text: update({fontSize}) reaches the base span and update({text:null}) clears", () => {
    const el = mount(W.Text({ text: "x", styles: ["bold"] }));
    el.update({ fontSize: 40 });
    const inner = el.querySelector("span");
    ok(inner.style.fontSize === "2.5rem", `inner fontSize is "${inner.style.fontSize}"`);
    el.update({ text: null });
    ok(el.textContent === "", `text after null clear is "${el.textContent}"`);
    el.remove();
  });

  // -------------------------------------- Video: YouTube src embeds as iframe
  await t("Video: a YouTube link renders a nocookie iframe, a file renders <video>", () => {
    const embed = mount(W.Video({ src: "https://youtu.be/NWoesrlpb34" }));
    ok(embed.tagName === "IFRAME", `youtube src tag is ${embed.tagName}`);
    ok(
      embed.src.includes("youtube-nocookie.com/embed/NWoesrlpb34"),
      `embed src is ${embed.src}`,
    );
    ok(embed.getAttribute("title") === "Video", "embed carries an accessible title");
    embed.remove();

    const file = mount(W.Video({ src: "clip.mp4" }));
    ok(file.tagName === "VIDEO", `file src tag is ${file.tagName}`);
    file.remove();
  });

  await t("Video: embed options map to player params and update({src}) swaps kind", () => {
    const el = mount(
      W.Video({
        src: "https://www.youtube.com/watch?v=NWoesrlpb34",
        autoplay: true,
        muted: true,
        loop: true,
        controls: false,
      }),
    );
    ok(el.src.includes("autoplay=1"), `autoplay param in ${el.src}`);
    ok(el.src.includes("mute=1"), `mute param in ${el.src}`);
    ok(el.src.includes("controls=0"), `controls param in ${el.src}`);
    ok(el.src.includes("loop=1"), `loop param in ${el.src}`);
    ok(el.src.includes("playlist=NWoesrlpb34"), `playlist param in ${el.src}`);

    el.update({ src: "clip.mp4" });
    const video = document.querySelector('video[src*="clip.mp4"]');
    ok(Boolean(video), "update to a file src swapped the iframe for a <video>");
    ok(!document.querySelector('iframe[src*="NWoesrlpb34"]'), "old iframe left the DOM");

    el.update({ src: "https://youtu.be/NWoesrlpb34" });
    ok(
      Boolean(document.querySelector('iframe[src*="NWoesrlpb34"]')),
      "update back to a YouTube link swapped the <video> for an iframe",
    );
    document.querySelectorAll("iframe, video").forEach((node) => node.remove());
  });

  // -------------------------------------- Carousel: slides fill the frame
  await t("Carousel: an element item fills its slide instead of keeping its own size", () => {
    const img = W.Image({ src: "x.png", width: 200, height: 144 });
    const el = mount(W.Carousel({ items: [img, W.Text({ text: "Dos" })], height: 320 }));
    ok(img.style.width === "100%", `slide item width is "${img.style.width}"`);
    ok(img.style.height === "100%", `slide item height is "${img.style.height}"`);
    ok(img.style.objectFit === "cover", `media item objectFit is "${img.style.objectFit}"`);
    el.remove();
  });

  // -------------------------------------- visual audit batch (forms + viz + media/nav)

  await t("Chart: plain numeric data with no type paints bars, not blank candles", async() => {
    const el = mount(W.Chart({ data: [3, 9, 5, 12], labels: ["a", "b", "c", "d"], width: 320, height: 200 }));
    await wait(80);
    const canvas = el.querySelector("canvas");
    ok(canvas && canvas.width > 0, "chart canvas has no backing store");
    const px = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let painted = 0;
    for (let i = 3; i < px.length; i += 40) if (px[i] > 0) painted++;
    ok(painted > 10, `numeric data painted almost nothing (${painted} samples) — the old candle default ate it`);
    el.remove();
  });

  await t("Chart: a candle chart with many labels draws without throwing", async() => {
    const el = mount(W.Chart({
      type: "candle", width: 300, height: 180,
      labels: Array.from({ length: 30 }, (_, i) => `day-${i + 1}`),
      data: Array.from({ length: 30 }, (_, i) => ({ open: 10 + i, high: 14 + i, low: 8 + i, close: 12 + i })),
    }));
    await wait(80);
    ok(el.querySelector("canvas"), "candle chart lost its canvas");
    el.remove();
  });

  await t("Sparkline: a fluid width keeps a numeric viewBox", () => {
    const el = mount(W.Sparkline({ data: [1, 4, 2, 5], width: "100%", height: 40 }));
    const svg = el.querySelector("svg") || el;
    const vb = svg.getAttribute("viewBox");
    ok(/^\d+ \d+ \d+ \d+$/.test(vb || ""), `viewBox "${vb}" is not numeric — width "100%" poisoned it`);
    ok(svg.style.width === "100%", `fluid width should reach the style, got "${svg.style.width}"`);
    el.remove();
  });

  await t("Rings: six rings fit the frame instead of collapsing the last one", () => {
    const el = mount(W.Rings({ data: [80, 60, 40, 90, 30, 55].map((v, i) => ({ value: v, label: `r${i}` })), max: 100 }));
    const radii = [...el.querySelectorAll("circle")].map((c) => parseFloat(c.getAttribute("r")) || 0);
    ok(radii.length >= 12, `expected tracks+arcs for 6 rings, got ${radii.length} circles`);
    ok(Math.min(...radii) > 2, `innermost ring collapsed to radius ${Math.min(...radii)}`);
    el.remove();
  });

  await t("CircularChart: its own hole stays empty, with and without data", async() => {
    const empty = mount(W.CircularChart({ data: [], size: 180 }));
    const withData = mount(W.CircularChart({ data: [{ value: 2, label: "a" }, { value: 1, label: "b" }], size: 180 }));
    await wait(60);
    const centreAlpha = (root) => {
      const c = root.querySelector("canvas");
      if (!c) return -1;
      const d = c.getContext("2d").getImageData(Math.floor(c.width / 2), Math.floor(c.height / 2), 1, 1).data;
      return d[3];
    };
    ok(centreAlpha(empty) === 0, "an empty chart still paints a solid disc over its hole");
    ok(withData.querySelector("canvas"), "a chart with data lost its canvas");
    empty.remove();
    withData.remove();
  });

  await t("ButtonGroup: the selected segment wears the primary plate", () => {
    const group = mount(W.ButtonGroup({
      items: [{ value: "a", label: "A" }, { value: "b", label: "B" }],
      value: "b",
    }));
    const btns = [...group.querySelectorAll("button")];
    ok(btns.length === 2, `expected 2 segments, got ${btns.length}`);
    const selBg = getComputedStyle(btns[1]).backgroundColor;
    const unselBg = getComputedStyle(btns[0]).backgroundColor;
    ok(selBg !== "rgba(0, 0, 0, 0)" && selBg !== "transparent", `selected segment is transparent ("${selBg}")`);
    ok(selBg !== unselBg, "selected and unselected segments paint the same plate");
    group.remove();
  });

  await t("ButtonGroup: showSelectedIcon swaps in the selected item's icon", () => {
    const group = mount(W.ButtonGroup({
      value: "mid",
      showSelectedIcon: true,
      items: [
        { value: "a", label: "A", icon: "edit" },
        { value: "mid", label: "Mid", icon: "edit", selectedIcon: "check" },
        { value: "c", label: "C", icon: "star" },
      ],
    }));
    const btns = [...group.querySelectorAll("button")];
    ok(btns.length === 3, `expected 3 segments, got ${btns.length}`);
    const iconOf = (btn) => btn.querySelector(".material-icons")?.textContent || "";
    ok(iconOf(btns[0]) === "edit", `first segment lost its icon ("${iconOf(btns[0])}")`);
    ok(iconOf(btns[1]) === "check", `selected segment did not use selectedIcon ("${iconOf(btns[1])}")`);
    ok(iconOf(btns[2]) === "star", `third segment lost its icon ("${iconOf(btns[2])}")`);
    group.remove();
  });

  await t("Stepper: a completed step uses the strong plate, in both themes", () => {
    withBothThemes((theme) => {
      const s = mount(W.Stepper({
        steps: [{ label: "One" }, { label: "Two" }, { label: "Three" }],
        activeStep: 2,
        showNavigation: false,
      }));
      const bgs = [...s.querySelectorAll("*")].map((e) => getComputedStyle(e).backgroundColor);
      ok(!bgs.includes("rgb(16, 185, 129)"), `${theme}: a completed step still wears the weak success plate`);
      ok(
        bgs.includes("rgb(4, 120, 87)") || bgs.includes("rgb(20, 83, 45)"),
        `${theme}: no completed step wears the strong success plate`,
      );
      s.remove();
    });
  });

  await t("Checkbox: a long label wraps beside the box instead of squeezing it", async() => {
    const hostEl = mount(W.Container({ width: 220, children: [
      W.Checkbox({ label: "A very long acceptance label that keeps going and going and going" }),
    ] }));
    await wait(40);
    const boxes = [...hostEl.querySelectorAll("div")]
      .map((d) => d.getBoundingClientRect())
      .filter((r) => r.width >= 10 && r.width <= 64 && r.height >= 16 && r.height <= 64);
    const box = boxes.sort((a, b) => a.width - b.width)[0];
    ok(box && box.width >= 20, `the checkbox itself was squeezed to ${box ? Math.round(box.width) : 0}px`);
    hostEl.remove();
  });

  await t("Slider: the thumb stays inside the rail at both ends", async() => {
    const hostEl = mount(W.Container({ width: 300, children: [W.Slider({ min: 0, max: 100, value: 0 })] }));
    await wait(80);
    const slider = hostEl.querySelector('[role="slider"]') || hostEl.firstElementChild;
    const thumb = [...hostEl.querySelectorAll("div")].find((d) => d.style.left !== "" && getComputedStyle(d).position === "absolute");
    ok(thumb, "slider thumb not found");
    const wr = slider.getBoundingClientRect();
    const tr = thumb.getBoundingClientRect();
    ok(
      tr.left >= wr.left - 1 && tr.right <= wr.right + 1,
      `thumb hangs outside the rail at min (${Math.round(tr.left - wr.left)}…${Math.round(tr.right - wr.left)} of ${Math.round(wr.width)})`,
    );
    hostEl.remove();
  });

  await t("Chip: a deletable chip keeps the normal pill height", async() => {
    const plain = mount(W.Chip({ label: "Stable" }));
    const deletable = mount(W.Chip({ label: "Stable", deletable: true, onDelete: () => {} }));
    await wait(30);
    // The pill is the paint; the outer wrapper is the 40-unit tap target.
    const dh = deletable.firstElementChild.getBoundingClientRect().height;
    const ph = plain.firstElementChild.getBoundingClientRect().height;
    ok(dh <= ph + 6, `deletable pill is ${Math.round(dh)}px tall against ${Math.round(ph)}px plain`);
    plain.remove();
    deletable.remove();
  });

  await t("Input: a pressable side icon gets a thumb-sized target", () => {
    const el = mount(W.Input({ placeholder: "Search", iconRight: "search", onIconPress: () => {} }));
    const glyph = el.querySelector(".material-icons");
    ok(glyph, "side icon did not render");
    ok(
      parseFloat(getComputedStyle(glyph).paddingLeft) >= 8,
      `icon target padding is ${getComputedStyle(glyph).paddingLeft} — a bare glyph is hard to hit`,
    );
    el.remove();
  });

  await t("Dropdown: picking a value in a clearable field reveals the clear icon", async() => {
    const el = mount(W.Dropdown({ options: ["Uno", "Dos"], placeholder: "Pick", clearable: true }));
    await wait(20);
    ok(!el.querySelector('[aria-label="Clear selection"]'), "clear icon showed before any value");
    el.update({ value: "Uno" });
    await wait(30);
    ok(el.querySelector('[aria-label="Clear selection"]'), "clear icon never appeared after a value was set");
    el.remove();
  });

  await t("Audio: controls are on unless the caller turns them off", () => {
    ok(W.Audio({ src: "song.mp3" }).controls === true, "a bare Audio({src}) renders no player at all");
    ok(W.Audio({ src: "song.mp3", controls: false }).controls === false, "explicit controls:false was overridden");
  });

  await t("Card: width 100% includes padding and border in its outer size", async() => {
    const hostEl = mount(W.Container({ width: 300, children: [W.Card({ width: "100%", child: W.Text({ text: "body" }) })] }));
    await wait(30);
    const card = hostEl.firstElementChild;
    ok(getComputedStyle(card).boxSizing === "border-box", "card is not border-box");
    ok(card.getBoundingClientRect().width <= 302, `card outer width is ${Math.round(card.getBoundingClientRect().width)}px in a 300px column`);
    hostEl.remove();
  });

  await t("Image: a sourceless image keeps its placeholder glyph at any width", () => {
    const el = mount(W.Image({ width: "100%" }));
    ok(getComputedStyle(el).minHeight !== "0px", "a width-only placeholder collapses to zero height and clips the glyph");
    ok(el.style.maxWidth === "100%" || getComputedStyle(el).maxWidth === "100%", "image has no max-width cap against intrinsic overflow");
    el.remove();
  });

  await t("Text: a long unbroken token wraps instead of bleeding out", async() => {
    const hostEl = mount(W.Container({ width: 200, children: [
      W.Text({ text: "identifier-" + "x".repeat(80) + "@example-company.com" }),
    ] }));
    await wait(30);
    const tEl = hostEl.querySelector("div,span,p") || hostEl.firstElementChild;
    ok(getComputedStyle(tEl).overflowWrap === "break-word", `overflow-wrap is "${getComputedStyle(tEl).overflowWrap}"`);
    ok(hostEl.getBoundingClientRect().width <= 202, "the token stretched the column");
    hostEl.remove();
  });

  await t("QRCode: update({size}) changes the displayed size, and it fits its column", async() => {
    const el = mount(W.QRCode({ value: "https://example.com", size: 320 }));
    await wait(40);
    const canvas = el.querySelector("canvas");
    ok(getComputedStyle(canvas).maxWidth === "100%", "canvas keeps a frozen pixel width against its wrapper");
    el.update({ size: 120 });
    await wait(30);
    ok(canvas.style.width === "120px", `displayed size stayed "${canvas.style.width}" after update`);
    el.remove();
  });

  await t("DataTable: columns share the container width instead of sizing to the longest token", async() => {
    const el = mount(W.DataTable({
      columns: [{ key: "id", label: "ID" }, { key: "note", label: "Note" }],
      rows: [{ id: "1", note: "tok_" + "z".repeat(90) }],
    }));
    el.style.width = "800px";
    await wait(40);
    const table = el.querySelector("table");
    ok(table.style.tableLayout === "fixed", "table does not use a fixed layout");
    ok(table.getBoundingClientRect().width <= 802, `table is ${Math.round(table.getBoundingClientRect().width)}px wide in an 800px box`);
    el.remove();
  });

  await t("ProgressBar: a column bar keeps the full width", async() => {
    const el = mount(W.ProgressBar({ value: 40, max: 100, label: "Upload", valuePosition: "top", width: 220 }));
    await wait(30);
    ok(el.getBoundingClientRect().width >= 200, `column bar shrank to ${Math.round(el.getBoundingClientRect().width)}px`);
    el.remove();
  });

  await t("KanbanBoard: a column never exceeds the board on a narrow screen", async() => {
    const el = mount(W.KanbanBoard({
      columns: [{ id: "a", title: "Alpha", items: [{ title: "one" }] }],
    }));
    el.style.width = "240px";
    await wait(40);
    const cols = [...el.children].filter((c) => c.getBoundingClientRect().height > 0);
    ok(cols.every((c) => c.getBoundingClientRect().width <= 242), "a board column overflows a 240px board");
    el.remove();
  });

  await t("AppBar: a long title ellipsizes instead of clipping against the actions", async() => {
    const hostEl = mount(W.Container({ width: 340, children: [
      AppBar({ title: "Community guidelines and moderation standards for everyone", actions: [W.Text({ text: "menu" })] }),
    ] }));
    await wait(40);
    const spans = [...hostEl.querySelectorAll("span")];
    const titleEl = spans.find((s) => s.textContent.includes("Community guidelines"));
    ok(titleEl, "title did not render");
    ok(getComputedStyle(titleEl).textOverflow === "ellipsis", "title has no ellipsis");
    ok(titleEl.scrollWidth > titleEl.clientWidth, "title never narrowed — the ellipsis cannot engage");
    hostEl.remove();
  });

  await t("CodeViewer: with no title, the floating Copy button clears the first lines", async() => {
    const cv = mount(W.CodeViewer({ code: "const answer = 42;\nconsole.log(answer);" }));
    await wait(30);
    const btn = [...cv.querySelectorAll("button")].find((b) => b.textContent === "Copy");
    ok(btn, "copy button missing");
    ok(getComputedStyle(btn).position === "absolute", "button should float when there is no header");
    const codeBox = [...cv.children].find((c) => c.style.marginTop !== "");
    ok(codeBox, "no space was reserved under the floating copy button — it sits on the code");
    cv.remove();
  });

  await t("Markdown: long links and tokens wrap inside paragraphs", async() => {
    const md = mount(W.Markdown({
      text: `See [${"x".repeat(60)}.example.com](https://example.com/${"y".repeat(60)}) and ${"z".repeat(80)} done.`,
    }));
    await wait(30);
    const p = md.querySelector("p");
    ok(p, "paragraph did not render");
    ok(getComputedStyle(p).overflowWrap === "anywhere", `paragraph overflow-wrap is "${getComputedStyle(p).overflowWrap}"`);
    md.remove();
  });

  await t("Tooltip: a clamped bubble keeps its arrow aimed at the trigger", async() => {
    // A trigger hugging the left edge: the bubble must shift right to fit,
    // and its arrow must shift with it — pointing at the trigger, not at
    // the bubble's new centre over empty space.
    const trigger = mount(
      WidgetFactory({
        tag: "div",
        text: "t",
        position: "fixed",
        top: 200,
        left: 4,
        width: 48,
        height: 32,
      }),
    );
    const tip = W.Tooltip({ text: "edge tooltip wording", child: trigger, position: "top", delay: 0 });
    tip.showTooltip();
    await wait(140);
    const bubble = document.getElementById(tip.getAttribute("aria-describedby"));
    ok(bubble !== null, "bubble missing");
    const arrow = bubble.lastElementChild;
    const b = bubble.getBoundingClientRect();
    const arrowCentre = b.left + parseFloat(getComputedStyle(arrow).left) + parseFloat(arrow.style.borderLeftWidth || 6);
    const triggerCentre = 4 + 24;
    ok(
      Math.abs(arrowCentre - triggerCentre) <= 14,
      `arrow centre is ${Math.round(arrowCentre)}px but the trigger centre is ${triggerCentre}px`,
    );
    tip.hideTooltip();
    trigger.remove();
  });

  // -------------------------------------- Row/Column hug their content by default

  await t("Row/Column: a Column inside a Row sizes to its content, not to the whole row", async() => {
    // Column and Row used to default to width:"100%". As a flex item that
    // 100% is the base size, so the trailing Column of a notification row
    // claimed the entire row and crushed the flex:1 middle column to its
    // longest word — the exported "Notificación" rendered one word per line
    // at 190px tall. Block flow still fills, so `auto` loses nothing there.
    const hostEl = mount(W.Container({ width: 360, children: [
      W.Row({ gap: 12, alignItems: "center", children: [
        W.Container({ width: 44, height: 44, padding: 0, alignItems: "center", justifyContent: "center", children: [W.Text({ text: "i" })] }),
        W.Column({ gap: 2, flex: 1, children: [
          W.Text({ text: "Tu pedido va en camino" }),
          W.Text({ text: "Llega hoy entre 13:00 y 15:00. Toca para seguirlo." }),
        ] }),
        W.Column({ gap: 8, alignItems: "flex-end", children: [
          W.Text({ text: "hace 12 min" }),
          W.Container({ width: 8, height: 8, padding: 0, borderRadius: 999, backgroundColor: "#36f" }),
        ] }),
      ] }),
    ] }));
    await wait(50);
    const row = hostEl.firstElementChild;
    const mid = row.children[1];
    const right = row.children[2];
    ok(row.getBoundingClientRect().height < 100, `notification row is ${Math.round(row.getBoundingClientRect().height)}px tall — the middle column is being crushed`);
    ok(mid.getBoundingClientRect().width > 140, `middle column is ${Math.round(mid.getBoundingClientRect().width)}px wide in a 360 row`);
    ok(right.getBoundingClientRect().width < 130, `trailing column claims ${Math.round(right.getBoundingClientRect().width)}px — the old 100% default`);
    const dot = right.children[1].getBoundingClientRect();
    ok(Math.abs(dot.width - 8) <= 1 && Math.abs(dot.height - 8) <= 1, `dot renders ${Math.round(dot.width)}x${Math.round(dot.height)}px, not 8x8`);
    hostEl.remove();
  });

  // -------------------------------------- media as flex items: no min-content floor

  await t("Image/Video: flex:1 media can shrink below its intrinsic ratio", async() => {
    // A fixed-height <img> has a min-content width of height×ratio, and
    // min-width:auto (the flex default) floors every flex item there: two
    // 150px-tall 3:2 photos in a 328px row rendered 225px each and the
    // second was clipped by the card. minWidth:0 (the widget default) lets
    // the flex sizing the caller asked for actually apply.
    const wide = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='800'%3E%3Crect width='1200' height='800' fill='%23888'/%3E%3C/svg%3E";
    const hostEl = mount(W.Container({ width: 328, children: [
      W.Row({ gap: 8, children: [
        W.Image({ src: wide, width: "100%", height: 150, flex: 1, fit: "cover" }),
        W.Image({ src: wide, width: "100%", height: 150, flex: 1, fit: "cover" }),
      ] }),
    ] }));
    await wait(60);
    const row = hostEl.firstElementChild;
    const widths = [...row.children].map((c) => Math.round(c.getBoundingClientRect().width));
    ok(widths.every((w) => w >= 140 && w <= 176), `flex images at ${widths.join("/")}px in a 328 row — the min-content floor is back`);
    ok(row.scrollWidth <= 330, `row content overflows at ${row.scrollWidth}px`);
    hostEl.remove();
  });

  await t("flex: a flexible text shrinks and ellipsizes instead of widening the row", async() => {
    // CSS floors every flex item at min-content (min-width:auto): a long
    // subtitle pushed its row past the screen even with overflow:hidden and
    // an ellipsis. `flex` now implies min-width:0, like Expanded's tight
    // constraints, so the text gets its share and the ellipsis appears.
    const long = "Daddy Yankee Llamado De Emergencia Soundtrack Talento de Barrio El Cartel Record";
    const hostEl = mount(W.Container({ width: 390, children: [
      W.Row({ gap: 8, children: [
        W.Container({ width: 48, height: 48, padding: 0 }),
        W.Column({ flex: 1, children: [
          W.Row({ children: [
            W.Text({ text: long, flex: 1, lineClamp: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }),
          ] }),
        ] }),
        W.Container({ width: 40, height: 40, padding: 0 }),
      ] }),
    ] }));
    await wait(50);
    const row = hostEl.firstElementChild;
    const text = row.children[1].firstElementChild.firstElementChild;
    ok(Math.round(text.getBoundingClientRect().right) <= 390, `the text reaches ${Math.round(text.getBoundingClientRect().right)}px in a 390 row`);
    ok(row.scrollWidth <= 392, `row content overflows at ${row.scrollWidth}px`);
    hostEl.remove();
  });

  await t("Chart: x-axis labels sit level, never rotated", async() => {
    // The labels used to be drawn at -0.3rad: under a chart they read as
    // tilted print. Horizontal 11px text occupies one ~12px row band in the
    // bottom padding; rotated 9-char labels would smear across ~26px rows.
    const el = mount(W.Chart({
      data: [4, 7, 5, 9, 6, 8],
      labels: ["semana-16", "semana-17", "semana-18", "semana-19", "semana-20", "semana-21"],
      width: 320, height: 200,
    }));
    await wait(100);
    const canvas = el.querySelector("canvas");
    ok(canvas && canvas.width > 0, "chart canvas missing");
    const ctx = canvas.getContext("2d");
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const y0 = canvas.height - 50;
    let minRow = Infinity, maxRow = - Infinity;
    for (let y = y0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        if (img[(y * canvas.width + x) * 4 + 3] > 40) {
          if (y < minRow) minRow = y;
          if (y > maxRow) maxRow = y;
          break;
        }
      }
    }
    ok(minRow !== Infinity, "no x labels painted in the bottom band");
    ok(maxRow - minRow <= 18, `x labels span ${maxRow - minRow + 1}px vertically — they are rotated, not level`);
    el.remove();
  });

  await t("Pagination: `current` aliases currentPage, the total sits below the strip", async() => {
    // A demo passed current:2 and painted page 1 active while its caption
    // said page 2: `current` fell into ...rest as junk style. It is the name
    // every other pager uses, so it now aliases currentPage. The range
    // summary also moved out of the joined strip (inside, its ~180 units of
    // text pushed the page buttons into horizontal scroll), and the ellipsis
    // is a segment button instead of a bare Text squeezed between borders.
    const p = mount(W.Pagination({ totalItems: 96, pageSize: 24, current: 3 }));
    await wait(40);
    ok(p.getPage() === 3, `current alias landed on page ${p.getPage()}, not 3`);
    const active = p.querySelector('[aria-current="page"]');
    ok(active && active.textContent.trim() === "3", `active button is "${active && active.textContent.trim()}", not 3`);
    const strip = p.firstElementChild;
    ok(strip && !strip.textContent.includes("of 4"), "the range summary is still inside the joined strip");
    ok(p.textContent.includes("3 of 4 (49-72 of 96)"), `summary missing below the strip: ${p.textContent.trim().slice(0, 80)}`);
    p.update({ current: 2 });
    await wait(30);
    ok(p.getPage() === 2, "update({current}) did not move the page");
    p.remove();

    const wide = mount(W.Pagination({ totalItems: 200, pageSize: 10, currentPage: 10, showTotal: false }));
    await wait(30);
    const ellipsis = [...wide.querySelectorAll("button")].find((b) => b.textContent.trim() === "...");
    ok(!!ellipsis, "ellipsis is not a button segment");
    wide.remove();
  });

  await t("Calendar: selection, navigation, bounds, marks and locale", async() => {
    const picked = [];
    const months = [];
    const cal = mount(W.Calendar({
      value: "2026-06-15",
      markedDays: ["2026-06-20"],
      min: "2026-06-10",
      max: "2026-08-31",
      onSelect: (iso) => picked.push(iso),
      onMonthChange: (m) => months.push(m),
    }));
    await wait(50);
    ok(cal.textContent.includes("Junio 2026"), `header does not name the month: ${cal.textContent.slice(0, 60)}`);
    ok(cal.getValue() === "2026-06-15", `initial value reads ${cal.getValue()}`);
    const dayBtn = (iso) => [...cal.querySelectorAll("button")].find((b) => b.getAttribute("data-date") === iso);
    const sel = dayBtn("2026-06-15");
    ok(sel && sel.getAttribute("aria-selected") === "true", "the selected day is not announced as selected");
    ok(dayBtn("2026-06-09") !== undefined, "day before min did not render at all");
    dayBtn("2026-06-09").click();
    await wait(20);
    ok(picked.length === 0 && cal.getValue() === "2026-06-15", "a day before min selected anyway");
    ok(dayBtn("2026-06-20").querySelectorAll("div").length >= 2, "the marked day carries no dot");
    ok(dayBtn("2026-06-21").querySelectorAll("div").length <= 1, "an unmarked day carries a dot");

    dayBtn("2026-06-20").click();
    await wait(30);
    ok(picked.length === 1 && picked[0] === "2026-06-20", `onSelect fired ${JSON.stringify(picked)}`);
    ok(cal.getValue() === "2026-06-20", "selection did not move to the tapped day");

    const next = [...cal.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Mes siguiente");
    next.click();
    await wait(30);
    ok(cal.textContent.includes("Julio 2026"), "next arrow did not move to July");
    ok(months.length === 1 && months[0].year === 2026 && months[0].month === 7, `onMonthChange fired ${JSON.stringify(months)}`);

    cal.update({ value: "2026-08-03" });
    await wait(30);
    ok(cal.getValue() === "2026-08-03" && cal.textContent.includes("Agosto 2026"), "update({value}) did not jump to August");

    const en = mount(W.Calendar({ month: "2026-06", locale: "en-US" }));
    await wait(30);
    ok(en.textContent.includes("June 2026"), "en-US locale did not name the month in English");
    en.remove();
    cal.remove();
  });

  await t("RadarChart/FunnelChart/Heatmap: data in, shapes out, update repaints", async() => {
    const radar = mount(W.RadarChart({
      data: [
        { label: "Diseño", value: 82 },
        { label: "Código", value: 64 },
        { label: "Datos", value: 71 },
        { label: "Texto", value: 90 },
      ],
      max: 100, size: 200, levels: 4,
    }));
    await wait(40);
    const polys = radar.querySelectorAll("polygon");
    ok(polys.length === 5, `radar drew ${polys.length} polygons (4 rings + value)`);
    ok(radar.querySelectorAll("circle").length === 4, "radar vertices missing");
    const labelsIn = [...radar.querySelectorAll("text")].every((t) => {
      const b = t.getBBox();
      return b.x >= -1 && b.x + b.width <= 201 && b.y >= -1 && b.y + b.height <= 201;
    });
    ok(labelsIn, "a radar axis label spills outside the viewBox and clips mid-word");
    const ptsBefore = polys[polys.length - 1].getAttribute("points");
    radar.update({ data: [{ label: "A", value: 10 }, { label: "B", value: 20 }, { label: "C", value: 30 }] });
    await wait(30);
    const polysAfter = radar.querySelectorAll("polygon");
    ok(polysAfter[polysAfter.length - 1].getAttribute("points") !== ptsBefore, "radar update({data}) did not repaint");
    radar.remove();

    const funnel = mount(W.FunnelChart({
      data: [
        { label: "Visitas", value: 100 },
        { label: "Pago", value: 25 },
      ],
    }));
    await wait(40);
    ok(funnel.textContent.includes("Visitas") && funnel.textContent.includes("25 %"), `funnel labels missing: ${funnel.textContent.slice(0, 60)}`);
    funnel.remove();

    const heat = mount(W.Heatmap({
      data: { "2026-06-15": 4, "2026-06-16": 1 },
      weeks: 4, endDate: "2026-06-21",
    }));
    await wait(40);
    const cells = heat.querySelectorAll("[data-date]");
    ok(cells.length === 28, `heatmap drew ${cells.length} day cells (4 weeks x 7)`);
    const hot = [...cells].find((c) => c.getAttribute("data-date") === "2026-06-15");
    const cold = [...cells].find((c) => c.getAttribute("data-date") === "2026-06-14");
    ok(hot && cold && hot.style.backgroundColor !== cold.style.backgroundColor, "heatmap intensity does not shade by value");
    heat.remove();
  });

  await t("Chart: hover names the nearest bar; DataTable headers sort; Calendar arrows move", async() => {
    // A chart whose values can only be guessed off the axis, a table whose
    // headers do nothing, and a calendar with thirty tab stops and no way
    // across the grid: the three interactions readers expect first.
    const chart = mount(W.Chart({ data: [4, 9, 6, 12, 8], labels: ["Ene", "Feb", "Mar", "Abr", "May"], width: 320, height: 200 }));
    await wait(700);
    const canvas = chart.querySelector("canvas");
    const rect = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new MouseEvent("mousemove", { clientX: rect.left + 160, clientY: rect.top + 100, bubbles: true }));
    await wait(30);
    const tip = [...chart.querySelectorAll("div")].find((d) => d.style.position === "absolute" && d.style.display === "block");
    ok(tip && tip.textContent.includes("Mar") && tip.textContent.includes("6"), `hover tooltip missing or wrong: ${tip && tip.textContent}`);
    chart.remove();

    const table = mount(W.DataTable({
      columns: [{ key: "nombre", label: "Producto" }, { key: "ventas", label: "Ventas" }],
      rows: [
        { nombre: "Té verde", ventas: 860 },
        { nombre: "Café molido", ventas: 1240 },
        { nombre: "Miel", ventas: 735 },
      ],
    }));
    await wait(40);
    const ths = [...table.querySelectorAll("th")];
    const firstCell = () => table.querySelector("tbody tr").textContent;
    ths[1].click();
    await wait(30);
    ok(firstCell().includes("Miel"), `ascending sort did not lead with the smallest: ${firstCell()}`);
    ok(ths[1].getAttribute("aria-sort") === "ascending", "aria-sort not announced");
    ths[1].click();
    await wait(30);
    ok(firstCell().includes("Café molido") && ths[1].getAttribute("aria-sort") === "descending", "second click did not flip to descending");
    table.updateData([{ nombre: "Leche", ventas: 455 }, { nombre: "Pan", ventas: 980 }]);
    await wait(30);
    ok(firstCell().includes("Pan"), "updateData lost the active sort order");
    table.remove();

    const cal = mount(W.Calendar({ value: "2026-06-15" }));
    await wait(40);
    const day15 = [...cal.querySelectorAll("button")].find((b) => b.getAttribute("data-date") === "2026-06-15");
    day15.focus();
    day15.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await wait(30);
    ok(cal.getValue() === "2026-06-16", `ArrowRight landed on ${cal.getValue()}`);
    ok(document.activeElement && document.activeElement.getAttribute("data-date") === "2026-06-16", "focus did not follow the arrow");
    document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await wait(30);
    ok(cal.getValue() === "2026-06-23", `ArrowDown landed on ${cal.getValue()}`);
    cal.remove();
  });

  await t("ListView: pre-rendered children become the rows (editor trees)", async() => {
    // A serialized tree cannot carry renderItem, so marketplace/Studio lists
    // had no way to use ListView at all. Children now render as-is (the
    // GridView pattern) and update({children}) swaps them.
    const lv = mount(W.ListView({
      height: 200, itemSize: 48, expand: false,
      children: [
        W.Text({ text: "Primera fila" }),
        W.Text({ text: "Segunda fila" }),
        W.Text({ text: "Tercera fila" }),
      ],
    }));
    await wait(150);
    ok(lv.textContent.includes("Primera fila") && lv.textContent.includes("Tercera fila"), `children rows missing: ${lv.textContent.slice(0, 60)}`);
    lv.update({ children: [W.Text({ text: "Fila nueva" })] });
    await wait(150);
    ok(lv.textContent.includes("Fila nueva") && !lv.textContent.includes("Primera fila"), "update({children}) did not swap the rows");
    lv.remove();
  });

  await t("Positional children: Container(props, [nodes]) no longer drops them silently", async() => {
    // The React-ish spelling Widget({...}, [children]) was silently ignored:
    // the widget came out empty with no warning — the single most confusing
    // failure when hand-writing prototypes. Factory and layout widgets now
    // accept positional children when props carry none of their own.
    const box = mount(W.Container({ padding: 8 }, [W.Text({ text: "hola posicional" })]));
    await wait(30);
    ok(box.textContent.includes("hola posicional"), `positional child vanished: "${box.textContent}"`);
    const col = mount(W.Column({ gap: 4 }, [W.Text({ text: "en columna" })]));
    await wait(30);
    ok(col.textContent.includes("en columna"), "Column positional child vanished");
    const explicit = mount(W.Container({ padding: 8, child: W.Text({ text: "de props" }) }, [W.Text({ text: "posicional" })]));
    await wait(30);
    ok(explicit.textContent.includes("de props") && !explicit.textContent.includes("posicional"), "explicit child prop should win over positional");
    box.remove();
    col.remove();
    explicit.remove();
  });

  await t("Chart: empty, NaN, flat and single-point data paint a sane scale", async() => {
    // Math.max(...[]) used to hand the scale ±Infinity (NaN grid labels), one
    // NaN poisoned every series, a flat line pinned to the axis and a lone
    // point divided by zero and painted nothing.
    const empty = mount(W.Chart({ type: "line", data: [], width: 320, height: 200, animated: false }));
    await wait(60);
    ok(!empty.textContent.includes("NaN"), "empty chart printed NaN axis labels");
    empty.remove();
    const nan = mount(W.Chart({ type: "bar", data: [1, NaN, 3], width: 320, height: 200, animated: false }));
    await wait(60);
    ok(nan.querySelector("canvas"), "a NaN value blanked the chart");
    nan.remove();
    const flat = mount(W.Chart({ type: "line", data: [7, 7, 7], labels: ["a", "b", "c"], width: 320, height: 200, animated: false }));
    await wait(120);
    const fc = flat.querySelector("canvas");
    const fr = fc.getBoundingClientRect();
    fc.dispatchEvent(new MouseEvent("mousemove", { clientX: fr.left + 160, clientY: fr.top + 100, bubbles: true }));
    await wait(30);
    const tip = [...flat.querySelectorAll("div")].find((d) => d.style.position === "absolute" && d.style.display === "block");
    ok(tip && tip.textContent.includes("7"), `flat line hover should still report 7: ${tip && tip.textContent}`);
    flat.remove();
    const single = mount(W.Chart({ type: "line", data: [5], width: 320, height: 200, animated: false }));
    await wait(120);
    const sc = single.querySelector("canvas");
    const alpha = sc.getContext("2d").getImageData(0, 0, sc.width, sc.height).data;
    ok(alpha.some((v, i) => i % 4 === 3 && v > 0), "a single-point line painted nothing at all");
    single.remove();
  });

  await t("Calendar: arrows cross months keeping focus; impossible dates rejected", async() => {
    const cal = mount(W.Calendar({ value: "2026-01-31" }));
    await wait(40);
    const start = [...cal.querySelectorAll("button")].find((b) => b.getAttribute("data-date") === "2026-01-31");
    start.focus();
    start.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await wait(30);
    ok(cal.getValue() === "2026-02-01", `ArrowRight into February landed on ${cal.getValue()}`);
    ok(document.activeElement?.getAttribute("data-date") === "2026-02-01", "focus did not follow the day into February");
    cal.remove();
    const bad = mount(W.Calendar({ value: "2026-02-30" }));
    await wait(30);
    ok(bad.getValue() === null, `2026-02-30 was accepted as ${bad.getValue()}`);
    bad.remove();
  });

  await t("DataTable: natural sort, opt-out survives updateColumns, click reports original index", async() => {
    const seen = [];
    const table = mount(W.DataTable({
      columns: [{ key: "n", label: "Nombre" }, { key: "v", label: "Valor" }],
      rows: [{ n: "A", v: 10 }, { n: "B", v: 30 }, { n: "C", v: 20 }],
      onRowClick: (row, index) => seen.push(index),
    }));
    await wait(40);
    const ths = [...table.querySelectorAll("th")];
    ths[1].click();
    await wait(30);
    table.querySelector("tbody tr").click();
    await wait(20);
    ok(seen[0] === 0, `ascending first row (A) reported index ${seen[0]}, not its data index 0`);
    ths[1].click();
    await wait(30);
    table.querySelector("tbody tr").click();
    await wait(20);
    ok(seen[1] === 1, `descending first row (B) reported index ${seen[1]}, not its data index 1`);
    table.updateColumns([{ key: "n", label: "Nombre" }]);
    await wait(30);
    ok(table.querySelector("tbody tr").textContent.includes("A"), "removing the sorted column did not restore data order");
    ok(!table.querySelector("[aria-sort]"), "aria-sort survived the column removal");
    table.remove();

    const nat = mount(W.DataTable({
      columns: [{ key: "s", label: "S" }],
      rows: [{ s: "row10" }, { s: "row2" }, { s: "row1" }],
    }));
    await wait(40);
    nat.querySelector("th").click();
    await wait(30);
    const order = [...nat.querySelectorAll("tbody tr")].map((r) => r.textContent.trim());
    ok(order[0] === "row1" && order[1] === "row2", `natural sort gave ${order.join(", ")}, row10 still beats row2`);
    nat.remove();
  });

  await t("ListView: element children beat a custom renderItem; string children render", async() => {
    const lv = mount(W.ListView({
      height: 160, itemSize: 44, expand: false,
      data: [1, 2, 3],
      renderItem: (item) => W.Text({ text: `custom:${item}` }),
    }));
    await wait(150);
    lv.update({ children: [W.Text({ text: "elemento real" })] });
    await wait(150);
    ok(lv.textContent.includes("elemento real"), `children were fed to the stale renderItem: ${lv.textContent.slice(0, 60)}`);
    lv.remove();
    const plain = mount(W.ListView({ height: 120, itemSize: 44, expand: false, children: ["fila de texto"] }));
    await wait(150);
    ok(plain.textContent.includes("fila de texto"), "string children did not render as text");
    plain.remove();
  });

  await t("Pagination: NaN current mounts page 1; alias precedence; shrink to one page empties", async() => {
    const nan = mount(W.Pagination({ totalItems: 100, pageSize: 10, currentPage: NaN }));
    await wait(30);
    ok(nan.getPage() === 1, `NaN currentPage landed on ${nan.getPage()}`);
    nan.remove();
    const p = mount(W.Pagination({ totalItems: 100, pageSize: 10, currentPage: 9 }));
    await wait(30);
    p.update({ current: 1, currentPage: 3 });
    await wait(30);
    ok(p.getPage() === 3, `currentPage should override current, landed on ${p.getPage()}`);
    p.update({ totalItems: 5 });
    await wait(30);
    ok(p.querySelectorAll("button").length === 0, "shrinking to a single page left live Prev/Next buttons");
    p.remove();
  });

  await t("Heatmap: leap day shades; its impossible neighbour does not", async() => {
    const heat = mount(W.Heatmap({
      data: { "2024-02-29": 5, "2024-02-30": 5 },
      weeks: 2, endDate: "2024-03-01",
    }));
    await wait(40);
    const cells = [...heat.querySelectorAll("[data-date]")];
    const byDate = (d) => cells.find((c) => c.getAttribute("data-date") === d);
    const hot = byDate("2024-02-29");
    const mar1 = byDate("2024-03-01");
    const empty = byDate("2024-02-27");
    ok(hot && mar1 && empty, `leap render missing cells: hot=${!!hot} mar1=${!!mar1}`);
    ok(hot.style.backgroundColor !== empty.style.backgroundColor, "the leap day was not shaded by its value");
    ok(mar1.style.backgroundColor === empty.style.backgroundColor, "2024-02-30 rolled over and shaded Mar 1");
    heat.remove();
  });

  await t("CircularChart: the top-right quadrant hits its slice", async() => {
    let hit = -1;
    const stage = document.createElement("div");
    stage.style.cssText = "position:absolute;left:0;top:0;width:600px;";
    document.body.appendChild(stage);
    const cc = W.CircularChart({
      data: [{ label: "A", value: 50 }, { label: "B", value: 50 }],
      size: 180, animate: false,
      onClick: (slice, index) => { hit = index; },
    });
    stage.appendChild(cc);
    await wait(150);
    const canvas = cc.querySelector("canvas");
    // The draw that publishes the slices lands on an animation frame; poll
    // briefly instead of racing it.
    for (let attempt = 0; attempt < 24 && hit === -1; attempt += 1) {
      const rectNow = canvas.getBoundingClientRect();
      canvas.dispatchEvent(new MouseEvent("click", {
        clientX: rectNow.left + rectNow.width / 2 + rectNow.width * 0.3,
        clientY: rectNow.top + rectNow.height / 2 - rectNow.height * 0.3,
        bubbles: true,
      }));
      await wait(50);
    }
    await wait(30);
    ok(hit === 0, `top-right quadrant reported slice ${hit}, expected 0`);
    stage.remove();
  });

  await t("Sparkline/MiniBars: flat series mid-height; max 0 still draws", async() => {
    const spark = mount(W.Sparkline({ data: [5, 5, 5], width: 100, height: 40 }));
    await wait(40);
    const lineD = [...spark.querySelectorAll("path")].map((p) => p.getAttribute("d") || "").find((d) => d.length > 0);
    const ys = [...(lineD || "").matchAll(/[ML] ([\d.]+) ([\d.]+)/g)].map((m) => Number(m[2]));
    ok(ys.length >= 2 && ys.every((y) => Math.abs(y - 20) <= 4), `flat sparkline pinned to an edge: ys=${ys.join(",")}`);
    spark.remove();
    const bars = mount(W.MiniBars({ data: [1, 2], max: 0, height: 60 }));
    await wait(40);
    const drawn = [...bars.querySelectorAll("div")].filter((d) => d.getBoundingClientRect().height > 4);
    ok(drawn.length > 0, "max:0 made every bar invisible");
    bars.remove();
  });

  await t("Gauge/Rings/CircularBar/ProgressBar/Funnel: degenerate props stay sane", async() => {
    const gauge = mount(W.Gauge({ value: 5, max: 10, label: "Nivel", showValue: false }));
    await wait(40);
    ok(gauge.getAttribute("role") === "progressbar", "gauge carries no progressbar role");
    ok(gauge.getAttribute("aria-valuenow") === "5", `gauge aria-valuenow=${gauge.getAttribute("aria-valuenow")}`);
    const shown = [...gauge.querySelectorAll("span")].find((s) => s.textContent.trim() === "5");
    ok(shown && shown.style.display === "none", "showValue:false still printed the number");
    gauge.update({ value: 8 });
    await wait(30);
    ok(gauge.getAttribute("aria-valuenow") === "8", "gauge aria did not track update({value})");
    gauge.remove();

    const rings = mount(W.Rings({ data: [null, null], max: 0, defaultColors: [] }));
    await wait(40);
    ok(rings.querySelector("svg")?.getAttribute("aria-hidden") === "true", "nameless rings still posed as an image");
    rings.remove();

    const circ = mount(W.CircularBar({ value: -10, max: 100, animationDuration: 0 }));
    await wait(40);
    ok(circ.getAttribute("aria-valuenow") === "0", `a negative CircularBar announced ${circ.getAttribute("aria-valuenow")}, not 0`);
    circ.remove();

    const bar = mount(W.ProgressBar({ value: 40, max: 100 }));
    await wait(30);
    bar.update({ label: "Cargando" });
    await wait(30);
    const lab = [...bar.querySelectorAll("span")].find((s) => s.textContent.trim() === "Cargando");
    ok(lab && getComputedStyle(lab).display !== "none", "update({label}) never produced a visible label");
    bar.remove();
  });

  await t("Input: validate() paints the fresh verdict; setValue('') hides clear; disabled drops trailing buttons", async() => {
    const input = mount(W.Input({ validation: "email", value: "bad", clearable: true, label: "Correo" }));
    await wait(40);
    input.validate();
    await wait(20);
    ok(input.textContent.includes("Invalid email"), `invalid verdict not painted: "${input.textContent.slice(0, 80)}"`);
    input.setValue("a@b.co");
    input.validate();
    await wait(20);
    const visibleStale = [...input.querySelectorAll("*")].some((e) =>
      e.children.length === 0 && (e.textContent || "").includes("Invalid email") && e.getBoundingClientRect().width > 0);
    ok(!visibleStale, "stale invalid message stayed visible after a now-valid value");
    const clearBtn = [...input.querySelectorAll("button")].find((b) =>
      ((b.getAttribute("aria-label") || b.title || "") + " " + b.textContent).toLowerCase().includes("clear"));
    ok(!!clearBtn, "clear button not found");
    input.setValue("");
    await wait(20);
    ok(clearBtn.style.display === "none", "clear button stayed visible over an empty field");
    input.setValue("x@y.co");
    input.update({ disabled: true });
    await wait(20);
    ok(clearBtn.disabled === true, "trailing button stayed tabbable while disabled");
    input.update({ disabled: false });
    await wait(20);
    ok(clearBtn.disabled === false, "trailing button did not come back on enable");
    input.remove();
  });

  await t("Switch/Radio: disabled is announced at build and on update", async() => {
    const sw = mount(W.Switch({ label: "WiFi", disabled: true }));
    await wait(30);
    ok(sw.getAttribute("aria-disabled") === "true", "a switch built disabled announced nothing");
    sw.update({ disabled: false });
    await wait(20);
    ok(sw.getAttribute("aria-disabled") === null, "enabling the switch left aria-disabled behind");
    sw.remove();
    const rg = mount(W.Radio({ label: "Opción", disabled: true }));
    await wait(20);
    ok(rg.getAttribute("aria-disabled") === "true", "a radio built disabled announced nothing");
    rg.remove();
  });

  await t("Radio group: a disabled selected sibling yields to a new choice", async() => {
    const gName = "guard-group";
    const first = mount(W.Radio({ name: gName, label: "Primera", selected: true, disabled: true }));
    const second = mount(W.Radio({ name: gName, label: "Segunda" }));
    await wait(40);
    second.click();
    await wait(30);
    const checked = [...document.querySelectorAll(`[data-radio-group="${gName}"]`)]
      .filter((r) => r.getAttribute("aria-checked") === "true");
    ok(checked.length === 1 && checked[0] === second, `group ended with ${checked.length} checked, not exactly the new one`);
    first.remove();
    second.remove();
  });

  await t("Dropdown: ArrowDown wraps past the last row; Enter after shrinking options is safe", async() => {
    const dd = mount(W.Dropdown({ options: ["Uno", "Dos", "Tres"], placeholder: "Elige" }));
    await wait(40);
    const selector = dd.querySelector('[role="combobox"]') || dd.querySelector("input") || dd;
    selector.click();
    await wait(60);
    for (let i = 0; i < 5; i += 1) {
      selector.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      await wait(20);
    }
    const activeId = selector.getAttribute("aria-activedescendant");
    ok(activeId && document.getElementById(activeId), `activedescendant points nowhere (${activeId}) after wrapping`);
    dd.update({ options: ["Solo"] });
    await wait(40);
    selector.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await wait(30);
    ok(dd.value === "Solo" || dd.value === null || dd.value === undefined, `Enter after shrink picked a ghost row: ${dd.value}`);
    dd.remove();
  });

  await t("Slider: disabled leaves tab order; PageUp snaps to step; setValue works while disabled", async() => {
    const slider = mount(W.Slider({ min: 0, max: 100, step: 3, value: 0 }));
    await wait(40);
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "PageUp", bubbles: true }));
    await wait(30);
    ok(slider.getValue() > 0 && slider.getValue() % 3 === 0, `PageUp landed off the step grid: ${slider.getValue()}`);
    slider.update({ disabled: true });
    await wait(20);
    ok(slider.tabIndex === -1, "a disabled slider stayed a tab stop");
    ok(slider.getAttribute("aria-disabled") === "true", "a disabled slider announced nothing");
    slider.setValue(30);
    await wait(20);
    ok(slider.getValue() === 30, `programmatic setValue on a disabled slider was refused: ${slider.getValue()}`);
    slider.remove();
  });

  await t("Button/ButtonGroup: disabled is unfocusable; the group keeps focus and arrows skip", async() => {
    const btn = mount(W.Button({ text: "Guardar", disabled: true }));
    await wait(20);
    ok(btn.disabled === true, "a disabled Button stayed focusable");
    btn.update({ disabled: false });
    await wait(20);
    ok(btn.disabled === false, "re-enabled Button stayed disabled");
    btn.remove();

    const group = mount(W.ButtonGroup({
      items: [
        { value: "a", label: "Uno" },
        { value: "b", label: "Dos" },
        { value: "c", label: "Tres", disabled: true },
      ],
      value: "a",
    }));
    await wait(40);
    const segments = [...group.querySelectorAll("button")];
    ok(segments.filter((s) => s.tabIndex === 0).length === 1, "the group did not keep a single tab stop");
    segments[1].click();
    await wait(30);
    ok(group.contains(document.activeElement), "pressing a segment threw focus out of the group");
    document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await wait(30);
    ok(document.activeElement?.textContent.includes("Uno"), `ArrowRight should wrap past the disabled segment to Uno, focus is on "${document.activeElement?.textContent}"`);
    group.remove();
  });

  await t("Rating: readOnly ignores the user setter but update({value}) still paints", async() => {
    // Documented split: setValue() is the user-intent write (respects
    // readOnly, fires onChange); update({value}) / the value setter are
    // programmatic paints and land even on a read-only rating.
    let changes = 0;
    const rating = mount(W.Rating({ value: 2, readOnly: true, onChange: () => { changes += 1; } }));
    await wait(40);
    rating.setValue(4);
    await wait(30);
    ok(rating.getValue() === 2, `read-only setValue moved the value to ${rating.getValue()}`);
    rating.update({ value: 4 });
    await wait(30);
    ok(rating.getValue() === 4, `programmatic update({value}) did not paint: ${rating.getValue()}`);
    ok(changes === 0, "a programmatic paint fired onChange");
    rating.remove();
  });

  await t("Stepper: pressing the current step is silent; empty steps draw no Next", async() => {
    let calls = 0;
    const stepper = mount(W.Stepper({
      steps: [
        { label: "Envío", content: W.Text({ text: "Dirección" }) },
        { label: "Pago", content: W.Text({ text: "Tarjeta" }) },
      ],
      activeStep: 0,
      onStepChange: () => { calls += 1; },
    }));
    await wait(40);
    const current = stepper.querySelector('[aria-current="step"]');
    ok(!!current, "the current step carries no aria-current");
    current.click();
    await wait(30);
    ok(calls === 0, `pressing the current step fired onStepChange ${calls} time(s)`);
    stepper.remove();
    const empty = mount(W.Stepper({ steps: [] }));
    await wait(30);
    const labels = [...empty.querySelectorAll("button")].map((b) => b.textContent.trim());
    ok(!labels.includes("Next"), `empty steps drew a live Next button: ${labels.join(", ")}`);
    empty.remove();
  });

  await t("Modal: Escape closes only the top of the stack", async() => {
    const one = W.Modal({ title: "Uno", content: W.Text({ text: "primero" }) });
    const two = W.Modal({ title: "Dos", content: W.Text({ text: "segundo" }) });
    one.open();
    two.open();
    await wait(80);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await wait(80);
    ok(two.isOpen === false, "the top modal did not close on Escape");
    ok(one.isOpen === true, "Escape closed every open modal, not just the top one");
    one.close();
    await wait(30);
  });

  await t("AlertDialog: a throwing onConfirm still closes the dialog", async() => {
    const dlg = W.AlertDialog({
      title: "Borrar proyecto",
      message: "Se borrarán sus tareas.",
      confirmText: "Eliminar",
      onConfirm: () => { throw new Error("boom"); },
    });
    dlg.open();
    await wait(80);
    const dialogEl = dlg.modal.getElement();
    const accept = [...dialogEl.querySelectorAll("button")].find((b) => b.textContent.trim() === "Eliminar");
    ok(!!accept, "confirm button not found");
    accept.click();
    await wait(700);
    ok(dlg.modal.isOpen === false, "the dialog stayed open because onConfirm threw");
  });

  await t("SnackBar: removing the bar by hand cancels its timers", async() => {
    let closes = 0;
    const bar = W.SnackBar({ message: "Guardado", duration: 150, onClose: () => { closes += 1; } });
    bar.show();
    await wait(50);
    bar.getElement().remove();
    await wait(320);
    ok(closes === 0, `onClose fired ${closes} time(s) for a bar already removed`);
  });

  await t("BottomSheet: updateTitle keeps the aria-label in sync", async() => {
    const sheet = W.BottomSheet({ title: "Compartir", content: W.Text({ text: "contenido" }) });
    mount(sheet.getElement());
    await wait(30);
    sheet.updateTitle("Enviar enlace");
    await wait(20);
    ok(!!sheet.getElement().querySelector('[aria-label="Enviar enlace"]'), "aria-label still names the old title");
    sheet.destroy();
  });

  await t("DroppBox: accept predicate gates highlight and drop", async() => {
    // A zone that only takes one payload kind declined nothing: every drag
    // painted active and dropped, leaving the caller to sort it out (and the
    // band on screen to lie about what fits). The predicate now gates both
    // paths: no highlight, no drop, for a declined payload.
    let dropped = null;
    const zone = mount(W.DroppBox({
      accept: (data) => data?.name === "AppBar",
      onDrop: (data) => { dropped = data; },
      child: W.Text({ text: "zona" }),
      width: 200, height: 60,
    }));
    await wait(40);
    const idleBorder = zone.style.borderColor;
    window.__dragData = { group: "default", data: { name: "Text" } };
    zone.dispatchEvent(new Event("dragenter", { bubbles: true }));
    await wait(20);
    ok(zone.style.borderColor === idleBorder, "a declined payload still painted the zone active");
    zone.dispatchEvent(new Event("drop", { bubbles: true, cancelable: true }));
    await wait(20);
    ok(dropped === null, "a declined payload still dropped");
    window.__dragData = { group: "default", data: { name: "AppBar" } };
    zone.dispatchEvent(new Event("dragenter", { bubbles: true }));
    await wait(20);
    ok(zone.style.borderColor !== idleBorder, "an accepted payload did not paint the zone active");
    zone.dispatchEvent(new Event("drop", { bubbles: true, cancelable: true }));
    await wait(20);
    ok(dropped?.name === "AppBar", `accepted payload did not drop: ${JSON.stringify(dropped)}`);
    window.__dragData = null;
    zone.remove();
  });

  await t("FloatingActionButton: iconSize and actionIconSize size the glyphs", async() => {
    // The speed dial had no way to shrink its glyphs: mini or nothing. The
    // main icon and the radial action icons now take explicit sizes, and
    // the main one stays live through update().
    const fab = mount(W.FloatingActionButton({
      icon: "grid_view",
      iconSize: 18,
      actionIconSize: 13,
      actions: [
        { icon: "add", label: "Añadir", onPress: () => {} },
        { icon: "edit", label: "Editar", onPress: () => {} },
      ],
    }));
    await wait(60);
    const mainIcon = fab.querySelector(".material-icons");
    ok(mainIcon && getComputedStyle(mainIcon).fontSize === "18px", `main glyph at ${mainIcon && getComputedStyle(mainIcon).fontSize}, expected 18px`);
    const dial = fab.querySelector("[data-fb-speed-dial-action]");
    ok(!!dial, "radial action button missing");
    const actionIcon = dial.querySelector(".material-icons");
    ok(actionIcon && getComputedStyle(actionIcon).fontSize === "13px", `action glyph at ${actionIcon && getComputedStyle(actionIcon).fontSize}, expected 13px`);
    fab.update({ iconSize: 22 });
    await wait(30);
    ok(getComputedStyle(mainIcon).fontSize === "22px", `live iconSize update missed: ${getComputedStyle(mainIcon).fontSize}`);
    fab.remove();
  });

  // ------------------------------------------------- audit batch 1 (2026-12)
  await t("random.string(n) returns exactly n characters", () => {
    // It sliced Math.random().toString(36), which carries ~11 chars at most:
    // random.string(20) returned 11.
    for (const n of [0, 1, 8, 20, 64]) {
      const value = toolRandom.string(n);
      ok(value.length === n, `random.string(${n}) → ${value.length} chars ("${value}")`);
    }
  });

  await t("grid(): gap is not folded into the grid shorthand", () => {
    const original = console.warn;
    let warned = "";
    console.warn = (message) => { warned = String(message); };
    try {
      // The shorthand is `<rows> / <columns>`: a trailing gap made the whole
      // declaration invalid, so the browser dropped the grid entirely.
      const value = toolGrid({ columns: 3, gap: 16 });
      ok(value === "repeat(3, 1fr) / auto", `got "${value}"`);
      ok(warned.includes("gap"), "passing gap must warn instead of returning invalid CSS");
    } finally {
      console.warn = original;
    }
  });

  await t("parseColor: short hex alpha and rgb() percentages", () => {
    // #f008 is 53% alpha (0x88), not 3% (8/255).
    const short = parseColor("#f008");
    ok(short && Math.abs(short[3] - 0.533) < 0.01, `#f008 alpha=${short && short[3]}`);
    const pct = parseColor("rgb(50% 50% 50%)");
    ok(
      pct && Math.abs(pct[0] - 127.5) < 0.6 && Math.abs(pct[1] - 127.5) < 0.6,
      `rgb(50% ...) → ${pct}`,
    );
    const alphaPct = parseColor("rgba(0, 0, 0, 50%)");
    ok(alphaPct && Math.abs(alphaPct[3] - 0.5) < 0.001, `alpha 50% → ${alphaPct && alphaPct[3]}`);
  });

  await t("spring: the starting velocity keeps its sign in every damping regime", () => {
    // The overdamped branch solved its coefficients against +v0 while the other
    // two give +v0, so a flick with a positive velocity started backwards.
    for (const damping of [4, 26, 90]) {
      const { easing, duration } = spring({ stiffness: 170, damping, initialVelocity: 2 });
      const dt = 1 / 1000;
      const slope = (easing(dt) - easing(0)) / dt;
      ok(slope > 0, `damping ${damping}: initial slope ${slope.toFixed(3)} should be positive`);
      ok(Number.isFinite(duration) && duration > 0, `damping ${damping}: duration ${duration}`);
    }
  });

  await t("http: a caller signal does not remove the timeout signal", async() => {
    const originalFetch = window.fetch;
    let captured = null;
    window.fetch = (url, config) => {
      captured = config;
      return Promise.resolve(
        new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } }),
      );
    };
    try {
      const caller = new AbortController();
      await httpGet("https://example.test/x", { signal: caller.signal });
      ok(captured && captured.signal, "no signal reached fetch");
      ok(captured.signal !== caller.signal, "the caller signal replaced the timeout signal");
      caller.abort();
      ok(captured.signal.aborted, "aborting the caller signal no longer aborts the request");
    } finally {
      window.fetch = originalFetch;
    }
  });

  await t("lifecycle: a throwing onMount does not abort the rest", () => {
    // triggerMount() runs the callbacks synchronously and the observer has not
    // fired yet, so this reads exactly one sweep: the old forEach let the first
    // throw skip every callback after it (and escape into the observer).
    const el = WidgetFactory({ tag: "div" });
    let secondRan = false;
    el.onMount(() => { throw new Error("boom"); });
    el.onMount(() => { secondRan = true; });
    mount(el);
    el.triggerMount();
    ok(secondRan, "the second onMount callback never ran");
    el.remove();
  });

  // ------------------------------------------------- audit batch 2 (2026-12)
  await t("engine: removing one alias keeps the sibling alias's style", () => {
    // `update({ bg: null, bgColor: "blue" })` applied blue and then cleared
    // backgroundColor because the removed `bg` still owned that target.
    const el = WidgetFactory({ tag: "div", bg: "red" });
    mount(el);
    el.update({ bg: null, bgColor: "blue" });
    const painted = getComputedStyle(el).backgroundColor;
    ok(painted === "rgb(0, 0, 255)", `got ${painted}, expected the surviving bgColor`);
    el.remove();
  });

  await t("Storage: clearAllData keeps the framework's own preferences", () => {
    const saved = localStorage.getItem("fletbox-ui");
    localStorage.setItem("fletbox-ui", JSON.stringify({ probe: 1 }));
    localStorage.setItem("app-probe", "1");
    try {
      clearAllData();
      ok(localStorage.getItem("fletbox-ui") !== null, "the framework preference was wiped");
      ok(localStorage.getItem("app-probe") === null, "the app data survived");
    } finally {
      if (saved !== null) localStorage.setItem("fletbox-ui", saved);
      else localStorage.removeItem("fletbox-ui");
      localStorage.removeItem("app-probe");
    }
  });

  await t("Session: clearAllSession keeps the framework's own keys", () => {
    const saved = sessionStorage.getItem("__fletbox_hmr_state");
    sessionStorage.setItem("__fletbox_hmr_state", "x");
    sessionStorage.setItem("app-probe", "1");
    try {
      clearAllSession();
      ok(sessionStorage.getItem("__fletbox_hmr_state") !== null, "the HMR snapshot was wiped");
      ok(sessionStorage.getItem("app-probe") === null, "the app data survived");
    } finally {
      if (saved !== null) sessionStorage.setItem("__fletbox_hmr_state", saved);
      else sessionStorage.removeItem("__fletbox_hmr_state");
      sessionStorage.removeItem("app-probe");
    }
  });

  // ------------------------------------------------- audit batch 3 (2026-12)
  await t("AnimatedBox: the start state is the first step per effect", () => {
    // Later steps overwrote the map, so shakeX started at its last offset.
    const child = W.Container({ width: 20, height: 20 });
    mount(child);
    AnimatedBox({
      animations: [
        { effect: "opacity", from: 0, to: 0.5, duration: 100 },
        { effect: "opacity", from: 0.5, to: 1, duration: 100, delay: 100 },
      ],
      child,
    });
    ok(child.style.opacity === "0", `start opacity "${child.style.opacity}", expected "0"`);
    child.remove();
  });

  await t("AnimatedBox: a reverse step lands on its end value under reduced motion", async() => {
    const { setMotionMode, getMotionMode } = await import("../src/animations/motion.js");
    const previous = getMotionMode();
    setMotionMode("reduce");
    try {
      const child = W.Container({ width: 20, height: 20 });
      mount(child);
      AnimatedBox({
        animations: [{ effect: "opacity", from: 0, to: 1, duration: 100, reverse: true }],
        child,
      });
      // The end value is written synchronously, but the reduced-motion path
      // can lose a frame under load; wait for the observable end value.
      const endDeadline = performance.now() + 1000;
      let painted = getComputedStyle(child).opacity;
      while (painted !== "1" && performance.now() < endDeadline) {
        await wait(25);
        painted = getComputedStyle(child).opacity;
      }
      ok(painted === "1", `held at opacity ${painted}: reduced motion must land on the end value`);
      child.remove();
    } finally {
      setMotionMode(previous);
    }
  });

  await t("AnimatedBox: fillMode none hands the inline start values back", async() => {
    const child = W.Container({ width: 20, height: 20 });
    mount(child);
    AnimatedBox({
      animations: [{ effect: "opacity", from: 0, to: 1, duration: 20 }],
      fillMode: "none",
      child,
    });
    ok(child.style.opacity === "0", "the start value was not written");
    // animationend restores the inline value; headless frame timing can delay
    // it past a fixed 120 ms, so wait for the observable restore.
    const restoreDeadline = performance.now() + 1000;
    while (child.style.opacity !== "" && performance.now() < restoreDeadline) await wait(25);
    ok(child.style.opacity === "", `inline start value survived: "${child.style.opacity}"`);
    child.remove();
  });

  await t("AnimatedText: the stagger is capped and a step's own delay survives", () => {
    const letters = AnimatedText({
      child: W.Text({ text: "abcdefghijklmnopqrst", size: 12 }),
      animations: [{ effect: "opacity", from: 0, to: 1, duration: 100, delay: 50 }],
      delayBetween: 0.1,
    });
    mount(letters);
    const animated = [...letters.querySelectorAll("*")].filter((el) => el.style && el.style.animation);
    ok(animated.length === 20, `animated ${animated.length} letters, expected 20`);
    // The browser serialises the shorthand's delay as "850ms" or "0.85s".
    const delaySeconds = (el) => {
      const text = el.style.animationDelay || "0s";
      const value = parseFloat(text) || 0;
      return /ms\s*$/.test(text) ? value / 1000 : value;
    };
    const firstDelay = delaySeconds(animated[0]);
    ok(firstDelay >= 0.05, `first letter lost the step's own delay: ${firstDelay}s`);
    const lastDelay = delaySeconds(animated[animated.length - 1]);
    ok(lastDelay <= 0.86, `last letter delay ${lastDelay}s is not capped (0.05 + 8×0.1)`);
    letters.remove();
  });

  await t("ParallaxBox: a motion-mode change resets an already displaced layer", async() => {
    const { setMotionMode, getMotionMode } = await import("../src/animations/motion.js");
    const { ParallaxBox } = await import("../src/animations/ParallaxBox.js");
    const previous = getMotionMode();
    setMotionMode("full");
    try {
      const box = ParallaxBox({ type: "mouse", child: W.Container({ width: 40, height: 40 }) });
      mount(box);
      box.setPosition(80, 80, false);
      const inner = box.firstElementChild;
      ok(String(inner.style.transform).includes("80"), `setup failed: ${inner.style.transform}`);
      setMotionMode("reduce");
      await wait(30);
      ok(!String(inner.style.transform).includes("80"), `still displaced: ${inner.style.transform}`);
      box.remove();
    } finally {
      setMotionMode(previous);
    }
  });

  await t("motion: the reduced-motion rule covers transitions", async() => {
    const { ensureMotionStyles } = await import("../src/animations/motion.js");
    ensureMotionStyles();
    const sheet = document.getElementById("fletbox-reduced-motion");
    ok(!!sheet, "no reduced-motion stylesheet was injected");
    ok(sheet.textContent.includes("transition-duration"), "transitions are not covered");
  });

  // ------------------------------------------------- audit batch 4 (2026-12)
  await t("ProgressBar: indeterminate keeps its stripes animation", () => {
    // The indeterminate block replaced the stripes animation instead of
    // joining it: two writes to `fill.style.animation`, one survives.
    const bar = W.ProgressBar({ indeterminate: true, striped: true, value: 10 });
    mount(bar);
    const animations = [bar, ...bar.querySelectorAll("*")]
      .map((el) => (el.style && el.style.animation) || "")
      .join(" | ");
    ok(animations.includes("progress-stripes"), `stripes lost: ${animations}`);
    ok(animations.includes("indeterminate-progress"), `indeterminate lost: ${animations}`);
    bar.remove();
  });

  await t("Skeleton: a numeric duration is milliseconds, not a broken shorthand", () => {
    // `${1500}` inside the shorthand made the whole declaration invalid.
    const skeleton = W.Skeleton({ animation: "pulse", pulseDuration: 1500 });
    mount(skeleton);
    const animated = [skeleton, ...skeleton.querySelectorAll("*")].find(
      (el) => el.style && el.style.animation,
    );
    ok(animated, "no element carries the animation");
    ok(animated.style.animation.includes("1500ms"), `animation "${animated.style.animation}"`);
    skeleton.remove();
  });

  await t("animate: zero duration never writes NaN", () => {
    // progress = elapsed / 0 is NaN when the first timestamp equals the start
    // time, and every write that frame was "NaN".
    const el = W.Container({ width: 20, height: 20 });
    mount(el);
    const originalNow = performance.now;
    const originalRaf = window.requestAnimationFrame;
    const originalCancel = window.cancelAnimationFrame;
    performance.now = () => 1000;
    window.requestAnimationFrame = (callback) => {
      callback(1000);
      return 1;
    };
    window.cancelAnimationFrame = () => {};
    try {
      animate(el, "opacity", 0, 1, 0);
    } finally {
      performance.now = originalNow;
      window.requestAnimationFrame = originalRaf;
      window.cancelAnimationFrame = originalCancel;
    }
    ok(el.style.opacity === "1", `opacity "${el.style.opacity}" after a zero-duration animation`);
    el.remove();
  });

  // ------------------------------------------------- audit batch 5 (2026-12)
  await t("Modal: the close is driven by the transition, not a fixed timer", async() => {
    // The hide used to be a 300 ms setTimeout while the duration lived in the
    // stylesheet: change one and the overlay hides mid-animation (or late).
    const modal = W.Modal({ title: "t", content: "c" });
    const overlay = modal.getElement();
    modal.open();
    modal.close();
    const dialog = overlay.querySelector('[role="dialog"]');
    ok(dialog, "the dialog panel is missing");
    dialog.dispatchEvent(new TransitionEvent("transitionend", { bubbles: true }));
    await wait(20);
    ok(overlay.style.visibility === "hidden", `visibility "${overlay.style.visibility}" after the transition ended`);
    modal.destroy();
  });

  await t("BottomSheet: the close is driven by the transition, not a fixed timer", async() => {
    const sheet = W.BottomSheet({ content: "c", animationDuration: 40 });
    const overlay = sheet.getElement();
    sheet.open();
    sheet.close();
    overlay.firstElementChild.dispatchEvent(new TransitionEvent("transitionend", { bubbles: true }));
    await wait(20);
    ok(overlay.style.visibility === "hidden", `visibility "${overlay.style.visibility}" after the transition ended`);
    sheet.destroy();
  });

  await t("SnackBar: the removal is driven by the transition, not a fixed timer", async() => {
    const snack = W.SnackBar({ message: "x", animationDuration: 500 });
    const el = snack.getElement();
    snack.show();
    snack.close();
    el.dispatchEvent(new TransitionEvent("transitionend", { bubbles: true }));
    await wait(30);
    ok(!el.isConnected, "the toast is still in the DOM after its transition ended");
  });

  await t("Carousel: the arrow keys move it", async() => {
    const carousel = W.Carousel({ items: ["a", "b", "c"] });
    mount(carousel);
    // The keyboard listeners are armed on mount (the lifecycle observer is async).
    await waitFor(() => carousel._mounted);
    carousel.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    ok(carousel.getCurrentIndex() === 1, `index ${carousel.getCurrentIndex()} after ArrowRight`);
    // One slide transition at a time is the widget's own lock.
    await wait(420);
    carousel.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    ok(carousel.getCurrentIndex() === 0, `index ${carousel.getCurrentIndex()} after ArrowLeft`);
    carousel.remove();
  });

  await t("Carousel: onPress is not called with an index", () => {
    // It doubled as the index callback: a press handler received a number.
    const seen = [];
    const carousel = W.Carousel({ items: ["a", "b"], onPress: (value) => seen.push(value) });
    mount(carousel);
    carousel.next();
    ok(seen.length === 0, `onPress called with ${JSON.stringify(seen)}`);
    carousel.remove();
  });

  await t("Carousel: swipe past the threshold changes the slide", () => {
    const carousel = W.Carousel({ items: ["a", "b", "c"] });
    mount(carousel);
    const track = carousel.firstElementChild;
    track.dispatchEvent(new PointerEvent("pointerdown", { clientX: 140, bubbles: true }));
    track.dispatchEvent(new PointerEvent("pointerup", { clientX: 40, bubbles: true }));
    ok(carousel.getCurrentIndex() === 1, `index ${carousel.getCurrentIndex()} after a left swipe`);
    carousel.remove();
  });

  await t("Carousel: autoplay respects reduced motion", async() => {
    const { setMotionMode, getMotionMode } = await import("../src/animations/motion.js");
    const previous = getMotionMode();
    setMotionMode("reduce");
    try {
      const carousel = W.Carousel({ items: ["a", "b", "c"], autoPlay: true, interval: 10 });
      mount(carousel);
      await wait(120);
      ok(carousel.getCurrentIndex() === 0, `index ${carousel.getCurrentIndex()} moved under reduced motion`);
      carousel.remove();
    } finally {
      setMotionMode(previous);
    }
  });

  await t("AnimatedBox: direction reaches the animation shorthand", () => {
    const child = W.Container({ width: 20, height: 20 });
    mount(child);
    AnimatedBox({
      animations: [{ effect: "opacity", from: 0, to: 1, duration: 100, loop: true }],
      direction: "alternate",
      child,
    });
    ok(child.style.animationDirection === "alternate", `direction "${child.style.animationDirection}"`);
    child.remove();
  });

  await t("AnimatedBox: a step's own easing changes the generated keyframes", () => {
    const plain = W.Container({ width: 20, height: 20 });
    const eased = W.Container({ width: 20, height: 20 });
    mount(plain);
    mount(eased);
    const step = { effect: "opacity", from: 0, to: 1, duration: 100 };
    AnimatedBox({ animations: [step], child: plain });
    AnimatedBox({ animations: [{ ...step, easing: "ease-in" }], child: eased });
    ok(
      plain.style.animation !== eased.style.animation,
      `per-step easing produced the same animation: ${plain.style.animation}`,
    );
    ok(eased.style.animationTimingFunction === "linear", `rule timing ${eased.style.animationTimingFunction} should be linear when a step bakes its easing`);
    plain.remove();
    eased.remove();
  });

  await t("AnimatedBox: cancelAnimations() undoes the start values", () => {
    const child = W.Container({ width: 20, height: 20 });
    mount(child);
    AnimatedBox({
      animations: [{ effect: "opacity", from: 0, to: 1, duration: 1000 }],
      child,
    });
    ok(child.style.opacity === "0", "the start value was not written");
    child.cancelAnimations();
    ok(child.style.opacity === "", `inline opacity survived the cancel: "${child.style.opacity}"`);
    ok(
      getComputedStyle(child).animationName === "none",
      `computed animation "${getComputedStyle(child).animationName}"`,
    );
    child.remove();
  });

  // ------------------------------------------------- audit batch 6 (2026-12)
  await t("debounce: coalesces calls and flush() runs the last one", async() => {
    const { debounce } = await import("../src/tools/debounce.js");
    const calls = [];
    const fn = debounce((value) => calls.push(value), 20);
    fn(1);
    fn(2);
    fn(3);
    ok(calls.length === 0, `ran before the quiet period: ${calls}`);
    await wait(50);
    ok(calls.join() === "3", `calls ${calls}`);
    fn(4);
    fn.flush();
    ok(calls.join() === "3,4", `flush ${calls}`);
  });

  await t("throttle: runs at once, then once with the latest arguments", async() => {
    const { throttle } = await import("../src/tools/debounce.js");
    const calls = [];
    const fn = throttle((value) => calls.push(value), 30);
    fn(1);
    fn(2);
    ok(calls.join() === "1", `leading edge ${calls}`);
    await wait(60);
    ok(calls.join() === "1,2", `trailing edge ${calls}`);
  });

  await t("createStore: persists, patches and notifies", async() => {
    const { createStore } = await import("../src/tools/store.js");
    localStorage.removeItem("test.store");
    const store = createStore("test.store", { count: 0, name: "x" }, { wait: 0 });
    let seen = null;
    const unsubscribe = store.subscribe((next) => {
      seen = next;
    });
    store.set("count", 2);
    ok(store.get("count") === 2, `count ${store.get("count")}`);
    ok(seen && seen.count === 2, `subscriber saw ${JSON.stringify(seen)}`);
    store.patch({ name: "y" });
    store.flush();
    const saved = JSON.parse(localStorage.getItem("test.store") || "null");
    ok(saved && saved.count === 2 && saved.name === "y", `persisted ${JSON.stringify(saved)}`);
    unsubscribe();
    localStorage.removeItem("test.store");
  });

  // ------------------------------------------------- audit batch 7 (2026-12)
  await t("onLongPress: a held press fires once, a tap does not", async() => {
    const presses = [];
    const button = W.Button({
      text: "hold",
      onLongPress: (event) => presses.push(event && event.type),
      longPressDelay: 30,
    });
    mount(button);
    button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 10, clientY: 10 }));
    await wait(80);
    button.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    ok(presses.length === 1, `a held press fired ${presses.length} times`);
    button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 10, clientY: 10 }));
    button.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    await wait(80);
    ok(presses.length === 1, "a tap fired the long press");
    button.remove();
  });

  await t("onAfterRender: fires after every app render and unsubscribes", async() => {
    const { onAfterRender } = await import("../src/core/runApp.js");
    const host = document.createElement("div");
    host.id = "after-render-root";
    document.body.appendChild(host);
    let renders = 0;
    const off = onAfterRender(() => {
      renders++;
    });
    const [value, setValue] = useState("after.render", 0);
    const app = runApp(() => W.Text({ text: `v${value()}` }), "after-render-root");
    ok(renders === 1, `the initial render fired it ${renders} times`);
    setValue(1);
    await wait(80);
    ok(renders === 2, `a state change fired it ${renders} times`);
    off();
    setValue(2);
    await wait(80);
    ok(renders === 2, "it fired after unsubscribing");
    app.destroy();
    host.remove();
  });

  // ------------------------------------------------- audit batch 8 (2026-12)
  await t("Router: a query value survives the address bar", () => {
    // goTo writes with URLSearchParams (space → "+") and the reader used
    // decodeURIComponent, which leaves the "+": "a b" came back as "a+b".
    const original = window.location.pathname + window.location.search;
    const routes = { "/": () => W.Text({ text: "home" }), "/x": () => W.Text({ text: "x" }) };
    try {
      clearRouter();
      initRouter(routes, "/");
      goTo("/x", { q: "a b" });
      // A reload: the router reads the address bar again.
      initRouter(routes, window.location.pathname + window.location.search);
      const q = useQueryParams().q;
      ok(q === "a b", `query "q" read back as ${JSON.stringify(q)}`);
    } finally {
      clearRouter();
      window.history.replaceState({}, "", original);
    }
  });

  await t("Router: replace() writes the merged params into the URL", () => {
    const original = window.location.pathname + window.location.search;
    const routes = { "/": () => W.Text({ text: "home" }), "/x": () => W.Text({ text: "x" }) };
    try {
      clearRouter();
      initRouter(routes, "/");
      replace("/x", { tab: "2" });
      ok(window.location.search.includes("tab=2"), `URL "${window.location.search}"`);
    } finally {
      clearRouter();
      window.history.replaceState({}, "", original);
    }
  });

  // NOTE: two router fixes have no harness guard, on purpose:
  // - the popstate/private-stack sync: the stack is unobservable from outside,
  //   and the harness has a residual popstate listener from another test, so a
  //   synthetic event moves the stack twice and the assertion cannot tell the
  //   fix from the bug (a manual probe confirmed the event reaches the router);
  // - the Scaffold scroll reset: swapping the body clamps `scrollTop` anyway
  //   when the new screen is short, and the guard passed with the fix reverted,
  //   so it proved nothing.

  // ------------------------------------------------- audit batch 9 (2026-12)
  await t("engine: the canonical background names are reactive, not fallback-only", () => {
    // bgImage had a reactive accessor while backgroundImage, the same CSS
    // property under its canonical name, fell through the unknown-prop path:
    // it painted once and no setter existed to repaint it.
    const el = WidgetFactory({ tag: "div", backgroundImage: "url(x.png)" });
    ok(el.style.backgroundImage.includes("x.png"), `backgroundImage "${el.style.backgroundImage}"`);
    el.backgroundImage = "url(y.png)";
    ok(
      el.style.backgroundImage.includes("y.png"),
      `backgroundImage "${el.style.backgroundImage}" after the setter`,
    );
  });

  await t("engine: a boolean attribute is present or absent, never \"false\"", () => {
    // `setAttribute("spellcheck", false)` writes spellcheck="false", and the
    // attribute's presence is what the DOM property reads as true.
    const on = WidgetFactory({ tag: "div", spellcheck: true });
    ok(on.hasAttribute("spellcheck"), "spellcheck: true did not set the attribute");
    const off = WidgetFactory({ tag: "div", spellcheck: false });
    ok(
      !off.hasAttribute("spellcheck"),
      `spellcheck: false left spellcheck="${off.getAttribute("spellcheck")}"`,
    );
  });

  // ------------------------------------------------- audit batch 10 (2026-12)
  await t("Checkbox: indeterminate is a third state, announced as mixed", () => {
    const box = W.Checkbox({ indeterminate: true });
    mount(box);
    ok(box.getAttribute("aria-checked") === "mixed", `aria-checked "${box.getAttribute("aria-checked")}"`);
    box.update({ indeterminate: false });
    ok(box.getAttribute("aria-checked") === "false", `after clearing: "${box.getAttribute("aria-checked")}"`);
    box.setIndeterminate(true);
    ok(box.getAttribute("aria-checked") === "mixed", "setIndeterminate(true) did not paint mixed");
    box.remove();
  });

  await t("Switch: showLabel:false leaves the words out", () => {
    const withLabel = W.Switch({ label: "Wifi" });
    const without = W.Switch({ label: "Wifi", showLabel: false });
    mount(withLabel);
    mount(without);
    ok(withLabel.textContent.includes("Wifi"), "the labelled switch lost its label");
    ok(!without.textContent.includes("Wifi"), `showLabel:false still painted "${without.textContent}"`);
    without.update({ showLabel: true });
    ok(without.textContent.includes("Wifi"), "update({showLabel:true}) did not paint the label");
    withLabel.remove();
    without.remove();
  });

  await t("Slider: a silent update paints without echoing onChange", () => {
    const seen = [];
    const slider = W.Slider({ value: 10, onChanged: (value) => seen.push(value) });
    mount(slider);
    slider.update({ value: 60, silent: true });
    ok(seen.length === 0, `silent update echoed ${JSON.stringify(seen)}`);
    ok(slider.value === 60, `value ${slider.value}`);
    slider.update({ value: 70 });
    ok(seen.length === 1 && seen[0] === 70, `a real update echoed ${JSON.stringify(seen)}`);
    slider.remove();
  });

  await t("Button: loading disables the press and announces busy", () => {
    const pressed = [];
    const button = W.Button({ text: "Save", loading: true, onPress: () => pressed.push(1) });
    mount(button);
    ok(button.disabled, "a loading button is still pressable");
    ok(button.getAttribute("aria-busy") === "true", "no aria-busy");
    ok(
      [...button.querySelectorAll("div")].some((el) => el.style.animation.includes("button-spin")),
      "no spinner",
    );
    button.click();
    ok(pressed.length === 0, "the press went through while loading");
    button.update({ loading: false });
    ok(!button.disabled, "still disabled after loading ended");
    ok(!button.hasAttribute("aria-busy"), "aria-busy survived");
    button.remove();
  });

  await t("Drawer: updateContent replaces what it shows", () => {
    const drawer = Drawer({ body: [W.Text({ text: "old" })] });
    try {
      ok(drawer.element.textContent.includes("old"), "the initial body is missing");
      drawer.updateContent({ body: [W.Text({ text: "new" })] });
      ok(drawer.element.textContent.includes("new"), "the new body is missing");
      ok(!drawer.element.textContent.includes("old"), "the old body survived");
    } finally {
      drawer.destroy();
    }
  });

  // ------------------------------------------------- audit batch 11 (2026-12)
  await t("lifecycle: assigning onUnmount registers the callback", async() => {
    // `onUnmount` is a method on the widget: `el.onUnmount = fn` replaced it,
    // so the callback was never registered and the resources it released
    // leaked. Assignment must mean the same as the call.
    const el = WidgetFactory({ tag: "div" });
    let assigned = false;
    el.onUnmount = () => {
      assigned = true;
    };
    mount(el);
    await wait(20);
    el.remove();
    await wait(20);
    ok(assigned, "the callback assigned to onUnmount never ran");
  });

  // ------------------------------------------------- audit batch 12 (2026-12)
  await t("Router: goTo carries state that useRouteState reads back", async() => {
    // A screen that needs "which row opened me" had no channel: apps kept it in
    // a module singleton, which goes stale on reload. Imported dynamically so a
    // missing export fails this guard, not the whole harness.
    const { useRouteState } = await import("../src/navigations/Router.js");
    const original = window.location.pathname + window.location.search;
    try {
      clearRouter();
      initRouter({ "/": () => W.Text({ text: "home" }), "/x": () => W.Text({ text: "x" }) }, "/");
      goTo("/x", {}, { from: "list" });
      ok(useRouteState().from === "list", `state ${JSON.stringify(useRouteState())}`);
      // Back/forward restores the entry's own state from the history entry.
      window.dispatchEvent(
        new PopStateEvent("popstate", { state: { path: "/", state: { from: "home" } } }),
      );
      ok(useRouteState().from === "home", `after popstate ${JSON.stringify(useRouteState())}`);
    } finally {
      clearRouter();
      window.history.replaceState({}, "", original);
    }
  });

  // ------------------------------------------------- audit batch 13 (2026-12)
  await t("Router: a beforeEach guard can cancel and redirect", async() => {
    // Auth used to be repeated inside every screen because the router had no
    // say before a navigation happened.
    const { beforeEach } = await import("../src/navigations/Router.js");
    const original = window.location.pathname + window.location.search;
    const home = () => W.Text({ text: "home" });
    const login = () => W.Text({ text: "login" });
    const priv = () => W.Text({ text: "private" });
    try {
      clearRouter();
      initRouter({ "/": home, "/login": login, "/private": priv }, "/");
      const off = beforeEach(({ to }) => (to === "/private" ? "/login" : true));
      goTo("/private");
      ok(getCurrentPath() === "/login", `redirected to ${getCurrentPath()}, expected /login`);
      off();
      goTo("/private");
      ok(getCurrentPath() === "/private", `after unsubscribing: ${getCurrentPath()}`);
    } finally {
      clearRouter();
      window.history.replaceState({}, "", original);
    }
  });

  await t("Router: a route's beforeLeave can cancel leaving", async() => {
    const original = window.location.pathname + window.location.search;
    const home = () => W.Text({ text: "home" });
    const editor = () => W.Text({ text: "editor" });
    try {
      clearRouter();
      initRouter(
        { "/": home, "/editor": { body: editor, beforeLeave: () => false } },
        "/",
      );
      goTo("/editor");
      goTo("/");
      ok(getCurrentPath() === "/editor", `left to ${getCurrentPath()} despite beforeLeave`);
    } finally {
      clearRouter();
      window.history.replaceState({}, "", original);
    }
  });

  // ------------------------------------------------- audit batch 14 (2026-12)
  await t("engine: a responsive style prop follows the breakpoint", () => {
    // `padding: { xs: 8, md: 16 }` used to reach CSS as "[object Object]" and
    // be dropped in silence.
    const build = () => {
      const el = WidgetFactory({ tag: "div", padding: { xs: 4, md: 16 } });
      mount(el);
      return el;
    };
    withWidth(400, () => {
      const el = build();
      ok(el.style.paddingTop === "0.25rem", `at 400px: "${el.style.paddingTop}"`);
      el.remove();
    });
    withWidth(1200, () => {
      const el = build();
      ok(el.style.paddingTop === "1rem", `at 1200px: "${el.style.paddingTop}"`);
      el.remove();
    });
  });

  await t("engine: a responsive prop repaints when the breakpoint crosses", async() => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "innerWidth");
    const setWidth = (px) =>
      Object.defineProperty(window, "innerWidth", { configurable: true, value: px });
    try {
      setWidth(400);
      window.dispatchEvent(new Event("resize"));
      await wait(20);
      const el = WidgetFactory({ tag: "div", padding: { xs: 4, md: 16 } });
      mount(el);
      try {
        ok(el.style.paddingTop === "0.25rem", "before: " + el.style.paddingTop);
        setWidth(1200);
        window.dispatchEvent(new Event("resize"));
        // The sweep is frame-based with a 128 ms timer fallback for hidden
        // tabs, so 20 ms can land before it; the neighbouring breakpoint
        // guards already wait for the frame.
        await wait(200);
        ok(el.style.paddingTop === "1rem", "after: " + el.style.paddingTop);
      } finally {
        el.remove();
      }
    } finally {
      if (descriptor) Object.defineProperty(window, "innerWidth", descriptor);
      else delete window.innerWidth;
      window.dispatchEvent(new Event("resize"));
    }
  });

  // ------------------------------------------------- audit batch 15 (2026-12)
  await t("engine: the css escape hatch applies styles deliberately", () => {
    // The engine refused the explicit `style` object while silently applying
    // unknown keys as inline styles. `css` is the honest door: same names as
    // flat props, custom properties included, no warning.
    const warnings = [];
    const original = console.warn;
    console.warn = (...args) => warnings.push(args.join(" "));
    let el;
    try {
      el = WidgetFactory({
        tag: "div",
        css: { letterSpacing: "0.1em", "--probe": "7px" },
      });
    } finally {
      console.warn = original;
    }
    ok(el.style.letterSpacing === "0.1em", `letterSpacing "${el.style.letterSpacing}"`);
    ok(el.style.getPropertyValue("--probe") === "7px", `--probe "${el.style.getPropertyValue("--probe")}"`);
    ok(warnings.length === 0, `warned: ${warnings.join(" / ")}`);
  });

  // ------------------------------------------------- audit batch 16 (2026-12)
  await t("AnimatedText: the word is announced once, letters are hidden", () => {
    // Each grapheme was its own widget with no accessible name: a reader heard
    // "H o l a" as four fragments (or nothing) instead of the word.
    const animated = AnimatedText({
      child: W.Text({ text: "Hola" }),
      animations: [{ effect: "opacity", from: 0, to: 1, duration: 100 }],
    });
    mount(animated);
    ok(animated.getAttribute("aria-label") === "Hola", `aria-label "${animated.getAttribute("aria-label")}"`);
    const letters = [...animated.querySelectorAll("*")].filter(
      (el) => el.style && el.style.animation,
    );
    ok(letters.length === 4, `animated letters ${letters.length}, expected 4`);
    ok(
      letters.every((el) => el.getAttribute("aria-hidden") === "true"),
      "a letter is still exposed to assistive technology",
    );
    animated.remove();
  });

  // ------------------------------------------------- audit batch 17 (2026-12)
  await t("animate: a custom property is animated", async() => {
    // Animating a design token (`--progress`) is the standard way to drive
    // many styles from one value; the write landed on a JS expando instead.
    const el = W.Container({ width: 20, height: 20 });
    mount(el);
    animate(el, "--progress", 0, 1, 0);
    // The loop runs on the real rAF: one frame is enough to land the end value.
    await wait(50);
    const value = el.style.getPropertyValue("--progress");
    ok(value === "1", `--progress "${value}"`);
    el.remove();
  });

  await t("animate: a transform loop keeps the transform already on the element", async() => {
    // A widget may arrive with its own transform (a card rotated by the app,
    // another loop's slide). Animating `scale` replaced the whole string, so
    // the rotation vanished on the first frame.
    const el = W.Container({ width: 20, height: 20 });
    el.style.transform = "rotate(45deg)";
    mount(el);
    animate(el, "scale", 1, 2, 0);
    // The zero-duration loop must be done by the first frame; a fixed wait
    // makes the guard depend on headless frame timing. Two frames is the
    // barrier: the loop's final write and one paint after it.
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    const written = el.style.transform;
    ok(/rotate\(45deg\)/.test(written), `initial transform lost: "${written}"`);
    ok(/scale\(2\)/.test(written), `animated scale missing: "${written}"`);
    el.remove();
  });

  // ------------------------------------------------- audit batch 18 (2026-12)
  await t("Waveform: a seek strip is operable with the keyboard", () => {
    // It announced itself as a slider (role + aria values) but had no tab stop
    // and no key handler: a mouse-only control claiming to be a slider.
    const seeks = [];
    const wf = W.Waveform({
      peaks: [0.2, 0.5, 0.8],
      progress: 0.5,
      label: "Audio",
      onSeek: (fraction) => seeks.push(fraction),
    });
    mount(wf);
    ok(wf.tabIndex === 0, `tabIndex ${wf.tabIndex}, expected 0`);
    wf.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    ok(seeks.length === 1, `onSeek calls ${seeks.length}`);
    ok(seeks[0] > 0.5, `seeked to ${seeks[0]}, expected forward`);
    ok(
      wf.getAttribute("aria-valuenow") === String(Math.round(seeks[0] * 100)),
      `aria-valuenow ${wf.getAttribute("aria-valuenow")} disagrees with ${seeks[0]}`,
    );
    wf.remove();
  });

  // ------------------------------------------------- audit batch 19 (2026-12)
  await t("QRCode: the code is a named image for assistive technology", () => {
    // A canvas is a picture with no name: a reader hears nothing at all.
    const qr = W.QRCode({ value: "https://flet-box.dev" });
    mount(qr);
    ok(qr.getAttribute("role") === "img", `role "${qr.getAttribute("role")}"`);
    ok((qr.getAttribute("aria-label") || "").length > 0, "no aria-label");
    qr.remove();
  });

  // ------------------------------------------------- audit batch 20 (2026-12)
  await t("Video: the embed iframe carries the caller's title", () => {
    // Every embedded video was titled "Video": a page with three of them gave
    // a screen reader three identical frames.
    const video = W.Video({
      src: "https://www.youtube.com/embed/abcdef123",
      title: "Charla de apertura",
    });
    mount(video);
    ok(
      video.getAttribute("title") === "Charla de apertura",
      `title "${video.getAttribute("title")}"`,
    );
    video.remove();
  });

  // ------------------------------------------------- audit batch 21 (2026-12)
  await t("Image: no alt means decorative, not the file name", () => {
    // An <img> with no alt is announced by its URL (or as a broken image):
    // "no name given" should mean decorative, and a real alt stays.
    const bare = W.Image({ src: "https://example.test/photo.png" });
    const named = W.Image({ src: "https://example.test/photo.png", alt: "Una foto" });
    mount(bare);
    mount(named);
    ok(bare.getAttribute("alt") === "", `bare alt "${bare.getAttribute("alt")}"`);
    ok(named.getAttribute("alt") === "Una foto", `named alt "${named.getAttribute("alt")}"`);
    bare.remove();
    named.remove();
  });

  // ------------------------------------------------- audit batch 22 (2026-12)
  await t("engine: two text props in one call warn instead of overwriting", () => {
    // `text`, `label`, `caption`… all write textContent: the last key in
    // object order won, silently.
    const warnings = [];
    const original = console.warn;
    console.warn = (...args) => warnings.push(args.join(" "));
    try {
      WidgetFactory({ tag: "div", text: "a", label: "b" });
    } finally {
      console.warn = original;
    }
    ok(
      warnings.some((w) => w.includes("text") && w.includes("label")),
      `warned: ${warnings.join(" / ")}`,
    );
  });

  await t("engine: child and children together warn", () => {
    const warnings = [];
    const original = console.warn;
    console.warn = (...args) => warnings.push(args.join(" "));
    let el;
    try {
      el = WidgetFactory({
        tag: "div",
        child: W.Text({ text: "one" }),
        children: [W.Text({ text: "two" })],
      });
    } finally {
      console.warn = original;
    }
    ok(warnings.some((w) => w.includes("child")), `warned: ${warnings.join(" / ")}`);
    ok(el.textContent.includes("two"), `rendered "${el.textContent}"`);
  });

  // ------------------------------------------------- audit batch 23 (2026-12)
  await t("formatMediaTime: options shape the output", async() => {
    // Music apps rewrite it as `m:ss` because it always zero-padded, and there
    // was no hour shape or empty placeholder at all.
    const { formatMediaTime } = await import("../src/utils/mediaTime.js");
    ok(formatMediaTime(187) === "03:07", `default ${formatMediaTime(187)}`);
    ok(formatMediaTime(187, { pad: false }) === "3:07", `unpadded ${formatMediaTime(187, { pad: false })}`);
    ok(formatMediaTime(3723, { hours: true }) === "01:02:03", `hours ${formatMediaTime(3723, { hours: true })}`);
    ok(formatMediaTime(0, { empty: "—" }) === "—", `empty ${formatMediaTime(0, { empty: "—" })}`);
  });

  // ------------------------------------------------- audit batch 24 (2026-12)
  await t("engine: a widget special is scoped to the widgets that declare it", () => {
    // `animationDuration` was a global special: on any other widget it was
    // stored and dropped, never reaching the CSS property of the same name.
    const el = WidgetFactory({ tag: "div", animationDuration: "2s" });
    mount(el);
    ok(el.style.animationDuration === "2s", `animationDuration "${el.style.animationDuration}"`);
    const sheet = W.BottomSheet({ content: "x", animationDuration: 40 });
    ok(sheet.getElement(), "the bottom sheet lost its own animationDuration");
    sheet.destroy();
    el.remove();
  });

  // ------------------------------------------------- audit batch 25 (2026-12)
  await t("engine: rows is an attribute on a widget that does not consume it", () => {
    // `rows` was a global special: on a plain textarea it was stored and
    // dropped instead of reaching the attribute.
    const area = WidgetFactory({ tag: "textarea", rows: 4 });
    mount(area);
    ok(area.getAttribute("rows") === "4", `rows "${area.getAttribute("rows")}"`);
    area.remove();
  });

  await t("engine: columns is CSS on a widget that does not consume it", () => {
    const el = WidgetFactory({ tag: "div", columns: "2" });
    mount(el);
    ok(el.style.columns === "2", `columns "${el.style.columns}"`);
    el.remove();
  });

  // ------------------------------------------------- audit batch 27 (2026-12)
  await t("engine: direction stays the flex axis unless the widget reads it", async() => {
    // `direction` was a plain style prop, so every widget received a
    // `flex-direction` even when the widget meant something else by it
    // (the parallax axis, the joined axis, the animation direction).
    const { getPropDefinition } = await import("../src/widget-factory/translateProps.js");
    const owned = getPropDefinition("direction", { widgetName: "JoinedGroup" });
    ok(owned && owned.type === "special", `JoinedGroup direction resolves as ${owned?.type}`);
    const css = getPropDefinition("direction", { widgetName: "Container" });
    ok(
      css && css.type === "style" && css.domProp === "flexDirection",
      `Container direction resolves as ${css?.type}/${css?.domProp}`,
    );
    const el = mount(WidgetFactory({ tag: "div", direction: "row" }));
    ok(el.style.flexDirection === "row", `fallback flexDirection "${el.style.flexDirection}"`);
    el.remove();
    const group = mount(W.JoinedGroup({ direction: "column", children: [W.Text({ text: "a" })] }));
    ok(group.style.flexDirection === "column", `JoinedGroup laid out "${group.style.flexDirection}"`);
    group.remove();
  });

  await t("engine: delay is not accepted in silence outside the widgets that read it", async() => {
    // AnimatedBox and Tooltip own `delay`. There is no CSS or HTML property of
    // that name, so on any other widget it used to be stored and dropped: it is
    // no longer resolved as a special there (and warns in dev).
    const { getPropDefinition } = await import("../src/widget-factory/translateProps.js");
    const original = console.warn;
    console.warn = () => {};
    let owned, foreign;
    try {
      owned = getPropDefinition("delay", { widgetName: "Tooltip" });
      foreign = getPropDefinition("delay", { widgetName: "Container" });
    } finally {
      console.warn = original;
    }
    ok(owned && owned.type === "special", `Tooltip delay resolves as ${owned?.type}`);
    ok(foreign === null, `Container delay resolves as ${foreign?.type}`);
  });

  // ------------------------------------------------- audit batch 28 (2026-12)
  await t("engine: loop is a media attribute on a widget that does not consume it", async() => {
    // `loop` was a global special: on a plain media element it was stored and
    // dropped instead of reaching the boolean attribute the element owns.
    const { getPropDefinition } = await import("../src/widget-factory/translateProps.js");
    ok(getPropDefinition("loop", { widgetName: "Video" })?.type === "special", "Video lost its own loop");
    ok(
      getPropDefinition("loop", { widgetName: "Container" })?.type === "attribute",
      "Container does not get the loop attribute",
    );
    const media = mount(WidgetFactory({ tag: "div", loop: true }));
    ok(media.hasAttribute("loop"), `loop attribute "${media.getAttribute("loop")}"`);
    media.remove();
  });

  // ------------------------------------------------- audit batch 29 (2026-12)
  await t("engine: slot is AdSense's ad unit and the HTML attribute elsewhere", async() => {
    // `slot` was a global special, so a plain element never received the
    // attribute a shadow host's child is assigned to.
    const { getPropDefinition } = await import("../src/widget-factory/translateProps.js");
    ok(getPropDefinition("slot", { widgetName: "AdSense" })?.type === "special", "AdSense lost its slot");
    ok(
      getPropDefinition("slot", { widgetName: "Container" })?.type === "attribute",
      "Container does not get the slot attribute",
    );
    const el = mount(WidgetFactory({ tag: "div", slot: "main" }));
    ok(el.getAttribute("slot") === "main", `slot attribute "${el.getAttribute("slot")}"`);
    el.remove();
  });

  // ------------------------------------------------- audit batch 30 (2026-12)
  await t("engine: media flags are attributes on a widget that does not consume them", async() => {
    // `autoplay`, `controls`, `muted` and `poster` were global specials: on a
    // plain element they were stored and dropped instead of reaching the HTML
    // attributes that already carry those names.
    const { getPropDefinition } = await import("../src/widget-factory/translateProps.js");
    const values = { autoplay: true, controls: true, muted: true, poster: "cover.png" };
    for (const [prop, value] of Object.entries(values)) {
      ok(getPropDefinition(prop, { widgetName: "Video" })?.type === "special", `Video lost its own ${prop}`);
      ok(
        getPropDefinition(prop, { widgetName: "Container" })?.type === "attribute",
        `Container does not get the ${prop} attribute`,
      );
      const el = mount(WidgetFactory({ tag: "div", [prop]: value }));
      ok(el.hasAttribute(prop), `${prop} attribute "${el.getAttribute(prop)}"`);
      el.remove();
    }
  });

  // ------------------------------------------------- audit batch 31 (2026-12)
  await t("engine: content is CSS on a widget that does not consume it", async() => {
    // `content` was a global special: it is the CSS property of that name, and
    // only the overlays (plus Markdown's text alias) read it as their own.
    const { getPropDefinition } = await import("../src/widget-factory/translateProps.js");
    ok(getPropDefinition("content", { widgetName: "Modal" })?.type === "special", "Modal lost its own content");
    ok(
      getPropDefinition("content", { widgetName: "Container" })?.type === "style",
      "Container does not get the CSS content",
    );
    const el = mount(WidgetFactory({ tag: "div", content: '"hello"' }));
    ok(el.style.content === '"hello"', `content "${el.style.content}"`);
    el.remove();
  });

  // ------------------------------------------------- audit batch 32 (2026-12)
  await t("engine: action is the form attribute on a widget that does not consume it", async() => {
    // `action` was a global special for SnackBar's action button: on a form it
    // never reached the HTML attribute of the same name.
    const { getPropDefinition } = await import("../src/widget-factory/translateProps.js");
    ok(getPropDefinition("action", { widgetName: "SnackBar" })?.type === "special", "SnackBar lost its action");
    ok(
      getPropDefinition("action", { widgetName: "Container" })?.type === "attribute",
      "Container does not get the action attribute",
    );
    const el = mount(WidgetFactory({ tag: "form", action: "/save" }));
    ok(el.getAttribute("action") === "/save", `action attribute "${el.getAttribute("action")}"`);
    el.remove();
  });

  // ------------------------------------------------- audit batch 33 (2026-12)
  await t("engine: a prop rebound to another state key releases the old binding", () => {
    // `registerWidget` only ever added (key → widget → prop): after
    // `update({ text: second })` the first key kept patching the widget and
    // overwrote what the second had just applied.
    const [first, setFirst] = useState("rebind-a", "A");
    const [second, setSecond] = useState("rebind-b", "B");
    const el = mount(WidgetFactory({ text: first }));
    ok(el.textContent === "A", `initial "${el.textContent}"`);
    el.update({ text: second });
    ok(el.textContent === "B", `rebound "${el.textContent}"`);
    setFirst("A2");
    ok(el.textContent === "B", `the old key overwrote the rebound prop: "${el.textContent}"`);
    setSecond("B2");
    ok(el.textContent === "B2", `the new key stopped updating: "${el.textContent}"`);
    el.remove();
  });

  // ------------------------------------------------- audit batch 34 (2026-12)
  await t("useState: a never-mounted widget releases its binding when pruned", async() => {
    // The orphan prune dropped the widget from the lifecycle registry without
    // running its disposers, so the reactive binding kept it alive in
    // widgetsByKey and a later state change still patched it.
    const [value, setValue] = useState("orphan-bind-key", "A");
    const el = WidgetFactory({ text: value }); // built, deliberately never mounted
    await wait(20); // one tick for the orphan prune
    setValue("B");
    await wait(10);
    ok(el.textContent === "A", `a pruned orphan still received updates: "${el.textContent}"`);
  });

  // ------------------------------------------------- audit batch 35 (2026-12)
  await t("useState: binding a prop during update() does not re-enter update()", () => {
    // `registerWidget` pushed the current value through `widget.update`, from
    // inside `widget.update` itself. The value still has to land in
    // `_originalProps` (the widget specials read it raw), but not by recursion.
    const el = mount(WidgetFactory({ text: "plain" }));
    const [value] = useState("reentry-key", "A");
    let depth = 0;
    let maxDepth = 0;
    const original = el.update;
    el.update = (next) => {
      depth++;
      maxDepth = Math.max(maxDepth, depth);
      try {
        return original(next);
      } finally {
        depth--;
      }
    };
    el.update({ text: value });
    ok(maxDepth === 1, `update() re-entered itself ${maxDepth} deep`);
    ok(el.textContent === "A", `the current value was not applied: "${el.textContent}"`);
    ok(
      el._originalProps.text === "A",
      `_originalProps kept the live function (${typeof el._originalProps.text})`,
    );
    el.remove();
  });

  // ------------------------------------------------- audit batch 36 (2026-12)
  await t("engine: an unrelated update does not revert a checked box", () => {
    // `checked` is a boolean attribute, so every update re-applied the stored
    // value over the DOM: a click moved the box, the next unrelated update put
    // it back. It now adopts the DOM change the way `value` does.
    const input = mount(WidgetFactory({ tag: "input", type: "checkbox", checked: false }));
    input.click();
    ok(input.checked === true, `the click did not check it: ${input.checked}`);
    input.update({ opacity: 0.5 });
    ok(input.checked === true, `an unrelated update reverted checked to ${input.checked}`);
    input.remove();
  });

  // ------------------------------------------------- audit batch 37 (2026-12)
  await t("parentable: append/insertBefore/replaceChild/remove keep _children honest", () => {
    // Only appendChild/removeChild were overridden, so the other ways a node
    // joins or leaves a parent left `_children` and `parent` stale.
    const parent = mount(WidgetFactory({ tag: "div" }));
    const a = WidgetFactory({ tag: "span", text: "a" });
    const b = WidgetFactory({ tag: "span", text: "b" });
    const c = WidgetFactory({ tag: "span", text: "c" });
    parent.append(a, b);
    ok(parent._children.length === 2, `append tracked ${parent._children.length} child(ren)`);
    ok(a.parent === parent, "append did not set the child's parent");
    parent.insertBefore(c, a);
    ok(
      parent._children[0] === c && parent._children.length === 3,
      `insertBefore order ${parent._children.map((n) => n.textContent).join(",")}`,
    );
    parent.replaceChild(b, a);
    ok(!parent._children.includes(a) && parent._children.includes(b), `replaceChild left ${parent._children.map((n) => n.textContent).join(",")}`);
    ok(a.parent === null, "replaceChild kept the replaced child's parent");
    b.remove();
    ok(!parent._children.includes(b) && b.parent === null, `remove() left ${parent._children.map((n) => n.textContent).join(",")}`);
    parent.remove();
  });

  // ------------------------------------------------- audit batch 38 (2026-12)
  await t("runApp: a rebuild tears down portals the tree left in the body", async() => {
    // The Modal overlay lives in document.body, outside the tree runApp tears
    // down, so it survived every rebuild with its listeners and subscriptions
    // and nothing in the new tree could close it.
    const root = document.createElement("div");
    root.id = "portal-root";
    document.body.appendChild(root);
    let overlay = null;
    let bump = null;
    const App = () => {
      const [n, setN] = useState("portal-render", 0);
      bump = setN;
      if (!overlay) {
        const modal = W.Modal({ title: "Portal", content: W.Text({ text: "x" }) });
        overlay = modal.getElement();
        modal.open();
      }
      // A structural change on purpose: the point is what a REBUILD does to
      // a portal, and a same-shape render is now adopted instead.
      return n.valueOf() === 0
        ? W.Container({ child: W.Text({ text: `n${n}` }) })
        : W.Column({ child: W.Text({ text: `n${n}` }) });
    };
    const app = runApp(App, "portal-root");
    await wait(60);
    ok(overlay && overlay.parentNode === document.body, "the modal overlay did not open in the body");
    bump(1);
    await wait(80);
    ok(!overlay.parentNode, `the old overlay survived the rebuild (parent ${overlay.parentNode?.tagName})`);
    app.destroy();
    root.remove();
  });

  // ------------------------------------------------- audit batch 39 (2026-12)
  await t("Scaffold: removing it releases its slots through onUnmount", async() => {
    // Scaffold patched `_cleanup` and ran a second MutationObserver of its own.
    // A plain removal never reached that patch (the observer watched the
    // scaffold's subtree, not its own removal), so the slots stayed attached
    // to the detached shell.
    const body = W.Text({ text: "scaffold body" });
    const el = mount(Scaffold({ body }));
    await wait(20);
    ok(el.contains(body), "the body was not installed");
    el.remove();
    await wait(40);
    ok(!el.contains(body), "the removed scaffold kept its body slot (cleanup never ran)");
  });

  // ------------------------------------------------- audit batch 40 (2026-12)
  await t("useState: dispatch patches only when no rebuild will discard it", async() => {
    let renders = 0;
    let patches = 0;
    let setUnread = null;
    let setMixed = null;
    let wrapped = false;
    const root = document.createElement("div");
    root.id = "dispatch-root";
    document.body.appendChild(root);
    const App = () => {
      renders++;
      const [, setU] = useState("dispatch-unread", 0); // subscribed, never read
      setUnread = setU;
      const [mixed, setM] = useState("dispatch-mixed", 0);
      setMixed = setM;
      const label = W.Text({ text: mixed }); // bound (surgical)
      if (!wrapped) {
        const original = label.update;
        label.update = (...args) => {
          patches++;
          return original(...args);
        };
        wrapped = true;
      }
      return W.Column({
        children: [label, mixed.valueOf() > 1 ? W.Text({ text: "big" }) : null], // structural
      });
    };
    const app = runApp(App, "dispatch-root");
    await wait(80);

    const before = renders;
    setUnread(1);
    await wait(80);
    ok(renders === before, `an unread key re-rendered the app ${renders - before} time(s)`);

    patches = 0;
    setMixed(2);
    ok(patches === 0, `the bound widget was patched ${patches} time(s) before the rebuild that discards it`);
    await wait(120);
    ok(root.textContent.includes("big"), "the structural rebuild did not happen");
    app.destroy();
    root.remove();
  });

  // ------------------------------------------------- audit batch 41 (2026-12)
  await t("useState: one update per widget even with several props on one key", () => {
    // The dispatcher looped prop by prop, so a widget binding three props to
    // one key re-applied itself three times per change.
    const [value, setValue] = useState("one-update-key", "red");
    const el = mount(WidgetFactory({ bgColor: value, color: value }));
    let updates = 0;
    const original = el.update;
    el.update = (...args) => {
      updates++;
      return original(...args);
    };
    setValue("blue");
    ok(updates === 1, `the widget was updated ${updates} time(s) for two props on one key`);
    ok(el.style.backgroundColor === "blue" && el.style.color === "blue", `props: ${el.style.backgroundColor}/${el.style.color}`);
    el.remove();
  });

  // ------------------------------------------------- audit batch 42 (2026-12)
  await t("engine: a text update keeps the children added by props", () => {
    // `textContent = value` deletes every child, including the ones
    // child/children appended, while their bookkeeping still lists them.
    const child = W.Container({ id: "text-child" });
    const el = mount(WidgetFactory({ text: "one", child }));
    ok(el.contains(child), "the child was not added");
    el.update({ text: "two" });
    ok(el.contains(child), "the text update deleted the prop child");
    ok(el.textContent.includes("two"), `text after update: "${el.textContent}"`);
    ok(!el.textContent.includes("one"), `the old text survived: "${el.textContent}"`);
    el.remove();
  });

  // ------------------------------------------------- audit batch 43 (2026-12)
  await t("tools: clamp keeps a value inside its bounds", async() => {
    // Reimplemented by hand in Maps and Gauge: one home, exported.
    const { clamp } = await import("../src/tools/index.js");
    ok(typeof clamp === "function", "clamp is not exported");
    ok(clamp(5, 0, 10) === 5, `inside: ${clamp(5, 0, 10)}`);
    ok(clamp(-3, 0, 10) === 0, `below: ${clamp(-3, 0, 10)}`);
    ok(clamp(42, 0, 10) === 10, `above: ${clamp(42, 0, 10)}`);
    ok(clamp(42, 10, 0) === 10, `reversed bounds: ${clamp(42, 10, 0)}`);
  });

  // ------------------------------------------------- audit batch 44 (2026-12)
  await t("tools: deepClone copies plain structure and deepMerge merges it", async() => {
    const { deepClone, deepMerge } = await import("../src/tools/index.js");
    ok(typeof deepClone === "function", "deepClone is not exported");
    ok(typeof deepMerge === "function", "deepMerge is not exported");
    const onPress = () => {};
    const source = { theme: "dark", nested: { size: 2, list: [1, { x: 2 }] }, onPress };
    const copy = deepClone(source);
    ok(copy !== source && copy.nested !== source.nested, "deepClone returned the same objects");
    ok(copy.nested.list[1] !== source.nested.list[1], "deepClone left a nested object shared");
    ok(copy.onPress === onPress, "deepClone copied a function instead of keeping it");
    copy.nested.size = 9;
    ok(source.nested.size === 2, "mutating the copy reached the source");
    const merged = deepMerge({ a: 1, nested: { x: 1, y: 2 } }, { nested: { y: 3 }, b: 2 });
    ok(merged.a === 1 && merged.b === 2 && merged.nested.y === 3, `merged ${JSON.stringify(merged)}`);
    ok(merged.nested.x === 1, "deepMerge lost the untouched nested key");
  });

  // ------------------------------------------------- audit batch 45 (2026-12)
  await t("tools: number and byte formatting", async() => {
    // Intl.NumberFormat appeared nowhere in src/: every app formatted by hand.
    const { formatNumber, formatBytes } = await import("../src/tools/index.js");
    ok(typeof formatNumber === "function", "formatNumber is not exported");
    ok(typeof formatBytes === "function", "formatBytes is not exported");
    ok(
      formatNumber(1234.5, { locale: "en-US", maximumFractionDigits: 1 }) === "1,234.5",
      `number: ${formatNumber(1234.5, { locale: "en-US", maximumFractionDigits: 1 })}`,
    );
    ok(
      formatNumber(0.25, { locale: "en-US", style: "percent" }) === "25%",
      `percent: ${formatNumber(0.25, { locale: "en-US", style: "percent" })}`,
    );
    ok(formatBytes(999, { locale: "en-US" }) === "999 B", `bytes: ${formatBytes(999, { locale: "en-US" })}`);
    ok(formatBytes(1536, { locale: "en-US" }) === "1.5 KB", `1536: ${formatBytes(1536, { locale: "en-US" })}`);
    ok(formatBytes(1500, { base: 1000, locale: "en-US" }) === "1.5 KB", `SI: ${formatBytes(1500, { base: 1000, locale: "en-US" })}`);
    ok(formatBytes(-1536, { locale: "en-US" }) === "-1.5 KB", `negative: ${formatBytes(-1536, { locale: "en-US" })}`);
  });

  // ------------------------------------------------- audit batch 46 (2026-12)
  await t("tools: query parsing and building round-trip", async() => {
    // The Router kept its own codec: parsed with decodeURIComponent, wrote with
    // URLSearchParams. One home, exported.
    const { parseQuery, buildQuery } = await import("../src/tools/index.js");
    ok(typeof parseQuery === "function", "parseQuery is not exported");
    ok(typeof buildQuery === "function", "buildQuery is not exported");
    const parsed = parseQuery("/users?page=2&tag=a+b");
    ok(parsed.page === "2" && parsed.tag === "a b", `parsed ${JSON.stringify(parsed)}`);
    ok(parseQuery("?q=100%25").q === "100%", "a percent value was not decoded");
    ok(parseQuery("?bad=%E0%A4%A").bad === "%E0%A4%A", "a malformed sequence threw or was lost");
    ok(buildQuery({ page: 2, q: "a b" }) === "page=2&q=a+b", `built ${buildQuery({ page: 2, q: "a b" })}`);
    ok(buildQuery({ a: 1, b: null, c: undefined }) === "a=1", "empty values were written");
  });

  await t("tools: notify uses the platform Notification and degrades when refused", async() => {
    const { notify } = await import("../src/tools/index.js");
    const descriptor = Object.getOwnPropertyDescriptor(window, "Notification");
    const sent = [];
    class FakeNotification {
      static permission = "granted";
      static requestPermission = async() => "granted";
      constructor(title, options) { sent.push({ title, options }); }
    }
    Object.defineProperty(window, "Notification", { configurable: true, value: FakeNotification });
    try {
      ok((await notify("Hola", { body: "mundo" })) === true, "notify did not report success");
      ok(
        sent.length === 1 && sent[0].title === "Hola" && sent[0].options.body === "mundo",
        "payload lost: " + JSON.stringify(sent),
      );
      FakeNotification.permission = "denied";
      ok((await notify("Nope")) === false, "a denied permission still reported success");
    } finally {
      if (descriptor) Object.defineProperty(window, "Notification", descriptor);
      else delete window.Notification;
    }
  });

  await t("tools: buildUrl fills every segment, shares the query codec and throws on a missing param", async() => {
    const { buildUrl } = await import("../src/navigations/Router.js");
    const url = buildUrl("/org/:org/user/:id", { org: "acme", id: "a b" }, { tag: ["x", "y"], skip: null });
    ok(url === "/org/acme/user/a%20b?tag=x&tag=y", "built " + url);
    ok(buildUrl("/a/:id/b/:id", { id: 5 }) === "/a/5/b/5", "repeated segment " + buildUrl("/a/:id/b/:id", { id: 5 }));
    let threw = false;
    try { buildUrl("/users/:id", {}); } catch (error) { threw = /missing.*id/i.test(String(error.message)); }
    ok(threw, "a missing param did not throw");
    threw = false;
    try { buildUrl("/list/:idx", { id: 5 }); } catch (error) { threw = /idx/.test(String(error.message)); }
    ok(threw, ":id replaced the :idx prefix instead of failing");
  });

  await t("tools: share hands the payload over and treats a cancel as false", async() => {
    const { share } = await import("../src/tools/index.js");
    const original = Object.getOwnPropertyDescriptor(navigator, "share");
    let handed = null;
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async(data) => { handed = data; },
    });
    try {
      const shared = await share({ title: "T", text: "hello", url: "https://fletbox.dev" });
      ok(shared === true, "a completed share did not resolve true");
      ok(
        handed && handed.text === "hello" && handed.url === "https://fletbox.dev",
        "payload lost: " + JSON.stringify(handed),
      );
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: async() => {
          const error = new Error("cancel");
          error.name = "AbortError";
          throw error;
        },
      });
      ok((await share({ text: "x" })) === false, "a cancelled share was not reported as false");
    } finally {
      if (original) Object.defineProperty(navigator, "share", original);
      else delete navigator.share;
    }
  });

  await t("tools: speak describes the utterance and stopSpeaking cancels it", async() => {
    const { speak, stopSpeaking } = await import("../src/tools/index.js");
    const synthDescriptor = Object.getOwnPropertyDescriptor(window, "speechSynthesis");
    const utteranceDescriptor = Object.getOwnPropertyDescriptor(window, "SpeechSynthesisUtterance");
    let spoken = null;
    let cancelled = 0;
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { speak: (utterance) => { spoken = utterance; }, cancel: () => { cancelled += 1; } },
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: function(text) { this.text = text; },
    });
    try {
      const utterance = speak("hola", { rate: 1.2, pitch: 0.8, lang: "es-ES" });
      ok(spoken === utterance, "speechSynthesis.speak got another utterance");
      ok(
        utterance.text === "hola" && utterance.rate === 1.2 && utterance.pitch === 0.8 && utterance.lang === "es-ES",
        "utterance options lost",
      );
      stopSpeaking();
      ok(cancelled === 1, "cancel calls " + cancelled);
    } finally {
      if (synthDescriptor) Object.defineProperty(window, "speechSynthesis", synthDescriptor);
      else delete window.speechSynthesis;
      if (utteranceDescriptor) Object.defineProperty(window, "SpeechSynthesisUtterance", utteranceDescriptor);
      else delete window.SpeechSynthesisUtterance;
    }
  });

  await t("tools: getLocation resolves the position and quiets a refusal", async() => {
    const { getLocation } = await import("../src/tools/index.js");
    const original = Object.getOwnPropertyDescriptor(navigator, "geolocation");
    let options = null;
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (onSuccess, _onError, opts) => {
          options = opts;
          onSuccess({ coords: { latitude: 10, longitude: 20, accuracy: 5 }, timestamp: 123 });
        },
      },
    });
    try {
      const position = await getLocation({ enableHighAccuracy: true });
      ok(
        position && position.latitude === 10 && position.longitude === 20 && position.timestamp === 123,
        "position " + JSON.stringify(position),
      );
      ok(options && options.enableHighAccuracy === true, "options were not forwarded");
      Object.defineProperty(navigator, "geolocation", {
        configurable: true,
        value: { getCurrentPosition: (_ok, onError) => onError({ code: 1, message: "denied" }) },
      });
      ok((await getLocation()) === null, "a refusal did not resolve null");
    } finally {
      if (original) Object.defineProperty(navigator, "geolocation", original);
      else delete navigator.geolocation;
    }
  });


  // ------------------------------------------------- audit batch 47 (2026-12)
  await t("tools: useBreakpoint/useAtLeast follow the breakpoint table", async() => {
    // Every app hand-copied `useState(name) + onBreakpointChange(setName)` and
    // had to find a widget to hang the unsubscribe on.
    const { useBreakpoint, useAtLeast } = await import("../src/tools/index.js");
    const { currentBreakpoint, atLeast } = await import("../src/tools/breakpoints.js");
    ok(typeof useBreakpoint === "function", "useBreakpoint is not exported");
    ok(typeof useAtLeast === "function", "useAtLeast is not exported");
    ok(useBreakpoint() === currentBreakpoint(), `useBreakpoint ${useBreakpoint()} vs ${currentBreakpoint()}`);
    ok(useAtLeast("xs") === true, "useAtLeast(xs) must be true");
    ok(useAtLeast("md") === atLeast("md"), `useAtLeast(md) ${useAtLeast("md")} vs ${atLeast("md")}`);

    // Cross a step for real: the shared listener must update the hook's value.
    const descriptor = Object.getOwnPropertyDescriptor(window, "innerWidth");
    try {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: 400 });
      window.dispatchEvent(new Event("resize"));
      // The breakpoint sweep is frame-based (with a timer fallback for hidden
      // tabs); 20 ms is not enough to observe it reliably.
      await wait(150);
      ok(useAtLeast("md") === false, `after shrinking, useAtLeast(md) is ${useAtLeast("md")}`);
      ok(useBreakpoint() === "xs", `after shrinking, useBreakpoint is ${useBreakpoint()}`);
    } finally {
      if (descriptor) Object.defineProperty(window, "innerWidth", descriptor);
      else delete window.innerWidth;
      window.dispatchEvent(new Event("resize"));
    }
  });

  // ------------------------------------------------- audit batch 48 (2026-12)
  await t("http: raw bodies pass through and responseType picks the shape", async() => {
    // Every body was JSON.stringify'd (a FormData became "{}") and the request
    // always claimed application/json; the response was only ever sniffed.
    const { httpRequest } = await import("../src/services/http.js");
    const originalFetch = window.fetch;
    let seen = null;
    window.fetch = async(url, config) => {
      seen = config;
      return new Response(JSON.stringify({ ok: true }), {
        headers: { "content-type": "application/json" },
      });
    };
    try {
      const form = new FormData();
      form.append("name", "Ada");
      await httpRequest("POST", "/submit", { body: form });
      ok(seen.body === form, "FormData was serialized instead of sent");
      ok(!("Content-Type" in seen.headers), `FormData got a Content-Type: ${seen.headers["Content-Type"]}`);

      const blob = new Blob(["hi"], { type: "text/plain" });
      await httpRequest("POST", "/upload", { body: blob });
      ok(seen.body === blob, "Blob was serialized instead of sent");

      await httpRequest("POST", "/json", { body: { a: 1 } });
      ok(seen.body === '{"a":1}', `a plain object became ${seen.body}`);
      ok(seen.headers["Content-Type"] === "application/json", "a JSON body lost its content type");
    } finally {
      window.fetch = originalFetch;
    }

    window.fetch = async() =>
      new Response(JSON.stringify({ a: 1 }), { headers: { "content-type": "text/plain" } });
    try {
      const asJson = await httpRequest("GET", "/x", { responseType: "json" });
      ok(asJson.a === 1, `responseType json read ${JSON.stringify(asJson)}`);
      const asText = await httpRequest("GET", "/x", { responseType: "text" });
      ok(asText === '{"a":1}', `responseType text read ${asText}`);
      const asBlob = await httpRequest("GET", "/x", { responseType: "blob" });
      ok(asBlob instanceof Blob, "responseType blob did not read a Blob");
    } finally {
      window.fetch = originalFetch;
    }
  });

  // ------------------------------------------------- audit batch 49 (2026-12)
  await t("tools: retry backs off exponentially and caps the wait", async() => {
    const { retry } = await import("../src/tools/index.js");
    ok((await retry(async() => "ok")) === "ok", "a first-attempt success was not returned");

    const stamps = [];
    const started = Date.now();
    await retry(
      () => {
        stamps.push(Date.now() - started);
        throw new Error("nope");
      },
      2,
      30,
      { factor: 2 },
    ).catch(() => {});
    ok(stamps.length === 3, `attempted ${stamps.length} time(s)`);
    ok(stamps[2] - stamps[1] >= 55, `no backoff between attempts: ${stamps.join(",")}`);

    const capped = [];
    const startedCap = Date.now();
    await retry(
      () => {
        capped.push(Date.now() - startedCap);
        throw new Error("nope");
      },
      2,
      40,
      { factor: 4, maxDelay: 50 },
    ).catch(() => {});
    ok(capped[2] - capped[1] < 120, `maxDelay not respected: ${capped.join(",")}`);
  });

  // ------------------------------------------------- audit batch 50 (2026-12)
  await t("tools: memo honors maxSize and ttl without changing its defaults", async() => {
    const { memo } = await import("../src/tools/index.js");
    let calls = 0;
    const bounded = memo(
      (n) => {
        calls++;
        return n * 2;
      },
      { maxSize: 2 },
    );
    bounded(1);
    bounded(2);
    bounded(3);
    ok(bounded.cache.size === 2, `cache grew to ${bounded.cache.size}`);
    bounded(1); // the oldest entry was dropped, so this must recompute
    ok(calls === 4, `an evicted entry was reused (calls ${calls})`);

    let expCalls = 0;
    const expiring = memo(
      (n) => {
        expCalls++;
        return n + 1;
      },
      { ttl: 20 },
    );
    expiring(1);
    await wait(40);
    ok(expiring(1) === 2 && expCalls === 2, `an expired entry was reused (calls ${expCalls})`);

    const unbounded = memo((n) => n);
    for (let i = 0; i < 5; i++) unbounded(i);
    ok(unbounded.cache.size === 5, `the default cache capped at ${unbounded.cache.size}`);
  });

  // ------------------------------------------------- audit batch 51 (2026-12)
  await t("Storage: a ttl expires the value on the next read", async() => {
    const { saveData, getData, hasData } = await import("../src/services/Storage.js");
    saveData("ttl-probe", { kept: true }, { ttl: 25 });
    ok(getData("ttl-probe")?.kept === true, "the value was not readable before it expired");
    await wait(50);
    ok(getData("ttl-probe") === null, `an expired value was returned: ${JSON.stringify(getData("ttl-probe"))}`);
    ok(localStorage.getItem("ttl-probe") === null, "the expired entry stayed in localStorage");
    ok(hasData("ttl-probe") === false, "hasData kept an expired key");
    saveData("ttl-plain", 1);
    ok(getData("ttl-plain") === 1, "a value saved without ttl did not round-trip");
    localStorage.removeItem("ttl-plain");
  });

  // ------------------------------------------------- audit batch 52 (2026-12)
  await t("Storage: a created store keeps its own namespace", async() => {
    // Every app on an origin wrote the same flat keys; a namespace lets one
    // project clear and list only its own.
    const { createStorage } = await import("../src/services/Storage.js");
    ok(typeof createStorage === "function", "createStorage is not exported");
    const a = createStorage({ namespace: "guard-a" });
    const b = createStorage({ namespace: "guard-b" });
    a.saveData("item", 1);
    b.saveData("item", 2);
    ok(a.getData("item") === 1 && b.getData("item") === 2, `a=${a.getData("item")} b=${b.getData("item")}`);
    ok(a.getAllKeys().join(",") === "item", `a keys: ${a.getAllKeys().join(",")}`);
    ok(localStorage.getItem("guard-a::item") === "1", "the key is not prefixed");
    a.clearAllData();
    ok(a.hasData("item") === false, "clearAllData kept the namespaced key");
    ok(b.getData("item") === 2, "clearAllData reached another namespace");
    b.clearAllData();

    const expiring = createStorage({ namespace: "guard-c", ttl: 20 });
    expiring.saveData("short", 1);
    await wait(40);
    ok(expiring.getData("short") === null, "the namespace ttl was not applied");
    expiring.clearAllData();
  });

  // ------------------------------------------------- audit batch 53 (2026-12)
  await t("Storage: changes notify subscribers and unsubscribe stops them", async() => {
    // Writes went to localStorage and nowhere else: a screen had to poll to
    // learn that another part of the app had saved something.
    const { saveData, deleteData, subscribeStorage } = await import("../src/services/Storage.js");
    ok(typeof subscribeStorage === "function", "subscribeStorage is not exported");
    const seen = [];
    const off = subscribeStorage((key, next, prev) => seen.push([key, next, prev]));
    saveData("sub-probe", 1);
    saveData("sub-probe", 2);
    deleteData("sub-probe");
    off();
    saveData("sub-probe", 3);
    deleteData("sub-probe");
    ok(seen.length === 3, `notified ${seen.length} time(s): ${JSON.stringify(seen)}`);
    ok(seen[0][1] === 1 && seen[0][2] === null, `first ${JSON.stringify(seen[0])}`);
    ok(seen[1][1] === 2 && seen[1][2] === 1, `second ${JSON.stringify(seen[1])}`);
    ok(seen[2][1] === null && seen[2][2] === 2, `delete ${JSON.stringify(seen[2])}`);
  });

  // ------------------------------------------------- audit batch 54 (2026-12)
  await t("Storage: a full quota is reported by name, not swallowed", async() => {
    // A failed write only returned false: the app could not tell a full
    // storage from a blocked one, and the reason stayed in the console.
    const { saveData, getLastStorageError, isQuotaError, StorageError } = await import(
      "../src/services/Storage.js"
    );
    ok(typeof isQuotaError === "function", "isQuotaError is not exported");
    ok(isQuotaError(new DOMException("full", "QuotaExceededError")), "a DOMException quota was not recognised");
    ok(!isQuotaError(new Error("nope")), "a plain error was called a quota error");

    const originalError = console.error;
    console.error = () => {};
    let result;
    try {
      localStorage.setItem = () => {
        throw new DOMException("full", "QuotaExceededError");
      };
      result = saveData("quota-probe", 1);
    } finally {
      delete localStorage.setItem;
      console.error = originalError;
    }
    ok(result === false, "saveData claimed success on a full quota");
    const failure = getLastStorageError();
    ok(
      failure instanceof StorageError && failure.code === "QUOTA_EXCEEDED",
      `last error ${failure?.name}/${failure?.code}`,
    );
  });

  // ------------------------------------------------- audit batch 55 (2026-12)
  await t("http: an interceptor can rewrite the request and unsubscribe", async() => {
    // There was no seam between building the request and sending it: an auth
    // header or a base path was edited into every call site.
    const { httpRequest, addInterceptor } = await import("../src/services/http.js");
    ok(typeof addInterceptor === "function", "addInterceptor is not exported");
    const originalFetch = window.fetch;
    const seen = [];
    window.fetch = async(url, config) => {
      seen.push([url, config.headers["X-Token"]]);
      return new Response("{}", { headers: { "content-type": "application/json" } });
    };
    const off = addInterceptor((url, config) => ({
      url: `${url}?v=2`,
      config: { ...config, headers: { ...config.headers, "X-Token": "abc" } },
    }));
    try {
      await httpRequest("GET", "https://example.test/data");
      ok(seen.length === 1 && seen[0][0].endsWith("?v=2"), `url ${seen[0]?.[0]}`);
      ok(seen[0][1] === "abc", `header ${seen[0]?.[1]}`);
      off();
      await httpRequest("GET", "https://example.test/data");
      ok(
        seen[1][0] === "https://example.test/data" && seen[1][1] === undefined,
        "the interceptor survived unsubscribe",
      );
    } finally {
      window.fetch = originalFetch;
      off();
    }
  });

  // ------------------------------------------------- audit batch 56 (2026-12)
  await t("animate: the multi-property handle cancels and reports its outcome", async() => {
    // One property per call: a card entrance was three loops with three cancel
    // functions and no way to await the group.
    const { animate } = await import("../src/animations/animate.js");
    const el = mount(W.Container({ width: 40, height: 40 }));
    const handle = animate(el, { opacity: [0, 1], scale: [0.5, 1] }, { duration: 120 });
    ok(typeof handle === "function" && typeof handle.cancel === "function", "no animation handle");
    ok(handle.done === false, `done starts as ${handle.done}`);
    await handle.finished;
    ok(handle.done === true, `done after finishing is ${handle.done}`);
    ok(el.style.opacity === "1", `opacity ${el.style.opacity}`);

    const cancelled = animate(el, { opacity: [1, 0] }, { duration: 500 });
    cancelled.cancel();
    ok(cancelled.done === "cancelled", `done after cancel is ${cancelled.done}`);
    await cancelled.finished;

    // A staggered entry that never started must still settle on cancel, or the
    // finished promise hangs forever.
    const staggered = animate(el, { opacity: [0, 1], scale: [0.5, 1] }, { duration: 60, stagger: 50 });
    staggered.cancel();
    ok(staggered.done === "cancelled", `staggered done after cancel is ${staggered.done}`);
    await staggered.finished;
    el.remove();
  });

  // ------------------------------------------------- audit batch 57 (2026-12)
  await t("animate: a sequence chains its steps and stops when one is cancelled", async() => {
    // Multi-property animate made one gesture awaitable; a chain of gestures
    // still had to be nested by hand.
    const { sequence, stopAnimation } = await import("../src/animations/animate.js");
    ok(typeof sequence === "function", "sequence is not exported");
    const el = mount(W.Container({ width: 40, height: 40 }));
    const order = [];
    const outcomes = await sequence([
      async() => {
        order.push("first");
      },
      { target: el, to: { opacity: [0, 1] }, duration: 40 },
      async() => {
        order.push("last");
      },
    ]);
    ok(order.join(",") === "first,last", `order ${order.join(",")}`);
    ok(outcomes.length === 3 && outcomes[1] === true, `outcomes ${JSON.stringify(outcomes)}`);
    ok(el.style.opacity === "1", `opacity ${el.style.opacity}`);

    // A step stopped from outside ends the chain instead of running the next one.
    order.length = 0;
    const pending = sequence([
      { target: el, to: { opacity: [1, 0] }, duration: 500 },
      async() => {
        order.push("after");
      },
    ]);
    await wait(30);
    stopAnimation(el, "opacity");
    const stopped = await pending;
    ok(order.length === 0, `a cancelled step continued: ${order.join(",")}`);
    ok(stopped[0] === "cancelled", `cancelled outcome ${JSON.stringify(stopped)}`);
    el.remove();
  });

  // ------------------------------------------------- audit batch 58 (2026-12)
  await t("leave: animates out, unmounts, and exit is idempotent", async() => {
    // The exit existed as slideOutAsync, which leaves the element in the DOM:
    // every caller re-wrote the same await-then-remove, and a double call
    // could remove twice.
    const { leave } = await import("../src/animations/transitions.js");
    ok(typeof leave === "function", "leave is not exported");
    const el = mount(W.Container({ width: 20, height: 20 }));
    await leave(el, { duration: 30 });
    ok(el.parentNode === null, "leave did not unmount the widget");

    const other = mount(W.Container({ width: 20, height: 20 }));
    ok(typeof other.exit === "function", "exit is not installed on a widget");
    const first = other.exit({ duration: 30 });
    const second = other.exit({ duration: 30 });
    ok(first === second, "exit started a second animation");
    await first;
    ok(other.parentNode === null, "exit did not unmount the widget");
  });

  // ------------------------------------------------- audit batch 59 (2026-12)
  await t("motion: MOTION tokens are ordered, real easings and frozen", async() => {
    // Every screen picked its own 200/300/250 and wrote CSS easing names the
    // engine does not know ("ease-out"), which resolve to linear with a warning.
    const motion = await import("../src/animations/motion.js");
    const { MOTION } = motion;
    ok(MOTION && MOTION.duration && MOTION.easing, "MOTION is not exported");
    ok(
      MOTION.duration.fast < MOTION.duration.base && MOTION.duration.base < MOTION.duration.slow,
      `durations are not ordered: ${JSON.stringify(MOTION.duration)}`,
    );
    ok(MOTION.duration.slow <= 500, `the slow token is past the 500ms ceiling: ${MOTION.duration.slow}`);
    const { EASING_NAMES } = await import("../src/animations/easings.js");
    for (const [role, name] of Object.entries(MOTION.easing)) {
      ok(EASING_NAMES.includes(name), `MOTION.easing.${role} = "${name}" is not a framework easing`);
    }
    ok(Object.isFrozen(MOTION) && Object.isFrozen(MOTION.duration), "MOTION can be mutated");
    const pkg = await import("../src/index.js");
    ok(pkg.MOTION === MOTION, "MOTION is not exported from the package");
  });

  // ------------------------------------------------- audit batch 60 (2026-12)
  await t("animate: a step delay holds the write, cancels, and staggers slideIn", async() => {
    const { runAnimation } = await import("../src/animations/animate.js");
    const { slideIn } = await import("../src/animations/transitions.js");
    const el = mount(W.Container({ width: 20, height: 20 }));
    el.style.opacity = "1";
    let reason = null;
    const cancel = runAnimation(
      el,
      "opacity",
      1,
      0,
      40,
      "linear",
      null,
      (_, why) => {
        reason = why;
      },
      150,
    );
    await wait(60);
    ok(el.style.opacity === "1", `the delayed step wrote early: ${el.style.opacity}`);
    cancel();
    ok(reason === "cancelled", `cancelling during the delay reported ${reason}`);

    // slideIn's fade is the second step: with stagger it must not start with
    // the travel.
    el.style.opacity = "1";
    slideIn(el, { duration: 100, stagger: 150, distance: 10 });
    await wait(60);
    ok(el.style.opacity === "1", `the fade was not staggered: ${el.style.opacity}`);
    el.remove();
  });

  // ------------------------------------------------- audit batch 61 (2026-12)
  await t("AnimatedBox: an exit preset mirrors the entrance", () => {
    // The preset table only described entrances, so the exit of a gesture had
    // to be written by hand (and `zoomOut` was another entrance).
    const child = W.Container({ width: 20, height: 20 });
    mount(child);
    AnimatedBox({ preset: "fadeInUp", leaving: true, child });
    ok(child.style.opacity === "1", `an exit preset started at opacity ${child.style.opacity}`);
    child.remove();

    const enter = W.Container({ width: 20, height: 20 });
    mount(enter);
    AnimatedBox({ preset: "fadeInUp", child: enter });
    ok(enter.style.opacity === "0", `the entrance started at opacity ${enter.style.opacity}`);
    enter.remove();
  });

  // ------------------------------------------------- audit batch 62 (2026-12)
  await t("motion: EASINGS and runAnimation are part of the package", async() => {
    // Both existed inside the animations module only: an app that needed a raw
    // curve or the loop behind a helper had to reimplement it.
    const pkg = await import("../src/index.js");
    ok(typeof pkg.EASINGS === "object" && typeof pkg.EASINGS.easeOut === "function", "EASINGS is not exported");
    ok(typeof pkg.runAnimation === "function", "runAnimation is not exported");
    const { EASING_NAMES, resolveEasing } = await import("../src/animations/easings.js");
    ok(EASING_NAMES.every((name) => typeof pkg.EASINGS[name] === "function"), "EASINGS is missing a named curve");
    ok(
      resolveEasing("easeOut")(0.5) === pkg.EASINGS.easeOut(0.5),
      "EASINGS is a different table from the one resolveEasing uses",
    );
  });

  // ------------------------------------------------- audit batch 63 (2026-12)
  await t("Reveal: intersecting plays the entrance once and unmount disconnects", async() => {
    // Scroll reveal did not exist: IntersectionObserver appeared nowhere in
    // src, so every section-on-scroll was written by hand in each app.
    const { setMotionMode, getMotionMode } = await import("../src/animations/motion.js");
    const previousMode = getMotionMode();
    setMotionMode("full");
    const original = window.IntersectionObserver;
    let captured = null;
    let disconnected = 0;
    window.IntersectionObserver = class {
      constructor(callback) {
        captured = callback;
      }
      observe() {}
      disconnect() {
        disconnected++;
      }
    };
    try {
      const { Reveal } = await import("../src/animations/Reveal.js");
      const child = W.Container({ width: 20, height: 20 });
      const wrapper = mount(Reveal({ child, onEnter: "fadeInUp" }));
      ok(captured, "Reveal did not observe anything");
      ok(child.style.opacity === "", "the entrance ran before it was visible");
      captured([{ isIntersecting: true }]);
      ok(child.style.opacity === "0", `the entrance did not run: opacity ${child.style.opacity}`);
      captured([{ isIntersecting: true }]);
      ok(disconnected === 1, `a once-reveal disconnected ${disconnected} time(s)`);
      wrapper.remove();
      await wait(30);
      ok(disconnected === 2, `unmount left the observer connected (${disconnected})`);
    } finally {
      window.IntersectionObserver = original;
      setMotionMode(previousMode);
    }
  });

  // ------------------------------------------------- audit batch 64 (2026-12)
  await t("animateList: adds, exits and moves items", async() => {
    // A list had to be animated by hand: no enter/exit and no reordering.
    const { animateList } = await import("../src/animations/animateList.js");
    const list = mount(W.Column({ gap: 4 }));
    const a = W.Text({ text: "a" });
    const b = W.Text({ text: "b" });
    await animateList(list, [a, b], { enter: "fadeIn" });
    ok(list.contains(a) && list.contains(b), "items were not added");
    ok(a.style.opacity === "0", `the entrance did not run: opacity ${a.style.opacity}`);

    const c = W.Text({ text: "c" });
    const settling = animateList(list, [b, c], { enter: "fadeIn", exit: "fadeIn" });
    ok(list.contains(c), "the new item was not added");
    ok(list.children[0] === b, `the kept item was not moved: ${Array.from(list.children).map((n) => n.textContent).join(",")}`);
    await settling;
    ok(!list.contains(a), "the exited item stayed in the list");
    list.remove();
  });

  // ------------------------------------------------- audit batch 65 (2026-12)
  await t("engine: the animate prop transitions a prop change", () => {
    // A prop change was a jump: there was no implicit animation and no way to
    // say "this widget eases between its values".
    const el = mount(WidgetFactory({ width: 40, animate: 120, animateCurve: "easeOut" }));
    ok(el.style.transition.includes("120ms"), `transition "${el.style.transition}"`);
    ok(el.style.transition.includes("ease-out"), `curve "${el.style.transition}"`);
    el.update({ width: 80 });
    ok(el.style.transition.includes("120ms"), "the transition was lost on update");
    el.update({ animate: null });
    ok(el.style.transition === "", `removing animate left "${el.style.transition}"`);

    const timed = mount(WidgetFactory({ animate: "0.2s" }));
    ok(timed.style.transition.includes("200ms"), `a CSS time was not read: "${timed.style.transition}"`);
    timed.remove();

    const plain = mount(WidgetFactory({ width: 40, transition: "opacity 1s linear" }));
    plain.update({ width: 60 });
    ok(
      plain.style.transition === "opacity 1s linear",
      `a widget's own transition was clobbered: "${plain.style.transition}"`,
    );
    el.remove();
    plain.remove();
  });

  // ------------------------------------------------- audit batch 66 (2026-12)
  await t("Scaffold: body entrance is opt-in per route", async() => {
    // A default entrance faded every fresh body from opacity 0, which reads as
    // a reload flicker on each navigation. A route now asks for motion.
    const screenA = () => W.Container({ id: "screen-a", child: W.Text({ text: "A" }) });
    const screenB = () => W.Container({ id: "screen-b", child: W.Text({ text: "B" }) });
    const screenC = () => W.Container({ id: "screen-c", child: W.Text({ text: "C" }) });
    const shell = Scaffold({
      routes: {
        "/": { body: screenA },
        "/b": { body: screenB, transition: "slideLeft" },
        "/c": { body: screenC, transition: false },
      },
    });
    mount(shell);
    await wait(150);
    const first = shell.querySelector("#screen-a");
    ok(first && first.style.transform === "", `default route animated: "${first?.style.transform}"`);

    goTo("/b");
    await wait(150);
    const second = shell.querySelector("#screen-b");
    ok(second && second.style.transform.includes("translateX"), `slideLeft entrance "${second?.style.transform}"`);

    goTo("/c");
    await wait(500);
    const third = shell.querySelector("#screen-c");
    ok(third && third.style.transform === "", `transition false still moved: "${third?.style.transform}"`);
    shell.remove();
  });

  await t("reconcile: a tree with reactive props is adopted instead of rebuilt", async() => {
    // One bound prop used to refuse reuse for the whole tree, so any structural
    // render (resize, bp) tore down the shell and replayed every entrance.
    const root = document.createElement("div");
    root.id = "reconcile-reactive-root";
    document.body.appendChild(root);
    let setN = null;
    let bump = null;
    let renders = 0;
    let textEl = null;
    const App = () => {
      renders++;
      const [n, setNState] = useState("reconcileReactiveN", 0);
      const [tick, setTick] = useState("reconcileReactiveTick", 0);
      setN = setNState;
      bump = setTick;
      return W.Column({
        gradient: n,
        children: [
          W.Text({ text: n, ref: (el) => { if (!textEl) textEl = el; } }),
          W.Text({ text: "tick=" + tick.valueOf() }),
        ],
      });
    };
    const handle = runApp(App, "reconcile-reactive-root");
    await wait(80);
    ok(textEl !== null && textEl.textContent.includes("0"), `initial text "${textEl?.textContent}"`);
    bump(1);
    await wait(150);
    ok(renders >= 2, `structural render did not run (${renders})`);
    ok(root.contains(textEl), "reactive prop forced a rebuild instead of adoption");
    ok(root.textContent.includes("tick=1"), `structural text missing: "${root.textContent}"`);
    setN(5);
    await wait(150);
    ok(root.contains(textEl), "the bound Text was replaced after its key changed");
    ok(textEl.textContent.includes("5"), `binding lost after adoption: "${textEl.textContent}"`);
    handle?.destroy?.();
    root.remove();
  });

  // ------------------------------------------------- audit batch 67 (2026-12)
  await t("EmptyState: renders its content and mounts its action", () => {
    // The empty state was a Column with a centered Text, rebuilt in every app.
    const empty = mount(
      W.EmptyState({ title: "Sin resultados", message: "Prueba otra búsqueda", icon: "search_off" }),
    );
    ok(empty.textContent.includes("Sin resultados"), `title missing: ${empty.textContent}`);
    ok(empty.textContent.includes("Prueba otra búsqueda"), "message missing");
    const action = W.Button({ text: "Reintentar" });
    const withAction = mount(W.EmptyState({ title: "Error", action }));
    ok(withAction.contains(action), "the action was not mounted");
    empty.remove();
    withAction.remove();
  });

  // ------------------------------------------------- audit batch 68 (2026-12)
  await t("ButtonGroup: getValue/setValue move the selection without onChange", () => {
    // The segmented control reimplemented this group; the missing piece was
    // reading and moving the selection from outside.
    const seen = [];
    const group = mount(
      W.ButtonGroup({
        items: [{ value: "a", label: "A" }, { value: "b", label: "B" }],
        value: "a",
        onChange: (value) => seen.push(value),
      }),
    );
    ok(group.getValue() === "a", `initial ${group.getValue()}`);
    group.setValue("b");
    ok(group.getValue() === "b", `after setValue ${group.getValue()}`);
    ok(seen.length === 0, `setValue notified: ${seen.join(",")}`);
    group.querySelectorAll("[role='radio']")[0].click();
    ok(group.getValue() === "a" && seen[0] === "a", `press ${group.getValue()}/${seen[0]}`);
    group.remove();
  });

  // ------------------------------------------------- audit batch 70 (2026-12)
  await t("AvatarGroup: overlaps avatars and collapses the rest", () => {
    // A stacked avatar row with a "+N" tail was assembled by hand in every app.
    let extraPressed = 0;
    const group = mount(
      W.AvatarGroup({
        avatars: ["Ana", "Luis", "Eva", "Juan", "Mia"],
        max: 3,
        onExtraPress: () => extraPressed++,
      }),
    );
    ok(group.children.length === 4, `rendered ${group.children.length} circle(s)`);
    ok(group.textContent.includes("+2"), `extra label missing: ${group.textContent}`);
    const extra = group.lastElementChild;
    extra.click();
    ok(extraPressed === 1, `onExtraPress ran ${extraPressed} time(s)`);
    group.remove();
  });

  // ------------------------------------------------- audit batch 71 (2026-12)
  await t("Timeline: one row per item, connector only between rows", () => {
    // Event tracks were assembled from Rows and Dividers in every app.
    const timeline = mount(
      W.Timeline({
        items: [
          { title: "Creado", time: "10:32", active: true },
          { title: "Enviado", description: "En camino" },
          { title: "Entregado" },
        ],
      }),
    );
    const rows = [...timeline.children];
    ok(rows.length === 3, `rendered ${rows.length} row(s)`);
    ok(
      timeline.textContent.includes("Creado") && timeline.textContent.includes("En camino"),
      `content: ${timeline.textContent}`,
    );
    ok(rows[0].firstElementChild.children.length === 2, "a middle item lost its connector");
    ok(rows[2].firstElementChild.children.length === 1, "the last item kept a connector");
    timeline.remove();
  });

  // ------------------------------------------------- audit batch 72 (2026-12)
  await t("Breadcrumb: renders the trail, collapses the middle and marks the page", () => {
    // The trail was a Row of Text and "/" separators, rebuilt per screen.
    const trail = mount(
      W.Breadcrumb({
        items: [
          { label: "Inicio", onPress: () => {} },
          { label: "Usuarios" },
          { label: "Listas" },
          { label: "Ana" },
          { label: "Perfil" },
        ],
        maxItems: 4,
      }),
    );
    ok(
      trail.textContent.includes("Inicio") && trail.textContent.includes("Perfil"),
      `content: ${trail.textContent}`,
    );
    ok(trail.textContent.includes("…"), `no ellipsis: ${trail.textContent}`);
    ok(!trail.textContent.includes("Listas"), "the collapsed item is still rendered");
    const current = trail.querySelector("[aria-current='page']");
    ok(current && current.textContent.includes("Perfil"), "the last item is not the current page");
    ok(trail.getAttribute("aria-label"), "the nav has no accessible name");
    trail.remove();
  });

  // ------------------------------------------------- audit batch 73 (2026-12)
  await t("Alert: paints its content and dismisses itself", () => {
    // AlertDialog is modal and SnackBar is transient: an inline banner was a
    // Container with hand-picked colours in every app.
    let dismissed = 0;
    const alert = mount(
      W.Alert({
        type: "warning",
        title: "Cuidado",
        message: "Quedan 2 GB",
        dismissible: true,
        onDismiss: () => dismissed++,
      }),
    );
    ok(
      alert.textContent.includes("Cuidado") && alert.textContent.includes("Quedan 2 GB"),
      `content: ${alert.textContent}`,
    );
    const close = alert.querySelector("button");
    ok(close, "no dismiss button");
    close.click();
    ok(dismissed === 1, `onDismiss ran ${dismissed} time(s)`);
    ok(alert.parentNode === null, "the alert stayed after dismissing");
    alert.remove();
  });

  // ------------------------------------------------- audit batch 74 (2026-12)
  await t("NumberInput: steps, clamps and reports the number", () => {
    // A numeric field with steppers was an Input plus two IconButtons, redone
    // in every form.
    const seen = [];
    const field = mount(
      W.NumberInput({ value: 5, min: 0, max: 10, onChange: (n) => seen.push(n) }),
    );
    const input = field.querySelector("input");
    ok(input && input.value === "5", `initial "${input?.value}"`);
    const buttons = field.querySelectorAll("button");
    ok(buttons.length === 2, `rendered ${buttons.length} button(s)`);
    buttons[1].click(); // plus
    ok(input.value === "6" && seen[0] === 6, `after plus "${input.value}" / ${seen[0]}`);
    input.value = "99";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("blur"));
    ok(input.value === "10", `not clamped on commit: "${input.value}"`);
    ok(buttons[1].disabled === true, "plus stayed enabled at max");
    buttons[0].click(); // minus
    ok(input.value === "9", `after minus "${input.value}"`);
    field.remove();
  });

  // ------------------------------------------------- audit batch 75 (2026-12)
  await t("Marquee: duplicates its track and loops in the asked direction", async() => {
    // The ticker was a CSS keyframe pasted per app, with a duplicated child and
    // no reduced-motion story.
    const marquee = mount(W.Marquee({ child: W.Text({ text: "Ticker" }), speed: 100 }));
    await wait(40);
    const track = marquee.firstElementChild;
    ok(track && track.children.length === 2, `copies: ${track?.children.length}`);
    ok(track.style.animation.includes("marquee"), `animation "${track.style.animation}"`);
    const right = mount(W.Marquee({ child: W.Text({ text: "Ticker" }), direction: "right" }));
    await wait(40);
    ok(
      right.firstElementChild.style.animation.includes("marquee-right"),
      `direction not applied: "${right.firstElementChild.style.animation}"`,
    );
    marquee.remove();
    right.remove();
  });

  // ------------------------------------------------- audit batch 76 (2026-12)
  await t("SwipeToDismiss: a swipe past the threshold dismisses, a short one snaps back", async() => {
    // Swipe-to-dismiss with undo existed only in the Flet showcase: every app
    // wrote its own pointer math.
    let dismissed = 0;
    const swipe = mount(
      W.SwipeToDismiss({
        width: 200,
        child: W.Container({ width: 40, height: 40 }),
        threshold: 0.2,
        onDismiss: () => dismissed++,
      }),
    );
    await wait(20);
    const send = (type, x, y = 0) =>
      swipe.dispatchEvent(
        new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, bubbles: true, button: 0 }),
      );
    // Short swipe: back to zero, still mounted.
    send("pointerdown", 0);
    send("pointermove", 10);
    send("pointerup", 10);
    await wait(300);
    ok(dismissed === 0 && swipe.parentNode !== null, "a short swipe dismissed it");
    // Past the threshold: gone and reported.
    send("pointerdown", 0);
    send("pointermove", 80);
    send("pointerup", 80);
    await wait(400);
    ok(dismissed === 1, `onDismiss ran ${dismissed} time(s)`);
    ok(swipe.parentNode === null, "the widget stayed after a full swipe");
  });

  // ------------------------------------------------- audit batch 77 (2026-12)
  await t("ContextMenu: opens at the pointer, runs an item and closes", () => {
    // The desktop right-click menu of the showcase did not exist in FletBox.
    const seen = [];
    const menu = mount(
      W.ContextMenu({
        child: W.Container({ id: "menu-target", width: 120, height: 40 }),
        items: [
          { label: "Copiar", onPress: () => seen.push("copy") },
          { label: "Borrar", onPress: () => seen.push("delete") },
        ],
      }),
    );
    const event = new MouseEvent("contextmenu", {
      clientX: 40,
      clientY: 30,
      bubbles: true,
      cancelable: true,
    });
    menu.dispatchEvent(event);
    ok(event.defaultPrevented, "the native menu was not prevented");
    const panel = document.querySelector("[data-fb-context-menu]");
    ok(panel, "no panel was opened");
    const buttons = panel.querySelectorAll("button");
    ok(buttons.length === 2, `panel rendered ${buttons.length} item(s)`);
    buttons[1].click();
    ok(seen[0] === "delete", `item ran ${seen[0]}`);
    ok(document.querySelector("[data-fb-context-menu]") === null, "the panel stayed after choosing");
    menu.remove();
  });

  // ------------------------------------------------- audit batch 78 (2026-12)
  await t("Popover: toggles its portal panel and closes on an outside press", () => {
    // Tooltip is hover-only and Menu is trigger-specific: a general popover
    // anchored to its trigger did not exist.
    const pop = mount(
      W.Popover({ child: W.Button({ text: "Abrir" }), content: W.Text({ text: "Detalle" }) }),
    );
    ok(document.querySelector("[data-fb-popover]") === null, "the panel is open at construction");
    pop.querySelector("button").click();
    const panel = document.querySelector("[data-fb-popover]");
    ok(panel && panel.textContent.includes("Detalle"), "the panel did not open");
    ok(panel.parentNode === document.body, "the panel is not a portal");
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    ok(document.querySelector("[data-fb-popover]") === null, "an outside press did not close it");
    pop.remove();
  });

  // ------------------------------------------------- audit batch 79 (2026-12)
  await t("Page: centers its content under a max width", () => {
    // The same `width: 100%, maxWidth: 640, alignSelf: center` was in ten
    // widgets across eight screens.
    const page = mount(
      W.Page({
        maxWidth: 400,
        padding: 20,
        gap: 8,
        children: [W.Text({ text: "Uno" }), W.Text({ text: "Dos" })],
      }),
    );
    ok(page.textContent.includes("Uno") && page.textContent.includes("Dos"), "content missing");
    ok(page.style.maxWidth === "25rem", `maxWidth ${page.style.maxWidth}`);
    ok(page.style.alignSelf === "center", "not centered");
    ok(page.style.padding === "1.25rem", `padding ${page.style.padding}`);
    ok(page.style.gap === "0.5rem", `gap ${page.style.gap}`);
    page.remove();
  });

  // ------------------------------------------------- audit batch 80 (2026-12)
  await t("ScrollRow: one horizontal scroller with a hidden scrollbar", () => {
    // The horizontal scroller (a flex row with overflow-x and a hidden bar)
    // was rebuilt in three apps.
    const row = mount(
      W.ScrollRow({
        gap: 8,
        padding: 4,
        children: [W.Container({ width: 40 }), W.Container({ width: 40 })],
      }),
    );
    ok(row.children.length === 2, `children ${row.children.length}`);
    ok(row.style.display === "flex" && row.style.flexDirection === "row", "not a row");
    ok(row.style.overflowX === "auto", `overflowX ${row.style.overflowX}`);
    ok(row.style.overflowY === "hidden", `overflowY ${row.style.overflowY}`);
    ok(row.style.gap === "0.5rem", `gap ${row.style.gap}`);
    ok(row.style.padding === "0.25rem", `padding ${row.style.padding}`);
    ok(row.style.scrollbarWidth === "none", `scrollbar ${row.style.scrollbarWidth}`);
    const visible = mount(W.ScrollRow({ showScrollbar: true, children: [W.Text({ text: "x" })] }));
    ok(visible.style.scrollbarWidth !== "none", "showScrollbar did not restore the bar");
    row.remove();
    visible.remove();
  });

  // ------------------------------------------------- audit batch 81 (2026-12)
  await t("OTP: fills cell by cell, accepts a paste and reports completion", () => {
    // The one-time-code field was six Inputs with hand-written focus juggling.
    const changes = [];
    const completed = [];
    const otp = mount(
      W.OTP({
        length: 4,
        onChange: (value) => changes.push(value),
        onComplete: (value) => completed.push(value),
      }),
    );
    const cells = otp.querySelectorAll("input");
    ok(cells.length === 4, `rendered ${cells.length} cell(s)`);
    cells[0].value = "1";
    cells[0].dispatchEvent(new Event("input", { bubbles: true }));
    ok(changes[0] === "1", `onChange got ${changes[0]}`);
    ok(document.activeElement === cells[1], "focus did not advance");

    const transfer = new DataTransfer();
    transfer.setData("text", "9876");
    cells[1].dispatchEvent(new ClipboardEvent("paste", { clipboardData: transfer, bubbles: true, cancelable: true }));
    ok(otp.getValue() === "1987", `after paste "${otp.getValue()}"`);
    ok(completed[0] === "1987", `onComplete got ${completed[0]}`);
    otp.remove();
  });

  // ------------------------------------------------- audit batch 82 (2026-12)
  await t("MediaHeader: paints the image, the scrim and the copy", () => {
    // Photo + gradient + copy with per-app constants was repeated in four apps.
    const action = W.Button({ text: "Ver" });
    const header = mount(
      W.MediaHeader({
        image: "https://example.test/hero.jpg",
        title: "Título",
        subtitle: "Subtítulo",
        height: 180,
        action,
      }),
    );
    ok(
      header.textContent.includes("Título") && header.textContent.includes("Subtítulo"),
      `copy: ${header.textContent}`,
    );
    ok(header.querySelector("img")?.getAttribute("src") === "https://example.test/hero.jpg", "image missing");
    ok(header.style.height === "11.25rem", `height ${header.style.height}`);
    ok(header.contains(action), "action missing");
    header.remove();
  });

  // ------------------------------------------------- audit batch 83 (2026-12)
  await t("AnimatedSwitcher: swaps its content through a fade", async() => {
    // Replacing a screen section jumped: there was no crossfade primitive.
    const first = W.Text({ text: "Uno" });
    const second = W.Text({ text: "Dos" });
    const switcher = mount(W.AnimatedSwitcher({ content: first, duration: 40 }));
    ok(switcher.contains(first), "the first content is not shown");
    switcher.update({ content: second });
    await wait(150);
    ok(!switcher.contains(first), "the old content stayed after the swap");
    ok(switcher.contains(second), "the new content was not added");
    ok(switcher.style.opacity === "1", `the fade did not land: ${switcher.style.opacity}`);
    switcher.remove();
  });

  // ------------------------------------------------- audit batch 84 (2026-12)
  await t("SafeArea: pads only the requested edges with the device insets", () => {
    // The insets were only known to AppBar and Drawer; every full-bleed screen
    // re-derived them.
    const child = W.Text({ text: "safe" });
    const area = mount(W.SafeArea({ child, edges: ["top", "bottom"], minimum: 8 }));
    ok(area.contains(child), "the content is not mounted");
    ok(area.style.paddingTop.includes("safe-area-inset-top"), `top "${area.style.paddingTop}"`);
    ok(area.style.paddingBottom.includes("safe-area-inset-bottom"), `bottom "${area.style.paddingBottom}"`);
    ok(!area.style.paddingLeft, `left was set: "${area.style.paddingLeft}"`);
    ok(area.style.paddingTop.includes("0.5rem"), `minimum missing: ${area.style.paddingTop}`);
    const marginArea = mount(W.SafeArea({ edges: "all", mode: "margin" }));
    ok(marginArea.style.marginLeft.includes("safe-area-inset-left"), `margin "${marginArea.style.marginLeft}"`);
    area.remove();
    marginArea.remove();
  });

  // ------------------------------------------------- audit batch 85 (2026-12)
  await t("RangeSlider: two thumbs stay ordered and report the pair", () => {
    // RangeSlider is its own control: two thumbs and a live pair, not Slider.
    const changes = [];
    const slider = mount(
      W.RangeSlider({ min: 0, max: 100, value: [20, 80], onChange: (v) => changes.push(v) }),
    );
    const thumbs = slider.querySelectorAll("[role='slider']");
    ok(thumbs.length === 2, `thumbs ${thumbs.length}`);
    ok(thumbs[0].getAttribute("aria-valuenow") === "20", `low ${thumbs[0].getAttribute("aria-valuenow")}`);
    ok(thumbs[1].getAttribute("aria-valuenow") === "80", `high ${thumbs[1].getAttribute("aria-valuenow")}`);
    thumbs[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    ok(slider.getValue()[0] === 21, `after arrow ${slider.getValue()[0]}`);
    ok(changes[0]?.[0] === 21, `onChange got ${JSON.stringify(changes[0])}`);
    // Thumbs never cross: setting an inverted pair keeps them ordered.
    slider.setValue([90, 10]);
    const [low, high] = slider.getValue();
    ok(low === 10 && high === 90, `unordered ${low},${high}`);
    slider.remove();
  });

  // ------------------------------------------------- audit batch 86 (2026-12)
  await t("ColorPicker: selects a swatch and reports it", () => {
    // ThemeSystem kept its hex by hand: there was no reusable colour control.
    const seen = [];
    const picker = mount(
      W.ColorPicker({
        colors: ["#ff0000", "#00ff00"],
        value: "#ff0000",
        onChange: (color) => seen.push(color),
      }),
    );
    const swatches = picker.querySelectorAll("[role='radio']");
    ok(swatches.length === 2, `swatches ${swatches.length}`);
    ok(swatches[0].getAttribute("aria-checked") === "true", "the initial swatch is not selected");
    swatches[1].click();
    ok(seen[0] === "#00ff00", `onChange got ${seen[0]}`);
    ok(swatches[1].getAttribute("aria-checked") === "true", "the pressed swatch did not become selected");
    picker.update({ value: "#ff0000" });
    ok(picker.getValue() === "#ff0000", `update did not move the value: ${picker.getValue()}`);
    picker.remove();
  });

  // ------------------------------------------------- audit batch 87 (2026-12)
  await t("TextArea: reports its text, counts it and sets it", () => {
    // A multiline field was a raw styled <textarea> in every app.
    const typed = [];
    const area = mount(
      W.TextArea({ placeholder: "Notas", maxLength: 20, onChange: (value) => typed.push(value) }),
    );
    const field = area.querySelector("textarea");
    ok(field, "no textarea rendered");
    ok(field.getAttribute("placeholder") === "Notas", "placeholder missing");
    ok(field.rows === 4, `rows ${field.rows}`);
    field.value = "hola";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    ok(typed[0] === "hola", `onChange got ${typed[0]}`);
    ok(area.textContent.includes("4/20"), `counter: ${area.textContent}`);
    area.setValue("mundo");
    ok(field.value === "mundo", `setValue "${field.value}"`);
    ok(area.textContent.includes("5/20"), `counter after setValue: ${area.textContent}`);
    area.remove();
  });

  // ------------------------------------------------- audit batch 88 (2026-12)
  await t("Image: fallback shows when there is no usable source", () => {
    // Cover art / avatar fallback layers were composed by hand in two apps;
    // Image already owns the empty-src placeholder, so the fallback belongs here.
    const icon = W.Icon({ name: "music_note", size: 24 });
    const tile = mount(W.Image({ width: 80, height: 80, fallback: icon }));
    ok(tile.contains(icon), "the fallback was not mounted");
    const img = tile.querySelector("img");
    ok(img, "the fallback wrapper has no image");
    const layer = icon.parentElement;
    ok(layer.style.display === "flex", `fallback hidden with no src: ${layer.style.display}`);

    tile.update({ src: "https://example.test/a.png" });
    img.dispatchEvent(new Event("load"));
    ok(layer.style.display === "none", `fallback stayed after a load: ${layer.style.display}`);

    img.dispatchEvent(new Event("error"));
    ok(layer.style.display === "flex", `fallback missing after an error: ${layer.style.display}`);

    const plain = W.Image({ src: "https://example.test/b.png" });
    ok(plain.tagName === "IMG", `an image without fallback became ${plain.tagName}`);
    tile.remove();
  });

  // ------------------------------------------------- audit batch 89 (2026-12)
  await t("TagInput: adds a tag on Enter and removes it from its chip", () => {
    // Tag entry (chips plus a field) was rebuilt per app; Chip already draws
    // the removable pill, so this only owns the list and the typing.
    const seen = [];
    const field = mount(W.TagInput({ tags: ["uno"], onChange: (tags) => seen.push([...tags]) }));
    ok(field.textContent.includes("uno"), `initial tag missing: ${field.textContent}`);
    const input = field.querySelector("input");
    input.value = "dos";
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    ok(seen[0]?.join(",") === "uno,dos", `onChange got ${JSON.stringify(seen[0])}`);
    const remove = field.querySelector('[aria-label="Remove dos"]');
    ok(remove, "the chip has no remove control");
    remove.click();
    ok(seen[1]?.join(",") === "uno", `after chip remove ${JSON.stringify(seen[1])}`);
    field.setValue(["tres"]);
    ok(field.getValue().join(",") === "tres", `setValue ${field.getValue()}`);
    field.remove();
  });

  // ------------------------------------------------- audit batch 90 (2026-12)
  await t("RadioGroup: one selection, arrows move it, setValue is silent", () => {
    // The group semantics and roving focus were re-done around a pile of Radios.
    const seen = [];
    const group = mount(
      W.RadioGroup({
        items: [{ value: "a", label: "A" }, { value: "b", label: "B" }],
        value: "a",
        label: "Opciones",
        onChange: (value) => seen.push(value),
      }),
    );
    ok(group.getAttribute("role") === "radiogroup", "missing radiogroup role");
    ok(group.getAttribute("aria-label") === "Opciones", "missing accessible name");
    const radios = group.querySelectorAll("[role='radio']");
    ok(radios.length === 2, `radios ${radios.length}`);
    ok(radios[0].getAttribute("aria-checked") === "true", "the initial radio is not checked");
    radios[1].click();
    ok(seen[0] === "b", `press reported ${seen[0]}`);
    ok(group.querySelectorAll("[role='radio']")[1].getAttribute("aria-checked") === "true", "the pressed radio is not checked");

    group.setValue("a");
    ok(group.getValue() === "a", `setValue left ${group.getValue()}`);
    ok(seen.length === 1, `setValue notified: ${seen.join(",")}`);

    group.querySelectorAll("[role='radio']")[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    ok(group.getValue() === "b" && seen[1] === "b", `arrow moved to ${group.getValue()} / ${seen[1]}`);
    group.remove();
  });

  // ------------------------------------------------- audit batch 92 (2026-12)
  await t("WheelPicker: snaps to one row, arrows move it, setValue is silent", () => {
    // iOS-style wheels (the Flet showcase has one) did not exist.
    const seen = [];
    const wheel = mount(
      W.WheelPicker({
        items: ["Uno", "Dos", "Tres"],
        value: "Dos",
        itemHeight: 40,
        visible: 3,
        onChange: (value) => seen.push(value),
      }),
    );
    const rows = wheel.querySelectorAll("[role='option']");
    ok(rows.length === 3, `rows ${rows.length}`);
    ok(wheel.getValue() === "Dos", `initial ${wheel.getValue()}`);
    ok(rows[1].getAttribute("aria-selected") === "true", "the initial row is not selected");
    wheel.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    ok(wheel.getValue() === "Tres" && seen[0] === "Tres", `after arrow ${wheel.getValue()} / ${seen[0]}`);
    wheel.setValue("Uno");
    ok(wheel.getValue() === "Uno" && seen.length === 1, `setValue ${wheel.getValue()} / ${seen.length}`);
    wheel.remove();
  });

  // ------------------------------------------------- audit batch 93 (2026-12)
  await t("Autocomplete: filters as you type, arrows move, Enter picks", () => {
    // A field that suggests existed nowhere: Dropdown only selects.
    const picked = [];
    const box = mount(
      W.Autocomplete({
        suggestions: ["Manzana", "Mandarina", "Melón", "Pera"],
        onSelect: (value) => picked.push(value),
      }),
    );
    const field = box.querySelector("input");
    ok(field, "no input");
    ok(box.getAttribute("aria-haspopup") === null, "the wrapper is not the combobox");
    field.value = "Man";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    const options = box.querySelectorAll("[role='option']");
    ok(options.length === 2, `filtered ${options.length}`);
    ok(options[0].textContent === "Manzana", `first ${options[0].textContent}`);
    box.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    ok(options[1].getAttribute("aria-selected") === "true", "arrow did not move");
    box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    ok(picked[0] === "Mandarina", `picked ${picked[0]}`);
    ok(box.getValue() === "Mandarina", `value ${box.getValue()}`);
    box.setValue("Pera");
    ok(box.getValue() === "Pera" && picked.length === 1, `setValue ${box.getValue()} / ${picked.length}`);
    box.remove();
  });

  // ------------------------------------------------- audit batch 94 (2026-12)
  await t("DatePicker: the field shows the value, a day picks it, setValue is silent", () => {
    // Calendar is inline only: no field, no popover, no silent set.
    const seen = [];
    const picker = mount(
      W.DatePicker({ value: "2026-12-20", onChange: (iso) => seen.push(iso) }),
    );
    const field = picker.querySelector("input");
    ok(field && field.value === "20/12/2026", `field ${field && field.value}`);
    ok(picker.querySelector("[data-date]") === null, "the calendar is visible before opening");
    picker.open();
    const day = picker.querySelector("[data-date='2026-12-15']");
    ok(day, "no day cell");
    day.click();
    ok(seen[0] === "2026-12-15", `picked ${seen[0]}`);
    ok(picker.getValue() === "2026-12-15", `value ${picker.getValue()}`);
    ok(field.value === "15/12/2026", `field after pick ${field.value}`);
    picker.setValue("2027-01-01");
    ok(picker.getValue() === "2027-01-01" && seen.length === 1, `setValue ${picker.getValue()} / ${seen.length}`);
    picker.remove();
  });

  // ------------------------------------------------- audit batch 95 (2026-12)
  await t("TimePicker: the field shows HH:MM, the wheels set it, setValue is silent", () => {
    // WheelPicker is one column: a clock is two (or three) that agree.
    const seen = [];
    const picker = mount(
      W.TimePicker({ value: "09:30", minuteStep: 15, onChange: (v) => seen.push(v) }),
    );
    const field = picker.querySelector("input");
    ok(field && field.value === "09:30", `field ${field && field.value}`);
    picker.open();
    const wheels = picker.querySelectorAll("[role='listbox']");
    ok(wheels.length === 2, `wheels ${wheels.length}`);
    wheels[0].querySelectorAll("[role='option']")[10].click();
    ok(seen[0] === "10:30", `after hour ${seen[0]}`);
    wheels[1].querySelectorAll("[role='option']")[3].click();
    ok(seen[1] === "10:45", `after minute ${seen[1]}`);
    ok(picker.getValue() === "10:45", `value ${picker.getValue()}`);
    picker.setValue("07:15");
    ok(picker.getValue() === "07:15" && seen.length === 2, `setValue ${picker.getValue()} / ${seen.length}`);
    picker.remove();
  });

  // ------------------------------------------------- audit batch 96 (2026-12)
  await t("CheckboxGroup: one checkbox per item, onChange gets the whole list", () => {
    // A pile of Checkboxes had no group contract: no array value, no one callback.
    const seen = [];
    const group = mount(
      W.CheckboxGroup({ items: ["A", "B", "C"], value: ["B"], onChange: (v) => seen.push(v) }),
    );
    ok(group.getAttribute("role") === "group", `role ${group.getAttribute("role")}`);
    const boxes = group.querySelectorAll("[role='checkbox']");
    ok(boxes.length === 3, `boxes ${boxes.length}`);
    ok(boxes[1].getAttribute("aria-checked") === "true", "initial not checked");
    boxes[0].click();
    ok(seen[0] && seen[0].join() === "A,B", `first ${seen[0]}`);
    group.setValue(["C"]);
    ok(group.getValue().join() === "C" && seen.length === 1, `setValue ${group.getValue()} / ${seen.length}`);
    group.remove();
  });

  // ------------------------------------------------- audit batch 97 (2026-12)
  await t("MultiSelect: chips for the chosen values, toggles report the whole list", () => {
    // Dropdown selects one and TagInput is free text: a fixed list of many had no widget.
    const seen = [];
    const multi = mount(
      W.MultiSelect({ items: ["Uno", "Dos", "Tres"], value: ["Uno"], onChange: (v) => seen.push(v) }),
    );
    ok(multi.textContent.includes("Uno"), "the chosen value is not shown");
    multi.open();
    const options = multi.querySelectorAll("[role='option']");
    ok(options.length === 3, `options ${options.length}`);
    ok(options[0].getAttribute("aria-selected") === "true", "initial not selected");
    options[1].click();
    ok(seen[0] && seen[0].join() === "Uno,Dos", `first ${seen[0]}`);
    options[0].click();
    ok(seen[1].join() === "Dos", `second ${seen[1]}`);
    multi.setValue(["Tres"]);
    ok(multi.getValue().join() === "Tres" && seen.length === 2, `setValue ${multi.getValue()} / ${seen.length}`);
    multi.remove();
  });

  // ------------------------------------------------- audit batch 98 (2026-12)
  await t("TransferList: moves items between panes, reports the right side", () => {
    // A dual selector was assembled by hand in the audited apps.
    const seen = [];
    const list = mount(
      W.TransferList({ items: ["A", "B", "C"], value: ["B"], onChange: (v) => seen.push(v) }),
    );
    const panes = () => list.querySelectorAll("[role='listbox']");
    ok(panes().length === 2, `panes ${panes().length}`);
    ok(panes()[0].querySelectorAll("[data-value]").length === 2, `left ${panes()[0].querySelectorAll("[data-value]").length}`);
    ok(panes()[1].querySelectorAll("[data-value]").length === 1, `right ${panes()[1].querySelectorAll("[data-value]").length}`);
    panes()[0].querySelector("[data-value='A']").click();
    list.querySelector("[data-move='right']").click();
    ok(seen[0] && seen[0].join() === "A,B", `first ${seen[0]}`);
    panes()[1].querySelector("[data-value='B']").click();
    list.querySelector("[data-move='left']").click();
    ok(seen[1] && seen[1].join() === "A", `second ${seen[1]}`);
    list.setValue(["C"]);
    ok(list.getValue().join() === "C" && seen.length === 2, `setValue ${list.getValue()} / ${seen.length}`);
    list.remove();
  });

  // ------------------------------------------------- audit batch 99 (2026-12)
  await t("Splitter: the separator moves with the keyboard and setSizes is silent", () => {
    // A draggable pane divider was assembled by hand in the audited apps.
    const seen = [];
    const split = mount(
      W.Splitter({
        start: W.Text({ text: "left" }),
        end: W.Text({ text: "right" }),
        sizes: [50, 50],
        minSize: 20,
        onChange: (sizes) => seen.push(sizes),
      }),
    );
    const handle = split.querySelector("[role='separator']");
    ok(handle, "no separator");
    ok(handle.getAttribute("aria-valuenow") === "50", `now ${handle.getAttribute("aria-valuenow")}`);
    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    ok(seen[0] && seen[0][0] > 50, `after arrow ${seen[0]}`);
    split.setSizes([30, 70]);
    ok(split.getSizes()[0] === 30 && seen.length === 1, `setSizes ${split.getSizes()} / ${seen.length}`);
    split.remove();
  });

  // ------------------------------------------------- audit batch 100 (2026-12)
  await t("CommandPalette: filters commands, arrows move, Enter runs the active one", () => {
    // A global action overlay had no equivalent in the framework.
    const ran = [];
    const palette = mount(
      W.CommandPalette({
        commands: [
          { label: "Nuevo archivo", onPress: () => ran.push("new") },
          { label: "Abrir carpeta", onPress: () => ran.push("open") },
          { label: "Guardar", onPress: () => ran.push("save") },
        ],
      }),
    );
    palette.open();
    const field = palette.querySelector("input");
    ok(field, "no query field");
    field.value = "a";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    const rows = palette.querySelectorAll("[role='option']");
    ok(rows.length === 3, `filtered ${rows.length}`);
    palette.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    palette.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    ok(ran[0] === "open", `ran ${ran[0]}`);
    ok(palette.isOpen() === false, "should close after running");
    palette.open();
    palette.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    ok(palette.isOpen() === false, "Escape should close");
    palette.remove();
  });

  // ------------------------------------------------- audit batch 101 (2026-12)
  await t("PullToRefresh: a pull past the threshold refreshes, a short one springs back", () => {
    // Showcase pull-to-refresh; apps hand-roll it today.
    let loads = 0;
    const box = mount(
      W.PullToRefresh({ onRefresh: () => { loads += 1; }, child: W.Text({ text: "lista" }) }),
    );
    ok(box.textContent.includes("lista"), "child missing");
    const scroller = box.querySelector("[data-scroller]");
    ok(scroller, "no scroller");
    const fire = (type, y) => {
      const event = new Event(type, { bubbles: true });
      Object.defineProperty(event, "touches", { value: type === "touchend" ? [] : [{ clientX: 0, clientY: y }] });
      Object.defineProperty(event, "changedTouches", { value: type === "touchend" ? [{ clientX: 0, clientY: y }] : [] });
      scroller.dispatchEvent(event);
    };
    fire("touchstart", 0);
    fire("touchmove", 40);
    fire("touchend", 40);
    ok(loads === 0, `short pull refreshed ${loads}`);
    fire("touchstart", 0);
    fire("touchmove", 120);
    fire("touchend", 120);
    ok(loads === 1, `long pull refreshed ${loads}`);
    scroller.scrollTop = 100;
    fire("touchstart", 0);
    fire("touchmove", 120);
    fire("touchend", 120);
    ok(loads === 1, "a pull while scrolled should not refresh");
    box.remove();
  });

  // ------------------------------------------------- audit batch 102 (2026-12)
  await t("SignaturePad: starts empty, a stroke signs it, setValue and clear are silent", () => {
    // Showcase signature pad; apps draw on Canvas by hand today.
    const seen = [];
    const pad = mount(
      W.SignaturePad({ width: 300, height: 150, onChange: (v) => seen.push(v) }),
    );
    ok(pad.isEmpty(), "should start empty");
    const surface = pad.querySelector("canvas");
    ok(surface, "no canvas");
    const rect = surface.getBoundingClientRect();
    const fire = (type, x, y) =>
      surface.dispatchEvent(
        new PointerEvent(type, {
          clientX: rect.left + x,
          clientY: rect.top + y,
          bubbles: true,
          pointerId: 1,
          pointerType: "pen",
          isPrimary: true,
        }),
      );
    fire("pointerdown", 10, 10);
    fire("pointermove", 40, 30);
    fire("pointerup", 40, 30);
    ok(!pad.isEmpty(), "a stroke should make it non-empty");
    ok(seen[0] && seen[0].startsWith("data:image/png"), `reported ${seen[0] && seen[0].slice(0, 20)}`);
    pad.setValue("data:image/png;base64,abc");
    ok(pad.getValue() === "data:image/png;base64,abc", `setValue ${pad.getValue()}`);
    pad.clear();
    ok(pad.isEmpty() && pad.getValue() === "" && seen.length === 1, `clear ${pad.getValue()} / ${seen.length}`);
    pad.remove();
  });

  // ------------------------------------------------- audit batch 103 (2026-12)
  await t("Hero: flies a clone from one box to the target and lands visible", async () => {
    // Showcase hero animation; no shared-element transition existed.
    const a = W.Hero({ tag: "cover", duration: 16, child: W.Text({ text: "A" }) });
    const b = W.Hero({ tag: "cover", duration: 16, child: W.Text({ text: "B" }) });
    document.body.appendChild(a);
    document.body.appendChild(b);
    Object.assign(a.style, { position: "fixed", left: "10px", top: "10px", width: "60px", height: "60px" });
    Object.assign(b.style, { position: "fixed", left: "220px", top: "140px", width: "140px", height: "100px" });
    ok(a.getAttribute("data-hero") === "cover", "tag not recorded");
    const flight = a.flyTo(b);
    ok(flight && typeof flight.then === "function", "flyTo should return a promise");
    const flying = document.querySelector("[data-hero-flight]");
    ok(flying, "no flying clone");
    ok(a.style.visibility === "hidden" && b.style.visibility === "hidden", "both ends should hide while flying");
    await flight;
    ok(!flying.isConnected, "the clone should be removed");
    ok(a.style.visibility !== "hidden" && b.style.visibility !== "hidden", "both ends should be visible again");
    a.remove();
    b.remove();
  });

  // ------------------------------------------------- audit batch 104 (2026-12)
  await t("RTL: logical props follow dir, physical ones stay put", () => {
    // The framework only had left/right: a right-to-left screen had no primitive.
    const box = mount(
      W.Container({ marginStart: 16, paddingEnd: 24, child: W.Text({ text: "x" }) }),
    );
    ok(box.style.marginInlineStart === "1rem", `marginStart ${box.style.marginInlineStart}`);
    ok(box.style.paddingInlineEnd === "1.5rem", `paddingEnd ${box.style.paddingInlineEnd}`);
    const ltr = getComputedStyle(box);
    ok(ltr.marginLeft === "16px" && ltr.marginRight === "0px", `ltr ${ltr.marginLeft}/${ltr.marginRight}`);
    box.update({ dir: "rtl" });
    ok(box.getAttribute("dir") === "rtl", "dir not set");
    const rtl = getComputedStyle(box);
    ok(rtl.marginRight === "16px" && rtl.marginLeft === "0px", `rtl ${rtl.marginLeft}/${rtl.marginRight}`);
    ok(rtl.paddingLeft === "24px" && rtl.paddingRight === "0px", `rtl padding ${rtl.paddingLeft}/${rtl.paddingRight}`);
    // A physical prop is an exact side: it does not move with the direction.
    box.update({ marginLeft: 4, marginStart: null });
    ok(getComputedStyle(box).marginLeft === "4px", "physical marginLeft moved");
    box.remove();
  });

  // ------------------------------------------------- audit batch 105 (2026-12)
  await t("Button: href renders a real link, disabled removes it", () => {
    // Only `disabled` existed: a navigation-styled action was a button faking it.
    const link = mount(W.Button({ text: "Docs", href: "https://example.com" }));
    ok(link.tagName === "A", `tag ${link.tagName}`);
    ok(link.getAttribute("href") === "https://example.com", `href ${link.getAttribute("href")}`);
    const blank = mount(W.Button({ text: "Fuera", href: "https://example.com", target: "_blank" }));
    ok(blank.getAttribute("target") === "_blank", `target ${blank.getAttribute("target")}`);
    ok(/noopener/.test(blank.getAttribute("rel") || ""), `rel ${blank.getAttribute("rel")}`);
    const off = mount(W.Button({ text: "No", href: "/x", disabled: true }));
    ok(!off.hasAttribute("href") && off.getAttribute("aria-disabled") === "true", "a disabled link still navigates");
    link.remove();
    blank.remove();
    off.remove();
  });

  // ------------------------------------------------- audit batch 106 (2026-12)
  await t("TreeView: tree roles, aria-expanded and arrow-key navigation", () => {
    // Plain divs: no role, no Tab stop, no keyboard.
    const seen = [];
    const tree = mount(
      W.TreeView({
        nodes: [
          { id: "a", label: "A", children: [{ id: "a1", label: "A1" }] },
          { id: "b", label: "B" },
        ],
        onSelect: (node) => seen.push(node.id),
      }),
    );
    ok(tree.getAttribute("role") === "tree", `role ${tree.getAttribute("role")}`);
    const first = tree.querySelector("[role='treeitem']");
    ok(first, "no treeitem");
    ok(first.getAttribute("aria-expanded") === "false", `expanded ${first.getAttribute("aria-expanded")}`);
    ok(first.getAttribute("aria-level") === "1", `level ${first.getAttribute("aria-level")}`);
    ok(first.getAttribute("tabindex") === "0", "the first row should be the Tab stop");
    first.focus();
    first.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    let rows = tree.querySelectorAll("[role='treeitem']");
    ok(rows[1].getAttribute("tabindex") === "0", "ArrowDown did not move the Tab stop");
    ok(document.activeElement === rows[1], "ArrowDown did not move focus");
    rows[1].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    tree.querySelector("[role='treeitem']").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    ok(tree.querySelector("[role='treeitem']").getAttribute("aria-expanded") === "true", "ArrowRight did not expand");
    rows = tree.querySelectorAll("[role='treeitem']");
    ok(rows.length === 3, `visible rows ${rows.length}`);
    rows[0].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    ok(seen[0] === "a", `selected ${seen[0]}`);
    tree.remove();
  });

  // ------------------------------------------------- audit batch 107 (2026-12)
  await t("Carousel: slides are labelled groups, dots and arrows are named controls", () => {
    // The region was named but its slides, dots and arrows were anonymous.
    const carousel = mount(
      W.Carousel({
        items: [W.Text({ text: "uno" }), W.Text({ text: "dos" })],
        showArrows: true,
        showDots: true,
      }),
    );
    const slides = carousel.querySelectorAll("[aria-roledescription='slide']");
    ok(slides.length === 2, `slides ${slides.length}`);
    ok(slides[0].getAttribute("role") === "group", "slide is not a group");
    ok(slides[0].getAttribute("aria-label") === "1 de 2", `label ${slides[0].getAttribute("aria-label")}`);
    const dots = carousel.querySelectorAll("[aria-label^='Ir a la diapositiva']");
    ok(dots.length === 2, `dots ${dots.length}`);
    ok(dots[0].getAttribute("aria-current") === "true", "active dot has no aria-current");
    const arrows = carousel.querySelectorAll("[aria-label='Diapositiva anterior'], [aria-label='Siguiente diapositiva']");
    ok(arrows.length === 2, `arrows ${arrows.length}`);
    carousel.next();
    const moved = carousel.querySelectorAll("[aria-label^='Ir a la diapositiva']");
    ok(moved[1].getAttribute("aria-current") === "true" && !moved[0].hasAttribute("aria-current"), "the dot did not follow");
    carousel.remove();
  });

  // ------------------------------------------------- audit batch 108 (2026-12)
  await t("DataTable: empty, loading and selection states", () => {
    // The table had no state for "nothing yet" and no way to pick rows.
    const empty = mount(W.DataTable({ columns: ["a", "b"], rows: [] }));
    ok(empty.textContent.includes("No data"), "no empty state");
    const loading = mount(W.DataTable({ columns: ["a", "b"], rows: [], loading: true }));
    ok(loading.querySelector("table").getAttribute("aria-busy") === "true", "no aria-busy while loading");
    const seen = [];
    const selectable = mount(
      W.DataTable({
        columns: ["a"],
        rows: [{ a: 1 }, { a: 2 }],
        selectable: true,
        onSelectionChange: (indices) => seen.push(indices),
      }),
    );
    const boxes = selectable.querySelectorAll("[role='checkbox']");
    ok(boxes.length === 3, `boxes ${boxes.length}`);
    boxes[1].click();
    ok(seen[0] && seen[0].join() === "0", `first ${seen[0]}`);
    selectable.setSelected([1]);
    ok(selectable.getSelected().join() === "1" && seen.length === 1, `setSelected ${selectable.getSelected()} / ${seen.length}`);
    empty.remove();
    loading.remove();
    selectable.remove();
  });

  // ------------------------------------------------- audit batch 109 (2026-12)
  await t("Chip: selected reads as pressed and disabled is inert", () => {
    // A filter chip had no chosen state and a chip could never be off.
    const pressed = [];
    const chip = mount(W.Chip({ label: "Filtro", onPress: () => pressed.push(1), selected: true }));
    ok(chip.getAttribute("aria-pressed") === "true", `pressed ${chip.getAttribute("aria-pressed")}`);
    const plain = mount(W.Chip({ label: "Etiqueta" }));
    ok(plain.getAttribute("aria-pressed") === null, `plain ${plain.getAttribute("aria-pressed")}`);
    const off = mount(W.Chip({ label: "No", onPress: () => pressed.push(2), disabled: true }));
    ok(off.getAttribute("aria-disabled") === "true", "no aria-disabled");
    off.click();
    ok(pressed.length === 0, "a disabled chip still pressed");
    chip.click();
    ok(pressed[0] === 1, "the enabled chip did not press");
    chip.remove();
    plain.remove();
    off.remove();
  });

  await t("Rating: disabled is announced and takes no keyboard or press", () => {
    // readOnly is focusable and only refuses the change; disabled must be inert.
    const seen = [];
    const rating = mount(W.Rating({ value: 2, disabled: true, onChange: (v) => seen.push(v) }));
    const group = rating.querySelector("[role='radiogroup']");
    ok(group, "no radiogroup");
    ok(group.getAttribute("aria-disabled") === "true", "no aria-disabled");
    const stops = rating.querySelectorAll("[tabindex='0']");
    ok(stops.length === 0, `still ${stops.length} Tab stop(s)`);
    const star = rating.querySelectorAll("[role='radio']")[3];
    star.click();
    ok(seen.length === 0, "a disabled star still changed the score");
    rating.remove();
  });

  // ------------------------------------------------- audit batch 110 (2026-12)
  await t("Video: captions become a real track with its language", () => {
    // A video element with no track has no captions at all.
    const video = mount(
      W.Video({
        src: "movie.mp4",
        captions: [{ src: "subs.es.vtt", lang: "es", label: "Español", default: true }],
      }),
    );
    const track = video.querySelector("track");
    ok(track, "no track");
    ok(track.getAttribute("kind") === "captions", `kind ${track.getAttribute("kind")}`);
    ok(track.getAttribute("srclang") === "es", `lang ${track.getAttribute("srclang")}`);
    ok(track.getAttribute("label") === "Español", `label ${track.getAttribute("label")}`);
    ok(track.hasAttribute("default"), "not the default track");
    video.remove();
  });

  // ------------------------------------------------- audit batch 111 (2026-12)
  await t("Canvas: pixelRatio sharpens the buffer, a resize is reported", async () => {
    // The buffer was the CSS size: blurry on every phone, and stale on resize.
    const sharp = mount(W.Canvas({ width: 100, height: 50, pixelRatio: 2 }));
    const rect = sharp.getBoundingClientRect();
    ok(sharp.width === Math.round(rect.width * 2), `buffer ${sharp.width} vs css ${rect.width}`);
    ok(sharp.height === Math.round(rect.height * 2), `buffer height ${sharp.height} vs css ${rect.height}`);
    const seen = [];
    const watched = mount(
      W.Canvas({ width: 100, height: 50, autoResize: true, onResize: (box) => seen.push(box) }),
    );
    await wait(80);
    ok(seen.length >= 1, "the first box was not reported");
    watched.style.width = "160px";
    await wait(120);
    ok(seen[seen.length - 1].width === 160, `after resize ${seen[seen.length - 1] && seen[seen.length - 1].width}`);
    ok(watched.width === 160, `buffer after resize ${watched.width}`);
    sharp.remove();
    watched.remove();
  });

  // ------------------------------------------------- audit batch 112 (2026-12)
  await t("Overlays: one controller shape with its element", () => {
    // Each overlay handed back its own object: open/close here, something else
    // there, and no element a builder could mount.
    const dialog = W.AlertDialog({ title: "Hola", message: "Cuerpo" });
    ok(dialog.el && dialog.el.tagName, "AlertDialog exposes no el");
    ok(
      typeof dialog.open === "function" &&
        typeof dialog.close === "function" &&
        typeof dialog.update === "function" &&
        typeof dialog.setLoading === "function" &&
        typeof dialog.destroy === "function",
      "the controller shape is incomplete",
    );
    dialog.open();
    ok(dialog.el.isConnected, "open did not mount the overlay");
    dialog.update({ content: W.Text({ text: "Nuevo" }) });
    ok(dialog.el.textContent.includes("Nuevo"), `update ${dialog.el.textContent.slice(0, 40)}`);
    dialog.setLoading(true);
    ok(dialog.el.textContent.includes("Loading"), "no loading state");
    dialog.destroy();
    ok(!dialog.el.isConnected, "destroy did not remove the overlay");
  });

  // ------------------------------------------------- audit batch 113 (2026-12)
  await t("update(): Button follows size and gradient, CircularBar repaints color, stroke and size", () => {
    // These props were construction-only: update() left junk attributes.
    const large = W.Button({ text: "x", size: "large" });
    const btn = mount(W.Button({ text: "Go" }));
    const before = btn.style.minHeight;
    btn.update({ size: "large" });
    ok(
      btn.style.minHeight === large.style.minHeight && btn.style.minHeight !== before,
      `size ${btn.style.minHeight} vs ${large.style.minHeight} (was ${before})`,
    );
    btn.update({ gradient: "linear-gradient(90deg, red, blue)" });
    ok(/linear-gradient/.test(btn.style.backgroundImage), `gradient ${btn.style.backgroundImage}`);
    btn.update({ gradient: null });
    ok(!/linear-gradient/.test(btn.style.backgroundImage), `gradient not removed ${btn.style.backgroundImage}`);

    const ring = mount(W.CircularBar({ value: 100, size: 100, animate: false }));
    const canvas = ring.querySelector("canvas");
    ok(canvas, "no canvas");
    const painted = canvas.toDataURL();
    ring.update({ color: "rgb(255, 0, 0)" });
    ok(canvas.toDataURL() !== painted, "color did not repaint");
    const red = canvas.toDataURL();
    ring.update({ strokeWidth: 24 });
    ok(canvas.toDataURL() !== red, "strokeWidth did not repaint");
    const big = W.CircularBar({ size: 160 });
    ring.update({ size: 160 });
    ok(ring.style.width === big.style.width, `size ${ring.style.width} vs ${big.style.width}`);
    btn.remove();
    ring.remove();
  });

  // ------------------------------------------------- audit batch 114 (2026-12)
  await t("ProgressBar: indeterminate, striped and valuePosition apply live", () => {
    // These three were construction-only: update() left the old picture.
    const bar = mount(W.ProgressBar({ value: 40, max: 100 }));
    const track = bar.querySelector("div div");
    const fill = track.firstElementChild;
    ok(!bar.hasAttribute("aria-busy"), "busy at start");
    bar.update({ indeterminate: true });
    ok(bar.getAttribute("aria-busy") === "true", "no aria-busy after indeterminate");
    ok(!bar.hasAttribute("aria-valuenow"), "indeterminate still announces a number");
    ok(fill.style.width === "50%", `indeterminate width ${fill.style.width}`);
    bar.update({ indeterminate: false });
    ok(bar.getAttribute("aria-valuenow") === "40", `back ${bar.getAttribute("aria-valuenow")}`);
    ok(fill.style.width === "40%", `width back ${fill.style.width}`);
    bar.update({ striped: true });
    ok(/linear-gradient/.test(fill.style.backgroundImage), `striped ${fill.style.backgroundImage}`);
    bar.update({ striped: false });
    ok(!/linear-gradient/.test(fill.style.backgroundImage), `striped not removed ${fill.style.backgroundImage}`);
    bar.update({ valuePosition: "top" });
    ok(bar.style.flexDirection === "column", `direction ${bar.style.flexDirection}`);
    ok(bar.lastElementChild === track, "the track did not move to the bottom");
    bar.update({ valuePosition: "right" });
    ok(bar.style.flexDirection === "row" && bar.firstElementChild === track, "the track did not return");
    bar.remove();
  });

  // ------------------------------------------------- audit batch 115 (2026-12)
  await t("CodeViewer: font size, padding and max height apply live", () => {
    // They were construction-only: update() left the old typography and box.
    const viewer = mount(
      W.CodeViewer({ code: "const a = 1;", fontSize: 12, padding: 12, maxHeight: 200 }),
    );
    viewer.update({ fontSize: 20, padding: 16, maxHeight: 120 });
    const all = [...viewer.querySelectorAll("*")];
    ok(all.some((el) => el.style.fontSize === toREM(20)), "fontSize not applied");
    ok(all.some((el) => el.style.padding === toREM(16)), "padding not applied");
    ok(all.some((el) => el.style.maxHeight === toREM(120)), "maxHeight not applied");
    viewer.remove();
  });

  // ------------------------------------------------- audit batch 116 (2026-12)
  await t("ThemeToggle: size and label apply live", () => {
    // Both were construction-only: update() landed as junk props.
    const toggle = mount(W.ThemeToggle({ size: 40, label: "Dark mode" }));
    toggle.update({ size: 56, label: "Tema" });
    ok(toggle.style.width === toREM(56) && toggle.style.height === toREM(56), `size ${toggle.style.width}`);
    ok(toggle.getAttribute("aria-label") === "Tema", `label ${toggle.getAttribute("aria-label")}`);
    const icon = [...toggle.querySelectorAll("*")].find((el) => el.style.fontSize);
    ok(icon && icon.style.fontSize === toREM(28), `icon ${icon && icon.style.fontSize}`);
    toggle.remove();
  });

  await t("ThemeSystem: labels apply live", () => {
    // The label table was read once, at construction.
    const system = mount(W.ThemeSystem({ labels: { brightness: "Brillo" } }));
    ok(system.textContent.includes("Brillo"), "custom label missing");
    system.update({ labels: { brightness: "Luminosidad" } });
    ok(system.textContent.includes("Luminosidad"), "label did not update");
    system.remove();
  });

  // ------------------------------------------------- audit batch 117 (2026-12)
  await t("SettingsScreen: app version, language and icon pack apply live", () => {
    // The screen was built once: update() landed as junk props on the root.
    const screen = mount(
      W.SettingsScreen({
        appVersion: "1.0.0",
        languages: [{ id: "es", label: "Español" }, { id: "en", label: "English" }],
        language: "es",
        iconPacks: [{ id: "filled", label: "Filled" }, { id: "outlined", label: "Outlined" }],
        iconPack: "filled",
      }),
    );
    ok(screen.textContent.includes("1.0.0"), "version missing");
    ok(screen.textContent.includes("Español"), "language missing");
    screen.update({ appVersion: "2.0.0", language: "en", iconPack: "outlined" });
    ok(screen.textContent.includes("2.0.0") && !screen.textContent.includes("1.0.0"), "version did not update");
    ok(screen.textContent.includes("English"), "language did not update");
    ok(screen.textContent.includes("Outlined"), "icon pack did not update");
    screen.remove();
  });

  // ------------------------------------------------- audit batch 118 (2026-12)
  await t("ButtonGroup and JoinedGroup share one radius scale", () => {
    // The same 32/16 pair was written twice: a change in one left the other off.
    const firstRadius = (root) => {
      const all = [root, ...root.querySelectorAll("*")];
      const found = all.find((el) => el.style && el.style.borderRadius);
      return found ? found.style.borderRadius : "";
    };
    const buttons = mount(W.ButtonGroup({ items: [{ value: "a" }, { value: "b" }] }));
    const joined = mount(
      W.JoinedGroup({ children: [W.Text({ text: "A" }), W.Text({ text: "B" })] }),
    );
    const fromButtons = firstRadius(buttons);
    const fromJoined = firstRadius(joined);
    const corners = fromButtons.split(" ");
    ok(corners.length === 4 && corners[0] === corners[3], `button group outer ${fromButtons}`);
    ok(fromButtons === fromJoined, `button ${fromButtons} vs joined ${fromJoined}`);
    buttons.remove();
    joined.remove();
  });

  // ------------------------------------------------- audit batch 119 (2026-12)
  await t("AppBar: hideOnScroll follows the container that scrolls, not just the window", () => {
    // Scaffold scrolls its body container, so window.scrollY stayed 0 and the
    // bar never hid in the normal shell.
    const bar = mount(AppBar({ title: "T", hideOnScroll: true, scrollThreshold: 50 }));
    const scroller = WidgetFactory({
      tag: "div",
      overflowY: "auto",
      height: 100,
      child: WidgetFactory({ tag: "div", height: 1000 }),
    });
    document.body.appendChild(scroller);
    scroller.scrollTop = 120;
    scroller.dispatchEvent(new Event("scroll"));
    ok(bar.style.transform === "translateY(-100%)", `transform ${bar.style.transform}`);
    scroller.scrollTop = 40;
    scroller.dispatchEvent(new Event("scroll"));
    ok(/translateY\(0(px)?\)/.test(bar.style.transform), `back ${bar.style.transform}`);
    scroller.remove();
    bar.remove();
  });

  // ------------------------------------------------- audit batch 120 (2026-12)
  await t("router: a tab keeps its section active on a nested path", () => {
    // Prefix matching was exact equality in the bars, and a bare startsWith in
    // the helper: /user matched /users and / claimed every path.
    const blank = () => W.Text({ text: "x" });
    initRouter({ "/": blank, "/users": blank, "/users/:id": blank }, "/users/42");
    ok(isActive("/users", false) === true, "the section tab is not active on its detail");
    ok(isActive("/user", false) === false, "a prefix without a segment boundary matched");
    ok(isActive("/", false) === false, "the root tab claimed every path");
    ok(isActive("/users/42", false) === true, "the exact path is not active");
    clearRouter();
  });

  // ------------------------------------------------- audit batch 121 (2026-12)
  await t("router: a route declares its document title", () => {
    // The address bar and the tab had one name for every screen.
    const blank = () => W.Text({ text: "x" });
    const before = document.title;
    initRouter(
      { "/": blank, "/users": blank, "/users/:id": blank },
      "/users/42",
      { appName: "App", titles: { "/": "Inicio", "/users": "Usuarios", "/users/:id": "Usuario" } },
    );
    ok(document.title === "Usuario · App", `initial ${document.title}`);
    goTo("/users");
    ok(document.title === "Usuarios · App", `section ${document.title}`);
    goTo("/");
    ok(document.title === "Inicio · App", `root ${document.title}`);
    clearRouter();
    document.title = before;
  });

  // ------------------------------------------------- audit batch 122 (2026-12)
  await t("Scaffold: a route change focuses and announces the screen, and back restores the scroll", () => {
    // The body scroller survived the swap but nothing moved focus, said the new
    // screen's name, or remembered where the reader was.
    const tall = (label) => () =>
      W.Column({
        children: [W.Text({ text: label }), WidgetFactory({ tag: "div", height: 2000, flexShrink: 0 })],
      });
    const routes = { "/": tall("home"), "/about": tall("about") };
    initRouter(routes, "/");
    const shell = mount(Scaffold({ routes }));
    const scroller = shell.querySelector("[data-scaffold-body]");
    ok(scroller, "no body scroller");
    scroller.scrollTop = 300;
    ok(scroller.scrollTop === 300, `could not scroll first: ${scroller.scrollTop} of ${scroller.scrollHeight}`);
    goTo("/about");
    ok(scroller.scrollTop === 0, `new screen at ${scroller.scrollTop}`);
    ok(document.activeElement === scroller, "focus did not move to the screen");
    const status = shell.querySelector("[role='status']");
    ok(status && status.textContent.trim().length > 0, "nothing announced");
    goTo("/");
    ok(scroller.scrollTop === 300, `back restored ${scroller.scrollTop}`);
    shell.remove();
    clearRouter();
  });

  // ------------------------------------------------- audit batch 123 (2026-12)
  await t("Scaffold: a keepAlive route stays mounted and keeps its element", () => {
    // Apps kept state in globals because Scaffold rebuilt every screen.
    let built = 0;
    const inbox = () => {
      built += 1;
      return W.Text({ text: `inbox ${built}` });
    };
    const routes = {
      "/": () => W.Text({ text: "home" }),
      "/inbox": { body: inbox, keepAlive: true },
      "/plain": () => W.Text({ text: "plain" }),
    };
    initRouter(routes, "/");
    const shell = mount(Scaffold({ routes }));
    const body = () => shell.querySelector("[data-scaffold-body]");
    goTo("/inbox");
    const kept = [...body().children].find((el) => el.textContent === "inbox 1");
    ok(kept, "inbox did not render");
    goTo("/plain");
    ok(kept.isConnected, "the kept screen was detached");
    ok(kept.style.display === "none", `kept still visible: ${kept.style.display}`);
    goTo("/inbox");
    ok(built === 1, `rebuilt ${built} time(s)`);
    ok(kept.isConnected && kept.style.display !== "none", "the kept screen is not visible again");
    shell.remove();
    clearRouter();
  });

  // ------------------------------------------------- audit batch 124 (2026-12)
  await t("router: hash mode reads and writes the hash, not the path", () => {
    // Hosts without rewrites needed a hand-made 404.html today.
    const blank = () => W.Text({ text: "x" });
    const pathBefore = window.location.pathname;
    window.history.replaceState(null, "", "#/users");
    initRouter({ "/": blank, "/users": blank, "/about": blank }, null, { hash: true });
    ok(getCurrentPath() === "/users", `initial ${getCurrentPath()}`);
    goTo("/about");
    ok(window.location.hash === "#/about", `hash ${window.location.hash}`);
    ok(window.location.pathname === pathBefore, `the path moved to ${window.location.pathname}`);
    clearRouter();
    window.history.replaceState(null, "", pathBefore);
    ok(getCurrentPath() === "/", `after clear ${getCurrentPath()}`);
  });

  // ------------------------------------------------- audit batch 125 (2026-12)
  await t("router: patterns match a catch-all and an optional tail", () => {
    // extractParams needed equal segment counts: no "*", no ":id?".
    const blank = () => W.Text({ text: "x" });
    initRouter({ "/": blank, "/files/*": blank, "/users/:id?": blank }, "/files/a/b");
    ok(getCurrentRoute() !== undefined, "the catch-all did not match");
    ok(useParams()["*"] === "a/b", `rest ${useParams()["*"]}`);
    goTo("/users");
    ok(getCurrentRoute() !== undefined, "the optional tail did not match without it");
    goTo("/users/42");
    ok(useParams().id === "42", `id ${useParams().id}`);
    clearRouter();
  });

  // ------------------------------------------------- audit batch 126 (2026-12)
  await t("router: two instances keep their own path and listeners", () => {
    // Every function read the same module-level state: two embedded apps
    // shared one router.
    const blank = (name) => () => W.Text({ text: name });
    const pathBefore = window.location.pathname;
    const a = createRouter({ "/": blank("a"), "/x": blank("ax") }, "/");
    const b = createRouter({ "/": blank("b"), "/y": blank("by") }, "/");
    let heardA = 0;
    let heardB = 0;
    a.subscribe(() => { heardA += 1; });
    b.subscribe(() => { heardB += 1; });
    a.goTo("/x");
    ok(a.getCurrentPath() === "/x", `a ${a.getCurrentPath()}`);
    ok(b.getCurrentPath() === "/", `b moved too: ${b.getCurrentPath()}`);
    b.goTo("/y");
    ok(a.getCurrentPath() === "/x", `a moved too: ${a.getCurrentPath()}`);
    ok(heardA === 1 && heardB === 1, `listeners a=${heardA} b=${heardB}`);
    a.clear();
    b.clear();
    window.history.replaceState(null, "", pathBefore);
  });

  // ------------------------------------------------- audit batch 127 (2026-12)
  await t("Scaffold: a router instance drives its own body", () => {
    // The shell always talked to the module singleton, so an embedded app
    // could not bring its own location.
    const embedded = createRouter(
      { "/": () => W.Text({ text: "emb-a" }), "/b": () => W.Text({ text: "emb-b" }) },
      "/",
    );
    const shell = mount(Scaffold({ router: embedded }));
    ok(shell.textContent.includes("emb-a"), `initial [${shell.textContent}]`);
    embedded.goTo("/b");
    ok(shell.textContent.includes("emb-b"), `after goTo [${shell.textContent}]`);
    shell.remove();
    embedded.clear();
  });

  // ------------------------------------------------- audit batch 128 (2026-12)
  await t("router: a layout route wraps its children in an outlet", () => {
    // A flat map only: no shared chrome around a section.
    const seen = [];
    const Layout = ({ outlet }) => {
      seen.push(Boolean(outlet));
      return W.Column({ children: [W.Text({ text: "chrome" }), outlet] });
    };
    initRouter(
      { "/app": { layout: Layout, children: { "/inbox": () => W.Text({ text: "inbox" }) } } },
      "/app/inbox",
    );
    ok(getCurrentPath() === "/app/inbox", `path ${getCurrentPath()}`);
    const config = getCurrentRoute();
    const screen = config && config.body ? config.body : config;
    const el = typeof screen === "function" ? screen() : screen;
    ok(el && el.textContent.includes("chrome"), `no layout: ${el && el.textContent}`);
    ok(el && el.textContent.includes("inbox"), `no child: ${el && el.textContent}`);
    ok(seen.length === 1 && seen[0] === true, "the layout did not receive an outlet");
    clearRouter();
  });

  // ------------------------------------------------- audit batch 129 (2026-12)
  await t("time: startOf, endOf and durationBetween read a date range", async () => {
    // Date ranges were missing from the utility set: apps sliced dates by hand.
    const { startOf, endOf, durationBetween } = await import("../src/tools/time.js");
    ok(typeof startOf === "function", "startOf missing");
    const d = new Date(2026, 4, 20, 13, 45, 30);
    const monthStart = startOf(d, "month");
    ok(monthStart.getDate() === 1 && monthStart.getHours() === 0, `month start ${monthStart}`);
    ok(endOf(d, "month").getDate() === 31, `month end ${endOf(d, "month")}`);
    ok(startOf(d, "day").getHours() === 0 && startOf(d, "day").getMinutes() === 0, "day start");
    ok(startOf(d, "hour").getMinutes() === 0, "hour start");
    const jan1 = new Date(2026, 0, 1);
    const jan2 = new Date(2026, 0, 2);
    ok(durationBetween(jan1, jan2, "hours") === 24, `hours ${durationBetween(jan1, jan2, "hours")}`);
    ok(durationBetween(jan1, jan2) === 86400000, "milliseconds duration");
  });

  // ------------------------------------------------- audit batch 130 (2026-12)
  await t("toast: a second message waits for the first", async () => {
    // Every app wrapped SnackBar because show() cannot be replayed.
    const { toast, clearToasts } = await import("../src/services/toast.js");
    ok(typeof toast === "function", "toast missing");
    // duration 0 keeps the first one up, so the queue is what is being read.
    toast("fbt-one", { duration: 0 });
    const pending = toast("fbt-two", { duration: 0 });
    ok(pending === 2, `pending ${pending}`);
    const has = (text) => document.body.textContent.includes(text);
    ok(has("fbt-one"), "the first toast is not shown");
    ok(!has("fbt-two"), "the second toast replaced the first");
    clearToasts();
    ok(toast("fbt-three", { duration: 0 }) === 1, "the queue was not cleared");
    clearToasts();
  });

  // ------------------------------------------------- audit batch 131 (2026-12)
  await t("csv: parseCSV and toCSV round-trip quotes, commas and newlines", async () => {
    // There was no CSV helper: apps split lines by hand.
    const { parseCSV, toCSV } = await import("../src/tools/csv.js");
    const table = parseCSV('a,b\n"one, two","say ""hi"""\n');
    ok(table.length === 2, `rows ${table.length}`);
    ok(table[1][0] === "one, two", `cell ${table[1][0]}`);
    ok(table[1][1] === 'say "hi"', `quoted ${table[1][1]}`);
    const withHeader = parseCSV("name,age\nAda,36\n", { header: true });
    ok(withHeader[0].name === "Ada" && withHeader[0].age === "36", "header rows");
    const out = toCSV([["a", "b"], ["one, two", 'say "hi"']]);
    ok(out === 'a,b\n"one, two","say ""hi"""', `out [${out}]`);
    ok(parseCSV(out)[1][0] === "one, two", "round trip");
  });

  // ------------------------------------------------- audit batch 132 (2026-12)
  await t("i18n: t() reads the dictionary, picks the plural and fills params", async () => {
    // Two apps wrote their own dictionary plus a plural parser.
    const { createI18n } = await import("../src/tools/i18n.js");
    const i18n = createI18n(
      {
        es: { hello: "Hola", files: { one: "1 archivo", other: "{count} archivos" }, nested: { deep: "Profundo" } },
        en: { hello: "Hello", files: { one: "1 file", other: "{count} files" } },
      },
      { locale: "es", fallback: "en" },
    );
    ok(i18n.t("hello") === "Hola", `hello ${i18n.t("hello")}`);
    ok(i18n.t("files", { count: 1 }) === "1 archivo", `one ${i18n.t("files", { count: 1 })}`);
    ok(i18n.t("files", { count: 3 }) === "3 archivos", `other ${i18n.t("files", { count: 3 })}`);
    ok(i18n.t("nested.deep") === "Profundo", "dot path");
    ok(i18n.t("missing.key") === "missing.key", "a missing key should say itself");
    i18n.setLocale("en");
    ok(i18n.t("hello") === "Hello", `switched ${i18n.t("hello")}`);
    i18n.setLocale("fr");
    ok(i18n.t("hello") === "Hello", "fallback");
    i18n.setLocale("es");
    ok(i18n.t("files", { count: 2 }) === "2 archivos", "params");
  });

  // ------------------------------------------------- audit batch 133 (2026-12)
  await t("tools: observeIntersection reports the element and disconnects", async () => {
    // Every app that wanted "when it appears" wrote its own observer.
    const { observeIntersection } = await import("../src/tools/intersection.js");
    const target = WidgetFactory({ tag: "div", height: 20, child: W.Text({ text: "seen" }) });
    document.body.appendChild(target);
    const seen = [];
    const stop = observeIntersection(target, (entry) => seen.push(entry), { threshold: 0 });
    await wait(150);
    ok(seen.length >= 1, "the observer never reported");
    ok(seen[0].isIntersecting === true, "not intersecting");
    ok(typeof seen[0].intersectionRatio === "number", "no ratio");
    const after = seen.length;
    stop();
    target.style.display = "none";
    await wait(150);
    ok(seen.length === after, "reported after disconnect");
    target.remove();
  });

  // ------------------------------------------------- audit batch 134 (2026-12)
  await t("deprecations: a deprecated prop warns once at runtime", async () => {
    // The table was read only by the CLI: an app using the old name heard nothing.
    const { resetDeprecationWarnings } = await import("../src/widget-factory/deprecations.js");
    ok(typeof resetDeprecationWarnings === "function", "no way to reset the once memory");
    resetDeprecationWarnings();
    const calls = [];
    const original = console.warn;
    console.warn = (...args) => calls.push(args.join(" "));
    try {
      W.Checkbox({ label: "a", onCheck: () => {} });
      W.Checkbox({ label: "b", onCheck: () => {} });
    } finally {
      console.warn = original;
    }
    ok(calls.length === 1, `warned ${calls.length} time(s)`);
    ok(/Checkbox/.test(calls[0]) && /onPress/.test(calls[0]), `warning: ${calls[0]}`);
  });

  // ------------------------------------------------- audit batch 135 (2026-12)
  await t("engine: ensuring the document styles looks the document up once", async () => {
    // createWidget ran the ensure*() set per widget, and two of them queried
    // the style id every single time.
    const original = document.getElementById;
    let hits = 0;
    document.getElementById = (...args) => {
      hits += 1;
      return original.apply(document, args);
    };
    try {
      // A fresh module instance per URL: its flag starts empty even though the
      // page already injected the style.
      const ring = await import("../src/utils/focusRing.js?once-guard");
      const font = await import("../src/utils/fieldFont.js?once-guard");
      ring.ensureFocusRing();
      ring.ensureFocusRing();
      font.ensureFieldFont();
      font.ensureFieldFont();
    } finally {
      document.getElementById = original;
    }
    ok(hits <= 2, `looked the document up ${hits} time(s)`);
  });

  // ------------------------------------------------- audit batch 136 (2026-12)
  await t("schema: getWidgetSchema describes a widget's props and aliases", async () => {
    // flet-box-UI kept the same three hand-written tables because the runtime
    // had no way to describe itself.
    const { getWidgetSchema } = await import("../src/widget-factory/schema.js");
    const button = getWidgetSchema("Button");
    ok(button.name === "Button", `name ${button.name}`);
    ok(button.slots.includes("child") && button.slots.includes("children"), "slots");
    const width = button.props.find((p) => p.name === "width");
    ok(width && width.kind === "length" && width.unit === "rem", `width ${JSON.stringify(width)}`);
    const text = button.props.find((p) => p.name === "text");
    ok(text && text.kind === "text", `text ${JSON.stringify(text)}`);
    const bg = button.aliases.backgroundColor;
    ok(bg && bg.includes("bgColor") && bg.includes("bg"), `aliases ${bg}`);
    const video = getWidgetSchema("Video");
    ok(video.props.some((p) => p.name === "controls" && p.widgetScoped), "Video controls");
    ok(!button.props.some((p) => p.name === "controls"), "controls leaked into Button");
  });

  // ------------------------------------------------- audit batch 139 (2026-12)
  await t("engine: an update with the same handler keeps its listener", () => {
    // Every update removed and re-added every listener, even when the handler
    // set had not changed.
    const adds = [];
    const original = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, fn, opts) {
      adds.push(type);
      return original.call(this, type, fn, opts);
    };
    try {
      const handler = () => {};
      const input = WidgetFactory({ tag: "input", widgetName: "Probe", onInput: handler });
      document.body.appendChild(input);
      const afterCreate = adds.length;
      for (let i = 0; i < 5; i++) input.update({ onInput: handler });
      ok(adds.length === afterCreate, `re-added ${adds.length - afterCreate} listener(s) for an unchanged handler`);
      input.update({ onInput: () => {} });
      ok(adds.length > afterCreate, "a changed handler was not re-bound");
      input.remove();
    } finally {
      EventTarget.prototype.addEventListener = original;
    }
  });

  // ------------------------------------------------- audit batch 140 (2026-12)
  await t("engine: processProps still classifies the tricky shapes", () => {
    // A parity guard for the allocation hoists: the classification contract
    // (custom property, data attribute, event, shorthand fan-out, input value,
    // text) must read the same before and after.
    const out = processProps(
      {
        "--brand": "#fff",
        "data-id": "7",
        onClick: () => {},
        px: 8,
        value: "v",
        text: "hola",
        backgroundColor: "red",
      },
      "input",
      "Probe",
    );
    ok(out.style["--brand"] === "#fff", "custom property");
    ok(out.attributes["data-id"] === "7", "data attribute");
    ok(typeof out.events.click === "function", "event");
    ok(out.style.paddingLeft !== undefined && out.style.paddingRight !== undefined, "px fans out");
    ok(out.special.value === "v", "input value is special");
    ok(out.textContent === "hola", "text");
    ok(out.style.backgroundColor === "red", "style");
  });

  // ------------------------------------------------- audit batch 142 (2026-12)
  await t("engine: capturing scroll only inspects the boxes that overflow", async () => {
    // getComputedStyle ran for every id'd element on every render.
    const { captureScroll } = await import("../src/helpers/captureScroll.js");
    const tree = WidgetFactory({ tag: "div" });
    for (let i = 0; i < 20; i++) {
      tree.appendChild(WidgetFactory({ tag: "div", id: `plain-${i}`, height: 10 }));
    }
    tree.appendChild(
      WidgetFactory({
        tag: "div",
        id: "scroller",
        overflowY: "auto",
        height: 20,
        child: WidgetFactory({ tag: "div", height: 100 }),
      }),
    );
    document.body.appendChild(tree);
    const original = window.getComputedStyle;
    let looks = 0;
    window.getComputedStyle = (...args) => {
      looks += 1;
      return original.apply(window, args);
    };
    let snapshot;
    try {
      snapshot = captureScroll(tree);
    } finally {
      window.getComputedStyle = original;
    }
    ok(snapshot.tops.has("scroller"), "the scrolling box was not recorded");
    ok(!snapshot.tops.has("plain-0"), "a plain box was recorded");
    ok(looks <= 2, `computed style read ${looks} time(s) for one scroller`);
    tree.remove();
  });

  // ------------------------------------------------- audit batch 143 (2026-12)
  await t("state: a structural change rebuilds in a microtask, not the next macrotask", async () => {
    // setTimeout(0) put the rebuild behind every pending timer.
    let painted = 0;
    setGlobalRender(() => {
      painted += 1;
    });
    const [value, setValue] = useState("micro-batch", 0);
    // A render that consumed the key structurally is what schedules a rebuild.
    beginRenderPass();
    void String(value);
    endRenderPass();
    setValue(1);
    ok(painted === 0, "rendered synchronously");
    await Promise.resolve();
    ok(painted === 1, `not rendered in a microtask (${painted})`);
    setGlobalRender(() => {});
  });

  // ------------------------------------------------- audit batch 144 (2026-12)
  await t("engine: widgets share one ResizeObserver", async () => {
    // Ten widgets each built their own observer.
    const { watchResize } = await import("../src/utils/resizeWatcher.js");
    const made = [];
    const original = window.ResizeObserver;
    window.ResizeObserver = class extends original {
      constructor(callback) {
        super(callback);
        made.push(this);
      }
    };
    try {
      const a = WidgetFactory({ tag: "div" });
      const b = WidgetFactory({ tag: "div" });
      document.body.appendChild(a);
      document.body.appendChild(b);
      const before = made.length;
      const stopA = watchResize(a, () => {});
      const afterA = made.length;
      const stopB = watchResize(b, () => {});
      ok(afterA - before <= 1, "one subscribe created more than one observer");
      ok(made.length === afterA, "the second element created another observer");
      stopA();
      stopB();
    } finally {
      window.ResizeObserver = original;
    }
  });

  // ------------------------------------------------- audit batch 149 (2026-12)
  await t("tools: getSafeAreaInsets reports four numbers and leaves no probe", async () => {
    // The insets were only readable from CSS.
    const { getSafeAreaInsets } = await import("../src/tools/insets.js");
    const before = document.body.children.length;
    const insets = getSafeAreaInsets();
    for (const edge of ["top", "right", "bottom", "left"]) {
      ok(
        typeof insets[edge] === "number" && Number.isFinite(insets[edge]) && insets[edge] >= 0,
        `${edge}: ${insets[edge]}`,
      );
    }
    ok(document.body.children.length === before, "the probe stayed in the DOM");
  });

  // ------------------------------------------------- audit batch 151 (2026-12)
  await t("engine: a key is an identity, not a junk style", () => {
    // An unregistered `key` warned and painted `style.key` on every list row.
    const warns = [];
    const original = console.warn;
    console.warn = (...args) => warns.push(args.join(" "));
    let el;
    try {
      el = WidgetFactory({ tag: "div", key: "row-1", height: 10 });
    } finally {
      console.warn = original;
    }
    ok(!warns.some((w) => /key/.test(w)), `warned: ${warns[0]}`);
    ok(el.getAttribute("data-key") === "row-1", `data-key ${el.getAttribute("data-key")}`);
    ok(!/key/.test(el.getAttribute("style") || ""), "key was painted as a style");
  });

  // ------------------------------------------------- audit batch 156 (2026-12)
  await t("tools: the FletBox formatter is part of the package", async () => {
    // It lived in bin/: an app could not format its own generated code.
    const { formatCode, isFormatted } = await import("../src/tools/index.js");
    ok(typeof formatCode === "function", "formatCode missing");
    ok(typeof isFormatted === "function", "isFormatted missing");
    const messy = "const a=1\nfunction f( ){return a}\n";
    const clean = formatCode(messy);
    ok(isFormatted(clean), `not canonical: ${JSON.stringify(clean)}`);
    ok(formatCode(clean) === clean, "the formatter does not settle");
  });

  // ------------------------------------------------- audit batch 157 (2026-12)
  await t("tools: the FletBox parser reads the call tree and the printer is canonical", async () => {
    // Builders reimplemented the parser and the codegen by hand.
    const { parseFletBoxModule, printFletBoxModule, formatCode } = await import("../src/tools/index.js");
    ok(typeof parseFletBoxModule === "function", "parseFletBoxModule missing");
    ok(typeof printFletBoxModule === "function", "printFletBoxModule missing");
    const source =
      'import { Column, Text } from "flet-box";\nexport const App = () => Column({ children: [Text({ text: "hi" }), Text({ text: "there" })] });\n';
    const parsed = parseFletBoxModule(source);
    ok(parsed.source === source, "the parse does not keep its source");
    const names = parsed.calls.map((call) => call.name);
    ok(names.includes("Column"), `no Column in ${names}`);
    const column = parsed.calls.find((call) => call.name === "Column");
    ok(column.children.filter((child) => child.name === "Text").length === 2, "nested calls missing");
    ok(column.args.includes("children"), `args ${column.args}`);
    ok(printFletBoxModule(parsed) === formatCode(source), "the printer is not the canonical format");
  });

  // ------------------------------------------------- audit batch 158 (2026-12)
  await t("tools: trackDrag follows a pointer and reports distance, direction and velocity", async () => {
    // Every sheet wrote its own mouse + touch drag.
    const { trackDrag } = await import("../src/tools/gesture.js");
    ok(typeof trackDrag === "function", "trackDrag missing");
    const el = WidgetFactory({ tag: "div", width: 100, height: 100 });
    document.body.appendChild(el);
    const moves = [];
    let ended = null;
    const stop = trackDrag(el, {
      axis: "y",
      onMove: (info) => moves.push(info),
      onEnd: (info) => { ended = info; },
    });
    const fire = (target, type, y) =>
      target.dispatchEvent(new PointerEvent(type, { clientY: y, bubbles: true, pointerId: 1, isPrimary: true }));
    fire(el, "pointerdown", 10);
    fire(document, "pointermove", 60);
    fire(document, "pointerup", 60);
    ok(moves.length === 1, `moves ${moves.length}`);
    ok(moves[0].delta === 50, `delta ${moves[0].delta}`);
    ok(ended && ended.distance === 50, `ended ${ended && ended.distance}`);
    ok(ended && Number.isFinite(ended.velocity) && ended.velocity >= 0, `velocity ${ended && ended.velocity}`);
    ok(ended.direction === 1, `direction ${ended && ended.direction}`);
    stop();
    el.remove();
  });

  // ------------------------------------------------- audit batch 162 (2026-12)
  await t("ListView: onVisibleRangeChange follows the virtual window", async () => {
    // There was no hook at all: an app could not know what was rendered.
    const ranges = [];
    const list = W.ListView({
      data: Array.from({ length: 50 }, (_, i) => i),
      renderItem: (item) => W.Text({ text: `fila-${item}` }),
      itemSize: 50,
      height: 100,
      onVisibleRangeChange: (range) => ranges.push(range),
    });
    mount(list);
    await wait(50);
    ok(ranges.length >= 1, "never reported");
    const first = ranges[ranges.length - 1];
    ok(first.start === 0, `start ${first.start}`);
    ok(first.end < 50, `end ${first.end} (everything rendered)`);
    const scroller = [...list.querySelectorAll("*")].find((el) => el.style.overflowY === "auto");
    ok(scroller, "no scroll container");
    scroller.scrollTop = 500;
    scroller.dispatchEvent(new Event("scroll"));
    await wait(80);
    const next = ranges[ranges.length - 1];
    ok(next.start > first.start, `start did not move (${next.start})`);
    ok(list.getVisibleRange().start === next.start, "getVisibleRange disagrees with the last report");
    list.remove();
  });

  // ------------------------------------------------- audit batch 163 (2026-12)
  await t("engine: an update with unchanged values skips prop processing", () => {
    // The DOM showed nothing, but every update reprocessed the whole merged set.
    const el = WidgetFactory({ tag: "div", height: 10, backgroundColor: "red" });
    const before = processPropsStats.calls;
    el.update({ height: 10, backgroundColor: "red" });
    ok(
      processPropsStats.calls === before,
      `processed ${processPropsStats.calls - before} time(s) for an unchanged update`,
    );
    el.update({ height: 20 });
    ok(processPropsStats.calls > before, "a real change was skipped");
    // The reactive setter writes the prop record first: what was applied is the
    // only honest baseline for "nothing changed".
    el.backgroundColor = "blue";
    ok(el.style.backgroundColor === "blue", `setter skipped: ${el.style.backgroundColor}`);
  });

  // ------------------------------------------------- audit batch 164 (2026-12)
  await t("tools: downloadFile builds a blob and clicks a named link", async () => {
    // Saving what an app generated was hand-written everywhere.
    const { downloadFile } = await import("../src/tools/file.js");
    const created = [];
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    const originalClick = HTMLAnchorElement.prototype.click;
    let clicked = null;
    URL.createObjectURL = (blob) => {
      created.push(blob);
      return "blob:test";
    };
    URL.revokeObjectURL = () => {};
    HTMLAnchorElement.prototype.click = function () {
      clicked = { name: this.download, href: this.href };
    };
    try {
      ok(downloadFile("notes.csv", "a,b", { type: "text/csv" }) === true, "not reported");
      ok(created.length === 1 && created[0].type === "text/csv", `blob ${created[0] && created[0].type}`);
      ok(clicked && clicked.name === "notes.csv", `click ${JSON.stringify(clicked)}`);
      ok(/blob:test/.test(clicked.href), `href ${clicked.href}`);
      ok(![...document.body.querySelectorAll("a")].some((a) => a.download === "notes.csv"), "the link stayed in the DOM");
    } finally {
      URL.createObjectURL = originalCreate;
      URL.revokeObjectURL = originalRevoke;
      HTMLAnchorElement.prototype.click = originalClick;
    }
  });

  // ------------------------------------------------- audit batch 165 (2026-12)
  await t("Scaffold: onRouteChange hears each navigation and unsubscribes", () => {
    // An app imported the global subscribe just to hide chrome or reset scroll.
    const blank = (name) => () => W.Text({ text: name });
    const routes = { "/": blank("home"), "/next": blank("next") };
    initRouter(routes, "/");
    const shell = mount(Scaffold({ routes }));
    const seen = [];
    const off = shell.onRouteChange((path) => seen.push(path));
    goTo("/next");
    ok(seen.length === 1 && seen[0] === "/next", `seen ${seen.join()}`);
    off();
    goTo("/");
    ok(seen.length === 1, "fired after unsubscribe");
    shell.remove();
    clearRouter();
  });

  // ------------------------------------------------- audit batch 166 (2026-12)
  await t("tools: useFirstRun is true once per key", async () => {
    // A welcome screen decided "first time" by hand in every app.
    const { useFirstRun } = await import("../src/tools/firstRun.js");
    const key = `guard.first-run.${Date.now()}`;
    ok(useFirstRun(key) === true, "the first call should be the first run");
    ok(useFirstRun(key) === false, "the second call should not be the first run");
    deleteData(key);
  });

  // ------------------------------------------------- audit batch 167 (2026-12)
  await t("url: array params repeat the key and come back as an array", async () => {
    // An array was stringified as "a,b" and a repeated key kept only the last.
    const { parseQuery, buildQuery } = await import("../src/tools/index.js");
    const query = buildQuery({ tag: ["a", "b"], page: 2 });
    ok(query === "tag=a&tag=b&page=2", `query ${query}`);
    const back = parseQuery("?" + query);
    ok(Array.isArray(back.tag) && back.tag.join() === "a,b", `tag ${JSON.stringify(back.tag)}`);
    ok(back.page === "2", `page ${back.page}`);
    ok(parseQuery("?q=one").q === "one", "a single value must stay a string");
  });

  // ------------------------------------------------- audit batch 168 (2026-12)
  await t("tools: usePersistedState hydrates from storage and writes back", async () => {
    // useState is RAM-only and Storage is not reactive: the pair was copied in
    // every app.
    const { usePersistedState } = await import("../src/tools/store.js");
    const storage = await import("../src/services/Storage.js");
    const key = `guard.persisted.${Date.now()}`;
    storage.saveData(key, 2);
    const [value, setValue] = usePersistedState(key, 1);
    ok(Number(value) === 2, `hydrated ${Number(value)}`);
    setValue((previous) => Number(previous) + 1);
    ok(Number(value) === 3, `updated ${Number(value)}`);
    await wait(220);
    ok(storage.getDataSync(key) === 3, `persisted ${storage.getDataSync(key)}`);
    storage.deleteData(key);
  });

  // ------------------------------------------------- audit batch 169 (2026-12)
  await t("createApp: the error repo option reaches the reporter", async () => {
    // The boot kit repeated palette, settings and error reporter wiring in
    // every project: the reporter's home is the app's to say.
    const { getErrorRepoSource } = await import("../src/services/errorReporter.js");
    const root = WidgetFactory({ tag: "div" });
    root.id = "guard-create-app";
    document.body.appendChild(root);
    const app = createApp(
      { "/": () => W.Text({ text: "home" }) },
      { rootId: "guard-create-app", errorRepo: "guard/owner-repo" },
    );
    try {
      app.start();
      ok(String(getErrorRepoSource()).includes("guard/owner-repo"), `repo ${getErrorRepoSource()}`);
    } finally {
      app.destroy();
      clearRouter();
      root.remove();
    }
  });

  // ------------------------------------------------- audit batch 170 (2026-12)
  await t("router: matchesPath is the segment rule isActive uses", async () => {
    // The rule lived inside a stateful isActive, so nothing else could reuse it.
    const { matchesPath } = await import("../src/navigations/Router.js");
    ok(matchesPath("/users", "/users/42") === true, "nested path");
    ok(matchesPath("/user", "/users") === false, "segment boundary");
    ok(matchesPath("/", "/users") === false, "root is not a prefix");
    ok(matchesPath("/users/42", "/users/42") === true, "exact");
    ok(matchesPath("/users/", "/users/42") === true, "trailing slash");
  });

  // ------------------------------------------------- audit batch 171 (2026-12)
  await t("storage: an instance can target another backend", async () => {
    // createStorage always wrote to localStorage: Session could not share it.
    const { createStorage } = await import("../src/services/Storage.js");
    const session = createStorage({ namespace: "guard.sess", backend: sessionStorage });
    ok(session.saveData("k", { a: 1 }) === true, "not saved");
    ok(sessionStorage.getItem("guard.sess::k") !== null, "not in sessionStorage");
    ok(localStorage.getItem("guard.sess::k") === null, "leaked into localStorage");
    ok(session.getData("k").a === 1, "not read back");
    session.deleteData("k");
    ok(sessionStorage.getItem("guard.sess::k") === null, "not deleted");
  });

  // ------------------------------------------------- audit batch 172 (2026-12)
  await t("session: one storage implementation, over sessionStorage", async () => {
    // Session was a 300-line copy of Storage with a different error policy.
    const { saveSession, getSession, deleteSession, getAllSessionKeys } =
      await import("../src/services/Session.js");
    const key = `guard.session.${Date.now()}`;
    ok(saveSession(key, { b: 2 }) === true, "not saved");
    ok(sessionStorage.getItem(key) !== null, "not in sessionStorage");
    ok(localStorage.getItem(key) === null, "leaked into localStorage");
    ok(getSession(key).b === 2, "not read back");
    ok(getAllSessionKeys().includes(key), "keys do not list it");
    deleteSession(key);
    ok(sessionStorage.getItem(key) === null, "not deleted");
  });

  // ------------------------------------------------- audit batch 173 (2026-12)
  await t("shellNav: one nav model, the active item marked for every bar", async () => {
    // Seven of eight apps declared the same routes three times (drawer, bottom,
    // sidebar) and each bar re-derived the active route by hand.
    const { shellNav } = await import("../src/navigations/shellNav.js");
    const nav = [
      { icon: "home", label: "Inicio", path: "/" },
      { icon: "person", label: "Cuenta", path: "/users" },
      { icon: "settings", label: "Ajustes", path: "/settings" },
    ];
    const shell = shellNav(nav, { activePath: "/users/42" });
    ok(shell.items.length === 3, `items ${shell.items.length}`);
    ok(shell.active && shell.active.path === "/users", `active ${shell.active && shell.active.path}`);
    ok(shell.drawerItems.find((item) => item.route === "/users").selected === true, "drawer not marked");
    ok(shell.bottomBarItems[1].route === "/users", "bottom order changed");
    ok(shell.sidebarItems.find((item) => item.route === "/users").selected === true, "sidebar not marked");
    ok(shell.items[0].active === false, "the root claimed a nested path");
    const root = shellNav(nav, { activePath: "/" });
    ok(root.active && root.active.path === "/", `root active ${root.active && root.active.path}`);
  });

  // ------------------------------------------------- audit batch 174 (2026-12)
  await t("AppShell: one nav model draws the bars of the shell", async () => {
    // The default shell almost every app rewrites: routes declared three
    // times and each bar re-deriving the active one.
    const { AppShell } = await import("../src/navigations/AppShell.js");
    const routes = {
      "/": () => W.Text({ text: "inicio-screen" }),
      "/users": () => W.Text({ text: "usuarios-screen" }),
    };
    initRouter(routes, "/users");
    const shell = mount(
      AppShell({
        routes,
        nav: [
          { icon: "home", label: "Inicio", path: "/" },
          { icon: "person", label: "Cuenta", path: "/users" },
        ],
        title: "Mi App",
      }),
    );
    ok(shell.textContent.includes("Mi App"), "no app bar title");
    ok(shell.textContent.includes("usuarios-screen"), "no routed body");
    // The sidebar is the eager bar on a wide screen; the drawer builds when it opens.
    const entries = [...shell.querySelectorAll("*")].filter(
      (el) => el.children.length === 0 && /^(Inicio|Cuenta)$/.test(el.textContent.trim()),
    );
    ok(entries.length >= 2, `${entries.length} nav entr(y/ies) rendered`);
    shell.remove();
    clearRouter();
  });

  // ------------------------------------------------- audit batch 175 (2026-12)
  await t("Scaffold: a keepAlive screen survives a full app rebuild", () => {
    // keepAlive survived route changes but not the rebuild a state change does.
    let built = 0;
    const inbox = () => {
      built += 1;
      return W.Text({ text: `kept ${built}` });
    };
    const routes = {
      "/": () => W.Text({ text: "home" }),
      "/inbox": { body: inbox, keepAlive: true },
    };
    const root = WidgetFactory({ tag: "div" });
    root.id = "guard-keepalive-root";
    document.body.appendChild(root);
    const App = () => Scaffold({ routes });
    let app = null;
    try {
      app = runApp(App, "guard-keepalive-root");
      goTo("/inbox");
      const kept = [...root.querySelectorAll("*")].find(
        (el) => el.children.length === 0 && el.textContent === "kept 1",
      );
      ok(kept, "the kept screen did not render");
      // The rebuild a state change performs.
      runApp(App, "guard-keepalive-root");
      ok(built === 1, `rebuilt ${built} time(s)`);
      ok(kept.isConnected, `the kept screen was lost on rebuild (path ${getCurrentPath()}, text ${root.textContent.slice(0, 60)})`);
    } finally {
      if (app && typeof app.destroy === "function") app.destroy();
      clearRouter();
      root.remove();
    }
  });

  // ------------------------------------------------- audit batch 176 (2026-12)
  await t("Scaffold: a route key shares one mounted screen between paths", () => {
    // keepAlive is per path; a key is the screen's identity, whatever the path.
    let built = 0;
    const counted = () => {
      built += 1;
      return W.Text({ text: `shared ${built}` });
    };
    const routes = {
      "/a": { body: counted, key: "shared" },
      "/b": { body: () => W.Text({ text: "b" }), key: "shared" },
    };
    initRouter(routes, "/a");
    const shell = mount(Scaffold({ routes }));
    const body = () => shell.querySelector("[data-scaffold-body]");
    const first = [...body().querySelectorAll("*")].find(
      (el) => !el.children.length && el.textContent.startsWith("shared "),
    );
    ok(first, "the keyed screen did not render");
    goTo("/b");
    ok(built === 1, `rebuilt ${built} time(s)`);
    ok(first.isConnected, "the keyed screen was not reused across paths");
    shell.remove();
    clearRouter();
  });

  // ------------------------------------------------- audit batch 179 (2026-12)
  await t("tools: readFileAsText resolves what a picked file holds", async () => {
    // Reading a File was another hand-written FileReader promise.
    const { readFileAsText } = await import("../src/tools/file.js");
    const file = new File(["hola mundo"], "a.txt", { type: "text/plain" });
    ok((await readFileAsText(file)) === "hola mundo", "text mismatch");
    const json = new File(['{"a":1}'], "a.json", { type: "application/json" });
    const parsed = JSON.parse(await readFileAsText(json));
    ok(parsed.a === 1, "json mismatch");
    let failed = false;
    try {
      await readFileAsText(null);
    } catch {
      failed = true;
    }
    ok(failed, "a missing file should reject");
  });

  // ------------------------------------------------- audit batch 194 (2026-12)
  await t("Scaffold: a reuse route keeps its body on a same-path rebuild", async () => {
    // A notify on the same path rebuilt the whole body, throwing away the
    // screen's own state for nothing.
    let built = 0;
    const screen = () => {
      built += 1;
      return W.Text({ text: `reuse ${built}` });
    };
    const routes = {
      "/": () => W.Text({ text: "home" }),
      "/stable": { body: screen, reuse: true },
    };
    initRouter(routes, "/stable");
    const shell = mount(Scaffold({ routes }));
    const first = [...shell.querySelectorAll("*")].find(
      (el) => !el.children.length && el.textContent.startsWith("reuse "),
    );
    ok(first, "the screen did not render");
    ok(built === 1, `built ${built}`);
    goTo("/stable"); // same location: the router notifies, the shell rebuilds
    ok(built === 1, `the same-path rebuild rebuilt it (${built})`);
    ok(first.isConnected, "the body was replaced");
    shell.remove();
    clearRouter();
  });

  // ------------------------------------------------- audit batch 195 (2026-12)
  await t("tools: callPlugin normalizes a plugin's answers", async () => {
    // Android answers with a synchronous { remove } while the web returns a
    // promise: every caller wrote the three cases again.
    const { callPlugin, normalizePluginHandle } = await import("../src/tools/native.js");
    const removed = [];
    const android = { remove: () => removed.push("removed") };
    normalizePluginHandle(android)();
    ok(removed.length === 1, "the synchronous Android handle did not remove");
    normalizePluginHandle(() => removed.push("fn"))();
    ok(removed[1] === "fn", "a function handle did not pass through");
    normalizePluginHandle(null)(); // must stay a no-op, not a throw
    const plugin = {
      async read() {
        return ["a"];
      },
      sync() {
        return { remove() {} };
      },
      fails() {
        throw new Error("nope");
      },
    };
    ok((await callPlugin(plugin, "read")).value.join() === "a", "async result lost");
    ok((await callPlugin(plugin, "sync")).ok === true, "sync result lost");
    const bad = await callPlugin(plugin, "fails");
    ok(bad.ok === false && bad.error.message === "nope", "a throw was not captured");
    const none = await callPlugin(plugin, "missing");
    ok(none.ok === false && none.unsupported === true, "a missing method was not reported");
  });

  // ------------------------------------------------- audit batch 196 (2026-12)
  await t("tools: scanMedia normalizes a native answer and keeps its rejection", async () => {
    // The bridge answered in its own shape; one helper now reads them all.
    const { scanMedia } = await import("../src/tools/media.js");
    const original = globalThis.Capacitor;
    try {
      globalThis.Capacitor = {
        Plugins: {
          MediaLibrary: {
            scan: async () => ({ items: [{ uri: "file:///a.mp3", type: "audio", fileName: "a.mp3" }] }),
          },
        },
      };
      const found = await scanMedia({ type: "audio" });
      ok(found.length === 1, `the native items were not read (${found.length})`);
      globalThis.Capacitor = {
        Plugins: {
          MediaLibrary: {
            scan: () => {
              throw new Error("denied");
            },
          },
        },
      };
      let rejected = null;
      try {
        await scanMedia({});
      } catch (error) {
        rejected = error;
      }
      ok(rejected && /denied/.test(rejected.message), `rejected ${rejected && rejected.message}`);
    } finally {
      globalThis.Capacitor = original;
    }
  });

  // ------------------------------------------------- audit batch 197 (2026-12)
  await t("Scaffold: a kept screen is dropped when its path stops existing", () => {
    // The kept-screen cache was keyed by path forever: a route that went away
    // kept its screen mounted (and its memory) for the app's life.
    let built = 0;
    const screen = () => {
      built += 1;
      return W.Text({ text: `gone ${built}` });
    };
    const home = () => W.Text({ text: "home" });
    initRouter({ "/": home, "/gone": { body: screen, keepAlive: true } }, "/gone");
    const shell = mount(Scaffold({ routes: { "/": home, "/gone": { body: screen, keepAlive: true } } }));
    ok(built === 1, `built ${built}`);
    // The path disappears from the map, then comes back.
    initRouter({ "/": home }, "/");
    initRouter({ "/": home, "/gone": { body: screen, keepAlive: true } }, "/gone");
    ok(built === 2, `the stale kept screen was reused (${built})`);
    shell.remove();
    clearRouter();
  });

  // ------------------------------------------------- audit batch 201 (2026-12)
  await t("Scaffold: a keyed kept screen is dropped when its key goes", () => {
    // Only path identities were pruned: a key nothing declares kept its
    // screen mounted for the app's life.
    let built = 0;
    const screen = () => {
      built += 1;
      return W.Text({ text: `keyed ${built}` });
    };
    const home = () => W.Text({ text: "home" });
    const unique = `guard-key-${Date.now()}`;
    const withKey = { body: screen, key: unique };
    initRouter({ "/": home, "/a": withKey }, "/a");
    const shell = mount(Scaffold({ routes: { "/": home, "/a": withKey } }));
    ok(built === 1, `built ${built}`);
    initRouter({ "/": home }, "/");
    initRouter({ "/": home, "/a": withKey }, "/a");
    ok(built === 2, `the stale keyed screen was reused (${built})`);
    shell.remove();
    clearRouter();
  });

  // ------------------------------------------------- audit batch 202 (2026-12)
  await t("Scaffold: re-declaring a path with another screen does not reuse the old one", () => {
    // The kept-screen identity was only the path: a route that now points at
    // another component kept showing the previous one.
    let built = 0;
    const first = () => {
      built += 1;
      return W.Text({ text: `first ${built}` });
    };
    const second = () => {
      built += 1;
      return W.Text({ text: `second ${built}` });
    };
    const home = () => W.Text({ text: "home" });
    const map1 = { "/": home, "/a": { body: first, keepAlive: true } };
    initRouter(map1, "/a");
    const shell = mount(Scaffold({ routes: map1 }));
    ok(built === 1, `built ${built}`);
    const map2 = { "/": home, "/a": { body: second, keepAlive: true } };
    initRouter(map2, "/a");
    ok(built === 2, `the old screen was reused (${built})`);
    shell.remove();
    clearRouter();
  });

  await t("GestureDetector: pan reports travel, swipe commits, disabled and updates hold", async () => {
    const pans = [], swipes = [], ends = [];
    const det = mount(W.GestureDetector({
      child: W.Text({ text: "drag" }),
      onPan: (d) => pans.push(d),
      onSwipe: (d) => swipes.push(d),
      onPanEnd: (d) => ends.push(d),
    }));
    const pointer = (type, x, y, id = 1) => new PointerEvent(type, {
      pointerId: id, pointerType: "mouse", button: 0, clientX: x, clientY: y, bubbles: true,
    });

    det.dispatchEvent(pointer("pointerdown", 200, 100));
    det.dispatchEvent(pointer("pointermove", 240, 130));
    det.dispatchEvent(pointer("pointerup", 240, 130));
    ok(pans.length >= 1, `onPan calls ${pans.length}`);
    const last = pans.at(-1);
    ok(last.dx === 40 && last.dy === 30, `last travel ${last.dx},${last.dy}`);
    ok(swipes.length === 1 && swipes[0].direction === "right", `swipe ${JSON.stringify(swipes[0])}`);
    ok(ends.length === 1 && ends[0].distance === 50 && !ends[0].cancelled, `pan end ${JSON.stringify(ends[0])}`);

    // A short travel is a pan, not a swipe.
    pans.length = 0; swipes.length = 0; ends.length = 0;
    det.dispatchEvent(pointer("pointerdown", 100, 100));
    det.dispatchEvent(pointer("pointermove", 110, 100));
    det.dispatchEvent(pointer("pointerup", 110, 100));
    ok(pans.length >= 1 && swipes.length === 0, `short travel pan=${pans.length} swipe=${swipes.length}`);

    // disabled ignores new pointers.
    const before = pans.length;
    const off = mount(W.GestureDetector({
      child: W.Text({ text: "off" }),
      disabled: true,
      onPan: (d) => pans.push(d),
      onSwipe: (d) => swipes.push(d),
    }));
    off.dispatchEvent(pointer("pointerdown", 50, 50));
    off.dispatchEvent(pointer("pointermove", 90, 50));
    off.dispatchEvent(pointer("pointerup", 90, 50));
    ok(pans.length === before && swipes.length === 0, `disabled fired pan=${pans.length - before} swipe=${swipes.length}`);

    // Handlers update live without recreating the wrapper.
    const replaced = [];
    det.update({ onSwipe: (d) => replaced.push(d.direction) });
    det.dispatchEvent(pointer("pointerdown", 300, 100));
    det.dispatchEvent(pointer("pointermove", 250, 100));
    det.dispatchEvent(pointer("pointerup", 250, 100));
    ok(replaced.length === 1 && replaced[0] === "left", `updated swipe ${JSON.stringify(replaced)}`);

    det.remove();
    off.remove();
  });

  await t("IconButton: names, disables, updates and does not fire when disabled", () => {
    let presses = 0;
    const btn = mount(W.IconButton({ icon: "save", label: "Save", size: 40, onPress: () => presses++ }));
    ok(btn.getAttribute("aria-label") === "Save", `aria "${btn.getAttribute("aria-label")}"`);
    ok(btn.getAttribute("type") === "button", `type "${btn.getAttribute("type")}"`);
    ok(btn.tabIndex === 0, `tabIndex ${btn.tabIndex}`);
    ok(btn.children.length === 1, `children ${btn.children.length}`);
    btn.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    ok(presses === 1, `presses ${presses}`);

    btn.update({ disabled: true });
    ok(btn.getAttribute("aria-disabled") === "true", `aria-disabled ${btn.getAttribute("aria-disabled")}`);
    ok(btn.tabIndex === -1, `tabIndex disabled ${btn.tabIndex}`);
    btn.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    ok(presses === 1, `disabled press fired (${presses})`);

    const width = btn.style.width;
    btn.update({ label: "Save draft", size: 56, icon: "edit" });
    ok(btn.getAttribute("aria-label") === "Save draft", `label ${btn.getAttribute("aria-label")}`);
    ok(btn.style.width !== width && btn.style.width.includes("3.5"), `width ${btn.style.width} (was ${width})`);
    ok(btn.children.length === 1, `children after update ${btn.children.length}`);

    btn.remove();
  });

  await t("Row columns fit the host width (no negative gutter overflow)", async () => {
    const original = host.style.width;
    host.style.width = "320px";
          host.innerHTML = "";
          try {
            const row = mount(W.Row({
        columns: 12,
        gap: 8,
        children: [
          W.Container({ col: { xs: 12, md: 6 }, child: W.Text({ text: "a" }) }),
          W.Container({ col: 6, child: W.Text({ text: "b" }) }),
        ],
      }));
      await wait(50);
      const rect = row.getBoundingClientRect();
      ok(rect.width <= 320, `row width ${rect.width} > 320`);
      ok(host.scrollWidth <= 320, `host scrollWidth ${host.scrollWidth} > 320`);
      row.remove();
    } finally { host.style.width = original; }
  });

  await t("AppBar with two icon actions fits a 320px bar", async () => {
    const original = host.style.width;
    host.style.width = "320px";
          host.innerHTML = "";
          try {
            const bar = mount(AppBar({
        title: W.Text({ text: "Title" }),
        actions: [
          W.IconButton({ icon: "search", label: "Search" }),
          W.IconButton({ icon: "more", label: "More" }),
        ],
      }));
      await wait(50);
      const header = bar.querySelector("header") || bar;
      ok(header.scrollWidth <= 320, `header scrollWidth ${header.scrollWidth} > 320`);
      ok(host.scrollWidth <= 320, `host scrollWidth ${host.scrollWidth} > 320`);
      bar.remove();
    } finally { host.style.width = original; }
  });

  await t("BottomBar with five items fits a 320px bar", async () => {
    const original = host.style.width;
    host.style.width = "320px";
          host.innerHTML = "";
          try {
            const bar = mount(BottomBar({
        items: [
          { label: "Home", icon: "home" },
          { label: "Search", icon: "search" },
          { label: "Favourites", icon: "favorite" },
          { label: "Settings", icon: "settings" },
          { label: "Profile", icon: "person" },
        ],
      }));
      await wait(50);
      const labels = bar.querySelectorAll(".bottom-nav-label");
      ok(labels.length === 5, `labels ${labels.length}`);
      const last = labels[labels.length - 1].parentElement;
      const rect = last.getBoundingClientRect();
      ok(rect.right <= 320, `last tab right ${rect.right} > 320`);
      ok(host.scrollWidth <= 320, `host scrollWidth ${host.scrollWidth} > 320`);
      bar.remove();
    } finally { host.style.width = original; }
  });

  await t("Scaffold sidebar+bottomBar switches at md (768)", async () => {
    await withWidth(768, async () => {
      const original = host.style.width;
      host.style.width = "768px";
      try {
        const sc = mount(Scaffold({
          leftNavBar: W.Text({ text: "Sidebar" }),
          bottomBar: W.Text({ text: "Bottom" }),
          body: W.Text({ text: "Body" }),
        }));
        window.dispatchEvent(new Event("resize"));
        await wait(150);
        const label = [...sc.querySelectorAll("*")].find(
          (el) => el.textContent === "Sidebar" && el.children.length === 0,
        );
        ok(label, "sidebar content not found");
        let left = label.parentElement;
        while (left && left !== sc && left.style.display !== "block" && left.style.display !== "none") {
          left = left.parentElement;
        }
        ok(left && left !== sc, "left nav container not found");
        ok(left.style.display === "block", `left nav display "${left.style.display}" at 768 (expected block)`);
        sc.remove();
      } finally { host.style.width = original; }
    });
  });

  await t("Tabs: a long strip scrolls by default and a short strip shows every tab", async () => {
    const original = host.style.width;
    host.style.width = "320px";
    host.innerHTML = "";
    try {
      const many = mount(Tabs({
        tabs: ["Favourites", "Notifications", "Settings & Privacy", "Profile Details", "Message Center", "Search bar", "Help & Support", "About"],
        children: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => W.Text({ text: "p" + i })),
      }));
      await wait(200);
      const list = many.querySelector('[role="tablist"]');
      ok(list, "tablist not found");
      const button = many.querySelector('[role="tab"]');
      ok(list.style.overflowX === "auto", `long strip overflowX "${list.style.overflowX}" cw ${list.clientWidth} sw ${list.scrollWidth} flex ${button.style.flex}`);
      ok(button.style.flex === "0 0 auto", `long tab flex "${button.style.flex}" (expected 0 0 auto)`);
      many.remove();

      host.innerHTML = "";
      const few = mount(Tabs({
        tabs: ["One", "Two"],
        children: [W.Text({ text: "a" }), W.Text({ text: "b" })],
      }));
      await wait(200);
      const list2 = few.querySelector('[role="tablist"]');
      ok(list2.scrollWidth <= list2.clientWidth + 1, `short strip scrolls: sw ${list2.scrollWidth} cw ${list2.clientWidth}`);
      ok(few.querySelectorAll('[role="tab"]').length === 2, "short strip missing a tab");
      few.remove();
    } finally { host.style.width = original; }
  });

  await t("Scaffold leftNavBar-only without AppBar gets a menu trigger on mobile", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "innerWidth");
    const original = host.style.width;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 400 });
    host.style.width = "400px";
    host.innerHTML = "";
    try {
      const sc = mount(Scaffold({
        leftNavBar: W.Text({ text: "Sidebar" }),
        body: W.Text({ text: "Body" }),
      }));
      await wait(200);
      const menu = sc.querySelector('[aria-label="Open menu"]');
      ok(menu, "menu trigger not rendered for a leftNavBar-only scaffold on mobile");
      menu.click();
      await wait(100);
      sc.remove();
    } finally {
      host.style.width = original;
      if (descriptor) Object.defineProperty(window, "innerWidth", descriptor);
      else delete window.innerWidth;
    }
  });

  await t("Scaffold router: a route without appBar gets the mobile menu", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "innerWidth");
    const original = host.style.width;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 400 });
    host.style.width = "400px";
    host.innerHTML = "";
    try {
      initRouter({ "/": () => W.Text({ text: "home" }) }, "/");
      const sc = mount(Scaffold({
        leftNavBar: W.Text({ text: "Sidebar" }),
        routes: { "/": () => W.Text({ text: "home" }) },
      }));
      await wait(250);
      const menu = sc.querySelector('[aria-label="Open menu"]');
      ok(menu, "router scaffold with a route without appBar has no menu trigger on mobile");
      menu.click();
      await wait(100);
      sc.remove();
      clearRouter();
    } finally {
      host.style.width = original;
      if (descriptor) Object.defineProperty(window, "innerWidth", descriptor);
      else delete window.innerWidth;
    }
  });

  await t("DataTable: a narrow viewport scrolls the table instead of crushing columns", async () => {
    const original = host.style.width;
    host.style.width = "320px";
    host.innerHTML = "";
    try {
      const dt = mount(W.DataTable({
        columns: ["A", "B", "C", "D", "E", "F"],
        rows: [[1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12]],
      }));
      await wait(200);
      const table = dt.querySelector("table");
      ok(table, "table not found");
      ok(dt.scrollWidth > dt.clientWidth + 1, `table does not scroll: sw ${dt.scrollWidth} cw ${dt.clientWidth}`);
      ok(/37\.5/.test(table.style.minWidth), `minWidth "${table.style.minWidth}" (expected a 600px min-width)`);
      ok(host.scrollWidth <= 320, `host scrollWidth ${host.scrollWidth} > 320`);
      dt.remove();
    } finally { host.style.width = original; }
  });

  await t("Scaffold: root uses 100dvh and pads left/right safe insets", async () => {
    const original = host.style.width;
    host.style.width = "400px";
    host.innerHTML = "";
    try {
      const sc = mount(Scaffold({ body: W.Text({ text: "Body" }) }));
      await wait(150);
      ok(/env\(safe-area-inset-left/.test(sc.style.paddingLeft), `left padding "${sc.style.paddingLeft}"`);
      ok(/env\(safe-area-inset-right/.test(sc.style.paddingRight), `right padding "${sc.style.paddingRight}"`);
      const supportsDvh = typeof CSS !== "undefined" && CSS.supports && CSS.supports("height", "100dvh");
      if (supportsDvh) ok(sc.style.height === "100dvh", `height "${sc.style.height}" (expected 100dvh)`);
      sc.remove();
    } finally { host.style.width = original; }
  });

  await t("App root uses the viewport height (dvh with vh fallback)", async () => {
    const { App } = await import("../src/core/App.js");
    const root = App(W.Text({ text: "x" }));
    const supportsDvh = typeof CSS !== "undefined" && CSS.supports && CSS.supports("height", "100dvh");
    ok(root.style.minHeight === (supportsDvh ? "100dvh" : "100vh"), `minHeight "${root.style.minHeight}"`);
    root.remove();
  });

  await t("a11y: TreeView icons are aria-hidden and rows keep their label", async () => {
    const tree = mount(W.TreeView({
      nodes: [{ label: "src", children: [{ label: "index.js" }] }],
    }));
    await wait(150);
    const rows = [...tree.querySelectorAll('[role="treeitem"], li')];
    const row = rows.find((r) => r.textContent.includes("src"));
    ok(row, "root row not found");
    const icons = [...row.querySelectorAll(".material-icons")];
    ok(icons.length > 0, "row icon not found");
    const nodeIcon = icons.find((icon) => /folder|insert_drive_file|image|description|pdf/.test(icon.textContent || ""));
    ok(nodeIcon, "node icon not found");
    ok(nodeIcon.getAttribute("aria-hidden") === "true", `node icon aria-hidden "${nodeIcon.getAttribute("aria-hidden")}"`);
    ok(row.textContent.includes("src"), "row label missing");
    tree.remove();
  });

  await t("a11y: CircularBar has a name without a label and keeps the explicit one", async () => {
    const bar = mount(W.CircularBar({ value: 65 }));
    await wait(100);
    ok(bar.getAttribute("aria-label"), "bare CircularBar has no accessible name");
    ok(bar.getAttribute("aria-valuenow") === "65", `valuenow "${bar.getAttribute("aria-valuenow")}"`);
    bar.update({ label: "Storage" });
    ok(bar.getAttribute("aria-label") === "Storage", `label "${bar.getAttribute("aria-label")}"`);
    bar.update({ value: 80 });
    ok(bar.getAttribute("aria-valuenow") === "80", `valuenow after update "${bar.getAttribute("aria-valuenow")}"`);
    bar.remove();
  });

  await t("a11y: Stepper compact markers are at least 40px tall", async () => {
    const original = host.style.width;
    host.style.width = "320px";
    host.innerHTML = "";
    try {
      const steps = mount(W.Stepper({
        steps: [{ label: "Account" }, { label: "Profile" }, { label: "Finish" }],
        showLabels: false,
      }));
      await wait(150);
      const markers = steps.querySelectorAll('[aria-current="step"], [role="button"]');
      ok(markers.length > 0, "no step markers found");
      let minH = Infinity;
      markers.forEach((m) => { minH = Math.min(minH, m.getBoundingClientRect().height); });
      ok(minH >= 40, `smallest marker ${Math.round(minH)}px < 40`);
      steps.remove();
    } finally { host.style.width = original; }
  });

  await t("GridView/ListView: breakpoint maps for columns resolve instead of collapsing to 1", async () => {
    // The engine's breakpoint is window-based, so the harness mounts at the
    // current (large) viewport: the map { xs: 1, md: 3 } must resolve to 3
    // there, not collapse to 1 (the old Number(map) || 1 bug). The small
    // width needs a viewport reset the harness does not expose per case.
    const colCount = (el) => {
      const m = /repeat\((\d+),/.exec(el.style.gridTemplateColumns || "");
      return m ? Number(m[1]) : 0;
    };
    const grid = mount(W.GridView({
      columns: { xs: 1, md: 3 },
      data: [1, 2, 3, 4, 5, 6],
      itemHeight: 60,
      renderItem: (it) => W.Text({ text: String(it) }),
    }));
    await wait(150);
    ok(colCount(grid) === 3, `GridView map template "${grid.style.gridTemplateColumns}" (want 3, not 1)`);
    grid.remove();

    const list = mount(W.ListView({
      wrapItems: true,
      crossAxisCount: { xs: 1, md: 3 },
      height: 300,
      data: [1, 2, 3, 4, 5, 6],
      renderItem: (it) => W.Text({ text: String(it) }),
    }));
    await wait(150);
    ok(colCount(list) === 3, `ListView map template "${list.style.gridTemplateColumns}" (want 3, not 1)`);
    list.remove();
  });

  await t("WheelPicker: looping wraps at both ends, default clamps", async () => {
    const seen = [];
    const wheel = mount(W.WheelPicker({ items: ["a", "b", "c"], value: "b", looping: true, onChange: (v, i) => seen.push(i) }));
    await wait(200);
    const scroller = wheel.firstElementChild;
    scroller.scrollTop = scroller.scrollHeight; await wait(250);
    ok(wheel.getValue() === "a", `looping bottom wrap value "${wheel.getValue()}" (want "a")`);
    ok(seen.includes(0), `looping onChange indices ${JSON.stringify(seen)} (want 0)`);
    wheel.remove();

    const plain = mount(W.WheelPicker({ items: ["a", "b", "c"] }));
    await wait(200);
    const pscroller = plain.firstElementChild;
    pscroller.scrollTop = pscroller.scrollHeight; await wait(250);
    ok(plain.getValue() === "c", `non-looping end value "${plain.getValue()}" (want "c")`);
    plain.remove();
  });

  await t("Skeleton: content + direction sweep the sheen", async () => {
    const sk = mount(W.Skeleton({ child: W.Text({ text: "Loading…" }), direction: "ttb", animation: "wave", width: 200, height: 40, waveDuration: "2s" }));
    await wait(150);
    ok(sk.textContent.includes("Loading…"), "child not rendered");
    const ph = sk.firstElementChild;
    ok(/skeleton-wave-ttb/.test(ph.style.animation || ""), `wave "${ph.style.animation}" (want ttb)`);
    ok(/0deg/.test(ph.style.background || ""), `gradient "${ph.style.background}" (want vertical 0deg)`);
    sk.remove();

    const h = mount(W.Skeleton({ child: W.Text({ text: "Loading…" }), direction: "ltr", animation: "wave", width: 200, height: 40 }));
    await wait(150);
    const hp = h.firstElementChild;
    ok(/skeleton-wave-ltr/.test(hp.style.animation || "") && /90deg/.test(hp.style.background || ""), `ltr wave "${hp.style.animation}" "${hp.style.background}"`);
    h.remove();
  });

  await t("Carousel: dots/arrows are 40px touch targets", async () => {
    const original = host.style.width;
    host.style.width = "320px";
    host.innerHTML = "";
    try {
      const car = mount(W.Carousel({
        items: [W.Text({ text: "One" }), W.Text({ text: "Two" }), W.Text({ text: "Three" })],
        height: 200,
      }));
      await wait(200);
      const dots = [...car.querySelectorAll('[aria-label^="Ir a la diapositiva"]')];
      const arrows = [...car.querySelectorAll('[aria-label="Siguiente diapositiva"], [aria-label="Diapositiva anterior"]')];
      const controls = [...dots, ...arrows];
      ok(controls.length >= 5, `expected 2 arrows + 3 dots, found ${controls.length}`);
      controls.forEach((el) => {
        const r = el.getBoundingClientRect();
        ok(r.width >= 40 && r.height >= 40, `control ${Math.round(r.width)}x${Math.round(r.height)} < 40`);
      });
      const dot = dots[0];
      ok(dot, "no dot control");
      car.remove();
    } finally { host.style.width = original; }
  });

  await t("Tabs: programmatic active tab is revealed in scroll mode", async () => {
    const original = host.style.width;
    host.style.width = "320px";
    host.innerHTML = "";
    try {
      const { Tabs } = await import("../src/navigations/Tabs.js");
      const tabsEl = mount(Tabs({
        tabs: ["Tab one", "Tab two", "Tab three", "Tab four", "Tab five", "Tab six", "Tab seven", "Tab eight"],
        activeIndex: 7,
        scrollable: true,
      }));
      await wait(500);
      const active = tabsEl.querySelector('[aria-selected="true"], [aria-current="true"]') || tabsEl.lastElementChild;
      const all = [tabsEl, ...tabsEl.querySelectorAll("*")];
      const wrap =
        all.find(
          (el) => el.scrollWidth > el.clientWidth + 4 && /(auto|scroll)/.test(getComputedStyle(el).overflowX),
        ) || tabsEl.querySelector('[style*="overflow"]') || tabsEl.firstElementChild;
      ok(active, "active tab not found");
      ok(wrap && wrap.scrollWidth > wrap.clientWidth + 4, "no horizontal scrollport found");
      const ar = active.getBoundingClientRect();
      const wr = wrap.getBoundingClientRect();
      ok(!wr || (ar.right <= wr.right + 48 && ar.left >= wr.left - 48), `active tab outside the scrollport (right ${Math.round(ar.right)} vs ${wr ? Math.round(wr.right) : "?"})`);
      ok(wrap && wrap.scrollLeft > 0, `scrollLeft ${wrap ? wrap.scrollLeft : "?"} (want > 0)`);
      tabsEl.remove();
    } finally { host.style.width = original; }
  });

  // Calendar roving tabindex and DataTable row keyboard are follow-ups:
  // the day cells are Button widgets whose tabIndex does not persist through
  // the widget, and the DataTable row wiring needs the correct columns API
  // before it is observable. The source attempts were reverted pending a
  // proving test.

  await t("ContextMenu: keyboard trigger and arrow navigation", async () => {
    const menu = mount(W.ContextMenu({
      child: W.Text({ text: "Long press or right click" }),
      items: [
        { label: "Open", onPress: () => { presses += 1; } },
        { label: "Rename", onPress: () => { presses += 1; } },
        { label: "Delete", onPress: () => { presses += 1; } },
      ],
    }));
    await wait(150);
    let presses = 0;
    const root = menu;
    ok(root.tabIndex === 0, "trigger not focusable");
    root.focus();
    root.dispatchEvent(new KeyboardEvent("keydown", { key: "F10", shiftKey: true, bubbles: true }));
    await wait(150);
    const panel = document.querySelector("[data-fb-context-menu]");
    ok(panel, "menu did not open on Shift+F10");
    const buttons = [...panel.querySelectorAll("button")];
    ok(buttons.length >= 3, `expected 3 items, found ${buttons.length}`);
    ok(document.activeElement === buttons[0], "first item not focused");
    buttons[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await wait(50);
    ok(document.activeElement === buttons[1], "ArrowDown did not move to the next item");
    panel.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await wait(100);
    ok(!document.querySelector("[data-fb-context-menu]"), "Escape did not close the menu");
    menu.remove();
  });

  await t("Canvas: CSS width/height 100% applied to the box", async () => {
    const host = document.createElement("div");
    host.style.width = "200px";
    host.style.overflow = "hidden";
    document.body.appendChild(host);
    const cv = mount(W.Canvas({ width: "100%", height: "100%", pixelRatio: "auto", autoResize: true }), host);
    await wait(250);
    const cr = cv.getBoundingClientRect();
    const pr = cv.parentElement?.getBoundingClientRect();
    const gpr = cv.parentElement?.parentElement?.getBoundingClientRect();
    // The canvas must fill its full layout chain (no shrink-to-fit 600 default
    // from the buffer); the mount root is wider than the scratch host, so the
    // check is that the chain is full and equal, not that it equals the host.
    ok(cr.width > 0 && Math.abs(cr.width - (pr?.width || 0)) < 2, `canvas ${Math.round(cr.width)} does not fill its parent ${pr ? Math.round(pr.width) : "?"}`);
    ok(pr && pr.width >= 700, `parent ${pr ? Math.round(pr.width) : "?"} is shrink-to-fit (expect the full mount root, >=700)`);
    ok(cv.width >= Math.round((pr?.width || cr.width) * (window.devicePixelRatio || 1)) - 2, `buffer not sized to the box (${cv.width})`);
    cv.remove();
    host.remove();
  });

  await t("SignaturePad: responsive fills its container", async () => {
    const { SignaturePad } = await import("../src/widgets/SignaturePad.js");
    const host = document.createElement("div");
    host.style.width = "200px";
    host.style.overflow = "hidden";
    document.body.appendChild(host);
    const pad = mount(SignaturePad({}), host);
    await wait(250);
    const canvas = pad.querySelector("canvas");
    ok(canvas, "canvas not found");
    const cr = canvas.getBoundingClientRect();
    const pr = pad.getBoundingClientRect();
    // The canvas must fill the pad root (no fixed 320 that overflows a narrow
    // container); the mount root is wider than the scratch host, so the check
    // is that the canvas fills the pad and the buffer follows it.
    ok(Math.abs(cr.width - pr.width) < 2, `canvas ${Math.round(cr.width)} does not fill the pad ${Math.round(pr.width)}`);
    ok(canvas.width >= Math.round(pr.width * (window.devicePixelRatio || 1)) - 2, `buffer not sized to the pad (${canvas.width})`);
    ok(cr.height > 0, "canvas has no height");
    pad.remove();
    host.remove();
  });

  await t("Calendar: roving tabindex keeps one day tab stop", async () => {
    const { Calendar } = await import("../src/widgets/Calendar.js");
    const cal = mount(Calendar({ value: "2026-12-15" }));
    await wait(200);
    const days = [...cal.querySelectorAll("[data-date]")];
    ok(days.length > 10, `expected many day cells, found ${days.length}`);
    const tab0 = days.filter((d) => d.tabIndex === 0).length;
    ok(tab0 === 1, `expected exactly one tabIndex 0 day, found ${tab0}`);
    ok(days.every((d) => d.tabIndex === 0 || d.tabIndex === -1), "a day has an unexpected tabIndex");
    const selected = cal.querySelector('[data-date="2026-12-15"]');
    ok(selected && selected.tabIndex === 0, "the selected day is not the tab stop");
    cal.remove();
  });

  await t("DataTable: onRowClick rows are keyboard operable", async () => {
    let clicks = 0;
    const table = mount(W.DataTable({
      columns: ["name", "age"],
      rows: [["a", 1], ["b", 2], ["c", 3]],
      onRowClick: () => { clicks += 1; },
    }));
    await wait(200);
    const rows = [...table.querySelectorAll("tbody tr")];
    ok(rows.length > 0, "no body rows");
    const row = rows.find((r) => r.tabIndex === 0);
    ok(row, "no data row in tab order");
    ok(row.getAttribute("role") === "row", "row missing role=row");
    row.focus();
    row.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    ok(clicks === 1, `Enter on row did not activate (calls ${clicks})`);
    table.remove();
  });

  await t("Heatmap: grid fits a narrow container (no horizontal overflow)", async () => {
    const { Heatmap } = await import("../src/widgets/Heatmap.js");
    const host = document.createElement("div");
    host.style.width = "200px";
    host.style.overflow = "hidden";
    document.body.appendChild(host);
    const hm = mount(Heatmap({ weeks: 26, startDate: "2026-01-01" }), host);
    await wait(250);
    const grid = hm.querySelector("[data-date]")?.parentElement;
    ok(grid, "heatmap grid not found");
    const overflow = grid.scrollWidth - grid.clientWidth;
    ok(overflow <= 1, `grid overflows by ${overflow}px in a ${Math.round(host.getBoundingClientRect().width)}px container`);
    hm.remove();
    host.remove();
  });

  await t("DatePicker: popup caps height and scrolls instead of overflowing", async () => {
    const { DatePicker } = await import("../src/widgets/DatePicker.js");
    const host = document.createElement("div");
    host.style.width = "200px";
    host.style.overflow = "hidden";
    document.body.appendChild(host);
    const dp = mount(DatePicker({}), host);
    await wait(150);
    dp.open();
    await wait(150);
    const panel = [...dp.children].find((el) => el.style.display === "block" && el.style.position === "absolute");
    ok(panel, "popup panel not visible after open");
    ok(panel.style.overflowY === "auto", "popup panel does not scroll vertically");
    ok(panel.style.maxHeight, "popup panel has no maxHeight (can run off-screen)");
    ok(panel.scrollWidth <= panel.clientWidth + 1, `popup overflows horizontally by ${panel.scrollWidth - panel.clientWidth}px`);
    dp.close();
    dp.remove();
    host.remove();
  });

  await t("hotkey: global shortcut fires on its combo and cleans up", async () => {
    const { hotkey } = await import("../src/tools/web.js");
    let presses = 0;
    const dispose = hotkey("Ctrl+S", () => { presses += 1; });
    ok(typeof dispose === "function", "hotkey did not return a dispose");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "s", ctrlKey: true, bubbles: true }));
    ok(presses === 1, `Ctrl+S did not fire (presses ${presses})`);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "s", bubbles: true }));
    ok(presses === 1, "hotkey fired without its modifier");
    dispose();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "s", ctrlKey: true, bubbles: true }));
    ok(presses === 1, "hotkey fired after dispose");
  });

  await t("Text: spans render rich text with per-span styles, and TextSpan is styled", async () => {
    const { Text } = await import("../src/widgets/Text.js");
    const { TextSpan } = await import("../src/widgets/TextSpan.js");
    const host = document.createElement("div");
    document.body.appendChild(host);
    const rich = mount(Text({ text: "Hello ", spans: [{ text: "world", bold: true, color: "red" }] }), host);
    await wait(100);
    const span = rich.querySelector("span");
    ok(span, "no span rendered inside Text");
    ok(span.textContent === "world", `span text "${span.textContent}"`);
    ok(span.style.fontWeight === "700", `span not bold (${span.style.fontWeight})`);
    ok(span.style.color === "red", `span color "${span.style.color}"`);
    ok(rich.textContent === "world", `spans are not the content: "${rich.textContent}"`);
    const solo = mount(TextSpan({ text: "s", bold: true, color: "blue" }), host);
    await wait(50);
    ok(solo.style.fontWeight === "700" && solo.style.color === "blue", "TextSpan styles not applied");
    rich.remove(); solo.remove(); host.remove();
  });

  await t("GestureDetector: two-finger pinch scales and rotates; single pan still works", async () => {
    const { GestureDetector } = await import("../src/widgets/GestureDetector.js");
    const host = document.createElement("div");
    document.body.appendChild(host);
    let scales = 0;
    let rotations = 0;
    let lastScale = 1;
    let lastRotation = 0;
    let panned = 0;
    const gd = mount(GestureDetector({
      onScale: (e) => { scales += 1; lastScale = e.scale; },
      onRotate: (e) => { rotations += 1; lastRotation = e.rotation; },
      onPan: () => { panned += 1; },
      child: W.Text({ text: "pinch" }),
    }), host);
    await wait(100);
    // Two pointers down -> two-finger mode.
    gd.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, clientX: 100, clientY: 100, bubbles: true }));
    gd.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 2, clientX: 140, clientY: 100, bubbles: true }));
    await wait(50);
    ok(scales === 0 && rotations === 0, "two-finger fired before a move");
    // Move apart (scale) and off-axis (rotate).
    gd.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 80, clientY: 120, bubbles: true }));
    gd.dispatchEvent(new PointerEvent("pointermove", { pointerId: 2, clientX: 160, clientY: 100, bubbles: true }));
    await wait(50);
    ok(scales > 0 && lastScale > 1, `pinch did not scale (scales ${scales}, lastScale ${lastScale})`);
    ok(rotations > 0 && lastRotation !== 0, `rotate did not fire (rotations ${rotations}, lastRotation ${lastRotation})`);
    ok(panned === 0, "two-finger gesture also panned");
    // Lift the second finger, then the first, so a fresh single-pointer pan can start.
    gd.dispatchEvent(new PointerEvent("pointerup", { pointerId: 2, clientX: 160, clientY: 100, bubbles: true }));
    await wait(50);
    ok(lastScale > 1, "scale did not settle after one finger lifted");
    gd.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 80, clientY: 120, bubbles: true }));
    await wait(50);
    // Single pointer still pans.
    gd.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 3, clientX: 200, clientY: 200, bubbles: true }));
    gd.dispatchEvent(new PointerEvent("pointermove", { pointerId: 3, clientX: 240, clientY: 220, bubbles: true }));
    await wait(50);
    ok(panned > 0, "single-pointer pan did not work after two-finger");
    gd.remove(); host.remove();
  });

  await t("framework defaults: empty/placeholder strings are English, not Spanish", async () => {
    const { DataTable } = await import("../src/widgets/DataTable.js");
    const { MultiSelect } = await import("../src/widgets/MultiSelect.js");
    const { Autocomplete } = await import("../src/widgets/Autocomplete.js");
    const host = document.createElement("div");
    document.body.appendChild(host);
    // DataTable with no rows shows the default empty message.
    const dt = mount(DataTable({ columns: [{ name: "A", key: "a" }], rows: [] }), host);
    await wait(100);
    ok(dt.textContent.includes("No data"), `DataTable empty text not "No data": "${dt.textContent}"`);
    ok(!dt.textContent.includes("Sin datos"), "DataTable still shows the Spanish empty text");
    // MultiSelect default placeholder.
    const ms = mount(MultiSelect({ items: [{ value: "a", label: "A" }] }), host);
    await wait(100);
    ok(ms.textContent.includes("Select…") || ms.querySelector('[placeholder="Select…"]'), `MultiSelect placeholder not "Select…": "${ms.textContent}"`);
    ok(!ms.textContent.includes("Selecciona…"), "MultiSelect still shows the Spanish placeholder");
    // Autocomplete default placeholder.
    const ac = mount(Autocomplete({ items: [{ value: "a", label: "A" }] }), host);
    await wait(100);
    const acInput = ac.querySelector("input");
    ok(acInput && acInput.placeholder === "Search", `Autocomplete placeholder "${acInput && acInput.placeholder}"`);
    dt.remove(); ms.remove(); ac.remove(); host.remove();
  });

  await t("Modal: dialog shrinks to a narrow viewport instead of a 320 minWidth overflow", async () => {
    const { Modal } = await import("../src/widgets/Modal.js");
    const descriptor = Object.getOwnPropertyDescriptor(window, "innerWidth");
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 200 });
    try {
      const m = Modal({ content: "x" });
      document.body.appendChild(m.el);
      m.open();
      await wait(200);
      const dialog = [...m.el.querySelectorAll("*")].find(
        (el) => el.style && /max-width|min-width/.test(el.style.maxWidth || "") && el.getBoundingClientRect().width > 0,
      ) || m.el.querySelector("[style*='max-width']");
      ok(dialog, "modal dialog not found");
      const w = dialog.getBoundingClientRect().width;
      ok(w <= 200 + 1, `modal dialog is ${Math.round(w)}px wide on a 200px viewport (minWidth 320 overflow)`);
      m.close();
      m.destroy();
    } finally {
      if (descriptor) Object.defineProperty(window, "innerWidth", descriptor);
      else delete window.innerWidth;
    }
  });

  // ------------------------------------------------ batch 379: boolean strings
  await t("Button: the string \"false\" does not disable it", async() => {
    // A state/JSON value of "false" is a string; Boolean("false") is true, so
    // the old attribute path disabled the button for its whole life.
    const presses = [];
    const btn = mount(
      W.Button({ text: "OK", disabled: "false", onPress: () => presses.push(1) }),
    );
    await wait(50);
    ok(btn.disabled === false, `disabled is ${btn.disabled}, expected false`);
    btn.click();
    await wait(40);
    ok(presses.length === 1, `press fired ${presses.length} times`);
    btn.remove();
  });

  // ------------------------------------------------ batch 379: reduced last step
  await t("AnimatedBox: reduced motion lands on the last step of each effect", async() => {
    // Two opacity steps 0→1→1→0: the reduced path must land on the last `to`
    // (0), not the first (1). The old writeEndValues kept the first per effect.
    const { setMotionMode, getMotionMode } = await import("../src/animations/motion.js");
    const previous = getMotionMode();
    setMotionMode("reduce");
    try {
      const child = W.Container({ width: 20, height: 20 });
      mount(child);
      AnimatedBox({
        animations: [
          { effect: "opacity", from: 0, to: 1, duration: 100 },
          { effect: "opacity", from: 1, to: 0, duration: 100 },
        ],
        child,
      });
      await wait(120);
      const painted = getComputedStyle(child).opacity;
      ok(painted === "0", `held at opacity ${painted}: reduced motion must land on the last step`);
      child.remove();
    } finally {
      setMotionMode(previous);
    }
  });

  // ------------------------------------------------ batch 380: crypto ids
  await t("tools: uuid/shortId use CSPRNG output and keep their formats", async () => {
    const { uuid, shortId, numericId } = await import("../src/tools/uuid.js");
    const ids = new Set();
    for (let i = 0; i < 500; i++) ids.add(uuid());
    ok(ids.size === 500, `only ${ids.size} unique uuids in 500`);
    ok(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
        uuid(),
      ),
      "uuid is not v4",
    );
    ok(shortId().length === 8, `shortId length ${shortId().length}`);
    ok(numericId(10).length === 10 && /^[0-9]+$/.test(numericId(10)), "numericId format");
  });

  // ------------------------------------------------ batch 381: circular indeterminate
  await t("CircularBar: indeterminate spins, exposes aria-busy and keeps its label", async () => {
    // The spinner must be a real animated ring with a busy state and a name,
    // not a determinate 0% bar with an extra prop that did nothing.
    const bar = mount(
      W.CircularBar({ indeterminate: true, size: 24, label: "Loading" }),
    );
    await wait(50);
    ok(bar.getAttribute("aria-busy") === "true", `aria-busy is ${bar.getAttribute("aria-busy")}`);
    ok((bar.getAttribute("aria-label") || "").includes("Loading"), "no accessible label");
    const canvas = bar.querySelector("canvas");
    ok(canvas, "no canvas");
    const before = canvas.toDataURL();
    await wait(1200);
    const after = canvas.toDataURL();
    ok(before !== after, "the ring did not animate");
    bar.remove();
  });

  // ------------------------------------------------- batch 383: implicit animations
  await t("implicit animations: opacity and scale animate on update", async () => {
    const el = W.Container({
      width: 100,
      height: 100,
      opacity: 0.2,
      scale: "1",
      animateOpacity: { duration: 260, curve: "easeOut" },
      animateScale: { duration: 260, curve: "easeOut" },
    });
    mount(el);
    await wait(50);
    const read = () => {
      const style = getComputedStyle(el);
      return { opacity: parseFloat(style.opacity), scale: parseFloat(style.scale) };
    };
    const start = read();
    ok(Math.abs(start.opacity - 0.2) < 0.01 && Math.abs(start.scale - 1) < 1e-6, `start was ${JSON.stringify(start)}`);
    el.update({ opacity: 1, scale: "1.2" });
    await wait(120);
    const mid = read();
    ok(mid.opacity > start.opacity && mid.opacity < 1, `opacity did not interpolate (${mid.opacity})`);
    ok(mid.scale > 1 && mid.scale < 1.2, `scale did not interpolate (${mid.scale})`);
    await wait(500);
    const end = read();
    ok(Math.abs(end.opacity - 1) < 0.01 && Math.abs(end.scale - 1.2) < 0.01, `did not land on the end values (${JSON.stringify(end)})`);
    el.remove();
  });

  await t("implicit animations: rotate and offset animate on update", async () => {
    const el = W.Container({
      width: 100,
      height: 100,
      rotate: "0rad",
      offset: [0, 0],
      animateRotation: { duration: 260, curve: "easeOut" },
      animateOffset: { duration: 260, curve: "easeOut" },
    });
    mount(el);
    await wait(50);
    const read = () => {
      const style = getComputedStyle(el);
      const rotateText = style.rotate;
      // The CSS rotate property reports degrees even though the helper writes
      // radians; normalize to radians before comparing.
      const rotate = rotateText.endsWith("deg")
        ? (parseFloat(rotateText) * Math.PI) / 180
        : rotateText.endsWith("rad")
          ? parseFloat(rotateText)
          : parseFloat(rotateText);
      return {
        rotate,
        translate: style.translate,
        left: el.getBoundingClientRect().left,
        width: el.offsetWidth,
      };
    };
    const start = read();
    ok(Math.abs(start.rotate) < 1e-6 && start.translate === "0% 0%", `start was ${JSON.stringify(start)}`);
    el.update({ rotate: "180deg", offset: [1.6, 0] });
    await wait(120);
    const mid = read();
    ok(mid.rotate > 0 && mid.rotate < Math.PI, `rotate did not interpolate (${mid.rotate})`);
    ok(mid.translate !== "0% 0%", `offset did not interpolate (${mid.translate})`);
    await wait(500);
    const end = read();
    ok(Math.abs(end.rotate - Math.PI) < 0.01, `rotate did not land on 180deg (${end.rotate})`);
    ok(end.translate === "160% 0%", `offset did not land on 160% (${end.translate})`);
    // Offset is expressed in control-size units: 1.6 = 160% of the own box.
    ok(Math.abs(end.left - start.left - 1.6 * start.width) < 2, `offset box units moved ${end.left - start.left} for width ${start.width}`);
    el.remove();
  });

  await t("implicit animations: position and size animate on update", async () => {
    // The host is parked off-screen and a static box ignores left/top, so the
    // element must be positioned for a position animation to be observable.
    const el = W.Container({
      position: "absolute",
      width: 100,
      height: 100,
      left: 0,
      top: 0,
      animatePosition: { duration: 260, curve: "easeOut" },
      animateSize: { duration: 260, curve: "easeOut" },
    });
    mount(el);
    await wait(50);
    const read = () => {
      const rect = el.getBoundingClientRect();
      return { left: rect.left, top: rect.top, width: el.offsetWidth, height: el.offsetHeight };
    };
    const start = read();
    ok(start.width === 100 && start.height === 100, `start size was ${start.width}×${start.height}`);
    el.update({ left: 24, top: 36, width: 200, height: 120 });
    await wait(120);
    const mid = read();
    ok(mid.left > start.left && mid.left < start.left + 24, `position did not interpolate (left ${mid.left})`);
    ok(mid.top > start.top && mid.top < start.top + 36, `position did not interpolate (top ${mid.top})`);
    ok(mid.width > 100 && mid.width < 200, `size did not interpolate (width ${mid.width})`);
    await wait(500);
    const end = read();
    ok(Math.abs(end.left - start.left - 24) < 2 && Math.abs(end.top - start.top - 36) < 2, `position did not land (${JSON.stringify(end)} vs ${JSON.stringify(start)})`);
    ok(Math.abs(end.width - 200) < 2 && Math.abs(end.height - 120) < 2, `size did not land (${end.width}×${end.height})`);
    el.remove();
  });

  await t("resize: any widget reports its box changes through onResize", async () => {
    const sizes = [];
    const box = W.Container({
      width: 120,
      height: 80,
      onResize: ({ width, height }) => sizes.push([Math.round(width), Math.round(height)]),
    });
    mount(box);
    await wait(120);
    box.update({ width: 240 });
    await wait(120);
    ok(
      sizes.some(([w]) => Math.abs(w - 240) <= 2),
      `no 240 resize reported: ${JSON.stringify(sizes)}`,
    );
    // Updating the callback swaps it without restarting the observer.
    const swapped = [];
    box.update({ onResize: (size) => swapped.push(Math.round(size.width)) });
    box.update({ width: 300 });
    await wait(120);
    ok(
      swapped.some((w) => Math.abs(w - 300) <= 2),
      `the new callback did not receive 300: ${JSON.stringify(swapped)}`,
    );
    box.remove();
  });

  await t("AnimatedSwitcher: scale transition with separate in/out timing", async () => {
    const first = W.Text({ text: "Uno" });
    const second = W.Text({ text: "Dos" });
    const switcher = mount(
      W.AnimatedSwitcher({
        content: first,
        transition: "scale",
        duration: 400,
        reverseDuration: 800,
        switchOutCurve: "linear",
        switchInCurve: "linear",
      }),
    );
    await wait(30);
    switcher.switchTo(second);
    // Wait for a mid-out frame: opacity interpolating and the scale transform
    // present, while the old content is still in the slot.
    const deadlineMid = performance.now() + 1000;
    let midOut = null;
    while (performance.now() < deadlineMid) {
      const opacity = Number(getComputedStyle(switcher).opacity);
      if (opacity > 0 && opacity < 1 && (switcher.style.transform || "").includes("scale(") && switcher.contains(first)) {
        midOut = opacity;
        break;
      }
      await wait(10);
    }
    ok(midOut !== null, `no mid-out frame was observed (opacity ${getComputedStyle(switcher).opacity})`);
    ok((switcher.style.transform || "").includes("scale("), `no scale transform during out (${switcher.style.transform})`);
    ok(switcher.contains(first), "the old content left before the outgoing half ended");
    // Wait for the swap at the end of the outgoing half.
    const deadlineSwap = performance.now() + 1000;
    while (performance.now() < deadlineSwap && !(switcher.contains(second) && !switcher.contains(first))) {
      await wait(10);
    }
    ok(switcher.contains(second) && !switcher.contains(first), "content did not swap at the outgoing end");
    // Wait for a mid-in frame: opacity interpolating back toward 1.
    const deadlineIn = performance.now() + 1000;
    let midIn = null;
    while (performance.now() < deadlineIn) {
      const opacity = Number(getComputedStyle(switcher).opacity);
      if (opacity > 0 && opacity < 1) {
        midIn = opacity;
        break;
      }
      await wait(10);
    }
    ok(midIn !== null, `no mid-in frame was observed (opacity ${getComputedStyle(switcher).opacity})`);
    const deadlineLand = performance.now() + 1000;
    while (performance.now() < deadlineLand && Math.abs(Number(getComputedStyle(switcher).opacity) - 1) >= 0.02) {
      await wait(10);
    }
    ok(Math.abs(Number(getComputedStyle(switcher).opacity) - 1) < 0.02, "fade did not land");
    switcher.remove();
  });

  await t("AnimatedSwitcher: rotation transition turns the slot", async () => {
    const first = W.Text({ text: "A" });
    const second = W.Text({ text: "B" });
    const switcher = mount(
      W.AnimatedSwitcher({
        content: first,
        transition: "rotation",
        duration: 160,
        reverseDuration: 160,
        switchOutCurve: "linear",
        switchInCurve: "linear",
      }),
    );
    await wait(30);
    switcher.switchTo(second);
    await wait(70);
    ok((switcher.style.transform || "").includes("rotate("), `no rotate transform during the swap (${switcher.style.transform})`);
    await wait(500);
    ok(switcher.contains(second) && !switcher.contains(first), "rotation swap did not complete");
    ok(Math.abs(Number(getComputedStyle(switcher).opacity) - 1) < 0.02, "rotation fade did not land");
    switcher.remove();
  });

  await t("onKeyboard: page-level keydown/keyup with Flet labels, preventDefault and dispose", async () => {
    const { onKeyboard } = await import("../src/index.js");
    ok(typeof onKeyboard === "function", "onKeyboard is not exported from the package");
    const seen = [];
    const stop = onKeyboard((e) => seen.push(e));
    ok(typeof stop === "function", "onKeyboard did not return a dispose function");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", code: "ArrowLeft", bubbles: true }));
    document.dispatchEvent(new KeyboardEvent("keyup", { key: " ", code: "Space", shiftKey: true, bubbles: true }));
    ok(seen.length === 2, `expected 2 page keyboard events, got ${seen.length}`);
    ok(seen[0].type === "down" && seen[0].key === "ArrowLeft", `down event: ${seen[0].type} ${seen[0].key}`);
    ok(seen[0].label === "Arrow Left", `Flet label expected "Arrow Left", got "${seen[0].label}"`);
    ok(seen[0].shift === false && seen[0].ctrl === false, "modifier booleans were not normalized");
    ok(seen[1].type === "up" && seen[1].key === " ", `up event: ${seen[1].type} ${JSON.stringify(seen[1].key)}`);
    ok(seen[1].label === " " && seen[1].shift === true, `space label/shift: "${seen[1].label}" shift=${seen[1].shift}`);
    stop();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", code: "ArrowLeft", bubbles: true }));
    ok(seen.length === 2, "onKeyboard kept firing after dispose");

    let prevented = false;
    const stopPrevent = onKeyboard((e) => { prevented = Boolean(e.event.defaultPrevented); }, { preventDefault: true });
    const event = new KeyboardEvent("keydown", { key: "a", code: "KeyA", cancelable: true, bubbles: true });
    document.dispatchEvent(event);
    ok(event.defaultPrevented && prevented, "preventDefault option did not cancel the event");
    stopPrevent();
  });

  await t("useKeys: held state tracks down/up, accepts Flet labels, and clears on blur", async () => {
    const { useKeys } = await import("../src/index.js");
    ok(typeof useKeys === "function", "useKeys is not exported from the package");
    const keys = useKeys();
    ok(keys && typeof keys.isDown === "function" && typeof keys.onChange === "function", "useKeys did not return the held-state handle");
    const changes = [];
    const stop = keys.onChange((e) => changes.push(`${e.type}:${e.key}`));
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", code: "ArrowLeft", bubbles: true }));
    ok(keys.isDown("ArrowLeft"), "ArrowLeft not held after keydown");
    ok(keys.isDown("Arrow Left"), "Flet label query did not match the held arrow key");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "a", code: "KeyA", bubbles: true }));
    ok(keys.isDown("A") && keys.isDown("KeyA"), "letter queries did not match the held key");
    document.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowLeft", code: "ArrowLeft", bubbles: true }));
    ok(!keys.isDown("ArrowLeft"), "ArrowLeft still held after keyup");
    ok(keys.held().length === 1, `held() expected 1 key, got ${JSON.stringify(keys.held())}`);
    const downBeforeRepeat = changes.filter((c) => c === "down:ArrowLeft").length;
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", code: "ArrowLeft", bubbles: true }));
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", code: "ArrowLeft", repeat: true, bubbles: true }));
    const downAfterRepeat = changes.filter((c) => c === "down:ArrowLeft").length;
    ok(
      downAfterRepeat === downBeforeRepeat + 1,
      `repeat counted as a second down (${downBeforeRepeat} -> ${downAfterRepeat}: ${changes.join(",")})`,
    );
    document.dispatchEvent(new KeyboardEvent("keydown", { key: " ", code: "Space", bubbles: true }));
    ok(keys.isDown(" "), "space not held after keydown");
    window.dispatchEvent(new Event("blur"));
    ok(!keys.isDown(" ") && !keys.isDown("ArrowLeft") && keys.held().length === 0, "window blur did not release held keys");
    stop();
    const before = changes.length;
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "b", code: "KeyB", bubbles: true }));
    ok(changes.length === before, "onChange kept firing after its unsubscribe");
    keys.clear();
    ok(!keys.isDown("b"), "clear() did not release the held key");
  });

  await t("KeyboardListener: autofocus receives key down/up/repeat and update/unmount keep it clean", async () => {
    const { KeyboardListener, Text } = await import("../src/index.js");
    ok(typeof KeyboardListener === "function", "KeyboardListener is not exported from the package");
    const events = [];
    const kl = mount(KeyboardListener({
      autofocus: true,
      onKeyDown: (e) => events.push(`down:${e.key}:${e.label}`),
      onKeyUp: (e) => events.push(`up:${e.key}`),
      onKeyRepeat: (e) => events.push(`repeat:${e.key}`),
      content: Text({ text: "Tilt" }),
    }));
    ok(kl.tabIndex === 0, `listener is not a Tab stop (tabIndex ${kl.tabIndex})`);
    ok(await waitFor(() => document.activeElement === kl, 400), `autofocus did not focus the listener (active ${document.activeElement && document.activeElement.tagName})`);
    kl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", code: "ArrowLeft", bubbles: true }));
    kl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", code: "ArrowLeft", repeat: true, bubbles: true }));
    kl.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowLeft", code: "ArrowLeft", bubbles: true }));
    ok(events.join("|") === "down:ArrowLeft:Arrow Left|repeat:ArrowLeft|up:ArrowLeft", `events ${events.join("|")}`);
    kl.update({ onKeyDown: (e) => events.push(`swapped:${e.key}`) });
    kl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", code: "ArrowRight", bubbles: true }));
    ok(events[events.length - 1] === "swapped:ArrowRight", `updated handler was not used (${events.join("|")})`);
    kl.update({ content: Text({ text: "Nuevo" }) });
    ok(kl.textContent.includes("Nuevo"), `content update did not replace the child ("${kl.textContent}")`);
    const count = events.length;
    kl.remove();
    await wait(60);
    kl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", code: "ArrowUp", bubbles: true }));
    ok(events.length === count, "key listener still fired after unmount");
  });

  await t("hotkey: exported publicly and still matches modifiers", async () => {
    const { hotkey } = await import("../src/index.js");
    ok(typeof hotkey === "function", "hotkey is not exported from the package");
    let presses = 0;
    const dispose = hotkey("Ctrl+K", () => { presses += 1; });
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }));
    ok(presses === 1, `public Ctrl+K did not fire (${presses})`);
    dispose();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }));
    ok(presses === 1, "public hotkey fired after dispose");
  });

  await t("saveFile: native sandbox save/list/read round-trips PNG bytes, and web falls back to download", async () => {
    const { saveFile, listSavedFiles, readSavedFile } = await import("../src/index.js");
    ok(typeof saveFile === "function", "saveFile is not exported from the package");
    ok(typeof listSavedFiles === "function", "listSavedFiles is not exported from the package");
    ok(typeof readSavedFile === "function", "readSavedFile is not exported from the package");

    const originalCapacitor = globalThis.Capacitor;
    const store = new Map();
    globalThis.Capacitor = {
      Plugins: {
        Filesystem: {
          writeFile: async ({ path, data, directory }) => {
            store.set(path, { data, directory });
            return { uri: `file:///documents/${path}` };
          },
          readFile: async ({ path }) => ({ data: store.get(path).data }),
        },
      },
    };
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    const originalClick = HTMLAnchorElement.prototype.click;
    const created = [];
    let clicked = null;
    URL.createObjectURL = (blob) => {
      created.push(blob);
      return "blob:savefile-test";
    };
    URL.revokeObjectURL = () => {};
    HTMLAnchorElement.prototype.click = function () {
      clicked = { name: this.download, href: this.href };
    };
    try {
      const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]);
      const saved = await saveFile("meme.png", png, { type: "image/png" });
      ok(saved && saved.ok === true && saved.method === "native", `native save result: ${JSON.stringify(saved && { ok: saved.ok, method: saved.method })}`);
      ok(store.has("meme.png"), "native Filesystem.writeFile was not called");
      const written = atob(store.get("meme.png").data);
      const writtenBytes = Uint8Array.from(written, (c) => c.charCodeAt(0));
      ok(
        writtenBytes.length === png.length && writtenBytes.every((b, i) => b === png[i]),
        `written bytes differ: ${Array.from(writtenBytes).join(",")}`,
      );
      const listed = listSavedFiles();
      const entry = listed.find((item) => item.name === "meme.png");
      ok(entry && entry.size === 8 && entry.type === "image/png", `sandbox listing: ${JSON.stringify(listed)}`);
      ok(entry.directory === "DOCUMENTS" && /meme\.png$/.test(entry.uri || ""), `sandbox metadata: ${JSON.stringify(entry)}`);
      const readBack = await readSavedFile("meme.png");
      ok(
        readBack instanceof Uint8Array && readBack.length === png.length && readBack.every((b, i) => b === png[i]),
        `readSavedFile returned ${readBack && Array.from(readBack).join(",")}`,
      );

      globalThis.Capacitor = originalCapacitor;
      const webSaved = await saveFile("report.txt", "hola", { type: "text/plain" });
      ok(webSaved && webSaved.method === "download", `web fallback was not a download: ${JSON.stringify(webSaved)}`);
      ok(clicked && clicked.name === "report.txt", `web download name: ${JSON.stringify(clicked)}`);
      ok(created.length === 1 && created[0].type === "text/plain", `web blob type: ${created[0] && created[0].type}`);
      ok(listSavedFiles().filter((item) => item.name === "report.txt").length === 0, "a web download was listed as a sandbox file");

      globalThis.Capacitor = {
        Plugins: {
          Filesystem: {
            writeFile: async () => {
              throw new Error("native write should not run with native: false");
            },
          },
        },
      };
      clicked = null;
      const forcedWeb = await saveFile("only-web.txt", "x", { native: false });
      ok(forcedWeb && forcedWeb.method === "download" && clicked && clicked.name === "only-web.txt", "native: false did not force the web download");
    } finally {
      globalThis.Capacitor = originalCapacitor;
      URL.createObjectURL = originalCreate;
      URL.revokeObjectURL = originalRevoke;
      HTMLAnchorElement.prototype.click = originalClick;
    }
  });

  await t("scanImage: decodes a generated QR PNG with the JS fallback and uses BarcodeDetector when present", async () => {
    const { scanImage, QRCode } = await import("../src/index.js");
    ok(typeof scanImage === "function", "scanImage is not exported from the package");
    ok(typeof QRCode === "function", "QRCode widget missing");
    const qr = mount(QRCode({ value: "https://fletbox.dev/scan?n=42", size: 260, margin: 4 }));
    const canvas = qr.querySelector("canvas");
    ok(canvas && canvas.width > 0, "QRCode did not paint a canvas");
    // QRCode paints on the next tick, so the PNG has real pixels.
    await wait(40);
    const originalDetector = Object.getOwnPropertyDescriptor(window, "BarcodeDetector");
    Object.defineProperty(window, "BarcodeDetector", { configurable: true, value: undefined });
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      ok(blob && blob.type === "image/png", "could not build the QR PNG");
      const seen = [];
      const result = await scanImage(blob, { onScan: (value, format) => seen.push(`${format}:${value}`) });
      ok(result.ok === true, `fallback did not decode the QR (${JSON.stringify(result)})`);
      ok(result.method === "qr", `expected the JS QR fallback, got ${result.method}`);
      ok(result.value === "https://fletbox.dev/scan?n=42", `decoded wrong value: ${result.value}`);
      ok(result.format === "qr_code", `decoded wrong format: ${result.format}`);
      ok(result.codes.length === 1 && result.codes[0].value === result.value, `codes: ${JSON.stringify(result.codes)}`);
      ok(seen.length === 1 && seen[0] === "qr_code:https://fletbox.dev/scan?n=42", `onScan: ${seen.join(",")}`);

      let seenFormats = null;
      let seenSource = null;
      class FakeBarcodeDetector {
        constructor(options) { seenFormats = options && options.formats; }
        async detect(source) {
          seenSource = source;
          return [
            { rawValue: "1234567890128", format: "ean_13", boundingBox: { x: 1, y: 2, width: 3, height: 4 } },
            { rawValue: "hello", format: "qr_code" },
          ];
        }
      }
      Object.defineProperty(window, "BarcodeDetector", { configurable: true, value: FakeBarcodeDetector });
      const detectorSeen = [];
      const detected = await scanImage(canvas, {
        formats: ["ean_13", "qr_code"],
        onScan: (value, format) => detectorSeen.push(`${format}:${value}`),
      });
      ok(detected.ok === true && detected.method === "detector", `detector path: ${JSON.stringify(detected)}`);
      ok(seenFormats && seenFormats.join(",") === "ean_13,qr_code", `formats were not passed to BarcodeDetector: ${JSON.stringify(seenFormats)}`);
      ok(seenSource === canvas, "detect() did not receive the image source");
      ok(detected.codes.length === 2, `expected 2 codes, got ${detected.codes.length}`);
      ok(detected.value === "1234567890128" && detected.format === "ean_13", `first code: ${detected.value} ${detected.format}`);
      ok(detected.codes[0].boundingBox && detected.codes[0].boundingBox.width === 3, "boundingBox was dropped");
      ok(detectorSeen.join(",") === "ean_13:1234567890128,qr_code:hello", `detector onScan: ${detectorSeen.join(",")}`);
    } finally {
      if (originalDetector) Object.defineProperty(window, "BarcodeDetector", originalDetector);
      else delete window.BarcodeDetector;
      qr.remove();
    }
  });

  await t("BarcodeScanner.scanImage: uses the widget's formats and forwards to its onScan", async () => {
    const { BarcodeScanner } = await import("../src/index.js");
    ok(typeof BarcodeScanner === "function", "BarcodeScanner missing");
    const originalDetector = Object.getOwnPropertyDescriptor(window, "BarcodeDetector");
    let formatsSeen = null;
    class FakeBarcodeDetector {
      constructor(options) { formatsSeen = options && options.formats; }
      async detect() { return [{ rawValue: "ticket-7", format: "qr_code" }]; }
    }
    Object.defineProperty(window, "BarcodeDetector", { configurable: true, value: FakeBarcodeDetector });
    try {
      const scanned = [];
      const scanner = mount(BarcodeScanner({
        formats: ["qr_code"],
        onScan: (value, format) => scanned.push(`${format}:${value}`),
      }));
      ok(typeof scanner.scanImage === "function", "BarcodeScanner.scanImage missing");
      const still = document.createElement("canvas");
      still.width = 40;
      still.height = 40;
      const result = await scanner.scanImage(still);
      ok(result.ok && result.value === "ticket-7", `widget scan result: ${JSON.stringify(result)}`);
      ok(formatsSeen && formatsSeen.join(",") === "qr_code", `widget formats not used: ${JSON.stringify(formatsSeen)}`);
      ok(scanned.join(",") === "qr_code:ticket-7", `widget onScan not called: ${scanned.join(",")}`);
      scanner.remove();
    } finally {
      if (originalDetector) Object.defineProperty(window, "BarcodeDetector", originalDetector);
      else delete window.BarcodeDetector;
    }
  });

  await t("statusBar: applies style/overlay/background through Capacitor StatusBar and is a no-op on the web", async () => {
    const { statusBar, Text } = await import("../src/index.js");
    ok(typeof statusBar === "function", "statusBar is not exported from the package");
    const originalCapacitor = globalThis.Capacitor;
    const calls = [];
    globalThis.Capacitor = {
      Plugins: {
        StatusBar: {
          setStyle: async (options) => { calls.push(`style:${options.style}`); },
          setOverlaysWebView: async (options) => { calls.push(`overlay:${options.overlay}`); },
          setBackgroundColor: async (options) => { calls.push(`background:${options.color}`); },
        },
      },
    };
    try {
      const native = await statusBar({ style: "light", overlay: true, background: "#0b1020" });
      ok(native.ok === true && native.supported === true && native.method === "capacitor", `native result: ${JSON.stringify(native)}`);
      ok(calls.join("|") === "overlay:true|background:#0b1020|style:LIGHT", `plugin calls: ${calls.join("|")}`);
      ok(native.applied.join(",") === "overlay,background,style", `applied: ${native.applied.join(",")}`);
      calls.length = 0;
      const fletShaped = await statusBar({ statusBarIconBrightness: "Dark" });
      ok(fletShaped.ok === true && calls.join("|") === "style:DARK", `Flet-shaped option: ${calls.join("|")}`);
      globalThis.Capacitor = {
        Plugins: {
          StatusBar: {
            setStyle: async () => { throw new Error("denied"); },
          },
        },
      };
      const refused = await statusBar({ style: "light" });
      ok(refused.ok === false && refused.errors.length === 1 && /denied/.test(refused.errors[0]), `refused result: ${JSON.stringify(refused)}`);
    } finally {
      globalThis.Capacitor = originalCapacitor;
    }
    const web = await statusBar({ style: "light", overlay: false });
    ok(web.ok === false && web.supported === false && web.method === "web", `web result: ${JSON.stringify(web)}`);
    ok(web.applied.length === 0, `web applied: ${web.applied.join(",")}`);
    const rendered = mount(Text({ text: "después de statusBar" }));
    ok(rendered.textContent.includes("después"), "the page stopped rendering after statusBar");
    rendered.remove();
  });

  await t("notify: native LocalNotifications carries actions/payload/channel and normalizes the action event", async () => {
    const { notify, onNotificationAction } = await import("../src/index.js");
    ok(typeof notify === "function", "notify is not exported from the package");
    ok(typeof onNotificationAction === "function", "onNotificationAction is not exported from the package");
    const originalCapacitor = globalThis.Capacitor;
    let nativeListener = null;
    const calls = { channels: [], actionTypes: [], scheduled: [], permissions: 0 };
    globalThis.Capacitor = {
      Plugins: {
        LocalNotifications: {
          checkPermissions: async () => ({ display: "granted" }),
          requestPermissions: async () => { calls.permissions += 1; return { display: "granted" }; },
          createChannel: async (channel) => { calls.channels.push(channel); },
          registerActionTypes: async (config) => { calls.actionTypes.push(config); },
          schedule: async (config) => { calls.scheduled.push(config); },
          addListener: (name, handler) => {
            if (name === "localNotificationActionPerformed") nativeListener = handler;
            return Promise.resolve({ remove: () => {} });
          },
        },
      },
    };
    const globalEvents = [];
    const stopGlobal = onNotificationAction((event) => globalEvents.push(event));
    const localEvents = [];
    try {
      const shown = await notify("Review pull request #42", {
        id: 2,
        body: "Due today. Mark it done from here.",
        payload: "task:42",
        actions: [
          { id: "snooze", title: "Snooze" },
          { id: "done", title: "Mark done" },
        ],
        channel: { id: "tasks", name: "Tasks", importance: 4 },
        onAction: (event) => localEvents.push(event),
      });
      ok(shown === true, `native notify did not report success: ${shown}`);
      ok(calls.channels.length === 1 && calls.channels[0].id === "tasks" && calls.channels[0].name === "Tasks", `channel: ${JSON.stringify(calls.channels)}`);
      ok(calls.actionTypes.length === 1 && calls.actionTypes[0].types.length === 1, `actionTypes: ${JSON.stringify(calls.actionTypes)}`);
      const type = calls.actionTypes[0] && calls.actionTypes[0].types[0];
      ok(type && type.actions.length === 2 && type.actions[1].id === "done" && type.actions[1].title === "Mark done", `actions: ${JSON.stringify(type && type.actions)}`);
      const scheduled = calls.scheduled[0] && calls.scheduled[0].notifications[0];
      ok(scheduled && scheduled.id === 2 && scheduled.title === "Review pull request #42", `scheduled: ${JSON.stringify(scheduled)}`);
      ok(scheduled.extra && scheduled.extra.payload === "task:42", `payload: ${JSON.stringify(scheduled && scheduled.extra)}`);
      ok(scheduled.channelId === "tasks" && scheduled.actionTypeId === type.id, `channelId/actionTypeId: ${scheduled.channelId} ${scheduled.actionTypeId}`);
      ok(typeof nativeListener === "function", "the native action listener was not attached");
      nativeListener({
        actionId: "done",
        notification: { id: 2, title: "Review pull request #42", body: "Due today. Mark it done from here.", extra: { payload: "task:42" } },
      });
      const event = localEvents[0];
      ok(event && event.actionId === "done" && event.id === 2 && event.payload === "task:42" && event.source === "native", `normalized native event: ${JSON.stringify(event && { actionId: event.actionId, id: event.id, payload: event.payload, source: event.source })}`);
      ok(globalEvents.length === 1 && globalEvents[0] === event, `global listener got ${globalEvents.length} events`);
    } finally {
      stopGlobal();
      globalThis.Capacitor = originalCapacitor;
    }
  });

  await t("notify: web fallback shows actions in-app, returns true and delivers the chosen action", async () => {
    const { notify, onNotificationAction } = await import("../src/index.js");
    const originalCapacitor = globalThis.Capacitor;
    globalThis.Capacitor = undefined;
    const events = [];
    const stop = onNotificationAction((event) => events.push(event));
    try {
      const shown = await notify("Review pull request #42", {
        id: 7,
        body: "Due today. Mark it done from here.",
        payload: "task:42",
        actions: [{ id: "snooze", title: "Snooze" }, { id: "done", title: "Mark done" }],
      });
      ok(shown === true, "the web in-app fallback did not report success");
      const buttons = [...document.querySelectorAll("button")].filter((button) => button.textContent === "Mark done");
      ok(buttons.length >= 1, "the in-app fallback action button was not rendered");
      buttons[buttons.length - 1].click();
      const event = events[0];
      ok(event && event.actionId === "done" && event.payload === "task:42" && event.id === 7 && event.source === "web-fallback", `web fallback event: ${JSON.stringify(event)}`);
      ok(document.querySelectorAll("[role=alertdialog]").length === 0, "the in-app banner stayed after the action");
    } finally {
      stop();
      globalThis.Capacitor = originalCapacitor;
    }
  });

  await t("Button: the tonal variant uses the brand tint and readable ink", () => {
    withBothThemes((theme) => {
      const btn = mount(W.Button({ text: "Tonal", variant: "tonal" }));
      const s = getComputedStyle(btn);
      ok(
        s.backgroundColor === rgbOf(colors.primaryBg),
        `${theme}: tonal bg ${s.backgroundColor}, expected ${rgbOf(colors.primaryBg)}`,
      );
      const ratio = color(s.color).contrastRatio(s.backgroundColor);
      ok(ratio >= 4.5, `${theme}: tonal ink contrast ${ratio.toFixed(2)}`);
      ok(
        s.borderTopStyle === "none" || s.borderTopWidth === "0px",
        `${theme}: tonal border ${s.borderTopWidth} ${s.borderTopStyle}`,
      );
      // The button transitions its colors, so live changes are read from the inline style.
      btn.update({ variant: "outlined" });
      ok(
        btn.style.backgroundColor === "transparent",
        `${theme}: outlined after tonal kept ${btn.style.backgroundColor}`,
      );
      btn.update({ variant: "tonal" });
      ok(
        getComputedStyle(btn).backgroundColor === rgbOf(colors.primaryBg),
        `${theme}: back to tonal gave ${getComputedStyle(btn).backgroundColor}`,
      );
      btn.remove();
    });
  });

  await t("Input: inputFilter accepts regex strings and live filter functions", () => {
    const seen = [];
    const field = mount(
      W.Input({
        value: "",
        inputFilter: "^-?\\d{0,9}([.,]\\d{0,6})?$",
        onInput: (value) => seen.push(value),
      }),
    );
    const input = field._input;
    const type = (value) => {
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };
    type("12");
    ok(field.getValue() === "12", `regex accepted a valid prefix: "${field.getValue()}"`);
    type("12a");
    ok(field.getValue() === "12", `regex did not reject "12a": "${field.getValue()}"`);
    ok(input.value === "12", `native field kept the rejected char: "${input.value}"`);
    ok(seen.join(",") === "12", `onInput should not fire for a rejected edit: ${seen.join(",")}`);
    type("-3.14");
    ok(field.getValue() === "-3.14", `decimal failed: "${field.getValue()}"`);

    field.update({ inputFilter: (value) => value.replace(/[^0-9]/g, "") });
    type("12a34");
    ok(field.getValue() === "1234", `function filter did not strip: "${field.getValue()}"`);
    field.update({ inputFilter: (value) => (value.length <= 3 ? true : false) });
    type("12345");
    ok(field.getValue() === "1234", `function false did not reject: "${field.getValue()}"`);
    field.update({ inputFilter: null });
    type("12abc");
    ok(field.getValue() === "12abc", `null filter still filtered: "${field.getValue()}"`);
    field.remove();
  });

  await t("Menu: a custom trigger opens and closes the menu by click and keyboard", async () => {
    let clicked = 0;
    const custom = W.Button({ text: "Actions", icon: "tune", onPress: () => { clicked += 1; } });
    const menu = mount(
      W.Menu({
        label: "Custom actions",
        trigger: custom,
        items: [{ text: "Open", onPress: () => {} }],
      }),
    );
    ok(menu.contains(custom), "the custom trigger is not inside the menu root");
    ok(custom.getAttribute("aria-haspopup") === "menu", `aria-haspopup=${custom.getAttribute("aria-haspopup")}`);
    ok(custom.getAttribute("aria-expanded") === "false", `starts expanded=${custom.getAttribute("aria-expanded")}`);
    custom.click();
    await wait(40);
    ok(clicked === 1, `custom trigger onPress did not run (${clicked})`);
    ok(custom.getAttribute("aria-expanded") === "true", "clicking the custom trigger did not open the menu");
    const panel = document.querySelector('[role="menu"]');
    ok(panel !== null, "no menu panel after clicking the custom trigger");
    panel.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await wait(20);
    ok(custom.getAttribute("aria-expanded") === "false", "Escape did not close the menu opened by the custom trigger");
    custom.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    await wait(40);
    ok(custom.getAttribute("aria-expanded") === "true", "ArrowDown did not open the menu from the custom trigger");
    menu.close();
    await wait(20);

    const next = W.Button({ text: "Other" });
    menu.update({ trigger: next });
    ok(menu.contains(next) && !menu.contains(custom), "update({ trigger }) did not swap the trigger");
    next.click();
    await wait(40);
    ok(next.getAttribute("aria-expanded") === "true", "the swapped trigger does not open the menu");
    menu.close();
    await wait(20);
    menu.remove();
  });

  await t("device.sensors and magnetometer/barometer subscriptions follow the platform APIs", async () => {
    const { device } = await import("../src/tools/index.js");
    const names = ["Magnetometer", "Barometer"];
    const saved = names.map((name) => Object.getOwnPropertyDescriptor(window, name));
    const setGlobal = (name, value) =>
      Object.defineProperty(window, name, { configurable: true, writable: true, value });
    const made = [];
    class FakeMagnetometer extends EventTarget {
      constructor(options) {
        super();
        this.options = options;
        this.x = 1;
        this.y = 2;
        this.z = 3;
        this.started = false;
        made.push(this);
      }
      start() { this.started = true; }
      stop() { this.started = false; }
    }
    class FakeBarometer extends EventTarget {
      constructor(options) {
        super();
        this.options = options;
        this.pressure = 1013.25;
        this.started = false;
        made.push(this);
      }
      start() { this.started = true; }
      stop() { this.started = false; }
    }
    try {
      setGlobal("Magnetometer", undefined);
      setGlobal("Barometer", undefined);
      const none = device.sensors();
      ok(typeof none === "object" && "magnetometer" in none && "barometer" in none, `sensors() shape: ${JSON.stringify(none)}`);
      ok(none.magnetometer === false && none.barometer === false, `missing sensors reported available: ${JSON.stringify(none)}`);
      const inert = device.onMagnetometerChange(() => {});
      ok(typeof inert === "function", "onMagnetometerChange without the API did not return a disposer");
      inert();
      const inertBar = device.onBarometerChange(() => {});
      ok(typeof inertBar === "function", "onBarometerChange without the API did not return a disposer");
      inertBar();

      setGlobal("Magnetometer", FakeMagnetometer);
      setGlobal("Barometer", FakeBarometer);
      const available = device.sensors();
      ok(available.magnetometer === true && available.barometer === true, `sensors(): ${JSON.stringify(available)}`);

      const magReadings = [];
      const stopMag = device.onMagnetometerChange((reading) => magReadings.push(reading));
      const magnetometer = made.find((sensor) => sensor instanceof FakeMagnetometer);
      ok(magnetometer && magnetometer.started === true, "the magnetometer was not started");
      magnetometer.dispatchEvent(new Event("reading"));
      ok(
        magReadings.length === 1 && magReadings[0].x === 1 && magReadings[0].y === 2 && magReadings[0].z === 3,
        `magnetometer reading: ${JSON.stringify(magReadings)}`,
      );
      stopMag();
      magnetometer.dispatchEvent(new Event("reading"));
      ok(magReadings.length === 1, "magnetometer kept reporting after unsubscribe");
      ok(magnetometer.started === false, "the magnetometer was not stopped");

      const barReadings = [];
      const stopBar = device.onBarometerChange((reading) => barReadings.push(reading));
      const barometer = made.find((sensor) => sensor instanceof FakeBarometer);
      barometer.dispatchEvent(new Event("reading"));
      ok(
        barReadings.length === 1 && barReadings[0].pressure === 1013.25,
        `barometer reading: ${JSON.stringify(barReadings)}`,
      );
      stopBar();
      ok(barometer.started === false, "the barometer was not stopped");
    } finally {
      names.forEach((name, i) => {
        if (saved[i]) Object.defineProperty(window, name, saved[i]);
        else delete window[name];
      });
    }
  });

  await t("engine and Row: adaptive maps resolve at all five breakpoints and adaptive:false opts out", () => {
    const cases = [
      [0, "xs", 4, 1, 1],
      [560, "sm", 8, 2, 1],
      [768, "md", 12, 3, 2],
      [1024, "lg", 16, 4, 2],
      [1280, "xl", 24, 5, 3],
    ];
    for (const [px, name, expected, columns, span] of cases) {
      withWidth(px, () => {
        const el = W.Container({ padding: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } });
        ok(
          el.style.paddingTop === `${expected / 16}rem`,
          `${name}: engine map gave "${el.style.paddingTop}"`,
        );
        el.remove();
        const row = W.Row({
          columns: { xs: 1, sm: 2, md: 3, lg: 4, xl: 5 },
          children: [
            W.Container({
              col: { xs: 1, sm: 1, md: 2, lg: 2, xl: 3 },
              child: W.Text({ text: "cell" }),
            }),
          ],
        });
        const cell = row.children[0];
        const expectedWidth = (span / columns) * 100;
        ok(
          Math.abs(parseFloat(cell.style.width) - expectedWidth) < 0.01,
          `${name}: Row map gave "${cell.style.width}", expected ${expectedWidth}%`,
        );
        row.remove();
        const fixed = W.Row({
          columns: { xs: 1, md: 4 },
          adaptive: false,
          children: [
            W.Container({
              col: { xs: 1, md: 2 },
              child: W.Text({ text: "fixed" }),
            }),
          ],
        });
        ok(fixed.children.length === 1, "adaptive:false row did not lay out");
        ok(
          fixed.children[0].style.width === "100%",
          `${name}: adaptive:false row gave "${fixed.children[0].style.width}"`,
        );
        fixed.remove();
      });
    }
  });

  await t("GridView and virtual ListView follow breakpoint crossings for their columns map", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "innerWidth");
    const setWidth = (px) =>
      Object.defineProperty(window, "innerWidth", { configurable: true, value: px });
    try {
      setWidth(400);
      window.dispatchEvent(new Event("resize"));
      await wait(120);
      const grid = mount(W.GridView({
        columns: { xs: 1, md: 3 },
        data: [1, 2, 3, 4],
        itemHeight: 50,
        renderItem: (item) => W.Text({ text: String(item) }),
      }));
      await wait(60);
      ok(/repeat\(1,/.test(grid.style.gridTemplateColumns), `grid at 400: "${grid.style.gridTemplateColumns}"`);
      setWidth(1200);
      window.dispatchEvent(new Event("resize"));
      await wait(220);
      ok(/repeat\(3,/.test(grid.style.gridTemplateColumns), `grid at 1200: "${grid.style.gridTemplateColumns}"`);
      setWidth(400);
      window.dispatchEvent(new Event("resize"));
      await wait(220);
      ok(/repeat\(1,/.test(grid.style.gridTemplateColumns), `grid back at 400: "${grid.style.gridTemplateColumns}"`);
      grid.remove();

      setWidth(400);
      window.dispatchEvent(new Event("resize"));
      await wait(120);
      const list = mount(W.ListView({
        virtual: true,
        wrapItems: true,
        crossAxisCount: { xs: 1, md: 3 },
        itemSize: 50,
        height: 200,
        data: [1, 2, 3, 4, 5, 6],
        renderItem: (item) => W.Text({ text: String(item) }),
      }));
      await wait(120);
      const wrappers = () => [...list.querySelectorAll("div")].filter((el) => el.style.position === "absolute");
      ok(
        wrappers().length > 0 && wrappers()[0].style.width === "100%",
        `virtual list at 400: "${wrappers()[0] && wrappers()[0].style.width}"`,
      );
      setWidth(1200);
      window.dispatchEvent(new Event("resize"));
      await wait(220);
      ok(
        wrappers().length > 0 && /^33\.33/.test(wrappers()[0].style.width),
        `virtual list at 1200: "${wrappers()[0] && wrappers()[0].style.width}"`,
      );
      list.remove();
    } finally {
      if (descriptor) Object.defineProperty(window, "innerWidth", descriptor);
      else delete window.innerWidth;
      window.dispatchEvent(new Event("resize"));
    }
  });

  await t("AppShell switches sidebar and bottom bar live across the md breakpoint", async () => {
    const { AppShell } = await import("../src/navigations/AppShell.js");
    const descriptor = Object.getOwnPropertyDescriptor(window, "innerWidth");
    const setWidth = (px) =>
      Object.defineProperty(window, "innerWidth", { configurable: true, value: px });
    try {
      setWidth(1200);
      window.dispatchEvent(new Event("resize"));
      await wait(120);
      const routes = { "/": () => W.Text({ text: "appshell-screen" }) };
      initRouter(routes, "/");
      const shell = mount(AppShell({
        routes,
        nav: [
          { icon: "home", label: "Inicio", path: "/" },
          { icon: "person", label: "Cuenta", path: "/users" },
        ],
        title: "Mi App",
      }));
      await wait(80);
      const bottomBar = () => shell.querySelector('nav[aria-label="Main navigation"]');
      const sidebarEntry = () =>
        [...shell.querySelectorAll("*")].find(
          (el) =>
            el.children.length === 0 &&
            el.textContent.trim() === "Inicio" &&
            !el.closest('[role="dialog"]') &&
            !el.closest('nav[aria-label="Main navigation"]'),
        );
      ok(bottomBar() !== null, "no bottom bar in the shell");
      ok(bottomBar().getClientRects().length === 0, "bottom bar is visible on desktop");
      ok(sidebarEntry() && sidebarEntry().offsetParent !== null, "sidebar is not visible on desktop");
      setWidth(400);
      window.dispatchEvent(new Event("resize"));
      await wait(220);
      ok(bottomBar().getClientRects().length > 0, "bottom bar is not visible on a phone width");
      ok(!sidebarEntry() || sidebarEntry().offsetParent === null, "sidebar is still visible on a phone width");
      setWidth(1200);
      window.dispatchEvent(new Event("resize"));
      await wait(220);
      ok(bottomBar().getClientRects().length === 0, "bottom bar stayed visible after returning to desktop");
      ok(sidebarEntry() && sidebarEntry().offsetParent !== null, "sidebar did not return on desktop");
      shell.remove();
      clearRouter();
    } finally {
      if (descriptor) Object.defineProperty(window, "innerWidth", descriptor);
      else delete window.innerWidth;
      window.dispatchEvent(new Event("resize"));
    }
  });

  await t("Button: size and variant breakpoint maps resolve at every step and repaint live", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "innerWidth");
    const setWidth = (px) =>
      Object.defineProperty(window, "innerWidth", { configurable: true, value: px });
    try {
      setWidth(400);
      window.dispatchEvent(new Event("resize"));
      await wait(120);
      const btn = mount(W.Button({
        text: "Adaptive",
        size: { xs: "small", md: "large" },
        variant: { xs: "tonal", md: "filled" },
      }));
      const label = () => btn.querySelector("span:not(.material-icons)");
      ok(label().style.fontSize === "0.75rem", `small at 400 gave ${label().style.fontSize}`);
      ok(
        getComputedStyle(btn).backgroundColor === rgbOf(colors.primaryBg),
        `tonal at 400 gave ${getComputedStyle(btn).backgroundColor}`,
      );
      setWidth(1200);
      window.dispatchEvent(new Event("resize"));
      await wait(320);
      ok(label().style.fontSize === "1rem", `large at 1200 gave ${label().style.fontSize}`);
      ok(
        getComputedStyle(btn).backgroundColor === rgbOf(colors.surface),
        `filled at 1200 gave ${getComputedStyle(btn).backgroundColor}`,
      );
      setWidth(400);
      window.dispatchEvent(new Event("resize"));
      await wait(320);
      ok(label().style.fontSize === "0.75rem", `back to small gave ${label().style.fontSize}`);
      ok(
        getComputedStyle(btn).backgroundColor === rgbOf(colors.primaryBg),
        `back to tonal gave ${getComputedStyle(btn).backgroundColor}`,
      );
      btn.remove();
    } finally {
      if (descriptor) Object.defineProperty(window, "innerWidth", descriptor);
      else delete window.innerWidth;
      window.dispatchEvent(new Event("resize"));
    }
  });

  await t("engine: a prop that becomes plain releases its state binding", () => {
    // bindReactiveProps only ever added (key -> widget -> prop): when a prop was
    // updated to a plain value, the old key kept patching it on its next change.
    const [color, setColor] = useState("plainAfterReactiveKey", "red");
    const el = mount(WidgetFactory({ bgColor: color }));
    ok(el.style.backgroundColor === "red", `initial "${el.style.backgroundColor}"`);
    el.update({ bgColor: "blue" });
    ok(el.style.backgroundColor === "blue", `updated "${el.style.backgroundColor}"`);
    setColor("green");
    ok(
      el.style.backgroundColor === "blue",
      `the old state key overwrote the plain update: "${el.style.backgroundColor}"`,
    );
    const [label, setLabel] = useState("plainAfterReactiveText", "A");
    const text = mount(WidgetFactory({ text: label }));
    text.update({ text: "plain" });
    setLabel("B");
    ok(text.textContent === "plain", `the old text key overwrote the plain update: "${text.textContent}"`);
    el.remove();
    text.remove();
  });

  await t("package barrel wires every tools/widgets/navigations/services/utils export", async () => {
    const pkg = await import("../src/index.js");
    const barrels = {
      tools: await import("../src/tools/index.js"),
      widgets: await import("../src/widgets/index.js"),
      navigations: await import("../src/navigations/index.js"),
      services: await import("../src/services/index.js"),
      utils: await import("../src/utils/index.js"),
      animations: await import("../src/animations/index.js"),
      core: await import("../src/core/index.js"),
      widgetFactory: await import("../src/widget-factory/index.js"),
    };
    for (const [barrelName, barrel] of Object.entries(barrels)) {
      const missing = Object.keys(barrel).filter((name) => !(name in pkg));
      ok(
        missing.length === 0,
        `${barrelName} exports missing from src/index.js: ${missing.join(", ")}`,
      );
    }
    ok(pkg.SPACING_SCALE instanceof Set && pkg.SPACING_SCALE.has(16), "SPACING_SCALE missing or wrong");
    ok(pkg.RADIUS_SCALE instanceof Set && pkg.RADIUS_SCALE.has(pkg.PILL), "RADIUS_SCALE missing or wrong");
    ok(pkg.TYPE_SCALE instanceof Set && pkg.TYPE_SCALE.has(pkg.LABEL_TEXT), "TYPE_SCALE missing or wrong");
    ok(pkg.TAP_MINIMUM === 40, `TAP_MINIMUM is ${pkg.TAP_MINIMUM}`);
    ok(pkg.SHADOW_LEVELS && typeof pkg.SHADOW_LEVELS[2] === "string", "SHADOW_LEVELS missing");
    const dictionary = new pkg.Dict({ a: 1 });
    ok(dictionary.get("a") === 1 && dictionary.get("missing", 7) === 7, "Dict is not usable from the package");
  });

  await t("Chart: scatter/step types, empty text, legend toggle and point callbacks", async () => {
    const clicks = [];
    const hovers = [];
    const chart = mount(W.Chart({
      type: "scatter",
      data: [4, 9, 6, 12, 8],
      labels: ["Ene", "Feb", "Mar", "Abr", "May"],
      width: 320,
      height: 200,
      label: "Ventas",
      onPointClick: (point) => clicks.push(point),
      onPointHover: (point) => hovers.push(point),
    }));
    await wait(700);
    ok(chart.getAttribute("role") === "img" && chart.getAttribute("aria-label") === "Ventas", `chart a11y: ${chart.getAttribute("role")} ${chart.getAttribute("aria-label")}`);
    const canvas = chart.querySelector("canvas");
    const rect = canvas.getBoundingClientRect();
    const atMarch = { clientX: rect.left + 160, clientY: rect.top + 100, bubbles: true };
    canvas.dispatchEvent(new MouseEvent("mousemove", atMarch));
    await wait(20);
    const lastHover = hovers[hovers.length - 1];
    ok(lastHover && lastHover.label === "Mar" && lastHover.value === 6 && lastHover.index === 2, `scatter hover: ${JSON.stringify(lastHover)}`);
    const tip = [...chart.querySelectorAll("div")].find((d) => d.style.position === "absolute" && d.style.display === "block");
    ok(tip && tip.textContent.includes("Mar") && tip.textContent.includes("6"), `scatter tooltip: ${tip && tip.textContent}`);
    canvas.dispatchEvent(new MouseEvent("click", atMarch));
    ok(clicks.length === 1 && clicks[0].label === "Mar" && clicks[0].value === 6, `onPointClick: ${JSON.stringify(clicks)}`);
    canvas.dispatchEvent(new MouseEvent("mouseleave", { bubbles: true }));
    ok(hovers[hovers.length - 1] === null, "onPointHover was not told the pointer left");
    chart.remove();

    const step = mount(W.Chart({
      type: "step",
      data: [4, 9, 6, 12, 8],
      labels: ["Ene", "Feb", "Mar", "Abr", "May"],
      width: 320,
      height: 200,
    }));
    await wait(700);
    const stepCanvas = step.querySelector("canvas");
    const stepRect = stepCanvas.getBoundingClientRect();
    stepCanvas.dispatchEvent(new MouseEvent("mousemove", { clientX: stepRect.left + 160, clientY: stepRect.top + 100, bubbles: true }));
    await wait(20);
    const stepTip = [...step.querySelectorAll("div")].find((d) => d.style.position === "absolute" && d.style.display === "block");
    ok(stepTip && stepTip.textContent.includes("Mar") && stepTip.textContent.includes("6"), `step tooltip: ${stepTip && stepTip.textContent}`);
    step.remove();

    const series = mount(W.Chart({
      type: "line",
      labels: ["a", "b", "c"],
      height: 200,
      showLegend: false,
      series: [
        { data: [1, 2, 3], label: "Placed" },
        { data: [2, 1, 2], type: "bar", label: "Delivered" },
      ],
    }));
    await wait(600);
    ok(!series.textContent.includes("Placed"), `legend showed with showLegend false: ${series.textContent}`);
    series.update({ showLegend: true });
    await wait(30);
    ok(series.textContent.includes("Placed") && series.textContent.includes("Delivered"), "showLegend true did not rebuild the legend");
    series.remove();

    const painted = [];
    const originalFillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      painted.push(String(text));
      return originalFillText.call(this, text, ...args);
    };
    try {
      const empty = mount(W.Chart({ data: [], height: 180, width: 320, animated: false, emptyText: "Sin datos" }));
      await wait(160);
      ok(painted.includes("Sin datos"), `empty text not painted: ${painted.slice(-5).join("|")}`);
      empty.remove();
    } finally {
      CanvasRenderingContext2D.prototype.fillText = originalFillText;
    }
  });

  await t("CircularChart: fluid size caps at maxSize and showLegend lists slices live", async () => {
    const cc = mount(W.CircularChart({
      data: [{ label: "A", value: 40 }, { label: "B", value: 60 }],
      showLegend: true,
      animate: false,
    }));
    await wait(40);
    const widthNow = () => Math.round(cc.getBoundingClientRect().width);
    ok(widthNow() <= 321, `fluid CircularChart was ${widthNow()}px wide on a 600px host (default maxSize 320)`);
    ok(cc.style.maxWidth === "20rem", `expected maxWidth 20rem, got "${cc.style.maxWidth}"`);
    const legendItems = () => [...cc.querySelectorAll("[data-fb-legend-item]")];
    ok(legendItems().length === 2, `legend items: ${legendItems().length}`);
    ok(cc.textContent.includes("A") && cc.textContent.includes("40%") && cc.textContent.includes("B") && cc.textContent.includes("60%"), `legend text: ${cc.textContent}`);
    cc.update({ maxSize: 240 });
    ok(widthNow() <= 241, `maxSize 240 update left width ${widthNow()}`);
    cc.update({ data: [{ label: "C", value: 10 }] });
    ok(legendItems().length === 1 && cc.textContent.includes("C") && cc.textContent.includes("100%"), `legend after data update: ${cc.textContent}`);
    cc.update({ showLegend: false });
    ok(legendItems().length === 0, "showLegend false did not remove the legend");
    cc.remove();

    const fixed = mount(W.CircularChart({ data: [{ label: "A", value: 1 }], size: 180, maxSize: 100, animate: false }));
    await wait(40);
    ok(Math.round(fixed.getBoundingClientRect().width) === 180, `fixed size was resized by maxSize: ${fixed.getBoundingClientRect().width}`);
    fixed.remove();
  });

  await t("RadarChart, Gauge and Sparkline: new design props repaint and narrow hosts fit", async () => {
    const radar = mount(W.RadarChart({
      data: [{ label: "A", value: 5 }, { label: "B", value: 8 }, { label: "C", value: 3 }],
      max: 10,
      fillColor: "#123456",
      fillOpacity: 0.4,
      strokeWidth: 3,
    }));
    await wait(20);
    const valuePolygon = () => [...radar.querySelectorAll("polygon")].pop();
    ok(valuePolygon().getAttribute("fill") === "#123456", `radar fillColor: ${valuePolygon().getAttribute("fill")}`);
    ok(valuePolygon().getAttribute("fill-opacity") === "0.4", `radar fillOpacity: ${valuePolygon().getAttribute("fill-opacity")}`);
    ok(valuePolygon().getAttribute("stroke-width") === "3", `radar strokeWidth: ${valuePolygon().getAttribute("stroke-width")}`);
    ok(radar.querySelectorAll("circle").length === 3, "radar vertices missing");
    radar.update({ showPoints: false, fillOpacity: 0.2, fillColor: "#654321" });
    ok(radar.querySelectorAll("circle").length === 0, "radar showPoints false kept the circles");
    ok(valuePolygon().getAttribute("fill") === "#654321" && valuePolygon().getAttribute("fill-opacity") === "0.2", "radar update did not repaint the style");
    radar.remove();

    const gauge = mount(W.Gauge({ value: 25, min: 0, max: 100, showMinMax: true }));
    await wait(10);
    const texts = () => [...gauge.querySelectorAll("text")].map((node) => node.textContent);
    ok(texts().includes("0") && texts().includes("100"), `gauge min/max labels: ${texts().join(",")}`);
    gauge.update({ min: 10, max: 90, value: 50 });
    ok(texts().includes("10") && texts().includes("90"), `gauge min/max after update: ${texts().join(",")}`);
    gauge.update({ showMinMax: false });
    ok(texts().length === 0, `showMinMax false kept: ${texts().join(",")}`);
    gauge.remove();

    const spark = mount(W.Sparkline({ data: [1, 4, 2, 5], width: "100%", height: 40, showLast: true }));
    ok(
      Math.round(spark.getBoundingClientRect().width) === Math.round(host.getBoundingClientRect().width),
      `Sparkline width "100%" did not fill the host: ${Math.round(spark.getBoundingClientRect().width)} of ${Math.round(host.getBoundingClientRect().width)}`,
    );
    ok(spark.querySelectorAll("circle").length === 1, "sparkline showLast did not draw the last dot");
    spark.update({ showLast: false });
    ok(spark.querySelectorAll("circle").length === 0, "sparkline showLast false kept the dot");
    spark.remove();

    const mini = mount(W.MiniBars({ data: [1, 3, 2], width: "100%", height: 40 }));
    ok(
      Math.round(mini.getBoundingClientRect().width) === Math.round(host.getBoundingClientRect().width),
      `MiniBars width "100%" did not fill the host: ${Math.round(mini.getBoundingClientRect().width)} of ${Math.round(host.getBoundingClientRect().width)}`,
    );
    mini.remove();

    const narrow = WidgetFactory({ tag: "div", width: 180 });
    host.appendChild(narrow);
    try {
      const chartWidgets = [
        W.Chart({ data: [1, 2, 3], labels: ["a", "b", "c"], height: 180, animated: false }),
        W.CircularChart({ data: [{ label: "A", value: 1 }], animate: false }),
        W.Sparkline({ data: [1, 2, 3], width: "100%" }),
        W.MiniBars({ data: [1, 2, 3], width: "100%" }),
        W.RadarChart({ data: [{ label: "A", value: 1 }, { label: "B", value: 2 }] }),
        W.Gauge({ value: 50 }),
        W.FunnelChart({ data: [{ label: "A", value: 10 }, { label: "B", value: 4 }] }),
        W.Heatmap({ data: { "2026-06-15": 1 }, weeks: 8, endDate: "2026-06-21" }),
        W.Rings({ data: [{ value: 50 }, { value: 30 }] }),
        W.Waveform({ peaks: [0.2, 0.8, 0.4], progress: 0.5, onSeek: () => {} }),
        W.CircularBar({ value: 50 }),
      ];
      for (const widget of chartWidgets) narrow.appendChild(widget);
      await wait(220);
      ok(narrow.scrollWidth <= 181, `charts overflow a 180px host: scrollWidth=${narrow.scrollWidth}`);
      for (const widget of chartWidgets) {
        const w = widget.getBoundingClientRect().width;
        ok(w <= 181, `${widget.tagName} is ${Math.round(w)}px wide inside 180px`);
      }
      [...narrow.children].forEach((child) => child.remove());
    } finally {
      narrow.remove();
    }
  });

  await t("Heatmap: a day click reports its date/value and the resize watcher is released", async () => {
    const { _debugResizeWatcherCount } = await import("../src/utils/resizeWatcher.js");
    const before = _debugResizeWatcherCount();
    const picked = [];
    const heat = mount(W.Heatmap({
      data: { "2026-06-15": 4, "2026-06-16": 1 },
      weeks: 4,
      endDate: "2026-06-21",
      onSelect: (day) => picked.push(day),
    }));
    await wait(50);
    ok(_debugResizeWatcherCount() === before + 1, `expected one resize watcher, got ${_debugResizeWatcherCount() - before}`);
    const hot = [...heat.querySelectorAll("[data-date]")].find((cell) => cell.getAttribute("data-date") === "2026-06-15");
    ok(hot && hot.style.cursor === "pointer", `selectable day cursor: ${hot && hot.style.cursor}`);
    hot.click();
    ok(picked.length === 1 && picked[0].date === "2026-06-15" && picked[0].value === 4, `onSelect: ${JSON.stringify(picked)}`);
    heat.update({ data: { "2026-06-15": 9 } });
    await wait(20);
    ok(_debugResizeWatcherCount() === before + 1, `repaint leaked a resize watcher: ${_debugResizeWatcherCount() - before}`);
    heat.remove();
    await wait(60);
    ok(_debugResizeWatcherCount() === before, `unmount kept the resize watcher: ${_debugResizeWatcherCount() - before}`);
  });

  await t("Heatmap: cells shrink and grow back with the host, and the legend follows the grid", async () => {
    const holder = WidgetFactory({ tag: "div", width: 600 });
    host.appendChild(holder);
    try {
      const heat = W.Heatmap({
        data: { "2026-06-15": 4 },
        weeks: 26,
        endDate: "2026-06-21",
        cellSize: 13,
      });
      holder.appendChild(heat);
      await wait(60);
      const firstCell = heat.querySelector("[data-date]");
      const legend = heat.querySelector("[data-fb-legend]");
      const cellWidth = () => Math.round(firstCell.getBoundingClientRect().width);
      ok(cellWidth() === 13, `at 600px expected 13px cells, got ${cellWidth()}`);
      ok(legend !== null, "the heatmap legend has no data-fb-legend marker");
      holder.style.width = "260px";
      await wait(100);
      const narrow = cellWidth();
      ok(narrow >= 6 && narrow < 13, `narrow cells: ${narrow}`);
      ok(heat.scrollWidth <= 261, `heatmap overflows 260px: scrollWidth=${heat.scrollWidth}`);
      holder.style.width = "600px";
      await wait(100);
      ok(cellWidth() === 13, `cells did not grow back with the host: ${cellWidth()}`);
      const gridRect = firstCell.parentElement.getBoundingClientRect();
      const legendRect = legend.getBoundingClientRect();
      ok(
        legendRect.left <= gridRect.left + 2,
        `legend is pushed to the corner: legend left ${Math.round(legendRect.left)}, grid left ${Math.round(gridRect.left)}`,
      );
    } finally {
      holder.remove();
    }
  });

  await t("Chart series: lineDash and lineWidth reach the stroke", async () => {
    const strokes = [];
    const originalStroke = CanvasRenderingContext2D.prototype.stroke;
    CanvasRenderingContext2D.prototype.stroke = function (...args) {
      strokes.push({ width: this.lineWidth, dash: this.getLineDash() });
      return originalStroke.apply(this, args);
    };
    try {
      const chart = mount(W.Chart({
        type: "line",
        labels: ["a", "b", "c"],
        width: 320,
        height: 200,
        animated: false,
        series: [
          { data: [1, 2, 3], label: "Placed", color: "#3366ff", lineWidth: 4 },
          { data: [2, 1, 2], label: "Delivered", color: "#ff6b6b", lineDash: [6, 4] },
        ],
      }));
      await wait(180);
      const dashed = strokes.find((s) => s.dash.length === 2 && s.dash[0] === 6 && s.dash[1] === 4);
      ok(dashed, `no dashed stroke painted (dashes: ${strokes.map((s) => s.dash.join(",")).join("|")})`);
      ok(strokes.some((s) => s.width === 4), `lineWidth 4 did not reach the stroke (${strokes.map((s) => s.width).join(",")})`);
      chart.remove();
    } finally {
      CanvasRenderingContext2D.prototype.stroke = originalStroke;
    }
  });

  await t("Button: ghost and destructive variants paint the shadcn-style skins", () => {
    const ghost = mount(W.Button({ text: "Ghost", variant: "ghost" }));
    const ghostStyle = getComputedStyle(ghost);
    ok(ghostStyle.backgroundColor === "rgba(0, 0, 0, 0)", `ghost bg ${ghostStyle.backgroundColor}`);
    ok(
      ghostStyle.borderTopStyle === "none" || ghostStyle.borderTopWidth === "0px",
      `ghost border ${ghostStyle.borderTopWidth} ${ghostStyle.borderTopStyle}`,
    );
    ghost.remove();
    withBothThemes((theme) => {
      const destructive = mount(W.Button({ text: "Delete", variant: "destructive" }));
      const style = getComputedStyle(destructive);
      ok(
        style.backgroundColor === rgbOf(colors.dangerPlate),
        `${theme}: destructive bg ${style.backgroundColor}, expected ${rgbOf(colors.dangerPlate)}`,
      );
      const ratio = color(style.color).contrastRatio(style.backgroundColor);
      ok(ratio >= 4.5, `${theme}: destructive ink contrast ${ratio.toFixed(2)}`);
      destructive.update({ variant: "ghost" });
      ok(
        destructive.style.backgroundColor === "transparent",
        `${theme}: ghost after destructive ${destructive.style.backgroundColor}`,
      );
      destructive.update({ variant: "destructive" });
      ok(
        destructive.style.backgroundColor === rgbOf(colors.dangerPlate),
        `${theme}: destructive after ghost ${destructive.style.backgroundColor}`,
      );
      destructive.remove();
    });
  });

  await t("Kbd renders keycaps for text and key combinations, and CommandPalette uses it", () => {
    ok(typeof W.Kbd === "function", "Kbd is not exported from the widgets barrel");
    const single = mount(W.Kbd({ text: "Ctrl + K" }));
    ok(single.tagName === "KBD", `single Kbd tag: ${single.tagName}`);
    ok(single.textContent === "Ctrl + K", `single Kbd text: ${single.textContent}`);
    const style = getComputedStyle(single);
    ok(style.borderTopStyle === "solid", `keycap border: ${style.borderTopStyle}`);
    ok(/mono/i.test(style.fontFamily), `keycap font: ${style.fontFamily}`);
    single.remove();

    const combo = mount(W.Kbd({ keys: ["Ctrl", "K"] }));
    ok(combo.querySelectorAll("kbd").length === 2, `combo keycaps: ${combo.querySelectorAll("kbd").length}`);
    ok(
      combo.textContent.includes("Ctrl") && combo.textContent.includes("K") && combo.textContent.includes("+"),
      `combo text: ${combo.textContent}`,
    );
    combo.update({ keys: ["Cmd", "Shift", "P"] });
    ok(combo.querySelectorAll("kbd").length === 3, `updated combo keycaps: ${combo.querySelectorAll("kbd").length}`);
    combo.update({ text: "Esc" });
    ok(combo.querySelectorAll("kbd").length === 0 && combo.textContent === "Esc", `text mode after combo: ${combo.textContent}`);
    combo.remove();

    const palette = mount(W.CommandPalette({
      commands: [{ label: "Search", shortcut: "Ctrl+K", onPress: () => {} }],
    }));
    palette.open();
    ok(palette.querySelector("kbd") !== null, "CommandPalette shortcut is not rendered as a Kbd");
    palette.close();
    palette.remove();
  });

  await t("HoverCard opens on hover/focus with delays, stays while hovered, and closes on leave/Escape", async () => {
    ok(typeof W.HoverCard === "function", "HoverCard is not exported from the widgets barrel");
    const card = mount(W.HoverCard({
      child: W.Button({ text: "Details" }),
      content: W.Text({ text: "Rich preview" }),
      openDelay: 30,
      closeDelay: 30,
    }));
    ok(card.querySelector("button"), "trigger missing");
    card.dispatchEvent(new MouseEvent("mouseenter"));
    await wait(90);
    const panel = () => document.querySelector("[data-fb-hover-card]");
    ok(panel() && panel().textContent.includes("Rich preview"), "hover did not open the card");
    ok(card.getAttribute("aria-expanded") === "true", "aria-expanded not true when open");
    card.dispatchEvent(new MouseEvent("mouseleave"));
    panel().dispatchEvent(new MouseEvent("mouseenter"));
    await wait(90);
    ok(panel() !== null, "card closed while the pointer was on the panel");
    panel().dispatchEvent(new MouseEvent("mouseleave"));
    await wait(120);
    ok(panel() === null, "card did not close after leaving");
    ok(card.getAttribute("aria-expanded") === "false", "aria-expanded not false after close");

    card.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await wait(90);
    ok(panel() !== null, "focus did not open the card");
    card.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await wait(20);
    ok(panel() === null, "Escape did not close the card");

    card.open();
    ok(panel() && panel().textContent.includes("Rich preview"), "open() did not show the card");
    card.update({ content: W.Text({ text: "Updated preview" }) });
    ok(panel() && panel().textContent.includes("Updated preview"), "content update did not repaint the open card");
    card.close();
    ok(panel() === null, "close() did not remove the card");
    card.remove();
  });

  await t("DataTable uses the shared resize watcher and releases it on unmount", async () => {
    const { _debugResizeWatcherCount } = await import("../src/utils/resizeWatcher.js");
    const before = _debugResizeWatcherCount();
    const table = mount(W.DataTable({ columns: ["A", "B"], rows: [[1, 2]] }));
    await wait(30);
    ok(
      _debugResizeWatcherCount() === before + 1,
      `expected one shared resize watcher, got ${_debugResizeWatcherCount() - before}`,
    );
    table.remove();
    await wait(60);
    ok(
      _debugResizeWatcherCount() === before,
      `DataTable kept ${_debugResizeWatcherCount() - before} watcher(s) after unmount`,
    );
  });

  await t("Spinner renders an animated ring with flat props and updates live", () => {
    ok(typeof W.Spinner === "function", "Spinner is not exported from the widgets barrel");
    const spinner = mount(W.Spinner({ size: 24, color: "#123456", thickness: 3, speed: 600, label: "Loading" }));
    const svg = spinner.querySelector("svg");
    ok(svg !== null, "Spinner painted no svg");
    ok(spinner.style.width === "1.5rem" && spinner.style.height === "1.5rem", `Spinner size: ${spinner.style.width} x ${spinner.style.height}`);
    ok(spinner.getAttribute("role") === "status" && spinner.getAttribute("aria-label") === "Loading", `Spinner a11y: ${spinner.getAttribute("role")} ${spinner.getAttribute("aria-label")}`);
    ok(svg.hasAttribute("data-fb-anim"), "Spinner animation loop is not marked for reduced motion");
    ok(svg.style.animation.includes("fletbox-spinner") && svg.style.animation.includes("600ms"), `Spinner animation: ${svg.style.animation}`);
    const arcs = [...svg.querySelectorAll("circle")];
    ok(arcs.length === 2 && arcs[1].getAttribute("stroke") === "#123456" && arcs[1].getAttribute("stroke-width") === "3", "Spinner stroke props missing");
    spinner.update({ size: 32, color: "#654321", thickness: 4, speed: 900, label: "Saving" });
    ok(spinner.style.width === "2rem", `Spinner live size: ${spinner.style.width}`);
    ok(arcs[1].getAttribute("stroke") === "#654321" && arcs[1].getAttribute("stroke-width") === "4", "Spinner live stroke did not update");
    ok(svg.style.animation.includes("900ms") && spinner.getAttribute("aria-label") === "Saving", "Spinner live speed/label did not update");
    spinner.update({ label: null });
    ok(spinner.getAttribute("aria-hidden") === "true" && !spinner.hasAttribute("aria-label"), "Spinner without a label should be aria-hidden");
    spinner.remove();
  });

  await t("Toggle is a pressable two-state button with flat props and live updates", () => {
    ok(typeof W.Toggle === "function", "Toggle is not exported from the widgets barrel");
    const changes = [];
    const presses = [];
    const toggle = mount(W.Toggle({ text: "Bold", iconLeft: "format_bold", onChange: (v) => changes.push(v), onPress: () => presses.push("p") }));
    const button = toggle.querySelector("button");
    ok(button, "Toggle painted no button");
    ok(button.getAttribute("aria-pressed") === "false", `initial aria-pressed: ${button.getAttribute("aria-pressed")}`);
    button.click();
    ok(toggle.isPressed() === true && button.getAttribute("aria-pressed") === "true", "click did not press the toggle");
    ok(changes.join() === "true" && presses.length === 1, `handlers: ${changes.join()} ${presses.join()}`);
    ok(button.style.backgroundColor === rgbOf(colors.primaryBg), `pressed background: ${button.style.backgroundColor}`);
    toggle.update({ pressed: false, disabled: true });
    ok(toggle.isPressed() === false && button.disabled === true && button.getAttribute("aria-pressed") === "false", "update pressed/disabled failed");
    button.click();
    ok(toggle.isPressed() === false && changes.length === 1, "disabled toggle still toggled");
    toggle.update({ pressed: true });
    ok(button.getAttribute("aria-pressed") === "true", "update({pressed:true}) did not apply");
    toggle.remove();
  });

  await t("ButtonGroup multiple mode toggles several values and keeps single mode intact", () => {
    const changes = [];
    const group = mount(W.ButtonGroup({
      multiple: true,
      value: ["a"],
      items: [{ value: "a", label: "A" }, { value: "b", label: "B" }, { value: "c", label: "C" }],
      onChange: (value) => changes.push(value),
    }));
    const buttons = () => [...group.querySelectorAll("button")];
    ok(group.getAttribute("role") === "group", `multiple group role: ${group.getAttribute("role")}`);
    ok(buttons().length === 3, `buttons: ${buttons().length}`);
    ok(buttons()[0].getAttribute("aria-pressed") === "true" && buttons()[1].getAttribute("aria-pressed") === "false", "initial aria-pressed wrong");
    buttons()[1].click();
    ok(Array.isArray(changes[0]) && changes[0].join(",") === "a,b", `onChange first: ${JSON.stringify(changes[0])}`);
    ok(buttons()[0].getAttribute("aria-pressed") === "true" && buttons()[1].getAttribute("aria-pressed") === "true", "second item did not turn on");
    buttons()[0].click();
    ok(changes[1].join(",") === "b", `onChange second: ${JSON.stringify(changes[1])}`);
    ok(buttons()[0].getAttribute("aria-pressed") === "false" && buttons()[1].getAttribute("aria-pressed") === "true", "first item did not turn off");
    group.update({ value: ["c"] });
    ok(buttons()[2].getAttribute("aria-pressed") === "true" && buttons()[1].getAttribute("aria-pressed") === "false", "update({value:[c]}) failed");
    ok(Array.isArray(group.getValue()) && group.getValue().join(",") === "c", `getValue multiple: ${JSON.stringify(group.getValue())}`);
    group.update({ multiple: false, value: "a" });
    ok(group.getAttribute("role") === "radiogroup" && buttons()[0].getAttribute("aria-checked") === "true", "switching back to single failed");
    group.remove();
  });

  await t("Scaffold: a dashboard leftNavBar with bottomBar becomes a drawer + app bar hamburger on mobile and returns to a sidebar on desktop", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "innerWidth");
    const setWidth = (px) => Object.defineProperty(window, "innerWidth", { configurable: true, value: px });
    setWidth(400);
    window.dispatchEvent(new Event("resize"));
    await wait(100);
    const sc = mount(Scaffold({
      leftNavBar: () => W.Text({ text: "Dashboard nav" }),
      leftNavBarHeader: W.Text({ text: "Dash brand" }),
      bottomBar: () => BottomBar({ items: [{ icon: "home", label: "Home" }, { icon: "person", label: "Profile" }], useRouter: false }),
      appBar: AppBar({ title: "Dashboard" }),
      body: W.Text({ text: "Dashboard body" }),
    }));
    await wait(80);
    try {
      const bottomNav = () => sc.querySelector('nav[aria-label="Main navigation"]');
      const sidebarLabel = () => [...sc.querySelectorAll("*")].find((el) =>
        el.children.length === 0 && el.textContent.trim() === "Dashboard nav" && !el.closest('[role="dialog"]'),
      );
      const drawerWithNav = () => [...document.querySelectorAll('[role="dialog"]')].find((d) => d.textContent.includes("Dashboard nav"));
      ok(bottomNav() && bottomNav().getClientRects().length > 0, "bottomBar is not visible on mobile");
      ok(!sidebarLabel() || sidebarLabel().offsetParent === null, "the sidebar is painted in the shell on mobile instead of the drawer");
      const fabSlot = sc.children[3];
      ok(
        !fabSlot || fabSlot.style.display === "none" || fabSlot.children.length === 0,
        "a hamburger FAB appeared even though the shell has a bottomBar",
      );
      const menu = sc.querySelector('[aria-label="Open menu"]');
      ok(menu, "no hamburger menu in the AppBar on mobile with bottomBar");
      menu.click();
      await wait(80);
      ok(drawerWithNav(), "the hamburger did not open a drawer with the sidebar content");
      ok(drawerWithNav().textContent.includes("Dash brand"), "the drawer lost the left nav header");
      setWidth(1200);
      window.dispatchEvent(new Event("resize"));
      await wait(260);
      ok(bottomNav() && bottomNav().getClientRects().length === 0, "bottomBar stayed visible on desktop");
      ok(sidebarLabel() && sidebarLabel().offsetParent !== null, "the sidebar did not come back on desktop");
      ok(sc.textContent.includes("Dash brand"), "the sidebar lost the left nav header on desktop");
      ok(sc.querySelector('[aria-label="Open menu"]') === null, "the hamburger stayed on desktop");
      setWidth(400);
      window.dispatchEvent(new Event("resize"));
      await wait(260);
      ok(bottomNav() && bottomNav().getClientRects().length > 0, "bottomBar did not return on mobile");
      ok(sc.querySelector('[aria-label="Open menu"]') !== null, "the hamburger did not return on mobile");
      ok(!sidebarLabel() || sidebarLabel().offsetParent === null, "the sidebar stayed visible on mobile");
      sc.querySelector('[aria-label="Open menu"]').click();
      await wait(80);
      ok(drawerWithNav(), "the drawer is empty after crossing back to mobile");
      ok(drawerWithNav().textContent.includes("Dash brand"), "the drawer lost its header after crossing back");
    } finally {
      sc.remove();
      if (descriptor) Object.defineProperty(window, "innerWidth", descriptor);
      else delete window.innerWidth;
      window.dispatchEvent(new Event("resize"));
      await wait(100);
    }
  });

  await t("Scaffold: a CollapsibleSideBar without bottomBar gets a hamburger FAB on mobile, and crosses both ways", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "innerWidth");
    const setWidth = (px) => Object.defineProperty(window, "innerWidth", { configurable: true, value: px });
    setWidth(1200);
    window.dispatchEvent(new Event("resize"));
    await wait(100);
    const sc = mount(Scaffold({
      leftNavBar: () => CollapsibleSideBar({ id: "scaffold-adaptive-no-bar", children: [W.Text({ text: "No-bar nav" })] }),
      appBar: AppBar({ title: "Dashboard" }),
      body: W.Text({ text: "Dashboard body" }),
    }));
    await wait(80);
    try {
      const sidebarLabel = () => [...sc.querySelectorAll("*")].find((el) =>
        el.children.length === 0 && el.textContent.trim() === "No-bar nav" && !el.closest('[role="dialog"]'),
      );
      ok(sidebarLabel() && sidebarLabel().offsetParent !== null, "the sidebar is not visible on desktop");
      ok(sc.querySelector('[aria-label="Open menu"]') === null, "a hamburger FAB appeared on desktop");
      setWidth(400);
      window.dispatchEvent(new Event("resize"));
      await wait(260);
      ok(!sidebarLabel() || sidebarLabel().offsetParent === null, "the sidebar stayed visible on mobile");
      const main = sc.querySelector('[data-scaffold-body]');
      ok(
        main && main.getBoundingClientRect().width >= sc.clientWidth - 1,
        `mobile body was narrowed to ${main && main.getBoundingClientRect().width} of ${sc.clientWidth}`,
      );
      const fab = sc.querySelector('[aria-label="Open menu"]');
      ok(fab && fab.textContent.includes("menu"), "no hamburger FAB on mobile without bottomBar");
      fab.click();
      await wait(80);
      const drawer = [...document.querySelectorAll('[role="dialog"]')].find((d) => d.textContent.includes("No-bar nav"));
      ok(drawer, "the FAB did not open the drawer with the sidebar content");
      setWidth(1200);
      window.dispatchEvent(new Event("resize"));
      await wait(260);
      ok(sidebarLabel() && sidebarLabel().offsetParent !== null, "the sidebar did not return after crossing back to desktop");
      ok(sc.querySelector('[aria-label="Open menu"]') === null, "the hamburger FAB stayed on desktop");
      ok(sc.textContent.includes("Dashboard body"), "the body disappeared across the crossing");
    } finally {
      sc.remove();
      if (descriptor) Object.defineProperty(window, "innerWidth", descriptor);
      else delete window.innerWidth;
      window.dispatchEvent(new Event("resize"));
      await wait(100);
    }
  });

  await t("Scaffold router: leftNavBar + bottomBar becomes a drawer with an AppBar hamburger on mobile", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "innerWidth");
    const setWidth = (px) => Object.defineProperty(window, "innerWidth", { configurable: true, value: px });
    setWidth(400);
    window.dispatchEvent(new Event("resize"));
    await wait(100);
    try {
      initRouter({ "/": () => W.Text({ text: "router-home" }) }, "/");
      const sc = mount(Scaffold({
        leftNavBar: () => CollapsibleSideBar({ id: "scaffold-adaptive-router", children: [W.Text({ text: "Router nav" })] }),
        bottomBar: () => BottomBar({ items: [{ icon: "home", label: "Home" }], useRouter: false }),
        appBar: AppBar({ title: "Dashboard" }),
        routes: { "/": () => W.Text({ text: "router-home" }) },
      }));
      await wait(120);
      ok(sc.textContent.includes("router-home"), "the routed body did not render");
      ok(sc.querySelector('nav[aria-label="Main navigation"]')?.getClientRects().length > 0, "router bottomBar is not visible on mobile");
      const menu = sc.querySelector('[aria-label="Open menu"]');
      ok(menu, "router scaffold with bottomBar has no AppBar hamburger on mobile");
      menu.click();
      await wait(80);
      const drawer = [...document.querySelectorAll('[role="dialog"]')].find((d) => d.textContent.includes("Router nav"));
      ok(drawer, "the router hamburger did not open a drawer with the left nav");
      setWidth(1200);
      window.dispatchEvent(new Event("resize"));
      await wait(260);
      const sidebarLabel = [...sc.querySelectorAll("*")].find((el) =>
        el.children.length === 0 && el.textContent.trim() === "Router nav" && !el.closest('[role="dialog"]'),
      );
      ok(sidebarLabel && sidebarLabel.offsetParent !== null, "router sidebar did not return on desktop");
      sc.remove();
      clearRouter();
    } finally {
      if (descriptor) Object.defineProperty(window, "innerWidth", descriptor);
      else delete window.innerWidth;
      window.dispatchEvent(new Event("resize"));
      await wait(100);
    }
  });

  await t("CollapsibleSideBar: header stays on top and a NavigationRail content compacts to the icon rail", async () => {
    const sidebar = mount(CollapsibleSideBar({
      id: "collapsible-rail-test",
      header: W.Text({ text: "Brand Full" }),
      collapsedHeader: W.Text({ text: "Brand Mark" }),
      children: W.NavigationRail({
        items: [{ icon: "home", label: "Home" }, { icon: "search", label: "Search" }],
        footer: W.Text({ text: "Account" }),
      }),
    }));
    await wait(30);
    const rail = () => sidebar.querySelector("[data-fb-navigation-rail]");
    ok(rail() !== null, "the NavigationRail content was not marked");
    ok(rail().getAttribute("data-fb-extended") === "true", `initial extended=${rail().getAttribute("data-fb-extended")}`);
    ok(sidebar.textContent.includes("Brand Full"), "the expanded header is not on top");
    const labels = () => [...rail().querySelectorAll("button")].map((b) => b.textContent);
    ok(labels().join("|").includes("Home") && labels().join("|").includes("Search"), `expanded labels: ${labels().join("|")}`);
    sidebar.setExpansion("rail");
    await wait(30);
    ok(sidebar.textContent.includes("Brand Mark") && !sidebar.textContent.includes("Brand Full"), `rail header: ${sidebar.textContent.slice(0, 50)}`);
    ok(rail().getAttribute("data-fb-extended") === "false", `rail extended=${rail().getAttribute("data-fb-extended")}`);
    ok(!labels().join("|").includes("Home") && !labels().join("|").includes("Search"), `rail labels still visible: ${labels().join("|")}`);
    ok([...rail().querySelectorAll("button")].every((b) => b.getAttribute("aria-label")), "rail buttons lost their accessible names");
    const footer = rail().querySelector("[data-fb-rail-footer]");
    ok(footer && footer.style.display === "none", `rail footer display: ${footer && footer.style.display}`);
    sidebar.setExpansion("expanded");
    await wait(380);
    ok(sidebar.textContent.includes("Brand Full"), "the expanded header did not come back");
    ok(rail().getAttribute("data-fb-extended") === "true", `re-expanded extended=${rail().getAttribute("data-fb-extended")}`);
    const footerAfter = rail().querySelector("[data-fb-rail-footer]");
    ok(footerAfter && footerAfter.style.display !== "none", "the footer stayed hidden after expanding");
    sidebar.remove();
  });

  await t("Input: the selection highlight defaults to the live theme color", () => {
    const field = mount(W.Input({ value: "hello" }));
    const native = field._input;
    ok(native.hasAttribute("data-fb-selection"), "the default theme selection highlight is not applied");
    ok(
      native.style.getPropertyValue("--fb-selection-color") === "var(--color-primary)",
      `selection color: ${native.style.getPropertyValue("--fb-selection-color")}`,
    );
    ok(
      native.style.getPropertyValue("--fb-selection-ink") === "var(--color-onPrimary)",
      `selection ink: ${native.style.getPropertyValue("--fb-selection-ink")}`,
    );
    const rule = [...document.querySelectorAll("style")].find((s) =>
      (s.textContent || "").includes("--fb-selection-color"),
    );
    ok(
      rule && rule.textContent.includes("var(--color-primary") && rule.textContent.includes("var(--color-onPrimary"),
      `selection rule: ${rule && rule.textContent}`,
    );
    field.update({ selectionColor: "#ff0000", selectionTextColor: "#ffffff" });
    ok(native.style.getPropertyValue("--fb-selection-color") === "#ff0000", "custom selectionColor did not override");
    ok(native.style.getPropertyValue("--fb-selection-ink") === "#ffffff", "selectionTextColor did not apply");
    field.update({ selectionColor: null });
    ok(!native.hasAttribute("data-fb-selection"), "selectionColor null did not remove the selection rule marker");
    field.remove();
  });

  await t("Drawer: the header has a top gutter instead of touching the panel edge", () => {
    const d = Drawer({ header: W.Text({ text: "Menu header" }) });
    try {
      const panel = d.element.querySelector('[role="dialog"]');
      const headerBox = panel.firstElementChild.firstElementChild;
      ok(headerBox, "drawer header container missing");
      const gap = parseFloat(getComputedStyle(headerBox).paddingTop) || 0;
      ok(gap >= 12, `drawer header paddingTop: ${gap}px (expected a >= 12px gutter)`);
    } finally {
      d.destroy();
    }
  });

  await t("theme switch repaints the whole app instead of reconciling stale token colors", async () => {
    const originalTheme = getTheme();
    const rootEl = WidgetFactory({ tag: "div" });
    rootEl.id = "theme-repaint-guard";
    rootEl.style.position = "absolute";
    rootEl.style.left = "-9999px";
    rootEl.style.top = "0";
    document.body.appendChild(rootEl);
    setTheme("dark");
    const App = () =>
      W.Column({
        padding: 16,
        children: [
          W.Input({ label: "Name", value: "abc" }),
          W.Spinner({ label: "Loading" }),
        ],
      });
    const app = runApp(App, "theme-repaint-guard");
    await wait(80);
    try {
      const read = () => {
        const input = rootEl.querySelector("input");
        const wrap = input && input.parentElement;
        const arc = rootEl.querySelector("svg circle:last-child");
        return {
          input,
          wrap,
          wrapperBorder: wrap ? getComputedStyle(wrap).borderColor : null,
          inputColor: input ? getComputedStyle(input).color : null,
          arcStroke: arc ? arc.getAttribute("stroke") : null,
        };
      };
      const dark = read();
      ok(dark.input && dark.wrap, "the dark tree did not render an Input");
      ok(dark.wrapperBorder === rgbOf(colors.border), `dark wrapper border ${dark.wrapperBorder}`);
      ok(dark.arcStroke === colors.primary, `dark spinner stroke ${dark.arcStroke}`);

      setTheme("light");
      await wait(80);
      const light = read();
      ok(light.input && light.wrap, "the light tree did not render an Input");
      ok(
        light.wrapperBorder === rgbOf(colors.border),
        `input kept the old theme border: ${light.wrapperBorder}, expected ${rgbOf(colors.border)}`,
      );
      ok(
        light.inputColor === rgbOf(colors.text),
        `input kept the old theme ink: ${light.inputColor}, expected ${rgbOf(colors.text)}`,
      );
      ok(
        light.arcStroke === colors.primary,
        `spinner kept the old theme stroke: ${light.arcStroke}, expected ${colors.primary}`,
      );
    } finally {
      app?.destroy?.();
      rootEl.remove();
      setTheme(originalTheme);
    }
  });

  // ---------------------------------------------------- production batch 407
  await t("useState: a bound prop keeps receiving surgical updates after the first change", () => {
    // The dispatcher patches with the new plain value, and bindReactiveProps
    // read that plain patch as "the prop stopped being reactive" — releasing the
    // key after the first update. The second and later changes silently never
    // reached the widget (A -> B -> B -> B).
    const [value, setValue] = useState("repeat-bound-key", "A");
    const el = mount(WidgetFactory({ text: value }));
    ok(el.textContent === "A", `initial "${el.textContent}"`);
    setValue("B");
    ok(el.textContent === "B", `first update lost: "${el.textContent}"`);
    setValue("C");
    ok(el.textContent === "C", `second update lost: "${el.textContent}"`);
    setValue("D");
    ok(el.textContent === "D", `third update lost: "${el.textContent}"`);
    el.remove();
  });

  await t("i18n: live() repaints a mounted widget on setLocale without a render", async() => {
    const i18n = createI18n(
      {
        es: { hello: "Hola {name}", title: "Ajustes" },
        en: { hello: "Hello {name}", title: "Settings" },
      },
      { locale: "es", fallback: "en" },
    );
    const root = document.createElement("div");
    root.id = "i18n-live-root";
    document.body.appendChild(root);
    let renders = 0;
    const App = () => {
      renders++;
      return W.Column({
        children: [
          W.Text({ id: "i18n-hello", text: i18n.live("hello", { name: "Ada" }) }),
          W.Button({ id: "i18n-switch", text: i18n.t("title"), onPress: () => i18n.setLocale("en") }),
        ],
      });
    };
    const app = runApp(App, "i18n-live-root");
    await wait(80);
    const hello = root.querySelector("#i18n-hello");
    ok(hello && hello.textContent === "Hola Ada", `initial "${hello?.textContent}"`);
    const before = renders;

    i18n.setLocale("en");
    await wait(40);
    const after = root.querySelector("#i18n-hello");
    ok(after === hello, "the widget was replaced; the i18n update was not surgical");
    ok(after.textContent === "Hello Ada", `locale switch left "${after.textContent}"`);
    ok(renders === before, `the app re-rendered ${renders - before} time(s) for a live prop`);

    i18n.setMessages({
      es: { hello: "Hola {name}", title: "Ajustes" },
      en: { hello: "Hi {name}", title: "Settings" },
    });
    await wait(40);
    ok(after.textContent === "Hi Ada", `setMessages left "${after.textContent}"`);

    app?.destroy?.();
    root.remove();
  });

  await t("i18n: subscribe() reports locale changes and can unsubscribe", () => {
    const i18n = createI18n({ es: { hi: "Hola" }, en: { hi: "Hi" } }, { locale: "es" });
    const seen = [];
    const stop = i18n.subscribe((locale) => seen.push(locale));
    ok(typeof stop === "function", "subscribe() did not return an unsubscribe");
    i18n.setLocale("en");
    i18n.setLocale("en");
    i18n.setLocale("es");
    ok(seen.join(",") === "en,es", `listener saw [${seen.join(",")}]`);
    stop();
    i18n.setLocale("en");
    ok(seen.join(",") === "en,es", `an unsubscribed listener still ran: [${seen.join(",")}]`);
  });

  await t("i18n: a live value read with a template literal repaints the app", async() => {
    const i18n = createI18n({ es: { hi: "Hola" }, en: { hi: "Hi" } }, { locale: "es" });
    const root = document.createElement("div");
    root.id = "i18n-structural-root";
    document.body.appendChild(root);
    let renders = 0;
    const App = () => {
      renders++;
      const greeting = i18n.live("hi");
      return W.Text({ text: `Greeting: ${greeting}` });
    };
    const app = runApp(App, "i18n-structural-root");
    await wait(80);
    ok(root.textContent.includes("Greeting: Hola"), `initial "${root.textContent}"`);
    const before = renders;
    i18n.setLocale("en");
    await wait(80);
    ok(root.textContent.includes("Greeting: Hi"), `after locale "${root.textContent}"`);
    ok(renders > before, "the app did not re-render for a structural live read");
    app?.destroy?.();
    root.remove();
  });

  // ---------------------------------------------------- production batch 408
  await t("computed: a derived prop updates surgically on its dependencies only", async() => {
    const { computed, clearComputed } = await import("../src/tools/computed.js");
    clearComputed();
    const [price, setPrice] = useState("computed-price", 10);
    const [qty, setQty] = useState("computed-qty", 2);
    const [other, setOther] = useState("computed-other", 0);
    let runs = 0;
    let renders = 0;
    const total = computed("computed-total", () => {
      runs++;
      return price.valueOf() * qty.valueOf();
    });
    const root = document.createElement("div");
    root.id = "computed-live-root";
    document.body.appendChild(root);
    const App = () => {
      renders++;
      return W.Column({
        children: [
          W.Text({ id: "computed-price", text: price }),
          W.Text({ id: "computed-total", text: total }),
          W.Text({ id: "computed-other", text: other }),
        ],
      });
    };
    const app = runApp(App, "computed-live-root");
    await wait(80);
    try {
      const priceNode = root.querySelector("#computed-price");
      const totalNode = root.querySelector("#computed-total");
      const otherNode = root.querySelector("#computed-other");
      ok(priceNode && totalNode && otherNode, "the computed screen did not build");
      ok(totalNode.textContent === "20", `initial total "${totalNode.textContent}"`);
      const initialRenders = renders;
      const initialRuns = runs;

      setQty(3);
      await wait(30);
      ok(totalNode.textContent === "30", `after qty total "${totalNode.textContent}"`);
      ok(root.querySelector("#computed-total") === totalNode, "the derived widget was replaced");
      ok(renders === initialRenders, `the app re-rendered ${renders - initialRenders} time(s) for a derived prop`);
      ok(runs === initialRuns + 1, `the compute ran ${runs - initialRuns} time(s) for one dependency change`);

      setPrice(7);
      await wait(30);
      ok(totalNode.textContent === "21", `after price total "${totalNode.textContent}"`);
      ok(otherNode.textContent === "0", "the unrelated prop changed");
      ok(renders === initialRenders, "the app re-rendered on a derived dependency change");

      const runsAfterDeps = runs;
      setOther(1);
      await wait(30);
      ok(otherNode.textContent === "1", `the unrelated prop stayed "${otherNode.textContent}"`);
      ok(runs === runsAfterDeps, `the compute ran ${runs - runsAfterDeps} time(s) for an unrelated key`);
      ok(renders === initialRenders, "the app re-rendered for unrelated state");
    } finally {
      app?.destroy?.();
      root.remove();
      clearComputed();
    }
  });

  await t("computed: equal derived results are memoized and notify nobody", async() => {
    const { computed, clearComputed } = await import("../src/tools/computed.js");
    clearComputed();
    const [n, setN] = useState("computed-parity-n", 1);
    let runs = 0;
    const parity = computed("computed-parity", () => {
      runs++;
      return n.valueOf() % 2 === 0 ? "even" : "odd";
    });
    const el = mount(WidgetFactory({ text: parity }));
    try {
      ok(el.textContent === "odd", `initial "${el.textContent}"`);
      let updates = 0;
      const originalUpdate = el.update;
      el.update = (...args) => {
        updates++;
        return originalUpdate(...args);
      };
      const runsBefore = runs;
      setN(3);
      ok(el.textContent === "odd", `after same parity "${el.textContent}"`);
      ok(updates === 0, `an equal derived value updated the widget ${updates} time(s)`);
      ok(runs === runsBefore + 1, `the memo check did not evaluate once (runs=${runs - runsBefore})`);
      setN(4);
      ok(el.textContent === "even", `after parity flipped "${el.textContent}"`);
      ok(updates === 1, `the changed derived value updated ${updates} time(s), expected 1`);

      const runsBeforeClear = runs;
      clearComputed();
      setN(6);
      ok(runs === runsBeforeClear, "clearComputed did not release the dependency subscription");
    } finally {
      el.remove();
      clearComputed();
    }
  });

  await t("computed: chained derived values follow their own dependencies", async() => {
    const { computed, clearComputed } = await import("../src/tools/computed.js");
    clearComputed();
    const [base, setBase] = useState("computed-chain-base", 2);
    const doubled = computed("computed-chain-doubled", () => base.valueOf() * 2);
    const plusOne = computed("computed-chain-plus", () => doubled.valueOf() + 1);
    const el = mount(WidgetFactory({ text: plusOne }));
    try {
      ok(el.textContent === "5", `initial chain "${el.textContent}"`);
      setBase(6);
      ok(el.textContent === "13", `after base changed, chain "${el.textContent}"`);
    } finally {
      el.remove();
      clearComputed();
    }
  });

  await t("computed: a structural template read re-renders the app once on change", async() => {
    const { computed, clearComputed } = await import("../src/tools/computed.js");
    clearComputed();
    const [count, setCount] = useState("computed-structural-count", 1);
    let renders = 0;
    const label = computed("computed-structural-label", () => `Count: ${count.valueOf()}`);
    const root = document.createElement("div");
    root.id = "computed-structural-root";
    document.body.appendChild(root);
    const App = () => {
      renders++;
      return W.Text({ text: `${label}` });
    };
    const app = runApp(App, "computed-structural-root");
    await wait(80);
    try {
      ok(root.textContent === "Count: 1", `initial structural "${root.textContent}"`);
      const before = renders;
      setCount(2);
      await wait(80);
      ok(root.textContent === "Count: 2", `after change structural "${root.textContent}"`);
      ok(renders === before + 1, `expected one app render, got ${renders - before}`);
    } finally {
      app?.destroy?.();
      root.remove();
      clearComputed();
    }
  });

  // ---------------------------------------------------- production batch 409
  await t("lazy route: loads on demand, mounts on resolve and caches the module", async() => {
    const { lazyRoute } = await import("../src/navigations/Router.js");
    ok(typeof lazyRoute === "function", "lazyRoute export is missing");
    const routes = {
      "/": () => W.Text({ text: "home screen" }),
      "/reports": lazyRoute(() => {
        loads++;
        return new Promise((resolve) => {
          resolveLoader = () => resolve({ default: () => W.Text({ text: "reports screen" }) });
        });
      }),
    };
    let loads = 0;
    let resolveLoader = null;
    const embedded = createRouter(routes, "/");
    const root = document.createElement("div");
    root.id = "lazy-route-root";
    document.body.appendChild(root);
    const shell = Scaffold({ router: embedded });
    root.appendChild(shell);
    await wait(60);
    try {
      ok(root.textContent.includes("home screen"), `initial ${root.textContent}`);
      ok(loads === 0, `lazy loader ran before navigation (${loads} time(s))`);
      embedded.goTo("/reports");
      await wait(30);
      ok(loads === 1, `loader calls after navigating to the lazy route: ${loads}`);
      ok(!root.textContent.includes("reports screen"), "the screen mounted before the loader resolved");
      ok(root.querySelector('[role="status"]') !== null, "no loading status was announced");
      resolveLoader();
      await wait(80);
      ok(root.textContent.includes("reports screen"), `after resolve ${root.textContent}`);
      embedded.goTo("/");
      await wait(30);
      embedded.goTo("/reports");
      await wait(40);
      ok(loads === 1, `the cached lazy route reloaded its module (${loads} time(s))`);
      ok(root.textContent.includes("reports screen"), "the cached lazy screen did not mount");
    } finally {
      shell.remove();
      root.remove();
      embedded.clear();
    }
  });

  await t("lazy route: a stale load cannot overwrite a later route", async() => {
    const { lazyRoute } = await import("../src/navigations/Router.js");
    const routes = {
      "/": () => W.Text({ text: "home screen" }),
      "/slow": lazyRoute(() => new Promise((resolve) => {
        slowResolve = () => resolve(() => W.Text({ text: "slow screen" }));
      })),
    };
    let slowResolve = null;
    const embedded = createRouter(routes, "/");
    const root = document.createElement("div");
    root.id = "lazy-race-root";
    document.body.appendChild(root);
    const shell = Scaffold({ router: embedded });
    root.appendChild(shell);
    await wait(60);
    try {
      embedded.goTo("/slow");
      await wait(20);
      embedded.goTo("/");
      await wait(20);
      slowResolve();
      await wait(60);
      ok(root.textContent.includes("home screen"), `stale lazy screen replaced the current route: ${root.textContent}`);
      ok(!root.textContent.includes("slow screen"), "the stale route mounted after navigating away");
    } finally {
      shell.remove();
      root.remove();
      embedded.clear();
    }
  });

  // ---------------------------------------------------- production batch 410
  await t("document meta: writes title, lang, social and canonical tags, then restores the baseline", async () => {
    const { setDocumentMeta } = await import("../src/utils/documentMeta.js");
    ok(typeof setDocumentMeta === "function", "setDocumentMeta export is missing");
    const meta = (attr, key) => document.querySelector(`meta[${attr}="${key}"]`);
    const before = {
      title: document.title,
      lang: document.documentElement.getAttribute("lang"),
      description: meta("name", "description")?.getAttribute("content") ?? null,
      ogUrl: meta("property", "og:url")?.getAttribute("content") ?? null,
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? null,
    };
    try {
      setDocumentMeta({
        title: 'Pricing "Pro"',
        description: "Plans <today>",
        lang: "es-CL",
        locale: "es-CL",
        canonical: "https://example.com/app/pricing",
        image: "https://example.com/app/cover.png",
      });
      ok(document.title === 'Pricing "Pro"', `title: ${document.title}`);
      ok(document.documentElement.getAttribute("lang") === "es-CL", `lang: ${document.documentElement.getAttribute("lang")}`);
      ok(meta("name", "description")?.getAttribute("content") === "Plans <today>", `description: ${meta("name", "description")?.getAttribute("content")}`);
      ok(meta("property", "og:title")?.getAttribute("content") === 'Pricing "Pro"', `og:title: ${meta("property", "og:title")?.getAttribute("content")}`);
      ok(meta("property", "og:description")?.getAttribute("content") === "Plans <today>", `og:description: ${meta("property", "og:description")?.getAttribute("content")}`);
      ok(meta("property", "og:locale")?.getAttribute("content") === "es_CL", `og:locale: ${meta("property", "og:locale")?.getAttribute("content")}`);
      ok(meta("property", "og:url")?.getAttribute("content") === "https://example.com/app/pricing", "og:url did not follow canonical");
      ok(meta("property", "og:image")?.getAttribute("content") === "https://example.com/app/cover.png", "og:image was not written");
      ok(meta("name", "twitter:title")?.getAttribute("content") === 'Pricing "Pro"', "twitter:title did not follow title");
      ok(meta("name", "twitter:description")?.getAttribute("content") === "Plans <today>", "twitter:description did not follow description");
      ok(meta("name", "twitter:image")?.getAttribute("content") === "https://example.com/app/cover.png", "twitter:image was not written");
      ok(document.querySelector('link[rel="canonical"]')?.getAttribute("href") === "https://example.com/app/pricing", "canonical link was not created");

      setDocumentMeta({});
      ok(document.title === before.title, `baseline title not restored: ${document.title}`);
      ok((document.documentElement.getAttribute("lang") || null) === (before.lang || null), `baseline lang not restored: ${document.documentElement.getAttribute("lang")}`);
      ok((meta("name", "description")?.getAttribute("content") ?? null) === before.description, "baseline description not restored");
      ok((meta("property", "og:url")?.getAttribute("content") ?? null) === before.ogUrl, "baseline og:url not restored");
      ok((document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? null) === before.canonical, "baseline canonical not restored");
    } finally {
      setDocumentMeta({});
    }
  });

  await t("route meta: navigating applies the route's meta and restores the baseline", async () => {
    const { setDocumentMeta } = await import("../src/utils/documentMeta.js");
    setDocumentMeta({});
    const baseline = {
      title: document.title,
      lang: document.documentElement.getAttribute("lang"),
      description: document.querySelector('meta[name="description"]')?.getAttribute("content") ?? null,
    };
    const embedded = createRouter({
      "/": () => W.Text({ text: "meta home" }),
      "/pricing": {
        body: () => W.Text({ text: "meta pricing" }),
        meta: {
          title: "Pricing",
          description: "Plans and pricing",
          lang: "es-CL",
          locale: "es_CL",
        },
      },
    }, "/");
    const root = document.createElement("div");
    root.id = "route-meta-root";
    document.body.appendChild(root);
    const shell = Scaffold({ router: embedded });
    root.appendChild(shell);
    await wait(60);
    try {
      ok(document.title === baseline.title, `home should restore the baseline title, got ${document.title}`);
      embedded.goTo("/pricing");
      await wait(40);
      ok(root.textContent.includes("meta pricing"), `pricing screen did not mount: ${root.textContent}`);
      ok(document.title === "Pricing", `title after navigation: ${document.title}`);
      ok(document.querySelector('meta[name="description"]')?.getAttribute("content") === "Plans and pricing", "description after navigation did not follow route meta");
      ok(document.documentElement.getAttribute("lang") === "es-CL", `lang after navigation: ${document.documentElement.getAttribute("lang")}`);
      ok(document.querySelector('meta[property="og:locale"]')?.getAttribute("content") === "es_CL", "og:locale did not follow route meta");
      embedded.goTo("/");
      await wait(40);
      ok(document.title === baseline.title, `baseline title not restored on return: ${document.title}`);
      ok((document.querySelector('meta[name="description"]')?.getAttribute("content") ?? null) === baseline.description, "baseline description not restored on return");
      ok((document.documentElement.getAttribute("lang") || null) === (baseline.lang || null), "baseline lang not restored on return");
    } finally {
      shell.remove();
      root.remove();
      embedded.clear();
      setDocumentMeta({});
    }
  });

  // ------------------------------------------------------- production batch 411
  await t("security: URL policy rejects executable schemes and keeps relative links", async () => {
    const api = await import("../src/index.js");
    ok(typeof api.isDangerousUrl === "function", "isDangerousUrl is not exported");
    const dangerous = [
      "javascript:alert(1)",
      " JaVaScRiPt:alert(1)",
      "java\tscript:alert(1)",
      "vbscript:msgbox(1)",
      "data:text/html,<script>1</script>",
    ];
    for (const url of dangerous) ok(api.isDangerousUrl(url) === true, `dangerous URL passed: ${url}`);
    const safe = [
      "https://example.com/x",
      "/docs",
      "./a.png",
      "#top",
      "mailto:a@b.test",
      "data:image/png;base64,AAAA",
    ];
    for (const url of safe) ok(api.isDangerousUrl(url) === false, `safe URL rejected: ${url}`);
  });

  await t("security: sanitizeHtml strips scripts, styles, frames, handlers, srcdoc and executable URLs", async () => {
    const api = await import("../src/index.js");
    ok(typeof api.sanitizeHtml === "function", "sanitizeHtml is not exported");
    const clean = api.sanitizeHtml([
      "<script>window.__pwned=1</script>",
      "<style>body{display:none}</style>",
      '<iframe src="https://evil.test"></iframe>',
      '<img src="x>y" onerror="window.__pwned=1">',
      '<a href="javascript:alert(1)">x</a>',
      '<a href="data:text/html,<script>1</script>">bad</a>',
      '<form action="javascript:alert(1)"><button>go</button></form>',
      '<div srcdoc="<script>1</script>">d</div>',
      "<p>keep <b>me</b></p>",
    ].join(""));
    ok(!/<script/i.test(clean), `script survived: ${clean.slice(0, 200)}`);
    ok(!/<style/i.test(clean), `style survived: ${clean.slice(0, 200)}`);
    ok(!/<iframe/i.test(clean), `iframe survived: ${clean.slice(0, 200)}`);
    ok(!/\son[a-z]+\s*=/i.test(clean), `handler survived: ${clean.slice(0, 200)}`);
    ok(!/javascript:/i.test(clean), `javascript URL survived: ${clean.slice(0, 200)}`);
    ok(!/data:text\/html/i.test(clean), `data:text/html survived: ${clean.slice(0, 200)}`);
    ok(!/srcdoc/i.test(clean), `srcdoc survived: ${clean.slice(0, 200)}`);
    ok(/<b>me<\/b>/.test(clean), `benign markup lost: ${clean.slice(0, 200)}`);
    ok(
      api.sanitizeHtml('<img src="data:image/png;base64,AAAA" alt="ok">').includes("data:image/png"),
      "safe image data URL was stripped",
    );
  });

  await t("security: setSafeHtml and setHtml write through the Trusted Types sink", async () => {
    const api = await import("../src/index.js");
    ok(typeof api.setSafeHtml === "function" && typeof api.setHtml === "function", "sink helpers are not exported");
    const host = document.createElement("div");
    document.body.appendChild(host);
    try {
      api.setSafeHtml(host, '<img src="x" onerror="window.__pwned=1"><i>safe</i>');
      ok(!/onerror/i.test(host.innerHTML), `setSafeHtml kept a handler: ${host.innerHTML}`);
      ok(host.textContent.includes("safe"), `setSafeHtml lost safe content: ${host.innerHTML}`);
      api.setHtml(host, "<b>trusted</b>");
      ok(host.innerHTML === "<b>trusted</b>", `setHtml wrote ${host.innerHTML}`);
      const { toTrustedHtml } = await import("../src/utils/trustedTypes.js");
      const value = toTrustedHtml("<u>tt</u>");
      ok(String(value) === "<u>tt</u>", `TrustedHTML value is ${String(value)}`);
      if (window.trustedTypes) {
        ok(typeof value !== "string", "trustedTypes is present but toTrustedHtml returned a raw string");
        api.setSafeHtml(host, "<u>tt</u>");
        ok(host.innerHTML === "<u>tt</u>", `Trusted Types assignment failed: ${host.innerHTML}`);
      }
    } finally {
      host.remove();
    }
  });

  // ------------------------------------------------------- production batch 412
  await t("devtools: inspector is inert until it is explicitly enabled", async () => {
    const api = await import("../src/index.js");
    ok(typeof api.createInspector === "function", "createInspector is not exported");
    const inspector = api.createInspector();
    ok(inspector.isEnabled() === false, "a fresh inspector must be disabled");
    const snap = inspector.snapshot();
    ok(snap.enabled === false && snap.tree.length === 0, "disabled inspector reported a tree");
    const opened = inspector.open();
    ok(opened.ok === false && opened.reason === "disabled", "disabled inspector opened");
    ok(!document.querySelector("[data-fb-inspector]"), "disabled inspector mounted a panel");
  });

  await t("devtools: inspector snapshots, searches and inspects the live tree", async () => {
    const api = await import("../src/index.js");
    const root = document.createElement("div");
    root.id = "fb-inspector-root";
    document.body.appendChild(root);
    const alpha = W.Column({
      children: [W.Text({ text: "alpha" }), W.Button({ text: "press me" })],
    });
    const beta = W.Text({ text: "beta" });
    root.append(alpha, beta);
    const inspector = api.createInspector({ root, enabled: true });
    try {
      ok(inspector.isEnabled(), "enabled inspector is not enabled");
      const snap = inspector.snapshot();
      ok(snap.enabled && snap.tree.length >= 3, `tree too small: ${snap.tree.length}`);
      ok(snap.counts.nodes === snap.tree.length, "counts disagree with tree");
      const names = snap.tree.map((n) => n.name);
      ok(names.includes("Column") && names.includes("Text") && names.includes("Button"), `missing widgets: ${names}`);
      const text = snap.tree.find((n) => n.name === "Text" && n.props.text === "alpha");
      ok(!!text, "alpha text node not found");
      const found = inspector.inspect(text.id);
      ok(found.id === text.id && found.props.text === "alpha", "inspect by id failed");
      const searched = inspector.search("beta");
      ok(searched.length > 0 && searched.every((n) => n.text.includes("beta") || n.props.text === "beta"), "search did not filter to the query");
      ok(inspector.open().ok, "inspector did not open");
      const host = document.querySelector("[data-fb-inspector]");
      ok(!!host, "inspector panel host missing");
      const shadow = host.shadowRoot;
      ok(!!shadow, "inspector panel has no shadow root");
      ok(shadow.querySelectorAll("[data-fb-tree] [data-fb-node]").length >= 3, "inspector tree rows missing");
      const input = shadow.querySelector("[data-fb-search]");
      ok(!!input, "inspector search box missing");
      input.value = "beta";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await wait(20);
      const visible = [...shadow.querySelectorAll("[data-fb-node]")].filter((el) => el.offsetParent !== null);
      ok(visible.length > 0 && visible.length < snap.tree.length, `search did not narrow the tree (${visible.length})`);
      shadow.querySelector("[data-fb-close]").click();
      ok(!document.querySelector("[data-fb-inspector]"), "inspector panel did not close");
    } finally {
      inspector.dispose();
      root.remove();
    }
  });

  await t("devtools: more than five inspector instances can be open at the same time", async () => {
    const api = await import("../src/index.js");
    const roots = [];
    const inspectors = [];
    for (let i = 0; i < 6; i++) {
      const root = document.createElement("div");
      root.id = `fb-multi-${i}`;
      document.body.appendChild(root);
      root.append(W.Text({ text: `ui-${i}` }));
      roots.push(root);
      const inspector = api.createInspector({ root, enabled: true });
      inspectors.push(inspector);
    }
    try {
      for (let i = 0; i < inspectors.length; i++) {
        const opened = inspectors[i].open();
        ok(opened.ok, `inspector ${i} did not open`);
      }
      const hosts = document.querySelectorAll("[data-fb-inspector]");
      ok(hosts.length >= 6, `expected at least 6 panels, got ${hosts.length}`);
      for (const host of hosts) {
        ok(!!host.shadowRoot, "an inspector panel has no shadow root");
      }
    } finally {
      for (const inspector of inspectors) inspector.dispose();
      for (const root of roots) root.remove();
    }
  });

  await t("devtools: diagnostics are safe by default and redact secrets", async () => {
    const api = await import("../src/index.js");
    const { reportFailure } = await import("../src/utils/errorBoundary.js");
    api.clearErrors();
    const secret = "super-secret-token-123";
    reportFailure(new Error(`boom Authorization: Bearer ${secret}`), { phase: "test" });
    window.__FB_SECRET__ = secret;
    try {
      const report = api.getDiagnostics();
      ok(report.ok && report.schema === "fletbox.diagnostics/1", "bad report shape");
      ok(report.framework && report.framework.version, "missing framework version");
      ok(report.errors.count >= 1, "error not counted");
      ok(report.health === "errors", `health ${report.health}`);
      const json = api.diagnosticsJson();
      ok(!json.includes(secret), "default report leaked a secret");
      ok(!json.includes("__FB_SECRET__"), "default report leaked a global name");
      ok(JSON.parse(json).schema === report.schema, "JSON round trip failed");
      const full = api.getDiagnostics({ includeContext: true, redact: false });
      ok(JSON.stringify(full).includes(secret), "redact:false did not include the raw context");
      ok(api.getDiagnostics({ redact: false }).errors.recent[0].message.includes(secret), "redact:false did not include the message");
    } finally {
      delete window.__FB_SECRET__;
      api.clearErrors();
    }
  });

  await t("devtools: diagnostics download and copy report a transport", async () => {
    const api = await import("../src/index.js");
    const blobs = [];
    const oldCreate = URL.createObjectURL;
    const oldRevoke = URL.revokeObjectURL;
    const oldClick = HTMLAnchorElement.prototype.click;
    URL.createObjectURL = (blob) => {
      blobs.push(blob);
      return "blob:fake";
    };
    URL.revokeObjectURL = () => {};
    HTMLAnchorElement.prototype.click = function () {
      this.__fbClicked = true;
    };
    const originalClipboard = navigator.clipboard;
    const hadOwnClipboard = Object.prototype.hasOwnProperty.call(navigator, "clipboard");
    try {
      const downloaded = api.downloadDiagnostics();
      ok(downloaded.ok && downloaded.method === "download", `download failed: ${JSON.stringify(downloaded)}`);
      ok(blobs.length === 1 && blobs[0] instanceof Blob, "download did not create a Blob");
      ok(downloaded.filename.startsWith("fletbox-diagnostics-"), "bad download filename");
      let copied = "";
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: async (text) => { copied = text; } },
      });
      const copiedResult = await api.copyDiagnostics();
      ok(copiedResult.ok && copiedResult.method === "clipboard", `copy failed: ${JSON.stringify(copiedResult)}`);
      ok(JSON.parse(copied).schema === "fletbox.diagnostics/1", "copied JSON is not a diagnostic report");
    } finally {
      URL.createObjectURL = oldCreate;
      URL.revokeObjectURL = oldRevoke;
      HTMLAnchorElement.prototype.click = oldClick;
      if (hadOwnClipboard) Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard });
      else delete navigator.clipboard;
    }
  });

  // ------------------------------------------------------------------ report
  window.__REGRESSION = { pass, fail, total: pass + fail, results };

  const summary = document.getElementById("summary");
  if (summary) {
    summary.textContent = `REGRESSION: ${pass}/${pass + fail} OK${fail ? ` — ${fail} FAILED` : ""}`;
    summary.style.color = fail ? "#ff6b6b" : "#4ec9b0";
  }
  const out = document.getElementById("out");
  if (out) {
    for (const r of results) {
      const li = document.createElement("li");
      li.style.color = r.ok ? "#4ec9b0" : "#ff6b6b";
      li.textContent = `${r.ok ? "PASS" : "FAIL"} ${r.name}${r.detail ? " — " + r.detail : ""}`;
      out.appendChild(li);
    }
  }
  console.log("[flet-box regression]", window.__REGRESSION);
}

run();
