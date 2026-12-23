/**
 * @file TreeView.js
 * @description Expandable tree with recursive node rendering.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { DraggBox } from "./DraggBox.js";
import { colors } from "../utils/themes.js";

import { toREM } from "../utils/units.js";
import { PILL, TAP_MINIMUM, shortId } from "../tools/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";

export const TreeView = (props = {}) => {
  let {
    data: dataProp,
    nodes: nodesProp = dataProp ?? [],
    onSelect,
    onToggle,
    // The tree's own name for the selection callback. `onPress` is the
    // framework-wide spelling and works here too — it receives the node.
    onPress: onPressProp,
    expandedNodes = [],
    indent = 16,
    showIcons = true,
    folderIcon = "folder",
    folderOpenIcon = "folder_open",
    fileIcon = "insert_drive_file",
    expandIcon = "chevron_right",
    collapseIcon = "expand_more",
    defaultExpanded = false,
    selectable = true,
    selectedNodeId = null,
    // A node can be dragged out of the tree and dropped on any DroppBox that
    // accepts `dragGroup`: that is how a builder moves a widget from the tree
    // to the canvas without a second protocol.
    draggable = false,
    dragGroup = "tree",

    // Color props for consistency
    bgColor = "transparent",
    hoverBgColor = colors.gray100,
    selectedBgColor = `${colors.primary}20`,
    textColor = colors.text,
    selectedTextColor = colors.primary,
    iconColor = colors.textSecondary,
    // Folders carry the brand tone, the same accent as the selected row. They
    // used to default to `colors.warning`, which made a neutral folder the only
    // alarm-coloured element in an otherwise grey tree.
    folderIconColor = colors.primary,
    borderColor = colors.border,

    // Spacing props
    nodePadding = `${toREM(8)} ${toREM(12)}`,
    nodeGap = 4,
    childrenGap = 4,
    borderRadius = 4,

    // Font props
    fontSize = 14,
    iconSize = 18,

    ariaLabel = "Árbol",

    // Animation
    transitionDuration = "0.2s",

    ...rest
  } = props;

  let currentNodes = nodesProp;
  let selectHandler = onSelect;
  let toggleHandler = onToggle;
  let expandedSet = new Set(expandedNodes);
  let currentSelectedId = selectedNodeId;
  let containerRef = null;
  let isRendering = false;
  // Roving tab stop: one Tab reaches the tree, the arrows move inside it.
  let activeId = null;
  let rowById = new Map();
  const treeId = `tree-${shortId()}`;

  // Initialize with default expanded if needed: top-level nodes only, as
  // documented — deeper groups stay closed until the reader opens them.
  if (defaultExpanded && expandedNodes.length === 0) {
    for (const node of currentNodes) {
      expandedSet.add(node.id);
    }
  }

  const collectAllIds = (nodeList) => {
    let ids = [];
    for (const node of nodeList) {
      ids.push(node.id);
      if (node.children && node.children.length) {
        ids = ids.concat(collectAllIds(node.children));
      }
    }
    return ids;
  };

  /** Rows in reading order, honouring what is expanded. */
  const visibleRows = () => {
    const rows = [];
    const walk = (list, level, parentId) => {
      for (const node of list) {
        rows.push({ node, level, parentId });
        if (node.children && node.children.length && expandedSet.has(node.id)) {
          walk(node.children, level + 1, node.id);
        }
      }
    };
    walk(currentNodes, 0, null);
    return rows;
  };

  const focusRow = (id) => {
    activeId = id;
    rowById.forEach((el, key) => el.setAttribute("tabindex", key === id ? "0" : "-1"));
    rowById.get(id)?.focus();
  };

  const toggleNode = (node) => {
    activeId = node.id;
    if (expandedSet.has(node.id)) expandedSet.delete(node.id);
    else expandedSet.add(node.id);
    if (toggleHandler) toggleHandler(node.id, expandedSet.has(node.id));
    rerender();
  };

  const selectNode = (node) => {
    currentSelectedId = node.id;
    activeId = node.id;
    const selectCb = selectHandler || onPressProp;
    if (selectCb) selectCb(node);
    rerender();
  };

  const renderNode = (node, level = 0) => {
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expandedSet.has(node.id);
    const isSelected = currentSelectedId === node.id;

    // Node wrapper
    const nodeWrapper = WidgetFactory({
      tag: "div",
      display: "flex",
      flexDirection: "column",
    });

    // Node row
    const nodeRow = WidgetFactory({
      tag: "div",
      role: "treeitem",
      id: `${treeId}-${node.id}`,
      "aria-level": level + 1,
      ...(hasChildren ? { "aria-expanded": String(isExpanded) } : null),
      ...(selectable ? { "aria-selected": String(isSelected) } : null),
      tabIndex: node.id === activeId ? 0 : -1,
      display: "flex",
      alignItems: "center",
      gap: toREM(nodeGap),
      cursor: selectable ? "pointer" : "default",
      backgroundColor: isSelected ? selectedBgColor : bgColor,
      padding: nodePadding,
      // A raw factory div is content-box, so without this the 40px touch
      // target was added on top of the 8px vertical padding and every row
      // measured 56px, spreading the tree far more than its 8px rhythm.
      boxSizing: "border-box",
      ...(selectable ? { minHeight: TAP_MINIMUM } : {}),
      borderRadius: toREM(borderRadius),
      marginLeft: toREM(level * indent),
      transition: `background-color ${transitionDuration} ease`,
    });

    // Add hover effect
    if (selectable && !isSelected) {
      nodeRow.addEventListener("mouseenter", () => {
        nodeRow.style.backgroundColor = hoverBgColor;
      });
      nodeRow.addEventListener("mouseleave", () => {
        nodeRow.style.backgroundColor = bgColor;
      });
    }

    // Selection handler
    if (selectable) {
      nodeRow.addEventListener("click", (e) => {
        e.stopPropagation();
        selectNode(node);
      });
    }

    // Expand/collapse button
    if (hasChildren) {
      const toggleBtn = WidgetFactory({
        tag: "div",
        width: "24px",
        height: "24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        borderRadius: "4px",
        transition: `background-color ${transitionDuration} ease`,
        child: WidgetFactory({
          tag: "span",
          className: "material-icons",
          fontSize: toREM(iconSize),
          color: iconColor,
          textContent: isExpanded ? collapseIcon : expandIcon,
        }),
      });

      // The treeitem carries the semantics; this is the mouse shortcut.
      toggleBtn.setAttribute("aria-hidden", "true");
      toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleNode(node);
      });

      nodeRow.appendChild(toggleBtn);
    } else {
      const spacer = WidgetFactory({
        tag: "div",
        width: "24px",
      });
      nodeRow.appendChild(spacer);
    }

    // Node icon
    if (showIcons) {
      let iconName = node.icon;
      if (!iconName) {
        if (hasChildren) {
          iconName = isExpanded ? folderOpenIcon : folderIcon;
        } else {
          iconName = fileIcon;
        }
      }

      const iconSpan = WidgetFactory({
        tag: "span",
        className: "material-icons",
        fontSize: toREM(iconSize + 2),
        color: node.iconColor || (hasChildren ? folderIconColor : iconColor),
        textContent: iconName,
      });
      // The icon is decoration: keep it out of the accessible name so the row
      // reads as the label, not "folder src".
      iconSpan.setAttribute("aria-hidden", "true");
      nodeRow.appendChild(iconSpan);
    }

    // Node label
    const labelSpan = WidgetFactory({
      tag: "span",
      flex: 1,
      minWidth: 0,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
      fontSize: toREM(fontSize),
      fontWeight: isSelected ? "bold" : "normal",
      color: isSelected ? selectedTextColor : textColor,
      textContent: node.label,
    });
    nodeRow.appendChild(labelSpan);

    // Badge
    if (node.badge) {
      const badge = WidgetFactory({
        tag: "div",
        // `danger` is the signal tone; the plate is the fill white words can
        // actually sit on (6.47:1 in the light theme, 10.02:1 in the dark one).
        backgroundColor: colors.dangerPlate,
        borderRadius: PILL,
        padding: "4px 8px",
        child: WidgetFactory({
          tag: "span",
          fontSize: "12px",
          color: colors.onSecondary,
          fontWeight: "bold",
          textContent: String(node.badge),
        }),
      });
      nodeRow.appendChild(badge);
    }

    nodeWrapper.appendChild(
      draggable
        ? DraggBox({
            group: dragGroup,
            data: node,
            cloneOnDrag: true,
            child: nodeRow,
          })
        : nodeRow,
    );

    // Children
    if (hasChildren && isExpanded) {
      const childrenContainer = WidgetFactory({
        tag: "div",
        role: "group",
        display: "flex",
        flexDirection: "column",
        gap: toREM(childrenGap),
      });

      node.children.forEach((child) => {
        childrenContainer.appendChild(renderNode(child, level + 1));
      });
      nodeWrapper.appendChild(childrenContainer);
    }

    rowById.set(node.id, nodeRow);
    return nodeWrapper;
  };

  const rerender = () => {
    if (isRendering || !containerRef) return;
    isRendering = true;
    const hadFocus = containerRef.contains(document.activeElement);
    if (activeId === null) activeId = currentNodes[0]?.id ?? null;
    rowById = new Map();

    // Clear container
    while (containerRef.firstChild) {
      containerRef.removeChild(containerRef.firstChild);
    }

    // Build wrapper
    const wrapper = WidgetFactory({
      tag: "div",
      display: "flex",
      flexDirection: "column",
      gap: toREM(childrenGap),
    });

    currentNodes.forEach((node) => {
      wrapper.appendChild(renderNode(node, 0));
    });

    containerRef.appendChild(wrapper);
    if (hadFocus && activeId) rowById.get(activeId)?.focus();
    isRendering = false;
  };

  // Main container using WidgetFactory
  const container = WidgetFactory({
    tag: "div",
    widgetName: "TreeView",
    role: "tree",
    "aria-label": ariaLabel,
    width: "100%",
    overflow: "auto",
    ...rest,
  });

  containerRef = container;
  rerender();

  // One Tab stop, then the WAI-ARIA tree keys.
  container.addEventListener("keydown", (event) => {
    const rows = visibleRows();
    if (!rows.length) return;
    const at = Math.max(0, rows.findIndex((entry) => entry.node.id === activeId));
    const entry = rows[at];
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        focusRow(rows[Math.min(rows.length - 1, at + 1)].node.id);
        return;
      case "ArrowUp":
        event.preventDefault();
        focusRow(rows[Math.max(0, at - 1)].node.id);
        return;
      case "Home":
        event.preventDefault();
        focusRow(rows[0].node.id);
        return;
      case "End":
        event.preventDefault();
        focusRow(rows[rows.length - 1].node.id);
        return;
      case "ArrowRight": {
        event.preventDefault();
        const hasChildren = entry.node.children && entry.node.children.length;
        if (hasChildren && !expandedSet.has(entry.node.id)) toggleNode(entry.node);
        else if (hasChildren) focusRow(entry.node.children[0].id);
        return;
      }
      case "ArrowLeft":
        event.preventDefault();
        if (expandedSet.has(entry.node.id)) toggleNode(entry.node);
        else if (entry.parentId) focusRow(entry.parentId);
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        if (selectable) selectNode(entry.node);
        else if (entry.node.children && entry.node.children.length) toggleNode(entry.node);
        return;
      default:
        return;
    }
  });

  // ========== PUBLIC METHODS ==========

  // NOTE: no `selectedId = null` default. The guard below tests `!== undefined`,
  // so a `null` default made it always true and every call wiped the selection.
  container.updateNodes = (newNodes, selectedId) => {
    // Reassign our own reference: mutating the caller's array in place
    // throws on frozen arrays and empties it for every other holder.
    currentNodes = newNodes;
    if (selectedId !== undefined) currentSelectedId = selectedId;
    rerender();
  };

  container.expandAll = () => {
    const allIds = collectAllIds(currentNodes);
    allIds.forEach((id) => expandedSet.add(id));
    rerender();
  };

  container.collapseAll = () => {
    expandedSet.clear();
    rerender();
  };

  container.expandTo = (nodeId) => {
    const findPath = (nodeList, targetId, path = []) => {
      for (const node of nodeList) {
        if (node.id === targetId) return [...path, node.id];
        if (node.children) {
          const res = findPath(node.children, targetId, [...path, node.id]);
          if (res) return res;
        }
      }
      return null;
    };
    const path = findPath(currentNodes, nodeId);
    if (path) {
      path.forEach((id) => expandedSet.add(id));
      rerender();
    }
  };

  container.collapseTo = (nodeId) => {
    const findPath = (nodeList, targetId, path = []) => {
      for (const node of nodeList) {
        if (node.id === targetId) return [...path, node.id];
        if (node.children) {
          const res = findPath(node.children, targetId, [...path, node.id]);
          if (res) return res;
        }
      }
      return null;
    };
    const path = findPath(currentNodes, nodeId);
    if (path) {
      // Keep only the path to target, remove deeper expansions
      const toKeep = new Set(path);
      for (const id of expandedSet) {
        if (!toKeep.has(id)) expandedSet.delete (id);
      }
      rerender();
    }
  };

  container.getExpanded = () => Array.from(expandedSet);
  container.getSelected = () => currentSelectedId;
  container.setSelected = (nodeId) => {
    currentSelectedId = nodeId;
    rerender();
    const selectCb = selectHandler || onPressProp;
    if (selectCb) {
      const findNode = (nodeList, targetId) => {
        for (const node of nodeList) {
          if (node.id === targetId) return node;
          if (node.children) {
            const found = findNode(node.children, targetId);
            if (found) return found;
          }
        }
        return null;
      };
      const node = findNode(currentNodes, nodeId);
      if (node) selectCb(node);
    }
  };

  composeUpdate(
    container,
    ["nodes", "data", "selectedNodeId", "expandedNodes", "onSelect", "onToggle", "onPress"],
    (next) => {
      let dirty = false;
      if (next.nodes !== undefined || next.data !== undefined) {
        const incoming = next.nodes ?? next.data;
        currentNodes = Array.isArray(incoming) ? incoming : [];
        dirty = true;
      }
      if (next.selectedNodeId !== undefined) {
        currentSelectedId = next.selectedNodeId;
        dirty = true;
      }
      if (next.expandedNodes !== undefined) {
        expandedSet = new Set(Array.isArray(next.expandedNodes) ? next.expandedNodes : []);
        dirty = true;
      }
      if (next.onSelect !== undefined) selectHandler = next.onSelect;
      if (next.onToggle !== undefined) toggleHandler = next.onToggle;
      if (next.onPress !== undefined) onPressProp = next.onPress;
      if (dirty) rerender();
    },
  );

  // No explicit ref call here: `ref` rides `...rest` into the factory,
  // which already invokes it once with the container.
  return container;
};

export default TreeView;
