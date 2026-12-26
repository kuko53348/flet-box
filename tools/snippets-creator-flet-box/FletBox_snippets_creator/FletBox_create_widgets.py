only_controls = {

'Container.basic': 'Container({ child: Text({ text: "Hello" }) })',
'TextSpan.basic': 'TextSpan({ text: "Hello", color: colors.primary })',
'Waveform.basic': 'Waveform({ peaks: [0.2, 0.6, 0.9, 0.4], progress: 0.5 })',
'Container.normal': '''Container({
    padding: padding(16),
    bgColor: colors.surface,
    borderRadius: 12,
    child: Text({ text: "Hello World" })
})''',
'Container.full': '''Container({
    width: "100%",
    height: 400,
    padding: padding({ horizontal: 20, vertical: 16 }),
    margin: margin({ top: 10, bottom: 20 }),
    gap: 12,
    bgColor: colors.surface,
    gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    opacity: 0.95,
    borderRadius: 16,
    border: border(2, "solid", colors.border),
    elevation: 4,
    shadow: shadow(0, 8, 16, 0, "rgba(0,0,0,0.15)"),
    position: "absolute",
    zIndex: 100,
    direction: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    flex: 1,
    transform: "scale(1.02) translateY(-5px)",
    transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
    overflow: "auto",
    scrollbarWidth: "thin",
    display: "grid",
    gridTemplateColumns: "1fr 2fr",
    placeItems: "center",
    justifySelf: "stretch",
    gridColumn: "1 / span 2",
    gridRow: "1",
    gridArea: "hero",
    gridTemplateAreas: '"hero side"',
    gridAutoColumns: "120px",
    placeContent: "center",
    justifyItems: "center",
    order: 2,
    transformOrigin: "top left",
    translate: "0 2px",
    rotate: "2deg",
    scale: "1.01",
    verticalAlign: "middle",
    listStyle: "none",
    mixBlendMode: "multiply",
    isolation: "isolate",
    colorScheme: "light dark",
    appearance: "none",
    accentColor: colors.primary,
    forcedColorAdjust: "none",
    resize: "vertical",
    overscrollBehavior: "contain",
    cursor: "pointer",
    onPress: () => console.log("pressed"),
    onHover: () => console.log("hover"),
    id: "main-container",
    className: "hero",
    ref: (el) => containerRef = el,
    disabled: false,
    child: Text({ text: "Complex Container" })
})''',
'Container.rtl': 'Container({ dir: "rtl", paddingStart: 16, paddingEnd: 8, marginStart: 12, marginEnd: 4, child: Text({ text: "Hola" }) })',

'Row.basic': 'Row({ children: [Text({ text: "A" }), Text({ text: "B" })] })',
'Row.columns': '// adaptive is the default; adaptive: false keeps every value fixed\nRow({ columns: { xs: 1, md: 3 }, adaptive: true, gap: 8, children: [Card({ col: { xs: 1, md: 2 }, child: Text({ text: "Wide" }) }), Card({ child: Text({ text: "One" }) })] })',
'Row.normal': '''Row({
    gap: 12,
    justifyContent: "space-between",
    alignItems: "center",
    children: [Icon({ name: "star" }), Text({ text: "Label" })]
})''',
'Row.full': '''Row({
    width: "100%",
    padding: padding(16),
    margin: margin({ vertical: 8 }),
    gap: 20,
    bgColor: colors.surface,
    borderRadius: 12,
    elevation: 2,
    justifyContent: "space-evenly",
    alignItems: "stretch",
    flexWrap: "wrap",
    onPress: () => console.log("row pressed"),
    id: "toolbar",
    children: [
        Button({ text: "Save", iconLeft: "save" }),
        Button({ text: "Cancel", variant: "outlined" }),
        Icon({ name: "more_vert", onPress: () => console.log("menu") })
    ]
})''',

'Column.basic': 'Column({ children: [Text({ text: "A" }), Text({ text: "B" })] })',
'Column.normal': '''Column({
    gap: 16,
    justifyContent: "center",
    alignItems: "center",
    children: [Avatar({ name: "User" }), Text({ text: "Welcome" })]
})''',
'Column.full': '''const items = ["Note 1", "Note 2", "Note 3"];
const Header = () => Text({ text: "Sidebar", fontWeight: "bold" });
const Footer = () => Text({ text: "3 notes", fontSize: 12 });

Column({
    width: "100%",
    height: "100%",
    padding: padding(24),
    margin: margin(0),
    gap: 24,
    bgColor: colors.background,
    gradient: "linear-gradient(180deg, #f0f4ff 0%, #ffffff 100%)",
    borderRadius: 24,
    justifyContent: "space-between",
    alignItems: "flex-start",
    onScroll: (e) => console.log(e.target.scrollTop),
    id: "sidebar",
    children: [
        Header(),
        Container({ flex: 1, child: ListView({ data: items, renderItem: (item) => Text({ text: item }) }) }),
        Footer()
    ]
})''',

'Stack.basic': '''Stack({
    children: [
        Container({ width: 120, height: 120, bgColor: colors.primary, borderRadius: 12 }),
        Text({ text: "On top", color: "#ffffff" })
    ]
})''',
'Stack.normal': '''Stack({
    position: "relative",
    children: [
        Container({ width: 100, height: 100, bgColor: colors.primary }),
        Container({ width: 50, height: 50, bgColor: colors.secondary, position: "absolute", top: 25, left: 25 })
    ]
})''',
'Stack.full': '''Stack({
    width: 300,
    height: 300,
    bgColor: colors.surface,
    borderRadius: 16,
    elevation: 3,
    position: "relative",
    overflow: "hidden",
    children: [
        Image({ src: "background.jpg", width: "100%", height: "100%", fit: "cover" }),
        Container({ position: "absolute", bottom: 0, left: 0, right: 0, padding: 16, bgColor: "rgba(0,0,0,0.5)", child: Text({ text: "Caption", color: "#fff" }) }),
        FloatingActionButton({ icon: "add", margin: 16 })
    ]
})''',

'Container.cssLonghands': '''Container({
    // CSS longhands routed by the engine, Batch 296.
    textIndent: 8,
    wordSpacing: 4,
    objectPosition: "50% 50%",
    writingMode: "vertical-rl",
    listStyleType: "square",
    listStylePosition: "inside",
    caretColor: colors.primary,
    tabSize: 4,
    hyphens: "auto",
    contain: "layout",
    contentVisibility: "auto",
    fontFeatureSettings: '"liga" 1',
    textRendering: "optimizeLegibility",
    float: "left",
    clear: "both",
    scrollBehavior: "smooth",
    scrollMargin: 8,
    scrollMarginTop: 8,
    scrollMarginRight: 8,
    scrollMarginBottom: 8,
    scrollMarginLeft: 8,
    scrollPadding: 8,
    scrollPaddingTop: 8,
    scrollPaddingRight: 8,
    scrollPaddingBottom: 8,
    scrollPaddingLeft: 8,
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    backgroundRepeat: "no-repeat",
    columnGap: 8,
    rowGap: 8,
    marginInlineStart: 8,
    marginInlineEnd: 8,
    paddingInlineStart: 8,
    paddingInlineEnd: 8,
    child: Text({ text: "CSS longhands" })
})''',

'Container.htmlAttributes': '''Container({
    // HTML attributes routed by the engine, Batch 298.
    multiple: true,
    accept: "image/*",
    capture: "user",
    cols: 40,
    target: "_blank",
    rel: "noopener",
    download: "report.pdf",
    loading: "lazy",
    srcSet: "a.png 1x, b.png 2x",
    sizes: "100vw",
    open: true,
    inert: false,
    contentEditable: "true",
    playsInline: true,
    preload: "metadata",
    enterKeyHint: "search",
    autoCapitalize: "words",
    child: Text({ text: "HTML attributes" })
})''',

'Text.basic': 'Text({ text: "Hello" })',
'Text.normal': 'Text({ text: "FletBox", size: 20, weight: "bold", color: colors.primary })',
'Text.full': '''Text({
    text: "Advanced Typography",
    size: 28,
    weight: "600",
    color: colors.text,
    align: "center",
    italic: true,
    decoration: "underline",
    lineHeight: 1.4,
    letterSpacing: 0.5,
    textStroke: "4px #fff",
    paintOrder: "stroke fill",
    fontVariantNumeric: "tabular-nums",
    fontStretch: "75%",
    fontStyle: "italic",
    textUnderlineOffset: 4,
    textDecorationColor: colors.primary,
    textShadow: "0 1px 2px rgba(0,0,0,0.35)",
    overflowWrap: "anywhere",
    styles: ["bold", "italic"],
    type: "h1",
    onPress: () => console.log("text clicked"),
    id: "title",
    className: "headline"
})''',

'HoverCard.basic': 'HoverCard({ child: Button({ text: "Details" }), content: Text({ text: "Rich preview" }) })',
'HoverCard.delayed': 'HoverCard({ child: Icon({ name: "info", size: 18 }), content: Text({ text: "Opens on hover or focus" }), openDelay: 250, closeDelay: 150 })',
'Spinner.basic': 'Spinner({ label: "Loading" })',
'Spinner.small': 'Spinner({ size: 20, thickness: 2.5, speed: 700, label: "Saving" })',
'Toggle.basic': 'Toggle({ text: "Bold", iconLeft: "format_bold" })',
'Toggle.outline': 'Toggle({ text: "Italic", iconLeft: "format_italic", variant: "outline", onChange: (pressed) => console.log("italic", pressed) })',
'Kbd.basic': 'Kbd({ text: "Ctrl + K" })',
'Kbd.combo': 'Kbd({ keys: ["Ctrl", "Shift", "P"] })',
'Button.basic': 'Button({ text: "Click" })',
'Button.normal': 'Button({ text: "Submit", variant: "filled", onPress: () => console.log("submit"), onTap: () => console.log("tap"), onLongPress: () => console.log("hold"), longPressDelay: 500 })',
'Button.full': '''Button({
    text: "Download",
    variant: "outlined",
    size: "large",
    fullWidth: true,
    borderRadius: 32,
    elevation: 3,
    bgColor: colors.primary,
    textColor: "#ffffff",
    iconLeft: "download",
    iconRight: "arrow_forward",
    padding: padding({ horizontal: 24, vertical: 12 }),
    margin: margin(8),
    disabled: false,
    onPress: () => console.log("download"),
    onHover: (hover) => console.log(hover),
    id: "download-btn"
})''',
'Button.link': 'Button({ text: "Read the docs", variant: "text", iconRight: "open_in_new", href: "https://example.com/docs", target: "_blank" })',
'Button.tonal': 'Button({ text: "Tonal", variant: "tonal", icon: "tune", onPress: () => console.log("tonal") })',
'Button.destructive': 'Button({ text: "Delete", variant: "destructive", iconLeft: "delete", onPress: () => console.log("delete") })',
'Button.ghost': 'Button({ text: "Ghost", variant: "ghost", iconLeft: "visibility", onPress: () => console.log("ghost") })',

'Icon.basic': 'Icon({ name: "star" })',
'Icon.normal': 'Icon({ name: "favorite", size: 32, color: colors.danger })',
'Icon.full': '''Icon({
    name: "settings",
    size: 28,
    color: colors.textSecondary,
    fill: colors.primary,
    fillOpacity: 0.9,
    stroke: colors.border,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeDasharray: "4 2",
    stopColor: colors.secondary,
    stopOpacity: 0.5,
    vectorEffect: "non-scaling-stroke",
    onPress: () => console.log("settings"),
    className: "icon-spin",
    transition: "transform 0.2s",
    id: "settings-icon"
})''',

'Image.basic': 'Image({ src: "photo.jpg" })',
'Image.fallback': 'Image({ width: 80, height: 80, fallback: Icon({ name: "music_note", size: 24 }) })',
'Image.normal': 'Image({ src: "avatar.png", width: 100, height: 100, fit: "cover", borderRadius: 50 })',
'Image.full': '''Image({
    src: "https://example.com/large.jpg",
    alt: "Description",
    width: "100%",
    height: 300,
    fit: "contain",
    borderRadius: 16,
    elevation: 2,
    onLoad: () => console.log("loaded"),
    onError: () => console.log("error"),
    onPress: () => console.log("gallery"),
    id: "hero-image"
})''',
'Image.download': '''Image({
    src: "invoice.png",
    alt: "March invoice",
    width: 240,
    downloadable: true,
    downloadFileName: "invoice-march.png"
})''',

'Avatar.basic': 'Avatar({ name: "User" })',
'AvatarGroup.basic': 'AvatarGroup({ avatars: ["Ana", "Luis", "Eva"] })',
'AvatarGroup.normal': 'AvatarGroup({ avatars: ["Ana", "Luis", "Eva", "Juan", "Mia"], max: 3 })',
'AvatarGroup.full': 'AvatarGroup({ avatars: [{ name: "Ana Torres", bgColor: colors.primary }, { name: "Luis Paz", online: true }, "Eva Ruiz", "Juan Soto"], max: 3, size: 44, overlap: 10, ariaLabel: "Equipo del proyecto", onExtraPress: () => console.log("ver todos") })',
'Avatar.normal': 'Avatar({ src: "profile.jpg", size: 48, shape: "circle" })',
'Avatar.full': '''Avatar({
    name: "John Doe",
    size: 64,
    bgColor: colors.secondary,
    textColor: "#fff",
    shape: "rounded",
    online: true,
    badge: "3",
    badgeColor: colors.danger,
    onPress: () => console.log("profile"),
    id: "user-avatar"
})''',

'Card.basic': 'Card({ child: Text({ text: "Card content" }) })',
'Page.basic': 'Page({ children: [Text({ text: "Ajustes" })] })',
'SafeArea.basic': 'SafeArea({ child: Text({ text: "Contenido a salvo" }) })',
'SafeArea.normal': 'SafeArea({ edges: ["top", "bottom"], minimum: 8, child: Column({ children: [Text({ text: "Uno" }), Text({ text: "Dos" })] }) })',
'SafeArea.full': 'SafeArea({ edges: "all", mode: "margin", minimum: 12, bgColor: colors.surface, child: Text({ text: "Panel flotante" }) })',
'MediaHeader.basic': 'MediaHeader({ image: "cover.jpg", title: "After Hours" })',
'MediaHeader.normal': 'MediaHeader({ image: "cover.jpg", title: "After Hours", subtitle: "The Weeknd · 2020", height: 200 })',
'MediaHeader.full': 'MediaHeader({ image: "cover.jpg", title: "After Hours", subtitle: "The Weeknd · 2020", height: 260, action: Button({ icon: "favorite_border", onPress: () => console.log("like") }) })',
'ScrollRow.basic': 'ScrollRow({ children: [Chip({ label: "Todo" }), Chip({ label: "Música" }), Chip({ label: "Vídeo" })] })',
'ScrollRow.normal': 'ScrollRow({ gap: 12, padding: 16, children: cards })',
'ScrollRow.full': 'ScrollRow({ gap: 16, padding: 16, showScrollbar: true, children: [Card({ width: 200, child: Text({ text: "Uno" }) }), Card({ width: 200, child: Text({ text: "Dos" }) }), Card({ width: 200, child: Text({ text: "Tres" }) })] })',
'Page.normal': 'Page({ maxWidth: 560, gap: 16, children: [Text({ text: "Perfil" }), Text({ text: "Ana Torres" })] })',
'Page.full': 'Page({ maxWidth: 720, padding: 24, gap: 24, children: [Text({ text: "Pedidos", size: 24, weight: 700 }), Card({ padding: 16, child: Text({ text: "Pedido #42" }) }), Card({ padding: 16, child: Text({ text: "Pedido #43" }) })] })',
'Card.normal': 'Card({ elevation: 2, padding: 16, child: Text({ text: "Card title", weight: "bold" }) })',
'Card.full': '''Card({
    width: 320,
    padding: 0,
    bgColor: colors.surface,
    borderRadius: 20,
    elevation: 4,
    shadow: shadow(0, 6, 12, 0, "rgba(0,0,0,0.1)"),
    onPress: () => console.log("card clicked"),
    child: Column({
        children: [
            Image({ src: "cover.jpg", height: 180, fit: "cover", borderRadiusTop: 20 }),
            Container({ padding: 16, child: Text({ text: "Title", size: 18, weight: "bold" }) }),
            Container({ padding: 16, child: Text({ text: "Description", color: colors.textSecondary }) })
        ]
    })
})''',

'Input.basic': 'Input({ placeholder: "Enter text" })',
'OTP.basic': 'OTP({ length: 6 })',
'OTP.normal': 'OTP({ length: 4, onComplete: (value) => console.log("code", value) })',
'OTP.full': 'OTP({ length: 6, mask: true, size: 48, gap: 12, ariaLabel: "Código enviado por SMS", onChange: (value) => console.log("so far", value), onComplete: (value) => console.log("submit", value) })',
'NumberInput.basic': 'NumberInput({ value: 1, min: 1, max: 10 })',
'NumberInput.normal': 'NumberInput({ value: 2, min: 0, max: 99, step: 1, onChange: (value) => console.log("qty", value) })',
'NumberInput.full': 'const price = NumberInput({ value: 9.5, min: 0, max: 100, step: 0.5, ariaLabel: "Precio", onChange: (value) => console.log("price", value) });\nprice.setValue(12);',
'Input.normal': 'Input({ label: "Email", value: email, onChange: setEmail, validation: "email" })',
'TextArea.basic': 'TextArea({ placeholder: "Escribe una nota" })',
'TagInput.basic': 'TagInput({ tags: ["diseño", "frontend"] })',
'TagInput.normal': 'TagInput({ tags: ["JS"], placeholder: "Añadir habilidad", maxTags: 5, onChange: (tags) => console.log(tags) })',
'TagInput.full': 'TagInput({ tags: ["ana@example.com"], placeholder: "Correo del destinatario", allowDuplicates: false, ariaLabel: "Destinatarios", onChange: (tags) => console.log("to", tags) })',
'TextArea.normal': 'TextArea({ label: "Notas", maxLength: 280, onChange: (value) => console.log(value.length) })',
'TextArea.full': 'TextArea({ label: "Descripción", value: "Un borrador", rows: 6, maxLength: 500, autoResize: true, resize: "none", onInput: (value) => console.log("typing", value) })',
'Input.full': '''Input({
    type: "text",
    value: username,
    placeholder: "Username",
    label: "User name",
    error: usernameError,
    disabled: false,
    readonly: false,
    required: true,
    size: "large",
    variant: "outlined",
    fullWidth: true,
    borderRadius: 24,
    validation: "alphanumeric",
    maxLength: 20,
    iconLeft: "person",
    iconRight: "check_circle",
    clearable: true,
    passwordToggle: true,
    showValidationMessage: true,
    showValidationIcon: true,
    onChange: (val) => console.log(val),
    onValidated: (isValid, msg) => console.log(isValid, msg),
    onEnter: () => console.log("submit"),
    id: "username-input"
})''',

'FilePicker.basic': 'FilePicker({ label: "Choose a file", onFiles: (files) => console.log(files) })',
'FilePicker.normal': '''FilePicker({
    label: "Add music",
    hint: "Drag and drop, or click to browse",
    accept: "audio/*",
    multiple: true,
    onFiles: (files, meta) => console.log(files, meta.rejected)
})''',
'FilePicker.full': '''FilePicker({
    label: "Import a playlist",
    hint: "M4A, MP3 or OGG · up to 40 MB each",
    icon: "library_music",
    accept: ".mp3,.m4a,.ogg",
    multiple: true,
    maxSize: 40 * 1024 * 1024,
    onFiles: (files, meta) => {
        files.forEach((file) => console.log(file.name, file.size));
        if (meta.rejected.length) console.warn("skipped", meta.rejected);
    },
    id: "music-picker"
})''',

'Dropdown.basic': 'Dropdown({ options: ["Option 1", "Option 2"] })',
'Dropdown.normal': 'Dropdown({ options: [{ label: "Home", value: "home" }], value: selected, onChange: setSelected })',
'Autocomplete.basic': 'Autocomplete({ suggestions: ["Manzana", "Mandarina", "Pera"] })',
'Autocomplete.normal': 'Autocomplete({ placeholder: "Ciudad", suggestions: ["Madrid", "Málaga", "Sevilla"], onSelect: (value) => console.log(value) })',
'Autocomplete.full': 'const articles = [{ id: "a1", title: "Guía" }, { id: "a2", title: "API" }];\nconst search = Autocomplete({ label: "Buscar artículo", ariaLabel: "Artículo", suggestions: articles.map((a) => ({ value: a.id, label: a.title })), maxSuggestions: 5, onInput: (text) => console.log("buscar", text), onSelect: (id) => console.log("abrir", id) });',
'DatePicker.basic': 'DatePicker({ onChange: (iso) => console.log(iso) })',
'DatePicker.normal': 'DatePicker({ label: "Fecha de nacimiento", max: today(), onChange: (iso) => console.log(iso) })',
'DatePicker.full': 'const booking = DatePicker({ value: "2026-12-20", label: "Reserva", ariaLabel: "Día de la reserva", format: "DD/MM/YYYY", locale: "es-ES", min: today(), max: addDays(today(), 90), clearable: false, onChange: (iso) => console.log("reserva", iso) });',
'TimePicker.basic': 'TimePicker({ onChange: (value) => console.log(value) })',
'TimePicker.normal': 'TimePicker({ label: "Recordatorio", value: "09:30", minuteStep: 15, onChange: (value) => console.log(value) })',
'TimePicker.full': 'const opening = TimePicker({ value: "18:00", label: "Apertura", ariaLabel: "Hora de apertura", hourFormat: "12", minuteStep: 5, clearable: false, onChange: (value) => console.log("abre", value) });',
'WheelPicker.basic': 'WheelPicker({ items: ["Ene", "Feb", "Mar"] })',
'WheelPicker.normal': 'WheelPicker({ items: ["S", "M", "L", "XL"], value: "M", onChange: (value) => console.log(value) })',
'WheelPicker.full': 'const hour = WheelPicker({ items: Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0")), value: "09", visible: 5, itemHeight: 44, width: 120, ariaLabel: "Hora", onChange: (value, index) => console.log(value, index) });',
'Dropdown.full': '''Dropdown({
    options: [
        { label: "Active", value: "active", icon: "check_circle" },
        { label: "Inactive", value: "inactive", icon: "cancel" }
    ],
    value: status,
    placeholder: "Select status",
    label: "Status",
    disabled: false,
    error: statusError,
    variant: "outlined",
    size: "medium",
    borderRadius: 8,
    color: colors.primary,
    bgColor: colors.surface,
    textColor: colors.text,
    optionHoverColor: colors.gray100,
    clearable: true,
    width: 250,
    portal: true,
    onChange: (val) => console.log(val),
    id: "status-dropdown"
})''',

'Slider.basic': 'Slider({ value: 50 })',
'RangeSlider.basic': 'RangeSlider({ min: 0, max: 100, value: [20, 80] })',
'RangeSlider.normal': 'RangeSlider({ min: 0, max: 500, step: 10, value: [100, 300], onChange: ([low, high]) => console.log(low, high) })',
'RangeSlider.full': 'RangeSlider({ min: 0, max: 1000, step: 50, value: [200, 800], activeColor: colors.primary, trackColor: colors.border, onChange: ([low, high]) => console.log("live", low, high), onChangeEnd: ([low, high]) => console.log("query", low, high) })',
'Slider.normal': 'Slider({ value: volume, min: 0, max: 100, onChange: setVolume })',
'Slider.full': '''Slider({
    value: 75,
    min: 0,
    max: 100,
    step: 5,
    disabled: false,
    width: 300,
    height: 6,
    thumbSize: 24,
    color: colors.primary,
    trackColor: colors.border,
    orientation: "horizontal",
    inverted: false,
    showValue: true,
    valuePrefix: "$",
    valueSuffix: " USD",
    showMarks: true,
    marks: [{ value: 0, label: "0" }, { value: 50, label: "50" }, { value: 100, label: "100" }],
    striped: true,
    animatedStripes: true,
    glow: true,
    onChange: (val) => console.log(val),
    onChangeEnd: (val) => console.log(val),
    id: "price-slider"
})''',

'Checkbox.basic': 'Checkbox({})',
'Checkbox.normal': 'Checkbox({ checked: agreed, onCheck: setAgreed, label: "I agree" })',
'Checkbox.full': '''Checkbox({
    checked: isActive,
    onCheck: (val) => console.log(val),
    disabled: false,
    size: 24,
    activeColor: colors.success,
    label: "Activate feature",
    id: "feature-checkbox"
})''',

'Checkbox.filled': 'Checkbox({ checked: true, variant: "filled", activeColor: colors.primary, label: "Solid plate" })',

'Radio.basic': 'Radio({})',
'RadioGroup.basic': 'RadioGroup({ items: ["Sí", "No"], value: "Sí" })',
'RadioGroup.normal': 'RadioGroup({ items: [{ value: "a", label: "Opción A" }, { value: "b", label: "Opción B" }], value: "a", onChange: (value) => console.log(value) })',
'RadioGroup.full': 'const choice = RadioGroup({ items: [{ value: "std", label: "Estándar" }, { value: "exp", label: "Express", }, { value: "off", label: "No disponible", disabled: true }], value: "std", direction: "row", label: "Envío", onChange: (value, item) => console.log(value, item) });\nchoice.setValue("exp");',
'CheckboxGroup.basic': 'CheckboxGroup({ items: ["Pan", "Queso", "Tomate"] })',
'CheckboxGroup.normal': 'CheckboxGroup({ label: "Extras", items: ["Pan", "Queso", "Tomate"], value: ["Queso"], onChange: (values) => console.log(values) })',
'CheckboxGroup.full': 'const permissions = CheckboxGroup({ label: "Permisos", direction: "row", items: [{ value: "read", label: "Leer" }, { value: "write", label: "Escribir" }, { value: "admin", label: "Administrar", disabled: true }], value: ["read"], onChange: (values) => console.log(values) });',
'MultiSelect.basic': 'MultiSelect({ items: ["Manzana", "Pera", "Uva"] })',
'MultiSelect.normal': 'MultiSelect({ label: "Etiquetas", items: ["Urgente", "Factura", "Cliente"], value: ["Factura"], onChange: (values) => console.log(values) })',
'MultiSelect.full': 'const roles = MultiSelect({ label: "Roles", ariaLabel: "Roles del usuario", items: [{ value: "read", label: "Leer" }, { value: "write", label: "Escribir" }, { value: "admin", label: "Administrar", disabled: true }], value: ["read"], maxSelected: 2, onChange: (values) => console.log(values) });',
'TransferList.basic': 'TransferList({ items: ["Nombre", "Email", "Teléfono"] })',
'TransferList.normal': 'TransferList({ items: ["Nombre", "Email", "Teléfono", "Ciudad"], value: ["Email"], onChange: (values) => console.log(values) })',
'TransferList.full': 'const permissions = TransferList({ titles: ["Permisos", "Asignados"], ariaLabel: "Permisos del usuario", items: [{ value: "read", label: "Leer" }, { value: "write", label: "Escribir" }, { value: "admin", label: "Administrar" }], value: ["read"], height: 200, onChange: (values) => console.log(values) });',
'Splitter.basic': 'Splitter({ start: Text({ text: "Editor" }), end: Text({ text: "Vista previa" }) })',
'Splitter.normal': 'Splitter({ sizes: [70, 30], minSize: 120, start: CodeViewer({ code }), end: Text({ text: "Resultado" }), onChange: (sizes) => console.log(sizes) })',
'Splitter.full': 'const layout = Splitter({ direction: "vertical", sizes: [60, 40], minSize: 96, handleSize: 12, start: MediaHeader({ image, title: "Vídeo" }), end: ScrollRow({ children: comments }), onChange: ([top, bottom]) => console.log(top, bottom) });',
'CommandPalette.basic': 'const palette = CommandPalette({ commands: ["Nuevo archivo", "Abrir carpeta", "Guardar"] });\npalette.open();',
'CommandPalette.normal': 'const palette = CommandPalette({ commands: [{ label: "Ir a inicio", icon: "home", shortcut: "G H", onPress: () => console.log("/") }, { label: "Nuevo proyecto", icon: "add", onPress: () => console.log("crear") }], onSelect: (command) => console.log(command.label) });',
'CommandPalette.full': 'const palette = CommandPalette({ ariaLabel: "Acciones", placeholder: "Buscar una acción…", maxResults: 8, commands: actions.map((a) => ({ label: a.title, icon: a.icon, keywords: a.aliases.join(" "), shortcut: a.keys, disabled: !a.allowed, onPress: a.run })), onClose: () => console.log("cerrada") });',
'PullToRefresh.basic': 'PullToRefresh({ onRefresh: () => console.log("recargar"), child: ListView({ children: posts }) })',
'PullToRefresh.normal': 'const fetchInbox = () => Promise.resolve([]);\nconst inbox = PullToRefresh({ threshold: 64, onRefresh: async () => { const fresh = await fetchInbox(); console.log(fresh); }, child: list });',
'PullToRefresh.full': 'const loadOlder = () => Promise.resolve();\nconst chat = PullToRefresh({ height: 480, maxPull: 120, onRefresh: () => loadOlder(), child: ListView({ children: messages }) });',
'SignaturePad.basic': 'SignaturePad({ onChange: (value) => console.log(value.length) })',
'SignaturePad.normal': 'SignaturePad({ width: 360, height: 180, penWidth: 3, onChange: (value) => console.log(value.length) })',
'SignaturePad.full': 'const consent = SignaturePad({ ariaLabel: "Firma de consentimiento", hint: "Firma dentro del recuadro", clearText: "Borrar", backgroundColor: colors.card, onChange: (value) => console.log(value.length) });',
'Hero.basic': 'const cover = Hero({ tag: "cover", child: Image({ src: poster, width: 80 }) });',
'Hero.normal': 'const card = Hero({ tag: "post-" + post.id, child: Image({ src: post.cover }) });\n// en la pantalla de detalle, el mismo tag:\nconst header = Hero({ tag: "post-" + post.id, child: Image({ src: post.cover, width: 320 }) });',
'Hero.full': 'const thumb = Hero({ tag: "photo-" + photo.id, duration: 260, curve: "cubic-bezier(.2,0,0,1)", child: Image({ src: photo.small, borderRadius: 12 }) });',
'Radio.normal': 'Radio({ selected: option === "a", onSelect: () => console.log("a"), label: "Option A" })',
'Radio.full': '''Radio({
    selected: paymentMethod === "card",
    onSelect: () => console.log("card"),
    disabled: false,
    size: 22,
    activeColor: colors.primary,
    label: "Credit Card",
    name: "payment-group"
})''',

'Switch.basic': 'Switch({})',
'Switch.normal': 'Switch({ value: isEnabled, onToggle: setIsEnabled, label: "Notifications" })',
'Switch.full': '''Switch({
    value: darkMode,
    onToggle: (val) => console.log(val),
    disabled: false,
    size: "large",
    activeColor: colors.primary,
    label: "Dark theme",
    id: "theme-switch"
})''',

'Rating.basic': 'Rating({ value: 3 })',
'Rating.normal': 'Rating({ value: rating, max: 5, onChange: setRating, showValue: true })',
'Rating.disabled': 'Rating({ value: 3, disabled: true })',
'Rating.full': '''Rating({
    value: 4.5,
    max: 5,
    size: 32,
    allowHalf: true,
    activeColor: colors.warning,
    inactiveColor: colors.border,
    showValue: true,
    valueColor: colors.text,
    valueSize: 16,
    readOnly: false,
    gap: 4,
    iconActive: "star",
    iconInactive: "star_border",
    iconHalf: "star_half",
    onChange: (val) => console.log(val),
    id: "product-rating"
})''',

'Modal.basic': 'Modal({ content: Text({ text: "Modal content" }) })',
'Modal.normal': '''Modal({
    title: "Confirmation",
    content: Text({ text: "Are you sure?" }),
    actions: [Button({ text: "OK", onPress: () => modal.close() })]
})''',
'Modal.full': '''Modal({
    title: "Settings",
    ariaLabel: "Settings dialog",
    content: Column({ children: [Input({ placeholder: "Name" }), Slider({})] }),
    actions: [Button({ text: "Save", onPress: save }), Button({ text: "Cancel", variant: "outlined", onPress: close })],
    closeOnOverlayClick: false,
    closeOnEsc: true,
    width: 500,
    maxWidth: "90%",
    maxHeight: "80vh",
    backgroundColor: colors.surface,
    borderRadius: 24,
    elevation: 5,
    padding: 24,
    showCloseButton: true,
    onOpen: () => console.log("opened"),
    onClose: () => console.log("closed"),
    contentElevation: 1,
    headerBgColor: colors.primary,
    headerTextColor: "#fff"
})''',

'BottomSheet.basic': 'BottomSheet({ content: Text({ text: "Sheet content" }) })',
'BottomSheet.normal': 'BottomSheet({ title: "Options", content: Column({ children: [Button({ text: "Option 1" })] }) })',
'BottomSheet.full': '''BottomSheet({
    title: "Select action",
    content: ListView({ data: ["Edit", "Delete", "Share"], renderItem: (item) => ListTile({ title: item }) }),
    actions: [Button({ text: "Cancel", onPress: () => sheet.close() })],
    height: 400,
    maxHeight: "70%",
    showDragHandle: true,
    closeOnOverlayClick: true,
    closeOnDragDown: true,
    showCloseButton: true,
    backgroundColor: colors.surface,
    borderRadius: 28,
    overlayColor: "rgba(0,0,0,0.6)",
    dragHandleColor: colors.border,
    headerPadding: "16px 20px 8px",
    contentPadding: "0 16px",
    actionPadding: "12px 16px",
    onOpen: () => console.log("open"),
    onClose: () => console.log("close")
})''',

'AlertDialog.basic': 'AlertDialog({ title: "Alert", message: "Something happened" })',
'Alert.basic': 'Alert({ message: "Guardado como borrador." })',
'Alert.normal': 'Alert({ type: "warning", title: "Cuidado", message: "Quedan 2 GB de espacio." })',
'Alert.full': 'Alert({ type: "error", title: "No se pudo enviar", message: "Revisa tu conexión e inténtalo de nuevo.", action: Button({ text: "Reintentar", onPress: () => console.log("retry") }), dismissible: true, onDismiss: () => console.log("dismissed") })',
'AlertDialog.normal': 'AlertDialog({ title: "Delete?", message: "Are you sure?", onConfirm: deleteItem })',
'AlertDialog.controller': 'const alert = AlertDialog({ title: \"Delete file?\", message: \"Undone?\" });\nalert.open();\nalert.update({ content: Text({ text: \"Nuevo cuerpo\" }) });\nalert.setLoading(true, \"Guardando…\");\nalert.destroy();',
'AlertDialog.full': '''AlertDialog({
    title: "Confirm deletion",
    message: "This action cannot be undone.",
    confirmText: "Delete",
    cancelText: "Keep",
    onConfirm: () => console.log("delete"),
    onCancel: () => console.log("cancelled"),
    variant: "danger",
    showCancel: true,
    width: 360,
    borderRadius: 28,
    onClose: () => console.log("close")
})''',

'SnackBar.basic': 'SnackBar({ message: "Hello" })',
'SnackBar.normal': 'SnackBar({ message: "Item saved", type: "success", duration: 2000 })',
'SnackBar.full': '''SnackBar({
    message: "Network error",
    action: { label: "Retry", onPress: () => retry() },
    duration: 5000,
    type: "error",
    position: "top",
    backgroundColor: "#ff4444",
    textColor: "#fff",
    actionColor: "#ffcc00",
    dismissible: true,
    borderRadius: 12,
    padding: "14px 20px",
    margin: 20,
    elevation: 4,
    onShow: () => console.log("snackbar shown"),
    onClose: () => console.log("closed")
})''',

'Tooltip.basic': 'Tooltip({ text: "Help", child: Icon({ name: "help" }) })',
'Tooltip.normal': 'Tooltip({ text: "Save document", position: "top", child: Button({ icon: "save" }) })',
'Tooltip.full': '''Tooltip({
    text: "Advanced settings",
    child: Icon({ name: "settings", size: 28 }),
    position: "right",
    delay: 500,
    bgColor: colors.gray800,
    textColor: "#fff",
    fontSize: 12,
    padding: "8px 12px",
    borderRadius: 8,
    offset: 12,
    showArrow: true,
    maxWidth: 200,
    textAlign: "center",
    animationDuration: 200,
    arrowSize: 6,
    shadow: "0 2px 8px rgba(0,0,0,0.2)",
    disabled: false
})''',

'Menu.customTrigger': '''Menu({
    label: "Row actions",
    trigger: Button({ text: "Actions", variant: "tonal", icon: "tune" }),
    items: [
        { text: "Rename", icon: "edit", onPress: () => console.log("rename") },
        { text: "Delete", icon: "delete", danger: true, onPress: () => console.log("delete") }
    ]
})''',
'Menu.basic': '''Menu({
    items: [
        { text: "Rename", icon: "edit", onPress: () => console.log("rename") },
        { text: "Delete", icon: "delete", danger: true, onPress: () => console.log("delete") }
    ]
})''',
'ContextMenu.basic': '''ContextMenu({
    child: Text({ text: "Click derecho aquí" }),
    items: [{ label: "Copiar" }, { label: "Pegar" }]
})''',
'ContextMenu.normal': '''ContextMenu({
    child: Card({ padding: 16, child: Text({ text: "Pedido #42" }) }),
    items: [
        { label: "Abrir", icon: "open_in_new", onPress: () => console.log("open") },
        { label: "Archivar", icon: "archive", onPress: () => console.log("archive") }
    ]
})''',
'ContextMenu.full': '''const row = ContextMenu({
    child: ListTile({ title: "Informe.pdf", subtitle: "2.4 MB" }),
    width: 240,
    items: [
        { label: "Descargar", icon: "download", onPress: () => console.log("download") },
        { label: "Renombrar", icon: "edit", onPress: () => console.log("rename") },
        { label: "Eliminar", icon: "delete", danger: true, onPress: () => console.log("delete") }
    ]
});
row.open(120, 80);''',
'Popover.basic': '''Popover({
    child: Button({ text: "Filtros" }),
    content: Text({ text: "Nada que filtrar todavía." })
})''',
'Popover.normal': '''Popover({
    child: Button({ text: "Perfil" }),
    placement: "bottom",
    content: Column({ gap: 8, children: [Text({ text: "Ana Torres" }), Button({ text: "Salir" })] })
})''',
'Popover.full': '''const pop = Popover({
    child: Icon({ name: "tune", size: 24, onPress: () => pop.toggle() }),
    placement: "right",
    width: 260,
    onOpenChange: (open) => console.log("open", open),
    content: Column({
        gap: 12,
        children: [
            Text({ text: "Filtros", weight: 600 }),
            Checkbox({ label: "Solo activos" }),
            Button({ text: "Aplicar", onPress: () => pop.close() })
        ]
    })
});''',
'Menu.normal': '''Menu({
    label: "Project actions",
    items: [
        { text: "New conversation", icon: "add", onPress: () => console.log("new") },
        { text: "Rename project", icon: "edit", onPress: () => console.log("rename") },
        { text: "Delete project", icon: "delete", danger: true, onPress: () => console.log("delete") }
    ],
    align: "end",
    width: 220
})''',
'Menu.full': '''Menu({
    label: "Conversation actions",
    items: [
        { text: "Copy link", icon: "link", onPress: () => console.log("copy") },
        { text: "Rename", icon: "edit", onPress: () => console.log("rename") },
        { text: "Archive", icon: "archive", disabled: true },
        { text: "Delete", icon: "delete", danger: true, onPress: () => console.log("delete") }
    ],
    icon: "more_vert",
    size: 40,
    width: 220,
    align: "start",
    portal: true,
    bgColor: colors.surface,
    borderRadius: 8,
    disabled: false
})''',

'Scaffold.basic': 'Scaffold({ body: Text({ text: "Hello" }) })',
'Scaffold.normal': '''Scaffold({
    appBar: AppBar({ title: "Home" }),
    body: Column({ children: [Text({ text: "Home" })] }),
    drawer: Drawer({ body: [DrawerItem({ label: "Home", route: "/" })] })
})''',
'Scaffold.full': '''Scaffold({
    appBar: AppBar({ title: "Dashboard", actions: [Icon({ name: "search" }), Icon({ name: "more_vert" })] }),
    body: Column({ children: [Text({ text: "Dashboard" })] }),
    bottomBar: BottomBar({ items: [{ icon: "home", label: "Home", route: "/" }, { icon: "person", label: "Profile", route: "/profile" }] }),
    drawer: Drawer({ header: Text({ text: "Menu" }), body: [DrawerItem({ label: "Home", route: "/" }), DrawerItem({ label: "Settings", route: "/settings" })] }),
    fab: FloatingActionButton({ icon: "add", onPress: () => console.log("add") }),
    leftNavBar: CollapsibleSideBar({ children: Column({ children: [Text({ text: "Menu" })] }) }),
    rightNavBar: null,
    routes: { "/": () => Text({ text: "Home" }), "/profile": () => Text({ text: "Profile" }), "/settings": () => Text({ text: "Settings" }) },
    backgroundColor: colors.background,
    closeDrawerOnNavigate: false,
    forceMobile: false,
    forceDesktop: false
})''',


'AppBar.basic': 'AppBar({ title: "Title" })',
'AppBar.normal': 'AppBar({ title: "Settings", showBackButton: true, onBackPress: () => goBack() })',
'AppBar.full': '''AppBar({
    title: "Profile",
    leading: Icon({ name: "menu", onPress: () => openDrawer() }),
    actions: [Icon({ name: "search" }), Icon({ name: "notifications" }), Avatar({ size: 32, name: "User" })],
    backgroundColor: colors.primary,
    gradient: "linear-gradient(90deg, #6366f1, #8b5cf6)",
    titleColor: "#fff",
    elevation: 4,
    centerTitle: true,
    showBackButton: true,
    backButtonRoute: "/home",
    onBackPress: () => console.log("back"),
    sticky: true,
    hideOnScroll: true,
    scrollThreshold: 50,
    padding: { horizontal: 16, vertical: 8 },
    borderRadius: 0
})''',

'Drawer.basic': 'Drawer({ header: Text({ text: "Menu" }), body: [DrawerItem({ label: "Home" })] })',
'Drawer.normal': 'Drawer({ header: Avatar({ name: "User" }), body: [DrawerItem({ label: "Home", route: "/" }), DrawerItem({ label: "About", route: "/about" })] })',
'Drawer.full': '''Drawer({
    header: Column({ children: [Avatar({ size: 80, name: "John Doe" }), Text({ text: "john@example.com" })] }),
    body: [
        DrawerItem({ icon: "home", label: "Home", route: "/", selectedColor: colors.primary }),
        DrawerItem({ icon: "settings", label: "Settings", route: "/settings" }),
        DrawerItem({ icon: "logout", label: "Logout", onPress: () => console.log("logout") })
    ],
    footer: Text({ text: "v1.0.0", size: 12, color: colors.textSecondary }),
    position: "left",
    width: 300,
    onClose: () => console.log("closed"),
    onOpen: () => console.log("opened"),
    blur: true,
    blurIntensity: 8,
    bgColor: colors.surface,
    elevation: 8,
    closeOnOverlayClick: true,
    closeOnEsc: true,
    borderRadius: 28,
    margin: 16
})''',

'BottomBar.basic': 'BottomBar({ items: [{ icon: "home" }, { icon: "person" }] })',
'BottomBar.normal': 'BottomBar({ items: [{ icon: "home", label: "Home", route: "/" }, { icon: "search", label: "Search", route: "/search" }], useRouter: true })',
'BottomBar.full': '''BottomBar({
    items: [
        { icon: "home", label: "Home", route: "/", onPress: () => analytics.track("home") },
        { icon: "favorite", label: "Favorites", route: "/favorites", badge: 3 },
        { icon: "person", label: "Profile", route: "/profile" }
    ],
    currentIndex: 0,
    onTabChange: (index) => console.log("tab", index),
    backgroundColor: colors.surface,
    selectedColor: colors.primary,
    unselectedColor: colors.textSecondary,
    showLabels: true,
    iconSize: 24,
    height: 65,
    elevation: 8,
    indicator: true,
    safeArea: true,
    useRouter: true
})''',

'Tabs.basic': 'Tabs({ tabs: ["Tab1", "Tab2"], children: [Text({ text: "Content1" }), Text({ text: "Content2" })] })',
'Tabs.normal': '''Tabs({
    tabs: [{ label: "Details", icon: "info" }, { label: "Reviews", icon: "comment" }],
    children: [Text({ text: "Details" }), Text({ text: "Reviews" })],
    activeIndex: 0,
    onChange: (idx) => console.log(idx)
})''',
'Tabs.full': '''Tabs({
    tabs: ["Overview", "Technical", "Support"],
    children: [Text({ text: "Overview" }), Text({ text: "Technical" }), Text({ text: "Support" })],
    activeIndex: currentTab,
    onChange: (idx) => console.log(idx),
    variant: "slider",
    size: "large",
    color: colors.primary,
    textColor: colors.text,
    activeTextColor: "#fff",
    bgColor: colors.gray100,
    buttonColor: colors.primary,
    fullWidth: true,
    showDivider: true,
    dividerColor: colors.border,
    showIcon: true,
    iconPosition: "top",
    iconSize: 20,
    badges: [5, 0, 12],
    alignment: "center"
})''',

'CollapsibleSideBar.basic': 'CollapsibleSideBar({ children: Text({ text: "Menu" }) })',
'CollapsibleSideBar.rail': '''CollapsibleSideBar({
    pinned: true,
    onPinChange: (pinned) => console.log(pinned),
    widthMedium: 180,
    onExpansionChange: (level) => console.log(level),
    railGroups: [
        { items: [Icon({ name: "light_mode" }), Icon({ name: "dark_mode" })], position: "top" },
        { items: [Icon({ name: "home" }), Icon({ name: "search" })], label: "Pages" }
    ],
    railPosition: "center",
    railGap: 12,
    railBgColor: colors.surface,
    collapsedHeader: Icon({ name: "menu" }),
    keepContentWhenCollapsed: true,
    children: Text({ text: "Menu" })
})''',
'CollapsibleSideBar.normal': 'CollapsibleSideBar({ expanded: true, children: Column({ children: [DrawerItem({ label: "Home" }), DrawerItem({ label: "Settings" })] }) })',
'CollapsibleSideBar.full': '''CollapsibleSideBar({
    expanded: isSidebarOpen,
    widthExpanded: 280,
    widthCollapsed: 70,
    iconSize: 28,
    onToggle: (exp) => console.log(exp),
    bgColor: colors.surface,
    borderRight: "1px solid #e2e8f0",
    showTooltip: true,
    tooltipDelay: 300,
    children: Column({ gap: 16, children: [Text({ text: "Logo" }), Text({ text: "Menu" }), Text({ text: "Footer" })] })
})''',

'DrawerItem.basic': 'DrawerItem({ label: "Home" })',
'DrawerItem.normal': 'DrawerItem({ icon: "home", label: "Home", route: "/home", onPress: () => console.log("navigate") })',
'DrawerItem.full': '''DrawerItem({
    icon: "settings",
    label: "Preferences",
    route: "/settings",
    onPress: () => console.log("settings"),
    onSelect: () => console.log("selected"),
    trailingIcon: "chevron_right",
    hintColor: colors.gray100,
    selectedColor: colors.primary,
    unselectedColor: colors.text,
    iconColor: colors.primary,
    trailingIconColor: colors.textSecondary,
    closeOnPress: true,
    disableTransform: false
})''',

'Router.init': 'initRouter({ "/": HomeScreen, "/user/:id": UserScreen })',
'Router.goTo': 'goTo("/user/123", { from: "home" })',
'Router.goBack': 'goBack()',
'Router.goForward': 'goForward()',
'Router.replace': 'replace("/profile", { from: "login" })',
'Router.getCurrentPath': 'getCurrentPath()',
'Router.getCurrentRoute': 'getCurrentRoute()',
'Router.getCurrentRouteConfig': 'getCurrentRouteConfig()',
'Router.getRoute': 'getRoute("/user/:id")',
'Router.isActive': 'isActive("/home", true)',
'Router.subscribe': 'subscribe((route, params, query) => console.log(route, params))',
'Router.buildUrl': 'buildUrl("/user/:id", { id: 123 }, { page: 2 })',
'Router.clearRouter': 'clearRouter()',
'Router.registerRoute': 'registerRoute("/projects/:id", ProjectScreen)',
'Router.unregisterRoute': 'unregisterRoute("/projects/:id")',
'Router.getRoutes': 'getRoutes()',
'Router.useParams': 'const { id } = useParams()',
'Router.useQueryParams': 'const { page } = useQueryParams()',
'Router.openDrawer': 'openDrawer()',
'Router.closeDrawer': 'closeDrawer()',
'Router.toggleDrawer': 'toggleDrawer()',
'Router.destroyDrawer': 'destroyDrawer()',

'ListView.basic': 'ListView({ data: ["A", "B"], renderItem: (item) => Text({ text: item }) })',
'SwipeToDismiss.basic': 'SwipeToDismiss({ child: ListTile({ title: "Mensaje 1" }) })',
'SwipeToDismiss.normal': 'SwipeToDismiss({ child: ListTile({ title: "Descarga", subtitle: "video.mp4" }), onDismiss: () => console.log("discarded") })',
'SwipeToDismiss.full': 'SwipeToDismiss({ width: 320, direction: "right", threshold: 0.3, background: Container({ padding: 16, bgColor: colors.danger, child: Icon({ name: "delete", color: colors.onPrimary }) }), onDismiss: () => SnackBar({ message: "Descartado", action: "Deshacer" }), child: ListTile({ title: "Pedido #42", subtitle: "En preparación" }) })',
'ListView.normal': 'const users = [{ name: "Ada" }, { name: "Linus" }];\nListView({ data: users, renderItem: (user) => ListTile({ title: user.name }), itemSize: 70, onVisibleRangeChange: (range) => console.log(range) })',
'ListView.full': '''const products = [{ name: "Keyboard" }, { name: "Mouse" }];
const isLoading = false;
const hasMore = true;

ListView({
    data: products,
    renderItem: (item, idx) => Card({ child: Text({ text: item.name }) }),
    height: 500,
    width: "100%",
    itemSize: 120,
    gap: 8,
    orientation: "vertical",
    onEndReached: () => console.log("load more"),
    onEndReachedThreshold: 0.3,
    onRefresh: (done) => { console.log("refresh"); done(); },
    refreshing: isLoading,
    ListHeaderComponent: () => Text({ text: "Top Products" }),
    ListFooterComponent: () => (hasMore ? ProgressBar({ indeterminate: true }) : null),
    ListEmptyComponent: () => Text({ text: "No products" }),
    showsScrollIndicator: true,
    bufferSize: 10,
    expand: true
})''',

'GridView.basic': 'GridView({ data: ["A", "B"], renderItem: (item) => Text({ text: item }), columns: 2 })',
'GridView.cells': '''const tiles = ["Inbox", "Files", "Teams", "Notes"].map((label) =>
    Card({ child: Text({ text: label }) })
);

// The cells are already widgets, so there is nothing to render them from: `children`
// is the same contract as `data` + `renderItem` read from the other end.
GridView({ children: tiles, columns: 2, spacing: 12, itemHeight: 96 })''',
'GridView.normal': 'const images = ["/a.png", "/b.png", "/c.png"];\nGridView({ data: images, renderItem: (img) => Image({ src: img }), columns: 3, spacing: 8, gridAutoRows: 120 })',
'GridView.full': '''const gallery = [{ url: "/a.png" }, { url: "/b.png" }];

GridView({
    data: gallery,
    renderItem: (item) => Card({ child: Image({ src: item.url, fit: "cover" }) }),
    columns: 4,
    spacing: 12,
    itemHeight: 180
})''',

'BlurContainer.basic': 'BlurContainer({ bgBlur: 8, bgImage: "/hero.jpg", borderRadius: 16, child: Text({ text: "Sharp over a blurred photo" }) })',
'BlurContainer.frosted': 'BlurContainer({ backdropBlur: 12, borderRadius: 16, child: Text({ text: "Frosted glass, no image needed" }) })',
'ButtonGroup.basic': 'ButtonGroup({ items: [{ value: "day", label: "Day" }, { value: "week", label: "Week" }], value: "week" })',
'ButtonGroup.multiple': 'ButtonGroup({ multiple: true, value: ["bold"], items: [{ value: "bold", label: "Bold" }, { value: "italic", label: "Italic" }], onChange: (values) => console.log(values) })',
'ButtonGroup.selectedIcon': 'ButtonGroup({ value: "mid", showSelectedIcon: true, items: [{ value: "a", label: "A", icon: "edit" }, { value: "mid", label: "Mid", icon: "edit", selectedIcon: "check" }, { value: "c", label: "C", icon: "star" }] })',
'ImplicitAnimation.opacityScale': 'Container({ opacity: 0.2, scale: "1", animateOpacity: { duration: 260, curve: "easeOut" }, animateScale: { duration: 260, curve: "easeOut" }, child: Text({ text: "Implicit" }) })',
'ImplicitAnimation.motion': 'Container({ rotate: "0rad", offset: [0, 0], left: 0, top: 0, width: 100, height: 100, animateRotation: 400, animateOffset: 400, animatePosition: 400, animateSize: 400 })',
'JoinedGroup.basic': '''JoinedGroup({
    joined: true,
    grow: false,
    outerRadius: 32,
    seamRadius: 16,
    children: [Button({ text: "One" }), Button({ text: "Two" })]
})''',
'ThemeSystem.basic': 'ThemeSystem({})',

'DataTable.basic': 'DataTable({ columns: ["Name", "Age"], rows: [{ Name: "John", Age: 30 }] })',
'DataTable.normal': 'const users = [{ id: 1, name: "Ada" }, { id: 2, name: "Linus" }];\nDataTable({ columns: [{ key: "id", label: "ID" }, { key: "name", label: "Name" }], rows: users, onRowClick: (row) => console.log(row) })',
'DataTable.states': 'DataTable({ columns: ["Name", "Role"], rows: [], loading: false, emptyText: "Todavía no hay usuarios", selectable: true, selectedRows: [], onSelectionChange: (indices) => console.log(indices) })',
'DataTable.full': '''const userList = [{ id: 1, name: "Ada", status: "open" }];

DataTable({
    columns: [
        { key: "id", label: "#", align: "center" },
        { key: "name", label: "Name", format: (val) => val.toUpperCase() },
        { key: "status", label: "Status", align: "center" }
    ],
    rows: userList,
    striped: true,
    hoverable: true,
    bordered: true,
    onRowClick: (row) => console.log(row),
    headerBgColor: colors.gray100,
    headerTextColor: colors.text,
    headerFontWeight: "bold",
    headerFontSize: 14,
    rowBgColor: "transparent",
    rowTextColor: colors.text,
    rowFontSize: 13,
    stripedRowBgColor: colors.gray50,
    hoverRowBgColor: `${colors.primary}10`,
    borderColor: colors.border,
    borderWidth: 1,
    cellPadding: "8px 12px",
    headerCellPadding: "12px"
})''',

'Canvas.basic': 'Canvas({ width: 300, height: 150 })',
'Canvas.normal': 'Canvas({ width: "100%", height: 180, bufferWidth: 600, bufferHeight: 360 })',
'Canvas.sharp': 'Canvas({ width: 320, height: 180, pixelRatio: "auto", autoResize: true, onResize: (box) => console.log(box) })',
'Canvas.full': '''Canvas({
    width: "100%",
    height: 200,
    bufferWidth: 800,
    bufferHeight: 400,
    borderRadius: 16,
    ref: (canvas) => {
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#6366f1";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    },
})''',

'Chart.basic': 'Chart({ type: "line", data: [10, 20, 30] })',
'Chart.scatter': 'Chart({ type: "scatter", data: [4, 9, 6, 12, 8], labels: ["Ene", "Feb", "Mar", "Abr", "May"], onPointClick: (point) => console.log(point.label, point.value) })',
'Chart.step': 'Chart({ type: "step", data: [4, 9, 6, 12, 8], labels: ["Ene", "Feb", "Mar", "Abr", "May"], smooth: false })',
'Chart.series': '''const series = Chart({
    type: "line",
    labels: ["Mon", "Tue", "Wed"],
    series: [
        { data: [10, 20, 30], label: "Placed" },
        { data: [5, 8, 12], type: "bar", label: "Delivered" }
    ],
    showLegend: true,
    onPointHover: (point) => console.log(point?.seriesLabel, point?.value),
    emptyText: "No data yet"
});''',
'Chart.normal': 'Chart({ type: "bar", data: sales, labels: ["Jan", "Feb", "Mar"], barColor: colors.primary })',
'Chart.full': '''Chart({
    type: "area",
    data: [5, 15, 25, 20, 30, 45],
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    width: "100%",
    height: 300,
    bgColor: colors.surface,
    padding: { top: 20, right: 40, bottom: 40, left: 50 },
    lineColor: colors.primary,
    areaColor: `${colors.primary}40`,
    smooth: true,
    areaGradient: true,
    areaGradientColors: ["#6366f1", "transparent"],
    axisColor: colors.border,
    textColor: colors.textSecondary,
    yAxisColor: colors.primary,
    showGrid: true,
    showLabels: true,
    showValues: false,
    borderRadius: 12
,
    series: [
        { data: [12, 19, 7, 15], color: colors.primary, type: "area", label: "Placed" },
        { data: [8, 12, 5, 9], color: colors.secondary, type: "line", label: "Delivered" }
    ]
})''',

'QRCode.basic': 'QRCode({ value: "https://flet-box.dev" })',
'QRCode.normal': 'QRCode({ value: userId, size: 200, fgColor: "#000", bgColor: "#fff" })',
'QRCode.full': '''QRCode({
    value: JSON.stringify({ id: 123, token: "abc" }),
    size: 300,
    bgColor: "#ffffff",
    fgColor: "#1a1a2e",
    errorCorrection: "H",
    margin: 8,
    onPress: () => console.log("qr clicked")
})''',

'Maps.basic': 'Maps({ center: [40.4168, -3.7038], zoom: 12 })',
'Maps.normal': '''const stops = [
    { id: "sol", position: [40.4168, -3.7038], label: "Sol" },
    { id: "chueca", position: [40.4308, -3.693], label: "Chueca" }
];
Maps({
    center: [40.4168, -3.7038],
    zoom: 13,
    height: 420,
    borderRadius: 12,
    markerColor: colors.primary,
    markers: stops,
    onMarkerClick: (marker) => console.log(marker.label)
})''',
'Maps.full': '''const stops = [
    { id: "sol", position: [40.4168, -3.7038], label: "Sol" },
    { id: "chueca", position: [40.4308, -3.693], label: "Chueca" }
];
const route = [
    [40.4168, -3.7038],
    [40.424, -3.698],
    [40.4308, -3.693]
];
const breadcrumbs = [];
const map = Maps({
    center: [40.4168, -3.7038],
    zoom: 14,
    minZoom: 5,
    maxZoom: 18,
    width: "100%",
    height: 480,
    tileUrl: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "© OpenStreetMap contributors",
    showAttribution: true,
    showZoomControl: true,
    interactive: true,
    scrollZoom: true,
    doubleClickZoom: true,
    showUserLocation: false,
    followUser: false,
    markerColor: colors.primary,
    markers: stops,
    polylineColor: colors.primary,
    polylines: [
        { id: "route", points: route, color: colors.primary, width: 5 },
        { id: "track", points: breadcrumbs, dashed: true, opacity: 0.7 }
    ],
    onMapClick: (point) => console.log(point.lat, point.lng),
    onMarkerClick: (marker) => console.log(marker.label),
    onMoveEnd: (view) => console.log(view.zoom),
    onUserUpdate: (fix) => breadcrumbs.push([fix.lat, fix.lng])
});
map.fitBounds(route);
map.addMarker({ position: [40.42, -3.7], label: "Dropped" });
map.addPolyline({ id: "leg", points: [[40.42, -3.7], [40.4308, -3.693]] });
map.setCenter([40.45, -3.8], 12);
map.locate({ setCenter: false });
map.setFollowUser(true);''',

'CodeViewer.basic': 'CodeViewer({ code: "console.log(\'hello\')" })',
'CodeViewer.normal': 'const jsCode = "const a = 1;\\nconsole.log(a);";\nCodeViewer({ code: jsCode, title: "app.js", language: "javascript", showLineNumbers: true })',
'CodeViewer.full': '''CodeViewer({
    code: `function hello() { return "world"; }`,
    title: "example.js",
    maxHeight: 400,
    fontSize: 12,
    backgroundColor: colors.gray100,
    padding: 16,
    borderRadius: 12,
    showHeader: true,
    showLineNumbers: true,
    startingLineNumber: 1,
    lineNumberWidth: 40,
    lineNumberColor: colors.secondary
})''',

'CodeEditor.basic': 'CodeEditor({ value: "const answer = 42;" })',
'CodeEditor.normal': '''CodeEditor({
    value: "function sum(a, b) {\\n  return a + b;\\n}",
    label: "editing app.js",
    height: 320,
    onChange: (code) => console.log(code)
})''',
'CodeEditor.full': '''CodeEditor({
    value: `const users = [{ id: 1, name: "Ada" }];`,
    label: "users.js",
    height: 420,
    minHeight: 240,
    fontSize: 14,
    indentSize: 4,
    lineNumbers: true,
    startingLineNumber: 1,
    lineNumberWidth: 44,
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.surface,
    color: colors.text,
    showSnippets: true,
    autoCompletePairs: true,
    syntaxHighlight: true,
    formatOnSave: false,
    pressEffect: true,
    alignContent: "flex-start",
    onChange: (code) => console.log("changed", code),
    onSave: (code) => console.log("saved", code),
    onRestore: () => console.log("restored")
})''',

'Video.basic': 'Video({ src: "video.mp4" })',
'Video.normal': 'Video({ src: "https://example.com/movie.mp4", controls: true, autoplay: false, width: "100%", height: 360 })',
'Video.captions': 'Video({ src: "movie.mp4", controls: true, captions: [{ src: "subs.es.vtt", lang: "es", label: "Español", default: true }, { src: "subs.en.vtt", lang: "en", label: "English" }] })',
'Video.full': '''Video({
    src: "https://example.com/stream.m3u8",
    width: "100%",
    height: "auto",
    autoplay: true,
    controls: true,
    loop: false,
    muted: false,
    poster: "thumbnail.jpg",
    onPlay: () => console.log("play"),
    onPause: () => console.log("pause"),
    onEnd: () => console.log("end"),
    onTimeUpdate: (sec, dur, percent) => console.log(percent),
    ref: (video) => playerRef = video
})''',

'Audio.basic': 'Audio({ src: "song.mp3" })',
'Lottie.basic': 'Lottie({ src: "animation.json", width: 200, height: 200, loop: true, autoplay: true })',
'KeyboardListener.basic': 'KeyboardListener({ onKeyDown: (e) => console.log(e.label), content: Text({ text: "Press an arrow key" }) })',
'KeyboardListener.autofocus': 'const listener = KeyboardListener({ autofocus: true, onKeyDown: (e) => console.log(e.label), content: Text({ text: "Use the arrow keys" }) });\nlistener.focus();',
'KeyboardListener.held': 'const held = new Set();\nconst listener = KeyboardListener({ onKeyDown: (e) => held.add(e.label), onKeyUp: (e) => held.delete(e.label), content: Text({ text: "Hold a key" }) });',
'KeyboardListener.repeat': 'const listener = KeyboardListener({ autofocus: true, onKeyDown: (e) => console.log("press", e.key), onKeyRepeat: (e) => console.log("repeat", e.label), onKeyUp: (e) => console.log("up", e.code), content: Text({ text: "Hold Space" }) });',
'GestureDetector.basic': 'GestureDetector({ child: Text({ text: "Drag me" }), onPan: (d) => console.log(d.dx, d.dy), onSwipe: (d) => console.log(d.direction) })',
'IconButton.basic': 'IconButton({ icon: "save", label: "Save", onPress: () => console.log("saved") })',
'InteractiveViewer.basic': 'InteractiveViewer({ child: Image({ src: "photo.jpg" }), height: 320 })',
'BarcodeScanner.basic': 'BarcodeScanner({ onScan: (value, format) => console.log(value, format), height: 240 })',
'BarcodeScanner.scanImage': 'const scanner = BarcodeScanner({ onScan: (value, format) => console.log(value, format) });\nconst result = await scanner.scanImage(file);\nconsole.log(result.value);',
'Camera.basic': 'Camera({ height: 320, mirrored: false })',
'AccordionGroup.basic': 'AccordionGroup({ panels: [{ title: "One", children: Text({ text: "1" }) }, { title: "Two", children: Text({ text: "2" }) }] })',
'MenuBar.basic': 'MenuBar({ menus: [{ label: "File", items: [{ text: "Open" }] }, { label: "Edit", items: [{ text: "Copy" }] }] })\n\n// One menu can take words too:\nMenu({ label: "Actions", triggerText: "Actions", items: [{ text: "Open" }] })',
'ReorderableList.basic': 'ReorderableList({ items: ["a", "b"], renderItem: (item) => Text({ text: item }), onReorder: (from, to) => console.log(from, to) })',
'Audio.normal': 'Audio({ src: "https://example.com/audio.mp3", controls: true, volume: 0.8 })',
'Audio.full': '''Audio({
    src: "podcast.mp3",
    autoplay: false,
    controls: true,
    loop: false,
    muted: false,
    volume: 0.9,
    onPlay: () => console.log("play"),
    onPause: () => console.log("pause"),
    onEnd: () => console.log("next episode"),
    onTimeUpdate: (current, duration, percent) => console.log(percent),
    onProgress: (percent) => console.log(percent),
    onLoad: (duration) => console.log(duration),
    ref: (audio) => audioRef = audio
})''',

'Carousel.basic': 'Carousel({ items: [Image({ src: "1.jpg" }), Image({ src: "2.jpg" })] })',
'Carousel.normal': 'Carousel({ items: slides, autoPlay: true, interval: 4000, height: 250, showDots: true })',
'Carousel.full': '''Carousel({
    items: [
        { src: "slide1.jpg", caption: "First" },
        { src: "slide2.jpg", caption: "Second" }
    ],
    autoPlay: true,
    interval: 5000,
    showArrows: true,
    showDots: true,
    infinite: true,
    height: 400,
    width: "100%",
    borderRadius: 16,
    dotColor: colors.gray400,
    dotActiveColor: colors.primary,
    dotSize: 8,
    dotActiveSize: 24,
    buttonBgColor: "rgba(0,0,0,0.5)",
    buttonIconColor: "#fff",
    buttonSize: 40,
    buttonIconSize: 24,
    onIndexChange: (idx) => console.log(idx)
})''',

'AnimatedBox.basic': 'AnimatedBox({ animations: [{ effect: "scale", from: 1, to: 1.2 }], child: Text({ text: "Animate" }) })',
'AnimatedSwitcher.basic': 'AnimatedSwitcher({ content: Text({ text: "3 resultados" }) })',
'AnimatedSwitcher.normal': 'const switcher = AnimatedSwitcher({ duration: 260, content: Text({ text: "Cargando…" }) });\nswitcher.switchTo(Text({ text: "Listo" }));',
'AnimatedSwitcher.transition': 'const switcher = AnimatedSwitcher({ content: Text({ text: "A" }), transition: "scale", duration: 200, reverseDuration: 320, switchOutCurve: "easeIn", switchInCurve: "easeOut" });\nswitcher.switchTo(Text({ text: "B" }));',
'AnimatedSwitcher.full': 'const panel = AnimatedSwitcher({ content: Card({ padding: 16, child: Text({ text: "Día" }) }) });\nconst pick = (name) => panel.switchTo(Card({ padding: 16, child: Text({ text: name }) }));',
'Marquee.basic': 'Marquee({ child: Text({ text: "Envío gratis a partir de 30 €" }) })',
'Marquee.normal': 'Marquee({ child: Text({ text: "Song name — Artist" }), speed: 40 })',
'Marquee.full': 'Marquee({ child: Row({ gap: 8, children: [Icon({ name: "bolt", size: 16 }), Text({ text: "Oferta del día" })] }), speed: 80, direction: "right", gap: 32, pauseOnHover: true })',
'AnimatedBox.normal': 'AnimatedBox({ animations: [{ effect: "opacity", from: 0, to: 1, duration: 500 }], child: Card({ child: Text({ text: "Fade in" }) }) })',
'AnimatedBox.full': '''AnimatedBox({
    animations: [
        { effect: "scale", from: 0.8, to: 1, duration: 400 },
        { effect: "rotate", from: -10, to: 0, duration: 400 },
        { effect: "backgroundColor", from: "#ff0000", to: "#00ff00", duration: 800, reverse: true, loop: true }
    ],
    timing: "ease-out",
    delay: "0.2s",
    fillMode: "forwards",
    child: Button({ text: "Wobbly Button" })
})''',

'AnimatedText.basic': 'AnimatedText({ child: Text({ text: "Hello" }), animations: [{ effect: "scale", from: 1, to: 1.5 }] })',
'AnimatedText.normal': 'AnimatedText({ child: Text({ text: "Welcome", size: 24 }), animations: [{ effect: "translateY", from: 20, to: 0, duration: 300 }], delayBetween: 0.05 })',
'AnimatedText.full': '''AnimatedText({
    child: Text({ text: "FletBox", size: 48, weight: "bold", color: colors.primary }),
    animations: [
        { effect: "opacity", from: 0, to: 1, duration: 200 },
        { effect: "rotateY", from: 90, to: 0, duration: 600 }
    ],
    sameTime: false,
    delayBetween: 0.08,
    orientation: "row"
})''',

'ParallaxBox.basic': 'ParallaxBox({ child: Image({ src: "bg.jpg" }) })',
'ParallaxBox.normal': 'ParallaxBox({ child: Card({ child: Text({ text: "Scroll me" }) }), type: "scroll", speed: 0.3 })',
'ParallaxBox.full': '''ParallaxBox({
    child: Column({ children: [Image({ src: "hero.jpg", height: 300 }), Text({ text: "Content" })] }),
    type: "mouse",
    speed: 0.6,
    direction: "both",
    maxOffset: 80,
    reverse: false,
    disabled: false,
    onParallaxMove: ({ x, y }) => console.log(x, y),
    duration: 400,
    easing: "cubic-bezier(0.2, 0.9, 0.4, 1.1)"
})''',

    'animate.fadeOut': 'fadeOut(widget, 300)',
    'animate.fadeIn': 'fadeIn(widget, 300)',
    'animate.pulse': 'pulse(widget, 500)',
    'animate.custom': 'animate(widget, "width", 100, 200, 500, "easeOut")',

    # Helpers live in the attributes dictionary (one snippet per prefix, so the
    # editor never has to pick between two files). Only triggers that dictionary
    # does not offer belong here.
    'random.name': 'random.fullName()',
    'dimensions': 'dimensions.width',
    'createApp': 'const app = createApp(routes, { rootId: "root" })',
    'customWidget.basic': '''const Card = ({ title }) => Container({
    padding: 16,
    child: Text({ text: title })
})''',
    'customWidget.props': '''const Field = ({ label, onPress }) => Row({
    gap: 8,
    children: [Text({ text: label }), Button({ text: "Edit", onPress })]
})''',
    'customWidget.stateful': '''const Counter = () => {
    const [count, setCount] = useState("counter", 0);
    return Column({
        gap: 12,
        children: [
            Text({ text: `Count: ${count}` }),
            Button({ text: "Add one", onPress: () => setCount((previous) => previous + 1) })
        ]
    })
}''',
    'state.get': 'getState("counter")',
    'httpRequest': 'const res = await httpRequest("POST", "/api/users", { body: { name: "John" } })',
    'useTheme': 'const { colors, toggleTheme } = useTheme()',
    'ThemeProvider.basic': 'ThemeProvider({ theme: "dark", children: App() })',
    'ThemeProvider.normal': 'ThemeProvider({ theme: "light", children: Text({ text: "Hello" }) })',
    'ThemeProvider.full': '''ThemeProvider({
    theme: "dark",
    children: Container({
        child: Button({ text: "Toggle", onPress: () => toggleTheme() })
    })
})''',

'NavigationRail.basic': 'NavigationRail({ items: [{ icon: "home", label: "Home" }, { icon: "settings", label: "Settings" }] })',
'NavigationRail.normal': 'NavigationRail({ items: [{ icon: "home_work", label: "Homes", badge: 4 }, { icon: "payments", label: "Money" }], selectedIndex: 1, onSelect: (i) => console.log(i) })',
'NavigationRail.full': '''NavigationRail({
    items: [
        { icon: "space_dashboard", label: "Overview" },
        { icon: "home_work", label: "Homes", badge: 4 },
        { icon: "groups", label: "Tenants" },
        { icon: "payments", label: "Money", badge: "2k" },
        { icon: "build", label: "Maintenance", disabled: true },
        { icon: "settings", label: "Settings" }
    ],
    selectedIndex: 1,
    onSelect: (index, item) => console.log(index, item.label),
    extended: true,
    label: "Main sections",
    width: 240,
    header: Text({ text: "Myrtel", weight: 700 }),
    footer: Text({ text: "v1.0", size: 11 }),
    activeColor: colors.primary,
    activeBgColor: colors.primaryBg
})''',

'KanbanBoard.basic': 'KanbanBoard({ columns: [{ id: "todo", title: "To do", items: [{ title: "Fix the tap" }] }, { id: "done", title: "Done", items: [] }] })',
'KanbanBoard.normal': 'KanbanBoard({ columns: [{ id: "in", title: "Order in", items: [{ title: "#1042" }] }, { id: "out", title: "Delivered", items: [] }], renderItem: (item) => Text({ text: item.title }), onMove: (item, from, to) => console.log(item, from, to) })',
'KanbanBoard.full': '''KanbanBoard({
    columns: [
        { id: "in", title: "Order in", items: [{ id: 1, title: "#1042", home: "Casa Aurora" }] },
        { id: "pack", title: "Packing", items: [{ id: 2, title: "#1043", home: "Villa Verde" }] },
        { id: "done", title: "Delivered", items: [] }
    ],
    label: "Order management",
    columnWidth: 240,
    gap: 10,
    renderItem: (item) => Column({
        gap: 2,
        children: [
            Text({ text: item.title, size: 13, weight: 700 }),
            Text({ text: item.home, size: 11, color: colors.textSecondary })
        ]
    }),
    onMove: (item, from, to) => console.log("moved", item.title, from, "->", to)
})''',

'ThemeToggle.basic': 'ThemeToggle()',
'ThemeToggle.normal': 'ThemeToggle({ size: 44 })',
'ThemeToggle.full': '''Row({
    alignItems: "center",
    gap: 12,
    children: [
        Text({ text: "Dark mode", weight: 600 }),
        ThemeToggle({ size: 40, label: "Dark mode" })
    ]
})''',

'Accordion.basic': 'Accordion({ title: "Section", children: Text({ text: "Content" }) })',
'Accordion.normal': 'Accordion({ title: "Details", children: Text({ text: "Hidden info" }), expanded: false, onToggle: (exp) => console.log(exp) })',
'Accordion.full': '''Accordion({
    title: "Advanced settings",
    children: Column({ children: [Input({ placeholder: "API Key" }), Slider({})] }),
    expanded: true,
    onToggle: (exp) => console.log(exp),
    variant: "contained",
    borderRadius: 16,
    bgColor: colors.surface,
    expandedColor: colors.primary,
    titleColor: colors.text,
    titleSize: 16,
    titleWeight: "600",
    titlePadding: "16px 20px",
    contentPadding: "20px",
    iconCollapsed: "chevron_right",
    iconExpanded: "expand_more",
    iconColor: colors.textSecondary,
    iconSize: 24,
    divider: true,
    disabled: false,
    animate: true,
    animationDuration: 400,
    elevation: 2
})''',

'Stepper.basic': 'Stepper({ steps: [{ label: "Step 1", content: Text({ text: "Content" }) }] })',
'Breadcrumb.basic': 'Breadcrumb({ items: [{ label: "Inicio" }, { label: "Productos" }] })',
'Breadcrumb.normal': 'Breadcrumb({ items: [{ label: "Inicio", onPress: () => goTo("/") }, { label: "Usuarios", onPress: () => goTo("/users") }, { label: "Ana" }] })',
'Breadcrumb.full': 'Breadcrumb({ items: [{ label: "Inicio", onPress: () => goTo("/") }, { label: "Usuarios", onPress: () => goTo("/users") }, { label: "Listas", onPress: () => goTo("/users/lists") }, { label: "Ana", onPress: () => goTo("/users/ana") }, { label: "Perfil" }], maxItems: 4, separator: "chevron_right", ariaLabel: "Estás en" })',
'Stepper.normal': '''Stepper({
    steps: [{ label: "Info", content: Text({ text: "Info" }) }, { label: "Confirm", content: Text({ text: "Confirm" }) }],
    activeStep: 0,
    onStepChange: (idx) => console.log(idx)
})''',
'Stepper.full': '''Stepper({
    steps: [
        { label: "Personal", content: Text({ text: "Personal" }), icon: "person" },
        { label: "Payment", content: Text({ text: "Payment" }), icon: "credit_card" },
        { label: "Done", content: Text({ text: "Done" }), icon: "check_circle" }
    ],
    activeStep: step,
    onStepChange: (idx) => console.log(idx),
    orientation: "horizontal",
    variant: "circles",
    showLabels: true,
    showNavigation: true,
    nextLabel: "Continue",
    backLabel: "Back",
    finishLabel: "Submit",
    onFinish: () => console.log("finish"),
    bgColor: colors.surface,
    borderRadius: 24,
    border: border(1, "solid", colors.border),
    padding: 24,
    width: "100%"
})''',

'ThemePicker.basic': 'ThemePicker({})',
'ColorPicker.basic': 'ColorPicker({ colors: ["#6366f1", "#10b981", "#f59e0b", "#ef4444"] })',
'ColorPicker.normal': 'ColorPicker({ colors: ["#6366f1", "#10b981", "#f59e0b"], value: "#10b981", onChange: (color) => console.log(color) })',
'ColorPicker.full': 'ColorPicker({ columns: 4, swatchSize: 44, ariaLabel: "Color de acento", onChange: (color) => console.log("accent", color) })',
'ThemePicker.normal': 'ThemePicker({ size: 48, showLabels: true, onChange: (id) => console.log("accent:", id) })',
'SettingsScreen.sidebar': '''SettingsScreen({
    sidebarPinned: true,
    onSidebarPinned: (pinned) => console.log(pinned),
    railPosition: "center",
    onRailPosition: (position) => console.log(position),
    railPositions: [{ id: "top", label: "Top" }, { id: "center", label: "Center" }]
})''',
'ThemePicker.full': '''ThemePicker({
    accents: listAccents().filter((a) => ["blue", "teal", "green", "orange"].includes(a.id)),
    size: 48,
    showLabels: true,
    label: "App accent color",
    disabled: false,
    onChange: (id) => console.log(id),
    gap: 12,
    padding: 16,
    bgColor: colors.surface,
    borderRadius: 16
})''',

'Pagination.basic': 'Pagination({ totalItems: 100, onPageChange: (page) => console.log(page) })',
'Pagination.normal': 'Pagination({ totalItems: 500, pageSize: 20, currentPage: 1, onPageChange: setPage, showTotal: true })',
'Pagination.full': '''Pagination({
    totalItems: 1000,
    pageSize: 25,
    currentPage: current,
    onPageChange: (page) => console.log(page),
    showFirstLast: true,
    showPrevNext: true,
    maxButtons: 7,
    variant: "outlined",
    color: colors.primary,
    size: "medium",
    disabled: false,
    showTotal: true,
    label: "Page"
})''',

'TreeView.basic': 'TreeView({ nodes: [{ id: "1", label: "Root" }] })',
'TreeView.normal': 'const treeData = [{ id: "1", label: "src", children: [{ id: "2", label: "index.js" }] }];\nTreeView({ nodes: treeData, onSelect: (node) => console.log(node), selectable: true })',
'TreeView.full': '''TreeView({
    nodes: [
        { id: "1", label: "Documents", icon: "folder", children: [
            { id: "2", label: "resume.pdf", icon: "description" },
            { id: "3", label: "photo.jpg", icon: "image" }
        ]},
        { id: "4", label: "Downloads", badge: 3, children: [] }
    ],
    onSelect: (node) => console.log(node),
    onToggle: (nodeId, expanded) => console.log(nodeId, expanded),
    expandedNodes: ["1"],
    indent: 24,
    showIcons: true,
    folderIcon: "folder",
    folderOpenIcon: "folder_open",
    fileIcon: "insert_drive_file",
    expandIcon: "chevron_right",
    collapseIcon: "expand_more",
    defaultExpanded: false,
    selectable: true,
    selectedNodeId: selected,
    bgColor: "transparent",
    hoverBgColor: colors.gray100,
    selectedBgColor: `${colors.primary}20`,
    textColor: colors.text,
    selectedTextColor: colors.primary,
    iconColor: colors.textSecondary,
    folderIconColor: colors.warning,
    nodePadding: "8px 12px",
    nodeGap: 8,
    borderRadius: 8,
    fontSize: 14,
    iconSize: 20
,
    draggable: true,
    dragGroup: "tree"})''',

'Skeleton.basic': 'Skeleton({})',
'Skeleton.normal': 'Skeleton({ variant: "card", count: 3, gap: 16 })',
'Skeleton.full': '''Skeleton({
    variant: "listTile",
    width: "100%",
    height: null,
    borderRadius: 12,
    animation: "wave",
    count: 5,
    gap: 12,
    bgColor: colors.gray200,
    highlightColor: colors.gray100,
    shimmerColor: colors.gray300,
    pulseDuration: "1.2s",
    waveDuration: "1.8s"
})''',

'ProgressBar.basic': 'ProgressBar({ value: 50 })',
'ProgressBar.normal': 'ProgressBar({ value: progress, max: 100, height: 8, color: colors.primary, showValue: true })',
'ProgressBar.full': '''ProgressBar({
    value: 65,
    max: 100,
    height: 12,
    width: "100%",
    color: colors.success,
    backgroundColor: colors.border,
    borderRadius: 6,
    label: "Uploading",
    showValue: true,
    valuePosition: "right",
    indeterminate: false,
    striped: true,
    animatedStripes: true
})''',

'CircularBar.basic': 'CircularBar({ value: 75 })',
'CircularBar.indeterminate': 'CircularBar({ indeterminate: true, size: 24, label: "Loading" })',
'CircularBar.normal': 'CircularBar({ value: 85, size: 120, strokeWidth: 10, color: colors.primary, showValue: true })',
'CircularBar.full': '''CircularBar({
    value: 68,
    max: 100,
    size: 180,
    strokeWidth: 14,
    color: colors.primary,
    backgroundColor: colors.border,
    showValue: true,
    valueColor: colors.text,
    valueSize: 28,
    label: "Completion",
    labelColor: colors.textSecondary,
    labelSize: 12,
    lineCap: "round",
    animate: true,
    animationDuration: 1500,
    onComplete: () => console.log("done"),
    valueFormat: "percent",
    valueSuffix: "%",
    gradient: ["#6366f1", "#8b5cf6"],
    shadowBlur: 6,
    shadowColor: "rgba(0,0,0,0.2)",
    glow: true,
    glowColor: colors.primary,
    markers: [{ value: 25, color: "red", size: 6, label: "Q1" }, { value: 75, color: "green", size: 6, label: "Q3" }],
    innerStrokeWidth: 4,
    innerColor: colors.gray300,
    onClick: ({ percent }) => alert(`${percent}%`),
    subtitle: "of target",
    subtitleColor: colors.textSecondary,
    subtitleSize: 10,
    tooltip: "68% completed"
})''',

'Divider.basic': 'Divider()',
'Divider.normal': 'Divider({ margin: 16, thickness: 1, color: colors.border })',
'Divider.full': 'Divider({ orientation: "horizontal", thickness: 2, margin: { top: 8, bottom: 8 }, color: "#e2e8f0", opacity: 0.8 })',
'EmptyState.basic': 'EmptyState({ title: "No hay resultados" })',
'EmptyState.normal': 'EmptyState({ icon: "search_off", title: "No hay resultados", message: "Prueba con otra búsqueda." })',
'EmptyState.full': 'EmptyState({ icon: "inbox", title: "Nada por aquí", message: "Cuando llegue un pedido aparecerá en esta lista.", action: Button({ text: "Recargar", onPress: () => console.log("reload") }) })',

'Chip.basic': 'Chip({ label: "Tag" })',
'Chip.normal': 'Chip({ label: "React", icon: "star", onDelete: () => console.log("remove") })',
'Chip.selected': 'Chip({ label: "Filtro", onPress: () => console.log("toggle"), selected: true })',
'Chip.disabled': 'Chip({ label: "No disponible", onPress: () => console.log("no"), disabled: true })',
'Chip.full': '''Chip({
    label: "FletBox",
    icon: "rocket_launch",
    onPress: () => console.log("fletbox"),
    onDelete: () => console.log("clear filter"),
    variant: "outlined",
    color: colors.primary,
    textColor: colors.primary,
    borderColor: colors.primary,
    size: "medium",
    borderRadius: 32,
    elevation: 1,
    gap: 6
})''',

'Markdown.basic': 'Markdown({ text: "# Hello" })',
'Markdown.normal': 'const mdSource = "# Title\\n\\nA [link](https://fletbox.dev) with **bold** text.";\nMarkdown({ text: mdSource, fontSize: 14, linkColor: colors.primary })',
'Markdown.full': r'''Markdown({
    text: `
# Main title
## Subtitle
This is **bold** and *italic* text.
- List item 1
- List item 2
[Link](https://example.com)
\`inline code\`
\`\`\`js
console.log("code block");
\`\`\`
    `,
    fontSize: 15,
    fontFamily: "system-ui",
    lineHeight: 1.6,
    color: colors.text,
    linkColor: colors.primary,
    linkHoverColor: colors.secondary,
    linkUnderline: true,
    codeBgColor: colors.gray100,
    codeColor: colors.danger,
    codeFontSize: 12,
    preBgColor: colors.gray100,
    preBorderRadius: 8,
    blockquoteBorderColor: colors.primary,
    headingColor: colors.text,
    allowDangerousHtml: false
})''',

'Inspector.basic': 'Inspector(widget)',
'Inspector.normal': 'printWidgetCode(myComponent)',
'Inspector.full': '// inspectWidget walks the tree and logs every node.\nconst panel = Column({ children: [Text({ text: "Hello" })] });\ninspectWidget(panel);',

'InstallButton.basic': 'InstallButton({ text: "Install", icon: "get_app" })',
'InstallButton.normal': 'InstallButton({ text: "Get the app", variant: "filled", icon: "get_app", onInstalled: () => console.log("installed") })',
'InstallButton.full': '''InstallButton({
    text: "Install FletBox App",
    variant: "filled",
    size: "large",
    borderRadius: 32,
    padding: "12px 24px",
    bottom: 24,
    onInstalled: () => SnackBar({ message: "Installed!", type: "success" }).show(),
    onClick: () => analytics.track("install_click")
})''',
'Badge.basic': 'Badge({ value: 3, child: Icon({ name: "notifications" }) })',
'Badge.normal': 'Badge({ value: count, max: 99, child: Icon({ name: "cart", size: 28 }), position: "top-right", offset: 2, bgColor: colors.danger, color: "#ffffff" })',
'Badge.full': '''Badge({
    value: count,
    max: 99,
    child: Icon({ name: "notifications" }),
    position: "top-left",
    offset: 4,
    size: 18,
    borderWidth: 2,
    borderColor: colors.surface,
    bgColor: colors.primary,
    color: "#ffffff",
    showZero: false
})''',

'ListTile.basic': 'ListTile({ title: "Home", subtitle: "Go to home" })',
'Timeline.basic': 'Timeline({ items: [{ title: "Pedido creado" }, { title: "Enviado" }, { title: "Entregado" }] })',
'Timeline.normal': 'Timeline({ items: [{ title: "Pedido creado", time: "10:32", active: true }, { title: "Enviado", description: "En camino" }, { title: "Entregado" }] })',
'Timeline.full': 'Timeline({ items: [{ title: "Pago confirmado", time: "10:30", color: colors.success }, { title: "Preparando", time: "10:35", active: true }, { title: "En reparto", time: "11:02", description: "Llega hoy antes de las 18:00" }], dotSize: 14, lineColor: colors.divider, activeColor: colors.primary })',
'ListTile.normal': 'ListTile({ leftItem: Icon({ name: "mail" }), title: "Inbox", subtitle: "3 new messages", rightItem: Icon({ name: "chevron_right" }), onPress: () => console.log("inbox") })',
'ListTile.full': '''ListTile({
    leftItem: Avatar({ name: "JD" }),
    title: "John Doe",
    subtitle: "john@example.com",
    description: "Software Engineer",
    rightItem: Icon({ name: "chevron_right" }),
    onPress: () => console.log("profile"),
    divider: true,
    disabled: false,
    paddingHorizontal: 16,
    paddingVertical: 12,
    bgColor: colors.surface,
    hoverColor: colors.gray100,
    selectedBgColor: colors.primary,
    elevation: 1,
    borderRadius: 12
})''',

'FloatingActionButton.basic': 'FloatingActionButton({ icon: "add", onPress: () => console.log("add") })',
'FloatingActionButton.normal': 'FloatingActionButton({ icon: "edit", mini: false, elevation: 8, onPress: () => console.log("edit") })',
'FloatingActionButton.full': '''FloatingActionButton({
    icon: "add",
    label: "New Task",
    extended: true,
    onPress: () => console.log("create"),
    backgroundColor: colors.primary,
    foregroundColor: "#ffffff",
    elevation: 6,
    disabled: false,
    margin: 16
})''',

'DraggBox.basic': 'DraggBox({ child: Card({ child: Text({ text: "Drag me" }) }) })',
'DraggBox.normal': 'DraggBox({ child: Chip({ label: "Task #1" }), group: "tasks", data: { id: 1 }, onDragStart: (event, data) => console.log("started", data) })',
'DraggBox.full': '''DraggBox({
    child: ListTile({ title: "Drag item", subtitle: "Move me" }),
    data: { id: task.id, title: task.title },
    group: "kanban",
    cloneOnDrag: true,
    opacity: 0.6,
    dragOverlayColor: "rgba(99,102,241,0.15)",
    dragBorderColor: colors.primary,
    onDragStart: (event, data) => log("start", data),
    onDragEnd: (event, data) => log("end", data)
})''',

'DroppBox.basic': 'DroppBox({ child: Text({ text: "Drop here" }) })',
'DroppBox.normal': 'DroppBox({ child: Text({ text: "Drop tasks here" }), acceptGroups: ["tasks"], onDrop: (data, group) => console.log(data, group) })',
'DroppBox.full': '''DroppBox({
    child: Column({
        children: [
            Text({ text: "Drop zone", weight: "bold" }),
            Text({ text: "Release to assign" })
        ]
    }),
    acceptGroups: ["kanban", "tasks"],
    onDrop: (data, group) => console.log(data, group),
    onDragEnter: () => console.log("enter"),
    onDragLeave: () => console.log("leave"),
    bgColor: colors.gray100,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.border,
    activeBgColor: `${colors.primary}20`,
    activeBorderColor: colors.primary,
    validBgColor: `${colors.success}20`,
    invalidBgColor: `${colors.danger}20`,
    showFeedback: true,
    transitionDuration: "0.2s",
    padding: 24
})''',

'CircularChart.basic': 'CircularChart({ data: [{ value: 60 }, { value: 40 }] })',
'CircularChart.legend': 'CircularChart({ data: [{ label: "Direct", value: 60 }, { label: "Search", value: 40 }], showLegend: true, maxSize: 320 })',
'CircularChart.normal': 'CircularChart({ data: [{ value: 50, label: "Used" }, { value: 50, label: "Free" }], size: 200, strokeWidth: 24, showLabels: true, animate: true })',
'CircularChart.full': '''CircularChart({
    data: [
        { value: 45, label: "Marketing", color: colors.primary },
        { value: 30, label: "Sales", color: colors.secondary },
        { value: 25, label: "Support", color: colors.success }
    ],
    size: 240,
    strokeWidth: 30,
    rounded: true,
    cornerRadius: 12,
    showLabels: true,
    labelSize: 13,
    labelColor: colors.text,
    centerContent: Text({ text: "100%", weight: "bold", size: 28 }),
    animate: true,
    animationDuration: 1200,
    shadowBlur: 6,
    shadowColor: "rgba(0,0,0,0.2)",
    glow: true,
    glowColor: colors.primary,
    borderColor: colors.surface,
    borderWidth: 4,
    onClick: (slice, idx) => console.log(slice, idx),
    onHover: (slice, idx) => console.log(slice, idx),
    onComplete: () => console.log("done")
})''',

'Rings.basic': 'Rings({ data: [{ value: 55 }, { value: 34 }, { value: 8 }] })',
'Rings.normal': 'Rings({ data: [{ value: 55, label: "North America" }, { value: 34, label: "Europe" }], size: 200, thickness: 12, gap: 6, centerContent: Text({ text: "45.7K", weight: 700 }) })',
'Rings.full': '''Rings({
    data: [
        { value: 82, label: "Health", color: colors.primary },
        { value: 64, label: "Budget", color: colors.secondary },
        { value: 41, label: "Load", color: colors.warning },
        { value: 96, label: "Coverage", color: colors.success }
    ],
    max: 100,
    size: 220,
    thickness: 14,
    gap: 8,
    rounded: true,
    trackColor: colors.gray100,
    startAngle: -90,
    centerContent: Text({ text: "82", size: 28, weight: 700 }),
    label: "Quarterly health rings"
})''',

'Sparkline.basic': 'Sparkline({ data: [4, 7, 5, 9, 6, 11, 8] })',
'Sparkline.showLast': 'Sparkline({ data: [4, 7, 5, 9, 6, 11, 8], width: "100%", height: 40, showLast: true, smooth: true })',
'Sparkline.normal': 'Sparkline({ data: [12, 18, 15, 22, 19, 27], width: 160, height: 40, color: colors.primary, fillColor: colors.primaryBg, smooth: true })',
'Sparkline.full': '''Sparkline({
    data: [120, 132, 128, 150, 143, 171, 165, 180],
    width: 200,
    height: 48,
    color: colors.primary,
    fillColor: colors.primaryBg,
    lineWidth: 3,
    smooth: true,
    min: 100,
    max: 200,
    label: "Visits per day"
})''',

'MiniBars.basic': 'MiniBars({ data: [4, 8, 3, 9, 6] })',
'MiniBars.normal': 'MiniBars({ data: [12, 18, 9, 24, 15], width: 140, height: 36, gap: 4, radius: 3, highlightColor: colors.secondary })',
'MiniBars.full': '''MiniBars({
    data: [3, 5, 8, 6, 11, 9, 14, 12],
    width: 180,
    height: 44,
    gap: 3,
    color: colors.primary,
    highlightColor: colors.secondary,
    radius: 2,
    max: 16,
    label: "Requests per hour"
})''',

'Gauge.basic': 'Gauge({ value: 62 })',
'Gauge.minMax': 'Gauge({ value: 72, min: 0, max: 100, showMinMax: true, suffix: "%", label: "Load" })',
'Gauge.normal': 'Gauge({ value: 78, size: 140, thickness: 12, color: colors.primary, suffix: "%", label: "Health" })',
'Gauge.full': '''Gauge({
    value: 46,
    min: 0,
    max: 200,
    size: 160,
    thickness: 14,
    color: colors.secondary,
    trackColor: colors.gray200,
    showValue: true,
    suffix: " GB",
    label: "Storage used"
})''',

'Calendar.basic': 'Calendar({ value: "2026-06-15" })',
'Calendar.normal': 'Calendar({ value: "2026-06-15", markedDays: ["2026-06-20"], onSelect: (iso) => console.log(iso) })',
'Calendar.full': '''Calendar({
    value: "2026-06-15",
    month: "2026-06",
    markedDays: ["2026-06-20", "2026-06-27"],
    min: "2026-06-01",
    max: "2026-08-31",
    firstDayOfWeek: 1,
    locale: "es-ES",
    showHeader: true,
    onSelect: (iso) => console.log("Día elegido:", iso),
    onMonthChange: ({ year, month }) => console.log(year, month)
})''',

'RadarChart.basic': 'RadarChart({ data: [{ label: "Diseño", value: 82 }, { label: "Código", value: 64 }, { label: "Datos", value: 71 }] })',
'RadarChart.style': 'RadarChart({ data: [{ label: "Diseño", value: 82 }, { label: "Código", value: 64 }, { label: "Datos", value: 71 }], fillColor: colors.primaryBg, fillOpacity: 0.5, strokeWidth: 3, showPoints: true })',
'RadarChart.normal': 'RadarChart({ data: [{ label: "Diseño", value: 82 }, { label: "Código", value: 64 }, { label: "Datos", value: 71 }, { label: "Texto", value: 90 }], max: 100, size: 240 })',
'RadarChart.full': '''RadarChart({
    data: [
        { label: "Diseño", value: 82 },
        { label: "Código", value: 64 },
        { label: "Datos", value: 71 },
        { label: "Texto", value: 90 },
        { label: "Audio", value: 45 }
    ],
    max: 100,
    size: 220,
    levels: 4,
    color: colors.primary,
    showLabels: true,
    label: "Perfil del equipo"
})''',

'FunnelChart.basic': 'FunnelChart({ data: [{ label: "Visitas", value: 24100 }, { label: "Pago", value: 5100 }] })',
'FunnelChart.normal': 'FunnelChart({ data: [{ label: "Visitas", value: 24100 }, { label: "Registro", value: 14900 }, { label: "Pago", value: 5100 }], barHeight: 28 })',
'FunnelChart.full': '''FunnelChart({
    data: [
        { label: "Visitas", value: 24100 },
        { label: "Registro", value: 14900 },
        { label: "Carrito", value: 9200 },
        { label: "Pago", value: 5100 }
    ],
    barHeight: 24,
    showPercent: true,
    showValue: true,
    label: "Embudo de compra"
})''',

'Heatmap.basic': 'Heatmap({ data: { "2026-06-15": 4, "2026-06-16": 1 } })',
'Heatmap.select': 'Heatmap({ data: { "2026-06-15": 4, "2026-06-16": 1 }, onSelect: (day) => console.log(day.date, day.value) })',
'Heatmap.normal': 'Heatmap({ data: { "2026-06-15": 4, "2026-06-17": 7 }, color: colors.successStrong, weeks: 12 })',
'Heatmap.full': '''Heatmap({
    data: { "2026-06-15": 4, "2026-06-17": 7, "2026-06-20": 2 },
    color: colors.successStrong,
    cellSize: 13,
    weeks: 26,
    endDate: "2026-06-21",
    firstDayOfWeek: 1,
    locale: "es-ES",
    showMonthLabels: true,
    showLegend: true,
    label: "Tu actividad"
})''',

# =========================================================================
# EXPORTS WITHOUT EXAMPLE: factory, mounting, monetization and stores
# =========================================================================

'App.basic': 'App(Text({ text: "Hello" }))',
'App.normal': '''App(
    Column({
        padding: padding(24),
        gap: 12,
        children: [
            Text({ text: "Dashboard", type: "h1" }),
            Button({ text: "Start", onPress: () => console.log("go") })
        ]
    })
)''',
'App.full': '''const notes = [{ title: "Groceries" }, { title: "Ideas" }];

const screen = Scaffold({
    appBar: AppBar({ title: "Notes" }),
    body: ListView({ data: notes, renderItem: (note) => Text({ text: note.title }) })
});

// App() resets #root and stretches the widget; runApp() owns the lifecycle.
App(screen);''',

'WidgetFactory.basic': 'const el = WidgetFactory("div", { widgetName: "Panel", text: "Hello" });',
'WidgetFactory.tag': 'WidgetFactory({ tag: "section", widgetName: "Section", padding: 16, children: [Text({ text: "Inside" })] })',
'WidgetFactory.full': '''const card = WidgetFactory("article", {
    widgetName: "CardShell",
    class: "card",
    padding: 16,
    borderRadius: 12,
    bgColor: colors.surface,
    children: [Text({ text: "Title", weight: "bold" })],
    onPress: () => console.log("pressed"),
    onUnmount: () => console.log("removed")
});
document.body.appendChild(card);''',

'AdMob.basic': 'AdMob({ adId: "ca-app-pub-3940256099942544/6300978111" })',
'AdMob.normal': '''AdMob({
    adId: "ca-app-pub-3940256099942544/6300978111",
    isTesting: true,
    position: "bottom",
    size: "ADAPTIVE_BANNER",
    margin: 0,
    placeholder: true,
    label: "AdMob banner",
    onLoaded: (widget) => console.log("banner shown"),
    onFailed: (error) => console.error(error.message)
})''',
'AdMob.full': '''const banner = AdMob({
    adId: "ca-app-pub-3940256099942544/6300978111",
    interstitialId: "ca-app-pub-3940256099942544/4411468917",
    rewardedId: "ca-app-pub-3940256099942544/1751961742",
    autoInitialize: true,
    autoShow: false,
    width: "100%",
    height: 90,
    bgColor: colors.surface,
    borderColor: colors.border,
    onDismissed: () => console.log("full-screen ad closed")
});

banner.show();
banner.showInterstitial();
banner.showRewarded();''',

'AdSense.basic': 'AdSense({ client: "ca-pub-1234567890123456", slot: "1234567890" })',
'AdSense.normal': '''AdSense({
    client: "ca-pub-1234567890123456",
    slot: "1234567890",
    format: "fluid",
    responsive: true,
    test: true,
    onLoad: (widget) => console.log("filled"),
    onError: (error) => console.error(error.message)
})''',
'AdSense.full': '''const unit = AdSense({
    client: "ca-pub-1234567890123456",
    slot: "1234567890",
    width: "100%",
    height: 250,
    placeholder: true,
    label: "Advertisement",
    bgColor: colors.surface,
    color: colors.textSecondary,
    borderColor: colors.border
});

unit.refresh();''',

'actions.basic': '''setVar("user.name", "Ana");
console.log(getVar("user.name"), getVars());
deleteVar("user.name");''',
'actions.subscribe': 'const off = subscribeVars((vars) => console.log(vars));\nclearVars();\noff();',
'actions.interpolate': 'const saludo = interpolate("Hola {{vars.user.name}}");',
'actions.run': '''await runActions([
    { type: "request", config: { url: "https://api.ejemplo.com/ventas", saveAs: "ventas" } },
    { type: "setVar", config: { key: "total", value: "{{vars.ventas.length}}" } },
    { type: "navigate", config: { screenId: "/resumen" } }
], { onNavigate: (path) => goTo(path) });''',

'errorJournal.basic': '''const off = subscribeErrors((entry) => console.log("nuevo error:", entry.message));
recordError("algo falló", { phase: "factory", widgetName: "Card" });
console.log(getErrors());
off();''',
'errorJournal.report': '''const informe = formatErrorReport({ app: "Mi App" });
await clipboard.copy(informe); // listo para pegar en el chat de soporte
console.log(informe);''',
'errorJournal.clear': 'clearErrors();',

'RamStore.basic': '''RamStore.saveRam("user", { name: "Ana" });
RamStore.updateRam("user", { name: "Ana", vip: true });
console.log(RamStore.getRam("user"), RamStore.hasRam("user"));''',
'RamStore.all': 'console.log(RamStore.getAllRam(), RamStore.getAllRamKeys(), RamStore.getRamItemCount(), RamStore.isRamAvailable());',
'RamStore.subscribe': 'const unsubscribe = RamStore.subscribeRam((key, newValue, oldValue) => console.log(key, newValue, oldValue));',
'RamStore.clear': 'RamStore.deleteRam("user");\nRamStore.clearAllRam();',

'Session.basic': '''Session.saveSession("token", "abc123");
const token = Session.getSession("token");
console.log(Session.hasSession("token"), Session.getSessionItemCount());''',
'Session.all': 'console.log(Session.getAllSessionKeys(), Session.getAllSessionData(), Session.getSessionSize(), Session.isSessionAvailable());',
'Session.sync': 'const token = Session.getSessionSync("token");',
'Session.cleanup': 'Session.deleteSessionByPrefix("draft_");\nSession.deleteSessionBySuffix("_temp");\nSession.clearAllSession();',

'Storage.basic': '''Storage.saveData("settings", { theme: "dark" });
const settings = Storage.getData("settings");
console.log(Storage.hasData("settings"), Storage.getItemCount());''',
'Storage.all': 'console.log(Storage.getAllKeys(), Storage.getAllData(), Storage.getStorageSize(), Storage.isStorageAvailable());',
'Storage.sync': 'const settings = Storage.getDataSync("settings");',
'Storage.cleanup': 'Storage.deleteDataBySuffix("_tmp");\nStorage.clearAllData();',
}