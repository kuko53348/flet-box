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
  getCurrentRouteConfig,
  initRouter,
  clearRouter,
  useParams,
  useQueryParams,
} from "../src/navigations/Router.js";
import { WidgetFactory } from "../src/widget-factory/index.js";
import { AnimatedBox } from "../src/animations/AnimatedBox.js";
import { AnimatedText } from "../src/animations/AnimatedText.js";
import { animate, pulse, stopAnimation } from "../src/animations/animate.js";
import { runApp, createApp } from "../src/core/runApp.js";
import { useState, saveState, getState } from "../src/tools/useState.js";
import { saveRam } from "../src/services/RamStore.js";
import {
  colors, palettes, setTheme, getTheme, applySystemTheme, getColor,
  registerPalette, applyPalette, setContrast, isSystemTheme,
} from "../src/utils/themes.js";
import { dict } from "../src/tools/dict.js";
import { range as toolRange, mapList as toolMapList } from "../src/tools/mapList.js";
import { random as toolRandom } from "../src/tools/random.js";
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
    const d = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    // Count the bars' own colour, not "dark" pixels: in the dark theme the
    // primary fill is near-white, so a luminance heuristic measured only the
    // grid lines and reported a chart that had drawn correctly as empty.
    const barRGB = [0, 2, 4].map((i) =>
      parseInt(colors.primary.slice(1 + i, 3 + i), 16),
    );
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
    const count = (type) =>
      [...sets].filter(([k]) => k.startsWith(type + "|")).reduce((n, [, s]) => n + s.size, 0);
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
      window.addEventListener = origAdd;
      window.removeEventListener = origRemove;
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
    ok(box2 && box2 !== box1, "the tree was not rebuilt");
    ok(Math.abs(box2.scrollTop - 120) <= 2, `scrollTop lost across re-render: ${box2?.scrollTop}`);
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
      const WINDOW = 180;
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
        whileUnmeasurable > noise + 3,
        `the retry loop never ran (${whileUnmeasurable} frames vs ${noise} background) — the guard proves nothing`,
      );

      slider.remove();
      hidden.remove();
      const atRemoval = frames;
      await wait(WINDOW);
      const afterUnmount = frames - atRemoval;
      ok(
        afterUnmount <= noise + 3,
        `${afterUnmount} frames ran after unmount (background ${noise}) — the loop never stops`,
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
    await wait(60);
    ok(!painted(canvas), "removePolyline() left its stroke on the canvas");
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
    await wait(60);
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
    await wait(60);
    const caption = Array.from(pin.querySelectorAll("span")).find((s) => s.textContent);
    ok(caption.textContent === "Coche · 90°", `the drop turned but the caption still reads ${caption.textContent}`);
    ok(pin.getAttribute("aria-label") === "Coche · 90°", `screen readers still hear ${pin.getAttribute("aria-label")}`);
    ok(pin.title === "Coche · 90°", `the tooltip still says ${pin.title}`);

    map.setMarker({ id: "car", position: [10, 20] });
    await wait(60);
    ok(
      !Array.from(pin.querySelectorAll("span")).find((s) => s.textContent),
      "the caption survived a marker that lost its label",
    );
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
    let unsubscribe;
    withWidth(700, () => {
      // The remembered baseline is built inside the first subscription, so the
      // crossing below is measured from a known step.
      unsubscribe = onBreakpointChange((name) => seen.push(name));
      window.dispatchEvent(new Event("resize"));
      ok(seen.length === 0, "a resize that stayed in the step fired a listener");
      withWidth(800, () => window.dispatchEvent(new Event("resize")));
      ok(seen.length === 1, `one crossing fired ${seen.length} times (expected 1)`);
      ok(seen[0] === "md", `the crossing reported "${seen[0]}", expected "md"`);
      withWidth(1300, () => window.dispatchEvent(new Event("resize")));
      ok(seen.length === 2, `the second crossing fired ${seen.length - 1} times`);
      unsubscribe();
      withWidth(800, () => window.dispatchEvent(new Event("resize")));
      ok(seen.length === 2, "an unsubscribed listener still heard the crossing");
    });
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

  // -------------------------------------- Canvas and RangeInput (restored exports)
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

  await t("RangeInput: native value/events and live update() of value, bounds and handlers", () => {
    const seen = [];
    const range = mount(W.RangeInput({ value: 40, min: 0, max: 100, step: 5, onInput: (e) => seen.push(e.target.value) }));
    ok(range.tagName === "INPUT" && range.type === "range", `not a native range: ${range.tagName}/${range.type}`);
    ok(range.value === "40", `initial value is ${range.value}`);
    range.value = "55";
    range.dispatchEvent(new Event("input", { bubbles: true }));
    ok(seen.length === 1 && seen[0] === "55", `onInput saw ${JSON.stringify(seen)}`);
    range.update({ value: 70, max: 200 });
    ok(range.value === "70" && range.getAttribute("max") === "200", `live value/max are ${range.value}/${range.getAttribute("max")}`);
    const replaced = [];
    range.update({ onInput: (e) => replaced.push(e.target.value) });
    range.dispatchEvent(new Event("input", { bubbles: true }));
    ok(replaced.length === 1 && seen.length === 1, `handler swap fired old=${seen.length} new=${replaced.length}`);
    range.update({ disabled: true });
    ok(range.disabled === true, "live disabled did not apply");
    range.remove();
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
    el.style.width = "300px";
    await wait(40);
    const table = el.querySelector("table");
    ok(table.style.tableLayout === "fixed", "table does not use a fixed layout");
    ok(table.getBoundingClientRect().width <= 302, `table is ${Math.round(table.getBoundingClientRect().width)}px wide in a 300px box`);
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
