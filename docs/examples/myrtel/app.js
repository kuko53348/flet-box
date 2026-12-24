/**
 * Myrtel-style landlord dashboard, rebuilt with FletBox.
 *
 * The original template is a React app sold on Code and Chill; this is a
 * from-scratch reconstruction of its patterns with FletBox widgets and made-up
 * sample data. No code or asset from it is copied.
 *
 * Run from the framework root:
 *   npm run dev
 *   open http://localhost:8000/examples/myrtel/index.html
 */
import {
  runApp,
  Container,
  Row,
  Column,
  Text,
  Card,
  Button,
  Icon,
  Avatar,
  Chip,
  Switch,
  ProgressBar,
  DataTable,
  ListView,
  Chart,
  Sparkline,
  MiniBars,
  Gauge,
  Input,
  Modal,
  NavigationRail,
  Scaffold,
  useState,
  getTheme,
  ThemeToggle,
} from "../../../src/index.js";

// The template's palette: warm paper in light, near-black green in dark, and
// one forest accent. Rebuilt from its CSS tokens, not copied.
const LIGHT = {
  bg: "#e9e7e1", card: "#fefefc", card2: "#f3f2ee", ink: "#1e1f1e",
  ink2: "#3a3c38", muted: "#64675f", line: "#1e1f1e14", accent: "#557559",
  accentSoft: "#5575591f", accentInk: "#ffffff", good: "#2b7a45",
  bad: "#c43a31", warn: "#93570a",
  shadow: "0 1px 2px #28261e0a, 0 14px 34px -22px #28261e38",
};
const DARK = {
  bg: "#111311", card: "#1b1e1b", card2: "#232723", ink: "#eeefe9",
  ink2: "#cfd2c8", muted: "#a3a89c", line: "#ecf0e814", accent: "#8fb397",
  accentSoft: "#8fb3972e", accentInk: "#111311", good: "#6fbf8a",
  bad: "#e07b74", warn: "#d9a04a",
  shadow: "0 1px 2px #0000004d, 0 14px 34px -18px #000c",
};
const tokens = () => (getTheme() === "dark" ? DARK : LIGHT);

// The framework components (Input selection highlight, focus ring) read the
// theme's CSS tokens; the example's green accent is the theme color here.
const applyExampleTheme = (t) => {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--color-primary", t.accent);
  root.style.setProperty("--color-onPrimary", t.accentInk);
  root.style.setProperty("--color-primaryBg", t.accentSoft);
  root.style.setProperty("--color-focusRing", t.accent);
};

const NAV = [
  { id: "overview", label: "Overview", icon: "space_dashboard" },
  { id: "homes", label: "Homes", icon: "home_work" },
  { id: "tenants", label: "Tenants", icon: "groups" },
  { id: "money", label: "Money", icon: "payments" },
  { id: "calendar", label: "Calendar", icon: "calendar_month" },
  { id: "maintenance", label: "Maintenance", icon: "build" },
  { id: "settings", label: "Settings", icon: "settings" },
];

const HOMES = [
  { name: "Casa Aurora", address: "12 Maple St · Unit A", rent: "$1,250", tenant: "María López", status: "Occupied" },
  { name: "Villa Verde", address: "8 Oak Ave", rent: "$1,480", tenant: "Diego Ramírez", status: "Occupied" },
  { name: "Loft Sol", address: "204 Pine Rd", rent: "$980", tenant: "Vacant", status: "Vacant" },
  { name: "Casa Brisa", address: "77 Cedar Ln", rent: "$1,320", tenant: "Ana Torres", status: "Occupied" },
];
const PAYMENTS = [
  { tenant: "María López", home: "Casa Aurora", amount: "$1,250", due: "Dec 01", status: "Paid" },
  { tenant: "Diego Ramírez", home: "Villa Verde", amount: "$1,480", due: "Dec 01", status: "Paid" },
  { tenant: "Ana Torres", home: "Casa Brisa", amount: "$1,320", due: "Dec 03", status: "Pending" },
  { tenant: "Luis Méndez", home: "Loft Sol", amount: "$980", due: "Dec 05", status: "Late" },
];
const TENANTS = [
  { name: "María López", home: "Casa Aurora", rent: "$1,250", since: "2023" },
  { name: "Diego Ramírez", home: "Villa Verde", rent: "$1,480", since: "2022" },
  { name: "Ana Torres", home: "Casa Brisa", rent: "$1,320", since: "2024" },
  { name: "Luis Méndez", home: "Loft Sol", rent: "$980", since: "2025" },
];
const TICKETS = [
  { title: "Leaking kitchen tap", home: "Casa Aurora", priority: "High" },
  { title: "Repaint hallway", home: "Villa Verde", priority: "Low" },
  { title: "Broken heater", home: "Casa Brisa", priority: "High" },
  { title: "Garden cleanup", home: "Loft Sol", priority: "Medium" },
];
const BUDGETS = [
  { label: "Maintenance", spent: 320, total: 800 },
  { label: "Repairs fund", spent: 640, total: 1200 },
  { label: "Insurance", spent: 180, total: 180 },
];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const RENT_FLOW = [8.2, 8.9, 8.4, 9.6, 9.1, 10.4, 10.1, 11.2, 10.8, 11.9, 11.4, 12.0];
const COSTS = [3.1, 2.8, 3.4, 3.0, 3.6, 3.2, 3.8, 3.5, 4.0, 3.7, 4.2, 3.9];
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

/** The events of one day, invented: a month always has something going on. */
const eventsForDay = (day) => {
  const table = {
    1: [{ time: "09:00", title: "Rent due", home: "All homes", kind: "payment" }],
    5: [{ time: "11:30", title: "Inspection", home: "Casa Aurora", kind: "visit" }],
    9: [{ time: "16:00", title: "Heater repair", home: "Casa Brisa", kind: "repair" }],
    12: [{ time: "10:00", title: "Lease signing", home: "Loft Sol", kind: "lease" }],
    18: [{ time: "14:15", title: "Garden service", home: "Villa Verde", kind: "repair" }],
    20: [{ time: "09:30", title: "Rent reminder", home: "All homes", kind: "payment" }],
    24: [{ time: "12:00", title: "Tenant call", home: "Ana Torres", kind: "visit" }],
    28: [{ time: "08:00", title: "Payout", home: "3 homes", kind: "payment" }],
  };
  return table[day] || [];
};

const eventTone = (t, kind) =>
  kind === "payment" ? t.good : kind === "repair" ? t.warn : kind === "lease" ? t.accent : t.muted;

const dayKey = (year, month, day) =>
  `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

const calendarScreen = (t) => {
  const today = new Date();
  const [monthState, setMonthOffset] = useState("myrtel-cal-month", 0);
  const [dayState, setSelectedDay] = useState("myrtel-cal-day", today.getDate());
  const monthOffset = monthState();
  const selectedDay = dayState();
  const shown = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
  const year = shown.getFullYear();
  const month = shown.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Monday-first: getDay() is Sunday-first.
  const leading = (new Date(year, month, 1).getDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < leading; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);

  const isToday = (day) =>
    day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
  const selectedEvents = eventsForDay(selectedDay);

  const monthTotal = Array.from({ length: daysInMonth }, (_, i) => eventsForDay(i + 1).length)
    .reduce((a, b) => a + b, 0);

  const dayCell = (day) => {
    if (!day) {
      return Container({
        minHeight: 76,
        borderRadius: 10,
        backgroundColor: "transparent",
      });
    }
    const events = eventsForDay(day);
    const active = day === selectedDay;
    return Container({
      minHeight: 76,
      padding: 8,
      borderRadius: 10,
      cursor: "pointer",
      onPress: () => setSelectedDay(day),
      backgroundColor: active ? t.accentSoft : t.card,
      border: `1px solid ${active ? t.accent : t.line}`,
      child: Column({
        gap: 5,
        children: [
          Row({
            justifyContent: "space-between",
            alignItems: "center",
            children: [
              Text({
                text: String(day),
                size: 12.5,
                weight: active || isToday(day) ? 700 : 500,
                color: active ? t.accent : isToday(day) ? t.accent : t.ink2,
              }),
              isToday(day)
                ? Container({ width: 6, height: 6, borderRadius: 3, backgroundColor: t.accent })
                : Container({ width: 0, height: 0 }),
            ],
          }),
          ...events.slice(0, 2).map((event) =>
            Row({
              gap: 4,
              alignItems: "center",
              children: [
                Container({
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: eventTone(t, event.kind),
                  flexShrink: 0,
                }),
                Text({
                  text: event.title,
                  size: 9.5,
                  color: t.muted,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }),
              ],
            }),
          ),
        ],
      }),
    });
  };

  return Row({
    gap: 14,
    flexWrap: "wrap",
    alignItems: "flex-start",
    children: [
      Panel(t, {
        title: `${MONTHS_LONG[month]} ${year}`,
        subtitle: `${monthTotal} events`,
        flex: 2,
        minWidth: 240,
        action: Row({
          gap: 6,
          children: [
            Button({ text: "", icon: "chevron_left", variant: "outlined", size: "small", onPress: () => setMonthOffset(monthOffset - 1) }),
            Button({ text: "Today", variant: "outlined", size: "small", onPress: () => { setMonthOffset(0); setSelectedDay(today.getDate()); } }),
            Button({ text: "", icon: "chevron_right", variant: "outlined", size: "small", onPress: () => setMonthOffset(monthOffset + 1) }),
          ],
        }),
        child: Column({
          gap: 8,
          children: [
            Container({
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gap: 6,
              children: WEEKDAYS.map((name) =>
                Text({ text: name, size: 10.5, weight: 700, color: t.muted, textAlign: "center" }),
              ),
            }),
            Container({
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gap: 6,
              children: cells.map(dayCell),
            }),
          ],
        }),
      }),
      Panel(t, {
        title: `${MONTHS[month]} ${selectedDay}`,
        subtitle: "Agenda",
        flex: 1,
        minWidth: 300,
        action: Button({ text: "", icon: "add", variant: "outlined", size: "small", onPress: () => {} }),
        child: Column({
          gap: 10,
          children: selectedEvents.length
            ? selectedEvents.map((event) =>
                Row({
                  gap: 10,
                  alignItems: "flex-start",
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: t.card2,
                  children: [
                    Container({ width: 8, height: 8, marginTop: 5, borderRadius: 4, backgroundColor: eventTone(t, event.kind), flexShrink: 0 }),
                    Column({
                      gap: 2,
                      children: [
                        Text({ text: event.title, size: 13.5, weight: 600, color: t.ink }),
                        Text({ text: `${event.time} · ${event.home}`, size: 11.5, color: t.muted }),
                      ],
                    }),
                  ],
                }),
              )
            : [Text({ text: "Nothing scheduled. A quiet day.", size: 12.5, color: t.muted })],
        }),
      }),
    ],
  });
};

const COLLECTED = [7.2, 7.8, 7.5, 8.4, 8.1, 9.2, 8.9, 9.8];
const OUTSTANDING = [3.2, 2.8, 3.4, 2.6, 3.0, 2.2];

const statusTone = (t, status) =>
  status === "Paid" || status === "Occupied"
    ? { color: t.good, bg: `${t.good}1f` }
    : status === "Late"
      ? { color: t.bad, bg: `${t.bad}1a` }
      : status === "Vacant"
        ? { color: t.muted, bg: t.card2 }
        : { color: t.warn, bg: `${t.warn}26` };

const StatusChip = (t, status) => {
  const tone = statusTone(t, status);
  return Chip({
    label: status,
    size: 11,
    backgroundColor: tone.bg,
    color: tone.color,
    borderColor: "transparent",
  });
};

const Section = (t, title, subtitle, extra = []) =>
  Row({
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
    children: [
      Column({
        gap: 2,
        children: [
          Text({ text: title, size: 20, weight: 700, color: t.ink }),
          subtitle ? Text({ text: subtitle, size: 13, color: t.muted }) : null,
        ].filter(Boolean),
      }),
      Row({ gap: 8, children: extra }),
    ],
  });

const Kpi = (t, { label, value, delta, chart }) =>
  Card({
    flex: 1,
    minWidth: 220,
    padding: 16,
    borderRadius: 16,
    bgColor: t.card,
    border: `1px solid ${t.line}`,
    shadow: t.shadow,
    child: Column({
      gap: 8,
      children: [
        Row({
          justifyContent: "space-between",
          alignItems: "center",
          children: [
            Text({ text: label, size: 12.5, weight: 600, color: t.muted }),
            delta
              ? Chip({
                  label: delta,
                  size: 10,
                  backgroundColor: delta.startsWith("-") ? `${t.bad}1a` : `${t.good}1f`,
                  color: delta.startsWith("-") ? t.bad : t.good,
                  borderColor: "transparent",
                })
              : Container({ width: 0, height: 0 }),
          ],
        }),
        Text({ text: value, size: 26, weight: 700, color: t.ink }),
        chart,
      ],
    }),
  });

const Panel = (t, { title, subtitle, action, child, flex = 1, minWidth = 240 }) =>
  Card({
    flex,
    minWidth,
    padding: 16,
    borderRadius: 16,
    bgColor: t.card,
    border: `1px solid ${t.line}`,
    shadow: t.shadow,
    child: Column({
      gap: 12,
      children: [
        Section(t, title, subtitle, action ? [action] : []),
        child,
      ],
    }),
  });

const NavItem = (t, item, active, onPress) =>
  Container({
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "9px 12px",
    borderRadius: 10,
    cursor: "pointer",
    onPress,
    bgColor: active ? t.accentSoft : "transparent",
    child: Row({
      gap: 10,
      alignItems: "center",
      children: [
        Icon({ name: item.icon, size: 18, color: active ? t.accent : t.muted }),
        Text({
          text: item.label,
          size: 13.5,
          weight: active ? 700 : 500,
          color: active ? t.accent : t.muted,
        }),
      ],
    }),
  });

const BrandMark = (t) =>
  Container({
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: t.accent,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    child: Icon({ name: "home_work", size: 20, color: t.accentInk }),
  });

const BrandHeader = (t) =>
  Row({
    gap: 10,
    alignItems: "center",
    paddingLeft: 16,
    children: [
      BrandMark(t),
      Column({
        gap: 0,
        children: [
          Text({ text: "Myrtel", size: 16, weight: 700, color: t.ink }),
          Text({ text: "Rental manager", size: 11, color: t.muted }),
        ],
      }),
    ],
  });

const BrandCollapsed = (t) =>
  Row({
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    children: [BrandMark(t)],
  });

const Sidebar = (t, screen, go) =>
  NavigationRail({
    items: NAV.map(({ icon, label }) => ({ icon, label })),
    selectedIndex: Math.max(0, NAV.findIndex((item) => item.id === screen)),
    onSelect: (index) => go(NAV[index].id),
    label: "Pages",
    width: "100%",
    backgroundColor: t.card,
    borderRight: `1px solid ${t.line}`,
    activeColor: t.accent,
    activeBgColor: t.accentSoft,
    color: t.muted,
    footer: Container({
      padding: 12,
      borderRadius: 12,
      backgroundColor: t.card2,
      child: Column({
        gap: 6,
        children: [
          Text({ text: "Next payout", size: 11, color: t.muted }),
          Text({ text: "$3,480", size: 18, weight: 700, color: t.ink }),
          Text({ text: "Dec 15 · 3 homes", size: 11, color: t.muted }),
        ],
      }),
    }),
  });

const Topbar = (t, title, subtitle) =>
  Row({
    justifyContent: "space-between",
    alignItems: "center",
    padding: { xs: "12px 12px", md: "16px 24px" },
    gap: 16,
    flexWrap: "wrap",
    borderBottom: `1px solid ${t.line}`,
    backgroundColor: t.bg,
    children: [
      Column({
        gap: 2,
        children: [
          Text({ text: title, size: 22, weight: 700, color: t.ink }),
          Text({ text: subtitle, size: 12.5, color: t.muted }),
        ],
      }),
      Row({
        gap: 10,
        alignItems: "center",
        children: [
          Input({ placeholder: "Search homes, tenants…", size: "small", width: { xs: 140, sm: 220 } }),
          ThemeToggle({ size: 36 }),
          Avatar({ name: "M J", size: 34, bgColor: t.accent, textColor: t.accentInk }),
        ],
      }),
    ],
  });

const kpiRow = (t) =>
  Row({
    gap: 14,
    flexWrap: "wrap",
    children: [
      Kpi(t, {
        label: "Rent collected",
        value: "$9,800",
        delta: "+8.2%",
        chart: Sparkline({ data: COLLECTED, width: "100%", height: 38, smooth: true, fillColor: t.accentSoft, color: t.accent, label: "Rent collected" }),
      }),
      Kpi(t, {
        label: "Outstanding",
        value: "$2,200",
        delta: "-14%",
        chart: MiniBars({ data: OUTSTANDING, width: "100%", height: 38, gap: 4, radius: 3, color: t.accent, highlightColor: t.warn, label: "Outstanding rent" }),
      }),
      Kpi(t, {
        label: "Occupancy",
        value: "78%",
        chart: Gauge({ value: 78, size: 92, thickness: 8, color: t.accent, trackColor: t.card2, suffix: "%" }),
      }),
      Kpi(t, {
        label: "Net cash",
        value: "+$4,120",
        delta: "+12.4%",
        chart: Text({ text: "Rent in − upkeep out", size: 11.5, color: t.muted }),
      }),
    ],
  });

const cashFlow = (t) => {
  // The range is app state: the reactive value is read by calling it.
  const [rangeState, setRange] = useState("myrtel-cash-range", 12);
  const months = rangeState();
  const rent = RENT_FLOW.slice(- months);
  const costs = COSTS.slice(- months);
  const labels = MONTHS.slice(- months);

  const legendDot = (color) =>
    Container({ width: 8, height: 8, borderRadius: 4, backgroundColor: color, flexShrink: 0 });
  const legend = (label, color) =>
    Row({
      gap: 6,
      alignItems: "center",
      children: [legendDot(color), Text({ text: label, size: 11.5, color: t.muted })],
    });
  const rangeButton = (value) =>
    Container({
      padding: "5px 10px",
      borderRadius: 8,
      cursor: "pointer",
      onPress: () => setRange(value),
      backgroundColor: months === value ? t.accent : "transparent",
      child: Text({
        text: `${value} months`,
        size: 11,
        weight: 600,
        color: months === value ? t.accentInk : t.muted,
      }),
    });

  return Panel(t, {
    title: "Cash flow",
    subtitle: "Rent in and costs out per month, in thousands",
    action: Row({
      gap: 8,
      alignItems: "center",
      children: [
        legend("Rent in", t.accent),
        legend("Costs", t.warn),
        Container({
          display: "flex",
          gap: 2,
          padding: 2,
          borderRadius: 10,
          backgroundColor: t.card2,
          children: [rangeButton(6), rangeButton(12)],
        }),
      ],
    }),
    child: Column({
      gap: 10,
      children: [
        Chart({
          type: "area",
          data: rent,
          labels,
          width: "100%",
          height: 170,
          lineColor: t.accent,
          areaColor: t.accent,
          smooth: true,
          areaGradient: true,
          areaGradientColors: [t.accent, t.card],
          showGrid: true,
          showLabels: true,
          bgColor: "transparent",
        }),
        Chart({
          type: "bar",
          data: costs,
          labels,
          width: "100%",
          height: 110,
          barColor: t.warn,
          showGrid: false,
          showLabels: false,
          bgColor: "transparent",
        }),
      ],
    }),
  });
};

const paymentsPanel = (t, openPayment) =>
  Panel(t, {
    title: "Payments",
    subtitle: "December rent",
    flex: 2,
    minWidth: 420,
    action: Button({ text: "Record payment", size: "small", variant: "filled", bgColor: t.accent, onPress: openPayment }),
    child: DataTable({
      columns: [
        { key: "tenant", label: "Tenant" },
        { key: "home", label: "Home" },
        { key: "amount", label: "Amount" },
        { key: "due", label: "Due" },
        { key: "status", label: "Status" },
      ],
      rows: PAYMENTS,
      striped: true,
      hoverable: true,
      headerBgColor: t.card2,
      headerTextColor: t.muted,
      rowTextColor: t.ink2,
      stripedRowBgColor: t.card2,
      borderColor: t.line,
      rowFontSize: 12.5,
      headerFontSize: 11.5,
    }),
  });

const budgetsPanel = (t) =>
  Panel(t, {
    title: "Budgets",
    subtitle: "Spent against the fund",
    flex: 1,
    minWidth: 280,
    child: Column({
      gap: 14,
      children: BUDGETS.map((budget) => {
        const share = Math.round((budget.spent / budget.total) * 100);
        return Column({
          gap: 6,
          children: [
            Row({
              justifyContent: "space-between",
              children: [
                Text({ text: budget.label, size: 12.5, weight: 600, color: t.ink2 }),
                Text({ text: `${share}%`, size: 12, color: share > 90 ? t.bad : t.muted }),
              ],
            }),
            ProgressBar({
              value: share,
              height: 8,
              color: share > 90 ? t.bad : t.accent,
              backgroundColor: t.card2,
              borderRadius: 6,
            }),
          ],
        });
      }),
    }),
  });

const homesGrid = (t) =>
  Row({
    gap: 14,
    flexWrap: "wrap",
    children: HOMES.map((home) =>
      Card({
        flex: 1,
        minWidth: 240,
        padding: 0,
        borderRadius: 16,
        bgColor: t.card,
        border: `1px solid ${t.line}`,
        shadow: t.shadow,
        overflow: "hidden",
        child: Column({
          gap: 0,
          children: [
            Container({
              height: 86,
              gradient: "linear-gradient(135deg, #557559, #8fb397)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              child: Icon({ name: "home", size: 40, color: "#ffffff" }),
            }),
            Column({
              padding: 14,
              gap: 6,
              children: [
                Row({
                  justifyContent: "space-between",
                  alignItems: "center",
                  children: [
                    Text({ text: home.name, size: 15, weight: 700, color: t.ink }),
                    StatusChip(t, home.status),
                  ],
                }),
                Text({ text: home.address, size: 12, color: t.muted }),
                Row({
                  justifyContent: "space-between",
                  children: [
                    Text({ text: home.tenant, size: 12.5, color: t.ink2 }),
                    Text({ text: home.rent, size: 14, weight: 700, color: t.ink }),
                  ],
                }),
              ],
            }),
          ],
        }),
      }),
    ),
  });

const tenantsPanel = (t) =>
  Panel(t, {
    title: "Tenants",
    subtitle: "Everyone with a lease",
    child: ListView({
      data: TENANTS,
      renderItem: (tenant) =>
        Row({
          gap: 12,
          alignItems: "center",
          padding: "10px 4px",
          borderBottom: `1px solid ${t.line}`,
          children: [
            Avatar({ name: tenant.name, size: 36, bgColor: t.accentSoft, textColor: t.accent }),
            Column({
              flex: 1,
              gap: 1,
              children: [
                Text({ text: tenant.name, size: 13.5, weight: 600, color: t.ink }),
                Text({ text: `${tenant.home} · since ${tenant.since}`, size: 11.5, color: t.muted }),
              ],
            }),
            Text({ text: tenant.rent, size: 13.5, weight: 700, color: t.ink }),
          ],
        }),
    }),
  });

const maintenancePanel = (t) =>
  Panel(t, {
    title: "Maintenance",
    subtitle: "Open tickets",
    child: Column({
      gap: 10,
      children: TICKETS.map((ticket) => {
        const tone = ticket.priority === "High" ? t.bad : ticket.priority === "Medium" ? t.warn : t.muted;
        return Row({
          gap: 12,
          alignItems: "center",
          padding: 12,
          borderRadius: 12,
          bgColor: t.card2,
          children: [
            Icon({ name: "build", size: 18, color: tone }),
            Column({
              flex: 1,
              gap: 1,
              children: [
                Text({ text: ticket.title, size: 13.5, weight: 600, color: t.ink }),
                Text({ text: ticket.home, size: 11.5, color: t.muted }),
              ],
            }),
            Chip({ label: ticket.priority, size: 10, backgroundColor: `${tone}1f`, color: tone, borderColor: "transparent" }),
          ],
        });
      }),
    }),
  });

const settingsPanel = (t) =>
  Panel(t, {
    title: "Settings",
    subtitle: "How Myrtel talks to you",
    child: Column({
      gap: 4,
      children: ["Email rent reminders", "Automatic receipts", "Maintenance alerts"].map((label, index) =>
        Row({
          justifyContent: "space-between",
          alignItems: "center",
          padding: "10px 2px",
          borderBottom: index < 2 ? `1px solid ${t.line}` : "none",
          children: [
            Text({ text: label, size: 13.5, color: t.ink2 }),
            Switch({ value: index !== 2, onToggle: () => {} }),
          ],
        }),
      ),
    }),
  });

const App = () => {
  const t = tokens();
  applyExampleTheme(t);
  // useState hands back a live reactive value (a function reading the store),
  // not the plain value: a switch or an arithmetic expression has to call it.
  const [screenState, setScreen] = useState("myrtel-screen", "money");
  const screen = screenState();
  const go = (id) => setScreen(id);

  const paymentModal = Modal({
    title: "Record a payment",
    ariaLabel: "Record a payment",
    content: Column({
      gap: 12,
      children: [
        Input({ label: "Tenant", placeholder: "María López" }),
        Input({ label: "Amount", placeholder: "1250", type: "number" }),
        Input({ label: "Date", type: "date" }),
      ],
    }),
    actions: [
      Button({ text: "Cancel", variant: "outlined", onPress: () => paymentModal.close() }),
      Button({ text: "Save", bgColor: t.accent, onPress: () => paymentModal.close() }),
    ],
  });

  const titles = {
    overview: ["Overview", "Your portfolio at a glance"],
    homes: ["Homes", "4 properties · 3 rented"],
    tenants: ["Tenants", "Leases and contacts"],
    money: ["Money", "Rent, payouts and what is left to collect"],
    calendar: ["Calendar", "Visits, payments and lease dates"],
    maintenance: ["Maintenance", "Open tickets by priority"],
    settings: ["Settings", "Preferences for this device"],
  };

  const content = (() => {
    switch (screen) {
      case "homes":
        return homesGrid(t);
      case "tenants":
        return tenantsPanel(t);
      case "calendar":
        return calendarScreen(t);
      case "maintenance":
        return maintenancePanel(t);
      case "settings":
        return settingsPanel(t);
      case "overview":
        return [kpiRow(t), cashFlow(t)];
      case "money":
      default:
        return [
          kpiRow(t),
          cashFlow(t),
          Row({
            gap: 14,
            flexWrap: "wrap",
            alignItems: "flex-start",
            children: [
              paymentsPanel(t, () => paymentModal.open()),
              budgetsPanel(t),
            ],
          }),
        ];
    }
  })();

  // Scaffold is adaptive: on a desktop the sidebar is the pinned dashboard rail;
  // below md it becomes a drawer and, since there is no bottom bar in this
  // example, a hamburger FAB opens it. Passing a bottomBar would switch that
  // opener to an AppBar hamburger instead.
  return Scaffold({
    leftNavBar: () => Sidebar(t, screen, go),
    leftNavBarHeader: BrandHeader(t),
    leftNavBarHeaderCollapsed: BrandCollapsed(t),
    appBar: Topbar(t, ...titles[screen]),
    body: Column({
      padding: { xs: 12, md: 24 },
      gap: 16,
      children: Array.isArray(content) ? content : [content],
    }),
    leftNavBarWidth: 232,
    backgroundColor: t.bg,
    color: t.ink,
  });
};

runApp(App);
