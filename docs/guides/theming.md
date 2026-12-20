# Theming and accent

A theme is two decisions: **brightness** (light or dark) and **accent** (the
one brand hue). Everything else is a token derived from them.

## The tokens

`colors` is the live palette: `primary`, `secondary`, the feedback pair
(`success`, `warning`, `danger` and their plate inks), and the neutrals
(`background`, `surface`, `card`, `text`, `textSecondary`, `textDisabled`,
`border`, `divider`, `gray50`…`gray900`). Read them at paint time:

```javascript
import { colors, Container } from "flet-box";

Container({ bgColor: colors.surface, borderColor: colors.border, child: "…" });
```

Never write a hex in a screen. If a token is missing, register it in a palette
of your own (below) instead of scattering the value.

## Light and dark

```javascript
import { getTheme, setTheme, toggleTheme, subscribeTheme } from "flet-box";

getTheme();          // "light" | "dark"
setTheme("dark");    // persists the choice and repaints
toggleTheme();
const off = subscribeTheme((name) => console.log("now", name));
off();
```

The choice is stored, so the next visit opens the same way.

## Following the system

```javascript
import { applySystemTheme, watchSystemTheme, useSystemTheme, isSystemTheme } from "flet-box";

applySystemTheme();   // adopt the OS scheme now
watchSystemTheme();   // keep following it when the OS flips
useSystemTheme(true); // or: stop pinning a theme
isSystemTheme();      // true when nothing is pinned
```

## The accent

An accent is a named pair (one colour per brightness), or a ramp of at least
five stops:

```javascript
import { registerAccent, applyAccentPreference } from "flet-box";

registerAccent({
  id: "ocean",
  label: "Ocean",
  light: "#0e7490",
  dark: "#22d3ee",
});

// Apply it only when the reader has not chosen another one already.
applyAccentPreference("ocean", { surfaces: true });
```

`registerAccent` puts it in the picker; `applyAccentPreference` is a default,
not an override (a stored choice wins). `surfaces: true` also tints the
surfaces the accent can reach.

The widgets that do this UI are `ThemePicker` (the accent families),
`ThemeSystem` (the whole panel: brightness, follow the system, contrast,
accents, a custom colour) and `ThemeToggle` (the day/night switch).

## Contrast

`setContrast(true)` derives stronger ink and hairlines from each base palette;
`getContrast()` reads it. The shipped palettes stay underneath, untouched.

## Your own palette

```javascript
import { registerPalette, applyPalette, palettes } from "flet-box";

registerPalette("brand", { primary: "#7c3aed", onPrimary: "#ffffff" });
applyPalette("brand");   // repaint from it, without storing a preference
palettes.light.primary;  // what a named palette holds
```

## The rules that survive a review

- One brand colour per screen: two accents competing means one is wrong.
- The brand is an accent, not a value on the screen: text on a brand fill is
  white and stays white (hierarchy comes from size and weight).
- `danger` is a plate and an icon; the red you may write words in is
  `dangerStrong` (it clears AA on white).
- Measure a pair before arguing about it: `flet-box check-ui` reports the
  contrast of what you wrote, with the rule number it broke.
