/**
 * @file errorModal.js
 * @description The error-report modal: the renderer the package entry
 * registers with `errorReporter.js` so a recorded failure becomes a modal
 * a person can act on — copy the report, or file it as a GitHub issue on
 * the app's own repo.
 *
 * It lives apart from the reporter on purpose: the reporter is imported by
 * `createWidget`, and every widget imports the factory that loads
 * `createWidget`. If the reporter imported these widgets the cycle would
 * leave half the modules uninitialised (`reporter → widgets → factory →
 * createWidget → reporter`). The entry point imports this module and calls
 * `registerErrorReportModal()` once, after every widget is loaded.
 */
import { Modal } from "../widgets/Modal.js";
import { Button } from "../widgets/Button.js";
import { Column } from "../widgets/Column.js";
import { Container } from "../widgets/Container.js";
import { Text } from "../widgets/Text.js";
import { Input } from "../widgets/Input.js";
import { clipboard } from "../tools/clipboard.js";
import { colors } from "../utils/themes.js";
import { formatErrorReport } from "./errorJournal.js";
import { getErrorAppInfo, getErrorRepoSource, setReportRenderer } from "./errorReporter.js";

let modal = null;
let noteInput = null;

const reportText = () => {
  const info = getErrorAppInfo();
  return formatErrorReport({
    app: info.name || (typeof document !== "undefined" && document.title) || "FletBox app",
    version: info.version || undefined,
    note: noteInput?.getValue?. () || undefined,
  });
};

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
        text: `${entry.phase}${entry.widgetName ? ` · ${entry.widgetName}` : ""}${entry.event ? ` · ${entry.event}` : ""}${entry.source ? ` · ${entry.source}` : ""}`,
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
          gap: 4,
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
  const source = getErrorRepoSource();
  const repo = typeof source === "function" ? source() : source;
  return typeof repo === "string" && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo) ? repo : null;
};

const githubButton = (entry, repo, label = "Create GitHub issue") => {
  if (!repo) return null;
  return Button({
    text: label,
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

// The quick way out for a reader without GitHub: the system share sheet
// (WhatsApp, Telegram, mail). Only where the browser has it; copying the
// report stays for everything else.
const shareButton = () => {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") return null;
  return Button({
    text: "Share",
    iconLeft: "share",
    onPress: () => {
      navigator.share({ title: "Error report", text: reportText() }).catch(() => {});
    },
  });
};

const resolveFrameworkRepo = () => {
  const source = getErrorFrameworkRepoSource();
  const repo = typeof source === "function" ? source() : source;
  return typeof repo === "string" && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo) ? repo : null;
};

const showErrorReport = (entry) => {
  if (!modal) {
    modal = Modal({
      title: "Error report",
      ariaLabel: "Error report",
      content: buildContent(entry),
      actions: [
        // Two destinations: the bug in the app goes to the app's tracker,
        // a bug in the framework goes to FletBox's own.
        githubButton(entry, resolveGithubRepo()),
        githubButton(entry, resolveFrameworkRepo(), "Report to FletBox"),
        shareButton(),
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
};

/**
 * Register the error-report modal as the reporter's renderer. Called once
 * by the package entry, after every widget module has loaded.
 *
 * @returns {void}
 */
export const registerErrorReportModal = () => {
  setReportRenderer(showErrorReport);
};

export default registerErrorReportModal;
