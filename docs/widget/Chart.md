# Chart

Chart draws bar, line, area, step, scatter or candlestick data onto a canvas, with optional labels, grid, legend, value annotations and point callbacks. Numeric arrays drive the numeric types while OHLC objects drive candle charts.

## When to use it

Use it to visualize trends and comparisons inline without pulling in a charting library.

## Quick start

```javascript
import { Chart } from "flet-box";

const totals = Chart({
  type: "bar",
  data: [12, 19, 7, 15],
});
```

> The prop table is generated from `src/index.d.ts`; the examples use only documented props.

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `type` | `'bar' \| 'line' \| 'area' \| 'candle' \| 'scatter' \| 'step'` | Kind or mode of the widget. |
| `data` | `number[] \| Array<{ open: number; high: number; low: number; close: number }>` | Array of values or `{ label, value }` slices. |
| `series` | `ChartSeries[]` | The `series` value for the widget. |
| `labels` | `string[]` | Axis or slice labels for the chart. |
| `width` | `number \| string` | Width of the widget. A number is pixels; a string uses any CSS unit. |
| `height` | `number` | Height of the widget. A number is pixels; a string uses any CSS unit. |
| `bgColor` | `Color` | Background color. Alias: `backgroundColor`. |
| `padding` | `number \| { top: number; right: number; bottom: number; left: number }` | Space inside the widget, between its content and its border. |
| `candleWidth` | `number` | Width of each candlestick. |
| `candleSpacing` | `number` | The `candleSpacing` value for the widget. |
| `barColor` | `Color` | Color used for the bar. |
| `barRadius` | `number` | Corner radius of each bar (0 for square bars). |
| `lineColor` | `Color` | Color used for the line. |
| `areaColor` | `Color` | Color used for the area. |
| `smooth` | `boolean` | Draws a smoothed line instead of straight segments. |
| `areaGradient` | `boolean` | Fills the area under the line with a gradient. |
| `areaGradientColors` | `[string, string]` | The `areaGradientColors` value for the widget. |
| `candleUpColor` | `Color` | Color used for the candle up. |
| `candleDownColor` | `Color` | Color used for the candle down. |
| `axisColor` | `Color` | Color used for the axis. |
| `textColor` | `Color` | Color of the button label. |
| `yAxisColor` | `Color` | Color used for the y axis. |
| `showGrid` | `boolean` | Shows the chart grid lines. |
| `showLabels` | `boolean` | Shows chart labels. |
| `showValues` | `boolean` | Controls whether the values is shown. |
| `showTooltip` | `boolean` | Controls whether the tooltip is shown. |
| `animated` | `boolean` | The `animated` value for the widget. |
| `borderRadius` | `number` | Rounds the corners of the widget. |
| `showLegend` | `boolean` | Controls whether the legend is shown. |
| `emptyText` | `string \| null` | Message painted when the chart has no data; null paints nothing. |
| `showPoints` | `boolean` | Draws the dots on line/scatter/radar points. |
| `label` | `string \| null` | Label or caption shown near the control. |
| `onPointClick` | `(point: ChartPoint) => void` | Called with the clicked point ({ index, value, label, seriesIndex, seriesLabel, x, y, text }). |
| `onPointHover` | `(point: ChartPoint \| null) => void` | Called with the hovered point when it changes; null when the pointer leaves. |
| `defaultColors` | `Color[]` | The `defaultColors` value for the widget. |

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
import { Chart } from "flet-box";

const revenue = Chart({
  type: "line",
  data: [12, 19, 7, 15, 22],
  labels: ["Jan", "Feb", "Mar", "Apr", "May"],
  height: 260,
  showGrid: true,
  showLabels: true,
});
```

### Full

```javascript
import { Chart } from "flet-box";

const trend = Chart({
  type: "area",
  data: [8, 14, 10, 21, 18, 26],
  labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  width: "100%",
  height: 320,
  smooth: true,
  areaGradient: true,
  areaGradientColors: ["#3b82f6", "#bfdbfe"],
  lineColor: "#2563eb",
  areaColor: "#93c5fd",
  axisColor: "#94a3b8",
  textColor: "#475569",
  showGrid: true,
  showLabels: true,
  showValues: true,
  borderRadius: 12,
  bgColor: "#ffffff",
  padding: 16,
});
```

## Tips

- Match data to type: pass numbers for bar/line/area/scatter/step and open/high/low/close objects for candle.
- Provide labels so the x-axis is meaningful to readers.
- Set an explicit height to reserve space and avoid layout shift while the chart initializes.
- Named series get a legend automatically (showLegend: false hides it); series without a color cycle through defaultColors (or the theme palette).
- onPointHover and onPointClick receive { index, value, label, seriesIndex, seriesLabel, x, y, text } for custom overlays or drill-downs; emptyText replaces the blank canvas when there is no data.

## Accessibility

- Pass label to give the chart an accessible name; without one it is aria-hidden like the other chart widgets.
- Add a text summary or table of the values near the chart since canvas content is not readable by screen readers.
- Use sufficient contrast between data, axis and background colors.

## Behavior

- The canvas redraws when data, labels, type or styling props change.
- Grid lines and their labels sit on one round step (1, 2 or 5 times a power of ten), so the numbers agree with the lines they name.
- Candle charts read open, high, low and close in that order from each data object.

## Related widgets

- [CircularChart](CircularChart.md)
- [CircularBar](CircularBar.md)
- [Card](Card.md)

---

## Continue reading

- **Previous:** [DataTable](DataTable.md)
- **Next:** [CircularChart](CircularChart.md)
- **Index:** [Widget index](README.md) · [Start here](START_HERE.md)

You are reading **Chapter 6 · Data, rich content & effects** (2 of 21).
