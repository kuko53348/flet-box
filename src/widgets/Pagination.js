/**
 * @file Pagination.js
 * @description Page-number control built from Buttons inside a Row.
 */
import { JoinedGroup } from "./JoinedGroup.js";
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
    currentPage = 1,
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
  let safePageSize = pageSize > 0 ? pageSize : 1;
  let safeMaxButtons = maxButtons > 0 ? maxButtons : 1;
  let totalPages = Math.ceil(totalItems / safePageSize);
  if (totalPages <= 1) return null;

  let current = Math.min(Math.max(currentPage, 1), totalPages);

  const recomputePages = () => {
    safePageSize = pageSize > 0 ? pageSize : 1;
    totalPages = Math.ceil(totalItems / safePageSize);
    current = Math.min(Math.max(current, 1), Math.max(1, totalPages));
  };

  const handlePageChange = (page) => {
    if (disabled) return;
    if (page === current) return;
    if (page < 1 || page > totalPages) return;
    current = page;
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

  // Main container: a joined group, so the strip reads as one container
  // (pill ends, tight seams) whatever the page count.
  const container = JoinedGroup({
    widgetName: "Pagination",
    // A row of bare numbers is not a landmark. Named, it is something a reader can
    // jump to, jump past, and understand the buttons inside.
    role: "navigation",
    "aria-label": "Pagination",
    alignItems: "center",
    // One row, scrollable when narrow: wrapping a joined strip breaks its
    // seams (radii are assigned per position in a single row) and squeezed
    // the buttons over each other. `safe center` keeps the strip reachable.
    justifyContent: "safe center",
    flexWrap: "nowrap",
    overflowX: "auto",
    joined: true,
    grow: false,
    ...rest,
  });

  const render = () => {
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
    if (pageNumbers[0] > 1) {
      buttons.push(createPageButton(1));
      if (pageNumbers[0] > 2) {
        buttons.push(
          Text({
            text: "...",
            // The skipped pages are a visual ellipsis: spoken as "dot dot dot" it is
            // noise, and the jump is already implied by the numbers around it.
            "aria-hidden": "true",
            size: sz.fontSize,
            color: colors.textSecondary,
          }),
        );
      }
    }

    pageNumbers.forEach((page) => {
      buttons.push(createPageButton(page, page === current));
    });

    if (pageNumbers[pageNumbers.length - 1] < totalPages) {
      if (pageNumbers[pageNumbers.length - 1] < totalPages - 1) {
        buttons.push(
          Text({
            text: "...",
            // The skipped pages are a visual ellipsis: spoken as "dot dot dot" it is
            // noise, and the jump is already implied by the numbers around it.
            "aria-hidden": "true",
            size: sz.fontSize,
            color: colors.textSecondary,
          }),
        );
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

    // Total info
    if (showTotal && totalItems > 0) {
      const start = (current - 1) * safePageSize + 1;
      const end = Math.min(current * safePageSize, totalItems);
      const infoText = `${label} ${current} of ${totalPages} (${start}-${end} of ${totalItems})`;
      const info = Text({
        text: infoText,
        size: sz.fontSize - 2,
        color: colors.textSecondary,
        marginLeft: sz.gap * 2,
      });
      buttons.push(info);
    }
    container.update({ children: buttons });
  };

  render();

  // Controlled page: update({currentPage}) moves the strip without firing
  // onPageChange (the caller drove it), and totalItems/pageSize re-derive
  // the page count instead of landing as junk styles on the root.
  composeUpdate(
    container,
    ["currentPage", "totalItems", "pageSize", "onPageChange", "disabled", "size", "showFirstLast", "showPrevNext", "maxButtons", "showTotal", "label", "variant", "color"],
    (next) => {
      let changed = false;
      if (next.totalItems !== undefined) { totalItems = next.totalItems; changed = true; }
      if (next.pageSize !== undefined) { pageSize = next.pageSize; changed = true; }
      if (changed) recomputePages();
      if (next.maxButtons !== undefined) {
        maxButtons = next.maxButtons;
        safeMaxButtons = maxButtons > 0 ? maxButtons : 1;
        changed = true;
      }
      if (next.currentPage !== undefined) {
        current = Math.min(Math.max(next.currentPage, 1), Math.max(1, totalPages));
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
