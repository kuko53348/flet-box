# Input

A text field that handles labels, placeholder text, input types, icons, validation, and change events in one widget.

## When to use it

Use it for any free-form text entry such as names, emails, passwords, or search.

## Quick start

```javascript
import { Input } from "flet-box";

const name = Input({
  placeholder: "Your name",
});
```

> The prop table is generated from `src/index.d.ts`; the examples use only documented props.

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `value` | `string` | Current value controlled by the widget. |
| `placeholder` | `string` | Fallback text shown while the ad is unavailable. |
| `type` | `'text' \| 'date' \| 'email' \| 'password' \| 'number' \| 'tel' \| 'search' \| 'url' \| 'color'` | Kind or mode of the widget. |
| `label` | `string` | Label or caption shown near the control. |
| `error` | `boolean \| string` | Error flag or message shown under the field. |
| `disabled` | `boolean` | Disables interaction and shows the non-interactive state. |
| `readonly` | `boolean` | Makes the field read-only while keeping it focusable. |
| `readOnly` | `boolean` | Makes the control read-only. |
| `required` | `boolean` | Marks the field as required and validates it. |
| `size` | `'small' \| 'medium' \| 'large'` | Overall size preset or pixel value, depending on the widget. |
| `variant` | `'outlined' \| 'filled' \| 'underlined'` | Visual variation or style preset. |
| `fullWidth` | `boolean` | Stretches the widget to the full width of its parent. |
| `borderRadius` | `number` | Rounds the corners of the widget. |
| `validation` | `'none' \| 'letters' \| 'numbers' \| 'email' \| 'alphanumeric' \| 'safe' \| 'custom'` | Built-in validation rule, such as `email` or `numbers`. |
| `inputFilter` | `string \| RegExp \| ((value: string) => string \| boolean \| null \| undefined)` | Live filter on every keystroke: a regex the whole value must match, or a function returning the filtered string, true to accept or false/null to reject. |
| `maxLength` | `number` | Maximum number of characters accepted. |
| `autocomplete` | `string` | The `autocomplete` value for the widget. |
| `autocorrect` | `boolean` | Native autocorrect hint; maps to the `autocorrect` attribute. |
| `enableSuggestions` | `boolean` | Whether the platform offers spelling suggestions; maps to `spellcheck`. |
| `selectionColor` | `Color` | Background of the selected text, through a scoped `::selection` rule. Defaults to the live theme's primary token. |
| `selectionTextColor` | `Color` | Ink of the selected text. Defaults to the live theme's onPrimary token. |
| `onTapOutside` | `(event: Event) => void` | Fired with the event when a pointer goes down outside the field. |
| `dense` | `boolean` | Compact header; an explicit `titlePadding` still wins. |
| `contentPadding` | `Size \| Size[]` | Padding inside the selector; defaults to the size preset's. |
| `selectable` | `boolean` | Lets the user select a tree node. |
| `iconLeft` | `string` | Icon shown to the left of the label. |
| `iconRight` | `string` | Icon shown to the right of the label. |
| `iconColor` | `Color` | Color of the field icons. |
| `iconSize` | `number` | Size of the field icons. |
| `onIconPress` | `() => void` | Fired when a field icon is pressed. |
| `clearable` | `boolean` | Shows a button that clears the field. |
| `passwordToggle` | `boolean` | Shows a button that reveals or hides a password. |
| `prefix` | `Widget` | Widget rendered inside the field, before the native input. |
| `suffix` | `Widget` | Widget rendered inside the field, after the native input. |
| `onSelectionChange` | `(selection: { start: number; end: number; value: string }) => void` | Fired with `{ start, end, value }` whenever the field's selection can change. |
| `showValidationMessage` | `boolean` | Shows the validation message under the field. |
| `showValidationIcon` | `boolean` | Shows a valid/invalid icon inside the field. |
| `helper` | `string` | Permanent hint shown below the field; an error message takes its place. |
| `showCounter` | `boolean` | Shows the current/max character count when `maxLength` is set. |
| `customPattern` | `string` | Regular expression used by `validation: "custom"`. |
| `onValidated` | `(isValid: boolean, message: string) => void` | Fired with `(isValid, message)` after validation. |
| `onChange` | `(value: string, event?: Event) => void` | Fired when the value changes. |
| `onValueChange` | `(value: string, event?: Event) => void` | Event handler for the `onValueChange` event. |
| `onInput` | `(value: string, event?: Event) => void` | Fired on every keystroke while typing. |
| `onFocus` | `(event: Event) => void` | Fired when the control gains focus. |
| `onBlur` | `(event: Event) => void` | Fired when the control loses focus. |
| `onEnter` | `(value: string, event: Event) => void` | Fired when Enter is pressed in the field. |

### Common props

Every widget also accepts these shared props — see [common props](COMMON_PROPS.md) for the full rules and aliases.

| Prop | Type | Description |
| --- | --- | --- |
| `full` | `boolean` | Stretches the widget to fill its parent on both axes in stack mode. |
| `fullHeight` | `boolean` | Stretches the widget to the full height of its parent in stack mode. |
| `fullWidth` | `boolean` | Stretches the widget to the full width of its parent. |
| `center` | `boolean` | Centres the widget on both axes in stack mode. |
| `centerY` | `boolean` | Centres the widget vertically in stack mode. |
| `centerX` | `boolean` | Centres the widget horizontally in stack mode. |
| `zIndex` | `Adaptive<number>` | Stacking order: a widget with a higher value paints above lower ones. |
| `col` | `number \| Partial<Record<'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl', number>>` | Column span this child takes in a Row with columns: a number or a breakpoint map. |
| `z` | `number` | Alias of `zIndex`. |
| `end` | `Size` | Logical alias of `right`, used by the stack placement shorthands. |
| `start` | `Size` | Logical alias of `left`, used by the stack placement shorthands. |
| `key` | `string` | The `key` value for the widget. |
| `wordBreak` | `string` | The `wordBreak` value for the widget. |
| `visibility` | `string` | The `visibility` value for the widget. |
| `textTransform` | `string` | The `textTransform` value for the widget. |
| `textDecoration` | `string` | The `textDecoration` value for the widget. |
| `objectFit` | `string` | The `objectFit` value for the widget. |
| `lineH` | `number` | The `lineH` value for the widget. |
| `letterSpace` | `number` | The `letterSpace` value for the widget. |
| `justify` | `string` | The `justify` value for the widget. |
| `fontWeight` | `number \| string` | The `fontWeight` value for the widget. |
| `flexWrap` | `Adaptive<string>` | The `flexWrap` value for the widget. |
| `columnCount` | `number` | Number of column. |
| `roundedRight` | `Size` | The `roundedRight` value for the widget. |
| `roundedLeft` | `Size` | The `roundedLeft` value for the widget. |
| `roundedTop` | `Size` | The `roundedTop` value for the widget. |
| `roundedBottom` | `Size` | The `roundedBottom` value for the widget. |
| `borderRadiusRight` | `Size` | The `borderRadiusRight` value for the widget. |
| `borderRadiusLeft` | `Size` | The `borderRadiusLeft` value for the widget. |
| `borderRadiusTop` | `Size` | The `borderRadiusTop` value for the widget. |
| `borderRadiusBottom` | `Size` | The `borderRadiusBottom` value for the widget. |
| `borderTopRightRadius` | `Size` | Corner radius for the border top right. |
| `borderTopLeftRadius` | `Size` | Corner radius for the border top left. |
| `borderBottomRightRadius` | `Size` | Corner radius for the border bottom right. |
| `borderBottomLeftRadius` | `Size` | Corner radius for the border bottom left. |
| `backgroundSize` | `string` | Size of the background. |
| `backgroundPosition` | `string` | Position of the background. |
| `backgroundImage` | `string` | The `backgroundImage` value for the widget. |
| `animationIterationCount` | `number \| string` | Number of animation iteration. |
| `onTouchEnd` | `(event: TouchEvent) => void` | Event handler for the `onTouchEnd` event. |
| `onTouchMove` | `(event: TouchEvent) => void` | Event handler for the `onTouchMove` event. |
| `onTouchStart` | `(event: TouchEvent) => void` | Event handler for the `onTouchStart` event. |
| `onScroll` | `(event: Event) => void` | Event handler for the `onScroll` event. |
| `onRightClick` | `(event: MouseEvent) => void` | Event handler for the `onRightClick` event. |
| `onMouseUp` | `(event: MouseEvent) => void` | Event handler for the `onMouseUp` event. |
| `onMouseMove` | `(event: MouseEvent) => void` | Event handler for the `onMouseMove` event. |
| `onMouseDown` | `(event: MouseEvent) => void` | Event handler for the `onMouseDown` event. |
| `onKeyUp` | `(event: KeyboardEvent) => void` | Event handler for the `onKeyUp` event. |
| `onKeyPress` | `(event: KeyboardEvent) => void` | Event handler for the `onKeyPress` event. |
| `onKeyDown` | `(event: KeyboardEvent) => void` | Event handler for the `onKeyDown` event. |
| `onDoublePress` | `(event: Event) => void` | Event handler for the `onDoublePress` event. |
| `textContent` | `string` | The `textContent` value for the widget. |
| `pattern` | `string` | The `pattern` value for the widget. |
| `htmlFor` | `string` | The `htmlFor` value for the widget. |
| `for` | `string` | The `for` value for the widget. |
| `autofocus` | `boolean` | Takes the focus as soon as the widget is mounted. |
| `autoCapitalize` | `'off' \| 'none' \| 'on' \| 'sentences' \| 'words' \| 'characters'` | The `autoCapitalize` value for the widget. |
| `enterKeyHint` | `'enter' \| 'done' \| 'go' \| 'next' \| 'previous' \| 'search' \| 'send'` | The `enterKeyHint` value for the widget. |
| `preload` | `'none' \| 'metadata' \| 'auto' \| string` | The `preload` value for the widget. |
| `playsInline` | `boolean` | The `playsInline` value for the widget. |
| `contentEditable` | `boolean \| 'true' \| 'false' \| 'plaintext-only'` | The `contentEditable` value for the widget. |
| `inert` | `boolean` | The `inert` value for the widget. |
| `open` | `boolean` | Controls whether the overlay is visible. |
| `sizes` | `string` | The `sizes` value for the widget. |
| `srcSet` | `string` | The `srcSet` value for the widget. |
| `loading` | `'lazy' \| 'eager' \| string` | The `loading` value for the widget. |
| `download` | `string \| boolean` | The `download` value for the widget. |
| `rel` | `string` | The `rel` value for the widget. |
| `target` | `'_self' \| '_blank' \| '_parent' \| '_top' \| string` | The `target` value for the widget. |
| `cols` | `number` | The `cols` value for the widget. |
| `capture` | `boolean \| 'user' \| 'environment'` | The `capture` value for the widget. |
| `accept` | `string` | The `accept` value for the widget. |
| `multiple` | `boolean` | The `multiple` value for the widget. |
| `inputmode` | `string` | The `inputmode` value for the widget. |
| `spellcheck` | `boolean` | The `spellcheck` value for the widget. |
| `class` | `string` | The `class` value for the widget. |
| `hidden` | `boolean` | The `hidden` value for the widget. |
| `tabIndex` | `number` | Index used for the tab. |
| `role` | `string` | The `role` value for the widget. |
| `lang` | `string` | The `lang` value for the widget. |
| `dir` | `'ltr' \| 'rtl' \| 'auto' \| string` | The `dir` value for the widget. |
| `caption` | `string` | The `caption` value for the widget. |
| `buttonText` | `string` | Text for the button. |
| `inset` | `Adaptive<Size>` | Shorthand for the four edge offsets (`top`/`right`/`bottom`/`left`). |
| `left` | `Adaptive<Size>` | Offset from the left edge. A number is pixels; a string uses any CSS unit. |
| `bottom` | `Adaptive<Size>` | Offset from the bottom edge. A number is pixels; a string uses any CSS unit. |
| `right` | `Adaptive<Size>` | Offset from the right edge. A number is pixels; a string uses any CSS unit. |
| `top` | `Adaptive<Size>` | Offset from the top edge. A number is pixels; a string uses any CSS unit. |
| `pos` | `'static' \| 'relative' \| 'absolute' \| 'fixed' \| 'sticky' \| 'stack'` | Alias of `position`. |
| `position` | `'static' \| 'relative' \| 'absolute' \| 'fixed' \| 'sticky' \| 'stack'` | CSS `position` value, or `stack` for centered stacking. |
| `width` | `Adaptive<Size>` | Width of the widget. A number is pixels; a string uses any CSS unit. |
| `height` | `Adaptive<Size>` | Height of the widget. A number is pixels; a string uses any CSS unit. |
| `w` | `Size` | The `w` value for the widget. |
| `h` | `Size` | The `h` value for the widget. |
| `minW` | `Size` | The `minW` value for the widget. |
| `maxW` | `Size` | The `maxW` value for the widget. |
| `minH` | `Size` | The `minH` value for the widget. |
| `maxH` | `Size` | The `maxH` value for the widget. |
| `textAlign` | `Adaptive<'left' \| 'center' \| 'right' \| 'justify' \| 'start' \| 'end' \| string>` | The `textAlign` value for the widget. |
| `size` | `Size` | Overall size preset or pixel value, depending on the widget. |
| `flex` | `number` | Flex grow/shrink/basis shorthand for a flex child. |
| `flexBasis` | `Size` | The `flexBasis` value for the widget. |
| `minWidth` | `Adaptive<Size>` | Width floor of the compact rail. |
| `maxWidth` | `Adaptive<Size>` | Maximum width the widget may grow to. |
| `minHeight` | `Adaptive<Size>` | Minimum height the widget may shrink to. |
| `maxHeight` | `Adaptive<Size>` | Maximum height the widget may grow to. |
| `border` | `string` | CSS `border` shorthand for all four edges: width, style and color in one string. |
| `borderTop` | `string` | The top edge of the border alone, for a widget whose rim differs per side. |
| `borderBottom` | `string` | The bottom edge of the border alone, for a widget whose rim differs per side. |
| `borderLeft` | `string` | The left edge of the border alone, for a widget whose rim differs per side. |
| `borderRight` | `string` | The right edge of the border alone, for a widget whose rim differs per side. |
| `cursor` | `string` | CSS `cursor` value: what the pointer becomes over the widget (`pointer`, `grab`, `not-allowed`). |
| `pointerEvents` | `'auto' \| 'none' \| 'all' \| 'visible' \| 'painted' \| 'fill' \| 'stroke' \| string` | The `pointerEvents` value for the widget. |
| `display` | `Adaptive<string>` | CSS `display` value for the container. |
| `boxSizing` | `'border-box' \| 'content-box'` | Which box `width` and `height` measure: `border-box` keeps the size you asked for and pushes padding inward. |
| `flexDirection` | `Adaptive<'row' \| 'column' \| 'row-reverse' \| 'column-reverse'>` | Main axis of a flex container: `row` places children side by side, `column` stacks them. |
| `flexGrow` | `number` | Share of the leftover space this child takes, relative to its siblings. |
| `flexShrink` | `number` | How readily the child gives space back when the row overflows; `0` keeps its size. |
| `gap` | `Adaptive<number \| string>` | Space between children along the layout axis. |
| `alignItems` | `Adaptive<'flex-start' \| 'center' \| 'flex-end' \| 'start' \| 'end' \| 'baseline' \| 'stretch'>` | Aligns children across the cross axis (CSS `align-items`). |
| `justifyContent` | `Adaptive<'flex-start' \| 'center' \| 'flex-end' \| 'space-between' \| 'space-around' \| 'space-evenly'>` | Aligns children along the main axis (CSS `justify-content`). |
| `fontSize` | `Adaptive<number>` | Size of the font. |
| `borderColor` | `Color` | Color used for the border. |
| `borderWidth` | `number` | Width of the border. |
| `padding` | `Adaptive<Padding>` | Space inside the widget, between its content and its border. |
| `paddingTop` | `Adaptive<Size>` | Space inside the widget, on the top edge only. |
| `paddingRight` | `Adaptive<Size>` | Space inside the widget, on the right edge only. |
| `paddingBottom` | `Adaptive<Size>` | Space inside the widget, on the bottom edge only. |
| `paddingLeft` | `Adaptive<Size>` | Space inside the widget, on the left edge only. |
| `p` | `Padding` | The `p` value for the widget. |
| `px` | `Size` | The `px` value for the widget. |
| `py` | `Size` | The `py` value for the widget. |
| `paddingStart` | `Size` | The `paddingStart` value for the widget. |
| `paddingEnd` | `Size` | The `paddingEnd` value for the widget. |
| `paddingInlineStart` | `Size` | The `paddingInlineStart` value for the widget. |
| `paddingInlineEnd` | `Size` | The `paddingInlineEnd` value for the widget. |
| `pt` | `Size` | Alias of `paddingTop`. |
| `pr` | `Size` | Alias of `paddingRight`. |
| `pb` | `Size` | Alias of `paddingBottom`. |
| `pl` | `Size` | Alias of `paddingLeft`. |
| `margin` | `Adaptive<Margin>` | Space outside the widget, between it and its neighbors. |
| `marginTop` | `Adaptive<Size>` | Space outside the widget, on the top edge only. |
| `marginRight` | `Adaptive<Size>` | Space outside the widget, on the right edge only. |
| `marginBottom` | `Adaptive<Size>` | Space outside the widget, on the bottom edge only. |
| `marginLeft` | `Adaptive<Size>` | Space outside the widget, on the left edge only. |
| `marginStart` | `Size` | The `marginStart` value for the widget. |
| `marginEnd` | `Size` | The `marginEnd` value for the widget. |
| `marginInlineStart` | `Size` | The `marginInlineStart` value for the widget. |
| `marginInlineEnd` | `Size` | The `marginInlineEnd` value for the widget. |
| `mt` | `Size` | Alias of `marginTop`. |
| `mr` | `Size` | Alias of `marginRight`. |
| `mb` | `Size` | Alias of `marginBottom`. |
| `ml` | `Size` | Alias of `marginLeft`. |
| `m` | `Margin` | The `m` value for the widget. |
| `mx` | `Size` | The `mx` value for the widget. |
| `my` | `Size` | The `my` value for the widget. |
| `marginVertical` | `Size` | The `marginVertical` value for the widget. |
| `marginHorizontal` | `Size` | The `marginHorizontal` value for the widget. |
| `bgColor` | `Adaptive<Color>` | Background color. Alias: `backgroundColor`. |
| `bg` | `Color` | The `bg` value for the widget. |
| `backgroundColor` | `Adaptive<Color>` | Background color. Alias of `bgColor`. |
| `color` | `Adaptive<Color>` | Foreground color, usually the text or icon color. |
| `borderRadius` | `Adaptive<number \| string>` | Rounds the corners of the widget. |
| `elevation` | `number \| string` | Shadow depth, from 0 to 4. |
| `shadow` | `string` | Raw CSS `box-shadow` value, for a custom shadow. |
| `filter` | `string` | Raw CSS `filter` value applied to the widget itself, e.g. `blur(4px)`. |
| `backdropFilter` | `string` | Raw CSS `backdrop-filter` value: what sits behind the widget is blurred through it, which is what makes a translucent card frosted glass. |
| `maskImage` | `string` | Raw CSS `mask-image` value, used to fade a widget out at its edges instead of cutting it. |
| `bgImage` | `string` | Image painted behind the widget's content (CSS `background-image`), placed with `bgSize` and `bgPosition`. |
| `bgSize` | `string` | How the background image fills its box (`cover`, `contain`, or a length). |
| `bgPosition` | `string` | Where the background image is anchored (`center`, `top`, `50% 20%`). |
| `bgRepeat` | `string` | Whether the background image tiles; `no-repeat` for a single cover. |
| `backgroundRepeat` | `string` | The `backgroundRepeat` value for the widget. |
| `bgBlur` | `number` | The `bgBlur` value for the widget. |
| `blur` | `number` | The `blur` value for the widget. |
| `backdropBlur` | `number` | The `backdropBlur` value for the widget. |
| `opacity` | `Adaptive<number>` | Opacity from 0 (invisible) to 1 (fully opaque). |
| `transition` | `string` | The `transition` value for the widget. |
| `animation` | `string` | The `animation` value for the widget. |
| `transform` | `string` | The `transform` value for the widget. |
| `translate` | `string` | The `translate` value for the widget. |
| `rotate` | `string` | The `rotate` value for the widget. |
| `scale` | `string` | The `scale` value for the widget. |
| `transformOrigin` | `string` | The `transformOrigin` value for the widget. |
| `fill` | `string` | The `fill` value for the widget. |
| `fillOpacity` | `number` | Opacity of the fill. |
| `stroke` | `string` | The `stroke` value for the widget. |
| `strokeLinecap` | `string` | The `strokeLinecap` value for the widget. |
| `strokeLinejoin` | `string` | The `strokeLinejoin` value for the widget. |
| `strokeDasharray` | `string` | The `strokeDasharray` value for the widget. |
| `stopColor` | `string` | Color used for the stop. |
| `stopOpacity` | `number` | Opacity of the stop. |
| `vectorEffect` | `string` | The `vectorEffect` value for the widget. |
| `fontVariantNumeric` | `string` | The `fontVariantNumeric` value for the widget. |
| `fontStretch` | `string` | The `fontStretch` value for the widget. |
| `fontStyle` | `'normal' \| 'italic' \| 'oblique' \| string` | The `fontStyle` value for the widget. |
| `verticalAlign` | `string` | The `verticalAlign` value for the widget. |
| `listStyle` | `string` | The `listStyle` value for the widget. |
| `textUnderlineOffset` | `Size` | Offset for the text underline. |
| `textDecorationColor` | `Color` | Color used for the text decoration. |
| `textShadow` | `string` | The `textShadow` value for the widget. |
| `overflowWrap` | `string` | The `overflowWrap` value for the widget. |
| `scrollbarWidth` | `'auto' \| 'thin' \| 'none'` | Width of the scrollbar. |
| `textIndent` | `Size` | The `textIndent` value for the widget. |
| `wordSpacing` | `Size` | The `wordSpacing` value for the widget. |
| `textRendering` | `string` | The `textRendering` value for the widget. |
| `fontFeatureSettings` | `string` | The `fontFeatureSettings` value for the widget. |
| `hyphens` | `'none' \| 'manual' \| 'auto' \| string` | The `hyphens` value for the widget. |
| `writingMode` | `'horizontal-tb' \| 'vertical-rl' \| 'vertical-lr' \| string` | The `writingMode` value for the widget. |
| `objectPosition` | `string` | Position of the object. |
| `tabSize` | `number` | Size of the tab. |
| `caretColor` | `Color` | Color used for the caret. |
| `listStyleType` | `string` | The `listStyleType` value for the widget. |
| `listStylePosition` | `'inside' \| 'outside' \| string` | Position of the list style. |
| `float` | `'left' \| 'right' \| 'none' \| 'inline-start' \| 'inline-end' \| string` | The `float` value for the widget. |
| `clear` | `'left' \| 'right' \| 'both' \| 'none' \| string` | The `clear` value for the widget. |
| `contain` | `string` | The `contain` value for the widget. |
| `contentVisibility` | `'visible' \| 'auto' \| 'hidden' \| string` | The `contentVisibility` value for the widget. |
| `scrollBehavior` | `'auto' \| 'smooth'` | The `scrollBehavior` value for the widget. |
| `scrollMargin` | `Size` | Margin for the scroll. |
| `scrollMarginTop` | `Size` | The `scrollMarginTop` value for the widget. |
| `scrollMarginRight` | `Size` | The `scrollMarginRight` value for the widget. |
| `scrollMarginBottom` | `Size` | The `scrollMarginBottom` value for the widget. |
| `scrollMarginLeft` | `Size` | The `scrollMarginLeft` value for the widget. |
| `scrollPadding` | `Size` | Padding for the scroll. |
| `scrollPaddingTop` | `Size` | The `scrollPaddingTop` value for the widget. |
| `scrollPaddingRight` | `Size` | The `scrollPaddingRight` value for the widget. |
| `scrollPaddingBottom` | `Size` | The `scrollPaddingBottom` value for the widget. |
| `scrollPaddingLeft` | `Size` | The `scrollPaddingLeft` value for the widget. |
| `mixBlendMode` | `string` | The `mixBlendMode` value for the widget. |
| `isolation` | `'auto' \| 'isolate'` | The `isolation` value for the widget. |
| `colorScheme` | `'light' \| 'dark' \| 'light dark' \| 'dark light' \| 'normal' \| 'only light' \| string` | The `colorScheme` value for the widget. |
| `appearance` | `string` | The `appearance` value for the widget. |
| `accentColor` | `Color` | Color used for the accent. |
| `forcedColorAdjust` | `'auto' \| 'none'` | The `forcedColorAdjust` value for the widget. |
| `resize` | `'none' \| 'both' \| 'horizontal' \| 'vertical' \| 'block' \| 'inline'` | The `resize` value for the widget. |
| `overscrollBehavior` | `string` | The `overscrollBehavior` value for the widget. |
| `boxShadow` | `string` | The `boxShadow` value for the widget. |
| `willChange` | `string` | The `willChange` value for the widget. |
| `gradient` | `string` | CSS gradient used as the fill. |
| `clipPath` | `string` | The `clipPath` value for the widget. |
| `aspectRatio` | `string` | The `aspectRatio` value for the widget. |
| `lineClamp` | `number` | The `lineClamp` value for the widget. |
| `webkitBoxOrient` | `string` | The `webkitBoxOrient` value for the widget. |
| `gridTemplateColumns` | `string` | The `gridTemplateColumns` value for the widget. |
| `gridTemplateRows` | `string` | The `gridTemplateRows` value for the widget. |
| `gridAutoFlow` | `string` | The `gridAutoFlow` value for the widget. |
| `placeItems` | `string` | The `placeItems` value for the widget. |
| `justifyItems` | `string` | The `justifyItems` value for the widget. |
| `placeContent` | `string` | The `placeContent` value for the widget. |
| `justifySelf` | `string` | The `justifySelf` value for the widget. |
| `gridColumn` | `string` | The `gridColumn` value for the widget. |
| `gridRow` | `string` | The `gridRow` value for the widget. |
| `gridArea` | `string` | The `gridArea` value for the widget. |
| `gridTemplateAreas` | `string` | The `gridTemplateAreas` value for the widget. |
| `gridAutoColumns` | `string` | The `gridAutoColumns` value for the widget. |
| `order` | `number` | The `order` value for the widget. |
| `gapX` | `Size` | The `gapX` value for the widget. |
| `gapY` | `Size` | The `gapY` value for the widget. |
| `columnGap` | `Size` | Space for the column. |
| `rowGap` | `Size` | Space for the row. |
| `backgroundClip` | `string` | The `backgroundClip` value for the widget. |
| `textFillColor` | `Color` | Color used for the text fill. |
| `visible` | `boolean` | Whether the widget is rendered and visible. |
| `disabled` | `boolean` | Disables interaction and shows the non-interactive state. |
| `onPress` | `(event?: Event) => void` | Callback fired when the widget is pressed. Alias: `onClick`. |
| `onClick` | `(event?: Event) => void` | Callback fired when the widget is clicked. Alias: `onPress`. |
| `onTap` | `(event?: Event) => void` | Event handler for the `onTap` event. |
| `onLongPress` | `(event?: Event) => void` | Event handler for the `onLongPress` event. |
| `longPressDelay` | `number` | Delay before the long press, in milliseconds. |
| `onHover` | `(event?: Event) => void` | Event handler for the `onHover` event. |
| `onHoverEnd` | `(event?: Event) => void` | Event handler for the `onHoverEnd` event. |
| `onclick` | `(event?: Event) => void` | Lowercase alias of `onClick`, kept because the shipped templates and the HTML habit write it. |
| `alignSelf` | `AlignSelf` | Overrides the parent's `alignItems` for this child alone (CSS `align-self`). Alias: `selfAlign`. |
| `selfAlign` | `AlignSelf` | Alias of `alignSelf`. |
| `overflow` | `'auto' \| 'hidden' \| 'visible' \| 'scroll' \| 'clip'` | How overflowing content is handled (`hidden`, `auto`, `scroll`). |
| `overflowX` | `'auto' \| 'hidden' \| 'visible' \| 'scroll' \| 'clip'` | The `overflowX` value for the widget. |
| `overflowY` | `'auto' \| 'hidden' \| 'visible' \| 'scroll' \| 'clip'` | The `overflowY` value for the widget. |
| `textOverflow` | `'clip' \| 'ellipsis' \| string` | The `textOverflow` value for the widget. |
| `whiteSpace` | `'normal' \| 'nowrap' \| 'pre' \| 'pre-wrap' \| 'pre-line' \| string` | The `whiteSpace` value for the widget. |
| `id` | `string` | DOM `id` for the rendered element. |
| `className` | `string` | CSS class names applied to the rendered element. |
| `css` | `Record<string, string \| number>` | The `css` value for the widget. |
| `animate` | `number \| string` | The `animate` value for the widget. |
| `animateCurve` | `string` | The `animateCurve` value for the widget. |
| `animateOpacity` | `number \| { duration?: number; curve?: string } \| null` | Opacity of the animate. |
| `animateScale` | `number \| { duration?: number; curve?: string } \| null` | The `animateScale` value for the widget. |
| `animateRotation` | `number \| { duration?: number; curve?: string } \| null` | The `animateRotation` value for the widget. |
| `animateOffset` | `number \| { duration?: number; curve?: string } \| null` | Offset for the animate. |
| `animatePosition` | `number \| { duration?: number; curve?: string } \| null` | Position of the animate. |
| `animateSize` | `number \| { duration?: number; curve?: string } \| null` | Size of the animate. |
| `onResize` | `(size: { width: number; height: number }) => void` | Event handler for the `onResize` event. |
| `ref` | `(widget: Widget) => void` | Callback that receives the underlying DOM node. |
| `disableTransform` | `boolean` | Disables hover and transform feedback on an interactive widget. |
| `pressEffect` | `boolean` | Enables the press shrink feedback. Off by default; set true to scale the widget while it is pressed. |
| `adaptive` | `boolean` | Whether breakpoint maps on this widget resolve; false keeps the values fixed. |
| `align` | `'left' \| 'center' \| 'right' \| 'justify' \| 'start' \| 'end' \| string` | Horizontal text alignment. |
| `alignContent` | `string` | The `alignContent` value for the widget. |
| `alt` | `string` | Alternative text for an image, for accessibility. |
| `autocomplete` | `string` | The `autocomplete` value for the widget. |
| `background` | `string \| Widget \| null` | The `background` value for the widget. |
| `borderStyle` | `string` | The `borderStyle` value for the widget. |
| `checked` | `boolean` | Current checked state; null is the mixed state when tristate is on. |
| `decoration` | `string` | Text decoration such as `underline` or `line-through`. |
| `description` | `string \| Widget` | The `description` value for the widget. |
| `draggable` | `boolean` | The `draggable` value for the widget. |
| `expand` | `boolean \| number` | Lets a flex child grow to fill available space. |
| `fit` | `string` | How the image fits its box (CSS `object-fit`). |
| `fontFamily` | `string` | The `fontFamily` value for the widget. |
| `gridAutoRows` | `Size` | The `gridAutoRows` value for the widget. |
| `href` | `string` | The `href` value for the widget. |
| `label` | `string \| null` | Label or caption shown near the control. |
| `letterSpacing` | `number \| string` | Extra space between letters. |
| `lineHeight` | `number \| string` | Line height as a number multiplier or CSS value. |
| `max` | `number \| string \| Date` | Maximum value used to compute the ratio. |
| `message` | `string` | Body text or notification content. |
| `min` | `number \| string \| Date` | Minimum allowed value. |
| `name` | `string` | The `name` value for the widget. |
| `onBlur` | `(...args: any[]) => void` | Fired when the control loses focus. |
| `onChange` | `(...args: any[]) => void` | Fired when the value changes. |
| `onEnd` | `(...args: any[]) => void` | Fired when playback reaches the end. |
| `onError` | `(...args: any[]) => void` | Fired when the media fails to load. |
| `onFocus` | `(...args: any[]) => void` | Fired when the control gains focus. |
| `onInput` | `(...args: any[]) => void` | Fired on every keystroke while typing. |
| `onLoad` | `(...args: any[]) => void` | Fired when the media finishes loading. |
| `onPause` | `(...args: any[]) => void` | Fired when playback is paused. |
| `onPlay` | `(...args: any[]) => void` | Fired when playback starts. |
| `onProgress` | `(...args: any[]) => void` | Fired as the media buffers. |
| `onTimeUpdate` | `(...args: any[]) => void` | Fired repeatedly as the playback position changes. |
| `paddingHorizontal` | `Adaptive<Size>` | The `paddingHorizontal` value for the widget. |
| `paddingVertical` | `Adaptive<Size>` | The `paddingVertical` value for the widget. |
| `paintOrder` | `string` | The `paintOrder` value for the widget. |
| `placeholder` | `string \| boolean` | Fallback text shown while the ad is unavailable. |
| `readOnly` | `boolean` | Makes the control read-only. |
| `readonly` | `boolean` | Makes the field read-only while keeping it focusable. |
| `required` | `boolean` | Marks the field as required and validates it. |
| `rounded` | `boolean \| Size` | The `rounded` value for the widget. |
| `selected` | `boolean` | Current selected state. |
| `src` | `string` | Resource URL for the image, audio, or video. |
| `step` | `number \| string` | Increment between allowed slider values. |
| `subtitle` | `string \| Widget` | The `subtitle` value for the widget. |
| `text` | `string` | Visible text content. |
| `textColor` | `Color \| string` | Color of the button label. |
| `textStroke` | `string` | The `textStroke` value for the widget. |
| `title` | `string \| Widget \| null` | Title text shown in the header. |
| `touchAction` | `string` | The `touchAction` value for the widget. |
| `type` | `string` | Kind or mode of the widget. |
| `userSelect` | `string` | The `userSelect` value for the widget. |
| `weight` | `number \| string` | Font weight, such as `normal`, `bold`, or a number. |
| `wrap` | `boolean \| string` | Lets children wrap onto multiple lines. |

## Examples

### Everyday

```javascript
import { Input } from "flet-box";

const email = Input({
  label: "Email",
  type: "email",
  placeholder: "you@example.com",
  onChange: (value) => console.log(value),
});
```

### Full

```javascript
import { Input } from "flet-box";

const password = Input({
  label: "Password",
  type: "password",
  placeholder: "Enter a password",
  variant: "outlined",
  size: "medium",
  fullWidth: true,
  borderRadius: 8,
  required: true,
  clearable: true,
  passwordToggle: true,
  iconLeft: "lock",
  validation: "safe",
  maxLength: 32,
  showValidationMessage: true,
  onChange: (value) => console.log(value),
  onValidated: (isValid, message) => console.log(isValid, message),
});
```

## Tips

- Match type to the data (email, password, search) so mobile keyboards adapt.
- A search field is this widget, not another one: iconLeft: "search", clearable: true and onEnter give the icon, the clear button and the submit.
- Set validation and showValidationMessage to get inline feedback without extra code.
- inputFilter runs on every keystroke: a regex string like "^-?\\d{0,9}([.,]\\d{0,6})?$" rejects edits that do not match, and a function can return the filtered value or false to reject.
- The trailing controls are Icon glyphs from the Material face the app links in its own index.html, drawn in the theme's secondary ink. An emoji in that slot ignores the colour, the font and the size the field sets.

## Accessibility

- Always give a label or placeholder so the field has an accessible name.
- error text is announced alongside the field when validation fails.

## Behavior

- onChange fires on every keystroke; onEnter fires when the user presses Enter.
- inputFilter is applied before validation and maxLength; a rejected edit restores the previous value and does not fire onInput/onChange.
- clearable and passwordToggle add trailing controls that manage the value for you.
- passwordToggle swaps visibility for visibility_off and moves the button's accessible name with the state.

## Related widgets

- [Dropdown](Dropdown.md)
- [Switch](Switch.md)
- [Button](Button.md)

---

## Continue reading

- **Previous:** [Toggle](Toggle.md)
- **Next:** [KeyboardListener](KeyboardListener.md)
- **Index:** [Widget index](README.md) · [Start here](START_HERE.md)

You are reading **Chapter 2 · Interaction basics** (3 of 36).
