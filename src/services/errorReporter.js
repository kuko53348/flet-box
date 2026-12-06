/**
 * @file errorReporter.js
 * @description The default error surface every FletBox app gets for free.
 *
 * The error boundary records failures in the journal (`errorJournal.js`) and
 * this module turns the first one into something a person can act on: a modal
 * with the formatted report — environment, phase, widget and stack — ready to
 * copy and paste into a chat, an issue or an AI. An error that only exists in
 * the console is an error nobody can debug from a screenshot.
 *
 * `createWidget` installs it once per document, next to the focus ring and
 * the error boundary itself, so no app has to remember to ask. The modal is
 * built lazily on the first recorded failure, a repeated identical failure
 * inside a few seconds does not reopen it, and everything here is wrapped so
 * the reporter can never break the app it is reporting on.
 */
import { Modal } from "../widgets/Modal.js";
import { Button } from "../widgets/Button.js";
import { Column } from "../widgets/Column.js";
import { Container } from "../widgets/Container.js";
import { Text } from "../widgets/Text.js";
import { Input } from "../widgets/Input.js";
import { clipboard } from "../tools/clipboard.js";
import { colors } from "../utils/themes.js";
import { formatErrorReport, subscribeErrors } from "./errorJournal.js";

let installed = false;
let modal = null;
let noteInput = null;
let githubRepoSource = null;
let last = { key: "", at: 0 };

const reportText = () =>
  formatErrorReport({
    app: (typeof document !== "undefined" && document.title) || "FletBox app",
    note: noteInput?.getValue?.() || undefined,
  });

/**
 * The modal body for one entry: what failed on top, the full journal below.
 *
 * @param {object} entry - One journal entry.
 * @returns {HTMLElement}
 */
const buildContent = (entry) =>
  Column({
    gap: 8,
    alignItems: "stretch",
    children: [
      Text({
        text: entry.message,
        size: 16,
        weight: 600,
        color: colors.dangerStrong,
      }),
      Text({
        text: `${entry.phase}${entry.widgetName ? ` · ${entry.widgetName}` : ""}${entry.event ? ` · ${entry.event}` : ""}`,
        size: 14,
        color: colors.textSecondary,
      }),
      Input({
        label: "Note for whoever fixes it (optional)",
        placeholder: "What were you doing when it happened…",
        iconLeft: "edit",
        fullWidth: true,
        borderRadius: 8,
        ref: (instance) => {
          noteInput = instance;
        },
        onEnter: () => clipboard.copy(reportText()),
      }),
      Container({
        maxHeight: 320,
        overflow: "auto",
        child: Column({
          gap: 2,
          alignItems: "stretch",
          children: reportText()
            .split("\n")
            .map((line) =>
              Text({
                text: line || " ",
                size: 12,
                color: colors.textSecondary,
              }),
            ),
        }),
      }),
    ],
  });

const resolveGithubRepo = () => {
  const repo = typeof githubRepoSource === "function" ? githubRepoSource() : githubRepoSource;
  return typeof repo === "string" && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo) ? repo : null;
};

const githubButton = (entry) => {
  const repo = resolveGithubRepo();
  if (!repo) return null;
  return Button({
    text: "Create GitHub issue",
    iconLeft: "bug_report",
    onPress: () => {
      const title = String(entry.message || "Error").slice(0, 100);
      const url =
        `https://github.com/${repo}/issues/new` +
        `?title=${encodeURIComponent(title)}&body=${encodeURIComponent(reportText())}`;
      if (typeof window !== "undefined") window.open(url, "_blank", "noopener");
    },
  });
};

/**
 * Installs the default error-report modal once per document. Called by
 * `createWidget` alongside the focus ring and the error boundary; exported so
 * an app that builds its own boundary wiring can install it explicitly.
 *
 * @returns {void}
 */
export const ensureErrorReporter = (options = {}) => {
  // La fuente del repo se puede (re)configurar en cualquier llamada: el
  // modal se construye perezosamente en el primer error, así que basta con
  // que esté puesta antes de que ese error ocurra.
  if (options && options.githubRepo) githubRepoSource = options.githubRepo;
  if (installed || typeof document === "undefined") return;
  installed = true;

  subscribeErrors((entry) => {
    const key = `${entry.message}\u0000${entry.phase}\u0000${entry.widgetName || ""}`;
    const now = Date.now();
    if (key === last.key && now - last.at < 3000) return;
    last = { key, at: now };

    try {
      if (!modal) {
        modal = Modal({
          title: "Error report",
          ariaLabel: "Error report",
          content: buildContent(entry),
          actions: [
            githubButton(entry),
            Button({
              text: "Copy report",
              iconLeft: "content_copy",
              onPress: () => clipboard.copy(reportText()),
            }),
            Button({
              text: "Close",
              variant: "outlined",
              onPress: () => modal?.close(),
            }),
          ].filter(Boolean),
          closeOnOverlayClick: true,
          closeOnEsc: true,
          width: 560,
          borderRadius: 16,
        });
      } else {
        modal.updateContent(buildContent(entry));
      }
      modal.open();
    } catch (e) {
      // El reportero nunca puede romper la app que está reportando.
    }
  });
};

export default ensureErrorReporter;
