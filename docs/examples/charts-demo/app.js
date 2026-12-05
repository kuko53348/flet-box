/**
 * Live demo of the three chart widgets added for the template catalogue:
 * Sparkline, MiniBars and Gauge. Run it from the framework root:
 *
 *   npm run dev
 *   open http://localhost:8000/examples/charts-demo/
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
  animate,
  colors,
} from "../../../src/index.js";

const visits = [120, 132, 128, 150, 143, 171, 165, 180, 172, 190];
const sales = [12, 18, 9, 24, 15, 21];
const load = [3, 5, 8, 6, 11, 9, 14, 12];

const KpiCard = ({ title, value, note, chart }) =>
  Card({
    width: 260,
    padding: 18,
    borderRadius: 16,
    bgColor: colors.surface,
    border: `1px solid ${colors.border}`,
    shadow: "0 8px 24px rgba(0,0,0,.08)",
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

const App = () => {
  const spin = Gauge({ value: 62, size: 120, suffix: "%", label: "CPU" });
  const refresh = Button({
    text: "Actualizar",
    onPress: () => {
      spin.update({ value: Math.round(Math.random() * 100) });
      animate(spin, "opacity", 0.6, 1, 300);
    },
  });

  return Container({
    width: "100%",
    minHeight: "100vh",
    padding: 32,
    bgColor: colors.background,
    child: Column({
      gap: 24,
      children: [
        Text({ text: "Gráficas nuevas en FletBox", size: 26, weight: 700, color: colors.text }),
        Text({
          text: "Sparkline · MiniBars · Gauge — renderizadas con el framework real",
          size: 14,
          color: colors.textSecondary,
        }),
        Row({
          gap: 18,
          flexWrap: "wrap",
          children: [
            KpiCard({
              title: "Visitas / día",
              value: "190",
              note: "+12% frente a ayer",
              chart: Sparkline({
                data: visits,
                width: 220,
                height: 44,
                smooth: true,
                fillColor: colors.primaryBg,
                label: "Visitas por día",
              }),
            }),
            KpiCard({
              title: "Ventas / semana",
              value: "21",
              note: "Pico el jueves",
              chart: MiniBars({
                data: sales,
                width: 220,
                height: 44,
                gap: 4,
                radius: 3,
                highlightColor: colors.secondary,
                label: "Ventas por semana",
              }),
            }),
            KpiCard({
              title: "Carga del servidor",
              value: "62%",
              note: "Estado del cluster",
              chart: spin,
            }),
          ],
        }),
        Row({
          gap: 18,
          flexWrap: "wrap",
          children: [
            KpiCard({
              title: "Peticiones / hora",
              value: "14",
              note: "Máximo del día",
              chart: MiniBars({
                data: load,
                width: 220,
                height: 44,
                gap: 3,
                max: 16,
                label: "Peticiones por hora",
              }),
            }),
            KpiCard({
              title: "Latencia",
              value: "48 ms",
              note: "p95 estable",
              chart: Sparkline({
                data: [72, 65, 68, 55, 60, 52, 48],
                width: 220,
                height: 44,
                lineWidth: 3,
                color: colors.secondary,
                label: "Latencia p95",
              }),
            }),
          ],
        }),
        refresh,
      ],
    }),
  });
};

runApp(App);
