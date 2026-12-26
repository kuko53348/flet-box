// index.d.ts - FletBox Type Declarations
// Full version with every widget, animation, service and utility

declare module 'flet-box' {
  // =========================================================================
  // Base types
  // =========================================================================
  export type Widget = HTMLElement;
  // A Scaffold slot: an element, a factory it re-runs on each route change (so a
  // nav can re-render the active item), a boolean show/hide, or null for absent.
  export type Slot = Widget | (() => Widget) | boolean | null;
  export type Color = string;
  export type Size = number | string;
  export type Padding = number | string;
  export type Margin = number | string;
  /** How a single flex child answers its parent's cross-axis `alignItems`. */
  export type AlignSelf = 'auto' | 'flex-start' | 'center' | 'flex-end' | 'baseline' | 'stretch';

  /**
   * The element returned by `WidgetFactory()`. It is a real `HTMLElement` with
   * the factory's imperative API attached (see `src/widget-factory/`).
   */
  export interface WidgetFactoryInstance extends Widget {
    /** Merge new props and re-apply styles, attributes, children and effects. */
    update(props?: Record<string, any>): WidgetFactoryInstance;
    /** Shallow copy of the widget's currently stored props. */
    getProps(): Record<string, any>;
    /** Register a callback fired when the widget enters the live DOM. */
    onMount(fn: (widget: WidgetFactoryInstance) => void): void;
    /** Register a disposer fired on every teardown path. Must be idempotent. */
    onUnmount(fn: (widget: WidgetFactoryInstance) => void): void;
    /** Fire mount callbacks immediately when the widget is already connected. */
    triggerMount(): WidgetFactoryInstance;
    /** Animate the widget out and unmount it; idempotent (later calls share the promise). */
    exit(options?: { direction?: "up" | "down" | "left" | "right"; distance?: number; duration?: number; fade?: boolean; remove?: boolean }): Promise<WidgetFactoryInstance>;
    /** Release the widget's resources and remove it from the lifecycle registry. */
    _cleanup(): void;
  }

  /**
   * The live element every widget constructor returns. It is the factory
   * instance: a real `HTMLElement` that also carries `update()`, `getProps()`,
   * `onMount()` and `onUnmount()`. Typing widgets as bare `HTMLElement` made
   * `estado.update({ text })` — the documented reactive call — an editor error.
   */
  export type FletWidget = WidgetFactoryInstance;

  // =========================================================================
  // Posicionamiento
  // =========================================================================
  /**
   * Positional props accepted by every widget.
   *
   * `position: 'stack'` takes the widget out of normal flow and places it
   * against its nearest positioned ancestor; the `center*` / `full*` shorthands
   * only take effect in that mode. Numeric offsets are framework units (pixels
   * on the 16px base, emitted as rem).
   *
   * A few widgets give `position` their own meaning — the toast/badge/tooltip
   * anchor — and therefore omit this declaration, as does `Maps` for `center`.
   */
  export interface StackPositionProps {
    position?: 'static' | 'relative' | 'absolute' | 'fixed' | 'sticky' | 'stack';
    /** Alias of `position`. */
    pos?: 'static' | 'relative' | 'absolute' | 'fixed' | 'sticky' | 'stack';
    top?: Adaptive<Size>;
    right?: Adaptive<Size>;
    bottom?: Adaptive<Size>;
    left?: Adaptive<Size>;
    inset?: Adaptive<Size>;
    /** Text aliases the registry routes as textContent on every widget. */
    buttonText?: string;
    caption?: string;
    // The HTML attributes and events the engine routes on every widget.
    dir?: 'ltr' | 'rtl' | 'auto' | string;
    lang?: string;
    role?: string;
    tabIndex?: number;
    hidden?: boolean;
    class?: string;
    spellcheck?: boolean;
    inputmode?: string;
    // Form, media and navigation attributes the engine routes (Batch 298).
    multiple?: boolean;
    accept?: string;
    capture?: boolean | 'user' | 'environment';
    cols?: number;
    target?: '_self' | '_blank' | '_parent' | '_top' | string;
    rel?: string;
    download?: string | boolean;
    loading?: 'lazy' | 'eager' | string;
    srcSet?: string;
    sizes?: string;
    open?: boolean;
    inert?: boolean;
    contentEditable?: boolean | 'true' | 'false' | 'plaintext-only';
    playsInline?: boolean;
    preload?: 'none' | 'metadata' | 'auto' | string;
    enterKeyHint?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send';
    autoCapitalize?: 'off' | 'none' | 'on' | 'sentences' | 'words' | 'characters';
    autofocus?: boolean;
    for?: string;
    htmlFor?: string;
    pattern?: string;
    textContent?: string;
    onDoublePress?: (event: Event) => void;
    onKeyDown?: (event: KeyboardEvent) => void;
    onKeyPress?: (event: KeyboardEvent) => void;
    onKeyUp?: (event: KeyboardEvent) => void;
    onMouseDown?: (event: MouseEvent) => void;
    onMouseMove?: (event: MouseEvent) => void;
    onMouseUp?: (event: MouseEvent) => void;
    onRightClick?: (event: MouseEvent) => void;
    onScroll?: (event: Event) => void;
    onTouchStart?: (event: TouchEvent) => void;
    onTouchMove?: (event: TouchEvent) => void;
    onTouchEnd?: (event: TouchEvent) => void;
    // Style props the registry routes on every widget.
    animationIterationCount?: number | string;
    backgroundImage?: string;
    backgroundPosition?: string;
    backgroundSize?: string;
    borderBottomLeftRadius?: Size;
    borderBottomRightRadius?: Size;
    borderTopLeftRadius?: Size;
    borderTopRightRadius?: Size;
    borderRadiusBottom?: Size;
    borderRadiusTop?: Size;
    borderRadiusLeft?: Size;
    borderRadiusRight?: Size;
    roundedBottom?: Size;
    roundedTop?: Size;
    roundedLeft?: Size;
    roundedRight?: Size;
    columnCount?: number;
    flexWrap?: Adaptive<string>;
    fontWeight?: number | string;
    justify?: string;
    letterSpace?: number;
    lineH?: number;
    objectFit?: string;
    textDecoration?: string;
    textTransform?: string;
    visibility?: string;
    wordBreak?: string;
    /** Stable identity of the widget, written as `data-key`. */
    key?: string;
    /** Logical spelling of `left`. */
    start?: Size;
    /** Logical spelling of `right`. */
    end?: Size;
    /** Alias of `zIndex`. */
    z?: number;
    /** Column span inside a `Row` with `columns`: a number or a breakpoint map. */
    col?: number | Partial<Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', number>>;
    zIndex?: Adaptive<number>;
    centerX?: boolean;
    centerY?: boolean;
    center?: boolean;
    fullWidth?: boolean;
    fullHeight?: boolean;
    full?: boolean;
  }

  // =========================================================================
  // Common props (inherited by every widget)
  // =========================================================================
  export interface CommonProps extends StackPositionProps {
    width?: Adaptive<Size>;
    height?: Adaptive<Size>;
    /** Alias of `width`. */
    w?: Size;
    /** Alias of `height`. */
    h?: Size;
    minW?: Size;
    maxW?: Size;
    minH?: Size;
    maxH?: Size;
    // The engine routes `textAlign` as plain style on every widget (it is in
    // the prop registry next to `align`), so leaving it out of the contract
    // made `Container({ textAlign: 'center' })` a false error in the editor.
    textAlign?: Adaptive<'left' | 'center' | 'right' | 'justify' | 'start' | 'end' | string>;
    // `Size`, not `number`: for a Text this is a font size and for a Button it is
    // the `small | medium | large` preset — the widget decides which it reads.
    size?: Size;
    // The engine routes these as plain style on every widget, so declaring them
    // only on `Container` made `Column({ maxWidth: 720, flex: 1 })` — the layout
    // recipe the design skill teaches — a false error in a JS editor.
    flex?: number;
    flexBasis?: Size;
    minWidth?: Adaptive<Size>;
    maxWidth?: Adaptive<Size>;
    minHeight?: Adaptive<Size>;
    maxHeight?: Adaptive<Size>;
    border?: string;
    borderTop?: string;
    borderBottom?: string;
    borderLeft?: string;
    borderRight?: string;
    cursor?: string;
    // The registry routes it as plain style on every widget (a decorative
    // overlay must not eat the pointer); without this line
    // `Container({ pointerEvents: "none" })` was a false type error.
    pointerEvents?: 'auto' | 'none' | 'all' | 'visible' | 'painted' | 'fill' | 'stroke' | string;
    // The engine routes `display` untouched; `Stack` sets it internally and an
    // app that overrides it is doing something the type must not forbid.
    display?: Adaptive<string>;
    // The rest of the layout and border styles the engine already routes on
    // every widget (`translateProps.js`). Declaring them only on `Container`
    // made `Column({ flexDirection: "row", flexGrow: 1 })` — the recipe the
    // layout skill teaches — a false error in a JS editor.
    boxSizing?: 'border-box' | 'content-box';
    flexDirection?: Adaptive<'row' | 'column' | 'row-reverse' | 'column-reverse'>;
    flexGrow?: number;
    flexShrink?: number;
    gap?: Adaptive<number | string>;
    // Routed by the engine on every widget, like flexDirection/gap above:
    // declaring them only on ContainerProps made Card({ alignItems }) a
    // false type error even though the factory applies them.
    alignItems?: Adaptive<'flex-start' | 'center' | 'flex-end' | 'start' | 'end' | 'baseline' | 'stretch'>;
    justifyContent?: Adaptive<'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly'>;
    fontSize?: Adaptive<number>;
    borderColor?: Color;
    borderWidth?: number;
    padding?: Adaptive<Padding>;
    // The engine routes each padding side, and the `pt/pr/pb/pl` aliases, as rem
    // lengths on every widget, exactly like the margins below: `AppBar` reads
    // the top one to keep its title clear of a notch.
    paddingTop?: Adaptive<Size>;
    paddingRight?: Adaptive<Size>;
    paddingBottom?: Adaptive<Size>;
    paddingLeft?: Adaptive<Size>;
    /** Alias of \`padding\` (uniform). */
    p?: Padding;
    /** Alias of \`paddingLeft\` + \`paddingRight\`. */
    px?: Size;
    /** Alias of \`paddingTop\` + \`paddingBottom\`. */
    py?: Size;
    /** Logical paddings: they follow the element's `dir`. */
    paddingStart?: Size;
    paddingEnd?: Size;
    /** Canonical names of `paddingStart`/`paddingEnd`. */
    paddingInlineStart?: Size;
    paddingInlineEnd?: Size;
    pt?: Size;
    pr?: Size;
    pb?: Size;
    pl?: Size;
    margin?: Adaptive<Margin>;
    // The engine routes each margin side, and the `mt/mr/mb/ml` aliases, as rem
    // lengths on every widget: `Text({ marginTop: 4 })` is legal at runtime.
    marginTop?: Adaptive<Size>;
    marginRight?: Adaptive<Size>;
    marginBottom?: Adaptive<Size>;
    marginLeft?: Adaptive<Size>;
    /** Logical margins: they follow the element's `dir`. */
    marginStart?: Size;
    marginEnd?: Size;
    /** Canonical names of `marginStart`/`marginEnd`. */
    marginInlineStart?: Size;
    marginInlineEnd?: Size;
    mt?: Size;
    mr?: Size;
    mb?: Size;
    ml?: Size;
    /** Alias of `margin` (uniform). */
    m?: Margin;
    /** Alias of `marginLeft` + `marginRight`. */
    mx?: Size;
    /** Alias of `marginTop` + `marginBottom`. */
    my?: Size;
    marginVertical?: Size;
    marginHorizontal?: Size;
    bgColor?: Adaptive<Color>;
    /** Alias of `bgColor`. */
    bg?: Color;
    // Alias kept because the engine routes it and every generated template uses
    // it: `bgColor` is the short name for the same style.
    backgroundColor?: Adaptive<Color>;
    color?: Adaptive<Color>;
    borderRadius?: Adaptive<number | string>;
    elevation?: number | string;
    shadow?: string;
    // Glass and filters. A CSS value string, not an object: `backdropFilter` is
    // what makes a translucent card frosted rather than merely see-through, and
    // `maskImage` is what fades a list out at its end.
    filter?: string;
    backdropFilter?: string;
    maskImage?: string;
    // The engine routes these four on every widget (`bgImage` → `backgroundImage`
    // in translateProps.js). They are the only way to bias a crop: an `Image`
    // with `fit: 'cover'` centres on its own, while a full-bleed background can
    // be pinned to `center top` so a face stays out from under the copy.
    bgImage?: string;
    bgSize?: string;
    bgPosition?: string;
    bgRepeat?: string;
    /** Canonical name of `bgRepeat`. */
    backgroundRepeat?: string;
    /** Blur applied to the background image only (children stay sharp). */
    bgBlur?: number;
    /** Blur applied to the widget itself (CSS filter). */
    blur?: number;
    /** Blur of whatever is behind the widget (CSS backdrop-filter). */
    backdropBlur?: number;
    opacity?: Adaptive<number>;
    // CSS animation/transition/transform are routed by the engine like any
    // other flat style prop (`translateProps.js`), so the editor has to know
    // about them too. `Skeleton` narrows `animation` to its own presets while
    // still accepting a raw CSS animation string via the `string & {}` escape.
    transition?: string;
    animation?: string;
    transform?: string;
    translate?: string;
    rotate?: string;
    scale?: string;
    transformOrigin?: string;
    // SVG paint for inline icons and illustrations (a `fill` on the path, a
    // `stroke` on its outline), routed like any other flat style.
    fill?: string;
    fillOpacity?: number;
    stroke?: string;
    strokeLinecap?: string;
    strokeLinejoin?: string;
    strokeDasharray?: string;
    stopColor?: string;
    stopOpacity?: number;
    vectorEffect?: string;
    // Tabular figures keep a numeric column from jittering; a stretched face is
    // a real family axis; `verticalAlign` settles an icon beside a line of text.
    fontVariantNumeric?: string;
    fontStretch?: string;
    fontStyle?: 'normal' | 'italic' | 'oblique' | string;
    verticalAlign?: string;
    listStyle?: string;
    textUnderlineOffset?: Size;
    textDecorationColor?: Color;
    textShadow?: string;
    overflowWrap?: string;
    scrollbarWidth?: 'auto' | 'thin' | 'none';
    // CSS longhands the registry routes on every widget (Batch 296): they used
    // to paint only through the fallback, shouting UNKNOWN PROP on every use.
    // `outline` is deliberately absent: the focus ring belongs to the engine.
    textIndent?: Size;
    wordSpacing?: Size;
    textRendering?: string;
    fontFeatureSettings?: string;
    hyphens?: 'none' | 'manual' | 'auto' | string;
    writingMode?: 'horizontal-tb' | 'vertical-rl' | 'vertical-lr' | string;
    objectPosition?: string;
    tabSize?: number;
    caretColor?: Color;
    listStyleType?: string;
    listStylePosition?: 'inside' | 'outside' | string;
    float?: 'left' | 'right' | 'none' | 'inline-start' | 'inline-end' | string;
    clear?: 'left' | 'right' | 'both' | 'none' | string;
    contain?: string;
    contentVisibility?: 'visible' | 'auto' | 'hidden' | string;
    scrollBehavior?: 'auto' | 'smooth';
    scrollMargin?: Size;
    scrollMarginTop?: Size;
    scrollMarginRight?: Size;
    scrollMarginBottom?: Size;
    scrollMarginLeft?: Size;
    scrollPadding?: Size;
    scrollPaddingTop?: Size;
    scrollPaddingRight?: Size;
    scrollPaddingBottom?: Size;
    scrollPaddingLeft?: Size;
    // Modern visual and platform controls.
    mixBlendMode?: string;
    isolation?: 'auto' | 'isolate';
    colorScheme?: 'light' | 'dark' | 'light dark' | 'dark light' | 'normal' | 'only light' | string;
    appearance?: string;
    accentColor?: Color;
    forcedColorAdjust?: 'auto' | 'none';
    resize?: 'none' | 'both' | 'horizontal' | 'vertical' | 'block' | 'inline';
    overscrollBehavior?: string;
    boxShadow?: string;
    willChange?: string;
    gradient?: string;
    clipPath?: string;
    aspectRatio?: string;
    lineClamp?: number;
    webkitBoxOrient?: string;
    gridTemplateColumns?: string;
    gridTemplateRows?: string;
    gridAutoFlow?: string;
    placeItems?: string;
    justifyItems?: string;
    placeContent?: string;
    justifySelf?: string;
    gridColumn?: string;
    gridRow?: string;
    gridArea?: string;
    gridTemplateAreas?: string;
    gridAutoColumns?: string;
    order?: number;
    gapX?: Size;
    gapY?: Size;
    /** Canonical names of `gapX`/`gapY`. */
    columnGap?: Size;
    rowGap?: Size;
    backgroundClip?: string;
    textFillColor?: Color;
    visible?: boolean;
    disabled?: boolean;
    // The handler receives a DOM Event on every widget that forwards the click
    // through the engine (Container, Row, Column, Text, Button, Icon, Image,
    // Avatar, Card, ListTile). A widget that answers with a value declares its
    // own: Switch/Checkbox/Radio pass the new boolean, Accordion the expanded
    // state. `(widget: Widget)` named an argument no call site ever received,
    // so a correct `onPress: (checked: boolean) => ...` was underlined.
    onPress?: (event?: Event) => void;
    onClick?: (event?: Event) => void;
    /** The spelling Flet uses for a press; the same click event. */
    onTap?: (event?: Event) => void;
    /** Fires once when a press is held down (pointer or touch). */
    onLongPress?: (event?: Event) => void;
    /** How long a press must be held, in ms. Default 500. */
    longPressDelay?: number;
    /** Pointer enters the widget (the engine routes it to `mouseenter`). */
    onHover?: (event?: Event) => void;
    /** Pointer leaves the widget (the engine routes it to `mouseleave`). */
    onHoverEnd?: (event?: Event) => void;
    // The lowercase alias the engine also routes (`{ prop: "onclick" }` in
    // translateProps); the generated AppBar reaches for it.
    onclick?: (event?: Event) => void;
    // A child's own cross-axis answer to its parent's `alignItems`. It belongs on
    // `CommonProps` rather than on the layouts because the widget that needs it is
    // the *child* — a chip centred inside a row whose other children stretch.
    alignSelf?: AlignSelf;
    // Alias of `alignSelf`, matching the `justify` / `alignItems` shorthand style.
    selfAlign?: AlignSelf;
    // Text-clamping trio. The engine routes all three on any widget
    // (`translateProps.js`), and the one-line ellipsis recipe
    // (`overflow: 'hidden'` + `textOverflow: 'ellipsis'` + `whiteSpace: 'nowrap'`)
    // is written on a `Text`, which used to reject it as an unknown prop.
    overflow?: 'auto' | 'hidden' | 'visible' | 'scroll' | 'clip';
    overflowX?: 'auto' | 'hidden' | 'visible' | 'scroll' | 'clip';
    overflowY?: 'auto' | 'hidden' | 'visible' | 'scroll' | 'clip';
    textOverflow?: 'clip' | 'ellipsis' | string;
    whiteSpace?: 'normal' | 'nowrap' | 'pre' | 'pre-wrap' | 'pre-line' | string;
    id?: string;
    className?: string;
    /** Explicit style escape hatch: inline styles under their flat-prop names,
     *  plus `--custom` properties. Prefer flat props when one exists. */
    css?: Record<string, string | number>;
    /** Milliseconds (or a CSS time) that every later style change of this widget eases over. */
    animate?: number | string;
    /** Curve for `animate`: a framework easing name (`easeOut`) or any CSS timing function. */
    animateCurve?: string;
    /** Animate changes to `opacity` from the current value (Flet `animate_opacity`). */
    animateOpacity?: number | { duration?: number; curve?: string } | null;
    /** Animate changes to `scale` from the current transform (Flet `animate_scale`). */
    animateScale?: number | { duration?: number; curve?: string } | null;
    /** Animate changes to `rotate` from the current angle (Flet `animate_rotation`). */
    animateRotation?: number | { duration?: number; curve?: string } | null;
    /** Animate changes to `offset` from the current translation (Flet `animate_offset`). */
    animateOffset?: number | { duration?: number; curve?: string } | null;
    /** Animate changes to `left`/`top` from the current position (Flet `animate_position`). */
    animatePosition?: number | { duration?: number; curve?: string } | null;
    /** Animate changes to `width`/`height` from the current size (Flet `animate_size`). */
    animateSize?: number | { duration?: number; curve?: string } | null;
    /** Called with the widget's box size whenever a ResizeObserver reports a change (e.g. `onResize: ({ width, height }) => ...`). */
    onResize?: (size: { width: number; height: number }) => void;
    ref?: (widget: Widget) => void;
    disableTransform?: boolean;
    /** Enables the press shrink feedback. Disabled by default. */
    pressEffect?: boolean;
    /** Whether breakpoint maps resolve on this widget. Default `true`; `false` keeps values fixed. */
    adaptive?: boolean;
    // The generic engine surface: names the registry routes on EVERY widget,
    // so they belong to CommonProps and not to one widget's interface (Batch
    // 315). A widget may narrow one with its own meaning (Button's `size`
    // preset): the base type is the widest honest one, which keeps that
    // narrowing legal.
    align?: 'left' | 'center' | 'right' | 'justify' | 'start' | 'end' | string;
    alignContent?: string;
    alt?: string;
    autocomplete?: string;
    background?: string | Widget | null;
    borderStyle?: string;
    checked?: boolean;
    decoration?: string;
    description?: string | Widget;
    draggable?: boolean;
    expand?: boolean | number;
    fit?: string;
    fontFamily?: string;
    gridAutoRows?: Size;
    href?: string;
    label?: string | null;
    letterSpacing?: number | string;
    lineHeight?: number | string;
    max?: number | string | Date;
    message?: string;
    min?: number | string | Date;
    name?: string;
    // The engine hands the widget's own arguments to these; each widget
    // narrows the signature on its own interface.
    onBlur?: (...args: any[]) => void;
    onChange?: (...args: any[]) => void;
    onEnd?: (...args: any[]) => void;
    onError?: (...args: any[]) => void;
    onFocus?: (...args: any[]) => void;
    onInput?: (...args: any[]) => void;
    onLoad?: (...args: any[]) => void;
    onPause?: (...args: any[]) => void;
    onPlay?: (...args: any[]) => void;
    onProgress?: (...args: any[]) => void;
    onTimeUpdate?: (...args: any[]) => void;
    paddingHorizontal?: Adaptive<Size>;
    paddingVertical?: Adaptive<Size>;
    paintOrder?: string;
    placeholder?: string | boolean;
    readOnly?: boolean;
    readonly?: boolean;
    required?: boolean;
    rounded?: boolean | Size;
    selected?: boolean;
    src?: string;
    step?: number | string;
    subtitle?: string | Widget;
    text?: string;
    textColor?: Color | string;
    textStroke?: string;
    title?: string | Widget | null;
    touchAction?: string;
    type?: string;
    userSelect?: string;
    weight?: number | string;
    wrap?: boolean | string;
    // Every `data-*` and `aria-*` prop is forwarded to the DOM untouched —
    // `PASSTHROUGH_PREFIXES` in translateProps.js is the engine's own list — so
    // the type has to allow what the engine honours. An icon-only control has no
    // other way to say what it is, and a declaration that forbids `aria-label`
    // teaches an editor to flag the one line that makes a widget accessible.
    [attribute: `aria-${string}`]: string | number | undefined;
    [attribute: `data-${string}`]: string | number | boolean | undefined;
    // A design token: `--card: "#fff"` is written with style.setProperty, and
    // every widget accepts it (the templates define their whole palette this way).
    [property: `--${string}`]: string | number | undefined;
  }

  /**
   * A value or its per-breakpoint map. The engine resolves a map for every
   * prop it routes, so the layout props accept one anywhere.
   */
  export type Adaptive<T> = T | Partial<Record<Breakpoint, T>>;

  // =========================================================================
  // useState Hook (persistent across page reloads with RamStore)
  // =========================================================================
  export function useState<T>(
    key: string,
    initialState: T | (() => T),
    widget?: Widget,
    propName?: string
  ): [
    T,
    (value: T | ((prev: T) => T)) => void,
    (callback: (newValue: T, oldValue: T) => void) => () => void
  ] & {
    /** Live read of the current value. */
    readonly value: T;
    /** Coerces the tuple to the live state value, never to the tuple itself. */
    valueOf(): T;
    readonly key: string;
  };

  /** Reads a state key without creating a hook or a subscription. */
  export function getState<T>(key: string): T | null;

  export function useWatchState<T>(
    key: string,
    callback: (newValue: T, oldValue: T) => void
  ): () => void;

  /**
   * A keyed derived value with automatic dependency tracking. It reads state
   * reactives or other live values, recomputes when one changes, and notifies
   * bound widgets only when its result changes (Object.is). Pass it into a
   * prop for a surgical update, or coerce it in a template for one app render.
   */
  export function computed<T>(key: string, compute: () => T): T;
  /** Drops one computed value, or every one when the key is omitted. */
  export function clearComputed(key?: string): void;

  export interface Store<S extends Record<string, any> = Record<string, any>> {
    /** The whole current state (a copy of the live object). */
    get(): S;
    /** One key's current value. */
    get<K extends keyof S>(key: K): S[K];
    set<K extends keyof S>(key: K, value: S[K]): void;
    patch(values: Partial<S>): void;
    reset(): void;
    subscribe(callback: (state: S, previous: S) => void): () => void;
    /** A live value for one key: pass it into a widget prop and the engine
     *  binds that widget to the store's state key. */
    value<K extends keyof S>(key: K): S[K];
    /** Writes a pending (debounced) change now. */
    flush(): void;
  }
  export function createStore<S extends Record<string, any>>(
    key: string,
    defaults?: S,
    options?: { persist?: boolean; wait?: number }
  ): Store<S>;

  // =========================================================================
  // Frontend services
  // =========================================================================
  export function saveRam<T>(key: string, value: T): boolean;
  export function getRam<T>(key: string): T | null;
  export function getAllRam(): Record<string, any>;
  export function getAllRamKeys(): string[];
  export function hasRam(key: string): boolean;
  export function updateRam<T>(key: string, value: T): boolean;
  export function deleteRam(key: string): boolean;
  export function clearAllRam(): boolean;
  export function subscribeRam<T>(
    callback: (key: string | null, newValue: T | null, oldValue: T | null) => void
  ): () => void;
  export function getRamItemCount(): number;
  export function isRamAvailable(): boolean;

  export interface ErrorEntry {
    id: number;
    when: string;
    message: string;
    stack: string;
    phase: string;
    widgetName: string | null;
    event: string | null;
    source: string | null;
    /** Recent interactions/navigation that led to the failure. */
    breadcrumbs?: Array<{
      at: string;
      action: string;
      widgetName: string | null;
      event: string | null;
      detail: string | null;
    }>;
    url: string;
    userAgent: string;
  }
  /** Keeps one failure in the journal (the error boundary calls it). */
  export function recordError(error: unknown, context?: Record<string, any>): ErrorEntry;
  /** A copy of the journal, oldest first. */
  export function getErrors(): ErrorEntry[];
  export function clearErrors(): void;
  /** Subscribes to new failures; returns the unsubscribe. */
  export function subscribeErrors(
    listener: (entry: ErrorEntry, entries: ErrorEntry[]) => void
  ): () => void;
  /** The journal as a Markdown report ready to hand to a person or an AI. */
  export function formatErrorReport(extra?: { note?: string; app?: string }): string;
  /** Installs the default error-report modal (createWidget already calls it). */
  export function ensureErrorReporter(options?: { githubRepo?: string | (() => string); frameworkRepo?: string | (() => string); appName?: string; appVersion?: string }): void;
  /** Queues a short message: one SnackBar at a time, the rest waits. Returns how many are pending. */
  export function toast(message: string, options?: { duration?: number; type?: "normal" | "success" | "error" | "warning" | "info"; action?: string; onAction?: () => void; onClose?: () => void }): number;
  /** Drops the queue and hides the visible message. */
  export function clearToasts(): void;

  export function saveSession<T>(key: string, value: T): boolean;
  export function getSession<T>(key: string): T | null;
  export function getSessionSync<T>(key: string): T | null;
  export function updateSession<T>(key: string, value: T): boolean;
  export function deleteSession(key: string): boolean;
  export function clearAllSession(): boolean;
  export function hasSession(key: string): boolean;
  export function getAllSessionKeys(): string[];
  export function getAllSessionData(): Record<string, any>;
  export function getSessionSize(): number;
  export function deleteSessionByPrefix(prefix: string): number;
  export function deleteSessionBySuffix(suffix: string): number;
  export function getSessionItemCount(): number;
  export function isSessionAvailable(): boolean;

  export function saveData<T>(key: string, value: T, options?: { ttl?: number }): boolean;
  export function subscribeStorage(
    listener: (key: string | null, newValue: any, oldValue: any) => void
  ): () => void;
  export class StorageError extends Error {
    constructor(message: string, code: "QUOTA_EXCEEDED" | "UNAVAILABLE", cause?: any);
    code: "QUOTA_EXCEEDED" | "UNAVAILABLE";
    cause?: any;
  }
  export function isQuotaError(error: any): boolean;
  export function getLastStorageError(): StorageError | null;
  export function getData<T>(key: string): T | null;
  export function getDataSync<T>(key: string): T | null;
  export function updateData<T>(key: string, value: T): boolean;
  export function deleteData(key: string): boolean;
  export function clearAllData(): boolean;
  export function hasData(key: string): boolean;
  export function getAllKeys(): string[];
  export function getAllData(): Record<string, any>;
  export function getStorageSize(): number;
  export function deleteDataByPrefix(prefix: string): number;
  export function deleteDataBySuffix(suffix: string): number;
  export function getItemCount(): number;
  export function isStorageAvailable(): boolean;

  export interface HttpRequestOptions extends RequestInit {
    body?: any;
    headers?: Record<string, string>;
    params?: Record<string, string | number | boolean | null | undefined>;
    timeout?: number;
    /** Shape of the response; by default it follows the server's content type. */
    responseType?: "json" | "text" | "blob" | "arrayBuffer" | "arraybuffer";
  }

  export function httpRequest<T = any>(
    method: string,
    url: string,
    options?: HttpRequestOptions
  ): Promise<T>;
  export function httpGet<T = any>(url: string, options?: HttpRequestOptions): Promise<T>;
  export function httpPost<T = any>(url: string, options?: HttpRequestOptions): Promise<T>;
  export function httpPut<T = any>(url: string, options?: HttpRequestOptions): Promise<T>;
  export function httpPatch<T = any>(url: string, options?: HttpRequestOptions): Promise<T>;
  export function httpDelete<T = any>(url: string, options?: HttpRequestOptions): Promise<T>;
  export function addInterceptor(
    interceptor: (url: string, config: RequestInit) => { url?: string; config?: RequestInit } | void
  ): () => void;

  // =========================================================================
  // Service namespaces
  // =========================================================================
  // Each store is also exported as a namespace object whose members are exactly
  // the functions above, so both call styles are valid:
  //   saveRam("k", 1)   |   RamStore.saveRam("k", 1)
  // Members are typed through `typeof` so a namespace can never drift from the
  // individual declaration.
  export const RamStore: {
    saveRam: typeof saveRam;
    getRam: typeof getRam;
    getAllRam: typeof getAllRam;
    getAllRamKeys: typeof getAllRamKeys;
    hasRam: typeof hasRam;
    updateRam: typeof updateRam;
    deleteRam: typeof deleteRam;
    clearAllRam: typeof clearAllRam;
    subscribeRam: typeof subscribeRam;
    getRamItemCount: typeof getRamItemCount;
    isRamAvailable: typeof isRamAvailable;
  };

  export const Session: {
    saveSession: typeof saveSession;
    getSession: typeof getSession;
    getSessionSync: typeof getSessionSync;
    updateSession: typeof updateSession;
    deleteSession: typeof deleteSession;
    clearAllSession: typeof clearAllSession;
    hasSession: typeof hasSession;
    getAllSessionKeys: typeof getAllSessionKeys;
    getAllSessionData: typeof getAllSessionData;
    getSessionSize: typeof getSessionSize;
    deleteSessionByPrefix: typeof deleteSessionByPrefix;
    deleteSessionBySuffix: typeof deleteSessionBySuffix;
    getSessionItemCount: typeof getSessionItemCount;
    isSessionAvailable: typeof isSessionAvailable;
  };

  export interface NamespacedStorage {
    namespace: string;
    saveData: typeof saveData;
    getData: typeof getData;
    getDataSync: typeof getDataSync;
    updateData: typeof updateData;
    deleteData: typeof deleteData;
    clearAllData: typeof clearAllData;
    hasData: typeof hasData;
    getAllKeys: typeof getAllKeys;
    getAllData: typeof getAllData;
    getStorageSize: typeof getStorageSize;
    deleteDataByPrefix: typeof deleteDataByPrefix;
    deleteDataBySuffix: typeof deleteDataBySuffix;
    getItemCount: typeof getItemCount;
    isStorageAvailable: typeof isStorageAvailable;
  }

  export function createStorage(options?: { namespace?: string; ttl?: number }): NamespacedStorage;

  export const Storage: {
    subscribeStorage: typeof subscribeStorage;
    saveData: typeof saveData;
    getData: typeof getData;
    getDataSync: typeof getDataSync;
    updateData: typeof updateData;
    deleteData: typeof deleteData;
    clearAllData: typeof clearAllData;
    hasData: typeof hasData;
    getAllKeys: typeof getAllKeys;
    getAllData: typeof getAllData;
    getStorageSize: typeof getStorageSize;
    deleteDataByPrefix: typeof deleteDataByPrefix;
    deleteDataBySuffix: typeof deleteDataBySuffix;
    getItemCount: typeof getItemCount;
    isStorageAvailable: typeof isStorageAvailable;
  };

  // =========================================================================
  // Layouts
  // =========================================================================
  export interface ContainerProps extends CommonProps {
    direction?: 'row' | 'column';
    gap?: number | string;
    justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
    // `start`/`end`/`baseline` are CSS Box Alignment values the engine passes
    // through untouched, so the type has to admit them.
    alignItems?: 'flex-start' | 'center' | 'flex-end' | 'start' | 'end' | 'baseline' | 'stretch';
    alignContent?: 'flex-start' | 'center' | 'flex-end' | 'start' | 'end' | 'stretch' | 'space-between' | 'space-around' | 'space-evenly';
    wrap?: boolean | 'wrap' | 'nowrap' | 'wrap-reverse';
    child?: Widget;
    children?: Widget[];
    expand?: boolean | number;
    flex?: number;
    minHeight?: Size;
    maxHeight?: Size;
    minWidth?: Size;
    maxWidth?: Size;
    overflow?: 'auto' | 'hidden' | 'visible' | 'scroll';
  }
  export function Container(props: ContainerProps): FletWidget;

  export interface RowProps extends CommonProps {
    /** A column count (number or breakpoint map). With it, children become a responsive grid. */
    columns?: number | Partial<Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', number>>;
    gap?: number | string;
    justifyContent?: ContainerProps['justifyContent'];
    alignItems?: ContainerProps['alignItems'];
    alignContent?: ContainerProps['alignContent'];
    wrap?: boolean | 'wrap' | 'nowrap' | 'wrap-reverse';
    children?: Widget[];
    onPress?: (event?: Event) => void;
  }
  export function Row(props: RowProps): FletWidget;

  export interface ColumnProps extends CommonProps {
    gap?: number | string;
    justifyContent?: ContainerProps['justifyContent'];
    alignItems?: ContainerProps['alignItems'];
    alignContent?: ContainerProps['alignContent'];
    children?: Widget[];
    onPress?: (event?: Event) => void;
  }
  export function Column(props: ColumnProps): FletWidget;

  /**
   * Layers its children in the same box.
   *
   * The first child stays in the flow and gives the stack its size; every child
   * after it is taken out of the flow and painted over that box, so a stack with
   * nothing sized and no sized first child has no room for its layers.
   *
   * `alignment` is the corner a layer with no edges of its own sits on
   * (top-left by default). A layer that names `top`/`right`/`bottom`/`left` keeps
   * those, and a child that declares its own `position` is left in the flow.
   */
  export interface StackProps extends CommonProps {
    children?: Widget[];
    position?: 'relative' | 'absolute' | 'stack';
    alignment?: 'top-left' | 'top-center' | 'top-right' | 'center-left' | 'center' | 'center-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  }
  export function Stack(props: StackProps): FletWidget;

  export interface ListViewProps extends CommonProps {
    data?: any[];
    renderItem?: (item: any, index: number) => Widget;
    /** Pre-rendered rows, used as-is when no renderItem is given (editor trees). */
    children?: Widget[];
    /** Single pre-rendered row. */
    child?: Widget;
    height?: number | string;
    width?: number | string;
    itemSize?: number;
    gap?: number;
    wrapItems?: boolean;
    /** Columns per row in grid mode (virtual or CSS grid); a breakpoint map follows the window. */
    crossAxisCount?: Adaptive<number>;
    /**
     * Grid mode only: virtualize the rows inside the scroll viewport, keeping
     * only the visible rows (plus `bufferSize`) in the DOM. Needs a fixed
     * `itemSize` row pitch; without it the grid is the plain CSS grid.
     */
    virtual?: boolean;
    onEndReached?: () => void;
    onEndReachedThreshold?: number;
    /** Fired with the virtual window ({ start, end }) every time it moves. */
    onVisibleRangeChange?: (range: { start: number; end: number }) => void;
    onRefresh?: (done: () => void) => void;
    /** A refresh is in flight (the indicator, not the request). */
    refreshing?: boolean;
    ListHeaderComponent?: (() => Widget) | Widget;
    ListFooterComponent?: (() => Widget) | Widget;
    ListEmptyComponent?: (() => Widget) | Widget;
    showsScrollIndicator?: boolean;
    bufferSize?: number;
    expand?: boolean | number;
  }
  export function ListView(props: ListViewProps): FletWidget & {
    data: any[];
    refreshing: boolean;
    updateData(newData: any[]): void;
    getVisibleRange(): { start: number; end: number };
    scrollToIndex(index: number, animated?: boolean): void;
    scrollToStart(animated?: boolean): void;
    scrollToEnd(animated?: boolean): void;
  };

  export interface GridViewProps extends CommonProps {
    /**
     * Number of columns, or a full `grid-template-columns` value such as
     * `repeat(auto-fill, minmax(160px, 1fr))`. Defaults to 2; a breakpoint
     * map (`{ xs: 1, md: 3 }`) follows the window.
     */
    columns?: Adaptive<number | string>;
    /** @deprecated Alias of `columns` kept from the ListView-backed implementation. */
    crossAxisCount?: Adaptive<number>;
    /** Gutter between cells, in framework units. `gap` (from CommonProps) wins when both are given. Defaults to 8. */
    spacing?: number;
    /**
     * Height of every row, in framework units (or a CSS value like `1fr`).
     * Omit it — or pass `"auto"` — for natural rows sized by their tallest cell.
     */
    itemHeight?: number | string;
    /**
     * Width/height ratio of every cell: the row height is derived from the
     * column width (`1` keeps cells square), like a classic grid view's
     * `childAspectRatio`. An explicit `itemHeight` wins over it.
     */
    itemAspectRatio?: number;
    /** Alias of `itemAspectRatio`, named like the classic grid view prop. */
    childAspectRatio?: number;
    /** Row track size (`grid-auto-rows`) that `itemHeight` feeds; set it directly for values like `1fr`. */
    gridAutoRows?: Size;
    /** @deprecated Alias of `itemHeight` kept from the ListView-backed implementation. */
    itemSize?: number | string;
    /**
     * Virtualize the grid: only the visible rows live in the DOM, inside a
     * bounded scroll viewport. Uses `itemHeight`/`itemSize` as the fixed row
     * pitch; `itemAspectRatio`, `childAspectRatio` and `gridAutoRows` need
     * natural rows and do not apply.
     */
    virtual?: boolean;
    /** Lets a flex child grow to fill available space. */
    expand?: boolean | number;
    /** The items to lay out, built one by one with `renderItem`. */
    data?: any[];
    /** Builds one cell from an item: `(item, index) => Widget`. */
    renderItem?: (item: any, index: number) => Widget;
    /**
     * The cells themselves, laid out `columns` per row. This is the same contract
     * as `data` + `renderItem` read the other way round: pass the built widgets
     * here, or the items plus a builder. One of the two — `data` wins.
     */
    children?: Widget[] | Widget;
  }
  export function GridView(props: GridViewProps): FletWidget & {
    data: any[];
    updateData(newData: any[]): void;
  };

  // =========================================================================
  // Widgets básicos
  // =========================================================================
  export interface TextSpanProps extends CommonProps {
    text?: string;
    bold?: boolean;
    italic?: boolean;
    color?: Color;
    size?: number;
    weight?: 'normal' | 'bold' | 'bolder' | 'lighter' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900' | number;
    underline?: boolean;
    strikethrough?: boolean;
  }
  export interface TextProps extends CommonProps {
    text?: string;
    value?: string;
    children?: string;
    /** Rich text: replaces the plain content with these inline spans (each keeps its own styles). */
    spans?: Array<TextSpanProps>;
    size?: number;
    color?: Color;
    // CSS `font-weight`: the two keywords, the numeric scale as a number or as
    // the same scale written as a string (`'600'` is what a design token table
    // prints), and the relative keywords the engine forwards untouched.
    weight?: 'normal' | 'bold' | 'bolder' | 'lighter' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900' | number;
    align?: 'left' | 'center' | 'right' | 'justify';
    /** Vertical alignment of the text inside its own box; needs a `height` taller than the content to have room to align in. */
    verticalAlign?: 'top' | 'middle' | 'bottom';
    italic?: boolean;
    decoration?: 'underline' | 'line-through' | 'overline';
    lineHeight?: number | string;
    letterSpacing?: number | string;
    /** Glyph outline, e.g. `"4px #fff"` (-webkit-text-stroke). Pair with paintOrder. */
    textStroke?: string;
    /** `"stroke fill"` puts the textStroke rim behind the fill so the centre keeps its colour. */
    paintOrder?: string;
    type?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p';
    styles?: Array<'bold' | 'italic' | 'underline' | 'strikethrough' | 'mark' | 'small' | 'code'>;
    /** Whether the text can be selected by press-and-hold. Defaults to `'none'`: labels are UI, not copy, and a hold belongs to the row's own gestures. Pass `'text'` (or `'auto'`) for text meant to be copied. */
    userSelect?: 'auto' | 'none' | 'text' | 'contain' | 'all';
    onPress?: (event?: Event) => void;
  }
  export function Text(props: TextProps): FletWidget;
  export function TextSpan(props: TextSpanProps): FletWidget;

  export interface ButtonProps extends CommonProps {
    // `size` here is the button preset (height + font), not the global CSS
    // font size CommonProps declares: the widget owns the name, like DataTable
    // owns `rows`. `fontSize` is still the raw style when one is needed.
    text?: string;
    onPress?: () => void;
    variant?: Adaptive<'filled' | 'tonal' | 'outlined' | 'text' | 'ghost' | 'destructive'>;
    bgColor?: Color;
    gradient?: string;
    color?: Color;
    textColor?: Color;
    size?: Adaptive<'small' | 'medium' | 'large'>;
    fullWidth?: boolean;
    borderRadius?: number | string;
    elevation?: number;
    icon?: string;
    iconLeft?: string;
    iconRight?: string;
    iconTop?: string;
    iconBottom?: string;
    iconPosition?: 'left' | 'right' | 'top' | 'bottom';
    padding?: Padding;
    margin?: Margin;
    /** A press in flight: a ring turns, the button is not pressable, `aria-busy` is set. */
    loading?: boolean;
    /** With a destination the button is a real `<a>`: a disabled or loading link loses its href. */
    href?: string;
    target?: string;
    rel?: string;
  }
  export function Button(props: ButtonProps): FletWidget;

  export interface IconButtonProps extends CommonProps {
    /** Icon name (material icon or the app's icon set). */
    icon?: string;
    /** Accessible name; preferred when present. */
    label?: string;
    /** Accessible name, overrides `label`. */
    ariaLabel?: string;
    /** Square target in framework units; the icon is 55% of it. Defaults to 40. */
    size?: number | string;
    /** Icon and foreground color; defaults to the theme text color. */
    color?: Color;
    /** Icon color, overriding `color`. */
    iconColor?: Color;
    /** Disables the control and removes it from the tab order. */
    disabled?: boolean;
    /** Called on click/Enter/Space. */
    onPress?: (event?: Event) => void;
  }
  export function IconButton(props: IconButtonProps): FletWidget;

  export interface SpinnerProps extends CommonProps {
    /** Diameter in framework units. Defaults to 16. */
    size?: number;
    color?: Color;
    /** Stroke width in SVG units (0-10). Defaults to 2. */
    thickness?: number;
    /** Milliseconds per full turn. Defaults to 800. */
    speed?: number;
    /** Accessible name; without one the spinner is aria-hidden. */
    label?: string | null;
  }
  /** A compact indeterminate loading ring. */
  export function Spinner(props?: SpinnerProps): FletWidget;

  export interface ToggleProps extends Omit<CommonProps, 'onPress'> {
    /** Visible label. */
    text?: string;
    /** Material icon name (alias of iconLeft). */
    icon?: string;
    iconLeft?: string;
    iconRight?: string;
    /** Current pressed state. */
    pressed?: boolean;
    /** Called after a press flips the state. */
    onChange?: (pressed: boolean) => void;
    /** Alias of onChange (shadcn name). */
    onPressedChange?: (pressed: boolean) => void;
    /** Unpressed look: quiet text or outlined. */
    variant?: 'default' | 'outline';
    size?: 'small' | 'medium' | 'large';
    disabled?: boolean;
    /** Accessible name when there is no visible text. */
    label?: string;
    /** Extra callback for every successful press. */
    onPress?: () => void;
    /** Alias of onPress. */
    onTap?: () => void;
  }
  /** A two-state button (shadcn Toggle). */
  export function Toggle(props?: ToggleProps): FletWidget & {
    isPressed(): boolean;
    setPressed(pressed: boolean): void;
  };

  export interface KbdProps extends CommonProps {
    /** Label of one keycap, e.g. "Ctrl + K" or "⌘K". */
    text?: string;
    /** Keys of a combination, rendered as separate keycaps joined by "+". */
    keys?: string[];
  }
  /** A keyboard keycap (semantic <kbd>) for shortcut hints. */
  export function Kbd(props?: KbdProps): FletWidget;

  export interface IconProps extends CommonProps {
    // `icon` is the runtime alias the widget reads first (`icon || name`), so
    // both spellings describe a glyph and neither is the odd one out.
    name?: string;
    icon?: string;
    size?: number;
    color?: Color;
    onPress?: (event?: Event) => void;
  }
  export function Icon(props: IconProps): FletWidget;

  export interface ImageProps extends CommonProps {
    src: string;
    alt?: string;
    width?: Size;
    height?: Size;
    fit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
    circular?: boolean;
    downloadable?: boolean;
    downloadFileName?: string;
    /** Layer shown when there is no usable source. Passing one makes the root a wrapper around the image. */
    fallback?: Widget;
    /** Called with the native DOM `load` Event once the image decodes. */
    onLoad?: (event: Event) => void;
    /** Called with the native DOM `error` Event when the source fails to load. */
    onError?: (event: Event) => void;
    onPress?: (event?: Event) => void;
  }
  export function Image(props: ImageProps): FletWidget;

  export interface FilePickerProps extends CommonProps {
    /** Main line inside the drop zone. */
    label?: string;
    /** Secondary line under the label. */
    hint?: string;
    /** Material icon name shown above the label. */
    icon?: string;
    /** Native input `accept`: MIME types or extensions, e.g. `"audio/*"`. */
    accept?: string;
    /** Allows selecting more than one file at a time. */
    multiple?: boolean;
    /** Largest file accepted, in bytes. Larger files are reported in `meta.rejected`. */
    maxSize?: number;
    /** Called with the accepted files and the ones the size limit skipped. */
    onFiles?: (files: File[], meta: { rejected: Array<{ file: File; reason: 'too-large' }> }) => void;
    /** Opens the OS folder picker instead of the file picker. */
    directory?: boolean;
    /** In folder mode: every entry found, in place of `onFiles`. */
    onEntries?: (entries: FilePickerEntry[]) => void;
  }
  /** One entry of a picked folder. */
  export interface FilePickerEntry {
    /** The file name, extension included. */
    name: string;
    /** The file name without its extension. */
    title: string;
    /** Bytes. */
    size: number;
    mimeType: string;
    /** Android `content://` URI of the document (empty in the browser). */
    uri: string;
    /** The File object (null on Android, where the bytes stay behind the URI). */
    file: File | null;
    /** Folder path the entry was picked from ("" when unknown or at a root). */
    folder?: string;
    /** Media tags when the platform scan provides them ("" when unknown). */
    artist?: string;
    album?: string;
    genre?: string;
    /** Track length in seconds when known, else null. */
    duration?: number | null;
  }
  export function FilePicker(props?: FilePickerProps): FletWidget & {
    open(): void;
    clear(): void;
    getFiles(): File[];
  };

  export interface AvatarProps extends CommonProps {
    src?: string;
    name?: string;
    icon?: string;
    size?: number;
    bgColor?: Color;
    textColor?: Color;
    shape?: 'circle' | 'rounded' | 'square';
    online?: boolean;
    badgeColor?: Color;
    onPress?: (event?: Event) => void;
  }
  export function Avatar(props: AvatarProps): FletWidget & {
    updateContent(newProps: Partial<AvatarProps>): void;
  };

  export interface AvatarGroupProps extends CommonProps {
    /** Names, Avatar prop objects, or already-built elements, in order. */
    avatars?: Array<string | AvatarProps | Widget>;
    /** How many are drawn before the "+N" tail. */
    max?: number;
    /** Diameter of every circle, in framework units. */
    size?: number;
    /** How much each circle covers the previous one. */
    overlap?: number;
    /** Plate of the "+N" circle. */
    extraColor?: Color;
    /** Makes the "+N" circle pressable. */
    onExtraPress?: () => void;
    ariaLabel?: string;
  }
  export function AvatarGroup(props?: AvatarGroupProps): FletWidget;

  export interface TimelineItem {
    title?: string;
    time?: string;
    description?: string;
    /** Highlight the dot with `activeColor`. */
    active?: boolean;
    /** Dot colour for this item (overrides the idle one). */
    color?: string;
  }
  export interface TimelineProps extends CommonProps {
    items?: TimelineItem[];
    /** Dot diameter, in framework units. */
    dotSize?: number;
    lineColor?: Color;
    activeColor?: Color;
  }
  export function Timeline(props?: TimelineProps): FletWidget;

  export interface BreadcrumbProps extends CommonProps {
    /** The trail, root first: `{ label, onPress }` per item. */
    items?: Array<{ label: string; onPress?: () => void }>;
    /** Material icon drawn between items. */
    separator?: string;
    /** Visible items before the middle folds into an ellipsis (0 = all). */
    maxItems?: number;
    ariaLabel?: string;
  }
  export function Breadcrumb(props?: BreadcrumbProps): FletWidget;

  export interface AlertProps extends CommonProps {
    type?: "info" | "success" | "warning" | "error";
    title?: string | null;
    message?: string | Widget | null;
    /** Usually a small Button, after the copy. */
    action?: Widget | null;
    icon?: string;
    dismissible?: boolean;
    onDismiss?: () => void;
  }
  export function Alert(props?: AlertProps): FletWidget;

  export interface NumberInputProps extends CommonProps {
    value?: number;
    min?: number;
    max?: number;
    /** Increment of a stepper press; its precision is the value's precision. */
    step?: number;
    onChange?: (value: number) => void;
    disabled?: boolean;
    ariaLabel?: string;
  }
  export function NumberInput(props?: NumberInputProps): FletWidget & {
    getValue(): number;
    setValue(next: number): void;
  };

  export interface MarqueeProps extends CommonProps {
    /** What scrolls; it is duplicated, so keep it presentational. */
    child?: Widget;
    /** Pixels per second. */
    speed?: number;
    direction?: "left" | "right";
    /** Space between the two copies, in framework units. */
    gap?: number;
    pauseOnHover?: boolean;
  }
  export function Marquee(props?: MarqueeProps): FletWidget;

  export interface SwipeToDismissProps extends CommonProps {
    child?: Widget;
    /** Called after the row left the DOM. */
    onDismiss?: () => void;
    direction?: "right" | "left" | "both";
    /** Share of the width that commits the swipe, or a map keyed by direction. */
    threshold?: number | { left?: number; right?: number };
    /** Widget revealed under the row while it moves. */
    background?: Widget | null;
    /** Widget revealed under the row when it is swiped the other way. */
    secondaryBackground?: Widget | null;
    /** Called with "left" or "right" before the row leaves; false (or a promise of false) springs it back. */
    confirmDismiss?: (direction: "left" | "right") => boolean | Promise<boolean>;
    /** Duration of the exit and the spring back, in ms. Defaults to the motion scale. */
    movementDuration?: number;
    /** Called with `{ direction, offset, progress }` during the drag. */
    onUpdate?: (details: { direction: "left" | "right" | null; offset: number; progress: number }) => void;
  }
  export function SwipeToDismiss(props?: SwipeToDismissProps): FletWidget;

  export interface PanDetails {
    dx: number;
    dy: number;
    deltaX: number;
    deltaY: number;
    distance: number;
    velocityX: number;
    velocityY: number;
    velocity: number;
    pointerId: number;
  }
  export interface SwipeDetails {
    direction: "left" | "right" | "up" | "down";
    dx: number;
    dy: number;
    distance: number;
    velocityX: number;
    velocityY: number;
  }
  export interface PanEndDetails {
    dx: number;
    dy: number;
    distance: number;
    cancelled: boolean;
    velocityX: number;
    velocityY: number;
  }
  export interface ScaleDetails {
    scale: number;
    focalX: number;
    focalY: number;
  }
  export interface RotateDetails {
    rotation: number;
    focalX: number;
    focalY: number;
  }
  export interface ScaleEndDetails {
    scale: number;
    cancelled: boolean;
  }
  export interface RotateEndDetails {
    rotation: number;
    cancelled: boolean;
  }
  export interface GestureDetectorProps extends CommonProps {
    /** Content to wrap. */
    child?: Widget;
    /** Alias for `child`. */
    children?: Widget | Widget[];
    /** Called on every move with the travel and velocity. */
    onPan?: (details: PanDetails) => void;
    /** Called on release when the travel reaches `swipeThreshold`. */
    onSwipe?: (details: SwipeDetails) => void;
    /** Called on release or cancel with the travel. */
    onPanEnd?: (details: PanEndDetails) => void;
    /** Called on a two-finger pinch with the scale and focal point. */
    onScale?: (details: ScaleDetails) => void;
    /** Called on a two-finger rotate with the angle and focal point. */
    onRotate?: (details: RotateDetails) => void;
    /** Called when a pinch ends. */
    onScaleEnd?: (details: ScaleEndDetails) => void;
    /** Called when a rotate ends. */
    onRotateEnd?: (details: RotateEndDetails) => void;
    /** Ignores pointers. */
    disabled?: boolean;
    /** Travel in pixels that commits a swipe. Defaults to 24. */
    swipeThreshold?: number;
  }
  export function GestureDetector(props?: GestureDetectorProps): FletWidget;

  /** One normalized keyboard event, from a DOM key event with its Flet key label. */
  export interface KeyEvent {
    /** \`down\` for a press or repeat, \`up\` for a release. */
    type: 'down' | 'up';
    /** The DOM KeyboardEvent.key: \`ArrowLeft\`, \`a\`, \` \`. */
    key: string;
    /** The Flet key label: \`Arrow Left\`, \`A\`, \` \`, \`Numpad 7\`. */
    label: string;
    /** The DOM KeyboardEvent.code: \`ArrowLeft\`, \`KeyA\`, \`Space\`. */
    code: string;
    shift: boolean;
    ctrl: boolean;
    alt: boolean;
    meta: boolean;
    repeat: boolean;
    target: EventTarget | null;
    event: KeyboardEvent | null;
  }
  export interface KeyboardListenerProps extends Omit<CommonProps, 'onKeyDown' | 'onKeyUp'> {
    /** Content shown inside the focusable listener. */
    content?: Widget | Widget[];
    /** Alias for \`content\`. */
    child?: Widget | Widget[];
    /** Focus the listener as soon as it mounts (false by default). */
    autofocus?: boolean;
    /** Called on a key press; a repeat reports through onKeyRepeat instead. */
    onKeyDown?: (event: KeyEvent) => void;
    /** Called once for each repeat while a key is held. */
    onKeyRepeat?: (event: KeyEvent) => void;
    /** Called when the key is released. */
    onKeyUp?: (event: KeyEvent) => void;
  }
  /** A focusable wrapper that reports key down, repeat and key up events. */
  export function KeyboardListener(props?: KeyboardListenerProps): FletWidget;

  export interface ContextMenuItem {
    label: string;
    icon?: string;
    onPress?: () => void;
    disabled?: boolean;
    /** Paint the item in the readable danger ink. */
    danger?: boolean;
  }
  export interface ContextMenuProps extends CommonProps {
    /** The area that opens the menu. */
    child?: Widget;
    items?: ContextMenuItem[];
    /** Minimum panel width, in framework units. */
    width?: number;
  }
  export function ContextMenu(props?: ContextMenuProps): FletWidget & {
    open(x: number, y: number): void;
    close(): void;
  };

  export interface HoverCardProps extends CommonProps {
    /** The trigger element. */
    child?: Widget;
    /** What the panel shows (a widget or a string). */
    content?: Widget | string | null;
    placement?: 'top' | 'bottom' | 'left' | 'right';
    width?: number | string;
    /** Milliseconds of hover/focus before opening. Defaults to 180. */
    openDelay?: number;
    /** Milliseconds after leaving before closing. Defaults to 120. */
    closeDelay?: number;
    /** Start open. */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
  }
  /** A rich preview that opens on hover/focus and closes on leave/Escape. */
  export function HoverCard(props?: HoverCardProps): FletWidget & {
    open(): void;
    close(): void;
    isOpen(): boolean;
  };

  export interface PopoverProps extends CommonProps {
    /** The trigger; make it focusable (a Button) for the keyboard. */
    child?: Widget;
    content?: Widget;
    placement?: "top" | "bottom" | "left" | "right";
    width?: number | string;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
  }
  export function Popover(props?: PopoverProps): FletWidget & {
    open(): void;
    close(): void;
    toggle(): void;
  };

  export interface PageProps extends CommonProps {
    /** Widest the content gets, in framework units. */
    maxWidth?: number;
    /** Page gutter on every side. */
    padding?: number;
    /** Space between children. */
    gap?: number;
    /** Center the column when the parent is wider (true by default). */
    centered?: boolean;
    children?: Widget[];
  }
  export function Page(props?: PageProps): FletWidget;

  export interface ScrollRowProps extends CommonProps {
    children?: Widget[];
    /** Space between children, in framework units. */
    gap?: number;
    /** Inner gutter, in framework units. */
    padding?: number;
    /** Keep the native scrollbar (hidden by default). */
    showScrollbar?: boolean;
  }
  export function ScrollRow(props?: ScrollRowProps): FletWidget;

  export interface OTPProps extends CommonProps {
    /** How many digits. */
    length?: number;
    value?: string;
    onChange?: (code: string) => void;
    onComplete?: (code: string) => void;
    /** Draw dots instead of digits. */
    mask?: boolean;
    /** Edge of one box, in framework units. */
    size?: number;
    gap?: number;
    disabled?: boolean;
    ariaLabel?: string;
  }
  export function OTP(props?: OTPProps): FletWidget & {
    getValue(): string;
    setValue(next: string): void;
    clear(): void;
    focus(): void;
  };

  export interface MediaHeaderProps extends CommonProps {
    /** Photo source. */
    image?: string;
    title?: string;
    subtitle?: string;
    /** Height in framework units. */
    height?: number;
    /** Widget in the top-right corner (a back button, a favourite). */
    action?: Widget | null;
    /** Draw the gradient under the copy (true by default). */
    scrim?: boolean;
  }
  export function MediaHeader(props?: MediaHeaderProps): FletWidget;

  export interface AnimatedSwitcherProps extends CommonProps {
    /** What is shown; `update({ content })` crossfades to the new one. */
    content?: Widget;
    /** Total outgoing time in milliseconds (half is the outgoing sweep). */
    duration?: number;
    /** Transition style: "fade" (default), "scale" or "rotation" (Flet `AnimatedSwitcherTransition` names are accepted). */
    transition?: "fade" | "scale" | "rotation" | string;
    /** Total incoming time in milliseconds; defaults to `duration`. */
    reverseDuration?: number;
    /** Easing of the incoming half; defaults to "easeOut". */
    switchInCurve?: string;
    /** Easing of the outgoing half; defaults to "easeIn". */
    switchOutCurve?: string;
  }
  export function AnimatedSwitcher(props?: AnimatedSwitcherProps): FletWidget & {
    switchTo(next: Widget): Promise<void>;
    getContent(): Widget | null;
  };

  export interface SafeAreaProps extends CommonProps {
    /** Edges to reserve: "all", one edge, or an array of them. */
    edges?: "all" | "top" | "right" | "bottom" | "left" | Array<"top" | "right" | "bottom" | "left">;
    /** How the inset is applied. */
    mode?: "padding" | "margin";
    /** Extra space on every reserved edge, in framework units. */
    minimum?: number;
  }
  export function SafeArea(props?: SafeAreaProps): FletWidget;

  export interface RangeSliderProps extends CommonProps {
    min?: number;
    max?: number;
    /** The selected pair, `[low, high]`. */
    value?: [number, number];
    /** Snap increment. */
    step?: number;
    onChange?: (value: [number, number]) => void;
    /** Called when a drag ends. */
    onChangeEnd?: (value: [number, number]) => void;
    disabled?: boolean;
    activeColor?: Color;
    trackColor?: Color;
    thumbColor?: Color;
  }
  export function RangeSlider(props?: RangeSliderProps): FletWidget & {
    getValue(): [number, number];
    setValue(next: [number, number]): void;
  };

  export interface ColorPickerProps extends CommonProps {
    /** Swatches to show; the theme roles are used when omitted. */
    colors?: string[];
    value?: string;
    onChange?: (color: string) => void;
    /** Swatches per row. */
    columns?: number;
    /** Edge of one swatch, in framework units. */
    swatchSize?: number;
    ariaLabel?: string;
  }
  export function ColorPicker(props?: ColorPickerProps): FletWidget & {
    getValue(): string | null;
    setValue(next: string): void;
  };

  export interface TextAreaProps extends CommonProps {
    /** Minimum height of an auto-resizing field, in lines. */
    minLines?: number;
    /** Maximum height of an auto-resizing field, in lines (it scrolls past it). */
    maxLines?: number;
    value?: string;
    placeholder?: string;
    /** Visible label above the box. */
    label?: string | null;
    /** Visible lines when empty. */
    rows?: number;
    /** Character limit; a counter appears when it is set. */
    maxLength?: number;
    onInput?: (value: string) => void;
    onChange?: (value: string) => void;
    disabled?: boolean;
    readOnly?: boolean;
    /** Grow with the content. */
    autoResize?: boolean;
    resize?: "none" | "both" | "horizontal" | "vertical";
    ariaLabel?: string;
  }
  export function TextArea(props?: TextAreaProps): FletWidget & {
    getValue(): string;
    setValue(next: string): void;
    focus(): void;
  };

  export interface TagInputProps extends CommonProps {
    tags?: string[];
    placeholder?: string;
    onChange?: (tags: string[]) => void;
    /** Ceiling for the list. */
    maxTags?: number;
    /** Keep a repeated tag (false by default). */
    allowDuplicates?: boolean;
    disabled?: boolean;
    ariaLabel?: string;
  }
  export function TagInput(props?: TagInputProps): FletWidget & {
    getValue(): string[];
    setValue(next: string[]): void;
  };

  export interface CardProps extends CommonProps {
    child?: Widget;
    children?: Widget[];
    elevation?: number;
    padding?: Padding;
    borderRadius?: number | string;
    showBorder?: boolean;
    borderWidth?: number;
    borderStyle?: 'solid' | 'dashed' | 'dotted';
    borderColor?: Color;
    onPress?: (event?: Event) => void;
  }
  export function Card(props: CardProps): FletWidget;

  export interface ListTileProps extends CommonProps {
    leftItem?: Widget;
    title?: string | Widget;
    subtitle?: string | Widget;
    description?: string | Widget;
    /** Text props merged into the title, e.g. `{ size: 16, weight: "700" }`. */
    titleProps?: Partial<TextProps>;
    /** Text props merged into the subtitle. */
    subtitleProps?: Partial<TextProps>;
    /** Text props merged into the description line. */
    descriptionProps?: Partial<TextProps>;
    rightItem?: Widget;
    /** Space between the left item, the text column and the right item. */
    gap?: number;
    onPress?: (event?: Event) => void;
    selected?: boolean;
    disabled?: boolean;
    divider?: boolean;
    paddingHorizontal?: number;
    paddingVertical?: number;
    bgColor?: Color;
    selectedBgColor?: Color;
    hoverColor?: Color;
    elevation?: number;
    borderRadius?: number;
  }
  export function ListTile(props: ListTileProps): FletWidget;

  export interface ProgressBarProps extends CommonProps {
    value?: number;
    max?: number;
    height?: number;
    /** Thickness of the painted bar when it differs from the widget's height. */
    barHeight?: number;
    width?: number | string;
    color?: Color;
    backgroundColor?: Color;
    borderRadius?: number;
    label?: string;
    showValue?: boolean;
    valuePosition?: 'left' | 'right' | 'top' | 'bottom';
    indeterminate?: boolean;
    striped?: boolean;
    animatedStripes?: boolean;
  }
  export function ProgressBar(props: ProgressBarProps): FletWidget & {
    value: number;
    updateProgress(value: number): void;
    getValue(): number;
    setValue(value: number): void;
  };

  export interface RatingProps extends CommonProps {
    value?: number;
    max?: number;
    size?: number;
    allowHalf?: boolean;
    activeColor?: Color;
    inactiveColor?: Color;
    showValue?: boolean;
    valueColor?: Color;
    valueSize?: number;
    readOnly?: boolean;
    /** Inert: no Tab stop, no press, announced as disabled (a programmatic set still works). */
    disabled?: boolean;
    gap?: number;
    iconActive?: string;
    iconInactive?: string;
    iconHalf?: string;
    onChange?: (value: number) => void;
  }
  export function Rating(props: RatingProps): FletWidget & {
    value: number;
    setValue(value: number): void;
    getValue(): number;
  };

  export interface ChipProps extends CommonProps {
    /** Widget painted before the icon and label (an image, an initials badge…). */
    avatar?: Widget;
    label: string;
    icon?: string;
    onPress?: () => void;
    onDelete?: () => void;
    variant?: 'filled' | 'outlined';
    color?: Color;
    textColor?: Color;
    borderColor?: Color;
    // Chip reads `size` as a font size in pixels and scales its icons from it,
    // so the preset union was a type the implementation never accepted.
    size?: number;
    borderRadius?: number | string;
    elevation?: number;
    gap?: number;
    /** Inert: no press, no delete, out of the Tab order, announced as disabled. */
    disabled?: boolean;
    /** Chosen state of a filter chip (`aria-pressed`), painted with the accent plate. */
    selected?: boolean;
  }
  export function Chip(props: ChipProps): FletWidget;

  export interface AdSenseProps extends CommonProps {
    client?: string;
    slot?: string;
    format?: string;
    responsive?: boolean;
    test?: boolean;
    width?: Size;
    height?: Size;
    placeholder?: boolean;
    label?: string;
    bgColor?: Color;
    color?: Color;
    borderColor?: Color;
    onLoad?: (widget: Widget) => void;
    onError?: (error: Error, widget: Widget) => void;
    children?: Widget[];
  }
  export function AdSense(props: AdSenseProps): FletWidget & {
    refresh(): Widget;
    load(): void;
    getElement(): Widget;
  };

  export interface AdMobProps extends Omit<CommonProps, 'position'> {
    adId?: string;
    isTesting?: boolean;
    position?: 'top' | 'bottom';
    size?: string;
    margin?: number;
    interstitialId?: string;
    rewardedId?: string;
    autoShow?: boolean;
    /** Opt in to native ads. Requires a configured AdMob App ID (GADApplicationIdentifier in Info.plist / APPLICATION_ID in AndroidManifest.xml); until set, mounting is placeholder-only so a misconfigured app never crashes. */
    autoInitialize?: boolean;
    width?: Size;
    height?: Size;
    placeholder?: boolean;
    label?: string;
    bgColor?: Color;
    color?: Color;
    borderColor?: Color;
    plugin?: object;
    onLoaded?: (widget: Widget) => void;
    onFailed?: (error: Error, widget: Widget) => void;
    onDismissed?: () => void;
  }
  export function AdMob(props: AdMobProps): FletWidget & {
    show(): Promise<unknown>;
    hide(): Promise<unknown>;
    showInterstitial(): Promise<unknown>;
    showRewarded(): Promise<unknown>;
    getPlugin(): object | null;
  };

  export interface BadgeProps extends Omit<CommonProps, 'position'> {
    value: string | number;
    child: Widget;
    bgColor?: Color;
    color?: Color;
    size?: number;
    position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
    offset?: number;
    borderWidth?: number;
    borderColor?: Color;
    showZero?: boolean;
    max?: number;
    /** Paint the bare dot without its label. Default `true` keeps the label. */
    showLabel?: boolean;
  }
  export function Badge(props: BadgeProps): FletWidget & {
    updateValue(newValue: string | number): void;
  };

  export interface SliderProps extends Omit<CommonProps, 'onPress'> {
    value?: number;
    min?: number;
    max?: number;
    step?: number;
    /** Snap to this many equal parts of the range; wins over `step` while positive. */
    divisions?: number;
    disabled?: boolean;
    width?: number | string;
    height?: number;
    thumbSize?: number;
    color?: Color;
    /** Colour of the knob alone, when it must differ from the filled track. */
    thumbColor?: Color;
    trackColor?: Color;
    orientation?: 'horizontal' | 'vertical';
    inverted?: boolean;
    /** What a press and a move may do: tap-and-slide (default), tap-only, slide-only or slide-thumb. */
    interaction?: 'tap-and-slide' | 'tap-only' | 'slide-only' | 'slide-thumb';
    /** Buffered/secondary value painted behind the fill (a media bar's buffer). */
    secondaryTrackValue?: number;
    /** Colour of the buffered track behind the fill. Defaults to the theme's `primaryBg`. */
    secondaryTrackColor?: Color;
    showValue?: boolean;
    /** Value bubble over the thumb while dragging: `true` for the live value, or the text to show. */
    valueLabel?: boolean | string;
    /** Round the value the readout and the bubble show. */
    round?: boolean;
    valuePrefix?: string;
    valueSuffix?: string;
    showMarks?: boolean;
    marks?: Array<{ value: number; label?: string; color?: Color; size?: number }>;
    striped?: boolean;
    animatedStripes?: boolean;
    stripeColor?: string;
    glow?: boolean;
    /** Canonical press/change callback, like every other FletBox widget. */
    onPress?: (value: number) => void;
    /** @deprecated Alias of `onPress`. */
    onChanged?: (value: number) => void;
    onChangeEnd?: (value: number) => void;
    /** Only read by `update()`: paint the value without firing the change callback. */
    silent?: boolean;
    /** Render the browser's own `<input type="range">` instead of the painted slider; onPress and onChangeEnd still receive numbers. */
    native?: boolean;
  }
  export function Slider(props: SliderProps): FletWidget & {
    value: number;
    min: number;
    max: number;
    step: number;
    setValue(value: number, triggerChange?: boolean, triggerEnd?: boolean): void;
    getValue(): number;
    update(props: Partial<SliderProps>): void;
  };


  export interface AccordionPanelSpec {
    title: string | Widget;
    children?: Widget;
    /** Open when the group is first painted. */
    expanded?: boolean;
    disabled?: boolean;
  }
  export interface AccordionGroupProps extends CommonProps {
    /** One entry per collapsible panel. */
    panels?: AccordionPanelSpec[];
    /** Keep several panels open. Default `false`. */
    allowMultiple?: boolean;
    /** Called with the open indices after every change. */
    onChange?: (open: number[]) => void;
    /** Space between panels. */
    gap?: number;
  }
  /** A list of Accordions sharing one open state. */
  export function AccordionGroup(props?: AccordionGroupProps): FletWidget & {
    getExpanded(): number[];
    setExpanded(index: number, open?: boolean): void;
  };

  export interface AccordionProps extends Omit<CommonProps, 'onPress'> {
    title: string | Widget;
    /** The panel content, or a builder run again every time the panel opens when `maintainState` is false. */
    children: Widget | (() => Widget);
    expanded?: boolean;
    /**
     * @deprecated Use `onPress` instead — it receives the same boolean.
     */
    onToggle?: (expanded: boolean) => void;
    /** Fired with the new expanded state when a panel opens or closes. */
    onPress?: (expanded: boolean) => void;
    variant?: 'contained' | 'outlined' | 'ghost';
    borderRadius?: number;
    bgColor?: Color;
    expandedColor?: Color;
    titleColor?: Color;
    /** Colour of the rule between the header and the panel. */
    dividerColor?: Color;
    titleSize?: number;
    titleWeight?: string;
    titlePadding?: string;
    /** Compact header; an explicit `titlePadding` still wins. */
    dense?: boolean;
    /** Minimum height of the header, in framework units. */
    minTileHeight?: number;
    /** When false only the code opens and closes the panel. Default `true`. */
    canTapHeader?: boolean;
    contentPadding?: string;
    iconCollapsed?: string;
    iconExpanded?: string;
    iconColor?: Color;
    iconSize?: number;
    divider?: boolean;
    disabled?: boolean;
    animate?: boolean;
    animationDuration?: number;
    elevation?: number;
    /** Fill while collapsed (contained variant); falls back to `bgColor`. */
    collapsedBgColor?: Color;
    /** Icon color while collapsed; falls back to `iconColor`. */
    collapsedIconColor?: Color;
    /** Keep the panel content mounted while collapsed. Default `true`. */
    maintainState?: boolean;
  }
  export function Accordion(props: AccordionProps): FletWidget & {
    expanded: boolean;
    setExpanded(exp: boolean, triggerCallback?: boolean): void;
    toggle(): void;
    update(props: Partial<AccordionProps>): void;
  };

  export interface DividerProps extends Omit<CommonProps, 'margin'> {
    color?: Color;
    thickness?: number;
    margin?: number | { top?: number; right?: number; bottom?: number; left?: number };
    orientation?: 'horizontal' | 'vertical';
    /** Inset from the start edge of the line. */
    leadingIndent?: number;
    /** Inset from the end edge of the line. */
    trailingIndent?: number;
  }
  export function Divider(props?: DividerProps): FletWidget;

  export interface EmptyStateProps extends CommonProps {
    /** Material icon name. @default "inbox" */
    icon?: string;
    /** Headline. @default "Nothing here" */
    title?: string;
    /** Supporting line under the headline. */
    message?: string | null;
    /** Usually a Button, placed under the copy. */
    action?: Widget | null;
    iconSize?: number;
    /** Diameter of the circle behind the icon. */
    plateSize?: number;
    iconColor?: Color;
    titleColor?: Color;
    messageColor?: Color;
  }
  export function EmptyState(props?: EmptyStateProps): FletWidget;


  // =========================================================================
  // Formularios e interacción
  // =========================================================================
  export interface InputProps extends CommonProps {
    value?: string;
    placeholder?: string;
    type?: 'text' | 'date' | 'email' | 'password' | 'number' | 'tel' | 'search' | 'url' | 'color';
    label?: string;
    error?: boolean | string;
    disabled?: boolean;
    readonly?: boolean;
    /** Common-prop spelling of `readonly`; both names reach the native field. */
    readOnly?: boolean;
    required?: boolean;
    size?: 'small' | 'medium' | 'large';
    variant?: 'outlined' | 'filled' | 'underlined';
    fullWidth?: boolean;
    borderRadius?: number;
    validation?: 'none' | 'letters' | 'numbers' | 'email' | 'alphanumeric' | 'safe' | 'custom';
    /**
     * Live filter on every keystroke. A string/RegExp requires the whole
     * candidate value to match (the edit is rejected otherwise); a function
     * returns the filtered string, true/undefined to accept, or false/null to
     * reject.
     */
    inputFilter?: string | RegExp | ((value: string) => string | boolean | null | undefined);
    maxLength?: number;
    /** Native `autocomplete` attribute (`"off"` by default; pass `"on"`, `"email"`, … for autofill). */
    autocomplete?: string;
    /** Native autocorrect hint (`autocorrect` attribute; honoured by Safari). */
    autocorrect?: boolean;
    /** Whether the platform offers spelling suggestions (`spellcheck`). */
    enableSuggestions?: boolean;
    /** Background of the selected text (a `::selection` rule scoped to the field). Defaults to the theme's primary token. */
    selectionColor?: Color;
    /** Ink of the selected text. Defaults to the theme's onPrimary token. */
    selectionTextColor?: Color;
    /** Fired with the event when a pointer goes down outside the field. */
    onTapOutside?: (event: Event) => void;
    /** Compact field: less vertical padding (an explicit `contentPadding` wins). */
    dense?: boolean;
    /** Padding inside the native field, in framework units (a number, a list or a CSS string). */
    contentPadding?: Size | Size[];
    /** Whether the field's text can be selected. Default `true`. */
    selectable?: boolean;
    iconLeft?: string;
    iconRight?: string;
    iconColor?: Color;
    iconSize?: number;
    onIconPress?: () => void;
    clearable?: boolean;
    passwordToggle?: boolean;
    /** Widget rendered inside the field, before the native input. */
    prefix?: Widget;
    /** Widget rendered inside the field, after the native input. */
    suffix?: Widget;
    /** Fired with the current selection whenever it can change. */
    onSelectionChange?: (selection: { start: number; end: number; value: string }) => void;
    showValidationMessage?: boolean;
    showValidationIcon?: boolean;
    /** Permanent hint below the field; an error message takes its place. */
    helper?: string;
    /** Shows the current/max character count when `maxLength` is set. */
    showCounter?: boolean;
    customPattern?: string;
    onValidated?: (isValid: boolean, message: string) => void;
    onChange?: (value: string, event?: Event) => void;
    /** Alias of `onChange`, for a consistent name across form widgets. */
    onValueChange?: (value: string, event?: Event) => void;
    onInput?: (value: string, event?: Event) => void;
    onFocus?: (event: Event) => void;
    onBlur?: (event: Event) => void;
    onEnter?: (value: string, event: Event) => void;
  }
  export function Input(props: InputProps): FletWidget & {
    /** The native `<input>` the widget painted: the only place `placeholder` and `value` are visible. */
    _input: HTMLInputElement;
    getValue(): string;
    setValue(value: string): void;
    isValid(): boolean;
    validate(): { valid: boolean; message: string };
    reset(): void;
    focus(): void;
    blur(): void;
  };

  export interface RadioProps extends Omit<CommonProps, 'onPress'> {
    selected?: boolean;
    /**
     * @deprecated Use `onPress` instead — it receives the same boolean.
     */
    onSelect?: (selected: boolean) => void;
    /** Fired with the new state when the radio is picked. */
    onPress?: (selected: boolean) => void;
    disabled?: boolean;
    size?: number;
    activeColor?: Color;
    label?: string;
    /** Side of the label. Default `right`. */
    labelPosition?: 'left' | 'right';
    /** Ink of the inner dot. Default `colors.onPrimary`. */
    fillColor?: Color;
    /** Plate style of the selected state. Default `filled`. */
    variant?: 'filled' | 'outlined';
    /** Pressing an already selected radio clears it. Default `false`. */
    toggleable?: boolean;
    name?: string;
  }
  export function Radio(props: RadioProps): FletWidget & {
    select(): void;
    unselect(): void;
    isSelected(): boolean;
  };

  export interface RadioGroupProps extends CommonProps {
    items?: Array<string | { value: any; label?: string; disabled?: boolean }>;
    value?: string;
    onChange?: (value: string, item: { value: string; label: string; disabled: boolean }) => void;
    direction?: "row" | "column";
    /** Accessible name of the group. */
    label?: string;
    disabled?: boolean;
  }
  export function RadioGroup(props?: RadioGroupProps): FletWidget & {
    getValue(): string | null;
    setValue(next: string): void;
  };

  export interface WheelPickerProps extends CommonProps {
    items?: Array<string | { value: any; label?: string }>;
    value?: string;
    onChange?: (value: string, index: number, item: { value: string; label: string }) => void;
    /** Height of one row, in framework units. */
    itemHeight?: number;
    /** Rows shown; the middle one is the value. */
    visible?: number;
    /** Wrap the wheel at both ends instead of clamping. */
    looping?: boolean;
    width?: number;
    ariaLabel?: string;
  }
  export function WheelPicker(props?: WheelPickerProps): FletWidget & {
    getValue(): string | null;
    setValue(next: string, options?: { animate?: boolean }): void;
  };

  export interface AutocompleteProps extends CommonProps {
    value?: string;
    suggestions?: Array<string | { value: any; label?: string }>;
    onInput?: (value: string) => void;
    onSelect?: (value: string, option: { value: string; label: string }) => void;
    /** Default: case-insensitive match on the label. `false` keeps suggestions as given. */
    filter?: false | ((option: { value: string; label: string }, text: string) => boolean);
    /** Characters needed before the list opens. */
    minChars?: number;
    maxSuggestions?: number;
    placeholder?: string;
    label?: string;
    ariaLabel?: string;
    disabled?: boolean;
    iconLeft?: string;
    clearable?: boolean;
    width?: number;
  }
  export function Autocomplete(props?: AutocompleteProps): FletWidget & {
    getValue(): string;
    setValue(next: string): void;
    open(): void;
    close(): void;
  };

  export interface DatePickerProps extends CommonProps {
    /** `YYYY-MM-DD`. */
    value?: string;
    onChange?: (iso: string) => void;
    /** How the field prints the date; the value stays ISO. */
    format?: string;
    label?: string;
    placeholder?: string;
    /** Accessible name when there is no label. */
    ariaLabel?: string;
    disabled?: boolean;
    clearable?: boolean;
    iconLeft?: string;
    /** Month and weekday names in the calendar. */
    locale?: string;
    firstDayOfWeek?: number;
    /** Earliest selectable day, `YYYY-MM-DD`. */
    min?: string;
    /** Latest selectable day, `YYYY-MM-DD`. */
    max?: string;
    width?: number;
  }
  export function DatePicker(props?: DatePickerProps): FletWidget & {
    getValue(): string;
    setValue(next: string): void;
    open(): void;
    close(): void;
  };

  export interface TimePickerProps extends CommonProps {
    /** `HH:MM`, 24-hour. */
    value?: string;
    onChange?: (value: string) => void;
    /** `"12"` adds an AM/PM wheel. */
    hourFormat?: "24" | "12";
    /** Minutes between rows (5, 15...). */
    minuteStep?: number;
    label?: string;
    placeholder?: string;
    /** Accessible name when there is no label. */
    ariaLabel?: string;
    disabled?: boolean;
    clearable?: boolean;
    iconLeft?: string;
    width?: number;
  }
  export function TimePicker(props?: TimePickerProps): FletWidget & {
    getValue(): string;
    setValue(next: string): void;
    open(): void;
    close(): void;
  };

  export interface CheckboxGroupProps extends CommonProps {
    items?: Array<string | { value: any; label?: string; disabled?: boolean }>;
    /** Checked values. */
    value?: string[];
    onChange?: (values: string[]) => void;
    /** Visible name of the group (also its accessible name). */
    label?: string;
    direction?: "row" | "column";
    /** Disables every option. */
    disabled?: boolean;
  }
  export function CheckboxGroup(props?: CheckboxGroupProps): FletWidget & {
    getValue(): string[];
    setValue(next: string[]): void;
  };

  export interface MultiSelectProps extends CommonProps {
    items?: Array<string | { value: any; label?: string; disabled?: boolean }>;
    /** Chosen values. */
    value?: string[];
    onChange?: (values: string[]) => void;
    placeholder?: string;
    label?: string;
    /** Accessible name when there is no label. */
    ariaLabel?: string;
    /** Ceiling: further options are ignored. */
    maxSelected?: number;
    disabled?: boolean;
    width?: number;
  }
  export function MultiSelect(props?: MultiSelectProps): FletWidget & {
    getValue(): string[];
    setValue(next: string[]): void;
    open(): void;
    close(): void;
  };

  export interface TransferListProps extends CommonProps {
    items?: Array<string | { value: any; label?: string }>;
    /** Values on the right side. */
    value?: string[];
    onChange?: (values: string[]) => void;
    /** Names of the two panes. */
    titles?: [string, string];
    /** Height of each pane, in framework units. */
    height?: number;
    disabled?: boolean;
    /** Accessible name of the group. */
    ariaLabel?: string;
    width?: number;
  }
  export function TransferList(props?: TransferListProps): FletWidget & {
    getValue(): string[];
    setValue(next: string[]): void;
  };

  export interface SplitterProps extends CommonProps {
    /** First pane (left or top). */
    start?: Widget;
    /** Second pane (right or bottom). */
    end?: Widget;
    /** Horizontal puts the panes side by side. */
    direction?: "horizontal" | "vertical";
    /** Percentages, normalized to 100. */
    sizes?: [number, number];
    /** Smallest pane, in framework units. */
    minSize?: number;
    /** Thickness of the divider, in framework units. */
    handleSize?: number;
    onChange?: (sizes: [number, number]) => void;
  }
  export function Splitter(props?: SplitterProps): FletWidget & {
    getSizes(): [number, number];
    setSizes(next: [number, number]): void;
  };

  export interface Command {
    label: string;
    icon?: string;
    shortcut?: string;
    /** Extra words the filter may match. */
    keywords?: string;
    disabled?: boolean;
    onPress?: (command: Command) => void;
  }
  export interface CommandPaletteProps extends CommonProps {
    commands?: Array<string | Command>;
    /** Called after a command runs (or when one without onPress is chosen). */
    onSelect?: (command: Command) => void;
    onClose?: () => void;
    placeholder?: string;
    emptyText?: string;
    /** Accessible name of the listbox. */
    ariaLabel?: string;
    maxResults?: number;
  }
  export function CommandPalette(props?: CommandPaletteProps): FletWidget & {
    open(): void;
    close(): void;
    isOpen(): boolean;
    getValue(): string;
  };

  export interface PullToRefreshProps extends CommonProps {
    /** The scrollable content. */
    child?: Widget;
    /** Called when the pull passes the threshold; a returned promise keeps the indicator up. */
    onRefresh?: () => void | Promise<any>;
    /** Pull distance (after damping) that triggers it. */
    threshold?: number;
    /** Furthest the content follows. */
    maxPull?: number;
    disabled?: boolean;
    /** Height of the scroll area; content height by default. */
    height?: number;
  }
  export function PullToRefresh(props?: PullToRefreshProps): FletWidget & {
    refresh(): void;
    isRefreshing(): boolean;
  };

  export interface SignaturePadProps extends CommonProps {
    /** Surface width, in framework units. */
    width?: number;
    /** Surface height, in framework units. */
    height?: number;
    penColor?: string;
    penWidth?: number;
    /** Surface fill; it is part of the exported PNG. */
    backgroundColor?: string;
    /** Called with the data URL after a stroke, and with `""` after clearing. */
    onChange?: (value: string) => void;
    disabled?: boolean;
    /** Accessible name of the surface. */
    ariaLabel?: string;
    hint?: string;
    clearText?: string;
  }
  export function SignaturePad(props?: SignaturePadProps): FletWidget & {
    getValue(): string;
    setValue(next: string): void;
    clear(): void;
    isEmpty(): boolean;
  };

  export interface HeroProps extends CommonProps {
    /** Identity shared by the two ends (recorded as `data-hero`). */
    tag?: string;
    child?: Widget;
    /** Flight time in ms; 0 cuts. */
    duration?: number;
    /** CSS easing of the flight. */
    curve?: string;
  }
  export function Hero(props?: HeroProps): FletWidget & {
    flyTo(target: HTMLElement, options?: { duration?: number; curve?: string }): Promise<void>;
  };

  export interface SwitchProps extends Omit<CommonProps, 'onPress'> {
    value?: boolean;
    /**
     * @deprecated Use `onPress` instead — it receives the same boolean.
     */
    onToggle?: (value: boolean) => void;
    /** Fired with the new state when the switch is flipped. */
    onPress?: (value: boolean) => void;
    disabled?: boolean;
    size?: 'small' | 'medium' | 'large';
    activeColor?: Color;
    label?: string;
    /** Paint the label beside the track. Default `true`; `false` is a bare toggle. */
    showLabel?: boolean;
    /** Where the label sits relative to the track. Default `left`. */
    labelPosition?: 'left' | 'right';
    /** Material icon name painted inside the thumb. */
    thumbIcon?: string;
    /** Track colour when off. Defaults to the theme's grey. */
    inactiveTrackColor?: Color;
    /** Knob colour when on. */
    thumbColor?: Color;
    /** Knob colour when off; defaults to `thumbColor`. */
    inactiveThumbColor?: Color;
    /** Outline colour of the track (painted as an inset ring). */
    trackOutlineColor?: Color;
    /** Outline width of the track, in framework units. */
    trackOutlineWidth?: number;
    /** Track tint while the pointer is over the switch. */
    hoverColor?: Color;
  }
  export function Switch(props: SwitchProps): FletWidget & {
    updateValue(value: boolean): void;
    getValue(): boolean;
  };

  export interface CheckboxProps extends Omit<CommonProps, 'onPress'> {
    /** Explicit ink for the tick. */
    checkColor?: Color;
    /** Explicit fill of the box, in any state. */
    fillColor?: Color;
    /** `null` is the mixed state (only kept when `tristate` is on). */
    checked?: boolean | null;
    /** Let the value be the third state and cycle false -> true -> mixed. */
    tristate?: boolean;
    /**
     * @deprecated Use `onPress` instead — it receives the same boolean.
     */
    onCheck?: (checked: boolean | null) => void;
    /** Fired with the new state when the box is ticked or cleared (null when mixed). */
    onPress?: (checked: boolean | null) => void;
    disabled?: boolean;
    size?: number;
    activeColor?: Color;
    label?: string;
    /**
     * How the checked state is painted. `outlined` (default) keeps the box hollow and
     * draws the tick in `activeColor`; `filled` turns the whole box into an
     * `activeColor` plate and takes the tick to whichever ink reads on it.
     */
    variant?: 'outlined' | 'filled';
    /** A third state ("some of the children are on"), announced as `aria-checked="mixed"`. */
    indeterminate?: boolean;
  }
  export function Checkbox(props: CheckboxProps): FletWidget & {
    setChecked(checked: boolean, triggerCallback?: boolean): void;
    getChecked(): boolean;
    setIndeterminate(indeterminate: boolean, triggerCallback?: boolean): void;
  };

  export type DropdownOption = { label: string; value: any; icon?: string };
  export interface DropdownProps extends Omit<CommonProps, 'onPress'> {
    options: (string | DropdownOption)[];
    value?: any;
    placeholder?: string;
    disabled?: boolean;
    label?: string;
    error?: boolean;
    /** Words under the field, shown unless an error replaces them. */
    helperText?: string;
    /** Words under the field while `error` is on. */
    errorText?: string;
    /** Text on the right of the hint row (a counter, a limit…). */
    counterText?: string;
    /** Padding inside the selector; defaults to the size preset's. */
    contentPadding?: Size | Size[];
    /** Keep the field operable. `false` paints it but refuses the gesture (no dimming). */
    interactive?: boolean;
    /** Which edge of the field the open panel aligns to. Default `start`. */
    menuAlign?: 'start' | 'end';
    /** Border colour while the field is focused. Defaults to the theme primary. */
    focusedBorderColor?: Color;
    // `text` is not a preset the widget styles — it is the honest name for
    // "no chrome": transparent, borderless, just the label and the chevron,
    // which is how an inline model picker inside a composer is built.
    variant?: 'outlined' | 'filled' | 'text';
    size?: 'small' | 'medium' | 'large';
    borderRadius?: number;
    color?: Color;
    bgColor?: Color;
    textColor?: Color;
    optionHoverColor?: Color;
    clearable?: boolean;
    width?: number | string;
    /** Height ceiling of the open panel, in framework units or any CSS value. */
    menuHeight?: number | string;
    /** Width of the open panel; defaults to the field's width. */
    menuWidth?: number | string;
    /** Adds a filter field to the open panel: typing narrows the options. */
    enableFilter?: boolean;
    /** Icon painted before the selected value. */
    leadingIcon?: string;
    /** Icon painted after the arrow. */
    trailingIcon?: string;
    /** Icon painted instead of `trailingIcon` when a value is selected. */
    selectedTrailingIcon?: string;
    portal?: boolean;
    /**
     * @deprecated Use `onPress` instead — it receives the same value.
     */
    onChange?: (value: any) => void;
    /**
     * Fired when the selection changes, with the chosen value; `null` when the
     * selection is cleared. Only the value is sent — read the label from the
     * option that carries it.
     */
    onPress?: (value: any) => void;
  }
  export function Dropdown(props: DropdownProps): FletWidget & {
    value: any;
    options: DropdownOption[];
    disabled: boolean;
    error: boolean;
    open(): void;
    close(): void;
    update(props: Partial<DropdownProps>): void;
  };

  // =========================================================================
  // Alert dialogs and feedback
  // =========================================================================
  export interface SnackBarOptions {
    message: string;
    action?: string;
    onAction?: () => void;
    duration?: number;
    type?: 'normal' | 'success' | 'error' | 'warning' | 'info';
    position?: 'bottom' | 'top';
    backgroundColor?: string;
    textColor?: string;
    actionColor?: string;
    dismissible?: boolean;
    borderRadius?: number;
    padding?: Padding;
    margin?: number;
    elevation?: number;
    animationDuration?: number;
    zIndex?: number;
    onShow?: () => void;
    onClose?: () => void;
  }
  export function SnackBar(options: SnackBarOptions): { close(): void; show(): void; getElement(): Widget };

  export interface ModalProps {
    title?: string;
    ariaLabel?: string;
    content?: Widget | string;
    actions?: Widget[];
    closeOnOverlayClick?: boolean;
    closeOnEsc?: boolean;
    width?: number | string;
    minWidth?: number;
    maxWidth?: number | string;
    maxHeight?: number | string;
    backgroundColor?: Color;
    borderRadius?: number | string;
    border?: string;
    borderColor?: Color;
    borderWidth?: number;
    shadow?: string;
    elevation?: number;
    padding?: Padding;
    contentBgColor?: Color;
    contentElevation?: number;
    headerBgColor?: Color;
    headerTextColor?: Color;
    headerBorder?: string | false;
    headerPadding?: Padding;
    headerElevation?: number;
    footerBgColor?: Color;
    footerBorder?: string | false;
    footerPadding?: Padding;
    footerElevation?: number;
    overlayColor?: Color;
    backdropFilter?: string;
    showCloseButton?: boolean;
    zIndex?: number;
    onOpen?: () => void;
    onClose?: () => void;
  }
  export function Modal(props: ModalProps): {
    /** The overlay element: a builder mounts this, a host may reparent it. */
    el: HTMLElement;
    getElement(): HTMLElement;
    open(): void;
    close(): void;
    toggle(): void;
    destroy(): void;
    isOpen: boolean;
    /** Generic door: `{ content, title, padding }` route to the updaters below. */
    update(props: { content?: Widget | string; title?: string; padding?: Padding }): unknown;
    updateContent(content: Widget | string): void;
    updateTitle(title: string): void;
    updatePadding(padding: Padding): void;
    setLoading(loading: boolean, loadingText?: string): void;
  };

  export interface BottomSheetProps {
    content: Widget;
    title?: string;
    actions?: Widget[];
    height?: number | string;
    maxHeight?: number | string;
    showDragHandle?: boolean;
    closeOnOverlayClick?: boolean;
    closeOnDragDown?: boolean;
    showCloseButton?: boolean;
    backgroundColor?: Color;
    overlayColor?: Color;
    dragHandleColor?: Color;
    headerTextColor?: Color;
    headerBorderColor?: Color;
    actionBorderColor?: Color;
    borderRadius?: number;
    shadow?: string;
    headerPadding?: Padding;
    contentPadding?: Padding;
    actionPadding?: Padding;
    dragHandlePadding?: Padding;
    dragHandleWidth?: number;
    dragHandleHeight?: number;
    animationDuration?: number;
    zIndex?: number;
    overlayZIndex?: number;
    onOpen?: () => void;
    onClose?: () => void;
  }
  export function BottomSheet(props: BottomSheetProps): {
    open(): void;
    close(): void;
    toggle(): void;
    destroy(): void;
  };

  export interface AlertDialogProps {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm?: () => void;
    onCancel?: () => void;
    onClose?: () => void;
    variant?: 'normal' | 'danger' | 'warning' | 'success';
    showCancel?: boolean;
    width?: number;
    borderRadius?: number;
  }
  export function AlertDialog(props: AlertDialogProps): {
    el: HTMLElement;
    open(): unknown;
    close(): unknown;
    update(props: { content?: Widget | string; title?: string; padding?: Padding }): unknown;
    setLoading(loading: boolean, loadingText?: string): unknown;
    destroy(): void;
    isOpen(): boolean;
    modal: ReturnType<typeof Modal>;
  };

  // =========================================================================
  // Navegación
  // =========================================================================
  export interface ScaffoldProps extends CommonProps {
    appBar?: Slot;
    /**
     * One navigation at a time when the app passes BOTH `leftNavBar` and
     * `bottomBar`: the sidebar from `navBreakpoint` up, the bottom bar below
     * it, re-evaluated whenever the viewport crosses a step. `false` keeps both.
     * On narrow screens a `leftNavBar` (including a `CollapsibleSideBar`) is also
     * the drawer source: with a `bottomBar` the app bar gets a hamburger menu;
     * without one a hamburger FAB opens the drawer.
     * @default true
     */
    adaptiveNav?: boolean;
    /**
     * Breakpoint where the sidebar replaces the bottom bar and the left
     * navigation becomes a drawer below it. @default "md"
     */
    navBreakpoint?: "xs" | "sm" | "md" | "lg" | "xl";
    /** Lock the mobile layout (drawer, no right nav) while testing. */
    forceMobile?: boolean;
    /** Lock the desktop layout (pinned side bars) while testing. */
    forceDesktop?: boolean;
    body?: Widget | Record<string, any>;
    bottomBar?: Slot;
    fab?: Slot;
    // `Drawer()` returns an instance, not an element, and Scaffold unwraps it.
    drawer?: Widget | DrawerInstance | null | (() => DrawerInstance | HTMLElement);
    leftNavBar?: Slot;
    leftNavBarWidth?: number;
    /** Brand/content shown in the sidebar's top row, next to the collapse toggle. */
    leftNavBarHeader?: Widget | null;
    /** Compact version of the header while the sidebar is collapsed (usually just the icon). */
    leftNavBarHeaderCollapsed?: Widget | null;
    rightNavBar?: Slot;
    rightNavBarWidth?: number;
    /**
     * @deprecated Use `leftNavBar` (or `rightNavBar`) instead.
     */
    navSideBar?: Slot;
    /**
     * @deprecated Use `leftNavBarWidth` (or `rightNavBarWidth`) instead. The
     * legacy name was accepted and then ignored — the panel kept the default
     * width, so a width written here never reached the screen.
     */
    navSideBarWidth?: number;
    /**
     * @deprecated The legacy sidebar needed this to say which side it was on.
     * `leftNavBar` and `rightNavBar` say it with their own name.
     */
    navSideBarPosition?: 'left' | 'right';
    routes?: Record<string, any>;
    /** An instance from createRouter(): the shell binds to it instead of the default router. */
    router?: ReturnType<typeof createRouter>;
    basePath?: string;
    backgroundColor?: Color;
    closeDrawerOnNavigate?: boolean;
  }
  export function Scaffold(props: ScaffoldProps): FletWidget & {
    /** Runs on every navigation of this shell; returns the unsubscribe. */
    onRouteChange(handler: (path: string) => void): () => void;
    updateLeftNavBar(cfg: any): void;
    updateRightNavBar(cfg: any): void;
    setLeftNavBarWidth(width: number): void;
    setRightNavBarWidth(width: number): void;
    openDrawer?(): void;
    closeDrawer?(): void;
  };


  export interface AppBarProps extends Omit<CommonProps, 'shadow'> {
    /** Toolbar height in framework units. Default 56. */
    toolbarHeight?: number;
    /** Leading zone width in framework units. */
    leadingWidth?: number;
    title?: string | Widget;
    leading?: Widget;
    actions?: Widget[];
    actionsGap?: number;
    backgroundColor?: Color;
    gradient?: string;
    titleColor?: Color;
    iconColor?: Color;
    elevation?: number;
    centerTitle?: boolean;
    titleSize?: number;
    titleWeight?: string;
    showBackButton?: boolean;
    backButtonRoute?: string;
    onBackPress?: () => void;
    sticky?: boolean;
    hideOnScroll?: boolean;
    scrollThreshold?: number;
    margin?: Margin;
    padding?: Padding;
    borderRadius?: number;
    shadow?: boolean | string;
    /** Visual theme of the top bar: solid, glass, neon or floating. */
    appBarTheme?: string;
  }
  export function AppBar(props: AppBarProps): FletWidget & {
    setTitle(title: string): void;
    setBackgroundColor(color: string): void;
    show(): void;
    hide(): void;
  };

  export interface DrawerItemProps extends CommonProps {
    icon?: string;
    label: string;
    route?: string;
    /** Space between the icon, the label and the trailing icon. */
    gap?: number;
    onPress?: () => void;
    onSelect?: () => void;
    trailingIcon?: string;
    hintColor?: Color;
    selectedColor?: Color;
    unselectedColor?: Color;
    iconColor?: Color;
    trailingIconColor?: Color;
    closeOnPress?: boolean;
    disableTransform?: boolean;
  }
  export function DrawerItem(props: DrawerItemProps): FletWidget;

  export interface DrawerInstance {
    open(): void;
    close(): void;
    toggle(): void;
    destroy(): void;
    /** Replace the header/body/footer without recreating the drawer. */
    updateContent(next?: { header?: Widget | null; body?: Widget[] | Widget | null; footer?: Widget | null }): void;
    element: HTMLElement;
  }
  export interface DrawerProps {
    header?: Widget;
    body?: Widget[];
    footer?: Widget;
    position?: 'left' | 'right';
    width?: number;
    onClose?: () => void;
    onOpen?: () => void;
    blur?: boolean;
    blurIntensity?: number;
    bgColor?: Color;
    elevation?: number;
    closeOnOverlayClick?: boolean;
    closeOnEsc?: boolean;
    borderRadius?: number;
    margin?: number;
  }
  export function Drawer(props: DrawerProps): DrawerInstance;
  export function openDrawer(): void;
  export function closeDrawer(): void;
  export function toggleDrawer(): void;
  export function destroyDrawer(): void;

  export interface BottomBarProps extends Omit<CommonProps, 'shadow'> {
    /** `route: null` makes an action-only tab: `onPress` fires, no navigation. */
    items: Array<{ icon: string; label?: string; route?: string | null; onPress?: () => void; badge?: number | string }>;
    currentIndex?: number;
    onTabChange?: (index: number) => void;
    backgroundColor?: Color;
    selectedColor?: Color;
    unselectedColor?: Color;
    showLabels?: boolean;
    /** When labels show: always (default), only the active one, or never. */
    labelBehavior?: 'always' | 'selected' | 'never';
    iconSize?: number;
    height?: number;
    margin?: Margin;
    borderRadius?: number;
    padding?: Padding;
    shadow?: boolean | string;
    /** Visual theme of the bar: solid, glass, neon or floating. */
    barTheme?: string;
    elevation?: number;
    useRouter?: boolean;
    /** The active plate slides under the selected tab. Defaults to true. */
    indicator?: boolean;
    /** Keeps the bar above the iPhone home indicator (`env(safe-area-inset-bottom)`). Defaults to true. */
    safeArea?: boolean;
  }
  export function BottomBar(props: BottomBarProps): FletWidget & {
    setActiveIndex(index: number): void;
    getActiveIndex(): number;
    getCurrentRoute(): string | null;
  };

  export interface FloatingActionButtonAction {
    icon: string | Widget;
    label: string;
    onPress: () => void;
    backgroundColor?: Color;
    foregroundColor?: Color;
    disabled?: boolean;
  }
  export interface FloatingActionButtonProps extends CommonProps {
    icon?: string | Widget;
    label?: string;
    onPress?: () => void;
    /** Actions arranged around the main button in a circular speed dial. */
    actions?: FloatingActionButtonAction[];
    /** Minimum distance from the main button's center to each action button, in pixels; grows as needed to prevent overlap. */
    actionRadius?: number;
    /** Layout for secondary actions: radial buttons or a labeled popup menu. Defaults to radial. */
    actionLayout?: 'radial' | 'menu';
    backgroundColor?: Color;
    foregroundColor?: Color;
    elevation?: number;
    mini?: boolean;
    extended?: boolean;
    /** Glyph size of the main button's icon (default 24, or 20 when mini). */
    iconSize?: number;
    /** Glyph size for radial speed-dial action icons (default the mini size, 20). */
    actionIconSize?: number;
    disabled?: boolean;
    margin?: number;
  }
  export function FloatingActionButton(props: FloatingActionButtonProps): FletWidget;

  export interface TabsProps extends CommonProps {
    tabs: (string | { label: string; icon?: string; badge?: number | string })[];
    children: Widget[];
    activeIndex?: number;
    onChange?: (index: number) => void;
    /** How long the indicator takes to slide to the active tab. Default 300; 0 is instant. */
    animationDuration?: number;
    /** Thickness of the underline indicator, in framework units. Default 2. */
    indicatorWeight?: number;
    /** Long tab strips scroll sideways instead of squeezing every tab. */
    scrollable?: boolean;
    variant?: 'underline' | 'filled' | 'slider' | 'pills';
    size?: 'small' | 'medium' | 'large';
    color?: Color;
    textColor?: Color;
    activeTextColor?: Color;
    bgColor?: Color;
    buttonColor?: Color;
    fullWidth?: boolean;
    showDivider?: boolean;
    dividerColor?: Color;
    showIcon?: boolean;
    iconPosition?: 'left' | 'right' | 'top' | 'bottom';
    iconSize?: number;
    badges?: (number | string)[];
    alignment?: 'left' | 'center' | 'right';
  }
  export function Tabs(props: TabsProps): FletWidget & {
    activeIndex: number;
    setActiveTab(index: number): void;
  };

  export interface CollapsibleSideBarProps extends CommonProps {
    children?: Widget;
    expanded?: boolean;
    id?: string;
    widthExpanded?: number;
    widthCollapsed?: number;
    /** Middle step: when set, the toggle cycles rail → medium → expanded. */
    widthMedium?: number;
    iconSize?: number;
    onToggle?: (expanded: boolean) => void;
    bgColor?: Color;
    borderRight?: string;
    /** Brand/content that shares the top row with the collapse toggle. */
    header?: Widget | null;
    /** Compact header shown while collapsed (usually just the icon). */
    collapsedHeader?: Widget | null;
    /** Keep the content visible and tappable while collapsed (an icon rail). */
    keepContentWhenCollapsed?: boolean;
    /** Pin: true keeps it expanded, false keeps the icon rail, undefined follows its toggle. */
    pinned?: boolean;
    onPinChange?: (pinned: boolean) => void;
    /** Fired with the level on every step: "rail", "medium" or "expanded". */
    onExpansionChange?: (level: 'rail' | 'medium' | 'expanded') => void;
    /** The rail as floating groups: items, item lists, or `{ items, label?, position? }`. */
    railGroups?: Array<Widget | Widget[] | { items: Widget | Widget[]; label?: string; position?: 'top' | 'center' | 'bottom' }>;
    /** Vertical anchor of the rail and of the expanded panel. */
    railPosition?: 'top' | 'center' | 'bottom';
    /** Gap between rail groups. */
    railGap?: number;
    /** The floating pill's own fill while collapsed (defaults to bgColor). */
    railBgColor?: Color;
  }
  export function CollapsibleSideBar(props: CollapsibleSideBarProps): FletWidget & {
    updateWidth(width: number): void;
    setPinned(pinned: boolean): void;
    setExpansion(level: 'rail' | 'medium' | 'expanded'): void;
    getExpansion(): 'rail' | 'medium' | 'expanded';
    setRailPosition(position: 'top' | 'center' | 'bottom'): void;
    setRailBgColor(color: Color): void;
    toggle(): void;
    isPinned(): boolean;
  };

  // =========================================================================
  // Router
  // =========================================================================
  export function initRouter(routes: Record<string, any>, initialPath?: string | null, options?: { base?: string; hash?: boolean; appName?: string; titles?: Record<string, string> }): void;
  /** A complete shell: one nav model draws the app bar, drawer, bottom bar (narrow) or sidebar (wide). Takes every Scaffold prop. */
  export function AppShell(props?: ScaffoldProps & { nav?: Array<{ icon?: string; label?: string; path?: string }>; brand?: string; title?: string; actions?: HTMLElement[]; navWidth?: number }): FletWidget;
  /** One nav model normalized for the shell's bars, with the active item marked by the router's segment rule. */
  export function shellNav(nav?: Array<{ icon?: string; label?: string; path?: string }>, options?: { activePath?: string }): {
    activePath: string;
    items: Array<{ icon: string; label: string; path: string; active: boolean }>;
    active: { icon: string; label: string; path: string; active: boolean } | null;
    drawerItems: Array<{ icon: string; label: string; route: string; selected: boolean }>;
    bottomBarItems: Array<{ icon: string; label: string; route: string }>;
    sidebarItems: Array<{ icon: string; label: string; route: string; selected: boolean }>;
  };
  /** An independent router: its own routes, path, history, guards and listeners (the module-level exports are one default router). */
  export function createRouter(routes: Record<string, any>, initialPath?: string | null, options?: { base?: string; hash?: boolean; appName?: string; titles?: Record<string, string> }): {
    init(routes: Record<string, any>, path?: string | null, opts?: object): void;
    goTo(path: string, params?: Record<string, any>, state?: Record<string, any>): void;
    replace(path: string, params?: Record<string, any>, state?: Record<string, any>): void;
    goBack(): void;
    goForward(): void;
    getCurrentPath(): string;
    getCurrentRoute(): any;
    isActive(path: string, exact?: boolean): boolean;
    subscribe(callback: Function): () => void;
    clear(): void;
  };
  /**
   * Wraps a dynamic-import loader as a route entry. The loader runs only when
   * the route is first visited; the default export (or resolved value) is
   * cached for later visits. Route config fields such as `transition`,
   * `keepAlive` and per-route shell visibility pass through `options`.
   */
  export function lazyRoute(
    loader: () => Promise<any> | any,
    options?: Record<string, any>
  ): { lazy: () => Promise<any> | any; [key: string]: any };
  /** Register or replace a route at runtime; returns an unregister function. */
  export function registerRoute(path: string, component: any): () => void;
  /** Remove a route at runtime; true when one was actually removed. */
  export function unregisterRoute(path: string): boolean;
  /** Snapshot of all registered routes, including runtime additions. */
  export function getRoutes(): Record<string, any>;
  export function goTo(path: string, params?: Record<string, any>, state?: Record<string, any>): void;
  /** Whether goBack() has an entry to return to (false on a deep link). */
  export function canGoBack(): boolean;
  export function goBack(): void;
  export function goForward(): void;
  export function replace(path: string, params?: Record<string, any>, state?: Record<string, any>): void;
  export function getCurrentPath(): string;
  export function getBasePath(): string;
  export function getCurrentRoute(): any;
  export function getCurrentRouteConfig(): { route: any; params: Record<string, any>; query: Record<string, any>; path: string };
  export function getRoute(path: string): any;
  export function isActive(path: string, exact?: boolean): boolean;
  export function subscribe(callback: (route: any, params: any, query: any) => void): () => void;
  export function useParams(): Record<string, any>;
  export function useQueryParams(): Record<string, any>;
  /** Data carried by the current history entry (`goTo(path, params, state)`). */
  export function useRouteState(): Record<string, any>;
  /**
   * Guard that runs before every `goTo`/`replace`. Return `false` to cancel or
   * a path to redirect. Returns an unsubscribe function.
   */
  export function beforeEach(
    guard: (context: { to: string; from: string; params: Record<string, any>; state: Record<string, any> }) => boolean | string | void
  ): () => void;
  export function buildUrl(pattern: string, params?: Record<string, any>, query?: Record<string, any>): string;
  export function clearRouter(): void;

  // =========================================================================
  // Animations
  // =========================================================================
  export interface AnimationStep {
    effect: string;
    from: any;
    to: any;
    /** Milliseconds as a number (`400`) or a CSS time as a string (`"0.4s"`). Defaults to 500. */
    duration?: number | string;
    reverse?: boolean;
    /** Repeats this step forever; a loop and a one-shot generate separate `@keyframes`. */
    loop?: boolean;
    /** Milliseconds as a number (`120`) or a CSS time as a string (`"0.12s"`). Defaults to the widget's `delay`. */
    delay?: number | string;
  }
  export interface AnimatedBoxProps extends CommonProps {
    animations: AnimationStep[];
    child: Widget;
    timing?: string;
    /** Default delay for the steps that do not name one: milliseconds or a CSS time. */
    delay?: number | string;
    fillMode?: string;
    /** Named preset ("fadeInUp", "bounceIn", "pulse",...) expanded to steps before `animations`. */
    preset?: string;
    /** Play the preset backwards, as an exit (the entrance is the same table). */
    leaving?: boolean;
    /** Start paused when false; the element gains playAnimations()/pauseAnimations()/restartAnimations(). */
    autoPlay?: boolean;
    /** Fires once when the last one-shot step ends. Loops never complete. */
    onComplete?: () => void;
    top?: number | string;
    right?: number | string;
    bottom?: number | string;
    left?: number | string;
  }
  export function AnimatedBox(props: AnimatedBoxProps): FletWidget;
  export interface RevealProps extends CommonProps {
    child?: Widget;
    /** Preset played on the child when it becomes visible ("fadeInUp" by default). */
    onEnter?: string;
    /** Share of the wrapper that must be visible (0.2 by default). */
    threshold?: number;
    rootMargin?: string;
    /** Reveal only the first time it becomes visible (true by default). */
    once?: boolean;
  }
  export function Reveal(props?: RevealProps): FletWidget;
  export interface AnimateListOptions {
    /** Preset played on an item that just appeared. */
    enter?: string | null;
    /** Preset played on an item that is leaving; without it the item is removed at once. */
    exit?: string | null;
    /** Reorder the kept items in the DOM (true by default). */
    move?: boolean;
  }
  export function animateList(
    container: Widget,
    items?: Widget[],
    options?: AnimateListOptions
  ): Promise<Widget[]>;

  export interface AnimatedTextProps extends CommonProps {
    child: Widget;
    animations: AnimationStep[];
    sameTime?: boolean;
    /** Seconds between consecutive characters (`0.05` is a 50 ms stagger). */
    delayBetween?: number;
    orientation?: 'row' | 'column';
  }
  export function AnimatedText(props: AnimatedTextProps): FletWidget;

  export interface ParallaxBoxProps extends CommonProps {
    child: Widget;
    type?: 'scroll' | 'mouse' | 'hover';
    speed?: number;
    direction?: 'vertical' | 'horizontal' | 'both';
    maxOffset?: number;
    reverse?: boolean;
    disabled?: boolean;
    onParallaxMove?: (offset: { x: number; y: number }) => void;
    duration?: number;
    easing?: string;
  }
  export function ParallaxBox(props: ParallaxBoxProps): FletWidget & {
    updateSpeed(speed: number): void;
    updateDirection(direction: string): void;
    setPosition(x: number, y: number, animate?: boolean): void;
    reset(animate?: boolean): void;
  };

  export interface AnimateHandle {
    (): boolean;
    cancel(): boolean;
    finished: Promise<true | "cancelled">;
    done: false | true | "cancelled";
  }
  export function animate(
    widget: Widget,
    property: string,
    from: any,
    to: any,
    duration?: number,
    easing?: Easing
  ): () => boolean;
  export function animate(
    widget: Widget,
    properties: Record<string, [any, any] | any | { from?: any; to: any }>,
    options?: { duration?: number; easing?: Easing; stagger?: number; loop?: boolean }
  ): AnimateHandle;
  export function stopAnimation(widget: Widget, property?: string): boolean;
  export function runAnimation(
    widget: Widget,
    property: string,
    from: any,
    to: any,
    duration: number,
    easing?: Easing,
    valueAt?: ((progress: number) => any) | null,
    onDone?: ((widget: Widget, reason: "done" | "cancelled") => void) | null,
    delayMs?: number
  ): () => boolean;
  export function sequence(
    steps?: Array<
      (() => any) | {
        target: Widget;
        to?: Record<string, any>;
        properties?: Record<string, any>;
        duration?: number;
        easing?: Easing;
        stagger?: number;
        loop?: boolean;
      }
    >
  ): Promise<any[]>;
  export function animateAsync(
    widget: Widget,
    property: string,
    from: any,
    to: any,
    duration?: number,
    easing?: Easing
  ): Promise<Widget>;
  export function fadeOut(widget: Widget, duration?: number): () => boolean;
  export function fadeIn(widget: Widget, duration?: number): () => boolean;
  export function pulse(widget: Widget, duration?: number): () => boolean;
  export function fadeOutAsync(widget: Widget, duration?: number): Promise<Widget>;
  export function fadeInAsync(widget: Widget, duration?: number): Promise<Widget>;
  export function pulseAsync(widget: Widget, duration?: number): Promise<Widget>;

  // ----- Easings, springs and the motion preference -----
  /** A curve name the imperative engine knows. */
  export type EasingName =
    | 'linear'
    | 'easeIn'
    | 'easeOut'
    | 'easeInOut'
    | 'easeInCubic'
    | 'easeOutCubic'
    | 'easeInOutCubic'
    | 'easeInQuart'
    | 'easeOutQuart'
    | 'easeInOutQuart'
    | 'easeInExpo'
    | 'easeOutExpo'
    | 'easeInOutExpo'
    | 'easeInCirc'
    | 'easeOutCirc'
    | 'easeInOutCirc'
    | 'easeInBack'
    | 'easeOutBack'
    | 'easeInOutBack'
    | 'easeInElastic'
    | 'easeOutElastic'
    | 'easeOutBounce'
    | 'standard'
    | 'emphasized'
    | 'emphasizedDecelerate'
    | 'emphasizedAccelerate';
  /** A curve name, or a curve built by `cubicBezier()` / returned by `spring()`. */
  export type Easing = EasingName | ((progress: number) => number);
  /** Every `EasingName`, in the order they are documented. */
  export const EASING_NAMES: EasingName[];
  export const EASINGS: Record<string, (t: number) => number>;
  export interface SpringOptions {
    stiffness?: number;
    damping?: number;
    mass?: number;
    initialVelocity?: number;
    epsilon?: number;
    maxDuration?: number;
  }
  export interface SpringCurve {
    easing: (progress: number) => number;
    duration: number;
    overshoot: boolean;
  }
  /** The cubic-bezier timing function as a curve, for imperative animation. */
  export function cubicBezier(
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ): (progress: number) => number;
  /** A damped spring: the curve plus the duration it needs to settle. */
  export function spring(options?: SpringOptions): SpringCurve;
  export function animateSpring(
    widget: Widget,
    property: string,
    from: any,
    to: any,
    options?: SpringOptions
  ): () => boolean;
  export function animateSpringAsync(
    widget: Widget,
    property: string,
    from: any,
    to: any,
    options?: SpringOptions
  ): Promise<Widget>;

  export interface SlideInOptions {
    direction?: 'up' | 'down' | 'left' | 'right';
    distance?: number;
    duration?: number;
    easing?: Easing;
    fade?: boolean;
    /** Milliseconds each step after the first waits, so the fade trails the travel. */
    stagger?: number;
  }
  export interface PopInOptions {
    from?: number;
    to?: number;
    duration?: number;
    easing?: Easing;
    fade?: boolean;
  }
  export interface ShakeOptions {
    axis?: 'x' | 'y';
    distance?: number;
    cycles?: number;
    duration?: number;
  }
  export function slideIn(widget: Widget, options?: SlideInOptions): () => boolean;
  export function slideInAsync(widget: Widget, options?: SlideInOptions): Promise<Widget>;
  export function slideOut(widget: Widget, options?: SlideInOptions): () => boolean;
  export function slideOutAsync(widget: Widget, options?: SlideInOptions): Promise<Widget>;
  export function leave(
    widget: Widget,
    options?: SlideInOptions & { remove?: boolean }
  ): Promise<Widget>;
  export function popIn(widget: Widget, options?: PopInOptions): () => boolean;
  export function popInAsync(widget: Widget, options?: PopInOptions): Promise<Widget>;
  export function shake(widget: Widget, options?: ShakeOptions): () => boolean;
  export function shakeAsync(widget: Widget, options?: ShakeOptions): Promise<Widget>;

  export type MotionMode = 'auto' | 'reduce' | 'full';
  export interface StaggerOptions {
    start?: number;
    step?: number;
    max?: number;
  }
  /** True when the app or the operating system asked for no movement. */
  export function prefersReducedMotion(): boolean;
  export function getMotionMode(): MotionMode;
  export function setMotionMode(mode: MotionMode): MotionMode;
  export function onMotionModeChange(
    listener: (reduced: boolean) => void
  ): () => void;
  /** The duration to actually run: 0 when motion is reduced. */
  export function motionDuration(duration: number): number;
  /** The capped delay of item `index` in an entrance. */
  export function stagger(index: number, options?: StaggerOptions): number;
  export interface MotionTokens {
    duration: { fast: number; base: number; slow: number };
    easing: { standard: string; enter: string; exit: string; emphasize: string };
  }
  export const MOTION: MotionTokens;

  // =========================================================================
  // Widgets adicionales (Data, Media, Utils)
  // =========================================================================
  export interface DataTableColumn {
    key: string;
    label: string;
    align?: 'left' | 'center' | 'right';
    format?: (value: any, row: any) => string;
    /** Set false to keep this header from sorting. */
    sortable?: boolean;
  }
  export interface DataTableProps extends CommonProps {
    columns: (string | DataTableColumn)[];
    rows: Record<string, any>[];
    striped?: boolean;
    hoverable?: boolean;
    bordered?: boolean;
    /** Clicking a header sorts by that column (arrow + aria-sort); a column can opt out with `sortable: false`. */
    sortable?: boolean;
    onRowClick?: (row: any, index: number) => void;
    /** Shows a busy row instead of the data (`aria-busy` on the table). */
    loading?: boolean;
    /** What the table says when it has no rows. */
    emptyText?: string;
    /** Adds a checkbox column (select all in the header). */
    selectable?: boolean;
    /** Indices of the selected rows (in the caller's order, not the sorted one). */
    selectedRows?: number[];
    /** Called with the whole index list after a checkbox. */
    onSelectionChange?: (indices: number[]) => void;
    headerBgColor?: Color;
    headerTextColor?: Color;
    headerFontWeight?: string;
    headerFontSize?: number;
    rowBgColor?: Color;
    rowTextColor?: Color;
    rowFontSize?: number;
    stripedRowBgColor?: Color;
    hoverRowBgColor?: Color;
    borderColor?: Color;
    borderWidth?: number;
    cellPadding?: Padding;
    headerCellPadding?: Padding;
  }
  export function DataTable(props: DataTableProps): FletWidget & {
    updateData(rows: any[]): void;
    updateColumns(columns: DataTableColumn[]): void;
    getSelected(): number[];
    setSelected(indices: number[]): void;
    setLoading(loading: boolean): void;
  };

  /** One hovered or clicked point of a Chart. */
  export interface ChartPoint {
    /** Index of the point in its series (or in data). */
    index: number;
    value: number;
    label: string | null;
    /** Index of the series, or -1 for the single-series shorthand. */
    seriesIndex: number;
    seriesLabel: string | null;
    x: number;
    y: number;
    /** The text the tooltip shows. */
    text: string;
  }
  export interface ChartSeries {
    data: number[];
    color?: Color;
    /** Overrides the chart's own type for this series. */
    type?: 'bar' | 'line' | 'area' | 'scatter' | 'step';
    /** Legend label; the legend is drawn only for named series. */
    label?: string;
    smooth?: boolean;
    /** Stroke width in framework units. Defaults to 2. */
    lineWidth?: number;
    /** Dashed stroke segments, e.g. [6, 4]; null/omitted is a solid stroke. */
    lineDash?: number[] | null;
    areaColor?: Color;
    areaGradient?: boolean;
    areaGradientColors?: [string, string] | null;
  }
  export interface ChartProps extends Omit<CommonProps, 'padding'> {
    /** bar/line/area/candle/scatter/step; inferred from the data shape when omitted. */
    type?: 'bar' | 'line' | 'area' | 'candle' | 'scatter' | 'step';
    data: number[] | Array<{ open: number; high: number; low: number; close: number }>;
    /**
     * Several series drawn on one shared scale, each with its own color, type
     * and legend label. When set, it takes over from `data`/`type`.
     */
    series?: ChartSeries[];
    labels?: string[];
    width?: number | string;
    height?: number;
    bgColor?: Color;
    padding?: number | { top: number; right: number; bottom: number; left: number };
    candleWidth?: number;
    candleSpacing?: number;
    barColor?: Color;
    /** Top corner radius of each bar (0 for square bars). Defaults to 4. */
    barRadius?: number;
    lineColor?: Color;
    areaColor?: Color;
    smooth?: boolean;
    areaGradient?: boolean;
    areaGradientColors?: [string, string];
    candleUpColor?: Color;
    candleDownColor?: Color;
    axisColor?: Color;
    textColor?: Color;
    yAxisColor?: Color;
    showGrid?: boolean;
    showLabels?: boolean;
    showValues?: boolean;
    /** Hover tooltip naming the nearest bar, point or candle. */
    showTooltip?: boolean;
    /** Draw-in animation on mount and data changes (off with reduced motion). */
    animated?: boolean;
    borderRadius?: number;
    /** Draw the legend of named series. Defaults to true. */
    showLegend?: boolean;
    /** Message painted when there is no data; null paints nothing. Defaults to "No data". */
    emptyText?: string | null;
    /** Draw the dots on line/area/step series (scatter always draws them). Defaults to true. */
    showPoints?: boolean;
    /** Accessible name; without one the chart is decorative (`aria-hidden`). */
    label?: string | null;
    /** Called when a point/bar is clicked. */
    onPointClick?: (point: ChartPoint) => void;
    /** Called when the hovered point changes; null when the pointer leaves. */
    onPointHover?: (point: ChartPoint | null) => void;
    /** Palette for unnamed/uncolored series (the default is the theme's chart palette). */
    defaultColors?: Color[];
  }
  export function Chart(props: ChartProps): FletWidget & {
    updateData(newData: any[], newLabels?: string[]): void;
    redraw(): void;
  };

  export interface CanvasProps extends CommonProps {
    /**
     * Display width. A CSS string (`"100%"`, `"200px"`) sizes the box; a
     * number is the drawing-buffer width unless `bufferWidth` is also given,
     * in which case the number is the display size in pixels.
     */
    width?: Size;
    /** Display height; same rules as `width`. */
    height?: Size;
    /** Drawing-buffer width in pixels, independent of the display size. */
    bufferWidth?: number;
    /** Drawing-buffer height in pixels, independent of the display size. */
    bufferHeight?: number;
    /** Opt in to a sharp buffer: the buffer is the CSS box times this (`"auto"` reads the device's ratio). */
    pixelRatio?: number | "auto";
    /** Follow the box with a ResizeObserver, keeping the buffer matched to it. */
    autoResize?: boolean;
    /** Called with every observed box (the resize itself clears the drawing). */
    onResize?: (box: { width: number; height: number }) => void;
    ref?: (canvas: HTMLCanvasElement) => void;
  }
  /** A native `<canvas>` with the buffer/display sizing spelled out. Draw
   *  through the `ref` callback or the returned element itself. */
  export function Canvas(props: CanvasProps): FletWidget & HTMLCanvasElement;

  export interface SettingsScreenProps extends CommonProps {
    appName?: string;
    appVersion?: string;
    /** `owner/repo` of this app: its error reports go here. */
    appRepo?: string | null;
    /** `owner/repo` of FletBox itself. */
    frameworkRepo?: string;
    languages?: Array<{ id: string; label: string }>;
    language?: string;
    onLanguage?: (id: string) => void;
    /** Shows the "App bar" theme row (default true). An app that mounts no AppBar passes false so no row edits a pref nothing paints. */
    showAppBarTheme?: boolean;
    /** Shows the "Background playback" battery/autostart shortcuts when the native MediaLibrary plugin is present (default true). */
    backgroundGuide?: boolean;
    /** URL of the community group: one row above Appearance. No row when omitted. */
    communityUrl?: string | null;
    /** The project's license, printed in About (e.g. "MIT"). */
    license?: string;
    backgrounds?: Array<{ id: string; label: string }>;
    background?: string;
    onBackground?: (id: string) => void;
    iconPacks?: Array<{ id: string; label: string }>;
    iconPack?: string;
    onIconPack?: (id: string) => void;
    /** Themes for the web navbar/drawer: solid, glass (blur) or rounded. */
    navStyles?: Array<{ id: string; label: string }>;
    navStyle?: string;
    onNavStyle?: (id: string) => void;
    /** Themes for the bottom tab bar: solid, glass, neon or floating. */
    barThemes?: Array<{ id: string; label: string }>;
    barTheme?: string;
    onBarTheme?: (id: string) => void;
    /** Themes for the top app bar: solid, glass, neon or floating. */
    appBarTheme?: string;
    onAppBarTheme?: (id: string) => void;
    /** The sidebar's pin: true keeps it expanded, false keeps the icon rail. */
    sidebarPinned?: boolean;
    onSidebarPinned?: (pinned: boolean) => void;
    /** Where the rail (and the expanded panel) anchors vertically. */
    railPosition?: 'top' | 'center' | 'bottom';
    onRailPosition?: (position: 'top' | 'center' | 'bottom') => void;
    railPositions?: Array<{ id: string; label: string }>;
  }
  export function SettingsScreen(props?: SettingsScreenProps): FletWidget;

  export interface QRCodeProps extends CommonProps {
    value: string;
    size?: number;
    bgColor?: Color;
    fgColor?: Color;
    errorCorrection?: 'L' | 'M' | 'Q' | 'H';
    margin?: number;
  }
  export function QRCode(props: QRCodeProps): FletWidget & {
    updateValue(value: string): void;
    download(filename?: string): void;
    getDataURL(): string;
    getCanvas(): HTMLCanvasElement;
    getValue(): string;
  };

  export interface CodeViewerProps extends CommonProps {
    code: string;
    title?: string;
    maxHeight?: number;
    fontSize?: number;
    backgroundColor?: Color;
    padding?: Padding;
    borderRadius?: number;
    showHeader?: boolean;
    showCopyButton?: boolean;
    showLineNumbers?: boolean;
    startingLineNumber?: number;
    lineNumberWidth?: number;
    lineNumberColor?: Color;
  }
  export function CodeViewer(props: CodeViewerProps): FletWidget & {
    updateCode(code: string): void;
    updateTitle(title: string): void;
    scrollTo(x: number, y: number): void;
    scrollToStart(): void;
    scrollToEnd(): void;
  };

  export interface CodeEditorProps extends CommonProps {
    /** Current editable source. Use code as an alias when migrating from CodeViewer. */
    value?: string;
    code?: string;
    onChange?: (value: string) => void;
    onSave?: (value: string) => void;
    onRestore?: () => void;
    readOnly?: boolean;
    /** Common-prop spelling of `readOnly`; both names reach the editor. */
    readonly?: boolean;
    disabled?: boolean;
    lineNumbers?: boolean;
    startingLineNumber?: number;
    lineNumberWidth?: number;
    fontSize?: number;
    backgroundColor?: Color;
    color?: Color;
    padding?: Padding;
    borderRadius?: number;
    label?: string;
    /** Shows the built-in FletBox snippet picker. Defaults to true. */
    showSnippets?: boolean;
    /** Inserts matching closing delimiters and quotes while typing. Defaults to false; the editor also has a toggle button. */
    autoCompletePairs?: boolean;
    /** Shows syntax colors. Defaults to true; set false for a plain-text editing surface. */
    syntaxHighlight?: boolean;
    /** Spaces used by auto-indent and the Format command. Defaults to 2. */
    indentSize?: number;
    /** Normalizes indentation before onSave. Defaults to true. */
    formatOnSave?: boolean;
  }
  export function CodeEditor(props: CodeEditorProps): FletWidget & {
    updateCode(value: string): void;
    getValue(): string;
    focus(): void;
    setReadOnly(value: boolean): void;
  };

  export interface InspectorProps {
    /** The widget whose call is reconstructed and painted. Omit it to paint the empty view. */
    widget?: Widget;
    /** Starting indentation depth of the printout. */
    indent?: number;
  }
  /** Paints the reconstructed call of a widget tree. */
  export function Inspector(props: InspectorProps): FletWidget;
  /** Rebuilds the call that made a widget, as a string. */
  export function Inspector(widget: Widget, indent?: number): string;
  export function printWidgetCode(widget: Widget): void;
  export function inspectWidget(widget: Widget): Widget;

  export interface DraggBoxProps extends CommonProps {
    child: Widget;
    data?: any;
    group?: string;
    disabled?: boolean;
    onDragStart?: (event: DragEvent, data: any) => void;
    onDragEnd?: (event: DragEvent, data: any) => void;
    dragImage?: HTMLElement;
    /** Touch/pen long-press delay in ms; 0 lifts on movement past the slop. Default 300. */
    longPressMs?: number;
    touchAction?: string;
    cloneOnDrag?: boolean;
    opacity?: number;
    /** CSS transform for the drag ghost. Default `"none"` (no rotation/scale). */
    dragTransform?: string;
    /** Background of the drag ghost. Default `"transparent"`. */
    dragBackground?: string;
    dragOpacity?: number;
    dragBorderWidth?: number;
    dragBorderStyle?: string;
    dragBorderRadius?: number;
    /** Pointer offset used as the ghost's drag anchor. */
    dragOffsetX?: number;
    dragOffsetY?: number;
    dragOverlayColor?: Color;
    dragBorderColor?: Color;
  }
  export function DraggBox(props: DraggBoxProps): FletWidget;

  export interface DroppBoxProps extends CommonProps {
    child: Widget;
    onDrop?: (data: any, group: string, event: DragEvent) => void;
    onDragEnter?: (event: DragEvent) => void;
    onDragLeave?: (event: DragEvent) => void;
    onDragOver?: (event: DragEvent) => void;
    acceptGroups?: string[];
    /** Payload gate: return false to decline a drag entirely (no highlight, no drop). */
    accept?: (data: any, dragData: any) => boolean;
    disabled?: boolean;
    bgColor?: Color;
    borderRadius?: number;
    borderWidth?: number;
    borderStyle?: string;
    borderColor?: Color;
    shadow?: string;
    padding?: Padding;
    activeBgColor?: Color;
    activeBorderColor?: Color;
    activeBorderWidth?: number;
    activeBorderStyle?: string;
    activeShadow?: string;
    validBgColor?: Color;
    validBorderColor?: Color;
    invalidBgColor?: Color;
    invalidBorderColor?: Color;
    transitionDuration?: string;
    transitionTiming?: string;
    showFeedback?: boolean;
    /** Consume drag events in the innermost zone. Default true. */
    stopPropagation?: boolean;
  }
  export function DroppBox(props: DroppBoxProps): FletWidget;

  export interface CarouselProps extends CommonProps {
    /** The slide to show; `update({ index })` moves the carousel. */
    index?: number;
    /** Share of the viewport one slide takes, from 0.05 to 1. Default 1. */
    viewportFraction?: number;
    /** With a fraction below 1, centre the first/last slide instead of flushing it. */
    padEnds?: boolean;
    /** `vertical` stacks the slides and turns by Y. Default `horizontal`. */
    orientation?: 'horizontal' | 'vertical';
    /** Mirror the slide order and the spatial gestures. Default `false`. */
    reverse?: boolean;
    items: (Widget | string | { src: string; alt?: string })[];
    autoPlay?: boolean;
    interval?: number;
    showArrows?: boolean;
    showDots?: boolean;
    infinite?: boolean;
    height?: number | string;
    width?: number | string;
    borderRadius?: number;
    dotColor?: Color;
    dotActiveColor?: Color;
    dotSize?: number;
    dotActiveSize?: number;
    buttonBgColor?: Color;
    buttonIconColor?: Color;
    buttonSize?: number;
    buttonIconSize?: number;
    buttonTop?: number | string;
    onIndexChange?: (index: number) => void;
  }
  export function Carousel(props: CarouselProps): FletWidget & {
    next(): void;
    prev(): void;
    goTo(index: number): void;
    getCurrentIndex(): number;
  };

  export interface TooltipProps extends Omit<CommonProps, 'position'> {
    text: string;
    /** How long the bubble stays once shown, in ms; unset means until leave/blur. */
    showDuration?: number;
    child: Widget;
    position?: 'top' | 'bottom' | 'left' | 'right';
    delay?: number;
    /** @deprecated Alias of `delay`. */
    tooltipDelay?: number;
    bgColor?: Color;
    textColor?: Color;
    fontSize?: number;
    padding?: Padding;
    borderRadius?: number;
    offset?: number;
    showArrow?: boolean;
    disabled?: boolean;
    maxWidth?: number;
    textAlign?: 'left' | 'center' | 'right';
    zIndex?: number;
    animationDuration?: number;
    arrowSize?: number;
    borderColor?: Color;
    borderWidth?: number;
    shadow?: string;
  }
  export function Tooltip(props: TooltipProps): FletWidget & {
    showTooltip(): void;
    hideTooltip(): void;
    updateContent(newText: string): void;
    updatePosition(): void;
  };

  export interface MenuBarProps extends CommonProps {
    /** One menu per entry: its words, its items and optional panel options. */
    menus?: Array<{
      label: string;
      items: MenuItem[];
      width?: number | string;
      align?: 'start' | 'end';
      portal?: boolean;
    }>;
    /** Space between triggers. */
    gap?: number;
  }
  /** A horizontal bar of menus, each trigger a word instead of an icon. */
  export function MenuBar(props?: MenuBarProps): FletWidget;

  export type MenuItem = {
    text: string;
    icon?: string;
    /** A nested group: this item opens a submenu instead of running an action. */
    items?: MenuItem[];
    /** Material icon painted after the label. */
    trailingIcon?: string;
    onPress?: () => void;
    disabled?: boolean;
    danger?: boolean;
    /** Keep the menu open after the item is pressed. Default `true`. */
    closeOnClick?: boolean;
    /** Accessible name when the visible text is not enough (icon-only rows). */
    semanticLabel?: string;
    /** Move the focus to the item when the pointer enters it. Default `false`. */
    focusOnHover?: boolean;
  };

  export interface MenuProps extends CommonProps {
    items: MenuItem[];
    /** A widget (or factory) to use as the trigger instead of the kebab button; it is given the menu ARIA and keyboard handling. */
    trigger?: Widget | (() => Widget);
    /** Words shown on the trigger instead of the icon. */
    triggerText?: string;
    /** Open a nested group when the pointer enters it. Default `true`; set `false` on touch. */
    openSubmenusOnHover?: boolean;
    /** `inline` grows the panel; `floating` opens a panel beside the row. Default `inline`. */
    submenuMode?: 'inline' | 'floating';
    /** Accessible name of the trigger and of the menu it opens. */
    label?: string;
    icon?: string;
    /** Width of the open panel. The trigger is a square `size` wide. */
    width?: number | string;
    /** Which edge of the trigger the panel aligns to. */
    align?: 'start' | 'end';
    disabled?: boolean;
    /** Mount the panel on `document.body` so no ancestor can clip it. */
    portal?: boolean;
    bgColor?: Color;
    borderRadius?: number;
    size?: number;
  }

  export function Menu(props: MenuProps): FletWidget & {
    open(): void;
    close(): void;
    update(props: Partial<MenuProps>): void;
  };

  export interface PaginationProps extends CommonProps {
    totalItems: number;
    pageSize?: number;
    currentPage?: number;
    /** Alias of `currentPage`: the currently active page. */
    current?: number;
    onPageChange: (page: number) => void;
    showFirstLast?: boolean;
    showPrevNext?: boolean;
    maxButtons?: number;
    variant?: 'outlined' | 'filled' | 'text';
    color?: Color;
    size?: 'small' | 'medium' | 'large';
    disabled?: boolean;
    showTotal?: boolean;
    label?: string;
  }
  export function Pagination(props: PaginationProps): FletWidget;

  export interface TreeViewNode {
    id: string;
    label: string;
    icon?: string;
    iconColor?: Color;
    children?: TreeViewNode[];
    badge?: string | number;
  }
  export interface TreeViewProps extends Omit<CommonProps, 'onPress'> {
    nodes: TreeViewNode[];
    /** Alias of `nodes` (the data-shaped spelling other list widgets use). */
    data?: TreeViewNode[];
    /** Fired with the node the reader selected. */
    onSelect?: (node: TreeViewNode) => void;
    /** The framework's spelling of `onSelect`, fired with the same node; `onSelect` wins when both are given. */
    onPress?: (node: TreeViewNode) => void;
    onToggle?: (nodeId: string, expanded: boolean) => void;
    expandedNodes?: string[];
    indent?: number;
    showIcons?: boolean;
    folderIcon?: string;
    folderOpenIcon?: string;
    fileIcon?: string;
    expandIcon?: string;
    collapseIcon?: string;
    defaultExpanded?: boolean;
    selectable?: boolean;
    selectedNodeId?: string | null;
    /** Makes every node a drag source for DroppBox targets. */
    draggable?: boolean;
    /** The drag group the nodes are dropped under. Defaults to `"tree"`. */
    dragGroup?: string;
    bgColor?: Color;
    hoverBgColor?: Color;
    selectedBgColor?: Color;
    textColor?: Color;
    selectedTextColor?: Color;
    iconColor?: Color;
    folderIconColor?: Color;
    borderColor?: Color;
    nodePadding?: Padding;
    nodeGap?: number;
    childrenGap?: number;
    borderRadius?: number;
    fontSize?: number;
    iconSize?: number;
    transitionDuration?: string;
    /** Accessible name of the tree. */
    ariaLabel?: string;
  }
  export function TreeView(props: TreeViewProps): FletWidget & {
    updateNodes(nodes: any[], selectedId?: string | null): void;
    expandAll(): void;
    collapseAll(): void;
    expandTo(nodeId: string): void;
    collapseTo(nodeId: string): void;
    getExpanded(): string[];
    getSelected(): string | null;
    setSelected(nodeId: string): void;
  };

  export interface StepperProps extends CommonProps {
    steps: Array<{ label: string; content: Widget; icon?: string; description?: string }>;
    activeStep?: number;
    onStepChange?: (index: number) => void;
    orientation?: 'horizontal' | 'vertical';
    variant?: 'circles' | 'numbers' | 'icons';
    showLabels?: boolean;
    showNavigation?: boolean;
    nextLabel?: string;
    backLabel?: string;
    finishLabel?: string;
    onFinish?: () => void;
    bgColor?: Color;
    borderRadius?: number;
    border?: string;
    borderColor?: Color;
    borderWidth?: number;
    shadow?: string;
    padding?: Padding;
    margin?: Margin;
    width?: number | string;
  }
  export function Stepper(props: StepperProps): FletWidget & {
    goTo(index: number): void;
    next(): void;
    back(): void;
    getActiveStep(): number;
  };

  export interface ThemeToggleProps extends CommonProps {
    /** Button edge in framework units. Defaults to 40. */
    size?: number;
    /** Accessible name; the state is carried by aria-checked. Defaults to "Dark mode". */
    label?: string;
  }
  /** A round switch that flips the app between light and dark, animating sun and moon. */
  export function ThemeToggle(props?: ThemeToggleProps): FletWidget;

  export interface NavigationRailItem {
    icon: string;
    label: string;
    badge?: number | string;
    disabled?: boolean;
  }
  export interface NavigationRailProps extends CommonProps {
    items?: NavigationRailItem[];
    /** Active destination. The rail is controlled: it paints what you pass. */
    selectedIndex?: number;
    onSelect?: (index: number, item: NavigationRailItem) => void;
    /** `true` shows labels beside the icons; `false` is the compact icon rail. */
    extended?: boolean;
    /** Which destinations show labels in extended mode. Default `all`. */
    labelType?: 'all' | 'selected' | 'none';
    /** Shape of the active pill. Default `rounded`. */
    indicatorShape?: 'rounded' | 'pill' | 'circle';
    /** Where the destinations sit in the free space: -1 top, 0 centre, 1 bottom. */
    groupAlignment?: number;
    /** Let the destination group scroll instead of overflowing. */
    scrollable?: boolean;
    /** Width floor of the compact rail. */
    minWidth?: Size;
    /** Width floor of the extended rail (falls back to `minWidth`). */
    minExtendedWidth?: Size;
    /** Shadow depth, 0–4. */
    elevation?: number;
    /** Whether the active destination wears its pill. Default `true`. */
    useIndicator?: boolean;
    /** Accessible name of the navigation. Defaults to `"Pages"`. */
    label?: string;
    width?: number | string;
    header?: Widget | null;
    footer?: Widget | null;
    color?: Color;
    activeColor?: Color;
    activeBgColor?: Color;
  }
  /** A vertical navigation rail with an active pill, badges and a compact mode. */
  export function NavigationRail(props?: NavigationRailProps): FletWidget;

  export interface KanbanColumn {
    id: string;
    title: string;
    items?: any[];
  }
  export interface KanbanBoardProps extends CommonProps {
    columns?: KanbanColumn[];
    /** Paints one card; receives the item and its column. */
    renderItem?: (item: any, column: KanbanColumn) => Widget;
    /**
     * Called with the item, the column it left and the column it entered.
     * The board is controlled: repaint it by passing new `columns`.
     */
    onMove?: (item: any, from: string, to: string) => void;
    /** Accessible name of the region. Defaults to `"Board"`. */
    label?: string;
    columnWidth?: number;
    gap?: number;
  }
  /** A connected column board: drag a card from one column to another. */
  export function KanbanBoard(props?: KanbanBoardProps): FletWidget;

  /**
   * One selectable accent: the two stops a single hue wears, one per theme.
   * `light` is the deep end (it carries white words on a light page) and `dark`
   * the lifted end (it carries a dark page's own ink). A swatch paints both
   * because an accent is the pair, never one of them.
   */
  export interface Accent {
    id: string;
    label: string;
    light: string;
    dark: string;
  }

  export interface ThemePickerProps extends CommonProps {
    /** Families to offer. Defaults to `listAccents()`, i.e. everything registered. */
    accents?: Accent[];
    /** Edge of one swatch, in framework units. Defaults to 40 — the tap minimum. */
    size?: number;
    /** Print each family's name under its swatch. Defaults to false. */
    showLabels?: boolean;
    /**
     * Offer the families as themes: picking one also paints the page, the panels,
     * the cards and the hairlines. Defaults to false — brand only.
     */
    surfaces?: boolean;
    /** Accessible name of the group. Defaults to `"Accent color"`. */
    label?: string;
    disabled?: boolean;
    /** Called with the id after the accent has been applied to the screen. */
    onChange?: (id: string) => void;
  }
  export function ThemePicker(props?: ThemePickerProps): FletWidget;

  export interface ButtonGroupItem {
    value: string;
    label?: string;
    icon?: string;
    selectedIcon?: string;
    ariaLabel?: string;
    disabled?: boolean;
  }
  export interface ButtonGroupProps extends CommonProps {
    items?: ButtonGroupItem[];
    /**
     * Selected value. In single mode a string; with `multiple: true` a string
     * or array of strings (the shadcn ToggleGroup type="multiple").
     */
    value?: string | string[];
    /** Multiple mode: each press toggles membership and onChange receives the array. */
    multiple?: boolean;
    /** Called after a press: (value, item) in single mode, (values[], item) in multiple mode. */
    onChange?: (value: string | string[], item: ButtonGroupItem) => void;
    joined?: boolean;
    showSelectedIcon?: boolean;
    size?: number;
    textSize?: number;
    label?: string;
    disabled?: boolean;
  }
  export function ButtonGroup(props?: ButtonGroupProps): FletWidget;

  export interface JoinedGroupProps extends CommonProps {
    children?: Widget[];
    joined?: boolean;
    direction?: 'row' | 'column';
    outerRadius?: number;
    seamRadius?: number;
    gap?: number;
    grow?: boolean;
    bordered?: boolean;
  }
  export function JoinedGroup(props?: JoinedGroupProps): FletWidget;

  export interface BlurContainerProps extends CommonProps {
    children?: Widget[] | Widget | string;
    child?: Widget | string;
    /** Width of the wrapper; defaults to "fit-content" so it hugs its content. */
    width?: number | string;
    /** Maximum width of the wrapper; defaults to "100%". */
    maxWidth?: number | string;
    /** Blur amount (px) of the back canvas; the front content stays sharp. */
    blur?: number;
    /** Alias of `blur`. */
    bgBlur?: number;
    /** Alias of `blur`, consumed by the canvas instead of reaching the wrapper. */
    backdropBlur?: number;
    /** Opacity of the back canvas only; `opacity` remains the whole widget's. */
    bgOpacity?: number;
  }
  export function BlurContainer(props?: BlurContainerProps): FletWidget;

  export interface ThemeSystemProps extends CommonProps {
    /** Called after any choice in the panel has already been applied. */
    onChange?: () => void;
    /** Visible strings keyed by slot; missing keys keep the defaults. */
    labels?: Partial<Record<string, string>>;
  }
  export function ThemeSystem(props?: ThemeSystemProps): FletWidget;

  export interface SkeletonProps extends CommonProps {
    variant?: 'text' | 'circular' | 'avatar' | 'image' | 'card' | 'listTile' | 'button';
    width?: number | string;
    height?: number | string;
    borderRadius?: number | string;
    animation?: 'pulse' | 'wave' | 'none' | (string & {});
    count?: number;
    gap?: number;
    bgColor?: Color;
    highlightColor?: Color;
    shimmerColor?: Color;
    pulseDuration?: string;
    waveDuration?: string;
    /** Content rendered inside the sheen box instead of a bare shape. */
    child?: unknown;
    /** Alias for `child`. */
    content?: unknown;
    /** Sweep direction: 'ltr' | 'rtl' | 'ttb' | 'btt'. */
    direction?: 'ltr' | 'rtl' | 'ttb' | 'btt';
  }
  export function Skeleton(props: SkeletonProps): FletWidget;

  export interface InstallButtonProps extends CommonProps {
    text?: string;
    icon?: string;
    variant?: 'filled' | 'outlined' | 'text';
    size?: 'small' | 'medium' | 'large';
    borderRadius?: number;
    padding?: Padding;
    bottom?: number;
    onInstalled?: () => void;
    onClick?: () => void;
  }
  export function InstallButton(props: InstallButtonProps): FletWidget;

  export interface VideoProps extends Omit<CommonProps, 'ref'> {
    src: string;
    width?: number | string;
    height?: number | string;
    autoplay?: boolean;
    controls?: boolean;
    loop?: boolean;
    muted?: boolean;
    poster?: string;
    /** Accessible name of the embed (default "Video"). */
    title?: string;
    /** Caption tracks of a local video: a VTT src or `{ src, lang, label, default }`. Ignored by an embed, which keeps its own. */
    captions?: string | Array<{ src: string; lang?: string; label?: string; default?: boolean }>;
    ref?: (video: HTMLVideoElement | HTMLIFrameElement) => void;
  }
  export function Video(props: VideoProps): (HTMLVideoElement | HTMLIFrameElement) & {
    playVideo(): void;
    pauseVideo(): void;
    stop(): void;
    restart(): void;
    volumeUp(step?: number): void;
    volumeDown(step?: number): void;
    muteVideo(): void;
    unmuteVideo(): void;
  };

  export interface AudioProps extends Omit<CommonProps, 'ref'> {
    src: string;
    autoplay?: boolean;
    controls?: boolean;
    loop?: boolean;
    muted?: boolean;
    volume?: number;
    onPlay?: () => void;
    onPause?: () => void;
    onEnd?: () => void;
    onTimeUpdate?: (current: number, duration: number, percent: number) => void;
    onProgress?: (percent: number) => void;
    onLoad?: (duration: number) => void;
    /** Called with the native DOM error Event when the source fails to load. */
    onError?: (event: Event) => void;
    /** Lock-screen/notification title (Media Session metadata). */
    mediaTitle?: string;
    /** Lock-screen/notification artist. */
    mediaArtist?: string;
    /** Lock-screen/notification album. */
    mediaAlbum?: string;
    /** Lock-screen/notification artwork URL. */
    mediaArtwork?: string;
    /** System previous-track action (lock screen / headset buttons). */
    onPreviousTrack?: () => void;
    /** System next-track action (lock screen / headset buttons). */
    onNextTrack?: () => void;
    ref?: (audio: HTMLAudioElement) => void;
  }
  export function Audio(props: AudioProps): HTMLAudioElement & {
    playAudio(): void;
    pauseAudio(): void;
    stop(): void;
    seekTo(seconds: number): void;
    seekToPercent(percent: number): void;
    getCurrentTime(): number;
    getDuration(): number;
    getProgressPercent(): number;
    volumeUp(step?: number): void;
    volumeDown(step?: number): void;
    muteAudio(): void;
    unmuteAudio(): void;
    isPlaying(): boolean;
  };

  export interface LottieProps extends CommonProps {
    /** The Lottie JSON object. */
    animationData?: any;
    /** URL of the animation JSON, used when `animationData` is absent. */
    src?: string;
    autoplay?: boolean;
    loop?: boolean;
    speed?: number;
    renderer?: 'svg' | 'canvas' | 'html';
    onComplete?: (event: Event) => void;
    onLoop?: (event: Event) => void;
    onLoadError?: (event: Event) => void;
  }
  /**
   * A Lottie player driven through lottie-web. The app loads the library; without
   * it the widget renders a placeholder and warns once.
   */
  export function Lottie(props?: LottieProps): FletWidget & {
    play(): void;
    pause(): void;
    stop(): void;
    setSpeed(value: number): void;
    goToAndStop(value: number, isFrame?: boolean): void;
    goToAndPlay(value: number, isFrame?: boolean): void;
    getAnimation(): any;
  };

  export interface InteractiveViewerProps extends CommonProps {
    /** The content to move and scale. */
    child?: Widget;
    /** Initial scale. */
    scale?: number;
    /** Smallest scale the gesture may reach. */
    minScale?: number;
    /** Largest scale the gesture may reach. */
    maxScale?: number;
    /** Whether dragging moves the content. */
    panEnabled?: boolean;
    /** Whether wheel and pinch scale the content. */
    scaleEnabled?: boolean;
    /** Called with `{ scale, x, y }` after every change. */
    onTransform?: (transform: { scale: number; x: number; y: number }) => void;
    /** Accessible name of the viewport. Default `Interactive viewer`. */
    label?: string;
  }
  export function InteractiveViewer(props?: InteractiveViewerProps): FletWidget & {
    reset(): void;
    zoomIn(): void;
    zoomOut(): void;
    getTransform(): { scale: number; x: number; y: number };
  };

  /** One code found in a still image by scanImage() or BarcodeScanner.scanImage(). */
  export interface BarcodeCode {
    /** The decoded value. */
    value: string;
    /** Platform format name (`qr_code`, `ean_13`…). */
    format: string;
    /** Where it sits in the image, when the platform detector reports it. */
    boundingBox: { x: number; y: number; width: number; height: number } | null;
    /** The four corner points, when the platform detector reports them. */
    cornerPoints: Array<{ x: number; y: number }> | null;
  }
  /** What scanImage() reads from a still image. */
  export interface ScanImageOptions {
    /** Platform format names, e.g. ["qr_code", "ean_13"]. */
    formats?: string[];
    /** Called once per code found, with the same code object as result.codes[i]. */
    onScan?: (value: string, format: string, code: BarcodeCode) => void;
    /** An explicit detector ({ detect }), instead of building one from window.BarcodeDetector. */
    detector?: { detect(source: any): Promise<any> };
  }
  /** The result of scanning a still image. */
  export interface ScanImageResult {
    /** True when at least one code was found. */
    ok: boolean;
    /** `detector` (platform BarcodeDetector), `qr` (built-in QR fallback) or `none`. */
    method: 'detector' | 'qr' | 'none';
    /** Every code found, in the order the platform or decoder reported them. */
    codes: BarcodeCode[];
    /** The first code's value, or null. */
    value: string | null;
    /** The first code's format, or null. */
    format: string | null;
  }
  /** Scans barcodes/QR codes out of a still image (File/Blob, URL, Image, canvas, ImageBitmap, ImageData). */
  export function scanImage(source: File | Blob | string | HTMLImageElement | HTMLCanvasElement | ImageBitmap | ImageData, options?: ScanImageOptions): Promise<ScanImageResult>;

  export interface BarcodeScannerProps extends CommonProps {
    /** Called with (value, format) for each code the camera reads, or the photo scanned with scanImage(). */
    onScan?: (value: string, format: string) => void;
    /** Barcode formats to detect, as the platform names them. */
    formats?: string[];
    /** Back ("environment", default) or front ("user") camera. */
    facingMode?: 'environment' | 'user';
    /** Start the camera at construction. Default false: a camera asks permission. */
    active?: boolean;
    /** Milliseconds between detections. Default 300. */
    scanInterval?: number;
    /** Text shown when scanning is unavailable. */
    placeholder?: string;
  }
  /** A camera preview that reports barcodes, or a placeholder when the platform cannot scan. */
  export function BarcodeScanner(props?: BarcodeScannerProps): FletWidget & {
    start(): Promise<boolean>;
    stop(): void;
    isScanning(): boolean;
    /** Scans a still image with the scanner's formats and reports through its onScan too. */
    scanImage(source: File | Blob | string | HTMLImageElement | HTMLCanvasElement | ImageBitmap | ImageData, options?: ScanImageOptions): Promise<ScanImageResult>;
  };

  export interface CameraProps extends CommonProps {
    /** Back ("environment", default) or front ("user") camera. */
    facingMode?: 'environment' | 'user';
    /** Start the stream at construction. Default false: the camera asks permission. */
    active?: boolean;
    /** Flip the preview and the capture horizontally. */
    mirrored?: boolean;
    /** Text shown when the camera cannot start. */
    placeholder?: string;
    /** Called once the stream is live. */
    onReady?: () => void;
    /** Called with the getUserMedia error. */
    onError?: (error: Error) => void;
  }
  /** A camera preview that can capture a frame, or a placeholder when it cannot. */
  export function Camera(props?: CameraProps): FletWidget & {
    start(): Promise<boolean>;
    stop(): void;
    capture(): string | null;
    getVideo(): HTMLVideoElement;
    isActive(): boolean;
  };

  export interface ReorderableListProps extends CommonProps {
    /** Values laid out by `renderItem` (or widgets as-is). */
    items?: any[];
    /** Pre-rendered rows, used when `items` is empty. */
    children?: Widget[];
    renderItem?: (item: any, index: number) => Widget;
    /** Called with `(from, to)` when a row is dropped elsewhere; `to` is the final index. */
    onReorder?: (from: number, to: number) => void;
    /** Space between rows. */
    gap?: number;
    /** Ink of the drag handle. */
    handleColor?: Color;
  }
  /** A vertical list whose rows are dragged (or moved with the keyboard) into a new order. */
  export function ReorderableList(props?: ReorderableListProps): FletWidget;

  export interface CircularBarProps extends Omit<CommonProps, 'onClick' | 'ref' | 'gradient'> {
    value?: number;
    max?: number;
    size?: number;
    strokeWidth?: number;
    color?: Color;
    backgroundColor?: Color;
    showValue?: boolean;
    valueColor?: Color;
    valueSize?: number;
    label?: string;
    labelColor?: Color;
    labelSize?: number;
    lineCap?: 'butt' | 'round' | 'square';
    animate?: boolean;
    animationDuration?: number;
    indeterminate?: boolean;
    onComplete?: () => void;
    ref?: (canvas: HTMLCanvasElement) => void;
    // New props
    valueFormat?: 'percent' | 'value' | 'custom';
    valueSuffix?: string;
    valuePrefix?: string;
    valueDecimals?: number;
    customValueFormatter?: (value: number, max: number) => string;
    gradient?: string | string[];
    gradientAngle?: number;
    shadowBlur?: number;
    shadowColor?: string;
    glow?: boolean;
    glowColor?: string;
    markers?: Array<{ value: number; color?: Color; size?: number; label?: string }>;
    innerStrokeWidth?: number;
    innerColor?: Color;
    onClick?: (data: { value: number; max: number; percent: number }) => void;
    onHover?: (hovering: boolean, data: { value: number; max: number }) => void;
    subtitle?: string;
    subtitleColor?: Color;
    subtitleSize?: number;
    tooltip?: string;
  }
  export function CircularBar(props: CircularBarProps): FletWidget & {
    updateValue(newValue: number, newMax?: number): void;
  };

  export interface CircularChartSlice {
    value: number;
    label?: string;
    color?: Color;
  }

  export interface CircularChartProps extends Omit<CommonProps, 'onClick' | 'ref'> {
    data?: CircularChartSlice[];
    size?: number;
    /** Fluid mode only: maximum diameter in framework units (default 320) and centered. */
    maxSize?: number;
    /** Slice list (dot + label · share) under the chart. Defaults to false. */
    showLegend?: boolean;
    strokeWidth?: number;
    innerRadius?: number;
    rounded?: boolean;
    cornerRadius?: number;
    startAngle?: number;
    endAngle?: number;
    animate?: boolean;
    animationDuration?: number;
    onComplete?: () => void;
    centerContent?: string | Widget | null;
    showLabels?: boolean;
    labelSize?: number;
    labelColor?: Color;
    onClick?: (slice: CircularChartSlice, index: number) => void;
    onHover?: (slice: CircularChartSlice | null, index: number) => void;
    defaultColors?: Color[];
    ref?: (canvas: HTMLCanvasElement) => void;
    shadowBlur?: number;
    shadowColor?: string;
    glow?: boolean;
    glowColor?: string;
    semiCircle?: 'top' | 'bottom' | 'left' | 'right' | null;
    borderRadius?: number;
    borderColor?: Color;
    borderWidth?: number;
    sliceBorderWidth?: number;
    sliceBorderColor?: Color;
  }
  export function CircularChart(props: CircularChartProps): FletWidget & {
    updateData(data: CircularChartSlice[], animate?: boolean): void;
    redraw(): void;
    setCornerRadius(radius: number): void;
  };

  export interface SparklineProps extends CommonProps {
    /** The series, oldest first. Non-finite entries are dropped. */
    data?: number[];
    width?: number | string;
    height?: number | string;
    color?: Color;
    /** Paints the area under the line. */
    fillColor?: Color | null;
    lineWidth?: number;
    /** Joins the points with a curve instead of straight segments. */
    smooth?: boolean;
    /** Scale floor; defaults to the series minimum. */
    min?: number;
    /** Scale ceiling; defaults to the series maximum. */
    max?: number;
    /** Draws a dot on the latest point. */
    showLast?: boolean;
    /** Accessible name. Without one the chart is decorative (`aria-hidden`). */
    label?: string | null;
  }
  /** A tiny inline trend line drawn as SVG. */
  export function Sparkline(props?: SparklineProps): FletWidget;

  export interface RingsItem {
    value: number;
    color?: Color;
    label?: string;
  }
  export interface RingsProps extends CommonProps {
    /** One ring per entry, outermost first. */
    data?: RingsItem[];
    /** The value a full ring means. Defaults to 100. */
    max?: number;
    size?: number;
    thickness?: number;
    /** Space between rings. */
    gap?: number;
    rounded?: boolean;
    trackColor?: Color;
    /** Degrees; -90 starts at the top. */
    startAngle?: number;
    defaultColors?: Color[];
    centerContent?: string | Widget | null;
    /** Accessible name; defaults to a summary of the rings. */
    label?: string | null;
  }
  /** Concentric progress rings (the activity-rings pattern). */
  export function Rings(props?: RingsProps): FletWidget;

  export interface MiniBarsProps extends CommonProps {
    /** The series, oldest first. Non-finite entries are dropped. */
    data?: number[];
    width?: number;
    height?: number;
    gap?: number;
    color?: Color;
    /** Color of the tallest bar; the rest keep `color`. */
    highlightColor?: Color | null;
    radius?: number;
    /** Scale ceiling; defaults to the series maximum. */
    max?: number;
    /** Accessible name. Without one the strip is decorative (`aria-hidden`). */
    label?: string | null;
  }
  /** A compact strip of proportional bars for a KPI card or a table cell. */
  export function MiniBars(props?: MiniBarsProps): FletWidget;

  export interface WaveformProps extends CommonProps {
    /** Peak values in 0..1, oldest first. Non-finite entries are dropped. */
    peaks?: number[];
    /** Share already played, 0..1. */
    progress?: number;
    height?: number;
    gap?: number;
    radius?: number;
    /** Unplayed bar color. */
    color?: Color;
    /** Played bar color. */
    playedColor?: Color;
    /** Turns the strip into a seek control: called with the clicked fraction. */
    onSeek?: (fraction: number) => void;
    /** Accessible name. Without one the strip is decorative (`aria-hidden`). */
    label?: string | null;
  }
  /** The peaks of an audio file as a strip, with the played part tinted. */
  export function Waveform(props?: WaveformProps): FletWidget;

  export interface GaugeProps extends CommonProps {
    value?: number;
    min?: number;
    max?: number;
    size?: number;
    thickness?: number;
    color?: Color;
    trackColor?: Color;
    showValue?: boolean;
    /** Prints the scale ends at the open ends of the arc. */
    showMinMax?: boolean;
    /** Appended to the printed value, for example `"%"`. */
    suffix?: string;
    /** Small caption under the value. */
    label?: string | null;
  }
  /** A 270° progress gauge with its value in the middle. */
  export function Gauge(props?: GaugeProps): FletWidget;

  export interface CalendarProps extends CommonProps {
    /** Selected day: a Date, an ISO string (`"2026-06-15"`) or `{year, month, day}` with month 0-based. */
    value?: Date | string | { year: number; month: number; day: number } | null;
    /** Visible month (`"2026-06"` or `{year, month}` with month 0-based); defaults to the selected month or today. */
    month?: string | { year: number; month: number };
    /** ISO days that carry a dot under the number. */
    markedDays?: string[];
    /** Earliest selectable day (Date or ISO string). */
    min?: Date | string;
    /** Latest selectable day (Date or ISO string). */
    max?: Date | string;
    /** Weekday the columns start on (0 = Sunday). Defaults to Monday. */
    firstDayOfWeek?: number;
    /** Locale for month and weekday names. */
    locale?: string;
    /** Month title with previous/next arrows. */
    showHeader?: boolean;
    /** Blocks every day. */
    disabled?: boolean;
    /** Fired with the ISO day (`"YYYY-MM-DD"`) when a day is tapped. */
    onSelect?: (iso: string) => void;
    /** Alias of onSelect. */
    onPress?: (iso: string) => void;
    /** Fired with `{year, month}` (month 1-based) when the visible month changes. */
    onMonthChange?: (month: { year: number; month: number }) => void;
    /** Selected day plate. */
    selectedColor?: Color;
    /** Ink of the selected day. */
    selectedTextColor?: Color;
    /** Ink of today when it is not selected. */
    todayColor?: Color;
    /** Dot under marked days. */
    markedColor?: Color;
    /** Accessible name; defaults to the visible month. */
    label?: string;
  }
  /** A month calendar with navigation, selection and marked days. */
  export function Calendar(props?: CalendarProps): FletWidget & {
    getValue(): string | null;
    setValue(value: Date | string | { year: number; month: number; day: number } | null): void;
    getMonth(): { year: number; month: number };
  };

  export interface RadarChartItem {
    label: string;
    value: number;
    color?: Color;
  }
  export interface RadarChartProps extends CommonProps {
    /** One axis per entry. */
    data?: RadarChartItem[];
    /** Scale ceiling; defaults to the series maximum. */
    max?: number;
    /** Diameter in framework units. */
    size?: number;
    /** Concentric grid rings. */
    levels?: number;
    /** Polygon stroke. */
    color?: Color;
    /** Grid and axis ink. */
    trackColor?: Color;
    /** Polygon fill; defaults to `color`. */
    fillColor?: Color | null;
    /** Polygon fill alpha, 0..1. Defaults to 0.18. */
    fillOpacity?: number;
    /** Polygon stroke width in framework units. Defaults to 2. */
    strokeWidth?: number;
    /** Draw the vertex dots. Defaults to true. */
    showPoints?: boolean;
    /** Axis labels around the chart. */
    showLabels?: boolean;
    /** Axis label size in framework units. */
    labelSize?: number;
    /** Accessible name. Without one the chart is decorative. */
    label?: string | null;
  }
  /** A radar (spider) chart for skills, health and plan scores. */
  export function RadarChart(props?: RadarChartProps): FletWidget;

  export interface FunnelChartItem {
    label: string;
    value: number;
    color?: Color;
  }
  export interface FunnelChartProps extends CommonProps {
    /** One stage per entry, widest first by convention. */
    data?: FunnelChartItem[];
    /** Bar color when an entry carries none. */
    color?: Color;
    /** Bar height in framework units. */
    barHeight?: number;
    /** Share of the first stage beside each value. */
    showPercent?: boolean;
    /** Raw value beside each label. */
    showValue?: boolean;
    /** Accessible name. Without one the chart is decorative. */
    label?: string | null;
  }
  /** A funnel chart: one bar per stage, sized by its share of the first. */
  export function FunnelChart(props?: FunnelChartProps): FletWidget;

  export interface HeatmapProps extends CommonProps {
    /** Value per ISO day, as a map or a list of `{date, value}`. */
    data?: Record<string, number> | Array<{ date: string; value: number }>;
    /** Base hue; intensity is its opacity. */
    color?: Color;
    /** Cell size in framework units. */
    cellSize?: number;
    /** Week columns ending at endDate. */
    weeks?: number;
    /** Last day shown; defaults to today. */
    endDate?: Date | string;
    /** Weekday the rows start on (0 = Sunday). */
    firstDayOfWeek?: number;
    /** Locale for month names. */
    locale?: string;
    /** Month captions above their first week. */
    showMonthLabels?: boolean;
    /** "Menos … Más" scale under the grid. */
    showLegend?: boolean;
    /** Called with `{ date, value }` when a day cell is clicked. */
    onSelect?: (day: { date: string; value: number }) => void;
    /** Accessible name. Without one the chart is decorative. */
    label?: string | null;
  }
  /** A calendar heatmap: one cell per day, shaded by intensity. */
  export function Heatmap(props?: HeatmapProps): FletWidget;

  export interface MarkdownProps extends CommonProps {
    text?: string;
    source?: string;
    content?: string;
    children?: string;
    fontSize?: number;
    fontFamily?: string;
    lineHeight?: number;
    color?: Color;
    linkColor?: Color;
    linkHoverColor?: Color;
    linkUnderline?: boolean;
    codeBgColor?: Color;
    codeColor?: Color;
    codeFontSize?: number;
    codeFontFamily?: string;
    codeBorderRadius?: number;
    codePadding?: Padding;
    preBgColor?: Color;
    preBorderRadius?: number;
    prePadding?: Padding;
    preMargin?: Padding;
    blockquoteBorderColor?: Color;
    blockquoteBorderWidth?: number;
    blockquoteColor?: Color;
    blockquotePadding?: Padding;
    blockquoteMargin?: Padding;
    tableBorderColor?: Color;
    tableHeaderBgColor?: Color;
    tableCellPadding?: Padding;
    headingColor?: Color;
    headingMargin?: Padding;
    listMargin?: Padding;
    listPadding?: Padding;
    listItemMargin?: Padding;
    imageMaxWidth?: string;
    imageBorderRadius?: number;
    padding?: Padding;
    maxHeight?: number;
    // Same value as the engine routes on every widget: the scroll container of the
    // document. Declared as a bare `string` it was incompatible with the base
    // interface, which a declaration reader reports as a broken inheritance.
    overflow?: 'auto' | 'hidden' | 'visible' | 'scroll' | 'clip';
    backgroundColor?: Color;
    borderRadius?: number;
    allowDangerousHtml?: boolean;
  }
  export function Markdown(props: MarkdownProps): FletWidget & {
    updateContent(newText: string): void;
    getContent(): string;
    getSource(): string;
  };

  // =========================================================================
  // Maps
  // =========================================================================

  /** A point on the map: `[lat, lng]`, `{lat, lng}` or `{latitude, longitude}`. */
  export type LatLng = [number, number] | { lat: number; lng: number } | { latitude: number; longitude: number };

  /** `[[south, west], [north, east]]`, a named box, or the points to enclose. */
  export type MapBounds = [[number, number], [number, number]] | { south: number; west: number; north: number; east: number } | LatLng[];

  /** A pin. A bare `LatLng` is also accepted wherever a marker is expected. */
  export interface MapMarker {
    position: LatLng;
    label?: string;
    color?: Color;
    /** Keeps the pooled pin node across updates; auto-generated when omitted. */
    id?: string | number;
    /** Degrees clockwise from north, the bearing a GPS fix reports. Turns the pin around its own tip. */
    rotation?: number;
    /** `false` lets a tap fall through to the map: a tracked vehicle must not block picking a point. */
    clickable?: boolean;
    data?: any;
  }

  /** Payload of `onMapClick`: the geographic point under the cursor. */
  export interface MapClick {
    lat: number;
    lng: number;
    zoom: number;
  }

  /** Payload of `onMoveEnd`: the view once it stops changing. */
  export interface MapState {
    center: { lat: number; lng: number };
    zoom: number;
    bounds: { south: number; west: number; north: number; east: number };
  }

  /**
   * A stroked path — a route, a track, a boundary. Needs at least two usable
   * points. A bare `LatLng[]` is also accepted wherever a polyline is expected.
   */
  export interface MapPolyline {
    points: LatLng[];
    /** Stroke colour. Defaults to `polylineColor`. */
    color?: Color;
    /** Stroke width in CSS pixels. Defaults to `4`. */
    width?: number;
    opacity?: number;
    dashed?: boolean;
    /** Identifies the line to `removePolyline()`; auto-generated when omitted. */
    id?: string | number;
  }

  /** Payload of `onUserUpdate`: one fix from the watcher, in degrees and metres. */
  export interface MapFix {
    lat: number;
    lng: number;
    /** Radius of 68% confidence in metres, or null when the browser hides it. */
    accuracy: number | null;
    /** Degrees clockwise from true north, or null when the device reports none. */
    heading: number | null;
  }

  export interface MapsProps extends Omit<CommonProps, 'center'> {
    /** Initial view centre. Defaults to `[20, 0]`. */
    center?: LatLng;
    /** Integer zoom level, 0 = the whole world. Defaults to `2`. */
    zoom?: number;
    minZoom?: number;
    maxZoom?: number;
    /** Positions and/or `{position, label, color, id, data}` records. */
    markers?: Array<MapMarker | LatLng>;
    /** Colour of the pins that do not set their own. Defaults to `colors.primary`. */
    markerColor?: Color;
    /** Position lists and/or `{points, color, width, opacity, dashed, id}` records. */
    polylines?: Array<MapPolyline | LatLng[]>;
    /** Stroke of the lines that do not set their own. Defaults to `colors.primary`. */
    polylineColor?: Color;
    /** `{z}/{x}/{y}` tile template. Defaults to OpenStreetMap. */
    tileUrl?: string;
    /** Credit line; most providers require one. */
    attribution?: string;
    showAttribution?: boolean;
    showZoomControl?: boolean;
    /** When false the view only moves through the imperative API. */
    interactive?: boolean;
    scrollZoom?: boolean;
    doubleClickZoom?: boolean;
    /** Draws the browser position; asks for permission on the first map paint. */
    showUserLocation?: boolean;
    /**
     * Keeps the view centred on the browser position. Implies the dot and asks
     * the browser for fresh high-accuracy fixes instead of a cached one.
     */
    followUser?: boolean;
    onMapClick?: (point: MapClick, event: PointerEvent) => void;
    onMarkerClick?: (marker: MapMarker, event: MouseEvent) => void;
    onMoveEnd?: (state: MapState) => void;
    /** Fires on each watched fix, including the ones while `followUser` is off. */
    onUserUpdate?: (fix: MapFix) => void;
  }
  export function Maps(props: MapsProps): FletWidget & {
    setCenter(position: LatLng, zoom?: number): Widget;
    getCenter(): { lat: number; lng: number };
    getZoom(): number;
    zoomTo(zoom: number): Widget;
    panBy(dx: number, dy: number): Widget;
    fitBounds(bounds: MapBounds, padding?: number): Widget;
    getState(): MapState;
    addMarker(marker: MapMarker | LatLng): MapMarker | null;
    /** Replace the marker with the same id, or append it when that id is new. */
    setMarker(marker: MapMarker | LatLng): MapMarker | null;
    removeMarker(idOrMarker: string | number | MapMarker): Widget;
    clearMarkers(): Widget;
    getMarkers(): MapMarker[];
    addPolyline(line: MapPolyline | LatLng[]): MapPolyline | null;
    removePolyline(idOrLine: string | number | MapPolyline): Widget;
    clearPolylines(): Widget;
    getPolylines(): MapPolyline[];
    setFollowUser(on: boolean): Widget;
    locate(settings?: { setCenter?: boolean; zoom?: number; timeout?: number; maximumAge?: number; highAccuracy?: boolean }): Promise<{ lat: number; lng: number }> | null;
    setUserPosition(position: LatLng | number[] | null, settings?: { setCenter?: boolean; zoom?: number }): Widget;
    render(): Widget;
  };

  // =========================================================================
  // Core
  // =========================================================================
  export function runApp(
    App: (() => Widget) | Widget,
    rootId?: string,
    preventRefresh?: boolean,
    routes?: any
  ): { destroy(): void };

  /** Subscribes to the end of every app render. Returns an unsubscribe. */
  export function onAfterRender(callback: () => void): () => void;

  /**
   * Mounts a single widget into `#root`, creating the container when it is
   * missing. Never clears `document.body`. Returns the root container.
   */
  export function App(widget: Widget): Widget;

  /**
   * The element the factory returns for a native `<input type="file">`: the
   * factory instance plus the HTML input surface. The framework has no file
   * control, so an app that needs one builds it with `WidgetFactory` and must be
   * able to say so:
   *
   * ```js
   * const entrada = WidgetFactory<FletInput>({ tag: 'input' });
   * entrada.type = 'file';
   * ```
   */
  export type FletInput = WidgetFactoryInstance & HTMLInputElement;

  /**
   * The only rendering engine. Turns a tag (or config object) plus props into a
   * real `HTMLElement` with styles, events, children, lifecycle and reactivity.
   *
   * The return type is the generic `T`, defaulting to the factory instance. Pass
   * `FletInput` when the element is a native input the code will drive directly —
   * otherwise an editor reads `entrada.type` as a missing property.
   */
  /** What a widget accepts, read from the prop registry (props with semantic kinds, aliases by DOM property, content slots). */
  export function getWidgetSchema(name: string): {
    name: string;
    slots: string[];
    aliases: Record<string, string[]>;
    props: Array<{ name: string; kind: string; unit?: string; domProp?: string; widgetScoped: boolean }>;
  };
  export function WidgetFactory<T extends WidgetFactoryInstance = WidgetFactoryInstance>(
    tag: string | { tag?: string; [prop: string]: any },
    customProps?: Record<string, any>
  ): T;

  export function createApp(routes: any, options?: { rootId?: string; fallback?: Widget | (() => Widget); errorRepo?: string | (() => string); frameworkRepo?: string | (() => string); appName?: string; appVersion?: string }): {
    start(): void;
    destroy(): void;
  };
  export function insertBy(widget: Widget, rootId?: string): Widget;
  export function prependBy(widget: Widget, rootId?: string): Widget;
  export function insertBefore(widget: Widget, targetId: string): Widget;
  export function insertAfter(widget: Widget, targetId: string): Widget;
  export function replaceBy(widget: Widget, targetId: string): Widget;
  export function mountAll(widget: Widget, rootIds: string[]): Widget;

  // =========================================================================
  // PWA & HMR
  // =========================================================================
  export function installPWA(): boolean;
  export function updatePWA(): boolean;
  export function removePWA(): void;
  export function isPWAInstalled(): boolean;
  export function initHMR(): void;
  export function getHMR(): WebSocket | null;

  // =========================================================================
  // Utils (themes, dimensions, random, etc.)
  // =========================================================================
  export const colors: Record<string, string>;
  export const palettes: Record<string, Record<string, string>>;
  /** Persists and paints a registered palette (`"light"`, `"dark"`, or any name
   *  passed to `registerPalette` first). Unknown names are refused with a warning
   *  and change nothing. */
  export function setTheme(themeName: string): Record<string, string>;
  export function applyPalette(themeName: string): Record<string, string>;
  export function getContrast(): 'standard' | 'high';
  export function setContrast(high: boolean): void;
  export function isSystemTheme(): boolean;
  export function useSystemTheme(on: boolean): void;
  export function registerPalette(
    themeName: string,
    palette: Record<string, string>
  ): Record<string, string>;
  /**
   * Adds or replaces one selectable accent. Each end of the pair may be a single
   * hex or a five-stop ramp, in which case the accent and its wash are read off
   * the stops the shipped families use. Repaints only when that id is on screen.
   */
  export function registerAccent(accent: {
    id: string;
    label?: string;
    light: string | string[];
    dark: string | string[];
  }): Accent | null;
  /**
   * Lays an accent over the live palette and persists the choice. `null` (or an
   * unknown id) takes it back off, and the screen returns to the palette's own
   * `primary`.
   *
   * `{ surfaces: true }` wears it as a theme instead of only as a brand: the page,
   * the panels, the cards and the hairlines are derived from the same ramp. The
   * plate (`primaryBg`) keeps coming from the accent's measured wash stop either
   * way, and the ink scale never moves.
   */
  export function setAccent(
    id: string | null,
    options?: { surfaces?: boolean },
  ): Record<string, string>;
  /** Applies an accent only when the reader has never picked one. Never persists. */
  export function applyAccentPreference(
    id: string,
    options?: { surfaces?: boolean },
  ): string | null;
  /** The accent on screen, or `null` when the palette's own `primary` is showing. */
  export function getAccent(): string | null;
  /** Whether the live accent also paints the surfaces. */
  export function getAccentSurfaces(): boolean;
  /** Every selectable accent, in registration order. */
  export function listAccents(): Accent[];
  /** The same list with each family's five stops beside it, for a swatch that shows the ramp. */
  export function listAccentRamps(): Array<{
    id: string;
    label: string;
    light: string[];
    dark: string[];
  }>;
  export function getTheme(): string;
  export function toggleTheme(): string;
  export function getColor(colorName: string, opacity?: number): string;
  export function subscribeTheme(callback: (colors: Record<string, string>) => void): () => void;
  export function applySystemTheme(): string;
  export function watchSystemTheme(): () => void;
  export interface ThemeProviderTheme {
    /** Token palette for the light theme, merged via `registerPalette`. */
    light?: Record<string, string>;
    /** Token palette for the dark theme, merged via `registerPalette`. */
    dark?: Record<string, string>;
    /** A registered accent id, or an accent preset to register and apply. */
    accent?: string | { id: string; label?: string; light: string | string[]; dark: string | string[] };
    /** Wear the accent as a whole theme (page surfaces included). */
    surfaces?: boolean;
    /** Flat token overrides merged into the active palette. */
    [token: string]: unknown;
  }
  export interface ThemeProviderProps {
    children: Widget;
    /** A palette name (`"light"`/`"dark"` or any registered palette), an accent id, a `{ light, dark }` palette map, a flat token object, an accent preset, or `{ accent, surfaces }`; omit it to leave the active theme untouched. */
    theme?: 'light' | 'dark' | (string & {}) | ThemeProviderTheme;
  }
  /**
   * Applies `theme` app-wide when it is given, then returns `children` unchanged.
   * It is a setter with a provider's name, not a scoped theme: everything on the
   * page repaints, not only the subtree.
   */
  export const ThemeProvider: (props: ThemeProviderProps) => Widget;
  export function useTheme(): {
    colors: Record<string, string>;
    setTheme: typeof setTheme;
    getTheme: typeof getTheme;
    toggleTheme: typeof toggleTheme;
    getColor: typeof getColor;
    applySystemTheme: typeof applySystemTheme;
    setAccent: typeof setAccent;
    getAccent: typeof getAccent;
    listAccents: typeof listAccents;
  };

  export const clipboard: {
    copy(text: string): void;
    read(): Promise<string>;
    copyWithFeedback(text: string, element: HTMLElement): void;
  };

  /** Options for {@link speak}. */
  export interface SpeechOptions {
    rate?: number;
    pitch?: number;
    volume?: number;
    lang?: string;
    voice?: SpeechSynthesisVoice | null;
  }
  /** Options for {@link getLocation}. */
  export interface LocationOptions {
    enableHighAccuracy?: boolean;
    timeout?: number;
    maximumAge?: number;
  }
  /** A resolved position; `null` fields are the ones the device did not report. */
  export interface LocationPosition {
    latitude: number;
    longitude: number;
    accuracy: number;
    altitude: number | null;
    heading: number | null;
    speed: number | null;
    timestamp: number;
  }
  /**
   * Shares a payload through the platform's share sheet.
   * Resolves `true` when it was shared, `false` when unsupported, refused or cancelled.
   */
  export function share(data?: { title?: string; text?: string; url?: string; files?: File[] }): Promise<boolean>;
  /** Speaks `text`; returns the utterance, or `null` when the platform has no speech synthesis. */
  export function speak(text: string, options?: SpeechOptions): SpeechSynthesisUtterance | null;
  /** Cancels anything currently being spoken. */
  export function stopSpeaking(): void;
  /** Reads the device position; resolves `null` when unsupported or refused. */
  export function getLocation(options?: LocationOptions): Promise<LocationPosition | null>;
  /** What statusBar() may set; the Flet SystemOverlayStyle names are accepted as aliases. */
  export interface StatusBarOptions {
    /** Status bar icon/content brightness: "light" for light icons on a dark bar, "dark" for dark icons on a light bar, "default". */
    style?: 'light' | 'dark' | 'default' | string;
    /** Flet-shaped alias for style (SystemOverlayStyle.status_bar_icon_brightness). */
    statusBarIconBrightness?: 'light' | 'dark' | 'default' | string;
    /** Alias for style. */
    iconBrightness?: 'light' | 'dark' | 'default' | string;
    /** Status bar background color (Android), e.g. "#0b1020". */
    background?: string;
    /** Alias for background. */
    backgroundColor?: string;
    /** Flet-shaped alias for background (SystemOverlayStyle.status_bar_color). */
    statusBarColor?: string;
    /** Let the webview draw behind the status bar (Android). */
    overlay?: boolean;
    /** Alias for overlay. */
    overlaysWebView?: boolean;
    /** StatusBar animation, forwarded to setAnimation when the plugin has it. */
    animation?: string;
  }
  /** What statusBar() applied (or why it could not). */
  export interface StatusBarResult {
    /** True when the Capacitor StatusBar plugin was present and no call threw. */
    ok: boolean;
    /** False on the web, where there is no status bar to theme. */
    supported: boolean;
    /** "capacitor" when the plugin answered, "web" otherwise. */
    method: 'capacitor' | 'web';
    /** The option names that reached the plugin, in call order (overlay, background, style, animation). */
    applied: string[];
    /** Requested option names the plugin has no method for. */
    unsupported: string[];
    /** One message per plugin call that threw. */
    errors: string[];
  }
  /** Applies the mobile status bar style/overlay/background through Capacitor StatusBar; a no-op on the web. */
  export function statusBar(options?: StatusBarOptions): Promise<StatusBarResult>;

  /** The on-device vision seam: the app loads the runtime, FletBox drives it. */
  export const vision: {
    available(): boolean;
    watch(
      video: HTMLVideoElement,
      options: {
        detector: { detectForVideo(video: HTMLVideoElement, timestamp: number): any };
        onResult?: (result: any, timestamp: number) => void;
        interval?: number;
      },
    ): () => void;
    stop(video: HTMLVideoElement): void;
  };
  /** One action button of a notification. */
  export interface NotificationAction {
    id: string;
    title: string;
    destructive?: boolean;
  }
  /** The event delivered when a notification action is pressed or the notification is tapped. */
  export interface NotificationActionEvent {
    /** The action id pressed, `"tap"` when the notification itself was tapped, `"dismiss"` if dismissed. */
    actionId: string;
    /** The notification id (numeric, hashed from a non-numeric id or tag). */
    id: number;
    title: string | null;
    body: string | null;
    /** The payload passed to notify(), echoed back. */
    payload: any;
    /** `native` (Capacitor LocalNotifications), `web` (browser Notification tap) or `web-fallback` (in-app banner). */
    source: 'native' | 'web' | 'web-fallback';
    /** The raw platform event, when there is one. */
    raw: any;
  }
  /** Options for notify(). */
  export interface NotifyOptions {
    /** Notification id (numeric; a non-numeric string or tag is hashed). Defaults to the next auto id. */
    id?: number | string;
    body?: string;
    icon?: string;
    tag?: string;
    silent?: boolean;
    requireInteraction?: boolean;
    /** Echoed back in the action event (Flet's payload). */
    payload?: any;
    /** Extra data passed to the browser Notification (also used as payload when payload is absent). */
    data?: any;
    /** Buttons shown on the notification (native) or in the in-app fallback (web). */
    actions?: Array<NotificationAction | string>;
    /** Android channel id, or its description to create it ({ id, name, importance, ... }). */
    channel?: string | { id: string; name?: string; description?: string; importance?: number; visibility?: number; sound?: string; vibration?: boolean };
    /** Called for this notification's actions and taps. */
    onAction?: (event: NotificationActionEvent) => void;
  }
  /**
   * Shows a notification with optional actions/payload; resolves `false` when unsupported or refused.
   * Uses Capacitor LocalNotifications when present, the browser Notification for title+body,
   * and an in-app action banner when actions are requested on the web.
   */
  export function notify(title: string, options?: NotifyOptions): Promise<boolean>;
  /** Subscribes to every notification action/tap; returns the unsubscribe function. */
  export function onNotificationAction(callback: (event: NotificationActionEvent) => void): () => void;
  /** Options for `onKeyboard`. */
  export interface OnKeyboardOptions {
    /** Which events to deliver: both (default), only `down` or only `up`. */
    type?: 'all' | 'down' | 'up';
    /** Cancel the browser default for events this listener sees (off by default). */
    preventDefault?: boolean;
    /** Stop the event before later listeners see it (off by default). */
    stopPropagation?: boolean;
    /** Use the capture phase (true by default). */
    capture?: boolean;
    /** Event target; defaults to `document`. */
    target?: EventTarget;
  }
  /** Subscribes to page-level key down and key up events; returns the unsubscribe. */
  export function onKeyboard(handler: (event: KeyEvent) => void, options?: OnKeyboardOptions): () => void;
  /** The shared held-key state for the page. */
  export interface KeyStateHandle {
    /** Whether a key is held, matched by DOM key, DOM code or Flet label. */
    isDown(query: string): boolean;
    /** Whether any of the queries is held. */
    anyDown(...queries: string[]): boolean;
    /** The DOM key of every held key. */
    held(): string[];
    /** Releases every held key (notifies as key up). */
    clear(): void;
    /** Subscribes to down/up transitions; returns the unsubscribe. */
    onChange(callback: (event: KeyEvent) => void): () => void;
  }
  /** Tracks held keys with one shared page-level listener, cleared on window blur. */
  export function useKeys(): KeyStateHandle;
  /** Registers a global keyboard shortcut; returns the function that removes it. */
  export function hotkey(
    spec: string | { key: string; ctrl?: boolean; alt?: boolean; shift?: boolean; meta?: boolean },
    callback: (event: KeyboardEvent) => void,
  ): () => void;

  /** One media entry: from the device library, or from files handed to the web scan. */
  export interface MediaItem {
    id: string;
    type: 'audio' | 'video' | 'image' | 'file';
    title: string;
    artist: string;
    album: string;
    /** Seconds; null when the source has none. */
    duration: number | null;
    /** Bytes. */
    size: number;
    mimeType: string;
    fileName: string;
    /** The native address (content:// on Android, a file URL on iOS, a blob URL from the web scan). */
    uri: string;
    /** What a media element can play on this platform. */
    url: string;
    /** Milliseconds since the epoch. */
    addedAt: number | null;
  }

  /** What a scan reads and how the result is narrowed. */
  export interface MediaFilterOptions {
    type?: 'audio' | 'video' | 'image' | 'all';
    query?: string;
    ext?: string | string[];
    minDuration?: number;
    maxDuration?: number;
    minSize?: number;
    maxSize?: number;
    sort?: 'title' | 'artist' | 'album' | 'duration' | 'size' | 'added';
    desc?: boolean;
    limit?: number;
    /** Web only: files already chosen (e.g. from a picker), scanned instead of the device library. No artist/album/duration is known for them. */
    files?: File[];
    /** Web only: a directory handle from showDirectoryPicker(), walked recursively. */
    directory?: FileSystemDirectoryHandle;
    /** Web only: open the directory picker and scan the chosen folder (Chromium); cancelling resolves to []. */
    pickDirectory?: boolean;
  }

  export function scanMedia(options?: MediaFilterOptions): Promise<MediaItem[]>;
  export function filterMedia(items: MediaItem[], options?: MediaFilterOptions): MediaItem[];

  export const createList: {
    <T>(schema: Record<string, any>, count?: number): T[];
    fromData<T, R>(data: T[], mapper: Record<string, (item: T, index: number) => any>): R[];
    range(start: number, end: number, mapper?: (value: number, index: number) => any): any[];
    repeat<T>(value: T, count: number): T[];
    paginate<T>(list: T[], page?: number, pageSize?: number): {
      data: T[];
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
      startIndex: number;
      endIndex: number;
    };
    search<T>(list: T[], query: string | ((item: T) => boolean), fields?: string[]): T[];
    sort<T>(list: T[], field: keyof T, order?: 'asc' | 'desc'): T[];
    groupBy<T>(list: T[], field: keyof T): Record<string, T[]>;
  };

  export const mapList: {
    <T>(list: T[] | number | Record<string, any>, fn: (item: any, index: number | string, key?: string) => Widget): Widget[];
  };
  export const repeat: (count: number, widget: Widget | ((index: number) => Widget)) => Widget[];
  export const range: (start: number, end?: number, step?: number) => number[];

  export function delay(ms: number): Promise<void>;
  export function clamp(value: number, low: number, high: number): number;
  export function formatNumber(value: number, options?: { locale?: string; [option: string]: any }): string;
  export function formatBytes(bytes: number, options?: { decimals?: number; base?: number; locale?: string }): string;
  export function parseQuery(url: string): Record<string, string>;
  /** Parse CSV rows (optionally keyed by the first row). */
  export function parseCSV(text: string, options?: { delimiter?: string; header?: boolean }): string[][] | Record<string, string>[];
  /** Write rows as CSV, quoting cells that need it. */
  export function toCSV(rows: Array<Array<any>> | Record<string, any>[], options?: { delimiter?: string; header?: string[] | string | false }): string;
  /** A translator over a dictionary of locales, with plural forms and {name} interpolation. */
  /** A plugin listener handle as a plain, always-callable function (function, { remove } or nothing). */
  export function normalizePluginHandle(handle: { remove?: Function } | Function | null | undefined): () => void;
  /** Calls one plugin method and reports { ok, value | error | unsupported } instead of throwing. */
  export function callPlugin(plugin: Record<string, any> | null, method: string, ...args: any[]): Promise<{ ok: boolean; value?: any; error?: Error; unsupported?: boolean }>;
  /** Calls back with every intersection entry; returns the disconnect. */
  export function observeIntersection(target: Element, callback: (entry: IntersectionObserverEntry, observer?: IntersectionObserver) => void, options?: { root?: Element | null; rootMargin?: string; threshold?: number | number[] }): () => void;
  /** The device safe-area insets in CSS pixels (zeros where there is no notch). */
  export function getSafeAreaInsets(): { top: number; right: number; bottom: number; left: number };
  /** The canonical whitespace of one FletBox module (the CLI's formatter). */
  export function formatCode(code: string): string;
  /** True when the text is already in canonical form. */
  export function isFormatted(code: string): boolean;
  /** The widget call tree of a module (each call: name, line, argument text and nested calls). */
  export function parseFletBoxModule(source: string): {
    source: string;
    calls: Array<{ name: string; line: number; args: string; children: any[] }>;
  };
  /** Prints a parsed module (or a source string) in the canonical format. */
  export function printFletBoxModule(module: { source: string } | string): string;
  /** State that survives a reload: hydrated from Storage, written back debounced. Returns [value, setter, subscribe]. */

  /** State that survives a reload: hydrated from Storage, written back debounced. Returns [value, setter, subscribe]. */
  export function usePersistedState<T = any>(key: string, initial: T, options?: { persist?: boolean; wait?: number }): [T, (next: T | ((previous: T) => T)) => void, (callback: (next: T, previous: T) => void) => () => void];
  /** True the first time a key is asked for (and it records it); reset with Storage.deleteData(key). */
  export function useFirstRun(key?: string): boolean;
  /** Downloads content as a file (a Blob keeps its own type). Returns false outside a browser. */
  export function downloadFile(name: string, content: string | Blob | ArrayBuffer | Uint8Array, options?: { type?: string }): boolean;
  /** Reads a picked File as text; rejects when there is no file. */
  export function readFileAsText(file: File | Blob): Promise<string>;
  /** One file saved during this session, as indexed for listSavedFiles(). */
  export interface SavedFile {
    name: string;
    /** Native path (the file name) or the picker's name; null for a download. */
    path: string | null;
    /** Capacitor Directory value ("DOCUMENTS" by default); null for a download. */
    directory: string | null;
    /** Native URI returned by the Filesystem plugin, when it gave one. */
    uri: string | null;
    size: number;
    type: string;
    method: 'native' | 'picker' | 'download' | 'none';
    savedAt: number;
  }
  /** What saveFile() reports: where the file went and whether it worked. */
  export interface SaveFileResult extends SavedFile {
    ok: boolean;
    error?: unknown;
  }
  export interface SaveFileOptions {
    /** MIME type when content is not a Blob. Defaults to text/plain;charset=utf-8. */
    type?: string;
    /** Use the Capacitor Filesystem plugin when present (true by default). */
    native?: boolean;
    /** Capacitor Directory value for the native write ("DOCUMENTS" by default). */
    directory?: string;
    /** Offer showSaveFilePicker() on the web before falling back to download (false by default). */
    picker?: boolean;
  }
  /** Saves a generated file natively, through the picker, or as a browser download. */
  export function saveFile(name: string, content: string | Blob | ArrayBuffer | Uint8Array, options?: SaveFileOptions): Promise<SaveFileResult>;
  /** Lists the files this session saved through saveFile() (native/picker paths only). */
  export function listSavedFiles(): SavedFile[];
  /** Reads back a file saved through saveFile(); rejects when the name is not in the sandbox. */
  export function readSavedFile(name: string): Promise<Uint8Array>;
  /** Tracks a pointer drag on one axis; the end carries distance, velocity and direction. */
  export function trackDrag(element: HTMLElement, options?: {
    axis?: "x" | "y";
    onStart?: (info: { start: number; current: number; delta: number }) => void;
    onMove?: (info: { start: number; current: number; delta: number }) => void;
    onEnd?: (info: { start: number; current: number; delta: number; distance: number; velocity: number; direction: number }) => void;
  }): () => void;
  export function createI18n(messages?: Record<string, Record<string, any>>, options?: { locale?: string; fallback?: string }): {
    t(key: string, params?: Record<string, any>): string;
    has(key: string): boolean;
    getLocale(): string;
    setLocale(next: string): void;
    setMessages(next: Record<string, Record<string, any>>): void;
    /** Subscribes to locale or dictionary changes; returns the unsubscribe. */
    subscribe(listener: (locale: string) => void): () => void;
    /** A reactive translation prop that repaints its widget when the locale changes. */
    live(key: string, params?: Record<string, any>): string;
  };
  export function buildQuery(params?: Record<string, any>): string;
  export function useBreakpoint(): "xs" | "sm" | "md" | "lg" | "xl";
  export function useAtLeast(name: "xs" | "sm" | "md" | "lg" | "xl" | string): boolean;
  export function deepClone<T>(value: T): T;
  export function deepMerge<T extends Record<string, any>>(target: T, ...sources: Array<Partial<T> | Record<string, any>>): T;
  export function withMinDelay<T>(promise: Promise<T>, minMs?: number): Promise<T>;
  export function retry<T>(fn: () => Promise<T>, retries?: number, delayMs?: number, options?: { factor?: number; maxDelay?: number }): Promise<T>;
  export function sleep(ms: number): Promise<void>;
  export function now(): number;

  export function debounce<F extends (...args: any[]) => any>(
    fn: F,
    wait?: number
  ): F & { cancel: () => void; flush: () => void };
  export function throttle<F extends (...args: any[]) => any>(
    fn: F,
    wait?: number
  ): F & { cancel: () => void };

  export const dimensions: {
    width: number;
    height: number;
    get(): { width: number; height: number };
    getWidth(): number;
    getHeight(): number;
    addListener(callback: (dim: { width: number; height: number }) => void): () => void;
    removeListener(callback: (dim: { width: number; height: number }) => void): void;
  };
  export const width: number;
  export const height: number;

  export const device: {
    isMobile(): boolean;
    isTablet(): boolean;
    isDesktop(): boolean;
    orientation(): 'portrait' | 'landscape';
    isTouch(): boolean;
    hasGesture(): boolean;
    // Both return the unsubscribe; the runtime always did, the type hid it.
    onOrientationChange(callback: (orientation: string) => void): () => void;
    onResize(callback: (size: { width: number; height: number; orientation: string }) => void): () => void;
    /** Buzzes the device; resolves `false` when the platform cannot. */
    vibrate(pattern?: number | number[]): boolean;
    /** Whether the browser thinks it is online. */
    online(): boolean;
    /** Subscribes to online/offline changes; returns the unsubscribe. */
    onConnectivityChange(callback: (online: boolean) => void): () => void;
    /** Keeps the screen awake; resolves the idempotent release, or null when unsupported. */
    keepAwake(): Promise<(() => void) | null>;
    /** Opens a URL in the platform browser; false when a popup is blocked. */
    openUrl(url: string, options?: { newTab?: boolean }): boolean;
    /** Subscribes to device motion; returns the unsubscribe. */
    onMotionChange(callback: (motion: {
      acceleration: { x: number; y: number; z: number } | null;
      accelerationIncludingGravity: { x: number; y: number; z: number } | null;
      rotationRate: { alpha: number; beta: number; gamma: number } | null;
      interval: number;
    }) => void): () => void;
    /** Asks for the motion permission a gesture-gated platform needs. */
    requestMotionPermission(): Promise<boolean>;
    /** Which sensor APIs this platform exposes (API availability, not hardware presence). */
    sensors(): {
      accelerometer: boolean;
      gyroscope: boolean;
      magnetometer: boolean;
      barometer: boolean;
      ambientLight: boolean;
      gravity: boolean;
      linearAcceleration: boolean;
      absoluteOrientation: boolean;
      relativeOrientation: boolean;
      battery: boolean;
    };
    /** Subscribes to the platform magnetometer (Generic Sensor API) when exposed; returns the unsubscribe. */
    onMagnetometerChange(callback: (reading: { x: number; y: number; z: number }) => void): () => void;
    /** Subscribes to the platform barometer (Generic Sensor API) when exposed; returns the unsubscribe. */
    onBarometerChange(callback: (reading: { pressure: number }) => void): () => void;
    /** Reads the battery state; resolves null when the platform has no Battery Status API. */
    battery(): Promise<{ level: number; charging: boolean; chargingTime: number; dischargingTime: number } | null>;
    /** The reader's language, direction and time zone. */
    locale(): { language: string; languages: string[]; timeZone: string; direction: 'ltr' | 'rtl' };
    /** Subscribes to the platform's language change; returns the unsubscribe. */
    onLocaleChange(callback: () => void): () => void;
    /** The state of one platform permission, or "unknown" when it cannot be asked. */
    permission(name: string): Promise<'granted' | 'denied' | 'prompt' | 'unknown'>;
    /** Space the origin may use; null when the platform cannot estimate it. */
    storageEstimate(): Promise<{ usage: number; quota: number; available: number } | null>;
    /** Asks the platform to keep this origin's storage; false when unsupported or refused. */
    persistStorage(): Promise<boolean>;
    /** Whether the page is visible (not in a hidden tab or minimized window). */
    isVisible(): boolean;
    /** Subscribes to the page becoming visible or hidden; returns the unsubscribe. */
    onVisibilityChange(callback: (visible: boolean) => void): () => void;
    /** Asks for fullscreen on an element (the page by default). */
    fullscreen(element?: HTMLElement): Promise<boolean>;
    /** Leaves fullscreen. */
    exitFullscreen(): Promise<boolean>;
    /** Whether the document is in fullscreen right now. */
    isFullscreen(): boolean;
    /** The connection's shape; null when the platform reports nothing. */
    network(): { effectiveType: string; downlink: number; rtt: number; saveData: boolean } | null;
    /** Locks the screen orientation where the platform allows it. */
    lockOrientation(orientation?: string): Promise<boolean>;
    /** Releases an orientation lock. */
    unlockOrientation(): boolean;
    /** The screen's own orientation, falling back to the viewport's. */
    screenOrientation(): 'portrait' | 'landscape';
    /** CPU cores, memory in GB and touch points; a hidden field is 0. */
    hardware(): { cores: number; memory: number; touchPoints: number };
    /** The speech voices the platform offers; empty without speech synthesis. */
    speechVoices(): Array<{ name: string; lang: string; default: boolean; localService: boolean }>;
    /** Subscribes to the voice list changing; returns the unsubscribe. */
    onVoicesChange(callback: () => void): () => void;
    /** The connected gamepads with their axes and buttons; empty without the API. */
    gamepads(): Array<{
      index: number;
      id: string;
      connected: boolean;
      mapping: string;
      axes: number[];
      buttons: Array<{ pressed: boolean; value: number }>;
    }>;
    /** The display's size and depth, plus the device pixel ratio; null without a screen. */
    screen(): { width: number; height: number; availWidth: number; availHeight: number; colorDepth: number; pixelRatio: number } | null;
    /** Subscribes to gamepad connection changes; returns the unsubscribe. */
    onGamepadChange(callback: (pads: Array<{
      index: number;
      id: string;
      connected: boolean;
      mapping: string;
      axes: number[];
      buttons: Array<{ pressed: boolean; value: number }>;
    }>) => void): () => void;
    /** Subscribes to connection changes; returns the unsubscribe. */
    onNetworkChange(callback: (network: {
      effectiveType: string;
      downlink: number;
      rtt: number;
      saveData: boolean;
    }) => void): () => void;
    /** Subscribes to battery changes; returns the unsubscribe. */
    onBatteryChange(callback: (battery: {
      level: number;
      charging: boolean;
      chargingTime: number;
      dischargingTime: number;
    }) => void): () => void;
  };

  /** The five viewport widths a screen answers to, in CSS pixels. */
  export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

  /** `md` is 768 — the same switch `Scaffold` uses for its drawer. */
  export const BREAKPOINTS: Record<Breakpoint, number>;
  export const BREAKPOINT_NAMES: Breakpoint[];

  /** Which breakpoint a given width answers to (pure, no DOM). */
  export function breakpointForWidth(px: number): Breakpoint;
  /** The breakpoint the live viewport is in; `xs` where there is no window. */
  export function currentBreakpoint(): Breakpoint;
  /** Whether the viewport has reached `name`. */
  export function atLeast(name: Breakpoint): boolean;

  /**
   * Value for the current breakpoint. Keys are breakpoint names and an unnamed
   * step inherits the nearest smaller one: `pick({ xs: 8, md: 16 })` is 8, 8, 16,
   * 16, 16.
   */
  export function pick<T>(values: Partial<Record<Breakpoint, T>>, fallback?: T): T;

  /** Shell appearance preference (icon pack, nav bar, tab bar, app bar). */
  export function getUiPref(key: string): string | undefined;
  /** Snapshot of every appearance preference. */
  export function getUiPrefs(): Record<string, string>;
  /** Change one preference: persists it and repaints the chrome. */
  export function setUiPref(key: string, value: string): void;
  /** Subscribe to appearance changes; returns the unsubscribe. */
  export function subscribeUiPrefs(listener: (prefs: Record<string, string>, changedKey: string) => void): () => void;

  /**
   * Subscribe to breakpoint crossings — not to every pixel of a resize.
   * @returns The unsubscribe. Call it from `onUnmount`.
   */
  export function onBreakpointChange(listener: (breakpoint: Breakpoint) => void): () => void;

  export interface LoadFontOptions {
    /** Weights to fetch, e.g. `[400, 600]`. Google needs them or you get 400 only. */
    weights?: number[];
    /** A stylesheet to load instead of the provider URL — a self-hosted `@font-face`. */
    url?: string;
    /** CSS `font-display`, provider URLs only. Defaults to `"swap"`. */
    display?: 'auto' | 'block' | 'swap' | 'fallback' | 'optional';
  }

  /**
   * Load a webfont family so a `fontFamily` prop has the bytes behind it. One
   * request per family, whoever asks first. Resolves `false` when the face could
   * not be had — a webfont is a network request, and the screen keeps its
   * fallback instead of failing.
   */
  export function loadFont(family: string, options?: LoadFontOptions): Promise<boolean>;

  /** Wait for the faces the document has already started, before a canvas paint. */
  export function fontsReady(): Promise<boolean>;

  /** The framework's own version ("1.2.2"), for About screens and reports. */
  export const FLETBOX_VERSION: string;

  export const os: {
    name(): string;
    version(): string;
    isMobile(): boolean;
    isDesktop(): boolean;
  };

  export const random: {
    number(min?: number, max?: number): number;
    string(length?: number): string;
    firstName(): string;
    lastName(): string;
    fullName(): string;
    email(name?: string): string;
    age(): number;
    boolean(): boolean;
    choice<T>(array: T[]): T;
    id(): string;
    hexColor(): string;
    rgbColor(): string;
    date(start?: Date | string, end?: Date | string): Date;
    dateString(start?: Date | string, end?: Date | string): string;
    time(): string;
    timeAmPm(): string;
    datetime(): string;
    timestamp(): number;
    dayOfWeek(): string;
    month(): string;
  };

  export const TextInputValidator: {
    onlyLetters(value: string): string;
    onlyNumbers(value: string): string;
    isEmail(value: string): boolean;
    filterEmail(value: string): string;
    onlyAlphanumeric(value: string): string;
    filter(value: string, pattern: string): string;
    limitLength(value: string, maxLength: number): string;
    isOnlyLetters(value: string): boolean;
    isOnlyNumbers(value: string): boolean;
    sanitize(value: string): string;
    escapeHtml(value: string): string;
    safeText(value: string): string;
    isSafe(value: string): boolean;
  };

  /** Tokens `YYYY MM DD HH mm ss`; anything else passes through. Defaults to `YYYY-MM-DD`. */
  export function formatDate(date: DateInput, format?: string): string;
  export function relativeTime(date: DateInput): string;
  export function timeAgo(date: DateInput): string;
  export function timeAgoLocale(date: DateInput, locale?: "en" | "es"): string;

  /** Anything `new Date()` accepts. */
  export type DateInput = Date | string | number;

  /** Unit names accepted by {@link dateDiff}; a calendar month counts as 30 days and a year as 365. */
  export type DateDiffUnit =
    | "milliseconds"
    | "seconds"
    | "minutes"
    | "hours"
    | "days"
    | "weeks"
    | "months"
    | "years";

  /** Milliseconds in `n` seconds. */
  export function seconds(n: number): number;
  /** Milliseconds in `n` minutes. */
  export function minutes(n: number): number;
  /** Milliseconds in `n` hours. */
  export function hours(n: number): number;
  /** Milliseconds in `n` days. */
  export function days(n: number): number;
  /** Milliseconds in `n` weeks. */
  export function weeks(n: number): number;
  /** Milliseconds in `n` months, a month being 30 days. */
  export function months(n: number): number;
  /** Milliseconds in `n` years, a year being 365 days. */
  export function years(n: number): number;

  export function today(): string;
  export function yesterday(): string;
  export function tomorrow(): string;

  /** Full English weekday name, e.g. `"Monday"`. */
  export function dayOfWeek(date: DateInput): string;
  /** Full English month name, e.g. `"January"`. */
  export function monthName(date: DateInput): string;

  export function isToday(date: DateInput): boolean;
  export function isYesterday(date: DateInput): boolean;
  export function isTomorrow(date: DateInput): boolean;
  export function isWeekend(date: DateInput): boolean;
  export function isLeapYear(year: number): boolean;

  /** `"Monday, January 15, 2024"` — the Intl long date for `locale`. */
  export function formatDateLong(date: DateInput, locale?: string): string;
  export function formatDateShort(date: DateInput, locale?: string): string;  /** 24-hour `HH:mm:ss`. */
  export function formatTime(date: DateInput): string;
  /** 12-hour `hh:mm:ss AM`. */
  export function formatTimeAmPm(date: DateInput): string;

  /** Token-based parse; the separators of `format` are `-`, `/`, `:` or a space. */
  export function parseDate(str: string, format?: string): Date;

  /** Absolute difference, so the argument order does not matter. */
  export function dateDiff(date1: DateInput, date2: DateInput, unit?: DateDiffUnit): number;

  /** New `Date` — the input is never mutated. A negative `n` subtracts. */
  export function addDays(date: DateInput, n: number): Date;
  /** The first instant of the period `date` belongs to. */
  export function startOf(date: DateInput, unit?: "year" | "month" | "week" | "day" | "hour" | "minute" | "second"): Date;
  /** The last instant of the period `date` belongs to. */
  export function endOf(date: DateInput, unit?: "year" | "month" | "week" | "day" | "hour" | "minute" | "second"): Date;
  /** How long one date is after another, in the unit asked (exact quotient). */
  export function durationBetween(from: DateInput, to: DateInput, unit?: "milliseconds" | "seconds" | "minutes" | "hours" | "days" | "weeks"): number;
  export function addHours(date: DateInput, n: number): Date;
  export function addMinutes(date: DateInput, n: number): Date;
  export function addSeconds(date: DateInput, n: number): Date;
  export function subtractDays(date: DateInput, n: number): Date;
  export function subtractHours(date: DateInput, n: number): Date;
  export function subtractMinutes(date: DateInput, n: number): Date;
  export function subtractSeconds(date: DateInput, n: number): Date;

  /** Alias of {@link sleep}. */
  export function waitFor(ms: number): Promise<void>;
  /** Alias of {@link sleep}. */
  export function wait(ms: number): Promise<void>;

  /**
   * Polls `condition` until it is truthy.
   * @throws when `timeout` elapses first.
   */
  export function waitUntil(
    condition: () => boolean,
    timeout?: number,
    interval?: number,
  ): Promise<true>;

  /**
   * Polls the DOM for `selector` until the element appears. Needs a document:
   * use it in a browser, never at module scope.
   * @throws when `timeout` elapses first.
   */
  export function waitForElement(
    selector: string,
    timeout?: number,
    interval?: number,
  ): Promise<Element>;

  /** One-shot performance clock. `stop()` logs and returns the ms; `elapsed()` reads without logging. */
  export function timer(label: string): { stop(): number; elapsed(): number };

  /** `setInterval` with the arguments in the order a reader expects. */
  export function every(ms: number, callback: () => void): number;
  export function everySecond(callback: () => void): number;
  export function everyMinute(callback: () => void): number;
  export function everyHour(callback: () => void): number;
  export function everyDay(callback: () => void): number;
  export function formatMediaTime(seconds: number): string;
  export function formatMediaTimeLong(seconds: number): string;
  export function getProgressPercent(current: number, total: number): number;
  export function percentToSeconds(percent: number, total: number): number;
  export function formatMediaProgress(current: number, total: number): string;

  export function stopWebRefresh(): void;

  export function addNavigation<T extends Widget>(widget: T): T & {
    parent: Widget | null;
    children: Widget[];
    firstChild: Widget | null;
    lastChild: Widget | null;
    siblings: Widget[];
    nextSibling: Widget | null;
    prevSibling: Widget | null;
    index: number;
    root: Widget;
    path: Array<{ name: string; id: string | null; index: number }>;
    depth: number;
    findById(id: string): Widget | null;
    findAll(widgetName: string): Widget[];
    tree: string;
  };

  export function applyStripes(element: HTMLElement, options?: {
    color?: string;
    size?: number;
    angle?: number;
    animated?: boolean;
    duration?: string;
  }): void;
  export function removeStripes(element: HTMLElement): void;
  export function applyShimmer(element: HTMLElement, options?: {
    highlightColor?: string;
    baseColor?: string;
    duration?: string;
  }): void;
  export function applyGlow(element: HTMLElement, options?: {
    color?: string;
    intensity?: number;
    duration?: string;
  }): void;
  export function applyIndeterminate(element: HTMLElement, options?: {
    duration?: string;
    width?: string;
  }): void;
  export function applyPulse(element: HTMLElement, options?: {
    scale?: number;
    duration?: string;
  }): void;
  export function injectKeyframes(name: string, keyframes: string): void;

  // `color` is required (a colorless border is invisible) and the first two have
  // runtime defaults, so the type admits `undefined` in their place: a required
  // parameter cannot simply follow an optional one in a declaration.
  export function border(width: number | string | undefined, style: string | undefined, color: string): string;
  export function margin(value: number | string | { all?: number; horizontal?: number; vertical?: number; top?: number; right?: number; bottom?: number; left?: number }): string;
  export function padding(value: number | string | { all?: number; horizontal?: number; vertical?: number; top?: number; right?: number; bottom?: number; left?: number }): string;
  export function gradient(type: 'linear' | 'circle' | 'conic', colors: string[], angle?: number): string;
  export function shadow(x: number, y: number, blur: number, spread: number, color: string): string;
  /** The 8-based spacing rhythm the design gate accepts, in framework units. */
  export const SPACING_SCALE: Set<number>;
  /** Corner radii the design gate accepts; `PILL` is the pill value. */
  export const RADIUS_SCALE: Set<number>;
  /** Type sizes the design gate accepts. */
  export const TYPE_SCALE: Set<number>;
  /** Fitts floor: the smallest pressable box a finger reliably hits (40). */
  export const TAP_MINIMUM: number;
  /** A radius that clamps to half the box: a pill. */
  export const PILL: number;
  /** The reading size a control's own label may not fall under (14). */
  export const LABEL_TEXT: number;
  /** Elevation presets 0–5 as CSS box-shadow strings. */
  export const SHADOW_LEVELS: Record<number, string>;
  /**
   * Fluent color instance returned by `color()`. The chained methods mutate this
   * very instance and return it, which is why their type is `this` and not a
   * fixed interface name.
   */
  export interface ColorInstance {
    hex(): string;
    rgb(): string;
    rgba(): string;
    lighten(percent: number): this;
    darken(percent: number): this;
    alpha(value: number): this;
    complement(): this;
    isDark(): boolean;
    isLight(): boolean;
    contrast(): string;
    luminance(): number;
    contrastRatio(other: string | ColorInstance): number;
    meetsContrast(other: string | ColorInstance, minimum?: number): boolean;
  }

  export const color: (value: string | ColorInstance) => ColorInstance;
  export function rgba(r: number, g: number, b: number, a?: number): string;
  export function stackPosition(widget: Widget, props?: StackPositionProps): Widget;
  export function flex(grow: number | { grow?: number; shrink?: number; basis?: string }, shrink?: number, basis?: string): string;
  export function grid(options: { columns?: number | string; rows?: number | string; gap?: number | string | { row?: number; column?: number } }): string;
  export function transition(options: { property?: string; duration?: number; timing?: string; delay?: number } | Array<{ property?: string; duration?: number; timing?: string; delay?: number }>): string;
  export function transform(options: {
    translate?: [number, number];
    translateX?: number;
    translateY?: number;
    translateZ?: number;
    rotate?: number;
    rotateX?: number;
    rotateY?: number;
    rotateZ?: number;
    scale?: number;
    scaleX?: number;
    scaleY?: number;
    skew?: number;
    skewX?: number;
    skewY?: number;
    matrix?: number[];
    matrix3d?: number[];
    perspective?: number;
  }): string;
  export function filter(options: {
    blur?: number;
    brightness?: number;
    contrast?: number;
    dropShadow?: [number, number, number, string];
    grayscale?: number;
    hueRotate?: number;
    invert?: number;
    opacity?: number;
    saturate?: number;
    sepia?: number;
    backdrop?: any;
  }): string;
  export function animation(name: string | { name: string; duration?: number; timing?: string; delay?: number; iteration?: number | string; direction?: string; fillMode?: string }, duration?: number, timing?: string, iteration?: string): string;

  /** The dictionary class returned by dict(): Python-like key access over a null-prototype store. */
  export class Dict {
    constructor(obj?: any);
    get(key: string, defaultValue?: any): any;
    set(key: string, value: any): this;
    has(key: string): boolean;
    keys(): string[];
    values(): any[];
    items(): Array<[string, any]>;
    clear(): this;
    copy(): Dict;
    update(other?: any): this;
    toObject(): Record<string, any>;
    toJSON(): Record<string, any>;
    getNested(path: string, defaultValue?: any): any;
    setNested(path: string, value: any): this;
    forEach(callback: (value: any, key: string) => void): void;
    map(callback: (value: any, key: string) => any): any[];
    filter(callback: (value: any, key: string) => boolean): Dict;
  }
  export function dict(obj?: any): Dict;
  export function emptyDict(): Dict;
  export function fromJSON(jsonStr: string): any;
  export function fromEntries(entries: [string, any][]): any;

  /**
   * What `ref()` hands back: the callback the framework calls with the widget,
   * plus the live handle the docs use (`display.update({ text })`). Typing it as
   * a bare function is why `display.update(...)` was an editor error even though
   * the helper defines it.
   */
  export type Ref<T extends Widget = Widget> = ((widget: T | null) => T | null) & {
    /** The bound widget, or null before the framework mounts it. */
    current?: T | null;
    update(props?: Record<string, any>): void;
  };
  export function ref<T extends Widget = Widget>(): Ref<T>;
  export function uuid(): string;
  export function shortId(): string;
  export function numericId(length?: number): string;
  export function timestampId(): string;

  export function memo<T extends (...args: any[]) => any>(fn: T, options?: { maxSize?: number; ttl?: number }): T & { cache?: Map<string, ReturnType<T>> };
  export function memoWithKey<T extends (...args: any[]) => any>(fn: T, keyFn: (...args: Parameters<T>) => string, options?: { maxSize?: number; ttl?: number }): T;

  // ---- Actions: one chain, one variable store ----------------------------
  export interface ActionStep {
    type: string;
    config?: Record<string, any>;
  }
  export interface RunActionsOptions {
    /** Receives a `navigate` action's path. */
    onNavigate?: (path: string) => void;
    /** Receives a `snackbar` action's message and type. */
    onSnack?: (message: string, type: SnackBarOptions['type']) => void;
    /** Receives an `openOverlay` action's target id (shows a hidden Modal/BottomSheet). */
    onOpenOverlay?: (target: string) => void;
    /** Receives a `closeOverlay` action's target id. */
    onCloseOverlay?: (target: string) => void;
    /** Receives a `custom` action's code and the run scope. */
    onCustom?: (code: string, scope: Record<string, any>) => void | Promise<void>;
    /** Extra names available to `{{placeholders}}`. */
    context?: Record<string, any>;
  }
  /** Runs a chain of actions in order over one variable store. */
  export function runActions(
    actions: ActionStep[] | ActionStep,
    options?: RunActionsOptions
  ): Promise<{ last: any; results: Array<{ type: string; ok: boolean; error?: Error }> }>;
  export function getVars(): Record<string, any>;
  export function getVar(path: string, fallback?: any): any;
  export function setVar(path: string, value: any): Record<string, any>;
  export function deleteVar(path: string): Record<string, any>;
  export function clearVars(): void;
  export function subscribeVars(callback: (vars: Record<string, any>) => void): () => void;
  /** Resolves `{{path}}` against vars, the last result and the context. */
  export function interpolate(value: any, context?: Record<string, any>): any;
  /** Picks the entry of a language-tagged list for a language code: exact match, then a regional variant, then English. */
  export function langEntry(list: any, code: string): any;
  export function clearMemo(memoizedFn: any): void;

  /**
   * Thin `console` wrapper that adds a level icon plus optional timestamp and
   * label. The second argument may also be the options object (legacy style).
   */
  export function print(
    message: any,
    type?:
      | "log"
      | "warn"
      | "error"
      | "info"
      | "success"
      | "debug"
      | { timestamp?: boolean; label?: string; prefix?: boolean },
    options?: { timestamp?: boolean; label?: string; prefix?: boolean }
  ): void;

  export function setBaseFontSize(size: number): void;
  export function toREM(value: number | string): string | undefined;
  export function toPX(value: number | string): string | undefined;
  export function getBaseFontSize(): number;

  /**
   * Page metadata a route can declare in its `meta` object. The build writes
   * the same fields statically into prerendered route pages.
   */
  export interface DocumentMeta {
    /** Document title; also fills og:title and twitter:title. */
    title?: string;
    /** Meta description; also fills og:description and twitter:description. */
    description?: string;
    /** `<html lang>` value, such as "es-CL". */
    lang?: string;
    /** Open Graph locale such as "es_CL" (normalised from "es-CL"). */
    locale?: string;
    /** Canonical URL; also fills og:url and twitter:url. */
    canonical?: string;
    /** Social image URL; fills og:image and twitter:image. */
    image?: string;
  }
  /**
   * Updates the current page's title, lang, description and social/canonical
   * tags at runtime. Any field omitted returns to the value the document had
   * before the first call, so a route without meta never inherits the previous
   * screen's title.
   */
  export function setDocumentMeta(meta?: DocumentMeta): DocumentMeta;

  /**
   * True when a URL uses an executable scheme (javascript:, vbscript:, or a
   * non-image data: URL). Whitespace and control characters are stripped
   * before the scheme is read.
   */
  export function isDangerousUrl(value: unknown): boolean;
  /**
   * Sanitizes raw HTML: strips active elements, inline event handlers,
   * srcdoc and executable URLs (neutralised to "#"), keeping benign markup
   * and data:image URLs. Use a dedicated sanitizer for rich untrusted HTML.
   */
  export function sanitizeHtml(html: unknown): string;
  /** Sanitizes untrusted HTML and writes it through the framework HTML sink. */
  export function setSafeHtml(element: Element, html: unknown): string;
  /**
   * The framework's single HTML sink. Wraps the string in the "fletbox"
   * Trusted Types policy when the browser enforces Trusted Types.
   */
  export function setHtml(element: Element, html: unknown): void;
  /** Empties an element without using the innerHTML sink. */
  export function clearElement(element: Element): void;
  /** Wraps a framework-built HTML string in the "fletbox" Trusted Types policy. */
  export function toTrustedHtml(html: unknown): string | { toString(): string };
  /** The Trusted Types policy name a CSP should allow: "fletbox". */
  export const TRUSTED_TYPES_POLICY: string;

  /** Baseline Content Security Policy directives for a client-rendered app. */
  export const DEFAULT_CSP: Readonly<Record<string, readonly string[]>>;
  export interface CspOptions {
    /** Directives that replace the default value. */
    directives?: Record<string, string | string[]>;
    /** Sources appended to existing directives without duplicates. */
    extra?: Record<string, string | string[]>;
    /** Adds 'nonce-…' to script-src and style-src. */
    nonce?: string;
    /** Adds require-trusted-types-for 'script' and trusted-types fletbox. */
    trustedTypes?: boolean;
    /** Optional report-uri endpoint(s). */
    reportUri?: string | string[];
  }
  /** Builds a CSP directive map from DEFAULT_CSP plus caller changes. */
  export function recommendedCsp(options?: CspOptions): Record<string, string[]>;
  /** Serializes a directive map, or passes through a policy string. */
  export function serializeCsp(policy: Record<string, string | string[]> | string): string;
  /** Renders the policy as an escaped meta http-equiv tag. */
  export function cspMetaTag(policy: Record<string, string | string[]> | string): string;

  export function capitalize(str: string): string;
  export function capitalizeWords(str: string): string;
  export function lowerCase(str: string): string;
  export function upperCase(str: string): string;
  export function reverseString(str: string): string;
  export function truncate(str: string, length?: number, suffix?: string): string;
  export function startsWith(str: string, prefix: string): boolean;
  export function endsWith(str: string, suffix: string): boolean;
  export function includes(str: string, substr: string): boolean;
  export function split(str: string, separator: string): string[];
  export function join(arr: readonly any[], separator?: string): string;
  export function trim(str: string): string;

  export function shuffle<T>(arr: T[]): T[];
  export function reverse<T>(arr: T[]): T[];
  export function sort<T>(arr: T[], by?: string | ((a: T, b: T) => number), order?: 'asc' | 'desc'): T[];
  export function unique<T>(arr: T[], key?: string): T[];
  export function chunk<T>(arr: T[], size: number): T[][];

  export function getWidgetProps(widget: Widget): Record<string, any>;
  export function getWidgetProp(widget: Widget, propName: string): any;
  export function stringifyWidgetProps(widget: Widget): string;

  // =========================================================================
  // Markdown parser
  // =========================================================================
  export function parseMarkdown(text: string): string;
  export function parseInlineMarkdown(text: string): string;
  export function markdownToWidgets(text: string, options?: { codeMaxHeight?: number; codeFontSize?: number }): Widget[];
  export function parseMarkdownToWidgets(text: string, options?: { codeMaxHeight?: number; codeFontSize?: number }): Widget[];
  export function parseInlineToWidgets(text: string): Widget[];
  export function escapeHtml(text: string): string;

  // =========================================================================
  // Syntax highlight
  // =========================================================================
  export const highlightColors: Record<string, string>;
  export function tokenize(code: string): Array<{ type: string; value: string }>;
  export function generateHighlightedHtml(code: string, palette?: Record<string, string>): string;

  // =========================================================================
  // Devtools: runtime inspector (dev-only, opt-in) and diagnostics
  // =========================================================================
  export interface InspectorNode {
    id: string;
    name: string;
    tag: string;
    depth: number;
    parentId: string | null;
    path: string[];
    size: { width: number; height: number };
    visible: boolean;
    text: string;
    props: Record<string, any>;
    children?: InspectorNode[];
  }

  export interface InspectorSnapshot {
    schema: string;
    enabled: boolean;
    generatedAt: string;
    root: { id: string; name: string; tag: string; size: { width: number; height: number } } | null;
    counts: { nodes: number; visible: number; byName: Record<string, number> };
    tree: InspectorNode[];
    truncated: boolean;
  }

  export interface InspectorOptions {
    /** The mounted root; defaults to #root. */
    root?: HTMLElement;
    /** Explicit opt-in. The default is false, so production stays inert. */
    enabled?: boolean;
  }

  export interface InspectorApi {
    schema: string;
    readonly open: boolean;
    isEnabled(): boolean;
    snapshot(options?: { includeProps?: boolean; includeText?: boolean; maxNodes?: number }): InspectorSnapshot;
    inspect(target: string | Element): InspectorNode | { ok: false; error: string; target: string };
    search(query: string): InspectorNode[];
    errors(): Array<Record<string, any>>;
    clearErrors(): { ok: boolean };
    renderCount(): number;
    renders(): { count: number; lastAt: number | null; history: number[] };
    open(): { ok: boolean; open?: boolean; reason?: string; panel?: HTMLElement };
    close(): { ok: boolean; open: boolean };
    toggle(): { ok: boolean; open?: boolean; reason?: string };
    mount(): { ok: boolean; panel?: HTMLElement; reason?: string };
    unmount(): { ok: boolean; open: boolean };
    copyJson(): Promise<{ ok: boolean; method?: string; error?: string }>;
    exportJson(): string;
    dispose(): void;
    readonly panel: HTMLElement | null;
    readonly root: HTMLElement | null;
  }

  export interface DiagnosticsErrorEntry {
    id: number;
    when: string;
    name: string;
    message: string;
    phase: string | null;
    widgetName: string | null;
    event: string | null;
    source: string | null;
    stack?: string;
    url?: string;
    userAgent?: string;
    breadcrumbs?: Array<Record<string, any>>;
  }

  export interface DiagnosticsReport {
    schema: string;
    ok: boolean;
    generatedAt: string;
    framework: { name: string; version: string };
    runtime: {
      platform: string;
      secureContext: boolean;
      standalone: boolean;
      language: string;
      timezone: string;
      viewport: { width: number; height: number; dpr: number };
    };
    capabilities: Record<string, boolean>;
    performance: {
      navigation: {
        startTime: number;
        duration: number;
        type: string | null;
        redirectCount: number;
        domContentLoaded: number;
        load: number;
      } | null;
      paint: Array<{ name: string; startTime: number }>;
      longTasks: { count: number; totalDuration: number; entries: Array<{ startTime: number; duration: number }> };
    } | null;
    errors: {
      count: number;
      first: DiagnosticsErrorEntry | null;
      last: DiagnosticsErrorEntry | null;
      recent: DiagnosticsErrorEntry[];
      health: string;
    };
    health: string;
    warnings: string[];
    reason?: string;
  }

  export interface DiagnosticsOptions {
    /** Include stack/url/user agent/breadcrumbs. Default false. */
    includeContext?: boolean;
    /** Redact bearer tokens and key/value secrets. Default true. */
    redact?: boolean;
    /** Include the performance section. Default true. */
    includePerformance?: boolean;
  }

  export interface DiagnosticsTransportResult {
    ok: boolean;
    method?: string;
    filename?: string;
    bytes?: number;
    error?: string;
    reason?: string;
  }

  export const INSPECTOR_SCHEMA: string;
  export const DIAGNOSTICS_SCHEMA: string;
  export function createInspector(options?: InspectorOptions): InspectorApi;
  export function getDiagnostics(options?: DiagnosticsOptions): DiagnosticsReport;
  export function diagnosticsJson(options?: DiagnosticsOptions, space?: number): string;
  export function downloadDiagnostics(
    options?: DiagnosticsOptions,
    filename?: string,
  ): DiagnosticsTransportResult;
  export function copyDiagnostics(
    options?: DiagnosticsOptions,
  ): Promise<DiagnosticsTransportResult>;
}
