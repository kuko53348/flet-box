/**
 * @file CodeEditor.js
 * @description Editable source editor with a syntax-highlighted underlay and line gutter.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { trapFocus } from "../utils/focusScope.js";
import { generateHighlightedHtml, syntaxPaletteFor } from "../utils/syntaxHighlight.js";
import { formatJavaScriptIndentation, javascriptIndentDepthAt } from "../utils/javascriptFormatter.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { setHtml } from "../utils/trustedTypes.js";

/**
 * Editable JavaScript source surface. A native textarea owns editing, selection,
 * IME and keyboard input; the framework highlighter paints underneath it.
 * @param {Object} [props]
 * @returns {HTMLElement}
 */
export const CodeEditor = (props = {}) => {
  const {
    value,
    code,
    onChange,
    onSave,
    onRestore,
    readOnly = false,
    readonly: readonlyAlias = false,
    disabled = false,
    lineNumbers = true,
    startingLineNumber = 1,
    lineNumberWidth = 48,
    height = 400,
    minHeight = 200,
    maxHeight,
    fontSize = 13,
    backgroundColor = colors.surface,
    color = colors.text,
    padding = 16,
    borderRadius = 12,
    label = "Code editor",
    showSnippets = true,
    autoCompletePairs = false,
    syntaxHighlight = true,
    indentSize = 2,
    formatOnSave = true,
    ...rest
  } = props;

  let currentCode = String(value ?? code ?? "");
  let currentReadOnly = Boolean(readOnly || readonlyAlias);
  let currentDisabled = Boolean(disabled);
  let currentAutoCompletePairs = Boolean(autoCompletePairs);
  let currentSyntaxHighlight = Boolean(syntaxHighlight);
  let currentIndentSize = Math.max(1, Math.min(8, Number(indentSize) || 2));
  let currentFormatOnSave = Boolean(formatOnSave);
  const editorTopInset = Number(padding) + 46;
  let onChangeHandler = onChange;
  let onSaveHandler = onSave;
  let onRestoreHandler = onRestore;
  const syntaxPalette = syntaxPaletteFor(backgroundColor);
  const root = WidgetFactory({
    tag: "div",
    widgetName: "CodeEditor",
    display: "flex",
    flexDirection: "column",
    width: "100%",
    height,
    minHeight,
    maxHeight,
    position: "relative",
    overflow: "hidden",
    border: "1px solid " + colors.border,
    borderRadius,
    backgroundColor,
    ...rest,
  });
  const surface = WidgetFactory({
    tag: "div",
    display: "flex",
    flex: 1,
    minHeight: 0,
    width: "100%",
    overflow: "hidden",
    backgroundColor,
  });
  const gutter = lineNumbers
    ? WidgetFactory({
        tag: "div",
        width: lineNumberWidth,
        flexShrink: 0,
        overflow: "hidden",
        padding: toREM(editorTopInset) + " 0 0",
        borderRight: "1px solid " + colors.border,
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
        fontSize: toREM(fontSize),
        lineHeight: "1.5",
        textAlign: "right",
        color: syntaxPalette.muted,
        userSelect: "none",
      })
    : null;
  const pane = WidgetFactory({
    tag: "div",
    position: "relative",
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    overflow: "hidden",
  });
  const highlighted = WidgetFactory({
    tag: "pre",
    position: "absolute",
    top: 0,
    left: 0,
    margin: 0,
    minWidth: "100%",
    minHeight: "100%",
    width: "max-content",
    padding: toREM(editorTopInset) + " " + toREM(padding) + " " + toREM(padding),
    boxSizing: "border-box",
    overflow: "visible",
    whiteSpace: "pre",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: toREM(fontSize),
    lineHeight: "1.5",
    color,
    pointerEvents: "none",
    transform: "translate(0, 0)",
  });
  const textarea = document.createElement("textarea");
  textarea.setAttribute("aria-label", String(label));
  textarea.setAttribute("data-fb-code-editor-input", "");
  textarea.spellcheck = false;
  textarea.wrap = "off";
  Object.assign(textarea.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    boxSizing: "border-box",
    resize: "none",
    border: "0",
    margin: "0",
    padding: toREM(editorTopInset) + " " + toREM(padding) + " " + toREM(padding),
    background: "transparent",
    color: "transparent",
    WebkitTextFillColor: "transparent",
    caretColor: color,
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: toREM(fontSize),
    lineHeight: "1.5",
    whiteSpace: "pre",
    overflow: "auto",
    tabSize: "2",
    outlineOffset: "-2px",
    zIndex: "1",
  });

  pane.append(highlighted, textarea);
  if (gutter) surface.append(gutter, pane);
  else surface.appendChild(pane);
  root.appendChild(surface);

  const snippetButton = document.createElement("button");
  snippetButton.type = "button";
  snippetButton.setAttribute("aria-label", "Insertar snippet");
  snippetButton.title = "Insertar snippet";
  snippetButton.textContent = "▤";
  snippetButton.disabled = currentReadOnly || currentDisabled;
  Object.assign(snippetButton.style, {
    width: toREM(38),
    height: toREM(38),
    display: showSnippets ? "grid" : "none",
    placeItems: "center",
    border: "1px solid " + colors.border,
    borderRadius: toREM(10),
    background: colors.surface,
    color: colors.text,
    fontSize: toREM(20),
    cursor: "pointer",
  });

  const pairButton = document.createElement("button");
  pairButton.type = "button";
  pairButton.disabled = currentReadOnly || currentDisabled;
  pairButton.textContent = "{}";
  pairButton.title = "Autocompletar pares: desactivado";
  pairButton.setAttribute("aria-label", "Autocompletar llaves y comillas");
  pairButton.setAttribute("aria-pressed", String(currentAutoCompletePairs));
  Object.assign(pairButton.style, {
    width: toREM(38),
    height: toREM(38),
    padding: "0 " + toREM(8),
    border: "1px solid " + colors.border,
    borderRadius: toREM(10),
    background: currentAutoCompletePairs ? colors.primary : colors.surface,
    color: currentAutoCompletePairs ? colors.onPrimary : colors.text,
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: toREM(14),
    cursor: "pointer",
  });
  pairButton.addEventListener("click", () => {
    currentAutoCompletePairs = !currentAutoCompletePairs;
    pairButton.setAttribute("aria-pressed", String(currentAutoCompletePairs));
    pairButton.title = "Autocompletar pares: " + (currentAutoCompletePairs ? "activado" : "desactivado");
    pairButton.style.background = currentAutoCompletePairs ? colors.primary : colors.surface;
    pairButton.style.color = currentAutoCompletePairs ? colors.onPrimary : colors.text;
  });

  const makeToolButton = (label, glyph) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.title = label;
    button.textContent = glyph;
    Object.assign(button.style, {
      width: toREM(38),
      height: toREM(38),
      display: "grid",
      placeItems: "center",
      padding: 0,
      border: "1px solid " + colors.border,
      borderRadius: toREM(10),
      background: colors.surface,
      color: colors.text,
      fontSize: toREM(20),
      cursor: "pointer",
    });
    return button;
  };
  const restoreButton = makeToolButton("Restaurar desde el lienzo", "↶");
  const saveButton = makeToolButton("Guardar código", "▣");
  const formatButton = makeToolButton("Ordenar indentación", "format_align_left");
  const formatIcon = document.createElement("span");
  formatIcon.className = "material-icons";
  formatIcon.textContent = "format_align_left";
  formatIcon.setAttribute("aria-hidden", "true");
  formatButton.replaceChildren(formatIcon);
  formatButton.addEventListener("click", () => {
    formatCurrentCode();
    closeTools();
    textarea.focus();
  });
  restoreButton.style.display = onRestoreHandler ? "grid" : "none";
  saveButton.style.display = onSaveHandler ? "grid" : "none";
  restoreButton.disabled = currentReadOnly || currentDisabled;
  saveButton.disabled = currentReadOnly || currentDisabled;
  formatButton.disabled = currentReadOnly || currentDisabled;
  restoreButton.addEventListener("click", () => {
    onRestoreHandler?. ();
    closeTools();
  });
  saveButton.addEventListener("click", () => {
    saveCurrentCode();
    closeTools();
  });

  const toolRow = document.createElement("div");
  toolRow.setAttribute("role", "group");
  toolRow.setAttribute("aria-label", "Herramientas del editor");
  Object.assign(toolRow.style, {
    position: "absolute",
    zIndex: "5",
    top: toREM(8),
    right: toREM(54),
    display: "none",
    alignItems: "center",
    gap: toREM(8),
    padding: toREM(4),
    border: "1px solid " + colors.border,
    borderRadius: toREM(14),
    background: colors.surface,
    boxShadow: "0 8px 24px rgba(0,0,0,.24)",
  });
  toolRow.append(restoreButton, saveButton, formatButton, snippetButton, pairButton);
  root.appendChild(toolRow);

  const menuButton = makeToolButton("Abrir herramientas del editor", "▦");
  const gridIcon = document.createElement("span");
  gridIcon.className = "material-icons";
  gridIcon.textContent = "grid_view";
  gridIcon.setAttribute("aria-hidden", "true");
  Object.assign(gridIcon.style, { fontSize: toREM(24), lineHeight: 1 });
  menuButton.replaceChildren(gridIcon);
  menuButton.setAttribute("aria-expanded", "false");
  Object.assign(menuButton.style, {
    position: "absolute",
    zIndex: "6",
    top: toREM(8),
    right: toREM(8),
    width: toREM(48),
    height: toREM(48),
    borderRadius: "50%",
    background: colors.primary,
    color: colors.onPrimary,
    boxShadow: "0 6px 18px rgba(0,0,0,.3)",
  });
  root.appendChild(menuButton);

  let releaseSnippetFocus = null;
  function setSnippetPanelOpen(open) {
    snippetPanel.style.display = open ? "flex" : "none";
    if (open && !releaseSnippetFocus) {
      releaseSnippetFocus = trapFocus(snippetPanel);
    } else if (!open && releaseSnippetFocus) {
      releaseSnippetFocus();
      releaseSnippetFocus = null;
    }
  }
  function closeTools() {
    toolRow.style.display = "none";
    menuButton.setAttribute("aria-expanded", "false");
    setSnippetPanelOpen(false);
    autocompletePanel.style.display = "none";
  }

  menuButton.addEventListener("click", () => {
    const open = toolRow.style.display === "none";
    toolRow.style.display = open ? "flex" : "none";
    menuButton.setAttribute("aria-expanded", String(open));
    if (!open) setSnippetPanelOpen(false);
  });

  const snippetPanel = document.createElement("section");
  snippetPanel.setAttribute("aria-label", "Biblioteca de snippets");
  Object.assign(snippetPanel.style, {
    position: "absolute",
    zIndex: "5",
    top: toREM(52),
    right: toREM(8),
    width: "min(360px, calc(100% - " + toREM(16) + "))",
    maxHeight: "min(68%, 560px)",
    display: "none",
    flexDirection: "column",
    gap: toREM(8),
    padding: toREM(12),
    overflow: "hidden",
    border: "1px solid " + colors.border,
    borderRadius: toREM(14),
    background: colors.surface,
    color: colors.text,
    boxShadow: "0 12px 36px rgba(0,0,0,.3)",
    boxSizing: "border-box",
  });
  const snippetHeading = document.createElement("div");
  snippetHeading.textContent = "Snippets de FletBox";
  Object.assign(snippetHeading.style, { fontWeight: "700", fontSize: toREM(14) });
  const snippetSearch = document.createElement("input");
  snippetSearch.type = "search";
  snippetSearch.placeholder = "Search by name or prefix…";
  snippetSearch.setAttribute("aria-label", "Search snippets");
  Object.assign(snippetSearch.style, {
    width: "100%",
    boxSizing: "border-box",
    padding: toREM(10),
    border: "1px solid " + colors.border,
    borderRadius: toREM(9),
    background: colors.background,
    color: colors.text,
    font: "inherit",
  });
  const snippetList = document.createElement("div");
  Object.assign(snippetList.style, {
    display: "flex",
    flexDirection: "column",
    gap: toREM(6),
    overflowY: "auto",
    minHeight: 0,
  });
  snippetPanel.append(snippetHeading, snippetSearch, snippetList);
  root.appendChild(snippetPanel);
  const autocompletePanel = document.createElement("section");
  autocompletePanel.setAttribute("aria-label", "Sugerencias de snippets");
  autocompletePanel.setAttribute("role", "listbox");
  Object.assign(autocompletePanel.style, {
    position: "absolute",
    zIndex: "7",
    right: toREM(8),
    width: "min(220px, calc(100% - " + toREM(16) + "))",
    maxHeight: "min(58%, 420px)",
    display: "none",
    flexDirection: "column",
    gap: toREM(8),
    padding: toREM(10),
    overflow: "hidden",
    border: "1px solid " + colors.border,
    borderRadius: toREM(14),
    background: colors.surface,
    color: colors.text,
    boxShadow: "0 12px 32px rgba(0,0,0,.32)",
    boxSizing: "border-box",
  });
  const autocompleteHeading = document.createElement("div");
  Object.assign(autocompleteHeading.style, {
    fontSize: toREM(12),
    fontWeight: "700",
    color: colors.textSecondary,
  });
  const autocompleteChips = document.createElement("div");
  Object.assign(autocompleteChips.style, {
    display: "flex",
    flexWrap: "wrap",
    alignContent: "flex-start",
    gap: toREM(6),
    overflowY: "auto",
    minHeight: 0,
  });
  autocompletePanel.append(autocompleteHeading, autocompleteChips);
  root.appendChild(autocompletePanel);
  const onOutsidePress = (event) => {
    if (
      !toolRow.contains(event.target) &&
      event.target !== menuButton &&
      !snippetPanel.contains(event.target) &&
      !autocompletePanel.contains(event.target)
    ) closeTools();
  };
  const onEditorEscape = (event) => {
    if (event.key === "Escape") {
      if (autocompletePanel.style.display !== "none") autocompletePanel.style.display = "none";
      else closeTools();
    }
  };
  document.addEventListener("pointerdown", onOutsidePress);
  document.addEventListener("keydown", onEditorEscape);

  let snippetLibrary = null;
  let snippetLoadPromise = null;
  const ensureSnippetLibrary = () => {
    if (snippetLibrary) return Promise.resolve(snippetLibrary);
    if (!snippetLoadPromise) {
      const snippetModuleUrl = new URL("../data/fletboxSnippets.js", import.meta.url);
      snippetLoadPromise = import(snippetModuleUrl.href).then(({ FLETBOX_SNIPPETS }) => {
        snippetLibrary = FLETBOX_SNIPPETS;
        return snippetLibrary;
      }).catch ((error) => {
        snippetLoadPromise = null;
        throw error;
      });
    }
    return snippetLoadPromise;
  };
  let autocompleteMatches = [];
  let activeAutocompleteIndex = 0;
  let autocompleteWordStart = 0;
  let autocompleteWordEnd = 0;
  let autocompleteRequest = 0;
  const selectAutocomplete = (item) => {
    if (!item || currentReadOnly || currentDisabled) return;
    textarea.setRangeText(item.body, autocompleteWordStart, autocompleteWordEnd, "end");
    autocompletePanel.style.display = "none";
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    textarea.focus();
  };
  const paintAutocompleteChips = () => {
    autocompleteChips.replaceChildren();
    autocompleteMatches.slice(0, 16).forEach((item, index) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.setAttribute("role", "option");
      chip.setAttribute("aria-selected", String(index === activeAutocompleteIndex));
      chip.textContent = item.prefix;
      chip.title = item.description + " · " + item.label;
      Object.assign(chip.style, {
        maxWidth: "100%",
        padding: toREM(7) + " " + toREM(10),
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        border: "1px solid " + colors.border,
        borderRadius: "999px",
        background: index === activeAutocompleteIndex ? colors.primary : colors.background,
        color: index === activeAutocompleteIndex ? colors.onPrimary : colors.text,
        font: "inherit",
        fontSize: toREM(12),
        cursor: "pointer",
      });
      chip.addEventListener("pointerdown", (event) => event.preventDefault());
      chip.addEventListener("click", () => selectAutocomplete(item));
      autocompleteChips.appendChild(chip);
    });
    autocompleteHeading.textContent = autocompleteMatches.length + " snippets · ↑ ↓ elegir · Enter insertar";
  };
  const updateAutocomplete = async() => {
    const request = ++autocompleteRequest;
    if (currentReadOnly || currentDisabled || textarea.selectionStart !== textarea.selectionEnd) {
      autocompletePanel.style.display = "none";
      return;
    }
    const beforeCaret = textarea.value.slice(0, textarea.selectionStart);
    const typed = /[A-Za-z_$][\w$.-]*$/.exec(beforeCaret);
    if (!typed || typed[0].length < 2) {
      autocompletePanel.style.display = "none";
      return;
    }
    try {
      await ensureSnippetLibrary();
    } catch {
      autocompletePanel.style.display = "none";
      return;
    }
    if (request !== autocompleteRequest) return;
    const caret = textarea.selectionStart;
    const currentBeforeCaret = textarea.value.slice(0, caret);
    const currentToken = /[A-Za-z_$][\w$.-]*$/.exec(currentBeforeCaret);
    if (!currentToken || currentToken[0].length < 2) {
      autocompletePanel.style.display = "none";
      return;
    }
    autocompleteWordStart = caret - currentToken[0].length;
    autocompleteWordEnd = caret;
    autocompleteMatches = snippetLibrary
      .filter((item) => item.prefix.toLowerCase().startsWith(currentToken[0].toLowerCase()))
      .slice(0, 16);
    if (!autocompleteMatches.length) {
      autocompletePanel.style.display = "none";
      return;
    }
    activeAutocompleteIndex = 0;
    paintAutocompleteChips();
    const lineIndex = currentBeforeCaret.split("\n").length - 1;
    const caretTop = editorTopInset + lineIndex * Number(fontSize) * 1.5 - textarea.scrollTop;
    autocompletePanel.style.display = "flex";
    const panelHeight = autocompletePanel.offsetHeight;
    const belowCaret = caretTop + 20;
    const top = belowCaret + panelHeight > root.clientHeight - 8
      ? Math.max(8, caretTop - panelHeight)
      : Math.max(8, belowCaret);
    autocompletePanel.style.top = toREM(top);
  };
  const renderSnippets = () => {
    snippetList.replaceChildren();
    const query = snippetSearch.value.trim().toLowerCase();
    const matches = (snippetLibrary || []).filter((item) =>
      (item.label + " " + item.prefix + " " + item.description).toLowerCase().includes(query)
    );
    snippetHeading.textContent = matches.length
      ? "Snippets de FletBox · " + matches.length
      : "No se encontraron snippets";
    for (const item of matches.slice(0, 80)) {
      const option = document.createElement("button");
      option.type = "button";
      option.textContent = item.prefix + " — " + item.description;
      option.title = item.label;
      Object.assign(option.style, {
        width: "100%",
        padding: toREM(10),
        border: "1px solid " + colors.border,
        borderRadius: toREM(9),
        background: colors.background,
        color: colors.text,
        textAlign: "left",
        font: "inherit",
        cursor: "pointer",
      });
      option.addEventListener("click", () => {
        if (currentReadOnly || currentDisabled) return;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        textarea.setRangeText(item.body, start, end, "end");
        textarea.dispatchEvent(new Event("input", { bubbles: true }));
        closeTools();
        textarea.focus();
      });
      snippetList.appendChild(option);
    }
  };
  snippetSearch.addEventListener("input", renderSnippets);
  snippetButton.addEventListener("click", async() => {
    if (snippetPanel.style.display !== "none") {
      setSnippetPanelOpen(false);
      return;
    }
    setSnippetPanelOpen(true);
    if (!snippetLibrary) {
      snippetHeading.textContent = "Cargando snippets…";
      try {
        await ensureSnippetLibrary();
      } catch {
        snippetHeading.textContent = "No se pudo cargar la biblioteca de snippets";
        snippetLoadPromise = null;
        return;
      }
    }
    renderSnippets();
    snippetSearch.focus();
  });

  const syncScroll = () => {
    highlighted.style.transform =
      "translate(" + - textarea.scrollLeft + "px, " + - textarea.scrollTop + "px)";
    if (gutter) gutter.scrollTop = textarea.scrollTop;
  };
  const paint = () => {
    const lines = currentCode.split("\n");
    if (currentSyntaxHighlight) {
      setHtml(highlighted, generateHighlightedHtml(currentCode, syntaxPalette) || "&nbsp;");
    } else {
      highlighted.textContent = currentCode || " ";
    }
    if (gutter) {
      gutter.replaceChildren();
      for (let index = 0; index < lines.length; index += 1) {
        const number = document.createElement("div");
        number.textContent = String(Number(startingLineNumber) + index);
        number.style.minHeight = toREM(fontSize * 1.5);
        number.style.padding =
          "0 " + toREM(padding / 2) + " 0 " + toREM(padding);
        gutter.appendChild(number);
      }
    }
    syncScroll();
  };

  function formatCurrentCode() {
    const source = textarea.value;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const formatted = formatJavaScriptIndentation(source, currentIndentSize);
    const nextStart = formatJavaScriptIndentation(source.slice(0, start), currentIndentSize).length;
    const nextEnd = formatJavaScriptIndentation(source.slice(0, end), currentIndentSize).length;
    textarea.value = formatted;
    textarea.setSelectionRange(Math.min(nextStart, formatted.length), Math.min(nextEnd, formatted.length));
    currentCode = formatted;
    paint();
    // Formatting that changed nothing is not a change: Ctrl+S on already
    // formatted source used to report a spurious onChange.
    if (formatted !== source) onChangeHandler?. (currentCode);
  }

  function saveCurrentCode() {
    if (currentFormatOnSave) formatCurrentCode();
    onSaveHandler?. (textarea.value);
  }

  textarea.value = currentCode;
  textarea.readOnly = currentReadOnly;
  textarea.disabled = currentDisabled;
  textarea.addEventListener("input", () => {
    currentCode = textarea.value;
    paint();
    onChangeHandler?. (currentCode);
    updateAutocomplete();
  });
  textarea.addEventListener("keyup", updateAutocomplete);
  textarea.addEventListener("scroll", syncScroll);
  textarea.addEventListener("keydown", (event) => {
    if (autocompletePanel.style.display !== "none" && autocompleteMatches.length) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const delta = event.key === "ArrowDown" ? 1 : -1;
        activeAutocompleteIndex = (activeAutocompleteIndex + delta + Math.min(16, autocompleteMatches.length)) % Math.min(16, autocompleteMatches.length);
        paintAutocompleteChips();
        return;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        selectAutocomplete(autocompleteMatches[activeAutocompleteIndex]);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        autocompletePanel.style.display = "none";
        return;
      }
    }
    if ((event.key === "}" || event.key === "]") && !currentReadOnly && !currentDisabled) {
      const source = textarea.value;
      const caret = textarea.selectionStart;
      const lineStart = source.lastIndexOf("\n", Math.max(0, caret - 1)) + 1;
      const beforeCaret = source.slice(lineStart, caret);
      if (/^[\t ]*$/.test(beforeCaret)) {
        const depth = javascriptIndentDepthAt(source, lineStart);
        const targetIndent = " ".repeat(Math.max(0, depth - 1) * currentIndentSize);
        if (beforeCaret !== targetIndent) {
          textarea.setRangeText(targetIndent, lineStart, caret, "end");
          textarea.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
    }
    if (!currentReadOnly && !currentDisabled && currentAutoCompletePairs) {
      const pairs = { "(": ")", "[": "]", "{": "}", "\"": "\"", "'": "'", "`": "`" };
      const closers = new Set(Object.values(pairs));
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      if (event.key === "Backspace" && start === end && start > 0) {
        const before = textarea.value[start - 1];
        if (pairs[before] && textarea.value[start] === pairs[before]) {
          event.preventDefault();
          textarea.setRangeText("", start - 1, start + 1, "end");
          textarea.dispatchEvent(new Event("input", { bubbles: true }));
          return;
        }
      }
      if (closers.has(event.key) && start === end && textarea.value[start] === event.key) {
        event.preventDefault();
        textarea.setSelectionRange(start + 1, start + 1);
        return;
      }
      if (pairs[event.key] && !event.altKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        const selected = textarea.value.slice(start, end);
        textarea.setRangeText(event.key + selected + pairs[event.key], start, end, "select");
        if (selected) textarea.setSelectionRange(start + 1, start + 1 + selected.length);
        else textarea.setSelectionRange(start + 1, start + 1);
        textarea.dispatchEvent(new Event("input", { bubbles: true }));
        return;
      }
    }
    if (event.key === "Enter" && !currentReadOnly && !currentDisabled) {
      event.preventDefault();
      const source = textarea.value;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const lineStart = source.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
      const line = source.slice(lineStart, source.indexOf("\n", lineStart) < 0 ? source.length : source.indexOf("\n", lineStart));
      const baseIndent = (/^[\t ]*/.exec(line) || [""])[0];
      const beforeCaret = source.slice(lineStart, start).trimEnd();
      const opener = /[\[{]$/.test(beforeCaret);
      const indent = baseIndent + (opener ? " ".repeat(currentIndentSize) : "");
      const following = source.slice(end);
      const closing = /^\s*([\]}])/.exec(following)?.[1];
      const opening = beforeCaret.at(-1);
      const pairedEmptyBlock = opener && ((opening === "{" && closing === "}") || (opening === "[" && closing === "]"));
      const insertion = pairedEmptyBlock
        ? "\n" + indent + "\n" + baseIndent
        : "\n" + indent;
      textarea.setRangeText(insertion, start, end, "end");
      if (pairedEmptyBlock) textarea.setSelectionRange(start + 1 + indent.length, start + 1 + indent.length);
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    if (event.key === "Tab" && !currentReadOnly && !currentDisabled) {
      event.preventDefault();
      const source = textarea.value;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const blockStart = source.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
      if (start !== end) {
        const lastSelected = Math.max(start, end - 1);
        const blockEndStart = source.lastIndexOf("\n", lastSelected) + 1;
        const nextNewline = source.indexOf("\n", blockEndStart);
        const blockEnd = nextNewline < 0 ? source.length : nextNewline;
        const block = source.slice(blockStart, blockEnd);
        const lines = block.split("\n");
        let removedBeforeStart = 0;
        let removedTotal = 0;
        const changed = lines.map((line, index) => {
          if (event.shiftKey) {
            const leading = /^[\t ]*/.exec(line)[0];
            const remove = Math.min(currentIndentSize, leading.length);
            removedTotal += remove;
            if (index === 0) removedBeforeStart = Math.min(remove, start - blockStart);
            return line.slice(remove);
          }
          return " ".repeat(currentIndentSize) + line;
        }).join("\n");
        textarea.setRangeText(changed, blockStart, blockEnd, "preserve");
        const nextStart = event.shiftKey ? Math.max(blockStart, start - removedBeforeStart) : start + currentIndentSize;
        const nextEnd = event.shiftKey ? Math.max(nextStart, end - removedTotal) : end + currentIndentSize * lines.length;
        textarea.setSelectionRange(nextStart, nextEnd);
      } else if (event.shiftKey) {
        const linePrefix = source.slice(blockStart, start);
        const remove = Math.min(currentIndentSize, (/^[\t ]*/.exec(linePrefix) || [""])[0].length);
        if (remove) {
          textarea.setRangeText("", blockStart, blockStart + remove, "end");
          textarea.setSelectionRange(Math.max(blockStart, start - remove), Math.max(blockStart, start - remove));
        }
      } else {
        textarea.setRangeText(" ".repeat(currentIndentSize), start, end, "end");
      }
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === "f") {
      event.preventDefault();
      formatCurrentCode();
      return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      saveCurrentCode();
    }
  });
  paint();

  const updateCode = (next) => {
    currentCode = String(next ?? "");
    textarea.value = currentCode;
    paint();
  };
  root.updateCode = updateCode;
  root.getValue = () => textarea.value;
  root.focus = () => textarea.focus();
  root.setReadOnly = (next) => {
    currentReadOnly = Boolean(next);
    textarea.readOnly = currentReadOnly;
  };
  composeUpdate(root, ["value", "code", "onChange", "onSave", "onRestore", "readOnly", "readonly", "label", "disabled", "showSnippets", "autoCompletePairs", "syntaxHighlight", "indentSize", "formatOnSave"], (nextProps) => {
    if ("value" in nextProps || "code" in nextProps) {
      updateCode(nextProps.value ?? nextProps.code ?? "");
    }
    if ("onChange" in nextProps) onChangeHandler = nextProps.onChange;
    if ("onSave" in nextProps) onSaveHandler = nextProps.onSave;
    if ("onRestore" in nextProps) onRestoreHandler = nextProps.onRestore;
    if ("readOnly" in nextProps || "readonly" in nextProps) {
      root.setReadOnly(nextProps.readOnly ?? nextProps.readonly);
    }
    if ("label" in nextProps) {
      textarea.setAttribute("aria-label", String(nextProps.label ?? "Code editor"));
    }
    if ("disabled" in nextProps) {
      currentDisabled = Boolean(nextProps.disabled);
      textarea.disabled = currentDisabled;
    }
    snippetButton.disabled = currentReadOnly || currentDisabled;
    pairButton.disabled = currentReadOnly || currentDisabled;
    restoreButton.disabled = currentReadOnly || currentDisabled;
    saveButton.disabled = currentReadOnly || currentDisabled;
    formatButton.disabled = currentReadOnly || currentDisabled;
    restoreButton.style.display = onRestoreHandler ? "grid" : "none";
    saveButton.style.display = onSaveHandler ? "grid" : "none";
    if ("autoCompletePairs" in nextProps) {
      currentAutoCompletePairs = Boolean(nextProps.autoCompletePairs);
      pairButton.setAttribute("aria-pressed", String(currentAutoCompletePairs));
      pairButton.title = "Autocompletar pares: " + (currentAutoCompletePairs ? "activado" : "desactivado");
      pairButton.style.background = currentAutoCompletePairs ? colors.primary : colors.surface;
      pairButton.style.color = currentAutoCompletePairs ? colors.onPrimary : colors.text;
    }
    if ("syntaxHighlight" in nextProps) {
      currentSyntaxHighlight = Boolean(nextProps.syntaxHighlight);
      paint();
    }
    if ("indentSize" in nextProps) currentIndentSize = Math.max(1, Math.min(8, Number(nextProps.indentSize) || 2));
    if ("formatOnSave" in nextProps) currentFormatOnSave = Boolean(nextProps.formatOnSave);
    if ("showSnippets" in nextProps) {
      snippetButton.style.display = nextProps.showSnippets ? "grid" : "none";
      if (!nextProps.showSnippets) setSnippetPanelOpen(false);
    }
  });
  root.onUnmount(() => {
    setSnippetPanelOpen(false);
    textarea.removeEventListener("scroll", syncScroll);
    textarea.removeEventListener("keyup", updateAutocomplete);
    document.removeEventListener("pointerdown", onOutsidePress);
    document.removeEventListener("keydown", onEditorEscape);
  });
  return root;
};

export default CodeEditor;
