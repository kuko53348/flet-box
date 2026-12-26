# Generations

The log of every `flet-box verify` run in this repository, newest last. One row
per run: when it happened, which project, whether the gates were green, which
gates failed and which codes they reported.

A **generation** is a run of consecutive failing rows that ends at the first
green one — the rows before it are the corrections that were needed. A green
row that follows a green row is a generation that needed none.

**The north metric** is the share of generations whose *first* run was green:
the code that passed the gate with no correction at all. It is measured by
`npm run metrics`, which also prints the three failures that recurred most
often and the rule each one should belong to. That list is the loop: a code
that keeps coming back and has no rule behind it is a rule that has not been
written yet.

## Gate defects

A code listed here was reported by the gate, not by the code it checked. The
window is the first and the last day it accounts for, so the runs inside it are
left out of the metric; a run after `Fixed` counts again.

| Code | Seen | Fixed | Where |
| --- | --- | --- | --- |

| When | Project | Result | Gates | Codes |
| --- | --- | --- | --- | --- |
| 2026-10-27T15:49:32.175Z | flet-box | ✓ | — | — |
| 2026-10-27T21:55:27.702Z | flet-box | ✓ | — | — |
| 2026-10-27T22:12:49.121Z | flet-box | ✓ | — | — |
| 2026-10-28T15:35:31.629Z | flet-box | ✓ | — | — |
| 2026-10-28T15:41:09.081Z | flet-box | ✓ | — | — |
| 2026-10-28T15:46:58.710Z | flet-box | ✓ | — | — |
| 2026-10-28T15:50:24.615Z | flet-box | ✓ | — | — |
| 2026-10-28T15:56:05.833Z | flet-box | ✓ | — | — |
| 2026-10-28T20:28:53.581Z | flet-box | ✓ | — | — |
| 2026-10-28T20:32:23.954Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-10-28T20:33:43.106Z | flet-box | ✓ | — | — |
| 2026-10-28T20:35:07.726Z | flet-box | ✓ | — | — |
| 2026-10-28T20:36:03.103Z | flet-box | ✓ | — | — |
| 2026-10-28T20:37:36.016Z | flet-box | ✓ | — | — |
| 2026-10-28T20:45:19.844Z | flet-box | ✓ | — | — |
| 2026-10-28T20:49:26.647Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-10-28T20:50:33.958Z | flet-box | ✓ | — | — |
| 2026-10-28T21:03:50.952Z | flet-box | ✓ | — | — |
| 2026-10-28T21:50:02.201Z | flet-box | ✓ | — | — |
| 2026-10-28T21:51:59.988Z | flet-box | ✓ | — | — |
| 2026-10-28T21:52:10.409Z | flet-box | ✓ | — | — |
| 2026-10-28T22:49:43.929Z | flet-box | ✓ | — | — |
| 2026-10-28T22:50:57.852Z | flet-box | ✓ | — | — |
| 2026-10-28T22:55:34.736Z | flet-box | ✓ | — | — |
| 2026-10-28T23:03:32.570Z | flet-box | ✓ | — | — |
| 2026-10-28T23:03:38.049Z | flet-box | ✓ | — | — |
| 2026-10-28T23:30:47.997Z | flet-box | ✓ | — | — |
| 2026-10-29T00:20:58.114Z | flet-box | ✓ | — | — |
| 2026-10-29T00:36:14.384Z | flet-box | ✓ | — | — |
| 2026-10-29T00:38:14.075Z | flet-box | ✓ | — | — |
| 2026-10-29T00:38:19.885Z | flet-box | ✓ | — | — |
| 2026-10-29T00:38:40.602Z | flet-box | ✓ | — | — |
| 2026-10-29T00:41:29.194Z | flet-box | ✗ | syntax | SYNTAX_ERROR |
| 2026-10-29T00:41:30.506Z | flet-box | ✓ | — | — |
| 2026-10-29T00:41:48.270Z | flet-box | ✓ | — | — |
| 2026-11-07T17:34:53.704Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-11-07T17:59:49.604Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-11-11T15:52:09.501Z | kuko53348-refactored-umbrella | ✓ | — | — |
| 2026-11-11T15:53:45.415Z | kuko53348-refactored-umbrella | ✓ | — | — |
| 2026-11-11T15:55:12.521Z | kuko53348-refactored-umbrella | ✓ | — | — |
| 2026-12-08T00:21:56.451Z | flet-box | ✗ | format, ui, structure, tests | FORMAT_NEEDED, OFF_SCALE_SPACING, CIRCULAR_IMPORT, TEST_SUITE_FAILED |
| 2026-12-08T00:26:05.432Z | flet-box | ✗ | format, tests | FORMAT_NEEDED, TEST_SUITE_FAILED |
| 2026-12-08T00:27:15.800Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-08T00:28:12.975Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-08T00:29:45.759Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-08T00:30:57.092Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-08T00:37:38.742Z | flet-box | ✓ | — | — |
| 2026-12-08T01:06:11.517Z | flet-box | ✗ | ui, tests | UNLABELED_TOGGLE, UNLABELED_FIELD, TEST_SUITE_FAILED |
| 2026-12-08T01:19:38.318Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-08T01:23:32.845Z | flet-box | ✓ | — | — |
| 2026-12-08T01:25:10.536Z | flet-box | ✓ | — | — |
| 2026-12-08T01:44:55.865Z | flet-box | ✓ | — | — |
| 2026-12-08T02:11:28.396Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-08T02:12:30.233Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-08T02:13:20.004Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-08T02:14:17.882Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-08T02:15:20.346Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-08T02:16:47.585Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-08T02:18:26.646Z | flet-box | ✓ | — | — |
| 2026-12-08T02:58:38.817Z | flet-box | ✓ | — | — |
| 2026-12-08T03:16:50.164Z | flet-box | ✗ | format, tests | FORMAT_NEEDED, TEST_SUITE_FAILED |
| 2026-12-08T03:17:39.656Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-08T03:18:35.191Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-08T03:20:02.494Z | flet-box | ✓ | — | — |
| 2026-12-08T03:31:46.265Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-08T03:34:28.478Z | flet-box | ✓ | — | — |
| 2026-12-08T03:44:06.041Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-08T03:45:33.771Z | flet-box | ✓ | — | — |
| 2026-12-09T00:26:25.961Z | flet-box | ✓ | — | — |
| 2026-12-09T00:36:27.910Z | flet-box | ✓ | — | — |
| 2026-12-09T01:13:08.351Z | flet-box | ✗ | format, tests | FORMAT_NEEDED, TEST_SUITE_FAILED |
| 2026-12-09T01:14:49.932Z | flet-box | ✗ | format | FORMAT_NEEDED |
| 2026-12-09T01:16:11.829Z | flet-box | ✓ | — | — |
| 2026-12-10T19:28:18.117Z | flet-box | ✓ | — | — |
| 2026-12-10T20:27:09.533Z | flet-box | ✓ | — | — |
| 2026-12-10T21:19:50.252Z | flet-box | ✗ | ui, tests | SMALL_TAP_TARGET, TEST_SUITE_FAILED |
| 2026-12-10T21:21:29.479Z | flet-box | ✓ | — | — |
| 2026-12-10T21:29:24.913Z | flet-box | ✓ | — | — |
| 2026-12-10T21:35:41.298Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-10T21:37:35.980Z | flet-box | ✓ | — | — |
| 2026-12-10T22:05:56.700Z | flet-box | ✓ | — | — |
| 2026-12-10T22:35:56.893Z | flet-box | ✗ | ui, surface, tests | OFF_SCALE_SPACING, INVENTED_PROP, TEST_SUITE_FAILED |
| 2026-12-10T22:38:30.881Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-10T22:40:04.688Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-10T22:42:10.019Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-10T22:44:10.990Z | flet-box | ✓ | — | — |
| 2026-12-10T22:52:32.513Z | flet-box | ✗ | ui, tests | OFF_SCALE_TYPE, TEST_SUITE_FAILED |
| 2026-12-10T22:54:13.271Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-10T22:55:53.421Z | flet-box | ✓ | — | — |
| 2026-12-10T22:58:57.982Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-10T23:02:46.454Z | flet-box | ✓ | — | — |
| 2026-12-10T23:08:58.863Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-10T23:11:02.853Z | flet-box | ✓ | — | — |
| 2026-12-10T23:54:57.478Z | flet-box | ✓ | — | — |
| 2026-12-11T00:26:57.916Z | flet-box | ✓ | — | — |
| 2026-12-11T01:00:56.976Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-11T01:02:20.662Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-11T01:04:54.348Z | flet-box | ✓ | — | — |
| 2026-12-11T01:38:12.495Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-11T01:40:32.636Z | flet-box | ✓ | — | — |
| 2026-12-11T19:26:23.451Z | flet-box | ✓ | — | — |
| 2026-12-11T20:25:52.962Z | flet-box | ✓ | — | — |
| 2026-12-11T21:20:45.436Z | flet-box | ✓ | — | — |
| 2026-12-13T17:48:09.417Z | flet-box | ✗ | format, ui, tests | FORMAT_NEEDED, OFF_SCALE_SPACING, RAW_COLOR, OFF_SCALE_TYPE, TEST_SUITE_FAILED |
| 2026-12-13T18:04:31.222Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-13T18:11:20.417Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-13T18:15:52.312Z | flet-box | ✓ | — | — |
| 2026-12-13T18:18:05.832Z | flet-box | ✓ | — | — |
| 2026-12-13T18:18:40.478Z | flet-box | ✓ | — | — |
| 2026-12-13T18:27:50.683Z | flet-box | ✓ | — | — |
| 2026-12-13T18:29:40.372Z | flet-box | ✓ | — | — |
| 2026-12-13T18:33:55.783Z | flet-box | ✓ | — | — |
| 2026-12-13T18:48:31.748Z | flet-box | ✓ | — | — |
| 2026-12-13T19:17:38.326Z | flet-box | ✗ | format, tests | FORMAT_NEEDED, TEST_SUITE_FAILED |
| 2026-12-13T19:23:12.895Z | flet-box | ✓ | — | — |
| 2026-12-13T19:24:23.905Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-13T20:58:50.159Z | flet-box | ✓ | — | — |
| 2026-12-13T20:58:51.563Z | flet-box | ✓ | — | — |
| 2026-12-13T21:40:13.147Z | flet-box | ✗ | format, tests | FORMAT_NEEDED, TEST_SUITE_FAILED |
| 2026-12-13T21:41:17.221Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-13T21:43:10.346Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-13T22:15:34.635Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-13T22:16:45.492Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-13T22:18:26.219Z | flet-box | ✓ | — | — |
| 2026-12-13T22:25:17.717Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-13T22:26:59.560Z | flet-box | ✓ | — | — |
| 2026-12-13T23:39:46.782Z | flet-box | ✓ | — | — |
| 2026-12-13T23:44:32.352Z | flet-box | ✓ | — | — |
| 2026-12-14T00:42:11.318Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T00:43:52.853Z | flet-box | ✓ | — | — |
| 2026-12-14T00:57:51.045Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T00:59:33.155Z | flet-box | ✓ | — | — |
| 2026-12-14T01:03:51.104Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T01:05:34.490Z | flet-box | ✓ | — | — |
| 2026-12-14T01:14:24.489Z | flet-box | ✓ | — | — |
| 2026-12-14T01:16:56.968Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T01:18:41.375Z | flet-box | ✓ | — | — |
| 2026-12-14T01:30:06.093Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T01:32:01.125Z | flet-box | ✓ | — | — |
| 2026-12-14T15:28:18.409Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T15:30:03.585Z | flet-box | ✓ | — | — |
| 2026-12-14T15:41:02.137Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T15:42:47.455Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T15:44:05.105Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T15:45:49.134Z | flet-box | ✓ | — | — |
| 2026-12-14T15:50:54.942Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T15:52:36.349Z | flet-box | ✓ | — | — |
| 2026-12-14T15:56:00.705Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T15:57:56.258Z | flet-box | ✓ | — | — |
| 2026-12-14T20:46:26.557Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T20:48:08.053Z | flet-box | ✓ | — | — |
| 2026-12-14T20:54:47.638Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T20:56:29.163Z | flet-box | ✓ | — | — |
| 2026-12-14T21:00:49.863Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T21:02:30.464Z | flet-box | ✓ | — | — |
| 2026-12-14T21:10:52.848Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T21:13:40.464Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T21:15:58.105Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T21:17:40.555Z | flet-box | ✓ | — | — |
| 2026-12-14T21:25:28.816Z | flet-box | ✓ | — | — |
| 2026-12-14T21:27:24.082Z | flet-box | ✓ | — | — |
| 2026-12-14T21:50:24.328Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T21:51:24.739Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T21:53:15.722Z | flet-box | ✓ | — | — |
| 2026-12-14T21:58:08.439Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T21:59:53.476Z | flet-box | ✓ | — | — |
| 2026-12-14T22:05:24.722Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T22:07:26.290Z | flet-box | ✓ | — | — |
| 2026-12-14T22:10:27.992Z | flet-box | ✓ | — | — |
| 2026-12-14T22:16:46.309Z | flet-box | ✓ | — | — |
| 2026-12-14T22:18:38.034Z | flet-box | ✓ | — | — |
| 2026-12-14T22:29:21.390Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-14T22:31:31.009Z | flet-box | ✓ | — | — |
| 2026-12-14T22:52:13.087Z | flet-box | ✓ | — | — |
| 2026-12-14T23:25:33.134Z | flet-box | ✓ | — | — |
| 2026-12-14T23:27:31.245Z | flet-box | ✓ | — | — |
| 2026-12-14T23:51:56.183Z | flet-box | ✗ | format | FORMAT_NEEDED |
| 2026-12-14T23:52:11.495Z | flet-box | ✓ | — | — |
| 2026-12-15T00:02:19.098Z | flet-box | ✓ | — | — |
| 2026-12-15T15:09:28.595Z | flet-box | ✓ | — | — |
| 2026-12-15T15:17:44.435Z | flet-box | ✗ | format | FORMAT_NEEDED |
| 2026-12-15T15:17:59.812Z | flet-box | ✓ | — | — |
| 2026-12-15T15:50:57.326Z | flet-box | ✓ | — | — |
| 2026-12-15T15:57:49.907Z | flet-box | ✓ | — | — |
| 2026-12-15T16:11:15.546Z | flet-box | ✓ | — | — |
| 2026-12-15T16:13:33.012Z | flet-box | ✓ | — | — |
| 2026-12-15T20:19:13.697Z | flet-box | ✓ | — | — |
| 2026-12-15T20:44:55.346Z | flet-box | ✓ | — | — |
| 2026-12-15T21:18:58.804Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-15T21:20:53.748Z | flet-box | ✓ | — | — |
| 2026-12-15T21:23:52.143Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-15T21:25:38.067Z | flet-box | ✓ | — | — |
| 2026-12-15T21:36:11.275Z | flet-box | ✓ | — | — |
| 2026-12-15T21:40:46.339Z | flet-box | ✓ | — | — |
| 2026-12-15T22:13:30.647Z | flet-box | ✓ | — | — |
| 2026-12-15T22:17:31.506Z | flet-box | ✓ | — | — |
| 2026-12-15T22:35:38.808Z | flet-box | ✓ | — | — |
| 2026-12-15T23:17:49.077Z | flet-box | ✗ | syntax, format, types, tests | SYNTAX_ERROR, FORMAT_NEEDED, TYPE_ERROR, TEST_SUITE_FAILED |
| 2026-12-15T23:23:22.096Z | flet-box | ✓ | — | — |
| 2026-12-15T23:39:31.092Z | flet-box | ✗ | surface, tests | INVENTED_PROP, TEST_SUITE_FAILED |
| 2026-12-15T23:43:34.013Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-15T23:53:09.034Z | flet-box | ✗ | tests | TEST_SUITE_FAILED |
| 2026-12-15T23:56:02.643Z | flet-box | ✓ | — | — |
| 2026-12-16T00:09:50.276Z | flet-box | ✓ | — | — |
| 2026-12-16T00:21:48.763Z | flet-box | ✓ | — | — |
| 2026-12-16T00:26:08.681Z | flet-box | ✓ | — | — |
| 2026-12-16T00:36:50.732Z | flet-box | ✓ | — | — |
| 2026-12-16T22:11:31.243Z | flet-box | ✓ | — | — |
| 2026-12-16T22:19:03.492Z | flet-box | ✓ | — | — |
| 2026-12-16T22:20:53.062Z | flet-box | ✓ | — | — |
| 2026-12-16T22:22:22.569Z | flet-box | ✓ | — | — |
| 2026-12-16T22:24:23.768Z | flet-box | ✓ | — | — |
| 2026-12-16T22:57:09.694Z | flet-box | ✓ | — | — |
| 2026-12-23T00:36:21.087Z | flet-box | ✗ | lint, format, tests | NO_FINAL_NL, FORMAT_NEEDED, TEST_SUITE_FAILED |
