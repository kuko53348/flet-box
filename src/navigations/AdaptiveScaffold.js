// navigations/AdaptiveScaffold.js
// The adaptive layout is what `Scaffold` does by default now: on a phone the
// left navigation becomes a Drawer and the right one is dropped; on a wide
// screen they are pinned sidebars. This module is kept so existing imports of
// `AdaptiveScaffold` keep working.
import { Scaffold } from "./Scaffold.js";

/** @deprecated Use `Scaffold`: it is adaptive by default. */
export const AdaptiveScaffold = Scaffold;

export default AdaptiveScaffold;
