/**
 * @file Alert.js
 * @description An inline banner: the message that belongs in the page, not in
 * a modal dialog or a toast.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Icon } from "./Icon.js";
import { Text } from "./Text.js";
import { colors } from "../utils/themes.js";

/**
 * The colour and icon of one kind of alert, read from the live palette (a
 * module-scope copy would freeze the boot theme).
 *
 * @param {"info"|"success"|"warning"|"error"} type
 * @returns {{ bg: string, ink: string, icon: string, role: string }}
 */
const toneFor = (type) => {
  switch (type) {
    case "success":
      return { bg: colors.successBg, ink: colors.successStrong, icon: "check_circle", role: "status" };
    case "warning":
      return { bg: colors.warningBg, ink: colors.warningStrong, icon: "warning", role: "status" };
    case "error":
      return { bg: colors.errorBg, ink: colors.dangerStrong, icon: "error", role: "alert" };
    case "info":
    default:
      return { bg: colors.infoBg, ink: colors.infoStrong, icon: "info", role: "status" };
  }
};

/**
 * An inline alert banner.
 *
 * The plate is the type's own background token and the icon and title use its
 * strong ink; the message stays in the body ink, because a feedback colour is a
 * plate, not a sentence. A dismissible one removes itself after `onDismiss`.
 *
 * @param {Object} [props]
 * @param {"info"|"success"|"warning"|"error"} [props.type="info"] - What it is saying.
 * @param {string|null} [props.title=null] - Bold first line.
 * @param {string|HTMLElement|null} [props.message=null] - The body.
 * @param {HTMLElement|null} [props.action=null] - Usually a small Button, after the copy.
 * @param {string} [props.icon] - Material icon; the type decides when omitted.
 * @param {boolean} [props.dismissible=false] - Draw a close button.
 * @param {Function} [props.onDismiss] - Called after the close button removes it.
 * @returns {HTMLElement} The root.
 */
export const Alert = (props = {}) => {
  const {
    type = "info",
    title = null,
    message = null,
    action = null,
    icon,
    dismissible = false,
    onDismiss,
    ...rest
  } = props;

  const tone = toneFor(type);

  const root = WidgetFactory({
    tag: "div",
    widgetName: "Alert",
    role: tone.role,
    display: "flex",
    alignItems: "flex-start",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: tone.bg,
    color: colors.text,
    ...rest,
  });

  root.appendChild(Icon({ name: icon || tone.icon, size: 20, color: tone.ink }));

  const copy = [];
  if (title) {
    copy.push(Text({ text: title, size: 14, weight: 600, color: tone.ink }));
  }
  if (message) {
    copy.push(
      typeof message === "string"
        ? Text({ text: message, size: 14, color: colors.text, lineHeight: 1.5 })
        : message,
    );
  }
  if (action) copy.push(action);
  root.appendChild(
    WidgetFactory({
      tag: "div",
      flex: 1,
      minWidth: 0,
      display: "flex",
      flexDirection: "column",
      gap: 4,
      children: copy,
    }),
  );

  if (dismissible) {
    root.appendChild(
      WidgetFactory({
        tag: "button",
        type: "button",
        "aria-label": "Cerrar aviso",
        width: 40,
        height: 40,
        marginTop: -8,
        marginRight: -8,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        border: "none",
        backgroundColor: "transparent",
        borderRadius: 999,
        cursor: "pointer",
        flexShrink: 0,
        child: Icon({ name: "close", size: 18, color: tone.ink }),
        onPress: () => {
          root.remove();
          if (typeof onDismiss === "function") onDismiss();
        },
      }),
    );
  }

  return root;
};

export default Alert;
