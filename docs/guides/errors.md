# Errors

FletBox decides once how a failure is shown, recorded and reported, so a
screen does not have to invent a try/catch per widget.

## What the engine catches

On the first widget creation the engine installs its error boundary and the
report modal. From then on:

- A widget that throws while being built renders a **failure placeholder**
  (marked with `data-fb-error`) in its place: the rest of the screen stays.
  The placeholder goes away on the next successful update.
- An **event handler** is wrapped before it is bound: a throw inside it is
  reported with the name of the widget that owns it, not an anonymous stack.
  Async handlers, lifecycle callbacks and theme subscribers are reported too.
- The last 20 **breadcrumbs** (events and navigations) are attached to every
  journal entry, so a global error from a timer or a rejected promise still
  says what the person last did.

```javascript
import { FAILURE_ATTR, getLastFailure, reportFailure } from "flet-box";

const failed = document.querySelector(`[${FAILURE_ATTR}]`);
const last = getLastFailure();          // { error, context } of the last one
reportFailure(error, { widget: "Cart" }); // report one you caught yourself
```

## The journal

Every reported error is kept in a short journal (50 entries). It is mirrored
into `sessionStorage` when available, so a reload keeps the report, and it
silently falls back to memory in private mode:

## The journal API

```javascript
import { recordError, getErrors, subscribeErrors, clearErrors, formatErrorReport } from "flet-box";

recordError(error, { where: "checkout" });   // add one yourself
getErrors();                                  // a copy of the recent entries
const off = subscribeErrors((entry) => console.log(entry)); // live
formatErrorReport();                          // the text the report uses
clearErrors();                                // empty it
off();
```

## The report

The modal is already installed. Give it a home for the issue button:

```javascript
import { ensureErrorReporter, getErrorAppInfo } from "flet-box";

ensureErrorReporter({
  githubRepo: "me/my-app",       // where the app's issues go
  frameworkRepo: "kuko53348/flet-box",
  appName: "My App",
  appVersion: "1.2.0",
});
getErrorAppInfo(); // what the report will say about the app
```

`setReportRenderer(fn)` replaces the modal's renderer when an app wants its
own.

## What the reader sees

An error is not a toast: a toast is a message you chose to send. Use
`toast` (or a `SnackBar`) for the outcome of an action the reader took:

```javascript
import { toast } from "flet-box";

try {
  await save();
  toast("Guardado", { type: "success" });
} catch (error) {
  toast("No se pudo guardar", { type: "error" });
  throw error; // the boundary reports it too
}
```

## Failures that name themselves

Storage and the HTTP client throw named errors instead of strings: a
`StorageError` carries a `code`, `isQuotaError(cause)` recognizes a full
quota, and `getLastStorageError()` returns the last one a write hit. See
[Frontend services](frontend-services.md) for the storage layers and the HTTP
client.
