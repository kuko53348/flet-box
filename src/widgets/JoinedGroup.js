/**
 * @file JoinedGroup.js
 * @description One container that makes its children read as a single joined
 * piece: with `joined: true` (the default) the outer corners take the large
 * radius (32) and the seams between neighbours stay tight (16), because
 * joined siblings sit flush against each other. Each child is wrapped in a
 * clipping shell carrying that position's radius, so the system applies to
 * anything — buttons, cards, list rows — not only to buttons.
 *
 * With `joined: false` the children keep their own radii and a gap returns
 * between them. `direction: "column"` flips the long axis for lists: the
 * top child rounds its top corners, the bottom child its bottom ones.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Container } from "./Container.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { OUTER_RADIUS, SEAM_RADIUS } from "../utils/radii.js";

/**
 * A flex row (or column) whose children join into one surface.
 *
 * @param {Object} [props]
 * @param {Array} [props.children=[]] - Widgets to join, in order.
 * @param {boolean} [props.joined=true] - Flush siblings with position-based radii; false keeps each child's own radius and a gap.
 * @param {"row" | "column"} [props.direction="row"] - Layout axis the radii follow.
 * @param {number} [props.outerRadius=32] - Radius of the two outer corners.
 * @param {number} [props.seamRadius=16] - Radius at every seam between neighbours.
 * @param {number} [props.gap=8] - Gap used while not joined, in framework units.
 * @param {boolean} [props.grow=true] - Row children share the group width equally; false hugs content.
 * @param {boolean} [props.bordered=false] - One outer frame (gray500) around the whole group with hairline separators between children, instead of per-child clipped shells.
 * @returns {HTMLElement} The group root.
 */
export const JoinedGroup = (props = {}) => {
  const {
    children = [],
    joined = true,
    direction = "row",
    outerRadius = OUTER_RADIUS,
    seamRadius = SEAM_RADIUS,
    gap = 8,
    grow = true,
    bordered = false,
    ...rest
  } = props;

  let items = children;
  let isJoined = joined;
  let axis = direction;
  let outer = outerRadius;
  let seam = seamRadius;
  let seamGap = gap;
  let growRow = grow;
  let isBordered = bordered;

  const radiusFor = (index, count) => {
    if (!isJoined) return undefined;
    if (count === 1) return outer;
    const o = outer;
    const s = seam;
    if (axis === "column") {
      if (index === 0) return `${o}px ${o}px ${s}px ${s}px`;
      if (index === count - 1) return `${s}px ${s}px ${o}px ${o}px`;
      return s;
    }
    if (index === 0) return `${o}px ${s}px ${s}px ${o}px`;
    if (index === count - 1) return `${s}px ${o}px ${o}px ${s}px`;
    return s;
  };

  const rebuild = () => {
    group.replaceChildren();
    group.style.flexDirection = axis;
    // The construction-time flexDirection lives in _originalProps and the
    // factory re-applies it on the next unrelated update, reverting a live
    // direction change back to row. Keep the record honest.
    if (group._originalProps) group._originalProps.flexDirection = axis;
    group.style.gap = toREM(isBordered ? 0 : isJoined ? 2 : seamGap);
    group.style.border = isBordered ? `1px solid ${colors.gray500}` : "";
    group.style.borderRadius = isBordered ? (axis === "row" ? "999px" : `${outer}px`) : "";
    // Sin borde, no pisar el overflow que pidió el caller (p. ej. el scroll
    // horizontal de Pagination): el reset lo borraba en cada rebuild.
    group.style.overflow = isBordered ? "hidden" : (rest.overflow || "");
    if (!isBordered && rest.overflowX) group.style.overflowX = rest.overflowX;
    group.style.backgroundColor = isBordered ? colors.card : "";
    const visible = items.filter(Boolean);
    visible.forEach((child, index) => {
      if (isBordered) {
        const last = index === visible.length - 1;
        group.appendChild(
          Container({
            ...(axis === "row" && growRow ? { flex: 1 } : {}),
            // Segments keep their natural size: shrinking wrappers below the
            // child's own min-width squeezed joined buttons into each other.
            flexShrink: 0,
            ...(!last
              ? axis === "row"
                ? { borderRight: `1px solid ${colors.border}` }
                : { borderBottom: `1px solid ${colors.border}` }
              : {}),
            child,
          }),
        );
        return;
      }
      const radius = radiusFor(index, visible.length);
      if (!isJoined || !radius) {
        group.appendChild(child);
        return;
      }
      group.appendChild(
        Container({
          ...(axis === "row" && growRow ? { flex: 1 } : {}),
          flexShrink: 0,
          borderRadius: radius,
          overflow: "hidden",
          child,
        }),
      );
    });
  };

  const group = WidgetFactory({
    widgetName: "JoinedGroup",
    display: "flex",
    flexDirection: axis,
    width: "100%",
    ...rest,
  });

  rebuild();

  composeUpdate(
    group,
    ["children", "joined", "direction", "outerRadius", "seamRadius", "gap", "grow", "bordered"],
    (next) => {
      if (next.children !== undefined) items = next.children;
      if (next.joined !== undefined) isJoined = next.joined;
      if (next.direction !== undefined) axis = next.direction;
      if (next.outerRadius !== undefined) outer = next.outerRadius;
      if (next.seamRadius !== undefined) seam = next.seamRadius;
      if (next.gap !== undefined) seamGap = next.gap;
      if (next.grow !== undefined) growRow = next.grow;
      if (next.bordered !== undefined) isBordered = next.bordered;
      rebuild();
    },
  );

  return group;
};

export default JoinedGroup;
