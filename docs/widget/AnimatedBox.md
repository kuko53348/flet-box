# AnimatedBox

Wraps a single child and plays a sequence of CSS animations described by effect/from/to steps. It handles keyframes, timing, and fill mode for you.

## When to use it

Use it to animate a widget's position, transform, color, or size without hand-writing CSS keyframes.

## Quick start

```javascript
import { AnimatedBox, Text } from "flet-box";

const badge = AnimatedBox({
  child: Text({ text: "Hello" }),
  animations: [{ effect: "scale", from: 1, to: 1.2 }],
});
```

> The prop table is generated from `src/index.d.ts`; the examples use only documented props.

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `animations` | `AnimationStep[]` | The steps to play, each `{ effect, from, to }` plus its own `duration`, `delay`, `loop` and `reverse`. |
| `child` | `Widget` | A single child widget. Alias: `children` for a list. |
| `timing` | `string` | Timing function for the animation, passed straight to CSS. |
| `delay` | `number \| string` | Default delay for the steps that do not name one: milliseconds as a number, or a CSS time as a string (`"0.2s"`). |
| `fillMode` | `string` | How styles persist before and after the animation (CSS `fill-mode`). |
| `preset` | `string` | The `preset` value for the widget. |
| `leaving` | `boolean` | The `leaving` value for the widget. |
| `autoPlay` | `boolean` | Advances automatically. |
| `onComplete` | `() => void` | Called when a non-looping animation ends. |
| `top` | `number \| string` | Offset from the top edge. A number is pixels; a string uses any CSS unit. |
| `right` | `number \| string` | Offset from the right edge. A number is pixels; a string uses any CSS unit. |
| `bottom` | `number \| string` | Offset from the bottom edge. A number is pixels; a string uses any CSS unit. |
| `left` | `number \| string` | Offset from the left edge. A number is pixels; a string uses any CSS unit. |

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
import { AnimatedBox, Card, Text } from "flet-box";

const hero = AnimatedBox({
  child: Card({ child: Text({ text: "FletBox" }) }),
  animations: [
    { effect: "opacity", from: 0, to: 1 },
    { effect: "translateY", from: 20, to: 0 },
  ],
  timing: "ease-out",
});
```

### Full

```javascript
import { AnimatedBox, Text } from "flet-box";

const toast = AnimatedBox({
  child: Text({ text: "Saved" }),
  // Each step keeps its own clock: the fade is over while the lift is still moving.
  animations: [
    { effect: "opacity", from: 0, to: 1, duration: 200 },
    { effect: "translateY", from: 16, to: 0, duration: 400, delay: 120 },
    { effect: "backgroundColor", from: "#fef3c7", to: "#ffffff", duration: 600 },
  ],
  timing: "ease-out",
  delay: 200,
  fillMode: "forwards",
  top: 16,
  right: 16,
});
```

## Tips

- A step is `{ effect, from, to }`, where the effect is one of `scale`, `scaleX`, `scaleY`, `rotate`, `rotateX`, `rotateY`, `rotateZ`, `skewX`, `skewY`, `translateX`, `translateY`, `translateZ`, `opacity`, `color`, `backgroundColor`, `borderColor`, `borderWidth`, `borderRadius`, `width`, `height`, `boxShadow`, `background`, `textGradient`, `clipPath`, `filter` or `textShadow` (the margin and padding steps work as well). A name outside that list does nothing, silently. The `preset` prop names a ready-made entrance ('fadeInUp', 'zoomIn', 'bounceIn', 'pulse', 'shakeX', 'swingIn', 'flipInX'...), `autoPlay: false` starts paused (the element gains `playAnimations()` / `pauseAnimations()` / `restartAnimations()`), and `onComplete` fires once when the one-shot steps end.
- Each step's `duration`, `delay` and `loop` are read off **that step**: a 600 ms `scale` and a 400 ms `opacity` in one entrance run together for 600 ms, with the fade holding from 400 ms on. Times are milliseconds as a number (`duration: 400`) or a CSS time as a string (`delay: "0.4s"`); a bare number as a `delay` used to make the whole `animation` shorthand invalid, which read as the widget not animating at all.
- `reverse: true` makes a step swing back to `from` instead of holding `to`; with `loop: true` it breathes.
- A looping step and a one-shot step cannot share one `@keyframes` rule — repeating the rule repeats the entrance — so they are generated as two rules. Two rules cannot compose one `transform`, so keep every transform step in one group: mixing a looping `rotate` with a one-shot `translateY` moves only one of them, and the widget warns about it.
- A length is a framework unit, not a pixel: `translateY: 20` is `20 / base-font-size` rem, so the movement grows with the reader's font like the rest of the UI.
- `top`, `right`, `bottom` and `left` are forwarded to the child's dataset as positioning hints for layout systems.

## Accessibility

- Nothing to do here: the engine reads `prefers-reduced-motion` and the [motion mode](../tools/animation.md#reduced-motion), and a looping or entering step collapses to one frame that lands on its `to` values, so content is never held invisible behind an animation the reader refused.

## Behavior

- Every step's `from` is written on the element before its rule starts, including the ones that begin later — so there is no flash of the final state before the keyframes run, and no flash of the *first* step's end while a delayed step waits.
- Generated `@keyframes` are named by their content and injected once, so a sequence repeated — or one word staggered across `AnimatedText` letters — reuses one rule instead of adding a `<style>` per call.

## Related widgets

- [AnimatedText](AnimatedText.md)
- [Text](Text.md)
- [Container](Container.md)

---

## Continue reading

- **Previous:** [AdMob](AdMob.md)
- **Next:** [AnimatedText](AnimatedText.md)
- **Index:** [Widget index](README.md) · [Start here](START_HERE.md)

You are reading **Chapter 6 · Data, rich content & effects** (17 of 21).
