/**
 * @file Pagination.js
 * @description Page-number control built from Buttons inside a Row.
 */
import { JoinedGroup } from "./JoinedGroup.js";
import { Column } from "./Column.js";
import { Button } from "./Button.js";
import { Text } from "./Text.js";
import { Icon } from "./Icon.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { TAP_MINIMUM } from "../tools/scale.js";
import { composeUpdate } from "../utils/composeUpdate.js";

export const Pagination = (props = {}) => {
  let {
    totalItems = 0,
    pageSize = 10,
    currentPage,
    current: currentAlias,
    onPageChange,
    showFirstLast = true,
    showPrevNext = true,
    maxButtons = 5,
    variant = "outlined",
    color = colors.primary,
    size = "medium",
    disabled = false,
    showTotal = true,
    label = "Page",
    ...rest
  } = props;

  // FIX [PAGINATION-1]: pageSize:0 → division by zero → totalPages=Infinity.
  // maxButtons:0 → getPageNumbers returns [] but the ellipsis logic still adds
  // boundary buttons. Guard both.
  const rawSafePageSize = (v) => (v > 0 ? Math.max(1, Math.floor(v)) : 1);
  const rawSafeMaxButtons = (v) => (v > 0 ? Math.max(1, Math.floor(v)) : 1);
  let safePageSize = rawSafePageSize(pageSize);
  let safeMaxButtons = rawSafeMaxButtons(maxButtons);
  let totalPages = Math.ceil(totalItems / safePageSize);
  if (totalPages <= 1) return null;

  // `current` is accepted as an alias for `currentPage`: it is the name
  // every other pager uses, and silently ignoring it left demos painted on
  // page 1 while their caption said page 2.
  // NaN and fractions are not pages: Math.max(NaN, 1) is NaN, which used to
  // leave the strip with no numbers and no active button at all.
  const clampPage = (v) => {
    const n = Math.floor(Number(v));
    if (!Number.isFinite(n)) return 1;
    return Math.min(Math.max(n, 1), Math.max(1, totalPages));
  };
  let current = clampPage(currentPage ?? currentAlias ?? 1);

  const recomputePages = () => {
    safePageSize = rawSafePageSize(pageSize);
    totalPages = Math.ceil(totalItems / safePageSize);
    current = clampPage(current);
  };

  const handlePageChange = (page) => {
    if (disabled) return;
    const target = Math.floor(Number(page));
    if (!Number.isFinite(target)) return;
    if (target === current) return;
    if (target < 1 || target > totalPages) return;
    current = target;
    if (onPageChange) onPageChange(current);
    // The strip is the only thing that says which page you are on: leaving it
    // painted on page 1 after reporting page 2 is a control that lies.
    render();
  };

  const getPageNumbers = () => {
    const pages = [];
    let start = Math.max(1, current - Math.floor(safeMaxButtons / 2));
    let end = Math.min(totalPages, start + safeMaxButtons - 1);

    if (end - start + 1 < safeMaxButtons) {
      start = Math.max(1, end - safeMaxButtons + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  // Every size is at least TAP_MINIMUM units tall: a page number is a thumb
  // target, and the strip may only get smaller by type and gap, never below the
  // 40-unit floor the rest of the framework holds itself to.
  const sizes = {
    small: { buttonSize: TAP_MINIMUM, fontSize: 12, iconSize: 16, gap: 4 },
    medium: { buttonSize: TAP_MINIMUM, fontSize: 14, iconSize: 20, gap: 6 },
    large: { buttonSize: 48, fontSize: 16, iconSize: 24, gap: 8 },
  };
  let sz = sizes[size] || sizes.medium;

  let buttonBase = {
    minWidth: toREM(sz.buttonSize),
    height: toREM(sz.buttonSize),
    padding: "0",
    fontSize: toREM(sz.fontSize),
  };

  const createPageButton = (page, isActive = false) => {
    const buttonVariant = isActive ? "filled" : variant;
    // The active page is a primary plate, so its number is the theme's ink. It
    // is disabled only to say "you are already here" — disabling it made Button
    // repaint the plate grey and the number grey, erasing the accent.
    const buttonColor = isActive ? colors.onPrimary : colors.textSecondary;

    return Button({
      text: String(page),
      // The plate is the only thing that says "this is the page you are on", and a
      // colour is not something a reader hears. `aria-current` is the same fact in
      // the accessibility tree.
      ...(isActive ? { "aria-current": "page" } : null),
      variant: buttonVariant,
      borderRadius: 0,
      bgColor: isActive ? color : "transparent",
      color: buttonColor,
      size: size,
      ...buttonBase,
      onPress: () => handlePageChange(page),
      disabled: disabled,
    });
  };

  const createIconButton = (iconName, onClick, isDisabled = false) => {
    // A glyph button has no text to read. The `Icon` inside is decoration — the
    // ligature would be spoken as `chevron_left` — so the name belongs to the
    // button, and these five glyphs are the whole vocabulary this strip uses.
    const glyphNames = {
      first_page: "First page",
      last_page: "Last page",
      chevron_left: "Previous page",
      chevron_right: "Next page",
    };

    return Button({
      "aria-label": glyphNames[iconName] || "Page",
      color: colors.textSecondary,
      child: Icon({
        name: iconName,
        size: sz.iconSize,
        color: colors.textSecondary,
      }),
      variant: variant,
      borderRadius: 0,
      size: size,
      ...buttonBase,
      onPress: onClick,
      disabled: disabled || isDisabled,
      disableTransform: true,
    });
  };

  // The strip itself: one joined row, scrollable when narrow (wrapping it
  // would break the seams JoinedGroup assigns per position).
  const strip = JoinedGroup({
    widgetName: "Pagination",
    alignItems: "center",
    justifyContent: "safe center",
    flexWrap: "nowrap",
    overflowX: "auto",
    joined: true,
    grow: false,
  });

  // The pager block: the strip on top, the range summary BELOW it. The
  // summary used to be one more segment inside the joined strip, where its
  // ~180 units of text forced the buttons into horizontal scroll on any
  // narrow card — the pages you need were the ones pushed off-screen.
  const container = Column({
    widgetName: "Pagination",
    // A row of bare numbers is not a landmark. Named, it is something a reader can
    // jump to, jump past, and understand the buttons inside.
    role: "navigation",
    "aria-label": "Pagination",
    gap: 8,
    alignItems: "center",
    children: [strip],
    ...rest,
  });

  const render = () => {
    // Construction returns null for a single page, so a shrink through
    // update() must empty the strip the same way: painting page 1 of 1 (or a
    // live Next button over zero pages) contradicts the constructor.
    if (totalPages <= 1) {
      strip.update({ children: [] });
      container.update({ children: [strip] });
      return;
    }
    const buttons = [];
    const pageNumbers = getPageNumbers();
    // First button
    if (showFirstLast && totalPages > 1) {
      buttons.push(
        createIconButton("first_page", () => handlePageChange(1), current === 1),
      );
    }

    // Previous button
    if (showPrevNext) {
      buttons.push(
        createIconButton(
          "chevron_left",
          () => handlePageChange(current - 1),
          current === 1,
        ),
      );
    }

    // Page numbers
    // The ellipsis is a segment like any other: a bare Text node inside the
    // joined strip got its own bordered, squeezed segment and read as stray
    // ticks between the numbers. A disabled text-variant Button keeps the
    // strip's rhythm and stays out of the tab order.
    const createEllipsis = () =>
      Button({
        text: "...",
        "aria-hidden": "true",
        variant: "text",
        borderRadius: 0,
        size: size,
        ...buttonBase,
        disabled: true,
      });
    if (pageNumbers[0] > 1) {
      buttons.push(createPageButton(1));
      if (pageNumbers[0] > 2) {
        buttons.push(createEllipsis());
      }
    }

    pageNumbers.forEach((page) => {
      buttons.push(createPageButton(page, page === current));
    });

    if (pageNumbers[pageNumbers.length - 1] < totalPages) {
      if (pageNumbers[pageNumbers.length - 1] < totalPages - 1) {
        buttons.push(createEllipsis());
      }
      buttons.push(createPageButton(totalPages));
    }

    // Next button
    if (showPrevNext) {
      buttons.push(
        createIconButton(
          "chevron_right",
          () => handlePageChange(current + 1),
          current === totalPages,
        ),
      );
    }

    // Last button
    if (showFirstLast && totalPages > 1) {
      buttons.push(
        createIconButton(
          "last_page",
          () => handlePageChange(totalPages),
          current === totalPages,
        ),
      );
    }

    // Total info, below the strip (see the container note): the range the
    // current page covers, updated on every render.
    let infoEl = null;
    if (showTotal && totalItems > 0) {
      const start = (current - 1) * safePageSize + 1;
      const end = Math.min(current * safePageSize, totalItems);
      infoEl = Text({
        text: `${label} ${current} of ${totalPages} (${start}-${end} of ${totalItems})`,
        size: sz.fontSize - 2,
        color: colors.textSecondary,
      });
    }
    strip.update({ children: buttons });
    container.update({ children: infoEl ? [strip, infoEl] : [strip] });
  };

  render();

  // Controlled page: update({currentPage}) moves the strip without firing
  // onPageChange (the caller drove it), and totalItems/pageSize re-derive
  // the page count instead of landing as junk styles on the root.
  composeUpdate(
    container,
    ["currentPage", "current", "totalItems", "pageSize", "onPageChange", "disabled", "size", "showFirstLast", "showPrevNext", "maxButtons", "showTotal", "label", "variant", "color"],
    (next) => {
      let changed = false;
      if (next.totalItems !== undefined) { totalItems = next.totalItems; changed = true; }
      if (next.pageSize !== undefined) { pageSize = next.pageSize; changed = true; }
      if (changed) recomputePages();
      if (next.maxButtons !== undefined) {
        maxButtons = next.maxButtons;
        safeMaxButtons = rawSafeMaxButtons(maxButtons);
        changed = true;
      }
      // The alias applies first and currentPage overrides it, matching the
      // constructor's `currentPage ?? current`: the reverse order let
      // update({current, currentPage}) land on the alias instead.
      if (next.current !== undefined) {
        current = clampPage(next.current);
        changed = true;
      }
      if (next.currentPage !== undefined) {
        current = clampPage(next.currentPage);
        changed = true;
      }
      if (next.disabled !== undefined) { disabled = Boolean(next.disabled); changed = true; }
      if (next.size !== undefined) {
        size = next.size;
        sz = sizes[size] || sizes.medium;
        buttonBase = {
          minWidth: toREM(sz.buttonSize),
          height: toREM(sz.buttonSize),
          padding: "0",
          fontSize: toREM(sz.fontSize),
        };
        changed = true;
      }
      if (next.showFirstLast !== undefined) { showFirstLast = Boolean(next.showFirstLast); changed = true; }
      if (next.showPrevNext !== undefined) { showPrevNext = Boolean(next.showPrevNext); changed = true; }
      if (next.showTotal !== undefined) { showTotal = Boolean(next.showTotal); changed = true; }
      if (next.label !== undefined) { label = next.label; changed = true; }
      if (next.variant !== undefined) { variant = next.variant; changed = true; }
      if (next.color !== undefined) { color = next.color; changed = true; }
      if (next.onPageChange !== undefined) onPageChange = next.onPageChange;
      if (changed) render();
    },
  );
  container.setPage = handlePageChange;
  container.getPage = () => current;

  return container;
};

export default Pagination;
