// tools/time.js - COMPLETE VERSION

/**
 * ============================================================
 * TIME HELPERS - Complete Natural English
 * ============================================================
 */

import { resolveReactive } from "../widget-factory/reactiveValue.js";

// ========== INPUT ==========

/**
 * Turns any accepted date input into a `Date`, reading a bare calendar date as a
 * calendar date.
 *
 * `new Date("2024-01-15")` is not January the fifteenth: the spec parses a
 * date-only string as UTC midnight, and every getter then reads it back in the
 * local zone. West of Greenwich that is the fourteenth, which is how
 * `isToday(today())` came back `false` and `dayOfWeek("2024-01-15")` said
 * "Sunday" — the module disagreeing with itself, on a date the module produced.
 *
 * A value that carries a time, an offset or a `Z` is a timestamp, not a day, and
 * `new Date` already places it; only `YYYY-MM-DD` needs the local reading.
 *
 * @param {Date|number|string} date - Any value a time helper accepts.
 * @returns {Date}
 */
const toDate = (input) => {
  // A Ram-reactive value unwraps first: `new Date(fn)` was UTC midnight of the
  // string's day before, landing on the previous local day west of Greenwich.
  const date = resolveReactive(input);
  if (typeof date === "string") {
    const calendarDay = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (calendarDay) {
      const [, yearText, monthText, dayText] = calendarDay;
      const year = Number(yearText);
      const month = Number(monthText) - 1;
      const day = Number(dayText);
      // setFullYear, not the constructor: years 0–99 map to 1900+ there, and
      // out-of-range fields roll over instead of failing — "2024-02-30" read
      // as March 1 while parseDate rightly refused it.
      const parsed = new Date(0);
      parsed.setFullYear(year, month, day);
      parsed.setHours(0, 0, 0, 0);
      const intact =
        parsed.getFullYear() === year &&
        parsed.getMonth() === month &&
        parsed.getDate() === day;
      return intact ? parsed : new Date(NaN);
    }
  }
  if (date instanceof Date) return new Date(date.getTime());
  if (typeof date === "number" || typeof date === "string") return new Date(date);
  // Booleans, null, plain objects: `new Date(true)` is the epoch, which no
  // caller meant. Invalid is the honest answer.
  return new Date(NaN);
};

const isValidDate = (d) => d instanceof Date && !Number.isNaN(d.getTime());

// ========== TIME UNITS ==========

/**
 * Converts seconds to milliseconds.
 * @param {number} n - Number of seconds.
 * @returns {number} Equivalent milliseconds.
 */
const countOf = (n) => {
  const value = Number(resolveReactive(n));
  return Number.isFinite(value) ? value : 0;
};

export const seconds = (n) => countOf(n) * 1000;

/**
 * Converts minutes to milliseconds.
 * @param {number} n - Number of minutes.
 * @returns {number} Equivalent milliseconds.
 */
export const minutes = (n) => countOf(n) * 60 * 1000;

/**
 * Converts hours to milliseconds.
 * @param {number} n - Number of hours.
 * @returns {number} Equivalent milliseconds.
 */
export const hours = (n) => countOf(n) * 60 * 60 * 1000;

/**
 * Converts days to milliseconds.
 * @param {number} n - Number of days.
 * @returns {number} Equivalent milliseconds.
 */
export const days = (n) => countOf(n) * 24 * 60 * 60 * 1000;

/**
 * Converts weeks to milliseconds.
 * @param {number} n - Number of weeks.
 * @returns {number} Equivalent milliseconds.
 */
export const weeks = (n) => countOf(n) * 7 * 24 * 60 * 60 * 1000;

/**
 * Converts months (approximated as 30 days) to milliseconds.
 * @param {number} n - Number of months.
 * @returns {number} Equivalent milliseconds.
 */
export const months = (n) => countOf(n) * 30 * days(1);

/**
 * Converts years (approximated as 365 days) to milliseconds.
 * @param {number} n - Number of years.
 * @returns {number} Equivalent milliseconds.
 */
export const years = (n) => countOf(n) * 365 * days(1);

// ========== CURRENT ==========

/**
 * Returns the current Unix timestamp in milliseconds.
 * @returns {number} Current time as a Unix epoch in ms.
 */
export const now = () => Date.now();

/**
 * Returns today's date formatted as `YYYY-MM-DD`.
 * @returns {string} Today's date string.
 */
export const today = () => formatDate(now(), "YYYY-MM-DD");

/**
 * Returns yesterday's date formatted as `YYYY-MM-DD`.
 * @returns {string} Yesterday's date string.
 */
export const yesterday = () => formatDate(now() - days(1), "YYYY-MM-DD");

/**
 * Returns tomorrow's date formatted as `YYYY-MM-DD`.
 * @returns {string} Tomorrow's date string.
 */
export const tomorrow = () => formatDate(now() + days(1), "YYYY-MM-DD");

// ========== DATE INFO ==========

/**
 * Returns the full English name of the day of the week for a given date.
 * @param {Date|number|string} date - Any value accepted by `new Date()`.
 * @returns {string} Day name, e.g. `"Monday"`.
 */
export const dayOfWeek = (date) => {
  const days = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const d = toDate(date);
  return isValidDate(d) ? days[d.getDay()] : undefined;
};

/**
 * Returns the full English name of the month for a given date.
 * @param {Date|number|string} date - Any value accepted by `new Date()`.
 * @returns {string} Month name, e.g. `"January"`.
 */
export const monthName = (date) => {
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const d = toDate(date);
  return isValidDate(d) ? months[d.getMonth()] : undefined;
};

/**
 * Returns `true` if the given date falls on today.
 * @param {Date|number|string} date - Date to check.
 * @returns {boolean}
 */
export const isToday = (date) => formatDate(date) === today();

/**
 * Returns `true` if the given date falls on yesterday.
 * @param {Date|number|string} date - Date to check.
 * @returns {boolean}
 */
export const isYesterday = (date) => formatDate(date) === yesterday();

/**
 * Returns `true` if the given date falls on tomorrow.
 * @param {Date|number|string} date - Date to check.
 * @returns {boolean}
 */
export const isTomorrow = (date) => formatDate(date) === tomorrow();

/**
 * Returns `true` if the given date falls on a Saturday or Sunday.
 * @param {Date|number|string} date - Date to check.
 * @returns {boolean}
 */
export const isWeekend = (date) => {
  const d = toDate(date);
  return isValidDate(d) && [0, 6].includes(d.getDay());
};

/**
 * Returns `true` if the given year is a leap year.
 * @param {number} year - Four-digit year.
 * @returns {boolean}
 */
export const isLeapYear = (year) => {
  const value = resolveReactive(year);
  const y =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : NaN;
  if (!Number.isFinite(y)) return false;
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
};

// ========== FORMAT ==========

/**
 * Formats a date according to a token-based format string.
 *
 * Supported tokens: `YYYY` (year), `MM` (month), `DD` (day),
 * `HH` (hours, 24h), `mm` (minutes), `ss` (seconds).
 *
 * @param {Date|number|string} date - Date to format.
 * @param {string} [format="YYYY-MM-DD"] - Output format string.
 * @returns {string} Formatted date string.
 *
 * @example
 * formatDate(new Date(), "YYYY-MM-DD HH:mm:ss") // "2024-01-15 09:30:00"
 */
export const formatDate = (date, format = "YYYY-MM-DD") => {
  const d = toDate(date);
  if (!isValidDate(d)) return "";
  const fmt = resolveReactive(format);
  const pattern = typeof fmt === "string" && fmt ? fmt : "YYYY-MM-DD";
  const year = d.getFullYear();
  const yearText = year >= 0 ? String(year).padStart(4, "0") : String(year);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const seconds = String(d.getSeconds()).padStart(2, "0");

  // Every occurrence: a format naming a token twice used to print the second
  // one raw.
  return pattern
    .replaceAll("YYYY", yearText)
    .replaceAll("MM", month)
    .replaceAll("DD", day)
    .replaceAll("HH", hours)
    .replaceAll("mm", minutes)
    .replaceAll("ss", seconds);
};

/**
 * Formats a date as a long human-readable string using the Intl API.
 *
 * @param {Date|number|string} date - Date to format.
 * @param {string} [locale="en-US"] - BCP 47 locale string.
 * @returns {string} Long date string, e.g. `"Monday, January 15, 2024"`.
 */
export const formatDateLong = (date, locale = "en-US") => {
  const d = toDate(date);
  if (!isValidDate(d)) return "";
  try {
    return d.toLocaleDateString(resolveReactive(locale) || "en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return d.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }
};

/**
 * Formats a date as a short human-readable string using the Intl API.
 *
 * @param {Date|number|string} date - Date to format.
 * @param {string} [locale="en-US"] - BCP 47 locale string.
 * @returns {string} Short date string, e.g. `"Jan 15, 2024"`.
 */
export const formatDateShort = (date, locale = "en-US") => {
  const d = toDate(date);
  if (!isValidDate(d)) return "";
  try {
    return d.toLocaleDateString(resolveReactive(locale) || "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return d.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }
};

/**
 * Formats a date as a 24-hour time string `HH:mm:ss`.
 * @param {Date|number|string} date - Date to format.
 * @returns {string} Time string, e.g. `"14:05:30"`.
 */
export const formatTime = (date) => formatDate(date, "HH:mm:ss");

/**
 * Formats a date as a 12-hour time string with AM/PM suffix.
 * @param {Date|number|string} date - Date to format.
 * @returns {string} Time string, e.g. `"02:05:30 PM"`.
 */
export const formatTimeAmPm = (date) => {
  const d = toDate(date);
  if (!isValidDate(d)) return "";
  let hours = d.getHours();
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const seconds = String(d.getSeconds()).padStart(2, "0");
  return `${String(hours).padStart(2, "0")}:${minutes}:${seconds} ${ampm}`;
};

// ========== PARSE ==========

/**
 * Parses a date string into a `Date` object using a simple token-based format.
 *
 * Supported tokens: `YYYY`, `MM`, `DD`, `HH`, `mm`, `ss`.
 * Separators can be `-`, `/`, `:`, or a space.
 *
 * @param {string} str - Date string to parse.
 * @param {string} [format="YYYY-MM-DD"] - Format string describing the input.
 * @returns {Date} Parsed `Date` object.
 *
 * @example
 * parseDate("2024-01-15", "YYYY-MM-DD")
 * parseDate("15/01/2024", "DD/MM/YYYY")
 */
export const parseDate = (input, format = "YYYY-MM-DD") => {
  const str = resolveReactive(input);
  const fmt = resolveReactive(format);
  if (typeof str !== "string" || typeof fmt !== "string" || !fmt) return new Date(NaN);

  // One pattern built from the format: tokens capture fixed-width digits and
  // every other character must match literally, so adjacent tokens
  // (`YYYYMMDD`) parse too — splitting on separators read those as one part
  // and silently returned January 1 of the current year.
  const tokens = [
    ["YYYY", "(\\d{4})"],
    ["MM", "(\\d{2})"],
    ["DD", "(\\d{2})"],
    ["HH", "(\\d{2})"],
    ["mm", "(\\d{2})"],
    ["ss", "(\\d{2})"],
  ];
  const order = [];
  let source = "^";
  for (let i = 0; i < fmt.length;) {
    const hit = tokens.find(([token]) => fmt.startsWith(token, i));
    if (hit) {
      source += hit[1];
      order.push(hit[0]);
      i += hit[0].length;
    } else {
      source += fmt[i].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      i++;
    }
  }
  const match = new RegExp(`${source}$`).exec(str.trim());
  if (!match || order.length === 0) return new Date(NaN);

  let year = new Date().getFullYear();
  let month = 0;
  let day = 1;
  let hours = 0;
  let minutes = 0;
  let seconds = 0;
  order.forEach((token, i) => {
    const val = Number.parseInt(match[i + 1], 10);
    if (token === "YYYY") year = val;
    else if (token === "MM") month = val - 1;
    else if (token === "DD") day = val;
    else if (token === "HH") hours = val;
    else if (token === "mm") minutes = val;
    else if (token === "ss") seconds = val;
  });

  const parsed = new Date(year, month, day, hours, minutes, seconds);
  // `new Date(2024, 12, 45)` rolls over to February instead of failing:
  // an out-of-range field is an invalid date, not a different one.
  const intact =
    parsed.getFullYear() === year &&
    parsed.getMonth() === month &&
    parsed.getDate() === day &&
    parsed.getHours() === hours &&
    parsed.getMinutes() === minutes &&
    parsed.getSeconds() === seconds;
  return intact ? parsed : new Date(NaN);
};

// ========== DIFF ==========

/**
 * Returns the absolute difference between two dates in the specified unit.
 *
 * @param {Date|number|string} date1 - First date.
 * @param {Date|number|string} date2 - Second date.
 * @param {"milliseconds"|"seconds"|"minutes"|"hours"|"days"|"weeks"|"months"|"years"} [unit="days"] - Output unit.
 * @returns {number} Absolute difference in the requested unit.
 *
 * @example
 * dateDiff("2024-01-01", "2024-01-15", "days") // 14
 */
export const dateDiff = (date1, date2, unit = "days") => {
  const units = {
    milliseconds: 1,
    seconds: 1000,
    minutes: 1000 * 60,
    hours: 1000 * 60 * 60,
    days: 1000 * 60 * 60 * 24,
    weeks: 1000 * 60 * 60 * 24 * 7,
    months: 1000 * 60 * 60 * 24 * 30,
    years: 1000 * 60 * 60 * 24 * 365,
  };
  const divisor = units[resolveReactive(unit)];
  if (!divisor) return NaN;
  const a = toDate(date1);
  const b = toDate(date2);
  if (!isValidDate(a) || !isValidDate(b)) return NaN;
  return Math.abs(a - b) / divisor;
};

// ========== MANIPULATE ==========

/**
 * Adds `n` days to a date and returns a new `Date`.
 *
 * Whole days are counted on the calendar, not in milliseconds: a 24h step lands
 * an hour off the wall clock either side of a DST change, so
 * `addDays("2024-10-26", 7)` in Madrid would print November 1. A fractional `n`
 * is elapsed time and keeps the millisecond walk.
 *
 * @param {Date|number|string} date - Base date.
 * @param {number} n - Number of days to add (negative to subtract).
 * @returns {Date}
 */
export const addDays = (date, n) => {
  const d = toDate(date);
  const count = Number(resolveReactive(n));
  if (Number.isInteger(count)) {
    d.setDate(d.getDate() + count);
    return d;
  }
  return new Date(d.getTime() + days(count));
};

/**
 * Adds `n` hours to a date and returns a new `Date`.
 * @param {Date|number|string} date - Base date.
 * @param {number} n - Number of hours to add (negative to subtract).
 * @returns {Date}
 */
export const addHours = (date, n) =>
  new Date(toDate(date).getTime() + hours(resolveReactive(n)));

/**
 * Adds `n` minutes to a date and returns a new `Date`.
 * @param {Date|number|string} date - Base date.
 * @param {number} n - Number of minutes to add (negative to subtract).
 * @returns {Date}
 */
export const addMinutes = (date, n) =>
  new Date(toDate(date).getTime() + minutes(resolveReactive(n)));

/**
 * Adds `n` seconds to a date and returns a new `Date`.
 * @param {Date|number|string} date - Base date.
 * @param {number} n - Number of seconds to add (negative to subtract).
 * @returns {Date}
 */
export const addSeconds = (date, n) =>
  new Date(toDate(date).getTime() + seconds(resolveReactive(n)));

/**
 * Subtracts `n` days from a date and returns a new `Date`.
 * @param {Date|number|string} date - Base date.
 * @param {number} n - Number of days to subtract.
 * @returns {Date}
 */
export const subtractDays = (date, n) => addDays(date, - resolveReactive(n));

/**
 * Subtracts `n` hours from a date and returns a new `Date`.
 * @param {Date|number|string} date - Base date.
 * @param {number} n - Number of hours to subtract.
 * @returns {Date}
 */
export const subtractHours = (date, n) => addHours(date, - resolveReactive(n));

/**
 * Subtracts `n` minutes from a date and returns a new `Date`.
 * @param {Date|number|string} date - Base date.
 * @param {number} n - Number of minutes to subtract.
 * @returns {Date}
 */
export const subtractMinutes = (date, n) => addMinutes(date, - resolveReactive(n));

/**
 * Subtracts `n` seconds from a date and returns a new `Date`.
 * @param {Date|number|string} date - Base date.
 * @param {number} n - Number of seconds to subtract.
 * @returns {Date}
 */
export const subtractSeconds = (date, n) => addSeconds(date, - resolveReactive(n));

// ========== RELATIVE ==========

/**
 * Returns a human-readable relative time string in English, e.g. `"3 days ago"`.
 * Returns `"just now"` for differences under 1 second.
 *
 * @param {Date|number|string} date - The past date to compare against now.
 * @returns {string} Relative time string.
 *
 * @example
 * timeAgo(Date.now() - 5 * 60 * 1000) // "5 minutes ago"
 */
export const timeAgo = (date) => {
  const now = new Date();
  const d = toDate(date);
  if (!isValidDate(d)) return "";
  // A future date has no "ago": clamp instead of calling next year "just now"
  // through the same fall-through a sub-second diff takes.
  const diff = Math.max(0, Math.floor((now - d) / 1000));

  const intervals = [
    { label: "year", seconds: 31536000 },
    { label: "month", seconds: 2592000 },
    { label: "week", seconds: 604800 },
    { label: "day", seconds: 86400 },
    { label: "hour", seconds: 3600 },
    { label: "minute", seconds: 60 },
    { label: "second", seconds: 1 },
  ];

  for (const interval of intervals) {
    const count = Math.floor(diff / interval.seconds);
    if (count >= 1) {
      return `${count} ${interval.label}${count > 1 ? "s" : ""} ago`;
    }
  }
  return "just now";
};

/** Alias for {@link timeAgo}. */
export const relativeTime = timeAgo;

/**
 * Returns a human-readable relative time string in the specified locale.
 * Supports `"en"` (English) and `"es"` (Spanish); falls back to English.
 *
 * @param {Date|number|string} date - The past date to compare against now.
 * @param {"en"|"es"} [locale="en"] - Output locale.
 * @returns {string} Locale-aware relative time string.
 *
 * @example
 * timeAgoLocale(Date.now() - 3600000, "es") // "hace 1 hora"
 */
export const timeAgoLocale = (date, localeInput = "en") => {
  const locale = resolveReactive(localeInput);
  const d = toDate(date);
  if (!isValidDate(d)) return "";
  const now = new Date();
  const diff = Math.max(0, Math.floor((now - d) / 1000));

  const intervals = {
    en: [
      { label: "year", seconds: 31536000, plural: "years" },
      { label: "month", seconds: 2592000, plural: "months" },
      { label: "week", seconds: 604800, plural: "weeks" },
      { label: "day", seconds: 86400, plural: "days" },
      { label: "hour", seconds: 3600, plural: "hours" },
      { label: "minute", seconds: 60, plural: "minutes" },
      { label: "second", seconds: 1, plural: "seconds" },
    ],
    es: [
      { label: "año", seconds: 31536000, plural: "años" },
      { label: "mes", seconds: 2592000, plural: "meses" },
      { label: "semana", seconds: 604800, plural: "semanas" },
      { label: "día", seconds: 86400, plural: "días" },
      { label: "hora", seconds: 3600, plural: "horas" },
      { label: "minuto", seconds: 60, plural: "minutos" },
      { label: "segundo", seconds: 1, plural: "segundos" },
    ],
  };

  const lang = intervals[locale] || intervals.en;
  for (const interval of lang) {
    const count = Math.floor(diff / interval.seconds);
    if (count >= 1) {
      const label = count > 1 ? interval.plural : interval.label;
      if (locale === "es") return `hace ${count} ${label}`;
      return `${count} ${label} ago`;
    }
  }
  return locale === "es" ? "ahora mismo" : "just now";
};

// ========== WAIT ==========

/**
 * Returns a promise that resolves after `ms` milliseconds.
 * @param {number} ms - Milliseconds to wait.
 * @returns {Promise<void>}
 */
export const waitFor = (ms) => {
  const delay = Number(resolveReactive(ms));
  return new Promise((resolve) =>
    setTimeout(resolve, Number.isFinite(delay) && delay > 0 ? delay : 0),
  );
};

/** Alias for {@link waitFor}. */
export const wait = waitFor;

/** Alias for {@link waitFor}. */
export const sleep = waitFor;

/**
 * Polls `condition` every `interval` ms until it returns truthy or `timeout` ms elapse.
 *
 * @param {Function} condition - Zero-argument predicate to evaluate each interval.
 * @param {number} [timeout] - Maximum wait time in ms (default: 30 seconds).
 * @param {number} [interval] - Polling interval in ms (default: 1 second).
 * @returns {Promise<true>} Resolves `true` when the condition is met.
 * @throws {Error} Throws if the timeout is reached before the condition is satisfied.
 */
export const waitUntil = async(
  conditionInput,
  timeout = seconds(30),
  interval = seconds(1),
) => {
  const condition = resolveReactive(conditionInput);
  if (typeof condition !== "function") {
    throw new TypeError("waitUntil: condition must be a function");
  }
  const limit = Number(resolveReactive(timeout));
  const every = Number(resolveReactive(interval));
  const startTime = now();
  // The predicate is always evaluated at least once: with a zero (or
  // invalid) timeout the old loop guard threw without ever asking, so a
  // condition already true still timed out.
  for (;;) {
    if (condition()) return true;
    const elapsed = now() - startTime;
    if (!Number.isFinite(limit) || elapsed >= limit) break;
    await waitFor(Number.isFinite(every) && every > 0 ? every : 0);
  }
  throw new Error(`Timeout waiting for condition after ${timeout}ms`);
};

/**
 * Polls the DOM for a CSS selector until the element appears or the timeout elapses.
 *
 * @param {string} selector - CSS selector to look for.
 * @param {number} [timeout] - Maximum wait time in ms (default: 10 seconds).
 * @param {number} [interval] - Polling interval in ms (default: 0.5 seconds).
 * @returns {Promise<Element>} Resolves with the found DOM element.
 * @throws {Error} Throws if the element is not found within the timeout.
 */
export const waitForElement = async(
  selectorInput,
  timeout = seconds(10),
  interval = seconds(0.5),
) => {
  const selector = resolveReactive(selectorInput);
  const limit = Number(resolveReactive(timeout));
  const every = Number(resolveReactive(interval));
  const startTime = now();
  // Asked at least once, for the same reason as waitUntil.
  for (;;) {
    const element = document.querySelector(selector);
    if (element) return element;
    const elapsed = now() - startTime;
    if (!Number.isFinite(limit) || elapsed >= limit) break;
    await waitFor(Number.isFinite(every) && every > 0 ? every : 0);
  }
  throw new Error(`Element not found: ${selector}`);
};

// ========== TIMER ==========

/**
 * Creates a named performance timer. Call `stop()` to log and retrieve the elapsed time,
 * or `elapsed()` to read it without logging.
 *
 * @param {string} label - Label printed with the elapsed time when `stop()` is called.
 * @returns {{ stop: Function, elapsed: Function }}
 *
 * @example
 * const t = timer("fetchUsers");
 * await fetchUsers();
 * t.stop(); // logs "⏱️ fetchUsers: 142ms"
 */
export const timer = (label) => {
  const start = now();
  return {
    stop: () => {
      const elapsed = now() - start;
      console.log(`⏱️ ${label}: ${elapsed}ms`);
      return elapsed;
    },
    elapsed: () => now() - start,
  };
};

// ========== INTERVAL ==========

/**
 * Calls `callback` repeatedly every `ms` milliseconds.
 * Returns the interval ID so it can be cancelled with `clearInterval`.
 *
 * @param {number} ms - Interval duration in milliseconds.
 * @param {Function} callback - Function to call on each tick.
 * @returns {number} Interval ID.
 */
export const every = (ms, callback) => setInterval(callback, resolveReactive(ms));

/**
 * Calls `callback` once per second.
 * @param {Function} callback - Function to call each second.
 * @returns {number} Interval ID.
 */
export const everySecond = (callback) => every(seconds(1), callback);

/**
 * Calls `callback` once per minute.
 * @param {Function} callback - Function to call each minute.
 * @returns {number} Interval ID.
 */
export const everyMinute = (callback) => every(minutes(1), callback);

/**
 * Calls `callback` once per hour.
 * @param {Function} callback - Function to call each hour.
 * @returns {number} Interval ID.
 */
export const everyHour = (callback) => every(hours(1), callback);

/**
 * Calls `callback` once per day.
 * @param {Function} callback - Function to call each day.
 * @returns {number} Interval ID.
 */
export const everyDay = (callback) => every(days(1), callback);

// ========== EXPORT ==========
export default {
  // Units
  seconds,
  minutes,
  hours,
  days,
  weeks,
  months,
  years,

  // Current
  now,
  today,
  yesterday,
  tomorrow,

  // Info
  dayOfWeek,
  monthName,
  isToday,
  isYesterday,
  isTomorrow,
  isWeekend,
  isLeapYear,

  // Format
  formatDate,
  formatDateLong,
  formatDateShort,
  formatTime,
  formatTimeAmPm,

  // Parse
  parseDate,

  // Diff
  dateDiff,

  // Manipulate
  addDays,
  addHours,
  addMinutes,
  addSeconds,
  subtractDays,
  subtractHours,
  subtractMinutes,
  subtractSeconds,

  // Relative
  timeAgo,
  relativeTime,
  timeAgoLocale,

  // Wait
  waitFor,
  wait,
  sleep,
  waitUntil,
  waitForElement,

  // Timer & Interval
  timer,
  every,
  everySecond,
  everyMinute,
  everyHour,
  everyDay,
};

// ========== DATE RANGES ==========

/**
 * The first instant of the period `date` belongs to.
 * @param {Date|number|string} date - Any value accepted by `new Date()`.
 * @param {"year"|"month"|"week"|"day"|"hour"|"minute"|"second"} [unit="day"]
 * @returns {Date} A new date (the input is never mutated).
 */
export const startOf = (date, unit = "day") => {
  const d = toDate(date);
  if (!isValidDate(d)) return d;
  const out = new Date(d.getTime());
  switch (unit) {
    case "year":
      out.setMonth(0, 1);
      out.setHours(0, 0, 0, 0);
      break;
    case "month":
      out.setDate(1);
      out.setHours(0, 0, 0, 0);
      break;
    case "week":
      out.setDate(out.getDate() - out.getDay());
      out.setHours(0, 0, 0, 0);
      break;
    case "day":
      out.setHours(0, 0, 0, 0);
      break;
    case "hour":
      out.setMinutes(0, 0, 0);
      break;
    case "minute":
      out.setSeconds(0, 0);
      break;
    default:
      out.setMilliseconds(0);
      break;
  }
  return out;
};

/**
 * The last instant of the period `date` belongs to (the next start minus 1 ms).
 * @param {Date|number|string} date
 * @param {"year"|"month"|"week"|"day"|"hour"|"minute"|"second"} [unit="day"]
 * @returns {Date}
 */
export const endOf = (date, unit = "day") => {
  const out = startOf(date, unit);
  if (!isValidDate(out)) return out;
  switch (unit) {
    case "year": out.setFullYear(out.getFullYear() + 1); break;
    case "month": out.setMonth(out.getMonth() + 1); break;
    case "week": out.setDate(out.getDate() + 7); break;
    case "day": out.setDate(out.getDate() + 1); break;
    case "hour": out.setHours(out.getHours() + 1); break;
    case "minute": out.setMinutes(out.getMinutes() + 1); break;
    default: out.setSeconds(out.getSeconds() + 1); break;
  }
  out.setMilliseconds(out.getMilliseconds() - 1);
  return out;
};

/**
 * How long one date is after another, in the unit asked.
 * @param {Date|number|string} from
 * @param {Date|number|string} to
 * @param {"milliseconds"|"seconds"|"minutes"|"hours"|"days"|"weeks"} [unit="milliseconds"]
 * @returns {number} The exact quotient (negative when `to` is earlier).
 */
export const durationBetween = (from, to, unit = "milliseconds") => {
  const a = toDate(from);
  const b = toDate(to);
  if (!isValidDate(a) || !isValidDate(b)) return NaN;
  const sizes = {
    milliseconds: 1,
    seconds: 1000,
    minutes: 60000,
    hours: 3600000,
    days: 86400000,
    weeks: 604800000,
  };
  return (b.getTime() - a.getTime()) / (sizes[unit] ?? 1);
};