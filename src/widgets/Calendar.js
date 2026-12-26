/**
 * @file Calendar.js
 * @description A month calendar: weekday header, day grid, optional marked
 * days and bounded ranges. It covers the date-picking surface every form,
 * booking and planner screen rebuilds by hand from Containers and Texts.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Row } from "./Row.js";
import { Text } from "./Text.js";
import { Icon } from "./Icon.js";
import { Button } from "./Button.js";
import { colors, subscribeTheme } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { TAP_MINIMUM } from "../tools/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";

const pad2 = (n) => String(n).padStart(2, "0");
const isoOf = ({ y, m, d }) => `${y}-${pad2(m + 1)}-${pad2(d)}`;

/** Parses a Date, an ISO string or a `{year, month, day}` (month 0-based). */
const parseDay = (v) => {
  if (v == null) return null;
  if (v instanceof Date) {
    return Number.isNaN(v.getTime())
      ? null
      : { y: v.getFullYear(), m: v.getMonth(), d: v.getDate() };
  }
  if (typeof v === "object") {
    const y = Number(v.year ?? v.y);
    const m = Number(v.month ?? v.m);
    const d = Number(v.day ?? v.d ?? 1);
    // Day 31 passes a bare range check in February, and Feb 30/Feb 31 then
    // round-tripped as literal ISO strings no cell ever matches.
    if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d) || !(m >= 0 && m <= 11) || !(d >= 1 && d <= daysInMonth(y, m))) return null;
    return { y, m, d };
  }
  if (typeof v === "string") {
    const match = v.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (!match) return null;
    const day = { y: Number(match[1]), m: Number(match[2]) - 1, d: Number(match[3]) };
    return day.m >= 0 && day.m <= 11 && day.d >= 1 && day.d <= daysInMonth(day.y, day.m) ? day : null;
  }
  return null;
};

const parseMonth = (v) => {
  if (v == null) return null;
  if (typeof v === "string") {
    const match = v.trim().match(/^(\d{4})-(\d{1,2})/);
    if (!match) return null;
    const month = { y: Number(match[1]), m: Number(match[2]) - 1 };
    return month.m >= 0 && month.m <= 11 ? month : null;
  }
  if (typeof v === "object") {
    const y = Number(v.year ?? v.y);
    const m = Number(v.month ?? v.m);
    return Number.isInteger(y) && Number.isInteger(m) && y && m >= 0 && m <= 11 ? { y, m } : null;
  }
  return null;
};

const sameDay = (a, b) => a && b && a.y === b.y && a.m === b.m && a.d === b.d;
const monthIndex = ({ y, m }) => y * 12 + m;
const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
/** Weekday 0–6 (0 = Sunday); nullish/non-numeric input keeps the fallback. */
const normalizeDow = (v, fallback = 1) => {
  if (v == null) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? ((Math.floor(n) % 7) + 7) % 7 : fallback;
};

/**
 * A month calendar.
 *
 * @param {Object} [props]
 * @param {Date|string|{year:number,month:number,day:number}|null} [props.value=null] - Selected day (month is 0-based in objects).
 * @param {string|{year:number,month:number}} [props.month] - Visible month (`"YYYY-MM"`), defaults to the selected month or today.
 * @param {string[]} [props.markedDays=[]] - ISO days that carry a dot.
 * @param {Date|string} [props.min] - Earliest selectable day.
 * @param {Date|string} [props.max] - Latest selectable day.
 * @param {number} [props.firstDayOfWeek=1] - Weekday the columns start on (0 = Sunday).
 * @param {string} [props.locale="es-ES"] - Locale for month and weekday names.
 * @param {boolean} [props.showHeader=true] - Month title with previous/next arrows.
 * @param {boolean} [props.disabled=false] - Blocks every day.
 * @param {Function} [props.onSelect] - Fired with the ISO day (`"YYYY-MM-DD"`) on tap.
 * @param {Function} [props.onMonthChange] - Fired with `{year, month}` (month 1-based) on navigation.
 * @param {import('../index.d.ts').Color} [props.selectedColor] - Selected day plate.
 * @param {import('../index.d.ts').Color} [props.todayColor] - Today's ink when it is not selected.
 * @param {import('../index.d.ts').Color} [props.markedColor] - Dot under marked days.
 * @param {string} [props.label] - Accessible name; defaults to the visible month.
 * @returns {HTMLElement}
 */
export const Calendar = (props = {}) => {
  let {
    value = null,
    month,
    markedDays = [],
    min,
    max,
    firstDayOfWeek = 1,
    locale = "es-ES",
    showHeader = true,
    disabled = false,
    onSelect,
    onPress,
    onMonthChange,
    selectedColor = colors.primary,
    selectedTextColor = colors.onPrimary,
    todayColor = colors.infoStrong,
    markedColor = colors.infoStrong,
    label,
    ...rest
  } = props;

  const today = (() => {
    const t = new Date();
    return { y: t.getFullYear(), m: t.getMonth(), d: t.getDate() };
  })();

  let selected = parseDay(value);
  let view = parseMonth(month) || (selected ? { y: selected.y, m: selected.m } : { y: today.y, m: today.m });
  let marked = new Set((Array.isArray(markedDays) ? markedDays : []).map((d) => {
    const p = parseDay(d);
    return p ? isoOf(p) : null;
  }).filter(Boolean));
  let minDay = parseDay(min);
  let maxDay = parseDay(max);
  let firstDow = normalizeDow(firstDayOfWeek, 1);
  let pressHandler = onSelect || onPress;
  let monthHandler = onMonthChange;
  let showNav = Boolean(showHeader);
  let isDisabled = Boolean(disabled);

  const root = WidgetFactory({
    tag: "div",
    widgetName: "Calendar",
    role: "grid",
    width: "100%",
    ...rest,
  });

  const monthTitle = () => {
    try {
      const name = new Intl.DateTimeFormat(locale, { month: "long" }).format(new Date(view.y, view.m, 1));
      return `${capitalize(name)} ${view.y}`;
    } catch (e) {
      return `${view.y}-${pad2(view.m + 1)}`;
    }
  };

  const weekdayNames = () => {
    const base = new Date(2024, 0, 7); // a Sunday
    const out = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + ((firstDow + i) % 7));
      try {
        out.push(capitalize(new Intl.DateTimeFormat(locale, { weekday: "short" }).format(d)).replace(/\./g, ""));
      } catch (e) {
        out.push(["S", "L", "M", "X", "J", "V", "S"][(firstDow + i) % 7]);
      }
    }
    return out;
  };

  const outOfBounds = (day) => {
    const iso = isoOf(day);
    return (minDay && iso < isoOf(minDay)) || (maxDay && iso > isoOf(maxDay));
  };

  const navButton = (iconName, ariaLabel, onTap, isDisabledBtn) =>
    Button({
      "aria-label": ariaLabel,
      child: Icon({ name: iconName, size: 20, color: isDisabledBtn ? colors.textDisabled : colors.text }),
      variant: "text",
      borderRadius: 999,
      height: toREM(TAP_MINIMUM),
      minWidth: toREM(TAP_MINIMUM),
      onPress: onTap,
      disabled: isDisabledBtn,
      disableTransform: true,
    });

  const selectDay = (day) => {
    if (isDisabled || outOfBounds(day)) return;
    selected = day;
    // Keyboard arrows (and PageUp/PageDown) step into the neighbouring
    // month: without following, render() repaints the old month, the new
    // selection is nowhere on screen and the handler's refocus finds nothing.
    if (day.y !== view.y || day.m !== view.m) view = { y: day.y, m: day.m };
    render();
    if (pressHandler) pressHandler(isoOf(day));
  };

  const shiftMonth = (delta) => {
    const next = monthIndex(view) + delta;
    const target = { y: Math.floor(next / 12), m: ((next % 12) + 12) % 12 };
    if (minDay && monthIndex(target) < monthIndex(minDay)) return;
    if (maxDay && monthIndex(target) > monthIndex(maxDay)) return;
    view = target;
    render();
    if (monthHandler) monthHandler({ year: view.y, month: view.m + 1 });
  };

  const dayCell = (day) => {
    const iso = isoOf(day);
    const isSelected = sameDay(day, selected);
    const isToday = sameDay(day, today);
    const isMarked = marked.has(iso);
    const cellDisabled = isDisabled || outOfBounds(day);
    let fullLabel = iso;
    try {
      fullLabel = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(new Date(day.y, day.m, day.d));
    } catch (e) { /* the ISO label stands */ }
    const ink = isSelected ? selectedTextColor : cellDisabled ? colors.textDisabled : isToday ? todayColor : colors.text;
    const base = {
      "aria-label": fullLabel,
      "data-date": iso,
      ...(isToday ? { "aria-current": "date" } : null),
      ...(isSelected ? { "aria-selected": "true" } : null),
      variant: isSelected ? "filled" : "text",
      bgColor: isSelected ? selectedColor : "transparent",
      color: ink,
      borderRadius: 999,
      height: toREM(Math.max(TAP_MINIMUM, 40)),
      minWidth: 0,
      width: "100%",
      padding: "0",
      fontSize: toREM(14),
      fontWeight: isToday || isSelected ? "700" : "500",
      onPress: () => selectDay(day),
      disabled: cellDisabled,
      disableTransform: true,
    };
    if (isMarked) {
      base.child = WidgetFactory({
        tag: "div",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: toREM(2),
        pointerEvents: "none",
        child: [
          Text({ text: String(day.d), size: 14, weight: isToday || isSelected ? "700" : "500", color: ink, lineHeight: 1 }),
          WidgetFactory({ tag: "div", width: toREM(5), height: toREM(5), borderRadius: 999, backgroundColor: isSelected ? selectedTextColor : markedColor }),
        ],
      });
    } else {
      base.text = String(day.d);
    }
    return Button(base);
  };

  // Roving tabindex: the selected day is the single tab stop; the rest are
  // reachable with the arrow keys (which move the selection and focus), so a
  // grid of ~30 buttons is one Tab stop, not thirty.
  const applyRoving = () => {
    const iso = selected ? isoOf(selected) : null;
    root.querySelectorAll("[data-date]").forEach((el) => {
      el.tabIndex = el.getAttribute("data-date") === iso ? 0 : -1;
    });
  };

  const render = () => {
    root.setAttribute("aria-label", label || monthTitle());
    const nodes = [];
    if (showNav) {
      const atMin = minDay && monthIndex(view) <= monthIndex(minDay);
      const atMax = maxDay && monthIndex(view) >= monthIndex(maxDay);
      nodes.push(Row({
        alignItems: "center",
        justifyContent: "space-between",
        children: [
          navButton("chevron_left", "Mes anterior", () => shiftMonth(-1), isDisabled || atMin),
          Text({ text: monthTitle(), size: 16, weight: "700", color: colors.text, flexGrow: 1, align: "center" }),
          navButton("chevron_right", "Mes siguiente", () => shiftMonth(1), isDisabled || atMax),
        ],
      }));
    }
    nodes.push(Row({
      gap: 4,
      children: weekdayNames().map((name) =>
        Text({ text: name, size: 12, weight: "700", color: colors.textSecondary, flexGrow: 1, align: "center" })),
    }));
    const firstWeekday = new Date(view.y, view.m, 1).getDay();
    const blanks = (firstWeekday - firstDow + 7) % 7;
    const total = daysInMonth(view.y, view.m);
    const cells = [];
    for (let i = 0; i < blanks; i++) cells.push(WidgetFactory({ tag: "div" }));
    for (let d = 1; d <= total; d++) cells.push(dayCell({ y: view.y, m: view.m, d }));
    nodes.push(WidgetFactory({
      tag: "div",
      display: "grid",
      gridTemplateColumns: "repeat(7, 1fr)",
      gap: toREM(4),
      children: cells,
    }));
    root.replaceChildren(...nodes);
    applyRoving();
  };

  render();

  // Keyboard: the day cells are native buttons, so Tab reaches them; arrows
  // move the selection by day/week (Home/End to the row edges, PageUp/Down
  // by month) and focus follows, instead of stranding keyboard readers on
  // thirty tab stops with no way to traverse the grid.
  root.addEventListener("keydown", (e) => {
    const btn = e.target && typeof e.target.closest === "function" ? e.target.closest("[data-date]") : null;
    if (!btn) return;
    const base = parseDay(btn.getAttribute("data-date")) || selected || today;
    const dow = (new Date(base.y, base.m, base.d).getDay() - firstDow + 7) % 7;
    let target = null;
    switch (e.key) {
      case "ArrowRight": target = new Date(base.y, base.m, base.d + 1); break;
      case "ArrowLeft": target = new Date(base.y, base.m, base.d - 1); break;
      case "ArrowDown": target = new Date(base.y, base.m, base.d + 7); break;
      case "ArrowUp": target = new Date(base.y, base.m, base.d - 7); break;
      case "Home": target = new Date(base.y, base.m, base.d - dow); break;
      case "End": target = new Date(base.y, base.m, base.d + (6 - dow)); break;
      case "PageDown":
      case "PageUp": {
        const nm = monthIndex(base) + (e.key === "PageDown" ? 1 : -1);
        const ny = Math.floor(nm / 12);
        const nmo = ((nm % 12) + 12) % 12;
        target = new Date(ny, nmo, Math.min(base.d, daysInMonth(ny, nmo)));
        break;
      }
      default: return;
    }
    const targetDay = { y: target.getFullYear(), m: target.getMonth(), d: target.getDate() };
    e.preventDefault();
    selectDay(targetDay);
    const fresh = root.querySelector(`[data-date="${isoOf(targetDay)}"]`);
    if (fresh) fresh.focus({ preventScroll: true });
  });

  let unsubscribeTheme = null;
  unsubscribeTheme = subscribeTheme(() => render());
  root.onUnmount(() => {
    if (unsubscribeTheme) unsubscribeTheme();
  });

  composeUpdate(
    root,
    ["value", "month", "markedDays", "min", "max", "firstDayOfWeek", "locale", "showHeader", "disabled", "onSelect", "onPress", "onMonthChange", "selectedColor", "selectedTextColor", "todayColor", "markedColor", "label"],
    (next) => {
      let changed = false;
      if (next.value !== undefined) {
        selected = parseDay(next.value);
        if (selected) view = { y: selected.y, m: selected.m };
        changed = true;
      }
      if (next.month !== undefined) {
        const parsed = parseMonth(next.month);
        if (parsed) view = parsed;
        changed = true;
      }
      if (next.markedDays !== undefined) {
        marked = new Set((Array.isArray(next.markedDays) ? next.markedDays : []).map((d) => {
          const p = parseDay(d);
          return p ? isoOf(p) : null;
        }).filter(Boolean));
        changed = true;
      }
      if (next.min !== undefined) { minDay = parseDay(next.min); changed = true; }
      if (next.max !== undefined) { maxDay = parseDay(next.max); changed = true; }
      if (next.firstDayOfWeek !== undefined) { firstDow = normalizeDow(next.firstDayOfWeek, firstDow); changed = true; }
      if (next.locale !== undefined && next.locale) { locale = next.locale; changed = true; }
      if (next.showHeader !== undefined) { showNav = Boolean(next.showHeader); changed = true; }
      if (next.disabled !== undefined) { isDisabled = Boolean(next.disabled); changed = true; }
      if (next.selectedColor !== undefined) { selectedColor = next.selectedColor; changed = true; }
      if (next.selectedTextColor !== undefined) { selectedTextColor = next.selectedTextColor; changed = true; }
      if (next.todayColor !== undefined) { todayColor = next.todayColor; changed = true; }
      if (next.markedColor !== undefined) { markedColor = next.markedColor; changed = true; }
      if (next.label !== undefined) { label = next.label; changed = true; }
      if (next.onSelect !== undefined) pressHandler = next.onSelect;
      if (next.onPress !== undefined) pressHandler = next.onPress;
      if (next.onMonthChange !== undefined) monthHandler = next.onMonthChange;
      if (changed) render();
    },
  );

  root.getValue = () => (selected ? isoOf(selected) : null);
  root.setValue = (next) => {
    selected = parseDay(next);
    if (selected) view = { y: selected.y, m: selected.m };
    render();
  };
  root.getMonth = () => ({ year: view.y, month: view.m + 1 });

  return root;
};

export default Calendar;
