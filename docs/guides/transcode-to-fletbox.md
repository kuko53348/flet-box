# Transcodificar UIs a FletBox

Status: **implementado para árboles JSON declarativos de cinco orígenes**
(Flet, Flutter, React/React Native, Kotlin/Compose, Swift/SwiftUI) y para
código fuente real: **Flet/Python** (`--from flet-py`, `.py`), **React/JSX**
(`--from react-jsx`, `.jsx/.tsx`) y **Flutter/Dart** (`--from flutter-dart`, `.dart`).

El camino tiene dos piezas y ninguna inventa API:

1. `bin/utils/transcodeMap.mjs` (`toIr`) convierte un árbol JSON del
   origen a la IR declarativa de FletBox: `{ root: { type, props, children } }`.
   Cada origen tiene una tabla de widgets y props. Lo que no está mapeado
   falla con nombre (`unknown <origen> widget`, `unmapped <origen> prop`),
   nunca se adivina. Los objetos `style` se rechazan: FletBox usa props planas.
2. `bin/utils/transpileFletBox.mjs` valida la IR contra el registro real de
   widgets y props y emite llamadas `Widget({ ... })` con su import.

## Uso

```bash
# IR FletBox directa
flet-box transpile ui.json --out src/screen.js

# Desde un origen declarativo
flet-box transpile flet-screen.json --from flet
flet-box transpile flutter-screen.json --from flutter
flet-box transpile react-screen.json --from react
flet-box transpile kotlin-screen.json --from kotlin
flet-box transpile swift-screen.json --from swift

# Mapeos adicionales del origen (JSON con entradas { "WidgetOrigen": { "type": "...", "props": { ... } } })
flet-box transpile screen.json --from flutter --map mis-mapeos.json
```

## Código fuente real de Flet/Python

`bin/utils/parseFletSource.mjs` lee un archivo `.py` con llamadas
`ft.<Widget>(...)` y `page.add(...)` (sin ejecutar Python) y lo convierte a
la IR antes de validarlo y emitirlo:

```bash
flet-box transpile main.py --from flet-py --out src/main.js
# o simplemente, por extensión .py:
flet-box transpile main.py
```

```python
import flet as ft

def main(page: ft.Page):
    page.add(ft.Column([ft.Text("Hola", size=20)], spacing=8))
```

Produce `Column({ gap: 8, children: [ Text({ text: "Hola", size: 20 }) ] });`.
Los manejadores Python (`on_click=...`) y las expresiones no soportadas se
imprimen en stderr como `NOTE: TODO: ...` y nunca se inventan como JS.
El código emitido se verifica con `flet-box check-api`.

## Código fuente real de React/JSX (subconjunto estático)

`bin/utils/parseReactSource.mjs` lee JSX estático (sin Babel): etiquetas,
props string/literal, hijos de texto, fragmentos y handlers nombrados.

```bash
flet-box transpile App.jsx --from react-jsx --out src/app.js
# o por extensión .jsx/.tsx
flet-box transpile App.jsx
```

```jsx
<View className="screen">
  <Text>Hola</Text>
  <Button title="Guardar" onPress={save} />
</View>
```

Produce `Container({ class: "screen", children: [ Text({ text: "Hola" }), Button({ text: "Guardar", onPress: null }) ] });`.
Los handlers JS y expresiones no literales se reportan como `NOTE: TODO`.

## Código fuente real de Flutter/Dart (subconjunto estático)

`bin/utils/parseFlutterSource.mjs` lee constructores `Widget(...)` de Dart
(sin analizador): `child`/`children`, literales, `Text('x')`,
`InputDecoration(hintText: ...)` → `placeholder`, handlers como TODO.

```bash
flet-box transpile screen.dart --from flutter-dart --out src/screen.js
```

## Formato de entrada

Todos los orígenes usan la misma forma JSON; cambian los nombres de widgets
y props según la tabla de cada origen:

```json
{
  "root": {
    "type": "Column",
    "props": { "spacing": 8 },
    "children": [
      { "type": "Text", "props": { "value": "Hola" } }
    ]
  }
}
```

Con `--from flet`, `spacing` → `gap`, `controls` → `children` y
`Text.value` → `Text.text`, produciendo:

```js
import { Column, Text } from "flet-box";
Column({ gap: 8, children: [ Text({ text: "Hola" }) ] });
```

## Límites honestos

- Esto **no decompila APKs ni lee código fuente arbitrario** de cualquier
  lenguaje. Un APK es bytecode + recursos; recuperar la UI semántica y la
  lógica requiere decompilación externa y decisiones humanas. Los adaptadores
  de texto fuente hoy son Flet/Python, React/JSX estático y Flutter/Dart
  (árbol declarativo; handlers/lógica/expresiones dinámicas quedan como TODO).
  Kotlin/SwiftUI: por ahora vía IR JSON (o extracción externa → IR).
- Los adaptadores cubren el árbol de UI declarativo. Estado, navegación,
  datos y plugins nativos se portan a mano y se verifican con
  `flet-box check-api` / `npm run verify`.
- Ver el plan completo y la recomendación de RAG + skills para equipos en
  `docs/plans/team-transcode-to-fletbox.md`.

## Verificación

```bash
node scripts/check-transcode-contract.mjs
node scripts/check-flet-source-contract.mjs
node scripts/check-react-source-contract.mjs
node scripts/check-flutter-source-contract.mjs
node scripts/check-transpile-contract.mjs
```

Ambos guards están en `npm test`.
