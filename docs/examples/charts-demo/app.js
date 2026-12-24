/**
 * Live gallery of the FletBox chart family: Chart (bar/line/area/step/scatter/
 * candle), CircularChart, Sparkline, MiniBars, Gauge, RadarChart, FunnelChart,
 * Heatmap, Rings, Waveform and CircularBar.
 *
 * Run it from the framework root:
 *
 *   npm run dev
 *   open http://localhost:8000/docs/examples/charts-demo/
 */
import {
  runApp,
  Container,
  Row,
  Column,
  Card,
  Text,
  Button,
  Sparkline,
  MiniBars,
  Gauge,
  Chart,
  CircularChart,
  RadarChart,
  FunnelChart,
  Heatmap,
  Rings,
  Waveform,
  CircularBar,
  colors,
} from "../../../src/index.js";

const visits = [120, 132, 128, 150, 143, 171, 165, 180, 172, 190];
const sales = [12, 18, 9, 24, 15, 21];
const load = [3, 5, 8, 6, 11, 9, 14, 12];
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const rent = [8.2, 8.9, 8.4, 9.6, 9.1, 10.4, 10.1, 11.2, 10.8, 11.9, 11.4, 12.0];
const costs = [3.1, 2.8, 3.4, 3.0, 3.6, 3.2, 3.8, 3.5, 4.0, 3.7, 4.2, 3.9];

const KpiCard = ({ title, value, note, chart }) =>
  Card({
    flex: 1,
    minWidth: 220,
    boxSizing: "border-box",
    padding: 16,
    borderRadius: 16,
    bgColor: colors.card,
    border: `1px solid ${colors.border}`,
    shadow: "0 1px 2px rgba(0,0,0,.04), 0 12px 28px -22px rgba(0,0,0,.28)",
    child: Column({
      gap: 10,
      children: [
        Text({ text: title, size: 13, color: colors.textSecondary, weight: 600 }),
        Text({ text: value, size: 28, weight: 700, color: colors.text }),
        chart,
        Text({ text: note, size: 12, color: colors.textSecondary }),
      ],
    }),
  });

const Panel = ({ title, subtitle, children, flex = 1, minWidth = 220 }) =>
  Card({
    flex,
    minWidth,
    boxSizing: "border-box",
    padding: 16,
    borderRadius: 16,
    bgColor: colors.card,
    border: `1px solid ${colors.border}`,
    shadow: "0 1px 2px rgba(0,0,0,.04), 0 12px 28px -22px rgba(0,0,0,.28)",
    child: Column({
      gap: 12,
      children: [
        Column({
          gap: 2,
          children: [
            Text({ text: title, size: 15, weight: 700, color: colors.text }),
            subtitle ? Text({ text: subtitle, size: 12, color: colors.textSecondary }) : null,
          ],
        }),
        children,
      ],
    }),
  });

const App = () => {
  const gauge = Gauge({
    value: 62,
    size: 110,
    thickness: 9,
    suffix: "%",
    label: "CPU",
    showMinMax: true,
  });
  const refresh = Button({
    text: "Refresh data",
    variant: "tonal",
    iconLeft: "refresh",
    onPress: () => {
      const next = Math.round(Math.random() * 100);
      gauge.update({ value: next });
    },
  });

  return Container({
    width: "100%",
    minHeight: "100vh",
    padding: { xs: 16, md: 32 },
    bgColor: colors.background,
    child: Column({
      gap: 20,
      width: "100%",
      maxWidth: 1200,
      marginLeft: "auto",
      marginRight: "auto",
      children: [
        Column({
          gap: 4,
          children: [
            Text({ text: "FletBox charts", size: { xs: 24, md: 30 }, weight: 700, color: colors.text }),
            Text({
              text: "Every chart design in the framework family, responsive by default.",
              size: 14,
              color: colors.textSecondary,
            }),
          ],
        }),
        Row({
          gap: 16,
          flexWrap: "wrap",
          alignItems: "stretch",
          children: [
            KpiCard({
              title: "Visits / day",
              value: "190",
              note: "+12% vs yesterday",
              chart: Sparkline({
                data: visits,
                width: "100%",
                height: 44,
                smooth: true,
                fillColor: colors.primaryBg,
                showLast: true,
                label: "Visits per day",
              }),
            }),
            KpiCard({
              title: "Sales / week",
              value: "21",
              note: "Peak on Thursday",
              chart: MiniBars({
                data: sales,
                width: "100%",
                height: 44,
                gap: 4,
                radius: 3,
                color: colors.chart1,
                highlightColor: colors.chart3,
                label: "Sales per week",
              }),
            }),
            KpiCard({
              title: "Server load",
              value: "62%",
              note: "Cluster status",
              chart: gauge,
            }),
          ],
        }),
        Panel({
          title: "Cash flow",
          subtitle: "Rent in and costs out, in thousands",
          children: Chart({
            type: "line",
            width: "100%",
            height: 260,
            labels: months,
            data: rent,
            series: [
              {
                label: "Rent",
                data: rent,
                smooth: true,
                lineWidth: 2.5,
                areaGradient: true,
              },
              {
                label: "Costs",
                data: costs,
                color: colors.textSecondary,
                smooth: true,
                lineDash: [5, 4],
              },
            ],
            showLegend: true,
            label: "Rent and costs by month",
          }),
        }),
        Row({
          gap: 16,
          flexWrap: "wrap",
          alignItems: "stretch",
          children: [
            Panel({
              title: "Scatter",
              subtitle: "type: scatter with click callbacks",
              children: Chart({
                type: "scatter",
                width: "100%",
                height: 190,
                data: sales,
                labels: months.slice(0, sales.length),
                color: colors.chart2,
                onPointClick: (point) => console.log("clicked", point.label, point.value),
              }),
            }),
            Panel({
              title: "Step",
              subtitle: "type: step",
              children: Chart({
                type: "step",
                width: "100%",
                height: 190,
                data: load,
                labels: months.slice(0, load.length),
                lineColor: colors.chart4,
              }),
            }),
          ],
        }),
        Row({
          gap: 16,
          flexWrap: "wrap",
          alignItems: "stretch",
          children: [
            Panel({
              title: "Traffic",
              subtitle: "CircularChart with legend",
              children: CircularChart({
                data: [
                  { label: "Direct", value: 42 },
                  { label: "Search", value: 33 },
                  { label: "Social", value: 25 },
                ],
                showLegend: true,
                showLabels: false,
                animate: false,
              }),
            }),
            Panel({
              title: "Team profile",
              subtitle: "RadarChart",
              minWidth: 240,
              children: RadarChart({
                data: [
                  { label: "Design", value: 82 },
                  { label: "Code", value: 64 },
                  { label: "Data", value: 71 },
                  { label: "Writing", value: 90 },
                  { label: "Audio", value: 45 },
                ],
                fillOpacity: 0.24,
                strokeWidth: 2.5,
              }),
            }),
            Panel({
              title: "Activity",
              subtitle: "Heatmap with click handler",
              minWidth: 240,
              children: Heatmap({
                data: { "2026-12-01": 3, "2026-12-05": 5, "2026-12-12": 2, "2026-12-18": 4 },
                endDate: "2026-12-23",
                weeks: 12,
                onSelect: (day) => console.log("day", day.date, day.value),
              }),
            }),
          ],
        }),
        Row({
          gap: 16,
          flexWrap: "wrap",
          alignItems: "stretch",
          children: [
            Panel({
              title: "Funnel",
              subtitle: "FunnelChart",
              children: FunnelChart({
                data: [
                  { label: "Visited", value: 1000 },
                  { label: "Signup", value: 640 },
                  { label: "Paid", value: 180 },
                ],
              }),
            }),
            Panel({
              title: "Activity rings",
              subtitle: "Rings",
              children: Rings({
                data: [
                  { value: 70, label: "Move" },
                  { value: 45, label: "Exercise" },
                  { value: 90, label: "Stand" },
                ],
              }),
            }),
            Panel({
              title: "Battery",
              subtitle: "CircularBar",
              children: Row({
                justifyContent: "center",
                children: [CircularBar({ value: 64, label: "Battery", size: 140 })],
              }),
            }),
          ],
        }),
        Panel({
          title: "Audio",
          subtitle: "Waveform with seek",
          children: Waveform({
            peaks: visits.map((v) => v / 200),
            progress: 0.4,
            height: 64,
            onSeek: (fraction) => console.log("seek", fraction),
          }),
        }),
        Row({ justifyContent: "flex-end", children: [refresh] }),
      ],
    }),
  });
};

runApp(App);
