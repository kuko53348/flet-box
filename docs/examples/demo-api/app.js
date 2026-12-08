/**
 * Demo API: the template a reader repeats for their own data.
 *
 * Bienvenida -> pide la API y guarda la respuesta -> Lista la recorre ->
 * Detalle lee lo elegido. Todo con flet-box: `runActions` ejecuta la cadena,
 * las variables son el estado compartido y cada pantalla es una función.
 *
 *   npm run dev
 *   open http://localhost:8000/docs/examples/demo-api/index.html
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
  Image,
  Chip,
  getVar,
  setVar,
  clearVars,
  runActions,
  subscribeVars,
  useState,
} from "../../../src/index.js";

const BG = "#f6f7f4";
const INK = "#1d2521";
const MUTED = "#6d756e";
const LINE = "#1d252114";
const SPRITE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon";

const Page = (title, subtitle, children) =>
  Container({
    width: "100%",
    minHeight: "100vh",
    bgColor: BG,
    padding: 24,
    child: Column({
      width: "100%",
      maxWidth: 640,
      margin: "0 auto",
      gap: 16,
      alignItems: "stretch",
      children: [
        Column({
          gap: 2,
          children: [
            Text({ text: title, size: 24, weight: 700, color: INK }),
            Text({ text: subtitle, size: 14, color: MUTED }),
          ],
        }),
        ...children,
      ],
    }),
  });

// ---- Pantallas -------------------------------------------------------------

const Welcome = (go) =>
  Page(
    "Demo API",
    "Una plantilla real: pide datos, guárdalos y recórrelos.",
    [
      Card({
        padding: 24,
        borderRadius: 16,
        bgColor: "#ffffff",
        border: `1px solid ${LINE}`,
        child: Column({
          gap: 16,
          alignItems: "center",
          children: [
            Icon({ name: "catching_pokemon", size: 64, color: INK }),
            Text({ text: "Bienvenido", size: 24, weight: 700, color: INK, align: "center" }),
            Text({
              text: "El botón hace una petición HTTP, guarda la respuesta en la variable pokemones y navega a la lista.",
              size: 14,
              color: MUTED,
              align: "center",
            }),
            Button({
              text: "Cargar Pokémon",
              iconLeft: "cloud_download",
              fullWidth: true,
              onPress: async() => {
                await runActions(
                  [
                    {
                      type: "request",
                      config: { url: "https://pokeapi.co/api/v2/pokemon?limit=12", saveAs: "pokemones" },
                    },
                  ],
                  { onNavigate: (path) => go(path) },
                );
                go("list");
              },
            }),
          ],
        }),
      }),
    ],
  );

const List = (go) => {
  const results = getVar("pokemones.results", []);
  return Page(
    "Lista",
    `${results.length} Pokémon cargados · pulsa uno`,
    [
      results.length
        ? Column({
            gap : 8,
            children: results.map((item, index) =>
              Card({
                padding: 8,
                borderRadius: 12,
                bgColor: "#ffffff",
                border: `1px solid ${LINE}`,
                cursor: "pointer",
                onPress: () => {
                  setVar("elegido", item.name);
                  setVar("elegidoNumber", index + 1);
                  go("detail");
                },
                child: Row({
                  gap: 12,
                  alignItems: "center",
                  children: [
                    Image({ src: `${SPRITE}/${index + 1}.png`, width: 44, height: 44 }),
                    Text({ text: item.name, size: 14, weight: 600, color: INK }),
                    Chip({ label: `#${index + 1}`, size: 10, marginLeft: "auto" }),
                  ],
                }),
              }),
            ),
          })
        : Text({ text: "Sin datos: vuelve a la bienvenida y carga la lista.", size: 14, color: MUTED }),
      Button({ text: "Volver", variant: "outlined", iconLeft: "arrow_back", onPress: () => go("welcome") }),
    ],
  );
};

const Detail = (go) => {
  const name = getVar("elegido", "—");
  const number = getVar("elegidoNumber", 1);
  return Page("Detalle", "Lo que la lista escribió en las variables", [
    Card({
      padding: 24,
      borderRadius: 16,
      bgColor: "#ffffff",
      border: `1px solid ${LINE}`,
      child: Column({
        gap: 12,
        alignItems: "center",
        children: [
          Image({ src: `${SPRITE}/${number}.png`, width: 120, height: 120 }),
          Text({ text: String(name), size: 24, weight: 700, color: INK }),
          Text({ text: `Variable elegidoNumber = ${number}`, size: 14, color: MUTED }),
        ],
      }),
    }),
    Button({ text: "Volver a la lista", variant: "outlined", iconLeft: "arrow_back", onPress: () => go("list") }),
  ]);
};

// ---- App -------------------------------------------------------------------

// Una sola suscripción al store de variables: el setter se guarda en una
// variable de módulo y cada render lo re-apunta (suscribirse dentro del render
// apilaría un listener por repintado).
let bumpVars = () => {};
subscribeVars(() => bumpVars());

const App = () => {
  const [screenState, setScreen] = useState("demo-screen", "welcome");
  const screen = screenState();
  const [, setVarsTick] = useState("demo-vars-tick", 0);
  bumpVars = () => setVarsTick((value) => value + 1);

  const go = (path) => {
    setScreen(path);
    if (path === "welcome") clearVars();
  };
  const screens = { welcome: Welcome, list: List, detail: Detail };
  return (screens[screen] || Welcome)(go);
};

runApp(App);
