# Transcodificar UIs a FletBox

Status: **implementado para árboles JSON declarativos de cinco orígenes**
(Flet, Flutter, React/React Native, Kotlin/Compose, Swift/SwiftUI).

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
  lógica requiere decompilación externa y decisiones humanas.
- Los adaptadores cubren el árbol de UI declarativo. Estado, navegación,
  datos y plugins nativos se portan a mano y se verifican con
  `flet-box check-api` / `npm run verify`.
- Ver el plan completo y la recomendación de RAG + skills para equipos en
  `docs/plans/team-transcode-to-fletbox.md`.

## Verificación

```bash
node scripts/check-transcode-contract.mjs
node scripts/check-transpile-contract.mjs
```

Ambos guards están en `npm test`.
