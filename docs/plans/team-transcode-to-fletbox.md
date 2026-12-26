# Plan: equipos + transcodificación a FletBox API

Estado: **plan trazado**. Base construida: inspector multi-instancia (>5) y
transpilador declarativo JSON→FletBox (batch 413). La transcodificación
automática de un APK/binario en "cualquier lenguaje" **no es viable** como
conversión completa dentro de este repo; sí es viable por etapas con un IR
(intermediate representation) declarativo y adaptadores por lenguaje.

## 1) Trabajo en equipo (más de 5 IAs a la vez)

Objetivo: varias IAs/personas trabajando en paralelo sin pisarse, con una
fuente de verdad común.

| Capa | Herramienta ya existente | Uso en equipo |
| --- | --- | --- |
| Fuente de verdad de API | `flet-box check-api`, `unpack`, `src/index.d.ts`, cheatsheet | Ninguna IA inventa props/widgets; el gate falla. |
| Conocimiento compartido | `flet-box rag build/query` + `.fletbox/rag.json` | Índice local recuperable (docs, skills, código). Cada IA consulta lo mismo: `flet-box rag query "Chip onPress"`. |
| Reglas de trabajo | skills `fletbox-rules/design/motion/memory` (copiadas por `create`) + AGENTS.md | Contrato estable para toda IA/agente. |
| Memoria de handoff | `.fletbox/memory/` (notes/decisions/tasks) | Una IA deja estado; la siguiente continúa sin rehacer. |
| Trabajo en paralelo | work items por rama/worktree + 1 commit por item | Aisla cambios; evita choques. |
| Inspección simultánea | `createInspector()` (dev-only, opt-in) | Probado: >5 instancias abiertas a la vez (regresión). |
| Integración | `npm run verify` / `node scripts/run-browser-tests.mjs` | Gate común antes de mezclar. |

Recomendación (RAG vs skills): **usar ambos, no elegir uno**.
- **Skills** = reglas normativas y estables (cómo escribir FletBox, diseño,
  motion, memoria). Son cortas, siempre cargadas, y evitan errores de estilo/API.
- **RAG** = recuperación de evidencia concreta del repo (widgets, props, docs,
  ejemplos, decisiones). Sirve cuando la pregunta depende del código real.
- **No usar RAG como reemplazo de reglas**: el RAG recupera; la skill decide.
- **MCP** (`flet-box mcp`) expone el toolkit read-only por stdio para
  clientes que prefieran herramientas MCP; usa el mismo índice.

Flujo recomendado para N IAs:
1. `flet-box rag init && flet-box rag sync && flet-box rag build`
2. Cada IA toma un work item (un widget/pantalla/bug) en su rama.
3. Antes de codificar: `flet-box rag query "<tema>"` + `flet-box unpack <Widget> --example`.
4. Implementa con props planas; corre `npm run verify`.
5. Escribe handoff en `.fletbox/memory/notes/current-status.md`.
6. Revisión por gate, no por opinión.

## 2) Transcodificación a FletBox API (viable por etapas)

### Lo que ya está construido (evidencia)
- `bin/utils/transpileFletBox.mjs` + CLI `flet-box transpile <file.json>`:
  valida tipo/props contra el registro real de FletBox y emite llamadas
  `Widget({ ... })`. Contrato: `scripts/check-transpile-contract.mjs` (en
  `npm test`). Probado: CLI transpila fixture válido y rechaza widget/prop
  desconocido.
- Inspector devtools soporta >5 instancias simultáneas (prueba de regresión).

### Por qué "APK en cualquier lenguaje → FletBox" NO es automático hoy
- Un APK es un binario (DEX/bytecode, recursos, assets). "Cualquier lenguaje"
  implica toolchains distintas (Kotlin/Java/Flutter/Dart/React Native/Swift).
- Recuperar UI semántica desde binario requiere decompilación + heurísticas +
  decisiones humanas (navegación, estado, datos, plataforma). No es determinista.
- FletBox tiene API declarativa propia: el resultado debe usar widgets/props
  reales; inventar APIs rompe `check-api`.

### Camino viable (construible)

**Fase A — IR declarativo (construida, base)**
- Formato JSON: `{ root: { type, props, children } }`.
- `flet-box transpile ui.json` -> código FletBox válido o error nombrado.
- Garantía: solo emite widgets/props existentes.

**Fase B — Adaptadores por familia de origen (siguiente, por skill + mapping)**
Cada adaptador NO genera JS directo: genera el IR JSON. El transpilador común
hace la emisión validada.

| Origen | Estrategia | Riesgo |
| --- | --- | --- |
| Flet (Python) | Mapear controles/props Flet → IR (nombres cercanos). | bajo-medio |
| Flutter (Dart) | Extraer árbol de widgets declarativo → IR; mapear layout/state. | medio |
| React/React Native (JSX) | Parsear JSX estático → IR; hooks/estado => revisión manual. | medio |
| Kotlin/Android Views/Compose | Extraer layout/Compose tree → IR; lógica => manual. | alto |
| iOS SwiftUI/UIKit | Extraer view tree → IR; lógica => manual. | alto |
| APK (binario) | **No directo**: decompilar a fuente/IR externo, luego adaptar a IR. | muy alto |

**Fase C — Catálogo de mapeos (datos, no código mágico)**
- Un archivo de mapeo por origen: `{ "Flutter.Text": { type:"Text", props:{data:"text"} } }`.
- El adaptador aplica mapeo; lo no mapeado se reporta (nunca se inventa).

**Fase D — Verificación**
- Salida pasa `flet-box check-api` / `verify`.
- Props desconocidas quedan como TODO nombrado, no como código falso.

## 3) Recomendación concreta

- Para **equipos**: RAG + skills + work items + verify. (RAG recupera, skills
  gobiernan, gates prueban).
- Para **transcodificar**: IR JSON + adaptadores por origen + transpilador
  determinista. Empezar por Flet/Flutter/React (declarativos); Kotlin/SwiftUI
  como adaptadores parciales; APK solo vía extracción previa externa.
- No prometer "cualquier lenguaje/binario automático": prometer "portado
  declarativo verificable, con reporte de lo no mapeado".

## 4) Siguientes pasos construibles

1. [x] Definir IR v1 y tablas de mapeo Flet/Flutter/React/Kotlin/Swift → IR.
2. [x] CLI `flet-box transpile --from <origen>` + `--map` con validación.
3. [x] Primer adaptador de texto fuente real: Flet/Python (`--from flet-py`).
4. [x] Adaptador de texto fuente para React/JSX estático (`--from react-jsx`).
5. [x] Adaptadores de texto fuente Flutter/Dart, Kotlin/Compose y SwiftUI (subconjunto declarativo; handlers/bindings/expresiones dinámicas → TODO).
6. [x] Guard: cada salida emitida pasa `flet-box check-api` (Flet/Python, React/JSX, Flutter/Dart, Kotlin/Compose, SwiftUI) y flujo extracción externa APK→IR→FletBox con fixture + guard.
7. [ ] (siguiente) Cobertura de más widgets/props por origen y normalización de eventos/estado (requiere muestras reales).

## Evidencia (estado actual)

- `node scripts/check-transpile-contract.mjs` → PASS (transpiler + CLI).
- `node scripts/run-browser-tests.mjs regression` incluye ">5 inspector
  instances can be open at the same time" → PASS en suite de regresión.
- CLI: `node bin/cli.js transpile <file.json>` emite código FletBox.
