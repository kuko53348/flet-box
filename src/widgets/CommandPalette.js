/**
 * @file CommandPalette.js
 * @description A global action overlay: type to filter, arrows to move, Enter to run.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { shortId } from "../tools/index.js";
import { trapFocus } from "../utils/focusScope.js";
import { Input } from "./Input.js";
import { Icon } from "./Icon.js";
import { Text } from "./Text.js";

/** One command as `{ label, onPress, ... }`: a bare string runs nothing. */
const normalize = (command) => {
  if (command === null || command === undefined) return null;
  if (typeof command === "string") return { label: command, disabled: false };
  return {
    ...command,
    label: String(command.label ?? command.title ?? command.value ?? ""),
    disabled: Boolean(command.disabled),
  };
};

/**
 * A command palette.
 *
 * A fixed overlay with an `Input` (reused, `search` icon, clearable) over a
 * `listbox` of commands filtered as you type. Arrow keys move the active one,
 * Enter runs it (and closes), Escape closes. The panel holds Tab with
 * `trapFocus` and gives focus back on close.
 *
 * @param {Object} [props]
 * @param {Array<string|{ label: string, icon?: string, shortcut?: string, keywords?: string, disabled?: boolean, onPress?: (command: Object) => void }>} [props.commands=[]]
 * @param {(command: Object) => void} [props.onSelect] - Called after a command runs (or when one without onPress is chosen).
 * @param {() => void} [props.onClose]
 * @param {string} [props.placeholder="Buscar un comando…"]
 * @param {string} [props.emptyText="Sin resultados"]
 * @param {string} [props.ariaLabel="Comandos"] - Accessible name of the listbox.
 * @param {number} [props.maxResults=10]
 * @returns {HTMLElement} The root, with `open()`, `close()`, `isOpen()` and `getValue()`.
 */
export const CommandPalette = (props = {}) => {
  const {
    commands = [],
    onSelect,
    onClose,
    placeholder = "Buscar un comando…",
    emptyText = "Sin resultados",
    ariaLabel = "Comandos",
    maxResults = 10,
    ...rest
  } = props;

  let all = (Array.isArray(commands) ? commands : [commands]).map(normalize).filter(Boolean);
  let selectHandler = onSelect;
  let closeHandler = onClose;
  let matches = all.slice();
  let active = 0;
  let query = "";
  let isOpen = false;
  let releaseFocus = null;
  const listId = `command-palette-${shortId()}`;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "CommandPalette",
    position: "fixed",
    inset: 0,
    zIndex: 9998,
    display: "none",
    alignItems: "flex-start",
    justifyContent: "center",
    paddingTop: 64,
    paddingLeft: 16,
    paddingRight: 16,
    backgroundColor: colors.overlay,
    ...rest,
  });

  const panel = WidgetFactory({
    tag: "div",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": ariaLabel,
    width: "100%",
    maxWidth: 520,
    display: "flex",
    flexDirection: "column",
    gap: 8,
    padding: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.border,
    borderRadius: 16,
    boxShadow: "0 16px 48px rgba(0,0,0,.24)",
  });
  root.appendChild(panel);

  const field = Input({
    placeholder: placeholder,
    iconLeft: "search",
    clearable: true,
    fullWidth: true,
    onInput: (text) => refresh(text),
  });
  panel.appendChild(field);

  const list = WidgetFactory({
    tag: "div",
    id: listId,
    role: "listbox",
    "aria-label": ariaLabel,
    display: "flex",
    flexDirection: "column",
    gap: 4,
    maxHeight: 320,
    overflowY: "auto",
  });
  panel.appendChild(list);

  const empty = Text({ text: emptyText, size: 14, color: colors.textSecondary });
  empty.setAttribute("role", "status");
  empty.style.display = "none";
  empty.style.padding = `${toREM(8)} ${toREM(12)}`;
  panel.appendChild(empty);

  const nativeInput = field._input;
  if (nativeInput) {
    nativeInput.setAttribute("role", "combobox");
    nativeInput.setAttribute("aria-autocomplete", "list");
    nativeInput.setAttribute("aria-controls", listId);
    nativeInput.setAttribute("aria-expanded", "false");
  }

  let rows = [];

  const paint = () => {
    rows.forEach((row, index) => {
      const chosen = index === active;
      row.setAttribute("aria-selected", String(chosen));
      row.style.backgroundColor = chosen ? colors.primary : "transparent";
      row.querySelectorAll("[data-ink]").forEach((node) => {
        node.style.color = chosen ? "#fff" : node.getAttribute("data-ink") === "muted" ? colors.textSecondary : colors.text;
      });
    });
    if (nativeInput) {
      nativeInput.setAttribute(
        "aria-activedescendant",
        active >= 0 && rows[active] ? rows[active].id : "",
      );
    }
  };

  const render = () => {
    list.innerHTML = "";
    rows = matches.map((command, index) => {
      const row = WidgetFactory({
        tag: "div",
        id: `${listId}-${index}`,
        role: "option",
        "aria-selected": String(index === active),
        "aria-disabled": command.disabled ? "true" : "false",
        display: "flex",
        alignItems: "center",
        gap: 12,
        paddingTop: 8,
        paddingBottom: 8,
        paddingLeft: 12,
        paddingRight: 12,
        borderRadius: 8,
        cursor: command.disabled ? "not-allowed" : "pointer",
        opacity: command.disabled ? 0.5 : 1,
        onPress: () => run(index),
      });
      if (command.icon) {
        const icon = Icon({ icon: command.icon, size: 18, color: colors.textSecondary });
        icon.setAttribute("data-ink", "muted");
        row.appendChild(icon);
      }
      const label = Text({ text: command.label, size: 16, color: colors.text });
      label.setAttribute("data-ink", "text");
      label.style.flex = "1";
      row.appendChild(label);
      if (command.shortcut) {
        const key = Text({ text: command.shortcut, size: 12, color: colors.textSecondary });
        key.setAttribute("data-ink", "muted");
        row.appendChild(key);
      }
      list.appendChild(row);
      return row;
    });
    empty.style.display = matches.length ? "none" : "block";
    paint();
  };

  const refresh = (text) => {
    query = String(text ?? "");
    const needle = query.trim().toLowerCase();
    matches = (
      needle
        ? all.filter((command) =>
            `${command.label} ${command.keywords ?? ""}`.toLowerCase().includes(needle),
          )
        : all
    ).slice(0, Math.max(1, maxResults));
    active = matches.length ? 0 : -1;
    render();
  };

  const run = (index) => {
    const command = matches[index];
    if (!command || command.disabled) return;
    if (typeof command.onPress === "function") command.onPress(command);
    if (typeof selectHandler === "function") selectHandler(command);
    close();
  };

  const open = () => {
    if (isOpen) return;
    isOpen = true;
    root.style.display = "flex";
    field.setValue("");
    refresh("");
    releaseFocus = trapFocus(panel);
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    root.style.display = "none";
    if (releaseFocus) {
      releaseFocus();
      releaseFocus = null;
    }
    if (typeof closeHandler === "function") closeHandler();
  };

  root.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!matches.length) return;
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      active = (active + step + matches.length) % matches.length;
      paint();
    } else if (event.key === "Enter") {
      event.preventDefault();
      run(active);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  });

  root.addEventListener("click", (event) => {
    if (event.target === root) close();
  });

  root.open = open;
  root.close = close;
  root.isOpen = () => isOpen;
  root.getValue = () => query;

  composeUpdate(root, ["commands", "onSelect", "onClose"], (next) => {
    if (next.onSelect !== undefined) selectHandler = next.onSelect;
    if (next.onClose !== undefined) closeHandler = next.onClose;
    if (next.commands !== undefined) {
      all = (Array.isArray(next.commands) ? next.commands : [next.commands]).map(normalize).filter(Boolean);
      if (isOpen) refresh(query);
      else matches = all.slice();
    }
  });

  root.onUnmount(() => close());

  return root;
};

export default CommandPalette;
