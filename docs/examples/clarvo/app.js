/**
 * Clarvo-style audience panel, rebuilt with FletBox.
 *
 * The rings are the `Rings` widget: one concentric arc per region, each on its
 * own radius, with the total in the middle. The legend beside it is ordinary
 * Text and Container widgets. Data is the made-up sample the original demo
 * shows; no code or asset from it is copied.
 *
 *   npm run dev
 *   open http://localhost:8000/docs/examples/clarvo/index.html
 */
import {
  runApp,
  Container,
  Row,
  Column,
  Text,
  Card,
  Rings,
  useState,
} from "../../../src/index.js";

const PAPER = "#f2f0ea";
const INK = "#1d2521";
const MUTED = "#6d756e";
const LINE = "#1d252114";

const REGIONS = [
  { label: "North America", share: 55, viewers: "45.7K", color: "#2f7d78" },
  { label: "Europe", share: 34, viewers: "28.3K", color: "#e8a33d" },
  { label: "Oceania", share: 8, viewers: "6,654", color: "#7c5cbf" },
  { label: "Elsewhere", share: 3, viewers: "2,495", color: "#c95b5b" },
];

const LegendRow = (region) =>
  Row({
    gap: 10,
    alignItems: "center",
    padding: "6px 0",
    borderBottom: `1px solid ${LINE}`,
    children: [
      Container({ width: 9, height: 9, borderRadius: 999, backgroundColor: region.color, flexShrink: 0 }),
      Column({
        flex: 1,
        gap: 0,
        children: [
          Text({ text: region.label, size: 13, weight: 600, color: INK }),
          Text({ text: `${region.viewers} viewers`, size: 11, color: MUTED }),
        ],
      }),
      Text({ text: `${region.share}%`, size: 13.5, weight: 700, color: INK }),
    ],
  });

const AudiencePanel = () => {
  const [explodedState, setExploded] = useState("clarvo-exploded", false);
  const exploded = explodedState();
  const total = REGIONS.reduce((sum, region) => sum + region.share, 0);

  return Card({
    width: "min(560px, 100%)",
    padding: 22,
    borderRadius: 18,
    bgColor: "#ffffff",
    border: `1px solid ${LINE}`,
    shadow: "0 18px 40px -26px #1d252140",
    child: Column({
      gap: 16,
      children: [
        Row({
          justifyContent: "space-between",
          alignItems: "center",
          children: [
            Column({
              gap: 1,
              children: [
                Text({ text: "Regions", size: 17, weight: 700, color: INK }),
                Text({ text: "Share of daily viewers", size: 11.5, color: MUTED }),
              ],
            }),
            Text({
              text: exploded ? "Hide detail" : "Show detail",
              size: 11.5,
              weight: 600,
              color: INK,
              cursor: "pointer",
              onPress: () => setExploded(!exploded),
            }),
          ],
        }),
        Row({
          gap: 26,
          alignItems: "center",
          flexWrap: "wrap",
          children: [
            Rings({
              data: REGIONS.map((region) => ({
                value: region.share,
                label: region.label,
                color: region.color,
              })),
              max: 100,
              size: 190,
              thickness: 12,
              gap: 6,
              rounded: true,
              trackColor: "#ecebe4",
              centerContent: Column({
                alignItems: "center",
                gap: 0,
                children: [
                  Text({ text: "45.7K", size: 24, weight: 700, color: INK }),
                  Text({ text: "daily", size: 10.5, color: MUTED }),
                ],
              }),
              label: "Viewers by region",
            }),
            Column({
              flex: 1,
              minWidth: 210,
              gap: 0,
              children: REGIONS.map(LegendRow),
            }),
          ],
        }),
        exploded
          ? Column({
              gap : 6,
              padding: 12,
              borderRadius: 12,
              backgroundColor: "#f6f5f0",
              children: REGIONS.map((region) =>
                Row({
                  justifyContent: "space-between",
                  children: [
                    Text({ text: region.label, size: 12, color: MUTED }),
                    Text({
                      text: `${Math.round((region.share / total) * 100)}% of rings`,
                      size: 12,
                      weight: 600,
                      color: INK,
                    }),
                  ],
                }),
              ),
            })
          : Container({ height: 0 }),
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
    child: AudiencePanel(),
  });

runApp(App);
