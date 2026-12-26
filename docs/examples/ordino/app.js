/**
 * Ordino-style "Orders per day" card, rebuilt with FletBox.
 *
 * The shell (card, header, summary, range switch, legend) is FletBox widgets,
 * and the two series are FletBox's own Chart: a smooth area for Placed and a
 * dashed line for Delivered, sharing one scale and one tooltip. The Chart
 * resolves named series, colors, lineWidth and lineDash without a hand-drawn
 * SVG.
 *
 *   npm run dev
 *   open http://localhost:8000/docs/examples/ordino/index.html
 */
import {
  runApp,
  Container,
  Row,
  Column,
  Text,
  Card,
  Chart,
  useState,
} from "../../../src/index.js";

// Ordino's look: teal, cream and navy.
const TEAL = "#2f7d78";
const NAVY = "#1d2b3a";
const MUTED = "#6b7580";
const CREAM = "#f3efe6";
const LINE = "#1d2b3a1a";

const PLACED = [12, 18, 15, 22, 19, 26, 24, 30, 27, 33, 29, 36, 31, 38, 34, 41, 37, 44, 39, 47, 42, 45, 48, 43, 50, 46, 52, 49, 54, 51];
const DELIVERED = [10, 15, 13, 19, 17, 22, 21, 26, 24, 29, 26, 31, 28, 33, 30, 36, 33, 39, 35, 41, 38, 40, 43, 39, 45, 41, 47, 44, 48, 46];

const Legend = (label, color) =>
  Row({
    gap: 6,
    alignItems: "center",
    children: [
      Container({ width: 8, height: 8, borderRadius: 4, backgroundColor: color }),
      Text({ text: label, size: 11.5, color: MUTED }),
    ],
  });

const OrdersChart = ({ placed, delivered }) =>
  Chart({
    type: "line",
    width: "100%",
    height: 170,
    labels: placed.map((_, index) => String(index + 1)),
    data: placed,
    series: [
      {
        label: "Placed",
        data: placed,
        color: TEAL,
        smooth: true,
        lineWidth: 2.5,
        areaGradient: true,
        areaGradientColors: [TEAL, "transparent"],
      },
      {
        label: "Delivered",
        data: delivered,
        color: NAVY,
        smooth: true,
        lineWidth: 2,
        lineDash: [5, 4],
      },
    ],
    showLegend: false,
    showGrid: true,
    showLabels: false,
    showValues: false,
    animated: true,
    axisColor: LINE,
    textColor: MUTED,
    yAxisColor: MUTED,
    padding: { top: 12, right: 10, bottom: 10, left: 42 },
    borderRadius: 0,
    bgColor: "transparent",
  });

const OrdersPerDay = () => {
  const [rangeState, setRange] = useState("ordino-range", 14);
  const range = rangeState();
  const placed = PLACED.slice(- range);
  const delivered = DELIVERED.slice(- range);
  const sum = (series) => series.reduce((total, value) => total + value, 0);

  const rangeButton = (days) =>
    Container({
      padding: "4px 10px",
      borderRadius: 8,
      cursor: "pointer",
      onPress: () => setRange(days),
      backgroundColor: range === days ? NAVY : "transparent",
      child: Text({
        text: `${days} d`,
        size: 11,
        weight: 600,
        color: range === days ? "#ffffff" : MUTED,
      }),
    });

  return Card({
    width: "min(640px, 100%)",
    padding: 20,
    borderRadius: 18,
    bgColor: "#ffffff",
    border: `1px solid ${LINE}`,
    shadow: "0 18px 40px -26px #1d2b3a40",
    child: Column({
      gap: 12,
      children: [
        Row({
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
          children: [
            Column({
              gap: 1,
              children: [
                Text({ text: "Order flow", size: 17, weight: 700, color: NAVY }),
                Text({
                  text: `${sum(placed)} placed · ${sum(delivered)} delivered`,
                  size: 11.5,
                  color: MUTED,
                }),
              ],
            }),
            Row({
              gap: 2,
              padding: 2,
              borderRadius: 10,
              backgroundColor: CREAM,
              children: [rangeButton(7), rangeButton(14), rangeButton(30)],
            }),
          ],
        }),
        Row({
          gap: 16,
          children: [Legend("Placed", TEAL), Legend("Delivered", NAVY)],
        }),
        OrdersChart({ placed, delivered }),
      ],
    }),
  });
};

const App = () =>
  Container({
    width: "100%",
    minHeight: "100vh",
    padding: 32,
    bgColor: CREAM,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    child: OrdersPerDay(),
  });

runApp(App);
