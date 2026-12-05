/**
 * Mintora-style phone shell, rebuilt with FletBox.
 *
 * The point of this example is the upgraded BottomNavigation: the active plate
 * slides under the selected tab, items carry badges, and the bar keeps clear of
 * the iPhone home indicator. It is built once (no re-render) so the pill's CSS
 * transition is actually visible; the caption is updated directly from the
 * tab callback.
 *
 *   npm run dev
 *   open http://localhost:8000/docs/examples/mintora/index.html
 */
import {
  runApp,
  Container,
  Row,
  Column,
  Text,
  Card,
  Avatar,
  Chip,
  ProgressBar,
  BottomNavigation,
} from "../../../src/index.js";

// Mintora's palette: deep green ground, mint ink, one warm accent.
const GROUND = "#f0f3ee";
const CARD = "#ffffff";
const INK = "#10231c";
const MUTED = "#6d7a72";
const ACCENT = "#1f6b52";
const PILL = "#d9e8de";
const LINE = "#10231c14";

const SECTIONS = [
  { label: "Home", icon: "home", title: "Home", line: "Your day at a glance", route: "/home" },
  { label: "Accounts", icon: "account_balance_wallet", title: "Accounts", line: "Three balances, one view", route: "/accounts" },
  { label: "Activity", icon: "receipt_long", title: "Activity", line: "Everything that moved", route: "/activity", badge: 3 },
  { label: "Analytics", icon: "insights", title: "Analytics", line: "Where the money goes", route: "/analytics" },
  { label: "More", icon: "more_horiz", title: "More", line: "Settings, help and cards", route: null },
];

const RowItem = (name, detail, amount, tone) =>
  Row({
    gap: 10,
    alignItems: "center",
    padding: "10px 0",
    borderBottom: `1px solid ${LINE}`,
    children: [
      Avatar({ name, size: 34, bgColor: PILL, textColor: ACCENT }),
      Column({
        flex: 1,
        gap: 1,
        children: [
          Text({ text: name, size: 13, weight: 600, color: INK }),
          Text({ text: detail, size: 11, color: MUTED }),
        ],
      }),
      Text({ text: amount, size: 13, weight: 700, color: tone }),
    ],
  });

const App = () => {
  const title = Text({ text: SECTIONS[0].title, size: 26, weight: 700, color: INK });
  const line = Text({ text: SECTIONS[0].line, size: 13, color: MUTED });

  const screen = Container({
    flex: 1,
    padding: 20,
    overflowY: "auto",
    child: Column({
      gap: 14,
      children: [
        Column({ gap: 2, children: [title, line] }),
        Card({
          padding: 16,
          borderRadius: 16,
          bgColor: CARD,
          border: `1px solid ${LINE}`,
          child: Column({
            gap: 8,
            children: [
              Row({
                justifyContent: "space-between",
                alignItems: "center",
                children: [
                  Text({ text: "Total balance", size: 12, color: MUTED }),
                  Chip({ label: "+4.2%", size: 10, backgroundColor: PILL, color: ACCENT, borderColor: "transparent" }),
                ],
              }),
              Text({ text: "$28,430.00", size: 30, weight: 700, color: INK }),
              ProgressBar({ value: 68, height: 7, color: ACCENT, backgroundColor: PILL, borderRadius: 4 }),
              Text({ text: "$12,000 of the $18,000 goal", size: 11, color: MUTED }),
            ],
          }),
        }),
        Card({
          padding: "6px 16px",
          borderRadius: 16,
          bgColor: CARD,
          border: `1px solid ${LINE}`,
          child: Column({
            gap: 0,
            children: [
              RowItem("Payroll · Studio", "Today · recurring", "-$2,400", "#b4453a"),
              RowItem("Casa Aurora", "Yesterday · rent", "+$1,250", ACCENT),
              RowItem("Cloud invoice", "Dec 3 · subscriptions", "-$86", "#b4453a"),
            ],
          }),
        }),
      ],
    }),
  });

  const bar = BottomNavigation({
    items: SECTIONS.map((section) => ({
      icon: section.icon,
      label: section.label,
      route: section.route,
      badge: section.badge,
      onPress: () => {
        title.textContent = section.title;
        line.textContent = section.line;
      },
    })),
    useRouter: false,
    currentIndex: 0,
    indicator: true,
    safeArea: true,
    height: 64,
    margin: 10,
    marginBottom: 10,
    padding: 6,
    borderRadius: 22,
    backgroundColor: GROUND,
    selectedColor: ACCENT,
    unselectedColor: MUTED,
    shadow: "0 14px 30px -12px #00000073",
    onTabChange: () => {},
  });

  return Container({
    width: "100%",
    minHeight: "100vh",
    padding: 24,
    bgColor: "#e6e9e3",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    child: Container({
      width: "min(390px, 100%)",
      height: 720,
      maxHeight: "calc(100vh - 48px)",
      display: "flex",
      flexDirection: "column",
      bgColor: GROUND,
      borderRadius: 28,
      overflow: "hidden",
      border: `1px solid ${LINE}`,
      shadow: "0 30px 60px -30px #10231c59",
      child: [screen, bar],
    }),
  });
};

runApp(App);
