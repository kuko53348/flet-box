# SettingsScreen

The default Settings page of a new app: appearance (theme, icons, background,
language, nav/bar/app-bar themes, sidebar pin and rail position) and About with
both repositories plus a button that demonstrates the error report. Every
row is driven by props, so an app can trim it.

## When to use it

Use it as the Ajustes page of an app that wants the framework's settings shell
without rebuilding it by hand, or as the starting point for a theme-settings
screen.

## Quick start

```javascript
import { SettingsScreen } from "flet-box";

const settings = SettingsScreen({
  appName: "Mi app",
  appVersion: "1.0.0",
  appRepo: "usuario/mi-app",
  frameworkRepo: "kuko53348/flet-box",
  license: "MIT",
});
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `appName` | `string` | App name shown in the About section. |
| `appVersion` | `string` | App version shown in About. |
| `appRepo` | `string \| null` | `owner/repo` of this app: error reports are sent here. No report row when omitted. |
| `frameworkRepo` | `string` | `owner/repo` of FletBox itself, linked in About. |
| `languages` | `Array<{ id: string; label: string }>` | Language choices offered in the language row. |
| `language` | `string` | Selected language id. |
| `onLanguage` | `(id: string) => void` | Called with the chosen language id. |
| `showAppBarTheme` | `boolean` | Show the App bar theme row (true by default); an app that mounts no AppBar can pass false. |
| `backgroundGuide` | `boolean` | Show the background-playback battery/autostart shortcuts when the native MediaLibrary plugin is present (true by default). |
| `communityUrl` | `string \| null` | URL of the community group, shown as one row above Appearance; no row when omitted. |
| `license` | `string` | The project's license printed in About (e.g. MIT). |
| `backgrounds` | `Array<{ id: string; label: string }>` | Background choices offered in the appearance row. |
| `background` | `string` | Selected background id. |
| `onBackground` | `(id: string) => void` | Called with the chosen background id. |
| `iconPacks` | `Array<{ id: string; label: string }>` | Icon-pack choices offered in the appearance row. |
| `iconPack` | `string` | Selected icon-pack id. |
| `onIconPack` | `(id: string) => void` | Called with the chosen icon-pack id. |
| `navStyles` | `Array<{ id: string; label: string }>` | Navigation style choices for the web navbar/drawer (solid, glass, rounded). |
| `navStyle` | `string` | Selected navigation style id. |
| `onNavStyle` | `(id: string) => void` | Called with the chosen navigation style id. |
| `barThemes` | `Array<{ id: string; label: string }>` | Bottom bar theme choices (solid, glass, neon, floating, ...). |
| `barTheme` | `string` | Selected bottom bar theme id. |
| `onBarTheme` | `(id: string) => void` | Called with the chosen bottom bar theme id. |
| `appBarTheme` | `string` | Selected top app bar theme id. |
| `onAppBarTheme` | `(id: string) => void` | Called with the chosen top app bar theme id. |
| `sidebarPinned` | `boolean` | Sidebar pin state: true keeps it expanded, false keeps the icon rail. |
| `onSidebarPinned` | `(pinned: boolean) => void` | Called with the new sidebar pin state. |
| `railPosition` | `'top' \| 'center' \| 'bottom'` | Where the rail (and the expanded panel) anchors vertically. |
| `onRailPosition` | `(position: 'top' \| 'center' \| 'bottom') => void` | Called with the new rail position. |
| `railPositions` | `Array<{ id: string; label: string }>` | Rail position choices (top, center, bottom). |

### Common props

Every widget also accepts the shared props — see [common props](COMMON_PROPS.md).

## Behavior

- Appearance changes apply live through the framework theme and UI-pref helpers
  and persist; the values are restored on the next mount.
- `showAppBarTheme: false` hides a row that would edit a preference no AppBar
  paints; `backgroundGuide: false` hides the native battery/autostart shortcuts.
- The community row exists only when `communityUrl` is set.
- `update()` repaints the screen from the current props.

## Related widgets

- [ThemeSystem](ThemeSystem.md)
- [ThemePicker](ThemePicker.md)
