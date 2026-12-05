/**
 * Yolko-style "Task statistics" panel, rebuilt with FletBox.
 *
 * The original is a React template sold on Code and Chill; this is a
 * from-scratch reconstruction of its structure with FletBox widgets and made-up
 * sample data. Its shape was read from the live demo: a header with a range
 * select, a gauge with a result chip and an "All stats" link, and two
 * percentages (completed / still open). No code or asset is copied.
 *
 *   npm run dev
 *   open http://localhost:8000/docs/examples/yolko/index.html
 */
import {
  runApp,
  Container,
  Row,
  Column,
  Text,
  Card,
  Chip,
  Dropdown,
  Gauge,
  ProgressBar,
  useState,
} from "../../../src/index.js";

// Yolko's look: lemon and charcoal on warm paper.
const LEMON = "#e8e33f";
const CHARCOAL = "#20201d";
const MUTED = "#6b6a5f";
const PAPER = "#f6f3e4";
const LINE = "#20201d1a";

const RANGES = {
  all: { label: "All time", rate: 0.8, late: 6, days: 120 },
  "30": { label: "Last 30 days", rate: 0.64, late: 3, days: 30 },
  "7": { label: "This week", rate: 0.46, late: 1, days: 7 },
};

const TaskStats = () => {
  const [rangeState, setRange] = useState("yolko-range", "all");
  const range = rangeState();
  const data = RANGES[range] || RANGES.all;
  const pct = Math.round(data.rate * 100);
  const good = data.rate >= 0.7;

  return Card({
    width: "min(480px, 100%)",
    padding: 20,
    borderRadius: 18,
    bgColor: "#ffffff",
    border: `1px solid ${LINE}`,
    shadow: "0 18px 40px -26px #20201d40",
    child: Column({
      gap: 14,
      children: [
        // chead: the title and the range select.
        Row({
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          children: [
            Text({ text: "Task statistics", size: 17, weight: 700, color: CHARCOAL }),
            Dropdown({
              options: [
                { label: "All time", value: "all" },
                { label: "Last 30 days", value: "30" },
                { label: "This week", value: "7" },
              ],
              value: range,
              onPress: (value) => setRange(value),
              size: "small",
              width: 150,
            }),
          ],
        }),
        // gaugebox: the dial, the result chip and the way out to the full stats.
        Row({
          gap: 18,
          alignItems: "center",
          children: [
            Gauge({
              value: pct,
              size: 128,
              thickness: 11,
              color: CHARCOAL,
              trackColor: "#eceadf",
              showValue: false,
            }),
            Column({
              gap: 8,
              alignItems: "flex-start",
              children: [
                Chip({
                  label: good ? "Great result" : "Keep going",
                  icon: good ? "auto_awesome" : "bolt",
                  backgroundColor: LEMON,
                  color: CHARCOAL,
                  borderColor: "transparent",
                  size: 11,
                }),
                Text({
                  text: "All stats →",
                  size: 12,
                  weight: 600,
                  color: CHARCOAL,
                  cursor: "pointer",
                  onPress: () => {},
                }),
                Text({
                  text: `${pct}% of tasks completed · ${data.late} late`,
                  size: 11,
                  color: MUTED,
                }),
              ],
            }),
          ],
        }),
        ProgressBar({
          value: pct,
          height: 7,
          color: LEMON,
          backgroundColor: "#f0eee1",
          borderRadius: 4,
        }),
        // stat3__nums: the two numbers the panel exists to show.
        Row({
          gap: 28,
          children: [
            Column({
              gap: 0,
              children: [
                Row({
                  gap: 1,
                  alignItems: "flex-end",
                  children: [
                    Text({ text: String(pct), size: 30, weight: 700, color: CHARCOAL }),
                    Text({ text: "%", size: 14, weight: 700, color: CHARCOAL, marginBottom: 3 }),
                  ],
                }),
                Text({ text: "Completed tasks", size: 11, color: MUTED }),
              ],
            }),
            Column({
              gap: 0,
              children: [
                Row({
                  gap: 1,
                  alignItems: "flex-end",
                  children: [
                    Text({ text: String(100 - pct), size: 30, weight: 700, color: CHARCOAL }),
                    Text({ text: "%", size: 14, weight: 700, color: CHARCOAL, marginBottom: 3 }),
                  ],
                }),
                Text({ text: "Still open", size: 11, color: MUTED }),
              ],
            }),
          ],
        }),
      ],
    }),
  });
};

const App = () =>
  Container({
    width: "100%",
    minHeight: "100vh",
    padding: 32,
    bgColor: PAPER,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    child: TaskStats(),
  });

runApp(App);
