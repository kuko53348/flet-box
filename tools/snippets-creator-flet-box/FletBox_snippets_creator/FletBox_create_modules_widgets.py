only_modules = {
    # =========================================================================
    # PAGE TEMPLATES (createPage)
    # =========================================================================
    'createPage.minimal': '''import { runApp, Container, Text } from 'flet-box';

const App = () => {
    return Container({
        child: Text({ text: "Hello World" })
    });
};

runApp(App, 'root');''',

    'createPage.container': '''import { runApp, Container, Text, colors } from 'flet-box';

const App = () => {
    return Container({
        padding: 20,
        bgColor: colors.background,
        borderRadius: 16,
        child: Text({ text: "My App", size: 24, weight: "bold" })
    });
};

runApp(App, 'root');''',

    # =========================================================================
    # SCAFFOLD TEMPLATES (createPageScaffold)
    # =========================================================================
    'createPageScaffold.basic': '''import { runApp, Scaffold, AppBar, Text, colors } from 'flet-box';

const App = () => {
    return Scaffold({
        appBar: AppBar({ title: "My App", centerTitle: true }),
        body: Text({ text: "Main content" }),
        backgroundColor: colors.background
    });
};

runApp(App, 'root');''',

    'createPageScaffold.drawer': '''import { runApp, Scaffold, AppBar, Drawer, DrawerItem, Text, Icon, colors, openDrawer } from 'flet-box';

const App = () => {
    return Scaffold({
        appBar: AppBar({
            title: "My App",
            centerTitle: true,
            leading: Icon({ name: "menu", onPress: () => openDrawer() })
        }),
        drawer: Drawer({
            header: Text({ text: "Menu", size: 20, weight: "bold", padding: 20 }),
            body: [
                DrawerItem({ icon: "home", label: "Home", route: "/" }),
                DrawerItem({ icon: "settings", label: "Settings", route: "/settings" })
            ]
        }),
        body: Text({ text: "Main content" }),
        backgroundColor: colors.background
    });
};

runApp(App, 'root');''',

    'createPageScaffold.tabs': '''import { runApp, Scaffold, AppBar, Tabs, Text, colors } from 'flet-box';

const App = () => {
    return Scaffold({
        appBar: AppBar({ title: "My App", centerTitle: true }),
        body: Tabs({
            tabs: ["Home", "Profile", "Settings"],
            children: [
                Text({ text: "Home screen" }),
                Text({ text: "User profile" }),
                Text({ text: "Settings" })
            ]
        }),
        backgroundColor: colors.background
    });
};

runApp(App, 'root');''',

    'createPageScaffold.bottomnav': '''import { runApp, Scaffold, AppBar, BottomBar, Text, colors } from 'flet-box';

const HomeScreen = () => Text({ text: "Home", size: 20 });
const SearchScreen = () => Text({ text: "Search", size: 20 });
const ProfileScreen = () => Text({ text: "Profile", size: 20 });

const routes = {
    "/": HomeScreen,
    "/search": SearchScreen,
    "/profile": ProfileScreen
};

const App = () => {
    return Scaffold({
        appBar: AppBar({ title: "My App", centerTitle: true }),
        bottomBar: BottomBar({
            items: [
                { icon: "home", label: "Home", route: "/" },
                { icon: "search", label: "Search", route: "/search" },
                { icon: "person", label: "Profile", route: "/profile" }
            ],
            useRouter: true
        }),
        body: routes,
        backgroundColor: colors.background
    });
};

runApp(App, 'root');''',

    'createPageScaffold.router': '''import { runApp, Scaffold, AppBar, Text, colors } from 'flet-box';

const HomeScreen = () => Text({ text: "Home", size: 20 });
const AboutScreen = () => Text({ text: "About", size: 20 });
const ProfileScreen = () => Text({ text: "Profile", size: 20 });

const routes = {
    "/": HomeScreen,
    "/about": AboutScreen,
    "/profile": ProfileScreen
};

const App = () => {
    return Scaffold({
        appBar: AppBar({ title: "Router App", centerTitle: true }),
        body: routes,
        backgroundColor: colors.background
    });
};

runApp(App, 'root');''',

    'createPageScaffold.full': '''import { runApp, Scaffold, AppBar, Drawer, DrawerItem, BottomBar, Text, colors, Icon, openDrawer } from 'flet-box';

const HomeScreen = () => Text({ text: "Home", size: 20 });
const SearchScreen = () => Text({ text: "Search", size: 20 });
const ProfileScreen = () => Text({ text: "Profile", size: 20 });

const routes = {
    "/": HomeScreen,
    "/search": SearchScreen,
    "/profile": ProfileScreen
};

const App = () => {
    return Scaffold({
        appBar: AppBar({
            title: "Full App",
            centerTitle: true,
            leading: Icon({ name: "menu", onPress: () => openDrawer() })
        }),
        drawer: Drawer({
            header: Text({ text: "Menu", size: 20, weight: "bold", padding: 20 }),
            body: [
                DrawerItem({ icon: "home", label: "Home", route: "/" }),
                DrawerItem({ icon: "search", label: "Search", route: "/search" }),
                DrawerItem({ icon: "person", label: "Profile", route: "/profile" })
            ]
        }),
        bottomBar: BottomBar({
            items: [
                { icon: "home", label: "Home", route: "/" },
                { icon: "search", label: "Search", route: "/search" },
                { icon: "person", label: "Profile", route: "/profile" }
            ],
            useRouter: true
        }),
        body: routes,
        backgroundColor: colors.background
    });
};

runApp(App, 'root');''',

    # =========================================================================
    # COMPONENT TEMPLATES (createComponent)
    # =========================================================================
    'createComponent.basic': '''import { Container, Text, colors } from 'flet-box';

export const MyComponent = ({ title, onPress }) => {
    return Container({
        padding: 16,
        bgColor: colors.surface,
        borderRadius: 12,
        child: Text({ text: title || "My Component", onPress })
    });
};''',

    'createComponent.listview': '''import { ListView, ListTile, Avatar, Text, createList, random } from 'flet-box';

// Generate sample data using createList and random
const generateData = () => {
    return createList({
        id: () => random.id(),
        title: () => random.fullName(),
        subtitle: () => random.email(),
        avatar: () => random.firstName().charAt(0)
    }, 20);
};

export const MyList = ({ data = generateData(), onSelect }) => {
    return ListView({
        data: data,
        renderItem: (item, index) => ListTile({
            leftItem: Avatar({ name: item.avatar, size: 40 }),
            title: item.title,
            subtitle: item.subtitle,
            onPress: () => onSelect(item)
        })
    });
};''',

    'createComponent.gridview': '''import { GridView, Card, Image, Column, Text, createList, random } from 'flet-box';

// Generate sample image data
const generateImages = () => {
    return createList({
        id: () => random.id(),
        title: () => random.fullName(),
        image: () => `https://picsum.photos/id/${random.number(1, 100)}/300/200`
    }, 10);
};

export const MyGallery = ({ items = generateImages(), onPress }) => {
    return GridView({
        data: items,
        columns: 2,
        spacing: 12,
        renderItem: (item, index) => Card({
            onPress: () => onPress(item),
            child: Column({
                children: [
                    Image({ src: item.image, height: 150, fit: "cover" }),
                    Text({ text: item.title, size: 14, weight: "bold", padding: 8 })
                ]
            })
        })
    });
};''',

    # =========================================================================
    # MODULE TEMPLATES (a template per API family)
    #
    # Each block is a complete module: it only imports names the package
    # exports for real, so `npm test` fails if the API changes.
    # =========================================================================

    'createModule.state': '''import { useState, useWatchState, computed, clearComputed, createStore, debounce, throttle, onAfterRender, Column, Text, Button } from 'flet-box';

// useState() saves the key in RamStore, so it survives re-renders.
const [count, setCount, onCount] = useState('counter', 0);
const label = Text({ text: '0' });

// computed() derives a value from state and patches only the widgets bound to it.
const doubled = computed('counter-doubled', () => count.valueOf() * 2);
const doubleLabel = Text({ text: doubled });
// clearComputed() releases its subscriptions when the feature is torn down.
clearComputed('counter-doubled');

// Pasando el widget y el nombre del prop, el label se actualiza solo.
useState('counter', 0, label, 'text');
onCount((value) => console.log('counter ->', value));

const stop = useWatchState('counter', (value) => console.log('watched', value));

// createStore() hidrata de Storage, avisa a sus suscriptores y guarda con debounce.
const prefs = createStore('app.prefs', { volume: 0.8, quality: 'auto' });
prefs.set('volume', 0.5);
const stopPrefs = prefs.subscribe((next) => console.log('prefs', next));

// debounce() espera una pausa; throttle() limita la frecuencia. Llama prefs.flush()
// al desmontar para no perder lo pendiente.
const save = debounce(() => console.log('saving'), 400);
const onScroll = throttle(() => console.log('scroll'), 100);

// onAfterRender() corre tras cada render de la app: el DOM ya está listo para medir o enfocar.
const stopAfterRender = onAfterRender(() => console.log('rendered'));

export const Counter = () => Column({
    gap: 12,
    alignItems: 'center',
    children: [label, Button({ text: '+1', onPress: () => setCount(count + 1) })]
});''',

    'createModule.router': '''import { initRouter, createRouter, shellNav, AppShell, goTo, goBack, canGoBack, buildUrl, useParams, useQueryParams, useRouteState, beforeEach, getCurrentPath, getBasePath, subscribe, lazyRoute, setDocumentMeta, Text } from 'flet-box';

const ReportsScreen = () => Text({ text: 'Reportes' });

const routes = {
    '/': HomeScreen,
    '/users/:id': UserScreen,
    // La ruta lazy carga su modulo recien al visitarla y lo cachea.
    '/reports': lazyRoute(() => Promise.resolve({ default: ReportsScreen }), {
        meta: { title: 'Reportes', description: 'Informe mensual' }
    })
};

// El titulo, idioma y tags sociales de la pagina actual; sin campo vuelve al inicio.
setDocumentMeta({ title: 'Reportes', lang: 'es-CL', locale: 'es-CL' });

// `base` fija el prefijo de despliegue cuando la app se sirve desde un subpath.
initRouter(routes, window.location.pathname, { base: '/my-app' });

const off = subscribe((route) => console.log('now on', route));

// Un modelo de navegacion para todas las barras: la activa se marca una vez.
const shell = shellNav([{ icon: 'home', label: 'Inicio', path: '/' }], { activePath: getCurrentPath() });
// Or the whole shell in one call: AppShell({ routes, nav, title });

// Un guard decide antes de navegar: false cancela, un string redirige.
const offGuard = beforeEach(({ to, from }) => (to === '/admin' ? '/login' : true));

export const goUser = (id) => goTo(buildUrl('/users/:id', { id }, { tab: 'posts' }), {}, { from: 'list' });
export const openedFrom = () => useRouteState().from;
export const currentId = () => useParams().id;
export const currentTab = () => useQueryParams().tab;
export const path = () => getCurrentPath();
export const leave = () => (canGoBack() ? goBack() : goTo('/'));
export const base = () => getBasePath();

// Un router propio para una app embebida: su ruta y sus listeners no tocan al principal.
const embedded = createRouter({ '/': HomeScreen }, '/');
embedded.goTo('/');''',

    'createModule.storage': '''import { Storage, createStorage, Session, RamStore, subscribeRam, subscribeStorage, StorageError, isQuotaError, getLastStorageError, days } from 'flet-box';

export const saveSettings = (settings) => Storage.saveData('settings', settings);
export const loadSettings = () => Storage.getDataSync('settings') || { theme: 'light' };

// A full storage answers `false` and names itself instead of staying a mystery.
export const saveSettingsSafely = (settings) => {
    if (Storage.saveData('settings', settings)) return true;
    const failure = getLastStorageError();
    if (isQuotaError(failure?.cause) || failure instanceof StorageError) console.warn(failure.code);
    return false;
};

// A namespace keeps this app apart: its clearAllData() only clears its keys.
const prefs = createStorage({ namespace: 'my-app', ttl: days(7) });
prefs.saveData('draft', { title: 'Untitled' });

// Every write through this module tells its subscribers; the returned function unsubscribes.
const stopWatching = subscribeStorage((key, newValue, oldValue) => console.log(key, oldValue, '->', newValue));

// Session lasts for the tab; RamStore only while the app is running.
Session.saveSession('draft', { title: 'Untitled' });
RamStore.saveRam('scrollY', 0);

const off = subscribeRam((key, newValue, oldValue) => console.log(key, newValue, oldValue));

export const usage = () => ({
    local: Storage.getStorageSize(),
    session: Session.getSessionSize(),
    ram: RamStore.getRamItemCount()
});''',

    'createModule.theme': '''import { ThemeProvider, useTheme, setTheme, registerPalette, getTheme, toggleTheme, subscribeTheme, applySystemTheme, watchSystemTheme, applyPalette, getContrast, setContrast, isSystemTheme, useSystemTheme, palettes, colors, Container, Text } from 'flet-box';

export const ThemedApp = () => ThemeProvider({
    theme: 'dark',
    children: Container({ child: Text({ text: 'Themed' }) })
});

const { colors: liveColors, getColor } = useTheme();

// registerPalette() puts an app's own tokens into a named palette and repaints
// only when that palette is already on screen. It never picks the theme.
registerPalette('light', { primary: '#6165ef', onPrimary: '#ffffff' });
registerPalette('dark', { primary: '#818cf8', onPrimary: '#0f172a' });

subscribeTheme((name) => console.log('theme is now', name));
setTheme(getTheme() === 'light' ? 'dark' : 'light');
applySystemTheme();
watchSystemTheme();

// applyPalette() repaints from a named palette without storing a preference;
// contrast and following-the-system are preferences of their own.
applyPalette('dark');
setContrast(true);
console.log(getContrast(), isSystemTheme());
useSystemTheme(true);

export const accent = palettes.light.primary;
export const surface = colors.surface;''',

    'createModule.errors': '''import { ensureErrorReporter, langEntry, toast, clearToasts } from 'flet-box';

// The error-report modal installs itself on first widget creation; call
// this only to give the report a GitHub home for its issue button.
ensureErrorReporter({ githubRepo: 'owner/repo' });

// Pick the entry for the reader's language out of a language-tagged list:
// exact match, then a regional variant, then English, then the first entry.
const entry = langEntry([
  { language: 'en', flavor_text: 'Seed Pokémon' },
  { language: 'es', flavor_text: 'Pokémon semilla' },
], 'es');

// Un aviso corto: uno a la vez, el resto espera en cola.
toast("Guardado", { type: 'success' });
clearToasts();''',

    'createModule.http': '''import { httpRequest, httpGet, httpPost, httpPut, httpPatch, httpDelete, buildUrl, retry, withMinDelay, addInterceptor } from 'flet-box';

const API = 'https://api.example.com';

// One seam for every request: auth headers, a base path, logging. The returned
// function removes the interceptor.
const stopAuth = addInterceptor((url, config) => ({
    url: url.replace('https://api.example.com', 'https://api.example.com/v2'),
    config: { ...config, headers: { ...config.headers, Authorization: 'Bearer token' } }
}));

export const fetchUsers = () => httpGet(`${API}/users`, { params: { page: 1 }, timeout: 5000 });
export const createUser = (user) => httpPost(`${API}/users`, { body: user, headers: { Authorization: 'Bearer token' } });
export const updateUser = (id, user) => httpPut(buildUrl(`${API}/users/:id`, { id }), { body: user });
export const patchUser = (id, data) => httpPatch(buildUrl(`${API}/users/:id`, { id }), { body: data });
export const removeUser = (id) => httpDelete(buildUrl(`${API}/users/:id`, { id }));

// httpRequest() is the explicit form when the verb is not a helper.
export const search = (q) => httpRequest('GET', `${API}/search`, { params: { q } });

export const fetchWithRetry = () => retry(() => withMinDelay(httpGet(`${API}/users`), 300), 3, 200);''',

    'createModule.animations': '''import { animate, animateAsync, animateList, fadeIn, fadeOut, pulse, stopAnimation, sequence, runAnimation, EASINGS, injectKeyframes, slideIn, slideOutAsync, leave, shake, popIn, animateSpring, stagger, MOTION, prefersReducedMotion, Reveal, AnimatedBox, Container, Text, colors } from 'flet-box';

const box = Container({ width: 120, height: 120, bgColor: colors.primary, animate: 240, animateCurve: 'easeOut' });

// Plays an entrance when the section scrolls into view, then releases the observer.
const section = Reveal({ child: Text({ text: 'On scroll' }), onEnter: 'fadeInUp' });

// A list in its next shape: new items enter, gone items exit and are removed.
await animateList(box, [Text({ text: 'one' }), Text({ text: 'two' })], { enter: 'fadeInUp', exit: 'fadeIn' });

// The scale the framework already ships, so a screen does not invent a 250.
const entranceMs = MOTION.duration.base;
const entranceCurve = MOTION.easing.enter;

// The raw curve table and the loop behind every helper, for a gesture the
// helpers do not name.
const curve = EASINGS.easeOut;
runAnimation(box, 'opacity', 1, 0.2, 400, 'easeOut');

animate(box, 'opacity', 1, 0.2, 400, 'easeOut');
// Several properties at once, with one handle to cancel or await.
const entrance = animate(box, { opacity: [0, 1], scale: [0.9, 1] }, { duration: 240, easing: 'easeOut' });
entrance.cancel();
// A chain: each step waits for the previous one; a cancelled step ends it.
await sequence([
    { target: box, to: { opacity: [0, 1] }, duration: 200 },
    { target: box, to: { translateY: [8, 0] }, duration: 200 }
]);
fadeIn(box, 300);
fadeOut(box, 300);
pulse(box, 600);

export const grow = async () => {
    await animateAsync(box, 'width', 120, 240, 500, 'easeInOut');
    stopAnimation(box, 'opacity');
};

// Named entries already bring the fade and the shift in one gesture.
export const enter = () => slideIn(box, { direction: 'up', distance: 16, duration: 240 });
// The exit that unmounts: animates out, then removes the element. Idempotent.
export const dismiss = () => leave(box);
export const reportWrongPassword = () => shake(box, { axis: 'x', distance: 6, cycles: 3 });
export const pop = () => popIn(box, { from: 0.94, duration: 180 });
export const settle = () => animateSpring(box, 'scale', 0.94, 1, { stiffness: 260, damping: 20 });

// Un stagger de lista: capped, para que 20 filas no sean 1.2 s de espera.
export const delayFor = (index) => stagger(index, { step: 60, max: 8 });

// The decision whether to move is made by the user, not the screen.
export const mayMove = () => prefersReducedMotion() === false;

// The keyframe is injected once, then referenced by name.
injectKeyframes('float', '0% { transform: translateY(0); } 100% { transform: translateY(-8px); }');

export const Loader = () => AnimatedBox({
    child: Text({ text: 'Loading' }),
    preset: 'pulse',
    animations: [{ effect: 'scale', from: 1, to: 1.2, duration: 500 }]
});

// The same preset table, played backwards for an exit.
export const Unloader = () => AnimatedBox({ preset: 'fadeInUp', leaving: true, child: Text({ text: 'Bye' }) });''',

    'createModule.device': '''import { device, os, dimensions, clipboard, random } from 'flet-box';

export const describe = () => ({
    mobile: device.isMobile(),
    tablet: device.isTablet(),
    desktop: device.isDesktop(),
    touch: device.isTouch(),
    orientation: device.orientation(),
    system: os.name(),
    release: os.version(),
    viewport: `${dimensions.getWidth()}x${dimensions.getHeight()}`
});

device.onOrientationChange((next) => console.log('rotated to', next));
dimensions.addListener((size) => console.log(size.width, size.height));

export const copyToken = async (token) => {
    await clipboard.copy(token);
    return clipboard.read();
};

export const sampleUser = () => ({
    id: random.id(),
    name: random.fullName(),
    email: random.email(),
    color: random.hexColor()
});''',

    'createModule.vision': '''import { Camera, vision } from 'flet-box';

const camera = Camera({ facingMode: 'user', height: 320 });
camera.start();

// The app loads MediaPipe, or a compatible runtime, and builds the task.
const detector = appDetector;
const stop = vision.watch(camera.getVideo(), {
    detector,
    interval: 66,
    onResult: (result) => console.log(result)
});

// Later:
stop();''',
    'createModule.web': '''import { share, speak, stopSpeaking, getLocation, notify, onNotificationAction } from 'flet-box';

export const sendInvite = () => share({
    title: 'FletBox',
    text: 'Look at this UI',
    url: 'https://fletbox.dev'
});

export const announce = (message, lang = 'en-US') => speak(message, { rate: 1, lang });
export const hush = () => stopSpeaking();
export const ping = (message) => notify('FletBox', { body: message });

// Actions and payload: native LocalNotifications on Capacitor, an in-app action
// banner on the web, because the browser Notification API has no action buttons.
const stopActions = onNotificationAction((event) => console.log(event.actionId, event.payload));
export const remindTask = () => notify('Review pull request #42', {
    id: 2,
    body: 'Due today. Mark it done from here.',
    payload: 'task:42',
    actions: [
        { id: 'snooze', title: 'Snooze' },
        { id: 'done', title: 'Mark done' }
    ],
    channel: { id: 'tasks', name: 'Tasks', importance: 4 },
    onAction: (event) => console.log('action', event.actionId, event.payload)
});

export const whereAmI = async () => {
    const position = await getLocation({ enableHighAccuracy: true, timeout: 8000 });
    if (!position) return 'Location is unavailable';
    return position.latitude + ', ' + position.longitude;
};''',

    'createModule.responsive': '''import {
    BREAKPOINTS, BREAKPOINT_NAMES, breakpointForWidth, currentBreakpoint,
    atLeast, pick, onBreakpointChange, loadFont, fontsReady,
    Column, Text, useState
} from 'flet-box';

// The table is unique: md = 768 is the same line crossed by Scaffold.
export const gutter = () => pick({ xs: 16, md: 24, lg: 32 });
export const twoColumns = () => atLeast('md');
export const stepOf = (px) => breakpointForWidth(px);
export const table = `${Object.keys(BREAKPOINTS).join(' ')} / ${BREAKPOINT_NAMES.length}`;

// Re-renders when crossing a breakpoint, not on every pixel of the resize.
// onBreakpointChange returns the unsubscribe function; the widget owns it and
// The widget owns it and dies with the subscription, so it hands it to it.
export const ResponsiveTitle = () => {
    const [name, setName] = useState('bp', currentBreakpoint());
    const header = Column({
        padding: gutter(),
        children: [Text({ text: `Layout: ${name}`, size: pick({ xs: 18, md: 24 }) })]
    });
    header.onUnmount(onBreakpointChange((next) => setName(next)));
    return header;
};

// A remote typography is a request: it is fetched, then awaited, then used.
export const useInter = async (node) => {
    const ok = await loadFont('Inter', { weights: [400, 600] });
    if (ok) node.style.fontFamily = 'Inter, system-ui, sans-serif';
    await fontsReady();
    return ok;
};''',

    'createModule.markdown': '''import { Markdown, CodeViewer, markdownToWidgets, tokenize, generateHighlightedHtml, highlightColors, escapeHtml, colors } from 'flet-box';

export const Article = ({ source }) => Markdown({
    text: source,
    linkColor: colors.primary,
    allowDangerousHtml: false
});

export const Snippet = ({ code }) => CodeViewer({ code, title: 'example.js', showLineNumbers: true });

// tokenize() is the lexer CodeViewer uses; highlightColors maps token type to color.
export const tokens = (code) => tokenize(code);
export const html = (code) => generateHighlightedHtml(code);
export const keywordColor = highlightColors.keyword;
export const safeText = (raw) => escapeHtml(raw);
export const blocks = () => markdownToWidgets('# Title\\n\\nBody text');''',

    'createModule.uiPrefs': '''import { getUiPref, getUiPrefs, setUiPref, subscribeUiPrefs, FLETBOX_VERSION } from 'flet-box';

// Appearance preferences for the framework chrome, persisted and repaint live.
const barTheme = getUiPref('bartheme');
const all = getUiPrefs();
const stop = subscribeUiPrefs((prefs, key) => console.log(key, prefs[key]));
setUiPref('icons', 'outlined');
console.log('FletBox', FLETBOX_VERSION, barTheme, all, stop);''',
    'createModule.settings': '''import { SettingsScreen } from 'flet-box';

// The default Settings page of the template: appearance, language, About with
// both repositories, and a working error-report example.
const settings = SettingsScreen({
    appName: 'My App',
    appVersion: '1.0.0',
    appRepo: 'me/my-app',
    frameworkRepo: 'kuko53348/flet-box',
    languages: [{ id: 'es', label: 'Español' }, { id: 'en', label: 'English' }],
    language: 'es',
    onLanguage: (id) => console.log('language', id)
});''',
    'createModule.pwa': '''import { InstallButton, Button, Column, Text, isPWAInstalled, installPWA, updatePWA, removePWA } from 'flet-box';

if (isPWAInstalled()) console.log('running as an installed app');

export const PwaRow = () => Column({
    gap: 8,
    children: [
        Text({ text: 'Keep the app up to date' }),
        InstallButton({ text: 'Install' }),
        Button({ text: 'Update', onPress: updatePWA }),
        Button({ text: 'Uninstall', onPress: () => installPWA() || removePWA() })
    ]
});''',

    'createModule.customWidget': '''import { WidgetFactory, getWidgetSchema, useState, Column, Text, Button, colors } from 'flet-box';

// The registry describes itself: props, kinds, aliases and slots.
const buttonSchema = getWidgetSchema('Button');

// The factory is the only renderer: props in, HTMLElement out.
export const Panel = (props) => WidgetFactory('section', {
    widgetName: 'Panel',
    padding: 16,
    borderRadius: 12,
    bgColor: colors.surface,
    ...props
});

export const Counter = () => {
    const [count, setCount] = useState('custom-counter', 0);
    return Column({
        gap: 8,
        children: [
            Text({ text: `${count}` }),
            Button({ text: '+1', onPress: () => setCount((prev) => prev + 1) })
        ]
    });
};''',

    'createModule.ads': '''import { AdMob, AdSense, Column, Text } from 'flet-box';

// AdMob communicates with the Capacitor plugin; without it, it shows the placeholder.
export const Banner = () => AdMob({
    adId: 'ca-app-pub-3940256099942544/6300978111',
    isTesting: true,
    position: 'bottom',
    size: 'ADAPTIVE_BANNER'
});

export const WebUnit = () => AdSense({
    client: 'ca-pub-1234567890123456',
    slot: '1234567890',
    format: 'fluid',
    test: true
});

export const AdRow = () => Column({
    gap: 16,
    children: [Text({ text: 'Sponsored' }), WebUnit(), Banner()]
});''',

    'createModule.designTokens': '''import { SPACING_SCALE, RADIUS_SCALE, TYPE_SCALE, TAP_MINIMUM, PILL, LABEL_TEXT, SHADOW_LEVELS, Dict } from 'flet-box';

// The same design scales `flet-box check-ui` enforces: use them instead of
// inventing a number, and the screen stays on the scale by construction.
const allowedSpacing = SPACING_SCALE.has(16);
const allowedRadius = RADIUS_SCALE.has(16);
const allowedType = TYPE_SCALE.has(14);
const tapFloor = TAP_MINIMUM;
const pill = PILL;
const labelFloor = LABEL_TEXT;
const raised = SHADOW_LEVELS[2];
const typed = new Dict({ allowedSpacing, allowedRadius, allowedType, tapFloor, pill, labelFloor, raised });''',
    'createModule.dataTools': '''import { createList, mapList, dict, unique, chunk, sort, shuffle, memo, random } from 'flet-box';

export const users = createList({
    id: () => random.id(),
    name: () => random.fullName(),
    age: () => random.number(18, 80),
    active: () => random.boolean()
}, 20);

export const names = mapList(users, (user) => user.name);
export const uniqueNames = unique(names);
export const pages = chunk(uniqueNames, 5);
export const ranked = sort(users, 'name', 'asc');
export const mixed = shuffle(users);

// dict() envuelve un objeto plano con sus helpers.
export const index = dict({ total: users.length, active: users.filter((u) => u.active).length });

const square = memo((n) => n * n);
export const expensive = () => square(12);''',
    'createModule.security': '''import { isDangerousUrl, sanitizeHtml, setSafeHtml, setHtml, clearElement, toTrustedHtml, TRUSTED_TYPES_POLICY, DEFAULT_CSP, recommendedCsp, serializeCsp, cspMetaTag } from 'flet-box';

// The one HTML sink: framework-built markup goes through setHtml, untrusted
// markup goes through sanitizeHtml / setSafeHtml first.
const host = document.createElement('div');
setHtml(host, '<b>Trusted</b>');
const clean = sanitizeHtml('<img src="x" onerror="alert(1)"><i>ok</i>');
setSafeHtml(host, clean);
clearElement(host);

// URL policy, Trusted Types policy name and CSP helper.
const safeLink = !isDangerousUrl('https://example.com');
const trusted = toTrustedHtml('<u>text</u>');
const policy = recommendedCsp({ trustedTypes: true, nonce: 'abc123' });
const header = serializeCsp(policy);
const meta = cspMetaTag(policy);
console.log(TRUSTED_TYPES_POLICY, DEFAULT_CSP['default-src'], safeLink, trusted, header, meta);''',

    'createModule.devtools': '''import { createInspector, INSPECTOR_SCHEMA, getDiagnostics, diagnosticsJson, downloadDiagnostics, copyDiagnostics, DIAGNOSTICS_SCHEMA } from 'flet-box';

// Dev only: the inspector is inert until explicitly enabled.
const inspector = createInspector({ enabled: true });
const snapshot = inspector.snapshot();
console.log(INSPECTOR_SCHEMA, snapshot.counts, snapshot.tree.map((n) => n.name));
inspector.open();
// Search the tree, click a row, then use Refresh / Copy JSON / Close.
inspector.close();

// Production-safe report: no app state, no stacks, secrets redacted.
const report = getDiagnostics();
console.log(DIAGNOSTICS_SCHEMA, report.health, report.errors.count);
console.log(diagnosticsJson().length);
downloadDiagnostics();
copyDiagnostics();''',
}