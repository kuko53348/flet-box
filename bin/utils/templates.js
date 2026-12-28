// bin/utils/templates.js

import * as skills from "./skills.js";

/**
 * The plate behind everything a reader sees before the app paints: the PWA
 * splash (`manifest.json`), the Android and iOS launch screens, the adaptive
 * icon background, and the static `<meta name="theme-color">`.
 *
 * It is the dark palette's `surface` — the zinc scale the 2026-10 design rebuild
 * moved to, replacing the indigo shell color that stayed in the scaffold and kept
 * showing on installed PWAs long after the app itself had changed color. One
 * value because a native splash cannot follow a theme; `applyPalette()` writes
 * the live palette onto `<meta name="theme-color">` at runtime, so the bars do.
 */
export const SHELL_BRAND = "#18181b";

/** `SHELL_BRAND` as the channels the icon and splash scripts composite with. */
export const SHELL_BRAND_RGB = { r: 24, g: 24, b: 27 };

/** Escapes a value for an HTML text node or a double-quoted attribute. */
const escapeHtmlAttr = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const indexHtml = (appName = "FletBox App", options = {}) => {
  const lang = options.lang ?? "en";
  const locale = options.locale ?? "en_US";
  const description = options.description ?? `${appName} built with Flet-Box.`;
  const keywords =
    options.keywords ??
    "fletbox, framework, ui, javascript, animations, gradients";
  const author = options.author ?? "Your name";
  const themeColor = options.themeColor ?? SHELL_BRAND;
  const escapedName = escapeHtmlAttr(appName);
  const escapedDescription = escapeHtmlAttr(description);
  const escapedLang = escapeHtmlAttr(lang);
  const escapedLocale = escapeHtmlAttr(locale);
  return `<!DOCTYPE html>
<html lang="${escapedLang}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="viewport-fit=cover, width=device-width, initial-scale=1.0">

    <link rel="stylesheet" href="./src/assets/fonts/icons.css">
    <link rel="stylesheet" href="./src/assets/fonts/roboto.css">
    <link rel="manifest" href="./manifest.json">
    <link rel="icon" href="./src/assets/icon-192.png" sizes="192x192" type="image/png">
    <!-- iOS ignores rel="icon"/manifest for the home-screen shortcut: without
         apple-touch-icon it puts a page screenshot there instead of the brand. -->
    <link rel="apple-touch-icon" href="./src/assets/icon-192.png">

    <title>${escapedName}</title>
    <meta name="description" content="${escapedDescription}">
    <meta name="keywords" content="${escapeHtmlAttr(keywords)}">
    <meta name="author" content="${escapeHtmlAttr(author)}">
    <meta name="robots" content="index,follow">

    <meta property="og:title" content="${escapedName}">
    <meta property="og:description" content="${escapedDescription}">
    <meta property="og:type" content="website">
    <meta property="og:url" content="./">
    <meta property="og:locale" content="${escapedLocale}">
    <meta property="og:image" content="./src/assets/icon-512.png">
    <meta property="og:image:alt" content="${escapedName}">

    <meta name="twitter:card" content="summary">
    <meta name="twitter:title" content="${escapedName}">
    <meta name="twitter:description" content="${escapedDescription}">
    <meta name="twitter:url" content="./">
    <meta name="twitter:image" content="./src/assets/icon-512.png">
    <meta name="twitter:image:alt" content="${escapedName}">

    <!-- The share tags stay relative on purpose: this one file runs on :8000,
         through a tunnel and on Pages. 'flet-box build' rewrites og:image,
         og:url, twitter:image and twitter:url to absolute URLs at the site
         origin in the copy it publishes, because a scraper does not resolve
         a relative path the way a browser does. Replace the icon with a real
         cover if you have one: a square icon is what a 'summary' card expects. -->

    <meta name="theme-color" content="${escapeHtmlAttr(themeColor)}">

    <!-- ============================================================
         GOOGLE ADSENSE (optional — disabled by default)

         To monetize this app:
           1. Get approved at https://www.google.com/adsense (you need a
              live domain with your own content first).
           2. Replace ca-pub-XXXXXXXXXXXXXXXX below with your publisher ID.
           3. Activate it: delete this whole comment block but KEEP the
              <script> tag below, so only the live <script> remains in <head>.
           4. Place an <ins class="adsbygoogle"> unit where you want the ad,
              or use the flet-box AdSense widget (see docs/widget/AdSense.md).

         NOTE: ads only work on an approved domain, not on localhost.

    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX"
            crossorigin="anonymous"></script>
    ============================================================ -->

    <style>
        * { -webkit-text-size-adjust: 100%; }
        body { margin: 0; padding: 0; font-family: 'Roboto', system-ui, sans-serif}
        /* The splash follows the reader's colour scheme before any script runs. */
        #fletbox-splash { background: ${SHELL_BRAND}; }
    </style>
    <script type="importmap">
        {
            "imports": {
                "flet-box": "./node_modules/flet-box/src/index.js"
            }
        }
    </script>
</head>
<body>
    <!-- Splash: an optional src/assets/splash-bg.webp blurs to a 5% texture
         behind the icon; without the file the layer removes itself. -->
    <div id="fletbox-splash" style="position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;overflow:hidden">
        <img src="./src/assets/splash-bg.webp" alt="" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.05;filter:blur(28px) saturate(1.3);transform:scale(1.2);pointer-events:none" onerror="this.remove()">
        <img src="./src/assets/icon-512-splash.png" alt="" width="112" height="112" style="position:relative;border-radius:24px" onerror="if(!this.dataset.fbk){this.dataset.fbk='1';this.src='./src/assets/icon-192-splash.png'}else if(!this.dataset.fbk2){this.dataset.fbk2='1';this.src='./src/assets/icon-512.png'}else{this.remove()}">
    </div>
    <div id="root"></div>
    <script>
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('./service-worker.js')
                .then(reg => console.log('Service Worker registered', reg))
                .catch(err => console.log('Service Worker registration error', err));
        }
    </script>
    <script type="module" src="src/app.js"></script>
</body>
</html>`;
};

export const rootScreenJs = () => `// screens/RootScreen.js - welcome stage of the starter demo
import {
    Button,
    Column,
    Container,
    Icon,
    Row,
    Text,
    colors,
    goTo
} from 'flet-box';
import { backgroundGradient } from '../database/backgrounds.js';
import { APP_NAME, APP_VERSION } from '../core/appInfo.js';

const HERO_GRADIENT = 'linear-gradient(135deg, ' + colors.heroFrom + ' 0%, ' + colors.heroTo + ' 100%)';

const IntroRow = ({ icon, title, body }) => Row({
    gap: 12,
    alignItems: 'center',
    children: [
        Container({
            width: 40,
            height: 40,
            borderRadius: 12,
            bgColor: colors.chipBg,
            alignItems: 'center',
            justifyContent: 'center',
            child: Icon({ name: icon, size: 20, color: colors.primary })
        }),
        Column({
            flex: 1,
            gap: 4,
            children: [
                Text({ text: title, size: 14, weight: 600, color: colors.text, align: 'left' }),
                Text({ text: body, size: 12, color: colors.textSecondary, align: 'left' })
            ]
        })
    ]
});

export const RootScreen = () => Container({
    flex: 1,
    bgColor: colors.background,
    gradient: backgroundGradient(),
    bgImage: colors.doodleBackground,
    bgRepeat: 'repeat',
    bgSize: '380px auto',
    bgBlur: 3,
    child: Column({
        flex: 1,
        overflow: 'auto',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        gap: 16,
        children: [
            Container({
                width: '100%',
                maxWidth: 480,
                child: Column({
                    width: '100%',
                    gap: 16,
                    children: [
                        // Brand row
                        Row({
                            justify: 'space-between',
                            alignItems: 'center',
                            children: [
                                Row({
                                    gap: 12,
                                    alignItems: 'center',
                                    children: [
                                        Container({
                                            width: 40,
                                            height: 40,
                                            borderRadius: 12,
                                            gradient: HERO_GRADIENT,
                                            shadow: '0 8px 20px ' + colors.heroShadow,
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            child: Icon({ name: 'rocket_launch', size: 22, color: colors.onHero })
                                        }),
                                        Text({ text: APP_NAME, size: 18, weight: 700, color: colors.text })
                                    ]
                                }),
                                Text({ text: 'v' + APP_VERSION, size: 12, color: colors.textSecondary })
                            ]
                        }),

                        // Welcome
                        Column({
                            width: '100%',
                            gap: 12,
                            children: [
                                Text({
                                    text: 'Welcome to ' + APP_NAME,
                                    size: 32,
                                    weight: 700,
                                    color: colors.text,
                                    align: 'left'
                                }),
                                Text({
                                    text: 'A zero-dependency, vanilla-JS UI framework. Every screen is one function call that returns an element: no JSX, no build step and fully offline.',
                                    size: 16,
                                    color: colors.textSecondary,
                                    align: 'left'
                                })
                            ]
                        }),

                        // Hero stat card
                        Container({
                            width: '100%',
                            padding: 16,
                            borderRadius: 24,
                            gradient: HERO_GRADIENT,
                            shadow: '0 12px 32px ' + colors.heroShadow,
                            child: Column({
                                gap: 8,
                                children: [
                                    Text({ text: 'Runtime dependencies', size: 12, weight: 500, color: colors.onHeroSoft }),
                                    Text({ text: '0', size: 48, weight: 700, color: colors.onHero }),
                                    Text({
                                        text: 'pure ESM · adaptive scaffold · one props object per widget',
                                        size: 12,
                                        color: colors.onHeroSoft
                                    })
                                ]
                            })
                        }),

                        // What this starter includes
                        Container({
                            width: '100%',
                            padding: 16,
                            borderRadius: 20,
                            bgColor: colors.card,
                            border: '1px solid ' + colors.border,
                            child: Column({
                                gap: 12,
                                children: [
                                    Text({
                                        text: 'What you get',
                                        size: 14,
                                        weight: 600,
                                        color: colors.text,
                                        align: 'left'
                                    }),
                                    IntroRow({
                                        icon: 'devices',
                                        title: 'Adaptive shell',
                                        body: 'Bottom bar and drawer on a phone, sidebar on a desktop, chosen on breakpoints.'
                                    }),
                                    IntroRow({
                                        icon: 'palette',
                                        title: 'One design system',
                                        body: 'Dark near-black tokens, an indigo hero and a subtle doodle texture.'
                                    }),
                                    IntroRow({
                                        icon: 'tune',
                                        title: 'Modern Settings',
                                        body: 'Theme, background, icons, bars, language and About, each one wired live.'
                                    })
                                ]
                            })
                        }),

                        // Entry action
                        Button({
                            text: 'Explore the framework',
                            icon: 'arrow_forward',
                            gradient: HERO_GRADIENT,
                            color: colors.onHero,
                            fullWidth: true,
                            height: 48,
                            borderRadius: 16,
                            onPress: () => goTo('/home')
                        }),

                        Text({
                            text: 'Change the demo under src/screens. It is yours.',
                            size: 12,
                            color: colors.textSecondary,
                            align: 'center'
                        })
                    ]
                })
            })
        ]
    })
});

export default RootScreen;
`;

export const homeScreenJs = () => `// screens/HomeScreen.js - dashboard demo in the starter's dark fintech style
// Every number here belongs to the framework scale (4/8/12/16/24/32/40/48/64
// and the type steps), and every color is a theme token, so changing themes or
// tokens repaints the whole page. The gate that enforces it is 'npm run ui'.
import {
    Button,
    Column,
    Container,
    Icon,
    Row,
    Text,
    colors,
    goTo
} from 'flet-box';
import { backgroundGradient } from '../database/backgrounds.js';

const HERO_GRADIENT = 'linear-gradient(135deg, ' + colors.heroFrom + ' 0%, ' + colors.heroTo + ' 100%)';

const SPACING_STEPS = [4, 8, 12, 16, 24, 32, 48, 64];

const TYPE_STEPS = [
    { size: 12, label: 'Caption' },
    { size: 14, label: 'Body' },
    { size: 18, label: 'Title' },
    { size: 24, label: 'Headline' },
    { size: 32, label: 'Display' }
];

const COLOR_ROLES = [
    { token: 'primary', text: 'Brand', note: 'the one action this screen asks for' },
    { token: 'successStrong', text: 'Feedback', note: 'status, never ornament' },
    { token: 'dangerStrong', text: 'Danger', note: 'the red that carries words' }
];

// The framework in four facts, written the way the engine actually works.
const FRAMEWORK_FEATURES = [
    { icon: 'code', text: 'Widgets are calls', note: 'One function call returns a real element: no JSX and no build step.' },
    { icon: 'tune', text: 'Props are the API', note: 'One flat props object; the engine routes every key it knows.' },
    { icon: 'devices', text: 'Adaptive by default', note: 'Bottom bar on a phone, sidebar on a desktop, chosen on breakpoints.' },
    { icon: 'bolt', text: 'Zero runtime dependencies', note: 'ESM only and fully offline: state, routing, theming and motion ship together.' }
];

const QUICK_ACTIONS = [
    { icon: 'info', label: 'About', route: '/about' },
    { icon: 'person', label: 'Profile', route: '/profile' },
    { icon: 'tune', label: 'Settings', route: '/ajustes' },
    { icon: 'palette', label: 'Theme', route: '/ajustes' }
];

const QuickAction = ({ icon, label, onPress }) => Column({
    width: 'auto',
    gap: 8,
    alignItems: 'center',
    children: [
        Container({
            width: 48,
            height: 48,
            borderRadius: 999,
            bgColor: colors.heroChip,
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            onPress,
            child: Icon({ name: icon, size: 22, color: colors.onHero })
        }),
        Text({ text: label, size: 12, weight: 500, color: colors.onHeroSoft })
    ]
});

const FeatureRow = ({ icon, title, note }) => Row({
    gap: 12,
    alignItems: 'center',
    children: [
        Container({
            width: 40,
            height: 40,
            borderRadius: 12,
            bgColor: colors.chipBg,
            alignItems: 'center',
            justifyContent: 'center',
            child: Icon({ name: icon, size: 20, color: colors.primary })
        }),
        Column({
            flex: 1,
            gap: 4,
            children: [
                Text({ text: title, size: 14, weight: 600, color: colors.text, align: 'left' }),
                Text({ text: note, size: 12, color: colors.textSecondary, align: 'left' })
            ]
        })
    ]
});

const SectionCard = ({ title, children }) => Column({
    width: '100%',
    gap: 8,
    children: [
        Text({ text: title, size: 14, weight: 600, color: colors.textSecondary, align: 'left' }),
        Container({
            width: '100%',
            padding: 16,
            borderRadius: 20,
            bgColor: colors.card,
            border: '1px solid ' + colors.border,
            child: Column({ width: '100%', gap: 12, children })
        })
    ]
});

export const HomeScreen = () => {
    return Container({
        flex: 1,
        bgColor: colors.background,
        gradient: backgroundGradient(),
        bgImage: colors.doodleBackground,
        bgRepeat: 'repeat',
        bgSize: '380px auto',
        bgBlur: 3,
        child: Column({
            flex: 1,
            minHeight: 0,
            overflow: 'auto',
            alignItems: 'center',
            padding: 16,
            children: [
                Container({
                    width: '100%',
                    maxWidth: 640,
                    paddingBottom: 24,
                    child: Column({
                        width: '100%',
                        gap: 16,
                        children: [
                            // Header: avatar plate, title and notifications
                            Row({
                                justify: 'space-between',
                                alignItems: 'center',
                                children: [
                                    Row({
                                        gap: 12,
                                        alignItems: 'center',
                                        children: [
                                            Container({
                                                width: 48,
                                                height: 48,
                                                borderRadius: 999,
                                                gradient: HERO_GRADIENT,
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                child: Icon({ name: 'rocket_launch', size: 22, color: colors.onHero })
                                            }),
                                            Column({
                                                gap: 4,
                                                children: [
                                                    Text({ text: 'FletBox demo', size: 24, weight: 700, color: colors.text, align: 'left' }),
                                                    Text({
                                                        text: 'A zero-dependency, vanilla-JS UI framework.',
                                                        size: 12,
                                                        color: colors.textSecondary,
                                                        align: 'left'
                                                    })
                                                ]
                                            })
                                        ]
                                    }),
                                    Container({
                                        width: 48,
                                        height: 48,
                                        borderRadius: 999,
                                        bgColor: colors.card,
                                        border: '1px solid ' + colors.border,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: 'pointer',
                                        onPress: () => goTo('/about'),
                                        child: Icon({ name: 'notifications', size: 22, color: colors.text })
                                    })
                                ]
                            }),

                            // Hero card: the number and the quick actions
                            Container({
                                width: '100%',
                                padding: 16,
                                borderRadius: 24,
                                gradient: HERO_GRADIENT,
                                shadow: '0 12px 32px ' + colors.heroShadow,
                                child: Column({
                                    gap: 16,
                                    children: [
                                        Row({
                                            justify: 'space-between',
                                            alignItems: 'center',
                                            children: [
                                                Text({ text: 'UI framework', size: 12, weight: 500, color: colors.onHeroSoft }),
                                                Icon({ name: 'visibility', size: 20, color: colors.onHeroSoft })
                                            ]
                                        }),
                                        Column({
                                            gap: 8,
                                            children: [
                                                Text({ text: 'FletBox', size: 40, weight: 700, color: colors.onHero, align: 'left' }),
                                                Text({
                                                    text: 'Widgets are calls. Props are the API. One engine turns both into a real element.',
                                                    size: 14,
                                                    color: colors.onHeroSoft,
                                                    align: 'left'
                                                })
                                            ]
                                        }),
                                        Row({
                                            justify: 'space-between',
                                            alignItems: 'center',
                                            children: QUICK_ACTIONS.map((action) =>
                                                QuickAction({
                                                    icon: action.icon,
                                                    label: action.label,
                                                    onPress: () => goTo(action.route)
                                                })
                                            )
                                        })
                                    ]
                                })
                            }),

                            // Framework features
                            SectionCard({
                                title: 'What the framework does',
                                children: FRAMEWORK_FEATURES.map((feature) =>
                                    FeatureRow({ icon: feature.icon, title: feature.text, note: feature.note })
                                )
                            }),

                            // Spacing scale
                            SectionCard({
                                title: 'Spacing scale',
                                children: [
                                    Row({
                                        gap: 12,
                                        alignItems: 'end',
                                        wrap: true,
                                        children: SPACING_STEPS.map((step) =>
                                            Column({
                                                width: 'auto',
                                                gap: 8,
                                                alignItems: 'center',
                                                children: [
                                                    Container({
                                                        width: step,
                                                        height: step,
                                                        borderRadius: 4,
                                                        bgColor: colors.primaryBg,
                                                        border: '1px solid ' + colors.border
                                                    }),
                                                    Text({ text: String(step), size: 12, color: colors.textSecondary })
                                                ]
                                            })
                                        )
                                    }),
                                    Text({
                                        text: 'Framework units, not pixels: raise the browser font size and every square, gap and corner grows with the text.',
                                        size: 12,
                                        color: colors.textSecondary,
                                        align: 'left'
                                    })
                                ]
                            }),

                            // Type scale
                            SectionCard({
                                title: 'Type scale',
                                children: TYPE_STEPS.map((step) =>
                                    Row({
                                        gap: 12,
                                        alignItems: 'center',
                                        children: [
                                            Text({ text: step.label, size: step.size, weight: 700, color: colors.text, align: 'left' }),
                                            Text({ text: String(step.size), size: 12, color: colors.textSecondary })
                                        ]
                                    })
                                )
                            }),

                            // Color roles
                            SectionCard({
                                title: 'Color roles',
                                children: COLOR_ROLES.map((role) =>
                                    Row({
                                        gap: 12,
                                        alignItems: 'center',
                                        padding: 12,
                                        borderRadius: 12,
                                        bgColor: colors.chipBg,
                                        children: [
                                            Icon({ name: 'palette', size: 20, color: colors[role.token] }),
                                            Column({
                                                flex: 1,
                                                gap: 4,
                                                children: [
                                                    Text({ text: role.text, size: 14, weight: 600, color: colors.text, align: 'left' }),
                                                    Text({ text: role.note, size: 12, color: colors.textSecondary, align: 'left' })
                                                ]
                                            }),
                                            Text({ text: role.token, size: 12, color: colors.textSecondary })
                                        ]
                                    })
                                )
                            }),

                            // Entry action
                            Button({
                                text: 'Open Settings',
                                icon: 'tune',
                                gradient: HERO_GRADIENT,
                                color: colors.onHero,
                                fullWidth: true,
                                height: 48,
                                borderRadius: 16,
                                onPress: () => goTo('/ajustes')
                            }),

                            // ===== ADMOB BANNER (optional - uncomment to enable) =====
                            // Uses Google's sample unit id while isTesting is true.
                            // Replace adId with your own banner unit id before going live.
                            // AdMob({
                            //     position: 'bottom',
                            //     isTesting: true,
                            //     // adId: 'ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX',
                            // })
                        ]
                    })
                })
            ]
        })
    });
};

export default HomeScreen;
`;

export const aboutScreenJs = () => `// screens/AboutScreen.js
// Preferences, written the way the rest of the app should be written: state that
// survives a re-render, a control that names itself, validation that speaks
// instead of disabling, and one filled button per screen.
import {
    Container,
    Column,
    Row,
    Text,
    Button,
    Input,
    Dropdown,
    Switch,
    Slider,
    Divider,
    Tooltip,
    ThemePicker,
    Icon,
    SnackBar,
    AlertDialog,
    Storage,
    colors,
    useState,
    setTheme,
    getTheme,
    setBaseFontSize,
    getBaseFontSize,
    listAccents
} from 'flet-box';
import { backgroundGradient } from '../database/backgrounds.js';

// Key-based RAM keeps a value across re-renders and hot reloads; localStorage is
// what keeps a choice across sessions. A preferences screen that writes neither
// is a form that lies, so the size is read back at boot — before the first
// render, and before the draft below seeds itself from the live value.
const storedSize = Storage.getData('baseFontSize');
if (storedSize) setBaseFontSize(storedSize);

const [draftSize, setDraftSize] = useState('prefFontSize', getBaseFontSize());

// The destructive action is built once, at module scope. The dialog puts Cancel
// first on its own: the way out is the first thing the eye lands on.
const resetDialog = AlertDialog({
    title: 'Reset the text size?',
    message: 'It goes back to 16, the size this browser asks for.',
    variant: 'danger',
    confirmText: 'Reset',
    cancelText: 'Keep it',
    onConfirm: () => {
        setDraftSize(16);
        setBaseFontSize(16);
        // Resetting is the absence of a preference, not a new one: the key goes
        // away, so the next boot answers to the browser again.
        Storage.deleteData('baseFontSize');
        SnackBar({ message: 'Text size reset', type: 'success' }).show();
    }
});

// Validation runs before the action, so the error is a message and never a
// disabled button the user has to discover.
const save = (name, region) => {
    if (name.length === 0) {
        return SnackBar({ message: 'Give the profile a name first', type: 'error' }).show();
    }
    const size = draftSize.valueOf();
    setBaseFontSize(size);
    Storage.saveData('baseFontSize', size);
    Storage.saveData('displayName', name);
    Storage.saveData('region', region.valueOf());
    SnackBar({ message: 'Preferences saved', type: 'success' }).show();
};

export const AboutScreen = () => {
    const [name, setName] = useState('prefName', Storage.getData('displayName') || '');
    const [region, setRegion] = useState('prefRegion', Storage.getData('region') || '');
    const isDark = getTheme() === 'dark';
    const size = draftSize.valueOf();

    return Container({
        flex: 1,
        padding: 24,
        overflow: 'auto',
        bgColor: colors.background,
        gradient: backgroundGradient(),
        bgImage: colors.doodleBackground,
        bgRepeat: 'repeat',
        bgSize: '380px auto',
        bgBlur: 3,
        child: Column({
            gap: 24,
            maxWidth: 480,
            margin: '0 auto',
            children: [
                Column({
                    gap: 8,
                    children: [
                        Text({ text: 'Preferences', size: 32, weight: 'bold', color: colors.text }),
                        Text({
                            text: 'Every control writes a real framework value: the slider moves the base font, the whole app rescales, and Save remembers it for the next visit.',
                            size: 16,
                            color: colors.textSecondary
                        })
                    ]
                }),
                Input({
                    label: 'Display name',
                    placeholder: 'How the app should greet you',
                    value: name.valueOf(),
                    required: true,
                    onChange: (value) => setName(value)
                }),
                Dropdown({
                    label: 'Region',
                    options: [
                        { value: 'cl', label: 'Chile' },
                        { value: 'es', label: 'Spain' },
                        { value: 'mx', label: 'Mexico' }
                    ],
                    placeholder: 'Where you are',
                    value: region.valueOf(),
                    onChange: (value) => setRegion(value)
                }),
                Divider(),
                // A toggle that never says what it switches is a mystery control: the
                // label is part of the Switch, and the row is the tap target.
                Switch({
                    label: 'Dark theme',
                    value: isDark,
                    activeColor: colors.primary,
                    onPress: (value) => setTheme(value ? 'dark' : 'light')
                }),
                // The accent is the reader's answer, not the build's. This app opens on
                // the framework palette (no accent is forced at boot) and this row is how they choose one:
                // one square per family, split diagonally into what the hue wears on a light
                // page and what it wears on a dark one, with the tick already on the family
                // painted. A tap repaints every widget on screen and stores the choice, so
                // this does not wait for the Save button below — that keeps the profile.
                // Five squares is a decision; \`listAccents()\` has twelve, so the filter is
                // the brand's answer to what this app is willing to look like.
                Column({
                    gap: 8,
                    children: [
                        Text({ text: 'Accent color', size: 16, weight: 'bold', color: colors.text }),
                        ThemePicker({
                            label: 'Accent color',
                            accents: listAccents().filter((family) =>
                                ['neutral', 'blue', 'teal', 'rose', 'orange'].includes(family.id)
                            ),
                            onChange: (id) =>
                                SnackBar({ message: 'Accent: ' + id, type: 'success' }).show()
                        })
                    ]
                }),
                Column({
                    gap: 8,
                    children: [
                        Row({
                            gap: 12,
                            alignItems: 'center',
                            children: [
                                Text({ text: 'Text size', size: 16, weight: 'bold', color: colors.text }),
                                Text({ text: size + 'px', size: 14, color: colors.textSecondary })
                            ]
                        }),
                        Slider({
                            label: 'Text size',
                            min: 14,
                            max: 22,
                            step: 1,
                            value: size,
                            color: colors.primary,
                            onPress: (value) => setDraftSize(value)
                        }),
                        Text({
                            text: '16 is what the browser asks for. Anything larger is the reader asking to be readable.',
                            size: 14,
                            color: colors.textSecondary
                        })
                    ]
                }),
                Divider(),
                Column({
                    gap: 12,
                    children: [
                        // One filled button per screen: it is the thing this screen asks
                        // for, and it is the only control on the page that stretches —
                        // a full-width target is a decision, not a layout default.
                        Button({
                            text: 'Save preferences',
                            iconLeft: 'check',
                            bgColor: colors.primary,
                            color: colors.onPrimary,
                            fullWidth: true,
                            onPress: () => save(name.valueOf(), region.valueOf())
                        }),
                        Row({
                            gap: 12,
                            alignItems: 'center',
                            children: [
                                // A second, quieter action: text variant, danger token,
                                // and it asks before it destroys.
                                Button({
                                    text: 'Reset the size',
                                    iconLeft: 'restart_alt',
                                    variant: 'text',
                                    color: colors.dangerStrong,
                                    onPress: () => resetDialog.open()
                                }),
                                // An icon alone says nothing; the Tooltip is its name.
                                Tooltip({
                                    text: 'Resetting the size is not undoable from this screen',
                                    position: 'right',
                                    child: Icon({ name: 'help_outline', size: 24, color: colors.textSecondary })
                                })
                            ]
                        })
                    ]
                })
            ]
        })
    });
};

export default AboutScreen;
`;

export const drawerMenuJs = () => `// components/layouts/DrawerMenu.js
import { Drawer, DrawerItem, Container, Column, Text, Icon, colors, closeDrawer } from 'flet-box';
import { t } from '../../core/i18n.js';

export const DrawerMenu = () => {
    return Drawer({
        header: Container({
            padding: 24,
            backgroundColor: colors.surface,
            borderBottom: \`1px solid \${colors.border}\`,
            child: Column({
                gap: 12,
                alignItems: 'center',
                children: [
                    Container({
                        width: 60,
                        height: 60,
                        borderRadius: 999,
                        backgroundColor: colors.primaryBg,
                        justifyContent: 'center',
                        alignItems: 'center',
                        child: Icon({ name: 'rocket_launch', size: 32, color: colors.primary })
                    }),
                    Text({ text: 'FletBox', size: 18, weight: 'bold', color: colors.text }),
                    Text({ text: 'Starter app', size: 12, color: colors.textSecondary })
                ]
            })
        }),
        body: [
            DrawerItem({
                icon: 'palette',
                label: 'FletBox',
                route: '/home',
                onPress: () => closeDrawer()
            }),
            DrawerItem({
                icon: 'tune',
                label: 'Preferences',
                route: '/about',
                onPress: () => closeDrawer()
            }),
            DrawerItem({
                icon: 'home',
                label: 'Start here',
                route: '/',
                onPress: () => closeDrawer()
            })
        ],
        footer: Container({
            padding: 16,
            borderTop: \`1px solid \${colors.border}\`,
            child: Text({
                text: 'Version 1.0.0',
                size: 12,
                color: colors.textSecondary,
                align: 'center'
            })
        })
    });
};

export default DrawerMenu;
`;

export const doodlesJs = () => `// database/doodles.js - doodle backgrounds per theme (banks, money, scales...)
// Patron repetible de trazos finos (banco, billete, balanza, monedas, cartera
// y flechas de cambio) en SVG embebido como data URI. Se pinta muy tenue
// detras del contenido, asi el fondo tiene acabado sin competir con el texto.
// Se usa btoa(): solo caracteres ASCII dentro del SVG (entidades para simbolos).

const svgToDataUri = (svg) => \`data:image/svg+xml;base64,\${btoa(svg)}\`;

const buildDoodleSvg = ({ line, gold, green, o, oGold, oGreen, oText }) => \`
<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 480 480">
  <!-- Banco -->
  <g fill="none" stroke="\${line}" stroke-opacity="\${o}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M54 76 L112 44 L170 76 Z"/>
    <path d="M54 84 H170"/>
    <rect x="68" y="94" width="12" height="50" rx="3"/>
    <rect x="94" y="94" width="12" height="50" rx="3"/>
    <rect x="118" y="94" width="12" height="50" rx="3"/>
    <rect x="144" y="94" width="12" height="50" rx="3"/>
    <path d="M48 154 H176"/>
    <path d="M42 168 H182"/>
    <circle cx="112" cy="63" r="5"/>
  </g>

  <!-- Billete -->
  <g fill="none" stroke="\${green}" stroke-opacity="\${oGreen}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <rect x="176" y="64" width="92" height="56" rx="9"/>
    <circle cx="222" cy="92" r="14"/>
    <circle cx="222" cy="92" r="4.5"/>
    <circle cx="190" cy="78" r="3.5"/>
    <circle cx="254" cy="78" r="3.5"/>
    <circle cx="190" cy="106" r="3.5"/>
    <circle cx="254" cy="106" r="3.5"/>
  </g>

  <!-- Balanza -->
  <g fill="none" stroke="\${gold}" stroke-opacity="\${oGold}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M376 70 V176"/>
    <path d="M348 182 H404"/>
    <path d="M366 182 L376 166 L386 182"/>
    <circle cx="376" cy="62" r="6"/>
    <path d="M306 92 H446"/>
    <path d="M306 92 V116"/>
    <path d="M446 92 V116"/>
    <path d="M282 118 H330"/>
    <path d="M284 118 C288 136 298 144 306 144 C314 144 324 136 328 118"/>
    <path d="M422 118 H470"/>
    <path d="M424 118 C428 136 438 144 446 144 C454 144 464 136 468 118"/>
  </g>

  <!-- Flechas de cambio -->
  <g fill="none" stroke="\${line}" stroke-opacity="\${o}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M196 228 H272"/>
    <path d="M258 216 L274 228 L258 240"/>
    <path d="M284 254 H208"/>
    <path d="M222 242 L206 254 L222 266"/>
  </g>

  <!-- Moneda con euro -->
  <g fill="none" stroke="\${green}" stroke-opacity="\${oGreen}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="116" cy="248" r="26"/>
    <circle cx="116" cy="248" r="19" stroke-dasharray="4 5"/>
  </g>
  <text x="116" y="256" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="700" fill="\${green}" fill-opacity="\${oText}">&#8364;</text>

  <!-- Moneda con dolar -->
  <g fill="none" stroke="\${gold}" stroke-opacity="\${oGold}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="372" cy="248" r="26"/>
    <circle cx="372" cy="248" r="19" stroke-dasharray="4 5"/>
  </g>
  <text x="372" y="256" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="700" fill="\${gold}" fill-opacity="\${oText}">$</text>

  <!-- Cartera -->
  <g fill="none" stroke="\${line}" stroke-opacity="\${o}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <rect x="72" y="306" width="104" height="62" rx="12"/>
    <path d="M148 324 H178 A8 8 0 0 1 186 332 V346 A8 8 0 0 1 178 354 H148 Z"/>
    <circle cx="171" cy="339" r="3.5"/>
    <path d="M72 324 H112"/>
  </g>

  <!-- Mini billete -->
  <g fill="none" stroke="\${green}" stroke-opacity="\${oGreen}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="214" y="308" width="76" height="40" rx="7"/>
    <circle cx="252" cy="328" r="9"/>
  </g>

  <!-- Pila de monedas -->
  <g fill="none" stroke="\${gold}" stroke-opacity="\${oGold}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="402" cy="314" rx="46" ry="14"/>
    <ellipse cx="402" cy="332" rx="46" ry="14"/>
    <ellipse cx="402" cy="350" rx="46" ry="14"/>
    <ellipse cx="402" cy="368" rx="46" ry="14"/>
    <ellipse cx="402" cy="314" rx="22" ry="6"/>
  </g>

  <!-- Detalles sueltos -->
  <g fill="none" stroke="\${line}" stroke-opacity="\${o}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="48" cy="396" r="8"/>
    <circle cx="208" cy="408" r="6"/>
    <path d="M300 416 V432 M292 424 H308"/>
    <path d="M448 208 V224 M440 216 H456"/>
  </g>
</svg>
\`;

const lightDoodleSvg = buildDoodleSvg({
  line: '#1e3a8a',
  gold: '#b45309',
  green: '#047857',
  o: '0.07',
  oGold: '0.07',
  oGreen: '0.06',
  oText: '0.12'
});

const darkDoodleSvg = buildDoodleSvg({
  line: '#9aa0ff',
  gold: '#fbbf24',
  green: '#34d399',
  o: '0.12',
  oGold: '0.10',
  oGreen: '0.09',
  oText: '0.20'
});

export const doodleBackgroundLight = svgToDataUri(lightDoodleSvg);
export const doodleBackgroundDark = svgToDataUri(darkDoodleSvg);
`;

export const themesJs = () => `// database/themes.js
// The design tokens of this starter: dark fintech dashboard by default with a
// readable light mode. Every screen reads colors.* from here, so changing a
// value restyles the whole app at once.
//
// Every widget reads its colors from the framework's tokens (colors.text,
// colors.primary, colors.border...), so a value changed here changes buttons,
// text, inputs, dialogs and every surface at once - no screen has to be
// touched. Theme choice itself is handled by the framework and follows the
// saved or system setting.
import { palettes, registerPalette, getData, saveData, getTheme, applyPalette, setTheme } from 'flet-box';
import { doodleBackgroundLight, doodleBackgroundDark } from './doodles.js';

// Color theme: one entry per token, starting at the framework's own value.
// Replace a value with a color to change it, or delete a line to keep the
// framework's. Any other token of the palette can be added the same way: this
// object is merged over palettes.light / dark.
const themed = (base) => ({
  // Brand: the indigo of the app, worn by buttons, the active tab and links
  primary: '#4f52e8',
  onPrimary: '#ffffff',
  secondary: '#6d5bf5',
  onSecondary: '#ffffff',
  // Text
  text: base.text,
  textSecondary: base.textSecondary,
  textDisabled: base.textDisabled,
  // Surfaces: the page, panels, cards and controls
  background: base.background,
  surface: base.surface,
  card: base.card,
  border: base.border,
  divider: base.divider,
  // Feedback: status only, never decoration
  success: base.success,
  warning: base.warning,
  danger: base.danger,
  error: base.error,
});

// One color theme per mode: a value that reads on white rarely reads on the
// dark page, so they are edited separately.
export const colorTheme = {
  light: themed(palettes.light),
  dark: themed(palettes.dark),
};

// Dark: the near-black dashboard of the design reference. Brand stays indigo
// (never a nearly-white primary) so buttons and active states read like the
// mock; ink on it stays white.
colorTheme.dark.primary = '#5b5ff2';
colorTheme.dark.onPrimary = '#ffffff';
colorTheme.dark.secondary = '#8b7cf8';
colorTheme.dark.onSecondary = '#ffffff';
colorTheme.dark.background = '#0a0a0d';
colorTheme.dark.surface = '#16161c';
colorTheme.dark.card = '#16161c';
colorTheme.dark.border = 'rgba(255, 255, 255, 0.08)';
colorTheme.dark.divider = 'rgba(255, 255, 255, 0.06)';
colorTheme.dark.text = '#ffffff';
colorTheme.dark.textSecondary = '#8e8e99';
colorTheme.dark.textDisabled = '#55555f';
colorTheme.dark.focusRing = '#7c80ff';

// Welcome stage (RootScreen): it sits on its own photo with a dark overlay in
// both modes, so its palette is the same in light and dark. Tokens live here
// so no screen types a colour by hand and check-ui can measure them.
export const landingColors = {
  landingBg: '#090c0f',
  landingInk: '#0e0f0c',
  landingInkSoft: '#454745',
  landingCard: '#ffffff',
  landingOnDark: '#f7f7f2',
  landingOnDarkSoft: '#cececf',
  landingOnDarkMuted: '#9d9e9f',
  landingLime: '#9fe870',
  landingDeepGreen: '#163300',
  landingTile: '#f2fbe9',
  landingMint: '#e2f6d5',
  landingChip: '#d2e6c4'
};

// Both registered palettes carry the landing tokens, so colors.landing* is
// defined whichever mode is on screen.
Object.assign(colorTheme.light, landingColors);
Object.assign(colorTheme.dark, landingColors);

// Frosted glass that follows the theme: white mist in light mode, dark mist
// in dark mode, over a soft brand-tinted backdrop. The screens paint their
// root with \`glass\` + backdropFilter and the cards with \`glassCard\`.
const glassTokens = {
  light: {
    glass: 'rgba(255, 255, 255, 0.72)',
    glassBorder: 'rgba(15, 23, 42, 0.10)',
    glassCard: 'rgba(255, 255, 255, 0.82)',
    fieldBg: 'rgba(15, 23, 42, 0.05)',
    appBackdrop: 'linear-gradient(160deg, #eef2ff 0%, #f8fafc 52%, #ede9fe 100%)'
  },
  dark: {
    glass: 'rgba(13, 16, 26, 0.62)',
    glassBorder: 'rgba(255, 255, 255, 0.12)',
    glassCard: 'rgba(255, 255, 255, 0.06)',
    fieldBg: 'rgba(255, 255, 255, 0.08)',
    appBackdrop: 'linear-gradient(160deg, #0b1026 0%, #090c14 55%, #1a1033 100%)'
  }
};
Object.assign(colorTheme.light, glassTokens.light);
Object.assign(colorTheme.dark, glassTokens.dark);

// Hero card (result / total): the blue-to-violet plate of the concept, with
// white ink in both modes. Shared so no screen writes a gradient by hand.
export const heroColors = {
  heroFrom: '#4b55e8',
  heroTo: '#6e5cf6',
  onHero: '#ffffff',
  onHeroSoft: 'rgba(255, 255, 255, 0.86)',
  heroChip: 'rgba(255, 255, 255, 0.16)',
  heroShadow: 'rgba(79, 82, 232, 0.35)'
};
// Extra tokens used by the dashboard UI: chips, nav indicator, coin badges.
const uiColors = {
  chipBg: 'rgba(255, 255, 255, 0.06)',
  successSoft: 'rgba(52, 211, 153, 0.16)',
  navActiveBg: '#ffffff',
  navActiveIcon: '#0a0a0d',
  navInactive: '#8e8e99',
  coinOrange: '#f7931a',
  coinGreen: '#2ecc71',
  coinBlue: '#627eea'
};
Object.assign(colorTheme.dark, heroColors, uiColors, { surface2: '#1f1f28' });
Object.assign(colorTheme.light, heroColors, uiColors, {
  chipBg: 'rgba(15, 23, 42, 0.05)',
  successSoft: 'rgba(16, 185, 129, 0.12)',
  navActiveBg: '#4f52e8',
  navActiveIcon: '#ffffff',
  navInactive: '#71717a',
  surface2: '#ececf2'
});

// Doodle backgrounds (banks, money, wallets) per theme.
// Screens apply these as bgImage behind a blurred layer in both modes.
colorTheme.light.doodleBackground = doodleBackgroundLight;
colorTheme.dark.doodleBackground = doodleBackgroundDark;

// Doodle opacity per mode: lighter on light, bolder on dark so it shows through glass.
colorTheme.light.doodleOpacity = '0.18';
colorTheme.dark.doodleOpacity = '0.30';

// Keep the dark page on the reference near-black.
colorTheme.dark.background = '#0a0a0d';

export const lightColors = { ...palettes.light, ...colorTheme.light };
export const darkColors = { ...palettes.dark, ...colorTheme.dark };

// Registered under the framework's own palette names: setTheme('light') and
// the system preference both open with these colors.
registerPalette('light', lightColors);
registerPalette('dark', darkColors);

// ── Per-token overrides (Ajustes -> Colores) ───────────────────────────────
// What the color modal writes: token -> color, per mode, stored so it
// survives a restart. The base is kept aside because re-registering over the
// live palette would make every change permanent (an override could never be
// undone).
const BASE = { light: { ...lightColors }, dark: { ...darkColors } };
const OVERRIDES_KEY = 'color-theme-overrides.v1';

export const COLOR_TOKENS = [
  'primary',
  'onPrimary',
  'text',
  'textSecondary',
  'background',
  'surface',
  'card',
  'border',
  'success',
  'warning',
  'danger',
  'focusRing',
];

export const COLOR_TOKEN_LABELS = {
  primary: 'Brand',
  onPrimary: 'On brand',
  text: 'Text',
  textSecondary: 'Soft text',
  background: 'Background',
  surface: 'Panel',
  card: 'Card',
  border: 'Border',
  success: 'Success',
  warning: 'Warning',
  danger: 'Danger',
  focusRing: 'Focus',
};

const readOverrides = () => {
  try {
    return getData(OVERRIDES_KEY) || {};
  } catch {
    return {};
  }
};

const paintOverrides = () => {
  const overrides = readOverrides();
  for (const mode of ['light', 'dark']) {
    registerPalette(mode, { ...BASE[mode], ...(overrides[mode] || {}) });
  }
  applyPalette(getTheme());
};

/** The color a token shows right now (override, else the base). */
export const colorValue = (token, mode = getTheme()) =>
  (readOverrides()[mode] || {})[token] || (BASE[mode] || BASE.light)[token] || '#000000';

/** The colors offered for any token: the palette's families and neutrals. */
export const colorSwatches = (mode = getTheme()) => {
  const base = BASE[mode] || BASE.light;
  const names = [
    'primary',
    'secondary',
    'success',
    'warning',
    'danger',
    'info',
    'focusRing',
    'text',
    'textSecondary',
    'background',
    'surface',
    'card',
    'border',
    'gray200',
    'gray400',
    'gray600',
    'gray800',
  ];
  return [...new Set(names.map((name) => base[name]).filter(Boolean))];
};

export const setColorToken = (token, value) => {
  const mode = getTheme();
  const overrides = readOverrides();
  overrides[mode] = { ...(overrides[mode] || {}), [token]: value };
  saveData(OVERRIDES_KEY, overrides);
  paintOverrides();
};

export const resetColorTheme = () => {
  saveData(OVERRIDES_KEY, {});
  paintOverrides();
};

// Saved overrides apply from the first paint, without flashing the base.
const savedOverrides = readOverrides();
for (const mode of ['light', 'dark']) {
  registerPalette(mode, { ...BASE[mode], ...(savedOverrides[mode] || {}) });
}

// The starter opens in the dark dashboard look until the reader picks otherwise
// in Settings -> Theme.
if (typeof window !== 'undefined') {
  try {
    if (!localStorage.getItem('fletbox-theme')) setTheme('dark');
  } catch {
    // Storage unavailable: the app still runs with the framework default.
  }
}
`;

export const runSh = () => `#!/bin/bash
PORT=8000
BIND="localhost"
echo "🚀 Starting FletBox development server..."
echo "📡 http://$BIND:$PORT"
echo ""
echo "Press Ctrl+C to stop"
python3 -m http.server $PORT --bind $BIND
`;

export const serviceWorkerJs = () => `// service-worker.js - PWA offline support
const CACHE_NAME = 'fletbox-v2';
// Deployment prefix: a worker's own URL always sits at the app root, so this
// is '/' at the host root and '/repo-name/' on a GitHub Pages project site.
// Hard-coded '/' entries would miss every file under a subpath.
const BASE = new URL('./', self.location).pathname;
// The shipped (baked-in) shell, precached so the app opens with no connection.
// loader.js owns a SEPARATE cache ('fletbox-ota') for downloaded bundles.
// loader.js and config.json exist only in the built www/ output: asking
// for them here 404s on every dev root. The fetch handler below caches
// them on first load instead, which keeps offline OTA just as warm.
const PRECACHE = [BASE, BASE + 'index.html', BASE + 'src/app.js'];

self.addEventListener('install', event => {
  event.waitUntil(
    (async() => {
      try {
        const cache = await caches.open(CACHE_NAME);
        const urls = PRECACHE;

        for (const url of urls) {
          try {
            const response = await fetch(url);
            if (response.ok) {
              await cache.put(url, response);
            } else {
              console.log('🔧 [INSTALL] ⚠️ Not cached: ' + url + ' - status: ' + response.status);
            }
          } catch (err) {
            console.log('🔧 [INSTALL] ❌ Error caching ' + url + ':', err.message);
          }
        }

        self.skipWaiting();
      } catch (error) {
        console.error('🔧 [INSTALL] ❌ Fatal error:', error);
      }
    })()
  );
});

self.addEventListener('activate', event => {
  console.log('🔧 [ACTIVATE] Activate event started');

  event.waitUntil(
    (async() => {
      try {
        const cacheNames = await caches.keys();
        for (const cacheName of cacheNames) {
          if (cacheName !== CACHE_NAME && cacheName !== 'fletbox-ota') {
            await caches.delete (cacheName);
          }
        }
        await self.clients.claim();
      } catch (error) {
        console.error('🔧 [ACTIVATE] ❌ Error:', error);
      }
    })()
  );
});

// Hybrid caching:
//  - Static assets (fonts/icons/images/css): cache-first (they are immutable
//    per release and re-fetched only when missing).
//  - Updatable shell (html/js/json, incl. src/app.js + config.json):
//    network-first so a new release is picked up immediately, falling back to
//    the cache when offline. This is what keeps OTA correct: the service worker
//    must never hand back a stale app.js while online.
// Cross-origin requests (the remote OTA config/bundle) are left to the network.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isStatic = /\\.(png|jpe?g|svg|gif|webp|ico|woff2?|ttf|otf|css)$/i.test(url.pathname);

  event.respondWith(
    (async() => {
      const cache = await caches.open(CACHE_NAME);
      if (isStatic) {
        const hit = await cache.match(req);
        if (hit) return hit;
      }

      // A page load that neither the host nor the cache can answer must still
      // boot the app: the router takes the URL from there. Asset requests keep
      // their own failure, because replacing a missing image with a document is
      // how a broken site becomes an undebuggable one.
      const shell = async() => {
        if (req.mode !== 'navigate') return null;
        const cached = await cache.match(BASE + 'index.html');
        if (cached) return cached;
        try {
          const fresh = await fetch(BASE + 'index.html', { cache: 'no-store' });
          return fresh.ok ? fresh : null;
        } catch (err) {
          return null;
        }
      };

      try {
        const fresh = await fetch(req, { cache: 'no-store' });
        if (fresh.ok) {
          cache.put(req, fresh.clone());
          return fresh;
        }
        // A host without SPA rewrites (GitHub Pages, a plain bucket) answers an
        // unknown path with its own 404 page. That is a response, not an error,
        // so a fallback living in the catch below never runs and every reload of
        // a deep link shows "Page not found" while the app is perfectly healthy.
        const fallback = await shell();
        return fallback || fresh;
      } catch (err) {
        const cached = await cache.match(req);
        if (cached) return cached;
        const fallback = await shell();
        if (fallback) return fallback;
        return Response.error();
      }
    })()
  );
});
`;

// Not TypeScript: an editor reads this file and runs its bundled JS language
// service over `flet-box`'s own .d.ts, so a prop autocompletes and a prop that
// does not exist is a squiggle. `bundler` is the resolution an unbundled-ESM
// app needs, and TypeScript 7 removed `node10` outright — an older editor that
// still only knows `node` ignores the whole jsconfig, which is no worse than
// not having one. Nothing here is compiled or installed.
export const jsconfig = () => `{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowJs": true,
    "checkJs": true,
    "strict": false,
    "noEmit": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*.js"],
  "exclude": ["node_modules", "www", "dist"]
}`;

export const packageJson = (name) => `{
  "name": ${JSON.stringify(String(name).toLowerCase())},
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "predev": "flet-box check-api --emit-api && flet-box unpack --all --md",
    "dev": "bash run.sh",
    "verify": "flet-box verify",
    "check": "node scripts/check-app.mjs",
    "ui": "node scripts/check-ui.mjs",
    "fix": "flet-box audit-fix",
    "metrics": "flet-box metrics",
    "api": "flet-box unpack --all --md",
    "build": "flet-box createBundle www",
    "start": "npm run dev",
    "android:init": "npm run build && cap add android && npm run android:icons",
    "android:sync": "npm run build && cap sync android && npm run android:icons",
    "android:icons": "node scripts/sync-android-icons.mjs",
    "android:open": "cap open android",
    "android:run": "cap run android",
    "android:sign": "flet-box build android --release --sign",
    "ios:init": "npm run build && cap add ios && npm run ios:icons",
    "ios:sync": "npm run build && cap sync ios && npm run ios:icons",
    "ios:icons": "node scripts/sync-ios-assets.mjs",
    "ios:open": "cap open ios",
    "ios:run": "cap run ios"
  },
  "dependencies": {
    "@capacitor/android": "^7.0.0",
    "@capacitor/core": "^7.0.0",
    "@capacitor/ios": "^7.0.0",
    "flet-box": "^1.0.0"
  },
  "devDependencies": {
    "@capacitor/cli": "^7.0.0",
    "sharp": "^0.35.5"
  },
  "engines": {
    "node": ">=20.9.0"
  }
}`;

export const capacitorConfig = (appName, appId) => `${JSON.stringify(
  {
    appId,
    appName,
    webDir: "www",
    backgroundColor: SHELL_BRAND,
    server: { androidScheme: "https", iosScheme: "https" },
    // "never" keeps Capacitor's automatic scrollview inset adjustment from
    // zeroing the CSS env(safe-area-inset-*) values the shell relies on;
    // measured on a Dynamic Island simulator: 0px by default, 62px with it.
    ios: { contentInset: "never" },
  },
  null,
  2,
)}\n`;

// The native half of scanMedia()/filterMedia(): a Capacitor plugin over
// MediaStore. It ships as source, not as a dependency, because it has to live
// in the generated Android project (the one `cap add android` makes), and a
// plain Java file next to MainActivity is the whole install.
export const mediaLibraryPluginJava = (appId) => `package ${appId};

import android.Manifest;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.provider.Settings;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * The device's media library for the web layer: MediaStore on Android.
 * The JS half is scanMedia()/filterMedia() in flet-box (src/tools/media.js).
 *
 * Android 13 split storage into per-type grants (READ_MEDIA_AUDIO/VIDEO/IMAGES);
 * older releases use READ_EXTERNAL_STORAGE. Each alias is requested only when
 * the matching type is scanned, and only if the manifest declares it.
 */
@CapacitorPlugin(
    name = "MediaLibrary",
    permissions = {
        @Permission(alias = "audio", strings = { Manifest.permission.READ_MEDIA_AUDIO }),
        @Permission(alias = "video", strings = { Manifest.permission.READ_MEDIA_VIDEO }),
        @Permission(alias = "image", strings = { Manifest.permission.READ_MEDIA_IMAGES }),
        @Permission(alias = "storage", strings = { Manifest.permission.READ_EXTERNAL_STORAGE })
    }
)
public class MediaLibraryPlugin extends Plugin {

    private static final String AUDIO = "audio";
    private static final String COLUMN_DURATION = "duration";

    /** The permission aliases one scan needs. */
    private String[] aliasesFor(String type) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            return new String[] { "storage" };
        }
        if ("video".equals(type)) return new String[] { "video" };
        if ("image".equals(type)) return new String[] { "image" };
        if ("all".equals(type)) return new String[] { AUDIO, "video", "image" };
        return new String[] { AUDIO };
    }

    private boolean granted(String[] aliases) {
        for (String alias : aliases) {
            if (getPermissionState(alias) != PermissionState.GRANTED) return false;
        }
        return true;
    }

    @PluginMethod
    public void scan(PluginCall call) {
        String[] aliases = aliasesFor(call.getString("type", AUDIO));
        if (!granted(aliases)) {
            requestPermissionForAliases(aliases, call, "afterPermission");
            return;
        }
        read(call);
    }

    @PermissionCallback
    private void afterPermission(PluginCall call) {
        // The call keeps its data across the permission dialog.
        if (granted(aliasesFor(call.getString("type", AUDIO)))) read(call);
        else call.reject("permission denied");
    }

    private void read(PluginCall call) {
        String type = call.getString("type", AUDIO);
        JSArray items = new JSArray();
        try {
            if (AUDIO.equals(type) || "all".equals(type)) {
                collect(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, AUDIO, MediaStore.Audio.Media.IS_MUSIC + " != 0", items);
            }
            if ("video".equals(type) || "all".equals(type)) {
                collect(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, "video", null, items);
            }
            if ("image".equals(type) || "all".equals(type)) {
                collect(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, "image", null, items);
            }
        } catch (Exception error) {
            call.reject(error.getMessage() == null ? error.toString() : error.getMessage(), error);
            return;
        }
        JSObject result = new JSObject();
        result.put("items", items);
        call.resolve(result);
    }

    /**
     * Reads one MediaStore collection into \`out\`. Columns are looked up by name
     * per row because each type has its own (ARTIST/ALBUM only exist for audio,
     * DURATION not for images), and a missing one reads as empty.
     */
    private void collect(Uri collection, String type, String selection, JSArray out) {
        ContentResolver resolver = getContext().getContentResolver();
        java.util.List<String> columns = new java.util.ArrayList<>();
        columns.add(MediaStore.MediaColumns._ID);
        columns.add(MediaStore.MediaColumns.TITLE);
        columns.add(MediaStore.MediaColumns.DISPLAY_NAME);
        columns.add(MediaStore.MediaColumns.SIZE);
        columns.add(MediaStore.MediaColumns.MIME_TYPE);
        columns.add(MediaStore.MediaColumns.DATE_ADDED);
        if (!"image".equals(type)) columns.add(COLUMN_DURATION);
        if (AUDIO.equals(type)) {
            columns.add(MediaStore.Audio.Media.ARTIST);
            columns.add(MediaStore.Audio.Media.ALBUM);
        }

        String[] projection = columns.toArray(new String[0]);
        try (Cursor cursor = resolver.query(collection, projection, selection, null, MediaStore.MediaColumns.TITLE + " ASC")) {
            if (cursor == null) return;
            while (cursor.moveToNext()) {
                long id = number(cursor, MediaStore.MediaColumns._ID);
                JSObject item = new JSObject();
                item.put("id", type + ":" + id);
                item.put("type", type);
                item.put("title", text(cursor, MediaStore.MediaColumns.TITLE));
                item.put("fileName", text(cursor, MediaStore.MediaColumns.DISPLAY_NAME));
                item.put("mimeType", text(cursor, MediaStore.MediaColumns.MIME_TYPE));
                item.put("size", number(cursor, MediaStore.MediaColumns.SIZE));
                // DATE_ADDED is seconds; the JS side works in milliseconds.
                item.put("addedAt", number(cursor, MediaStore.MediaColumns.DATE_ADDED) * 1000);
                // MediaStore reports milliseconds; MediaItem.duration is seconds.
                item.put("duration", number(cursor, COLUMN_DURATION) / 1000.0);
                if (AUDIO.equals(type)) {
                    item.put("artist", text(cursor, MediaStore.Audio.Media.ARTIST));
                    item.put("album", text(cursor, MediaStore.Audio.Media.ALBUM));
                }
                // The WebView plays this through Capacitor's content:// server.
                item.put("uri", ContentUris.withAppendedId(collection, id).toString());
                out.put(item);
            }
        }
    }

    private String text(Cursor cursor, String column) {
        int index = cursor.getColumnIndex(column);
        if (index < 0) return "";
        String value = cursor.getString(index);
        return value == null ? "" : value;
    }

    private long number(Cursor cursor, String column) {
        int index = cursor.getColumnIndex(column);
        return index < 0 ? 0 : cursor.getLong(index);
    }

    /**
     * System screens for the "music must not stop" guide in SettingsScreen.
     * MIUI kills backgrounded players unless the app is autostart-allowed
     * and battery unrestricted; the guide can only say so, these open the
     * exact screen. Each falls back to the app-details page.
     */
    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
        intent.setData(Uri.parse("package:" + getContext().getPackageName()));
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            openAppDetails(call);
        }
    }

    @PluginMethod
    public void openAutostartSettings(PluginCall call) {
        Intent intent = new Intent();
        intent.setComponent(new ComponentName(
            "com.miui.securitycenter",
            "com.miui.permcenter.autostart.AutoStartManagementActivity"));
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            openAppDetails(call);
        }
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        openAppDetails(call);
    }

    private void openAppDetails(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
        intent.setData(Uri.parse("package:" + getContext().getPackageName()));
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage() == null ? e.toString() : e.getMessage());
        }
    }
}
`;

export const newPipePluginJava = (appId) => `package ${appId};

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.ActivityCallback;

import org.schabi.newpipe.extractor.Image;
import org.schabi.newpipe.extractor.InfoItem;
import org.schabi.newpipe.extractor.ListExtractor;
import org.schabi.newpipe.extractor.MediaFormat;
import org.schabi.newpipe.extractor.NewPipe;
import org.schabi.newpipe.extractor.ServiceList;
import org.schabi.newpipe.extractor.StreamingService;
import org.schabi.newpipe.extractor.kiosk.KioskExtractor;
import org.schabi.newpipe.extractor.downloader.Downloader;
import org.schabi.newpipe.extractor.downloader.Request;
import org.schabi.newpipe.extractor.downloader.Response;
import org.schabi.newpipe.extractor.localization.ContentCountry;
import org.schabi.newpipe.extractor.localization.Localization;
import org.schabi.newpipe.extractor.search.SearchExtractor;
import org.schabi.newpipe.extractor.services.youtube.YoutubeService;
import org.schabi.newpipe.extractor.stream.AudioStream;
import org.schabi.newpipe.extractor.stream.StreamInfo;
import org.schabi.newpipe.extractor.stream.VideoStream;

import com.yausername.ffmpeg.FFmpeg;
import com.yausername.youtubedl_android.YoutubeDL;
import com.yausername.youtubedl_android.YoutubeDLRequest;
import com.yausername.youtubedl_android.YoutubeDLResponse;
import com.yausername.youtubedl_android.mapper.VideoFormat;
import com.yausername.youtubedl_android.mapper.VideoInfo;
import org.json.JSONArray;
import org.json.JSONObject;
import org.schabi.newpipe.extractor.stream.StreamInfoItem;

import android.content.ContentValues;
import android.content.Intent;
import android.app.Activity;
import android.media.MediaCodec;
import android.media.MediaExtractor;
import android.media.MediaMuxer;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;

import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.activity.result.ActivityResult;

import java.io.BufferedReader;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * YouTube for the web layer, extracted in Kotlin/Java by NewPipe Extractor:
 * no Python, no FFmpeg, no native binaries. The JS half is in
 * src/data/youtube.js (search and stream).
 */
@CapacitorPlugin(name = "NewPipe")
public class NewPipePlugin extends Plugin {

    private static final Pattern VIDEO_ID = Pattern.compile("[?&]v=([A-Za-z0-9_-]{11})");
    private static volatile boolean initialized = false;

    private final ExecutorService executor = Executors.newCachedThreadPool();

    /** Live downloads by their progress id, so cancel() can disconnect them. */
    private final ConcurrentHashMap<String, HttpURLConnection> activeDownloads = new ConcurrentHashMap<>();

    /** Latest percent per download id, for the aggregate notification. */
    private final ConcurrentHashMap<String, Integer> progressById = new ConcurrentHashMap<>();

    /** Downloads the reader paused: the transfer waits, it is not restarted. */
    private final java.util.Set<String> pausedDownloads = java.util.concurrent.ConcurrentHashMap.newKeySet();

    private volatile boolean ytInitialized = false;
    private volatile boolean ytFfmpegInitialized = false;

    /**
     * One-time yt-dlp bootstrap (extracts the bundled Python on first use;
     * ffmpeg is attempted separately so info() still works if it cannot be
     * installed — merging formats is the only feature that needs it).
     */
    private void ensureYtInit() throws Exception {
        if (!ytInitialized) {
            YoutubeDL.getInstance().init(getContext());
            ytInitialized = true;
        }
        if (!ytFfmpegInitialized) {
            try {
                FFmpeg.getInstance().init(getContext());
                ytFfmpegInitialized = true;
            } catch (Exception ignored) {
                // Merging will report yt-dlp's own error if ffmpeg is absent.
            }
        }
    }

    private static String mimeFromExt(String ext, boolean video) {
        String value = ext == null ? "" : ext.toLowerCase(Locale.ROOT);
        switch (value) {
            case "mp4": return video ? "video/mp4" : "audio/mp4";
            case "m4a": return "audio/mp4";
            case "mp3": return "audio/mpeg";
            case "webm": return video ? "video/webm" : "audio/webm";
            case "ogg": case "opus": return "audio/ogg";
            case "mkv": return "video/x-matroska";
            default: return "application/octet-stream";
        }
    }

    /** Text shared into the app ("Share to…"), waiting for the JS side to collect it. */
    private static volatile String pendingSharedText = "";

    /** Called by the host activity for every ACTION_SEND intent it receives. */
    public static void captureSharedText(String text) {
        if (text != null && !text.trim().isEmpty()) pendingSharedText = text.trim();
    }

    /** Hands the pending shared text to JS listeners, if any are attached. */
    public void emitSharedText() {
        String text = pendingSharedText;
        if (text.isEmpty()) return;
        pendingSharedText = "";
        JSObject event = new JSObject();
        event.put("text", text);
        notifyListeners("sharedText", event);
    }

    /** The same file name, numbered ("name (1).mp4") until it is free. */
    private static File uniqueFile(File dir, String name) {
        File candidate = new File(dir, name);
        if (!candidate.exists()) return candidate;
        String stem = name;
        String ext = "";
        int dot = name.lastIndexOf('.');
        if (dot > 0) {
            stem = name.substring(0, dot);
            ext = name.substring(dot);
        }
        for (int n = 1; n < 1000; n++) {
            candidate = new File(dir, stem + " (" + n + ")" + ext);
            if (!candidate.exists()) return candidate;
        }
        return candidate;
    }

    /**
     * NewPipe's HTTP layer. It asks for the same requests a browser makes, so a
     * plain HttpURLConnection with the headers it hands over is enough.
     */
    private static final class FletDownloader extends Downloader {
        @Override
        public Response execute(Request request) throws IOException {
            HttpURLConnection connection = (HttpURLConnection) new URL(request.url()).openConnection();
            connection.setRequestMethod(request.httpMethod());
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(25000);
            for (Map.Entry<String, List<String>> header : request.headers().entrySet()) {
                for (String value : header.getValue()) {
                    connection.addRequestProperty(header.getKey(), value);
                }
            }
            byte[] data = request.dataToSend();
            if (data != null && data.length > 0) {
                connection.setDoOutput(true);
                try (OutputStream out = connection.getOutputStream()) {
                    out.write(data);
                }
            }
            int code = connection.getResponseCode();
            Map<String, List<String>> headers = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
            for (Map.Entry<String, List<String>> header : connection.getHeaderFields().entrySet()) {
                if (header.getKey() != null) headers.put(header.getKey(), header.getValue());
            }
            InputStream input = code >= 400 ? connection.getErrorStream() : connection.getInputStream();
            StringBuilder body = new StringBuilder();
            if (input != null) {
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(input, StandardCharsets.UTF_8))) {
                    char[] buffer = new char[8192];
                    int read;
                    while ((read = reader.read(buffer)) > 0) body.append(buffer, 0, read);
                }
            }
            return new Response(code, connection.getResponseMessage(), headers, body.toString(), connection.getURL().toString());
        }
    }

    private void ensureInit() {
        if (initialized) return;
        synchronized (NewPipePlugin.class) {
            if (initialized) return;
            NewPipe.init(
                new FletDownloader(),
                Localization.fromLocale(Locale.getDefault()),
                new ContentCountry(Locale.getDefault().getCountry())
            );
            initialized = true;
        }
    }

    private interface Action {
        JSObject run() throws Exception;
    }

    private void run(PluginCall call, Action action) {
        executor.execute(() -> {
            try {
                ensureInit();
                call.resolve(action.run());
            } catch (Throwable error) {
                String message = error.getMessage() == null ? error.toString() : error.getMessage();
                if (error instanceof Exception) call.reject(message, (Exception) error);
                else call.reject(message);
            }
        });
    }

    private static String idOf(String url) {
        if (url == null) return "";
        Matcher matcher = VIDEO_ID.matcher(url);
        if (matcher.find()) return matcher.group(1);
        int slash = url.lastIndexOf('/');
        String tail = slash >= 0 ? url.substring(slash + 1) : url;
        return tail.length() == 11 ? tail : "";
    }

    private static String bestThumbnail(List<Image> images) {
        if (images == null || images.isEmpty()) return "";
        Image best = images.get(0);
        for (Image image : images) {
            if (image.getHeight() > best.getHeight()) best = image;
        }
        return best.getUrl();
    }

    @PluginMethod
    public void search(PluginCall call) {
        run(call, () -> {
            String query = call.getString("query", "").trim();
            if (query.isEmpty()) throw new Exception("missing query");
            int limit = Math.max(1, Math.min(call.getInt("limit", 20), 50));
            YoutubeService service = ServiceList.YouTube;
            SearchExtractor extractor = service
                .getSearchExtractor(service.getSearchQHFactory().fromQuery(query, Collections.singletonList("videos"), ""));
            // getInitialPage() reads the answer; fetchPage() is what asks for it.
            extractor.fetchPage();
            ListExtractor.InfoItemsPage<InfoItem> page = extractor.getInitialPage();
            JSArray items = new JSArray();
            for (InfoItem item : page.getItems()) {
                if (items.length() >= limit) break;
                if (!(item instanceof StreamInfoItem)) continue;
                StreamInfoItem stream = (StreamInfoItem) item;
                String id = idOf(stream.getUrl());
                if (id.isEmpty()) continue;
                JSObject entry = new JSObject();
                entry.put("id", id);
                entry.put("title", stream.getName() == null ? "" : stream.getName());
                entry.put("artist", stream.getUploaderName() == null ? "" : stream.getUploaderName());
                entry.put("duration", stream.getDuration());
                entry.put("thumbnail", bestThumbnail(stream.getThumbnails()));
                items.put(entry);
            }
            JSObject result = new JSObject();
            result.put("items", items);
            return result;
        });
    }

    /** The audio stream the app plays/downloads: M4A first, then bitrate. */
    private static AudioStream bestAudio(StreamInfo info) {
        AudioStream best = null;
        long bestScore = Long.MIN_VALUE;
        for (AudioStream audio : info.getAudioStreams()) {
            if (!audio.isUrl() || audio.getUrl() == null || audio.getUrl().isEmpty()) continue;
            long score = (audio.getFormat() == MediaFormat.M4A ? 1_000_000L : 0) + audio.getAverageBitrate();
            if (score > bestScore) {
                bestScore = score;
                best = audio;
            }
        }
        return best;
    }

    @PluginMethod
    public void stream(PluginCall call) {
        run(call, () -> {
            String id = call.getString("id", "");
            if (id == null || !id.matches("[A-Za-z0-9_-]{11}")) throw new Exception("invalid id");
            YoutubeService service = ServiceList.YouTube;
            StreamInfo info = StreamInfo.getInfo(service, "https://www.youtube.com/watch?v=" + id);
            AudioStream best = bestAudio(info);
            if (best == null) throw new Exception("no audio stream");
            JSObject result = new JSObject();
            result.put("url", best.getUrl());
            result.put("bitrate", best.getAverageBitrate());
            result.put("format", best.getFormat() == null ? "" : best.getFormat().getName());
            result.put("mime", best.getFormat() == null ? "" : best.getFormat().getMimeType());
            return result;
        });
    }

    /**
     * Downloads the best audio stream into the app's files directory and
     * resolves with its path; the WebView reads it through Capacitor's file
     * server (convertFileSrc). This is the native half of "Descargar" in
     * src/data/downloads.js, which used to call a YtDlp plugin that no APK
     * ever shipped — so downloads always failed on device.
     */
    @PluginMethod
    public void download(PluginCall call) {
        run(call, () -> {
            String id = call.getString("id", "");
            if (id == null || !id.matches("[A-Za-z0-9_-]{11}")) throw new Exception("invalid id");
            YoutubeService service = ServiceList.YouTube;
            StreamInfo info = StreamInfo.getInfo(service, "https://www.youtube.com/watch?v=" + id);
            AudioStream best = bestAudio(info);
            if (best == null) throw new Exception("no audio stream");
            String ext = best.getFormat() == MediaFormat.M4A ? "m4a" : "audio";
            File dir = new File(getContext().getFilesDir(), "downloads");
            if (!dir.exists()) dir.mkdirs();
            File out = uniqueFile(dir, id + "." + ext);
            downloadTo(best.getUrl(), out, id);
            DownloadService.notifyDone(getContext());
            JSObject result = new JSObject();
            result.put("ok", true);
            result.put("path", out.getAbsolutePath());
            result.put("format", best.getFormat() == null ? "" : best.getFormat().getName());
            result.put("size", out.length());
            return result;
        });
    }

    /** Starts the foreground download service (screen-off downloads survive). */
    private void ensureDownloadService() {
        try {
            Intent intent = new Intent(getContext(), DownloadService.class);
            if (Build.VERSION.SDK_INT >= 26) {
                ContextCompat.startForegroundService(getContext(), intent);
            } else {
                getContext().startService(intent);
            }
        } catch (Exception ignored) {
            // Below API 26 there is no foreground-service start rule to obey;
            // a failed start only loses the notification, never the download.
        }
    }

    /** Refreshes (or, when the last download finishes, stops) the notification. */
    private void updateDownloadNotification() {
        if (activeDownloads.isEmpty()) {
            DownloadService.stopNow(getContext());
            return;
        }
        int percent = -1;
        if (!progressById.isEmpty()) {
            int sum = 0;
            for (Integer value : progressById.values()) sum += value;
            percent = sum / progressById.size();
        }
        DownloadService.update("Descargando " + activeDownloads.size() + " archivo(s)", percent);
    }

    /**
     * Streams one URL to a file, reporting dlProgress percentages by id.
     * Registered in activeDownloads so cancel() can disconnect it; a failed
     * or cancelled transfer deletes its partial file instead of leaving a
     * corrupt download behind.
     */
    private void downloadTo(String url, File out, String id) throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
        connection.setConnectTimeout(15000);
        connection.setReadTimeout(120000);
        activeDownloads.put(id, connection);
        progressById.put(id, 0);
        ensureDownloadService();
        updateDownloadNotification();
        try {
            int code = connection.getResponseCode();
            if (code != 200) throw new Exception("http " + code);
            long total = connection.getContentLengthLong();
            long received = 0;
            int lastPercent = -1;
            try (InputStream in = connection.getInputStream(); OutputStream os = new FileOutputStream(out)) {
                byte[] buffer = new byte[8192];
                int read;
                while ((read = in.read(buffer)) > 0) {
                    // Paused: hold the bytes here. The connection stays open, so
                    // continuing resumes the same transfer instead of restarting.
                    while (pausedDownloads.contains(id) && activeDownloads.containsKey(id)) {
                        try {
                            Thread.sleep(200);
                        } catch (InterruptedException ignored) {
                        }
                    }
                    os.write(buffer, 0, read);
                    received += read;
                    if (total > 0) {
                        int percent = (int) Math.min(99, received * 100 / total);
                        if (percent != lastPercent) {
                            lastPercent = percent;
                            progressById.put(id, percent);
                            updateDownloadNotification();
                            JSObject progress = new JSObject();
                            progress.put("id", id);
                            progress.put("progress", percent);
                            notifyListeners("dlProgress", progress);
                        }
                    }
                }
            }
        } catch (Exception error) {
            out.delete();
            throw error;
        } finally {
            activeDownloads.remove(id, connection);
            progressById.remove(id);
            connection.disconnect();
            updateDownloadNotification();
        }
    }

    /**
     * Everything a downloader UI needs to offer choices: metadata, the audio
     * streams, the muxed (audio+video in one file) video streams and the
     * adaptive video-only streams (for the mux() HD path). Any NewPipe
     * extractor service may answer — YouTube first, then SoundCloud,
     * Bandcamp, PeerTube and MediaCCC — by trying each service's link
     * handler against the URL; a bare 11-char YouTube id is accepted too.
     */
    @PluginMethod
    public void info(PluginCall call) {
        run(call, () -> {
            String input = call.getString("url", "");
            if (input == null || input.isEmpty()) input = call.getString("id", "");
            String ytId = idOf(input);
            String watchUrl = input.startsWith("http") ? input : "https://www.youtube.com/watch?v=" + input;
            StreamInfo info = null;
            String lastError = "";
            for (StreamingService service : ServiceList.all()) {
                try {
                    info = StreamInfo.getInfo(service, watchUrl);
                    break;
                } catch (Exception error) {
                    lastError = error.getMessage() == null ? "" : error.getMessage();
                }
            }
            if (info == null) throw new Exception("no extractor for this link" + (lastError.isEmpty() ? "" : ": " + lastError));
            JSObject result = new JSObject();
            result.put("id", ytId.isEmpty() ? watchUrl : ytId);
            result.put("sourceUrl", watchUrl);
            result.put("title", info.getName() == null ? "" : info.getName());
            result.put("artist", info.getUploaderName() == null ? "" : info.getUploaderName());
            result.put("duration", info.getDuration());
            result.put("thumbnail", bestThumbnail(info.getThumbnails()));
            JSArray audios = new JSArray();
            for (AudioStream audio : info.getAudioStreams()) {
                if (!audio.isUrl() || audio.getUrl() == null || audio.getUrl().isEmpty()) continue;
                JSObject entry = new JSObject();
                entry.put("format", audio.getFormat() == null ? "" : audio.getFormat().getName());
                entry.put("mime", audio.getFormat() == null ? "" : audio.getFormat().getMimeType());
                entry.put("bitrate", audio.getAverageBitrate());
                entry.put("size", audio.getItagItem() == null ? -1 : audio.getItagItem().getContentLength());
                entry.put("url", audio.getUrl());
                audios.put(entry);
            }
            result.put("audioStreams", audios);
            JSArray videos = new JSArray();
            for (VideoStream video : info.getVideoStreams()) {
                if (video.isVideoOnly() || !video.isUrl() || video.getUrl() == null || video.getUrl().isEmpty()) continue;
                JSObject entry = new JSObject();
                entry.put("resolution", video.getResolution() == null ? "" : video.getResolution());
                entry.put("width", video.getWidth());
                entry.put("height", video.getHeight());
                entry.put("fps", video.getFps());
                entry.put("format", video.getFormat() == null ? "" : video.getFormat().getName());
                entry.put("mime", video.getFormat() == null ? "" : video.getFormat().getMimeType());
                entry.put("bitrate", video.getBitrate());
                entry.put("size", video.getItagItem() == null ? -1 : video.getItagItem().getContentLength());
                entry.put("url", video.getUrl());
                videos.put(entry);
            }
            result.put("videoStreams", videos);
            JSArray videoOnly = new JSArray();
            for (VideoStream video : info.getVideoOnlyStreams()) {
                if (!video.isUrl() || video.getUrl() == null || video.getUrl().isEmpty()) continue;
                JSObject entry = new JSObject();
                entry.put("resolution", video.getResolution() == null ? "" : video.getResolution());
                entry.put("width", video.getWidth());
                entry.put("height", video.getHeight());
                entry.put("fps", video.getFps());
                entry.put("format", video.getFormat() == null ? "" : video.getFormat().getName());
                entry.put("mime", video.getFormat() == null ? "" : video.getFormat().getMimeType());
                entry.put("bitrate", video.getBitrate());
                entry.put("size", video.getItagItem() == null ? -1 : video.getItagItem().getContentLength());
                entry.put("url", video.getUrl());
                videoOnly.put(entry);
            }
            result.put("videoOnlyStreams", videoOnly);
            return result;
        });
    }

    /**
     * Downloads one already-resolved stream URL (from info) into
     * files/downloads/<kind>/ under a caller-chosen file name, reporting
     * the same dlProgress events as download. The URL comes from the app
     * itself moments earlier — stream URLs expire, so they are never stored.
     */
    @PluginMethod
    public void downloadUrl(PluginCall call) {
        run(call, () -> {
            String url = call.getString("url", "");
            if (url == null || url.isEmpty()) throw new Exception("missing url");
            String id = call.getString("id", "download");
            String kind = call.getString("kind", "misc");
            if (!"audio".equals(kind) && !"video".equals(kind)) kind = "misc";
            String safeName = call.getString("fileName", "download.bin")
                .replaceAll("[^A-Za-z0-9._ -]", "_").trim();
            if (safeName.isEmpty() || safeName.equals(".") || safeName.equals("..")) safeName = "download.bin";
            File dir = new File(getContext().getFilesDir(), "downloads/" + kind);
            if (!dir.exists()) dir.mkdirs();
            File out = uniqueFile(dir, safeName);
            downloadTo(url, out, id);
            DownloadService.notifyDone(getContext());
            JSObject result = new JSObject();
            result.put("ok", true);
            result.put("path", out.getAbsolutePath());
            result.put("size", out.length());
            return result;
        });
    }

    /** Disconnects a running download by its progress id (partial file removed). */
    @PluginMethod
    public void cancel(PluginCall call) {
        run(call, () -> {
            String id = call.getString("id", "");
            pausedDownloads.remove(id);
            HttpURLConnection connection = activeDownloads.remove(id);
            if (connection != null) connection.disconnect();
            boolean ytCancelled = false;
            try {
                ytCancelled = YoutubeDL.getInstance().destroyProcessById(id);
            } catch (Exception ignored) {
                // yt-dlp may simply not be initialized for this id.
            }
            JSObject result = new JSObject();
            result.put("cancelled", connection != null || ytCancelled);
            return result;
        });
    }

    /** Holds a running download: the reader loop waits before writing more. */
    @PluginMethod
    public void pause(PluginCall call) {
        String id = call.getString("id", "");
        if (id != null) pausedDownloads.add(id);
        JSObject result = new JSObject();
        result.put("paused", true);
        call.resolve(result);
    }

    /** Lets a paused download continue from where it stopped. */
    @PluginMethod
    public void resume(PluginCall call) {
        String id = call.getString("id", "");
        if (id != null) pausedDownloads.remove(id);
        JSObject result = new JSObject();
        result.put("paused", false);
        call.resolve(result);
    }

    /**
     * Deletes a file this plugin wrote (an entry removed from the queue). The
     * path is the one download/downloadUrl/ytDownload resolved with; nothing
     * outside the app's own files should ever be passed here.
     */
    @PluginMethod
    public void delete(PluginCall call) {
        String path = call.getString("path", "");
        boolean deleted = false;
        if (path != null && !path.isEmpty()) {
            File file = new File(path);
            if (file.exists()) deleted = file.delete();
        }
        JSObject result = new JSObject();
        result.put("deleted", deleted);
        call.resolve(result);
    }

    /**
     * Opens a finished file with the system player. The app's FileProvider
     * exposes its files dir (res/xml/file_paths.xml), so the player receives a
     * content:// URI it is allowed to read.
     */
    @PluginMethod
    public void open(PluginCall call) {
        String path = call.getString("path", "");
        String mime = call.getString("mime", "");
        if (path == null || path.isEmpty()) {
            call.reject("missing path");
            return;
        }
        try {
            File file = new File(path);
            Uri uri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                file
            );
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(uri, mime == null || mime.isEmpty() ? "video/*" : mime);
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject result = new JSObject();
            result.put("ok", true);
            call.resolve(result);
        } catch (Exception error) {
            String message = error.getMessage() == null ? error.toString() : error.getMessage();
            call.reject("No se pudo abrir: " + message);
        }
    }

    /**
     * Opens the in-app browser and resolves with the URL the reader picked
     * there ("Descargar" on the page they were watching).
     */
    @PluginMethod
    public void openBrowser(PluginCall call) {
        Intent intent = new Intent(getContext(), BrowserActivity.class);
        intent.putExtra(BrowserActivity.EXTRA_URL, call.getString("url", "https://www.youtube.com"));
        startActivityForResult(call, intent, "browserResult");
    }

    @ActivityCallback
    private void browserResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.reject("cancelled");
            return;
        }
        JSObject out = new JSObject();
        out.put("url", result.getData().getStringExtra(BrowserActivity.RESULT_URL));
        out.put("media", result.getData().getStringExtra(BrowserActivity.RESULT_MEDIA));
        call.resolve(out);
    }

    /** Consumes text shared into the app via ACTION_SEND (empty when none). */
    @PluginMethod
    public void getSharedText(PluginCall call) {
        run(call, () -> {
            String text = pendingSharedText;
            pendingSharedText = "";
            JSObject result = new JSObject();
            result.put("text", text);
            return result;
        });
    }

    /**
     * Copies a finished private download into the public Downloads folder
     * (Download/VideoTouch/) where file managers and other apps can see it.
     * API 29+ goes through MediaStore with IS_PENDING; older versions write
     * the public directory directly (WRITE_EXTERNAL_STORAGE, maxSdk 28).
     */
    @PluginMethod
    public void publish(PluginCall call) {
        run(call, () -> {
            String path = call.getString("path", "");
            String kind = call.getString("kind", "misc");
            File source = new File(path);
            if (!source.exists()) throw new Exception("downloaded file not found");
            String name = source.getName();
            String lower = name.toLowerCase(Locale.ROOT);
            String mime = lower.endsWith(".mp4") ? "video/mp4"
                : lower.endsWith(".webm") ? ("audio".equals(kind) ? "audio/webm" : "video/webm")
                : lower.endsWith(".m4a") ? "audio/mp4"
                : lower.endsWith(".mp3") ? "audio/mpeg"
                : (lower.endsWith(".ogg") || lower.endsWith(".opus")) ? "audio/ogg"
                : "application/octet-stream";
            JSObject result = new JSObject();
            if (Build.VERSION.SDK_INT < 29) {
                File dir = new File(
                    Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
                    "VideoTouch"
                );
                if (!dir.exists()) dir.mkdirs();
                File dest = uniqueFile(dir, name);
                try (InputStream in = new FileInputStream(source); OutputStream os = new FileOutputStream(dest)) {
                    byte[] buffer = new byte[8192];
                    int read;
                    while ((read = in.read(buffer)) > 0) os.write(buffer, 0, read);
                }
                result.put("path", dest.getAbsolutePath());
                return result;
            }
            ContentValues values = new ContentValues();
            values.put(MediaStore.Downloads.DISPLAY_NAME, name);
            values.put(MediaStore.Downloads.MIME_TYPE, mime);
            values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/VideoTouch/");
            values.put(MediaStore.Downloads.IS_PENDING, 1);
            Uri uri = getContext().getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) throw new Exception("could not create downloads entry");
            try (InputStream in = new FileInputStream(source);
                 OutputStream os = getContext().getContentResolver().openOutputStream(uri)) {
                if (os == null) throw new Exception("could not open downloads entry");
                byte[] buffer = new byte[8192];
                int read;
                while ((read = in.read(buffer)) > 0) os.write(buffer, 0, read);
            }
            values.clear();
            values.put(MediaStore.Downloads.IS_PENDING, 0);
            getContext().getContentResolver().update(uri, values, null, null);
            result.put("uri", uri.toString());
            result.put("name", name);
            return result;
        });
    }

    /** First track of the wanted kind (video/* or audio/*), or -1. */
    private static int selectTrack(MediaExtractor extractor, boolean video) {
        for (int i = 0; i < extractor.getTrackCount(); i++) {
            String mime = extractor.getTrackFormat(i).getString(android.media.MediaFormat.KEY_MIME);
            if (mime != null && mime.startsWith(video ? "video/" : "audio/")) return i;
        }
        return -1;
    }

    /** Reads one sample into the buffer; false at end of stream. */
    private static boolean advanceSample(MediaExtractor extractor, java.nio.ByteBuffer buffer, MediaCodec.BufferInfo info) {
        int size = extractor.readSampleData(buffer, 0);
        if (size < 0) return false;
        info.set(0, size, Math.max(0, extractor.getSampleTime()), extractor.getSampleFlags());
        extractor.advance();
        return true;
    }

    /**
     * Muxes one video-only file and one audio file into a single MP4 with
     * MediaMuxer (the HD path: YouTube serves 1080p+ video-only, which only
     * becomes a playable single file once its audio track is merged in).
     * Samples are interleaved by presentation time so sync is preserved;
     * progress reports on the dlProgress channel as the muxing id. MP4
     * output means AVC/HEVC video and AAC audio — the JS side only offers
     * this path for MP4+M4A pairs.
     */
    @PluginMethod
    public void mux(PluginCall call) {
        run(call, () -> {
            File videoFile = new File(call.getString("videoPath", ""));
            File audioFile = new File(call.getString("audioPath", ""));
            if (!videoFile.exists() || !audioFile.exists()) throw new Exception("source file not found");
            String id = call.getString("id", "mux");
            String name = call.getString("fileName", "video.mp4");
            if (!name.toLowerCase(Locale.ROOT).endsWith(".mp4")) name = name + ".mp4";
            File dir = new File(getContext().getFilesDir(), "downloads/video");
            if (!dir.exists()) dir.mkdirs();
            File out = uniqueFile(dir, name);
            MediaExtractor videoExtractor = new MediaExtractor();
            MediaExtractor audioExtractor = new MediaExtractor();
            MediaMuxer muxer = null;
            try {
                videoExtractor.setDataSource(videoFile.getAbsolutePath());
                audioExtractor.setDataSource(audioFile.getAbsolutePath());
                int videoTrack = selectTrack(videoExtractor, true);
                int audioTrack = selectTrack(audioExtractor, false);
                if (videoTrack < 0 || audioTrack < 0) throw new Exception("missing audio or video track");
                muxer = new MediaMuxer(out.getAbsolutePath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
                int videoOut = muxer.addTrack(videoExtractor.getTrackFormat(videoTrack));
                int audioOut = muxer.addTrack(audioExtractor.getTrackFormat(audioTrack));
                muxer.start();
                videoExtractor.selectTrack(videoTrack);
                audioExtractor.selectTrack(audioTrack);
                long durationUs = -1;
                try {
                    durationUs = videoExtractor.getTrackFormat(videoTrack).getLong(android.media.MediaFormat.KEY_DURATION);
                } catch (Exception ignored) {
                    durationUs = -1;
                }
                java.nio.ByteBuffer videoBuffer = java.nio.ByteBuffer.allocate(4 * 1024 * 1024);
                java.nio.ByteBuffer audioBuffer = java.nio.ByteBuffer.allocate(4 * 1024 * 1024);
                MediaCodec.BufferInfo videoInfo = new MediaCodec.BufferInfo();
                MediaCodec.BufferInfo audioInfo = new MediaCodec.BufferInfo();
                boolean hasVideo = advanceSample(videoExtractor, videoBuffer, videoInfo);
                boolean hasAudio = advanceSample(audioExtractor, audioBuffer, audioInfo);
                int lastPercent = -1;
                while (hasVideo || hasAudio) {
                    if (hasAudio && (!hasVideo || audioInfo.presentationTimeUs <= videoInfo.presentationTimeUs)) {
                        audioBuffer.position(0);
                        audioBuffer.limit(audioInfo.size);
                        muxer.writeSampleData(audioOut, audioBuffer, audioInfo);
                        hasAudio = advanceSample(audioExtractor, audioBuffer, audioInfo);
                    } else {
                        videoBuffer.position(0);
                        videoBuffer.limit(videoInfo.size);
                        muxer.writeSampleData(videoOut, videoBuffer, videoInfo);
                        if (durationUs > 0) {
                            int percent = (int) Math.min(99, videoInfo.presentationTimeUs * 100 / durationUs);
                            if (percent != lastPercent) {
                                lastPercent = percent;
                                JSObject progress = new JSObject();
                                progress.put("id", id);
                                progress.put("progress", percent);
                                notifyListeners("dlProgress", progress);
                            }
                        }
                        hasVideo = advanceSample(videoExtractor, videoBuffer, videoInfo);
                    }
                }
                muxer.stop();
            } catch (Exception error) {
                out.delete();
                throw error;
            } finally {
                if (muxer != null) {
                    try { muxer.release(); } catch (Exception ignored) {}
                }
                videoExtractor.release();
                audioExtractor.release();
            }
            JSObject result = new JSObject();
            result.put("ok", true);
            result.put("path", out.getAbsolutePath());
            result.put("size", out.length());
            return result;
        });
    }

    /** The YouTube default kiosk (trending) as search-shaped items. */
    @PluginMethod
    public void trending(PluginCall call) {
        run(call, () -> {
            int limit = Math.max(1, Math.min(call.getInt("limit", 20), 50));
            YoutubeService service = ServiceList.YouTube;
            KioskExtractor extractor = service.getKioskList().getDefaultKioskExtractor();
            extractor.fetchPage();
            ListExtractor.InfoItemsPage<InfoItem> page = extractor.getInitialPage();
            JSArray items = new JSArray();
            for (InfoItem item : page.getItems()) {
                if (items.length() >= limit) break;
                if (!(item instanceof StreamInfoItem)) continue;
                StreamInfoItem stream = (StreamInfoItem) item;
                String id = idOf(stream.getUrl());
                if (id.isEmpty()) continue;
                JSObject entry = new JSObject();
                entry.put("id", id);
                entry.put("title", stream.getName() == null ? "" : stream.getName());
                entry.put("artist", stream.getUploaderName() == null ? "" : stream.getUploaderName());
                entry.put("duration", stream.getDuration());
                entry.put("thumbnail", bestThumbnail(stream.getThumbnails()));
                items.put(entry);
            }
            JSObject result = new JSObject();
            result.put("items", items);
            return result;
        });
    }

    /**
     * Multi-site info via yt-dlp for everything NewPipe does not cover
     * (TikTok, Instagram, Facebook, Vimeo…). Same result shape as info():
     * audioStreams / videoStreams (muxed) / videoOnlyStreams, each entry
     * carrying its yt-dlp format_id so ytDownload can ask for exactly it.
     */
    @PluginMethod
    public void ytInfo(PluginCall call) {
        run(call, () -> {
            String url = call.getString("url", "");
            if (url == null || url.isEmpty()) throw new Exception("missing url");
            ensureYtInit();
            VideoInfo info = YoutubeDL.getInstance().getInfo(url);
            JSObject result = new JSObject();
            result.put("id", info.getId() == null ? "" : info.getId());
            result.put("sourceUrl", info.getWebpageUrl() == null ? url : info.getWebpageUrl());
            result.put("title", info.getTitle() == null ? "" : info.getTitle());
            result.put("artist", info.getUploader() == null ? "" : info.getUploader());
            result.put("duration", info.getDuration());
            result.put("thumbnail", info.getThumbnail() == null ? "" : info.getThumbnail());
            JSArray audios = new JSArray();
            JSArray videos = new JSArray();
            JSArray videoOnly = new JSArray();
            if (info.getFormats() != null) {
                for (VideoFormat format : info.getFormats()) {
                    if (format.getUrl() == null || format.getUrl().isEmpty()) continue;
                    boolean hasVideo = format.getVcodec() != null && !"none".equalsIgnoreCase(format.getVcodec());
                    boolean hasAudio = format.getAcodec() != null && !"none".equalsIgnoreCase(format.getAcodec());
                    if (!hasVideo && !hasAudio) continue;
                    JSObject entry = new JSObject();
                    entry.put("ytFormatId", format.getFormatId() == null ? "" : format.getFormatId());
                    entry.put("format", format.getExt() == null ? "" : format.getExt());
                    entry.put("mime", mimeFromExt(format.getExt(), hasVideo));
                    entry.put("bitrate", hasVideo ? format.getTbr() : format.getAbr());
                    entry.put("size", format.getFileSize() > 0 ? format.getFileSize() : format.getFileSizeApproximate());
                    entry.put("width", format.getWidth());
                    entry.put("height", format.getHeight());
                    entry.put("fps", format.getFps());
                    entry.put("resolution", format.getHeight() > 0 ? format.getHeight() + "p" : "");
                    entry.put("url", format.getUrl());
                    if (hasVideo && hasAudio) videos.put(entry);
                    else if (hasVideo) videoOnly.put(entry);
                    else audios.put(entry);
                }
            }
            result.put("audioStreams", audios);
            result.put("videoStreams", videos);
            result.put("videoOnlyStreams", videoOnly);
            return result;
        });
    }

    /**
     * A playlist, channel, album or set: yt-dlp runs with --flat-playlist -J
     * and every entry it reports comes back (no cap, the list is the list),
     * each one {id, title, artist, duration, thumbnail, url}. The result
     * carries kind:"playlist" so the app can tell a list from one video.
     */
    @PluginMethod
    public void ytPlaylist(PluginCall call) {
        run(call, () -> {
            String url = call.getString("url", "");
            if (url == null || url.isEmpty()) throw new Exception("missing url");
            ensureYtInit();
            YoutubeDLRequest request = new YoutubeDLRequest(url);
            request.addOption("-J");
            request.addOption("--flat-playlist");
            request.addOption("--no-warnings");
            YoutubeDLResponse response = YoutubeDL.getInstance().execute(request);
            String out = response.getOut();
            JSONObject data = new JSONObject(out == null || out.trim().isEmpty() ? "{}" : out.trim());
            JSONArray entries = data.optJSONArray("entries");
            JSArray items = new JSArray();
            if (entries != null) {
                for (int i = 0; i < entries.length(); i++) {
                    Object raw = entries.opt(i);
                    if (!(raw instanceof JSONObject)) continue;
                    JSONObject entry = (JSONObject) raw;
                    String id = entry.optString("id", "");
                    String entryUrl = entry.optString("webpage_url", entry.optString("url", ""));
                    if (id.isEmpty() && entryUrl.isEmpty()) continue;
                    JSObject item = new JSObject();
                    item.put("id", id);
                    item.put("title", entry.optString("title", ""));
                    item.put("artist", entry.optString("channel",
                            entry.optString("uploader", entry.optString("creator", ""))));
                    item.put("duration", entry.optDouble("duration", 0));
                    String thumb = entry.optString("thumbnail", "");
                    JSONArray thumbs = entry.optJSONArray("thumbnails");
                    if (thumbs != null && thumbs.length() > 0) {
                        int bestWidth = -1;
                        for (int t = 0; t < thumbs.length(); t++) {
                            JSONObject candidate = thumbs.optJSONObject(t);
                            if (candidate == null) continue;
                            String candidateUrl = candidate.optString("url", "");
                            int width = candidate.optInt("width", 0);
                            if (!candidateUrl.isEmpty() && width >= bestWidth) {
                                bestWidth = width;
                                thumb = candidateUrl;
                            }
                        }
                    }
                    if (thumb.isEmpty() && id.matches("[A-Za-z0-9_-]{11}")) {
                        thumb = "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
                    }
                    item.put("thumbnail", thumb);
                    item.put("url", entryUrl);
                    items.put(item);
                }
            }
            JSObject result = new JSObject();
            result.put("kind", "playlist");
            result.put("id", data.optString("id", ""));
            result.put("title", data.optString("title", "Lista"));
            result.put("artist", data.optString("channel", data.optString("uploader", "")));
            result.put("itemCount", items.length());
            result.put("entries", items);
            return result;
        });
    }

    /**
     * Downloads through yt-dlp itself: formatId is a yt-dlp -f selector
     * (a single format id, or "videoId+audioId" to merge with ffmpeg into
     * MP4). Progress is reported on dlProgress by polling the output
     * folder size against expectedSize when known; cancel(id) destroys the
     * yt-dlp process (the id is the process id).
     */
    @PluginMethod
    public void ytDownload(PluginCall call) {
        run(call, () -> {
            String url = call.getString("url", "");
            if (url == null || url.isEmpty()) throw new Exception("missing url");
            String id = call.getString("id", "yt");
            String kind = call.getString("kind", "misc");
            if (!"audio".equals(kind) && !"video".equals(kind)) kind = "misc";
            String baseName = call.getString("fileName", "download")
                .replaceAll("[^A-Za-z0-9._ -]", "_").trim();
            if (baseName.isEmpty()) baseName = "download";
            long expected = call.getLong("expectedSize", -1L);
            ensureYtInit();
            File dir = new File(getContext().getFilesDir(), "downloads/" + kind);
            if (!dir.exists()) dir.mkdirs();
            long baseline = 0;
            File[] before = dir.listFiles();
            if (before != null) {
                for (File file : before) baseline += file.length();
            }
            final long baselineTotal = baseline;
            YoutubeDLRequest request = new YoutubeDLRequest(url);
            request.addOption("--no-playlist");
            String formatId = call.getString("formatId", "");
            if (!formatId.isEmpty()) {
                request.addOption("-f", formatId);
                if (formatId.contains("+")) request.addOption("--merge-output-format", "mp4");
            }
            // Audio conversion (MP3 for music): yt-dlp downloads the best
            // audio and hands it to the bundled ffmpeg, so the saved file is
            // a real .mp3 every player understands — not the raw m4a/opus
            // stream. audioQuality is ffmpeg's own scale ("320K", "128K").
            String audioFormat = call.getString("audioFormat", "");
            if (!audioFormat.isEmpty()) {
                request.addOption("-x");
                request.addOption("--audio-format", audioFormat);
                String audioQuality = call.getString("audioQuality", "");
                if (!audioQuality.isEmpty()) request.addOption("--audio-quality", audioQuality);
            }
            request.addOption("-o", new File(dir, baseName + ".%(ext)s").getAbsolutePath());
            java.util.concurrent.atomic.AtomicBoolean done = new java.util.concurrent.atomic.AtomicBoolean(false);
            Thread watcher = new Thread(() -> {
                while (!done.get()) {
                    try {
                        Thread.sleep(600);
                    } catch (InterruptedException interrupted) {
                        return;
                    }
                    if (expected > 0) {
                        long total = 0;
                        File[] files = dir.listFiles();
                        if (files != null) {
                            for (File file : files) total += file.length();
                        }
                        long received = Math.max(0, total - baselineTotal);
                        int percent = (int) Math.min(99, received * 100 / expected);
                        JSObject progress = new JSObject();
                        progress.put("id", id);
                        progress.put("progress", percent);
                        notifyListeners("dlProgress", progress);
                    }
                }
            });
            watcher.setDaemon(true);
            watcher.start();
            YoutubeDLResponse response;
            try {
                response = YoutubeDL.getInstance().execute(request, id);
            } finally {
                done.set(true);
            }
            File found = null;
            String out = response.getOut() == null ? "" : response.getOut();
            String dirPath = dir.getAbsolutePath();
            for (String line : out.split("\\r?\\n")) {
                String trimmed = line.trim();
                if (trimmed.startsWith(dirPath)) {
                    File candidate = new File(trimmed);
                    if (candidate.isFile()) found = candidate;
                }
            }
            if (found == null) {
                File[] files = dir.listFiles();
                long newest = -1;
                if (files != null) {
                    for (File file : files) {
                        if (file.lastModified() > newest) {
                            newest = file.lastModified();
                            found = file;
                        }
                    }
                }
            }
            if (found == null || !found.exists()) throw new Exception("yt-dlp finished without output file");
            JSObject result = new JSObject();
            result.put("ok", true);
            result.put("path", found.getAbsolutePath());
            result.put("size", found.length());
            return result;
        });
    }
}
`;

export const downloadServiceJava = (appId) => `package ${appId};

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.IBinder;

import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

/**
 * Keeps downloads running with the screen off: NewPipePlugin starts this
 * foreground service while any download is active and updates its
 * notification from the dlProgress stream; when the last download finishes
 * the service removes itself. One low-importance channel, one ongoing
 * notification — no wake locks, no timers of its own.
 */
public class DownloadService extends Service {

    private static final String CHANNEL = "downloads";
    private static final int NOTIFICATION_ID = 4201;
    private static final String DONE_CHANNEL = "downloads-done";
    private static final int DONE_NOTIFICATION_ID = 4202;

    private static volatile DownloadService instance;
    private static volatile String currentText = "Descargando…";
    private static volatile int currentProgress = -1;

    private NotificationManager manager;

    /** Updates the notification text/progress (no-op while not running). */
    public static void update(String text, int percent) {
        currentText = text;
        currentProgress = percent;
        DownloadService service = instance;
        if (service != null && service.manager != null) {
            service.manager.notify(NOTIFICATION_ID, service.buildNotification());
        }
    }

    /** Removes the notification and stops the service, if it is running. */
    public static void stopNow(Context context) {
        DownloadService service = instance;
        if (service != null) {
            service.stopForeground(STOP_FOREGROUND_REMOVE);
            service.stopSelf();
            instance = null;
        }
    }

    /**
     * Posts a "download finished" notification, separate from the ongoing one
     * so it survives stopNow() and can be dismissed. Tapping it opens the app.
     * Does nothing when the reader denied notifications (Android 13+).
     */
    public static void notifyDone(Context context) {
        if (context == null) return;
        if (Build.VERSION.SDK_INT >= 33
            && ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
            return;
        }
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel =
                new NotificationChannel(DONE_CHANNEL, "Descargas terminadas", NotificationManager.IMPORTANCE_DEFAULT);
            manager.createNotificationChannel(channel);
        }
        Intent open = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        PendingIntent pending =
            open == null
                ? null
                : PendingIntent.getActivity(
                    context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder builder =
            new NotificationCompat.Builder(context, DONE_CHANNEL)
                .setSmallIcon(android.R.drawable.stat_sys_download_done)
                .setContentTitle("Descarga terminada")
                .setContentText("Toca para abrir la app.")
                .setAutoCancel(true);
        if (pending != null) builder.setContentIntent(pending);
        manager.notify(DONE_NOTIFICATION_ID, builder.build());
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && manager != null) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL, "Descargas", NotificationManager.IMPORTANCE_LOW);
            channel.setShowBadge(false);
            manager.createNotificationChannel(channel);
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        startForeground(NOTIFICATION_ID, buildNotification());
        return START_NOT_STICKY;
    }

    @Override
    public void onDestroy() {
        instance = null;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private android.app.Notification buildNotification() {
        String label = "Video Touch";
        try {
            label = getPackageManager().getApplicationLabel(getApplicationInfo()).toString();
        } catch (Exception ignored) {
            // Keep the default title.
        }
        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(android.R.drawable.stat_sys_download)
            .setContentTitle(label)
            .setContentText(currentText)
            .setOngoing(true)
            .setOnlyAlertOnce(true);
        if (currentProgress >= 0) {
            builder.setProgress(100, currentProgress, false);
        }
        return builder.build();
    }
}
`;

export const browserActivityJava = (appId) => `package ${appId};

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.InputType;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;

/**
 * A small in-app browser for video sites: browse, then hand the current page
 * URL back to the app with "Descargar". The app analyzes it with the same
 * extractor the rest of the downloader uses (NewPipe / yt-dlp), so the reader
 * never leaves the app to find a link.
 */
public class BrowserActivity extends Activity {

    public static final String EXTRA_URL = "url";
    public static final String RESULT_URL = "resultUrl";
    public static final String RESULT_MEDIA = "resultMedia";

    private static final int BRAND = Color.rgb(59, 130, 246);
    private static final int SURFACE = Color.rgb(18, 20, 24);
    private static final int INK = Color.rgb(243, 245, 248);
    private static final int MUTED = Color.rgb(163, 171, 184);

    private WebView webView;
    private EditText urlField;
    private Button grabButton;
    // Progressive media the page asked for, in load order (segments skipped).
    private final java.util.LinkedHashSet<String> mediaUrls = new java.util.LinkedHashSet<>();

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(SURFACE);

        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setPadding(24, 24, 24, 12);

        urlField = new EditText(this);
        urlField.setSingleLine(true);
        urlField.setTextColor(INK);
        urlField.setHintTextColor(MUTED);
        urlField.setHint("Pega o escribe el enlace");
        urlField.setInputType(InputType.TYPE_TEXT_VARIATION_URI);
        urlField.setImeOptions(EditorInfo.IME_ACTION_GO);
        urlField.setOnEditorActionListener((view, action, event) -> {
            load(urlField.getText().toString());
            return true;
        });
        bar.addView(urlField, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        Button go = pill("Ir");
        go.setOnClickListener((view) -> load(urlField.getText().toString()));
        bar.addView(go);

        Button grab = pill("Descargar");
        grabButton = grab;
        grab.setOnClickListener((view) -> {
            String url = webView.getUrl();
            Intent data = new Intent();
            data.putExtra(RESULT_URL, url == null ? urlField.getText().toString() : url);
            // What the page actually loaded beats the page URL: an embedded
            // player is often not extractable, its media URL is.
            String media = bestMedia();
            data.putExtra(RESULT_MEDIA, media == null ? "" : media);
            setResult(RESULT_OK, data);
            finish();
        });
        bar.addView(grab);
        root.addView(bar);

        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(true);
        webView.setBackgroundColor(SURFACE);
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                if (!isFinishing()) urlField.setText(url);
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                // Read-only: the request is never modified, just noted.
                if (request.getUrl() != null) captureMedia(request.getUrl().toString());
                return null;
            }
        });
        webView.setWebChromeClient(new WebChromeClient());
        root.addView(webView, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        setContentView(root);
        String start = getIntent().getStringExtra(EXTRA_URL);
        load(TextUtils.isEmpty(start) ? "https://www.youtube.com" : start);
    }

    private Button pill(String text) {
        Button button = new Button(this);
        button.setText(text);
        button.setTextColor(Color.WHITE);
        button.setAllCaps(false);
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(BRAND);
        shape.setCornerRadius(999f);
        button.setBackground(shape);
        LinearLayout.LayoutParams params =
            new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        params.leftMargin = 12;
        button.setLayoutParams(params);
        return button;
    }

    private void load(String input) {
        String url = String.valueOf(input == null ? "" : input).trim();
        if (url.isEmpty()) return;
        if (!url.startsWith("http://") && !url.startsWith("https://")) url = "https://" + url;
        urlField.setText(url);
        webView.loadUrl(url);
    }

    /** Keeps a whole-file media URL; segments and partial ranges are noise. */
    private void captureMedia(String url) {
        if (url == null || url.isEmpty()) return;
        String lower = url.toLowerCase(java.util.Locale.ROOT);
        if (lower.contains(".m4s") || lower.contains(".ts") || lower.contains("segment")) return;
        boolean media =
            lower.contains(".mp4") || lower.contains(".webm") || lower.contains(".m4a")
            || lower.contains(".mp3") || lower.contains(".ogg") || lower.contains(".m3u8")
            || (lower.contains("googlevideo.com") && lower.contains("mime=") && !lower.contains("range="));
        if (!media) return;
        if (mediaUrls.add(url) && grabButton != null) {
            grabButton.setText(mediaUrls.size() == 1 ? "Descargar (1 medio)" : "Descargar (" + mediaUrls.size() + " medios)");
        }
    }

    /** The last video file the page loaded, else the last audio/stream one. */
    private String bestMedia() {
        String best = null;
        for (String url : mediaUrls) {
            String lower = url.toLowerCase(java.util.Locale.ROOT);
            if (lower.contains("mime=video") || lower.contains(".mp4") || lower.contains(".webm")) best = url;
        }
        if (best != null) return best;
        for (String url : mediaUrls) best = url;
        return best;
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) webView.destroy();
        super.onDestroy();
    }
}
`;

export const newPipeNativeReadme = (appId) => `# NewPipe plugin — wiring it into the Android project

Files: NewPipePlugin.java (extraction + downloads), DownloadService.java
(foreground download notification) and BrowserActivity.java (in-app browser
for video sites). Package: ${appId}.

1. Copy the three .java files into android/app/src/main/java/ following the
   package path (for example com/example/app/).
2. Register the plugin in MainActivity, before super.onCreate:

       registerPlugin(NewPipePlugin.class);

3. Declare the service and permissions in AndroidManifest.xml, inside
   <application>:

       <service
           android:name=".DownloadService"
           android:exported="false"
           android:foregroundServiceType="dataSync" />

       <activity
           android:name=".BrowserActivity"
           android:exported="false"
           android:configChanges="orientation|screenSize|keyboardHidden" />

   and with the other uses-permission lines:

       <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
       <uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />
       <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
       <uses-permission
           android:name="android.permission.WRITE_EXTERNAL_STORAGE"
           android:maxSdkVersion="28" />

4. Gradle: add jitpack to allprojects repositories in android/build.gradle
   and these dependencies to android/app/build.gradle:

       implementation "com.github.TeamNewPipe:NewPipeExtractor:v0.27.1"
       implementation "io.github.junkfood02.youtubedl-android:library:0.18.1"
       implementation "io.github.junkfood02.youtubedl-android:ffmpeg:0.18.1"

   yt-dlp (ytInfo/ytDownload) also needs, in the manifest application tag,
   android:extractNativeLibs="true", an ndk abiFilters line with the
   ABIs you ship (for example 'arm64-v8a', 'armeabi-v7a') — the bundled
   Python/ffmpeg libraries are per-ABI native code — and minSdkVersion 24
   in android/variables.gradle (the library's own minimum).

5. To also receive links shared from other apps, add a SEND intent-filter
   (text/plain) to the launcher activity and capture it as Box Music's
   MainActivity does (NewPipePlugin.captureSharedText / emitSharedText).

JS surface: search({query,limit}), info({url|id}) -> metadata + audioStreams
+ videoStreams (muxed) + videoOnlyStreams, download({id}) best-audio file,
downloadUrl({id,url,fileName,kind}) any resolved stream, ytInfo({url}) the
same shape for any site yt-dlp knows, ytPlaylist({url}) a playlist/channel
({kind:"playlist", title, artist, itemCount, entries:[{id,title,artist,
duration,thumbnail,url}]} — every entry, no cap), ytDownload({id,url,formatId,fileName,
kind,expectedSize,audioFormat,audioQuality}) one stream (a "videoId+audioId"
formatId merges to MP4; audioFormat:"mp3" with audioQuality:"320K" converts
to a real MP3), mux({id,videoPath,audioPath,fileName}) HD merge,
trending({limit}), cancel({id}), pause({id}), resume({id}), delete({path}),
open({path,mime}) system player, openBrowser({url}) -> {url} (the in-app
browser), publish({path,kind}) public Downloads copy,
getSharedText() and the sharedText/dlProgress listener events.
`;

export const mediaSessionPluginJava = (appId) => `package ${appId};

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.IBinder;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Lock-screen / notification media controls for the web layer's <audio>.
 *
 * Android WebViews do not expose the JS MediaSession API, so the system
 * widget (lock screen, notification shade, Bluetooth buttons) needs a real
 * platform MediaSession behind a foreground service. The JS half is the
 * Audio widget in flet-box, which falls back to this plugin when
 * navigator.mediaSession is missing and routes its mediaAction events back
 * to the element and the app's queue callbacks.
 */
@CapacitorPlugin(
    name = "MediaSession",
    permissions = {
        @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class MediaSessionPlugin extends Plugin {

    private static final String CHANNEL = "playback";
    private static final int NOTIFICATION_ID = 4211;

    private final ExecutorService executor = Executors.newCachedThreadPool();

    // Metadata/state that arrived before the service finished starting:
    // startForegroundService is async, and dropping the first update left
    // the session empty (shown as metadata: null) until the next track.
    private volatile String pendingTitle;
    private volatile String pendingArtist = "";
    private volatile String pendingAlbum = "";
    private volatile Bitmap pendingArtwork;
    private volatile long pendingDurationMs = -1;
    private volatile String pendingState;
    private volatile long pendingPositionMs = 0;

    private synchronized void applyPending(PlaybackService service) {
        if (pendingTitle != null) {
            service.applyMetadata(pendingTitle, pendingArtist, pendingAlbum, pendingArtwork, pendingDurationMs);
            pendingTitle = null;
            pendingArtwork = null;
            pendingDurationMs = -1;
        }
        if (pendingState != null) {
            service.applyState(pendingState, pendingPositionMs);
            pendingState = null;
        }
    }

    @PluginMethod
    public void ensurePermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
            || getPermissionState("notifications") == PermissionState.GRANTED) {
            call.resolve();
            return;
        }
        requestPermissionForAliases(new String[] { "notifications" }, call, "permissionResult");
    }

    @PermissionCallback
    private void permissionResult(PluginCall call) {
        // Granted or not, playback continues; the notification is best-effort.
        call.resolve();
    }

    @PluginMethod
    public void setMetadata(PluginCall call) {
        String title = call.getString("title", "");
        String artist = call.getString("artist", "");
        String album = call.getString("album", "");
        String artworkUrl = call.getString("artworkUrl", "");
        long durationMs = call.getDouble("durationMs", 0.0).longValue();
        startService();
        executor.execute(() -> {
            Bitmap artwork = loadArtwork(artworkUrl);
            synchronized (this) {
                PlaybackService service = PlaybackService.instance;
                if (service != null) {
                    service.applyMetadata(title, artist, album, artwork, durationMs);
                } else {
                    pendingTitle = title;
                    pendingArtist = artist;
                    pendingAlbum = album;
                    pendingArtwork = artwork;
                    pendingDurationMs = durationMs;
                }
            }
        });
        call.resolve();
    }

    @PluginMethod
    public void setState(PluginCall call) {
        String state = call.getString("state", "paused");
        double position = call.getDouble("positionMs", 0.0).doubleValue();
        startService();
        synchronized (this) {
            PlaybackService service = PlaybackService.instance;
            if (service != null) {
                service.applyState(state, (long) position);
            } else {
                pendingState = state;
                pendingPositionMs = (long) position;
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        PlaybackService service = PlaybackService.instance;
        if (service != null) service.stopSelf();
        call.resolve();
    }

    private void startService() {
        PlaybackService.pluginRef = this;
        Intent intent = new Intent(getContext(), PlaybackService.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            getContext().startForegroundService(intent);
        } else {
            getContext().startService(intent);
        }
    }

    private Bitmap loadArtwork(String artworkUrl) {
        if (artworkUrl == null || artworkUrl.isEmpty()) return null;
        try {
            HttpURLConnection connection = (HttpURLConnection) new URL(artworkUrl).openConnection();
            connection.setConnectTimeout(5000);
            connection.setReadTimeout(8000);
            if (connection.getResponseCode() != 200) return null;
            try (InputStream in = connection.getInputStream()) {
                return BitmapFactory.decodeStream(in);
            }
        } catch (Exception e) {
            return null;
        }
    }

    /** Forwards a system transport action to the JS player. */
    static void dispatch(String action, long positionMs) {
        if (PlaybackService.pluginRef == null) return;
        JSObject event = new JSObject();
        event.put("action", action);
        event.put("positionMs", positionMs);
        PlaybackService.pluginRef.notifyListeners("mediaAction", event);
    }

    /**
     * The foreground media service: owns the platform MediaSession and the
     * media-style notification. Playback itself stays in the WebView; this
     * service only publishes state/metadata and relays transport actions.
     */
    public static class PlaybackService extends Service {
        static PlaybackService instance;
        static MediaSessionPlugin pluginRef;

        private MediaSession session;
        private String title = "";
        private String artist = "";
        private String album = "";
        private Bitmap artwork;
        private int state = PlaybackState.STATE_PAUSED;
        private long positionMs = 0;

        @Override
        public void onCreate() {
            super.onCreate();
            instance = this;
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                manager.createNotificationChannel(new NotificationChannel(
                    CHANNEL, "Playback", NotificationManager.IMPORTANCE_LOW));
            }
            session = new MediaSession(this, "BoxMusic");
            session.setCallback(new MediaSession.Callback() {
                @Override public void onPlay() { dispatch("play", positionMs); }
                @Override public void onPause() { dispatch("pause", positionMs); }
                @Override public void onSkipToNext() { dispatch("next", positionMs); }
                @Override public void onSkipToPrevious() { dispatch("previous", positionMs); }
                @Override public void onSeekTo(long pos) { dispatch("seek", pos); }
            });
            session.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
            applyStateInternal();
            startForeground(NOTIFICATION_ID, buildNotification());
            if (pluginRef != null) pluginRef.applyPending(this);
        }

        @Override
        public int onStartCommand(Intent intent, int flags, int startId) {
            if (intent != null) {
                String action = intent.getAction();
                if (action != null) {
                    switch (action) {
                        case "player.PLAY": dispatch("play", positionMs); break;
                        case "player.PAUSE": dispatch("pause", positionMs); break;
                        case "player.NEXT": dispatch("next", positionMs); break;
                        case "player.PREV": dispatch("previous", positionMs); break;
                        default: break;
                    }
                }
            }
            applyStateInternal();
            return START_STICKY;
        }

        void applyMetadata(String newTitle, String newArtist, String newAlbum, Bitmap newArtwork, long durationMs) {
            title = newTitle == null ? "" : newTitle;
            artist = newArtist == null ? "" : newArtist;
            album = newAlbum == null ? "" : newAlbum;
            artwork = newArtwork;
            // Without METADATA_KEY_DURATION the lock-screen widget renders
            // 00:00 / 00:00 with a frozen thumb even though the position in
            // PlaybackState advances — the seek bar needs both.
            MediaMetadata.Builder builder = new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, title)
                .putString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE, title)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, artist)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, album)
                .putLong(MediaMetadata.METADATA_KEY_DURATION, Math.max(0, durationMs));
            if (artwork != null) {
                builder.putBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON, artwork);
                builder.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, artwork);
            }
            session.setMetadata(builder.build());
            refreshNotification();
        }

        void applyState(String newState, long newPositionMs) {
            positionMs = newPositionMs;
            state = "playing".equals(newState) ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED;
            applyStateInternal();
            refreshNotification();
        }

        private void applyStateInternal() {
            if (session == null) return;
            session.setPlaybackState(new PlaybackState.Builder()
                .setState(state, positionMs, 1.0f)
                .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE
                    | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SKIP_TO_NEXT
                    | PlaybackState.ACTION_SKIP_TO_PREVIOUS | PlaybackState.ACTION_SEEK_TO)
                .build());
            session.setActive(true);
        }

        private void refreshNotification() {
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) manager.notify(NOTIFICATION_ID, buildNotification());
        }

        private PendingIntent actionIntent(String action, int requestCode) {
            Intent intent = new Intent(this, PlaybackService.class);
            intent.setAction(action);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
            return PendingIntent.getService(this, requestCode, intent, flags);
        }

        private Notification buildNotification() {
            boolean playing = state == PlaybackState.STATE_PLAYING;
            Notification.Action previous = new Notification.Action.Builder(
                android.R.drawable.ic_media_previous, "Previous", actionIntent("player.PREV", 1)).build();
            Notification.Action playPause = new Notification.Action.Builder(
                playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                playing ? "Pause" : "Play",
                actionIntent(playing ? "player.PAUSE" : "player.PLAY", 2)).build();
            Notification.Action next = new Notification.Action.Builder(
                android.R.drawable.ic_media_next, "Next", actionIntent("player.NEXT", 3)).build();

            Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, CHANNEL)
                : new Notification.Builder(this);
            builder.setSmallIcon(android.R.drawable.ic_menu_compass)
                .setContentTitle(title.isEmpty() ? "Box Music" : title)
                .setContentText(artist)
                .setSubText(album)
                .setOngoing(playing)
                .setShowWhen(false)
                .setStyle(new Notification.MediaStyle()
                    .setMediaSession(session.getSessionToken())
                    .setShowActionsInCompactView(0, 1, 2))
                .addAction(previous).addAction(playPause).addAction(next);
            if (artwork != null) builder.setLargeIcon(artwork);
            return builder.build();
        }

        @Override
        public IBinder onBind(Intent intent) { return null; }

        @Override
        public void onDestroy() {
            if (session != null) {
                session.setActive(false);
                session.release();
                session = null;
            }
            instance = null;
            super.onDestroy();
        }
    }
}
`;

export const mediaSessionNativeReadme = () => `# MediaSession (lock-screen widget)

Android WebViews do not expose the JS MediaSession API, so the lock-screen
playback widget needs this native half: a foreground media service with a
platform MediaSession and a media-style notification. The Audio widget in
flet-box uses it only when navigator.mediaSession is missing; where the JS
API exists (desktop Chrome, newer WebViews) it is used instead and this
plugin stays unused.

## Install

1. Copy MediaSessionPlugin.java next to MainActivity.java and register it:

       registerPlugin(MediaSessionPlugin.class);

2. Add to AndroidManifest.xml, inside <application>:

       <service
           android:name=".MediaSessionPlugin$PlaybackService"
           android:foregroundServiceType="mediaPlayback"
           android:exported="true">
           <intent-filter>
               <action android:name="android.media.session.MediaButtonReceiver" />
           </intent-filter>
       </service>

   And these permissions:

       <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
       <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />
       <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

The Audio widget asks for the notification permission once (ensurePermission)
when it first publishes metadata. Playback itself stays in the WebView; the
service only holds the session and relays transport actions back to JS.

## iOS

Add MediaSessionPlugin.swift to the app target (Capacitor discovers it by
class name; no registration call needed), and enable background audio in
Info.plist:

    <key>UIBackgroundModes</key>
    <array><string>audio</string></array>

The Swift half publishes MPNowPlayingInfoCenter metadata (title, artist,
album, artwork, duration, elapsed time, rate) and forwards remote commands
(play/pause/next/previous/seek) to JS as mediaAction events, same contract
as Android. No permission prompt exists on iOS for this.
`;

export const mediaSessionPluginSwift = () => `import Capacitor
import Foundation
import MediaPlayer
import UIKit

/**
 * Lock-screen / Control Center playback for the web layer's <audio>.
 * iOS WebKit does not expose the JS Media Session API either, so the system
 * widget needs MPNowPlayingInfoCenter behind this plugin. The Audio widget
 * in flet-box falls back to it when navigator.mediaSession is missing and
 * routes mediaAction events back to the element and the app's queue
 * callbacks. Playback itself stays in the WebView; this plugin only
 * publishes metadata/state and relays remote commands.
 */
@objc(MediaSessionPlugin)
public class MediaSessionPlugin: CAPPlugin {
    private var title = ""
    private var artist = ""
    private var album = ""
    private var artwork: UIImage?
    private var durationSec: Double = 0
    private var positionSec: Double = 0
    private var playing = false
    private var commandsWired = false

    @objc func ensurePermission(_ call: CAPPluginCall) {
        // No runtime permission gates the iOS media widget.
        call.resolve()
    }

    @objc func setMetadata(_ call: CAPPluginCall) {
        title = call.getString("title") ?? ""
        artist = call.getString("artist") ?? ""
        album = call.getString("album") ?? ""
        durationSec = (call.getDouble("durationMs") ?? 0) / 1000
        wireCommands()
        let artworkUrl = call.getString("artworkUrl") ?? ""
        if !artworkUrl.isEmpty, let url = URL(string: artworkUrl) {
            Task { [weak self] in
                if let data = try? Data(contentsOf: url), let image = UIImage(data: data) {
                    await MainActor.run {
                        self?.artwork = image
                        self?.publish()
                    }
                    return
                }
                await MainActor.run { self?.publish() }
            }
        } else {
            publish()
        }
        call.resolve()
    }

    @objc func setState(_ call: CAPPluginCall) {
        let state = call.getString("state") ?? "paused"
        positionSec = (call.getDouble("positionMs") ?? 0) / 1000
        playing = state == "playing"
        if let durationMs = call.getDouble("durationMs"), durationMs > 0 {
            durationSec = durationMs / 1000
        }
        publish()
        call.resolve()
    }

    @objc func stop(_ call: CAPPluginCall) {
        MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
        call.resolve()
    }

    private func wireCommands() {
        guard !commandsWired else { return }
        commandsWired = true
        let center = MPRemoteCommandCenter.shared()
        center.playCommand.addTarget { [weak self] _ in
            self?.notifyListeners("mediaAction", data: ["action": "play", "positionMs": (self?.positionSec ?? 0) * 1000])
            return .success
        }
        center.pauseCommand.addTarget { [weak self] _ in
            self?.notifyListeners("mediaAction", data: ["action": "pause", "positionMs": (self?.positionSec ?? 0) * 1000])
            return .success
        }
        center.nextTrackCommand.addTarget { [weak self] _ in
            self?.notifyListeners("mediaAction", data: ["action": "next", "positionMs": (self?.positionSec ?? 0) * 1000])
            return .success
        }
        center.previousTrackCommand.addTarget { [weak self] _ in
            self?.notifyListeners("mediaAction", data: ["action": "previous", "positionMs": (self?.positionSec ?? 0) * 1000])
            return .success
        }
        center.changePlaybackPositionCommand.addTarget { [weak self] event in
            if let seek = event as? MPChangePlaybackPositionCommandEvent {
                self?.notifyListeners("mediaAction", data: ["action": "seek", "positionMs": seek.positionTime * 1000])
            }
            return .success
        }
    }

    private func publish() {
        var info: [String: Any] = [
            MPMediaItemPropertyTitle: title,
            MPMediaItemPropertyArtist: artist,
            MPMediaItemPropertyAlbumTitle: album,
            MPMediaItemPropertyPlaybackDuration: durationSec,
            MPNowPlayingInfoPropertyElapsedPlaybackTime: positionSec,
            MPNowPlayingInfoPropertyPlaybackRate: playing ? 1.0 : 0.0,
            MPNowPlayingInfoPropertyDefaultPlaybackRate: 1.0,
        ]
        if let artwork {
            info[MPMediaItemPropertyArtwork] = MPMediaItemArtwork(boundsSize: artwork.size) { _ in artwork }
        }
        let center = MPNowPlayingInfoCenter.default()
        center.nowPlayingInfo = info
        center.playbackState = playing ? .playing : .paused
    }
}
`;

export const mediaLibraryNativeReadme = (appId) => `# MediaLibrary (el escaneo nativo)

\`MediaLibraryPlugin.java\` es la mitad nativa de \`scanMedia()\` / \`filterMedia()\`
del framework: lee la multimedia del dispositivo con MediaStore y la expone a
JavaScript como \`window.Capacitor.Plugins.MediaLibrary\`.

## Qué devuelve

\`scan({ type })\` con \`type\` = \`audio\` (por defecto), \`video\`, \`image\` o \`all\`:

\`\`\`json
{ "items": [ { "id": "audio:123", "type": "audio", "title": "…", "artist": "…",
  "album": "…", "duration": 215.4, "size": 8231234, "mimeType": "audio/mpeg",
  "fileName": "song.mp3", "addedAt": 1730000000000,
  "uri": "content://media/external/audio/media/123" } ] }
\`\`\`

En el primer escaneo Android pide el permiso; si lo niegas, la llamada falla con
\`permission denied\`. El WebView reproduce \`uri\` porque Capacitor lo sirve por su
propio servidor: \`scanMedia()\` ya pone en \`url\` el resultado de \`convertFileSrc\`.

## Cómo aplicarlo al proyecto Android de esta app

1. \`npm run android:init\` (o \`flet-box build android\` una vez).
2. Copia \`MediaLibraryPlugin.java\` junto a \`MainActivity.java\`, en
   \`android/app/src/main/java/${appId.split(".").join("/")}/\`.
3. Declara en \`android/app/src/main/AndroidManifest.xml\` (fuera de \`<application>\`)
   solo los permisos que vas a escanear:
   \`\`\`xml
   <uses-permission android:name="android.permission.READ_MEDIA_AUDIO" />
   <uses-permission android:name="android.permission.READ_MEDIA_VIDEO" />
   <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
   <!-- Android 12 y anteriores -->
   <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
   \`\`\`
4. Regístralo en \`MainActivity.java\`, antes de \`super.onCreate(...)\`:
   \`\`\`java
   registerPlugin(MediaLibraryPlugin.class);
   \`\`\`
5. \`npm run android:sync\` y compila (\`cd android && ./gradlew assembleDebug\`).

## Uso desde la app

\`\`\`javascript
import { scanMedia, filterMedia } from 'flet-box';

const songs = await scanMedia({ type: 'audio', sort: 'title' });
const live = filterMedia(songs, { minDuration: 30, query: 'queen' });
\`\`\`
`;

// The iOS half of the same plugin: Music (MPMediaQuery) and Photos (PHAsset)
// behind the one `scan({ type })` the JS side calls on every platform. It
// ships as source for the same reason the Java does — it has to be compiled
// into the app's own iOS project, and dropping the file into the App target
// is the whole install.
export const mediaLibraryPluginSwift = () => `import Foundation
import Capacitor
import MediaPlayer
import Photos
import UniformTypeIdentifiers
import AVFoundation

/**
 * The device's media library for the web layer, on iOS: Music and Photos.
 * The JS half is scanMedia()/filterMedia() in flet-box (src/tools/media.js),
 * shared with the Android plugin (MediaStore) and with the web scan, which
 * reads the files the user picks instead.
 *
 * Permissions: music needs NSAppleMusicUsageDescription and photos need
 * NSPhotoLibraryUsageDescription in Info.plist. A denial fails the call with
 * "permission denied" — the same message Android uses — and a scan that asked
 * for both libraries resolves with whichever one was granted.
 */
@objc(MediaLibraryPlugin)
public class MediaLibraryPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "MediaLibraryPlugin"
    public let jsName = "MediaLibrary"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "scan", returnType: CAPPluginReturnPromise)
    ]

    @objc func scan(_ call: CAPPluginCall) {
        let asked = call.getString("type") ?? "audio"
        let type = ["audio", "video", "image", "all"].contains(asked) ? asked : "audio"
        let wantsAudio = type == "audio" || type == "all"
        let wantsPhotos = type == "video" || type == "image" || type == "all"

        var granted = 0
        let group = DispatchGroup()
        if wantsAudio {
            group.enter()
            MPMediaLibrary.requestAuthorization { status in
                if status == .authorized { granted += 1 }
                group.leave()
            }
        }
        if wantsPhotos {
            group.enter()
            PHPhotoLibrary.requestAuthorization(for: .readWrite) { status in
                if status == .authorized || status == .limited { granted += 1 }
                group.leave()
            }
        }
        group.notify(queue: DispatchQueue.global(qos: .userInitiated)) {
            guard granted > 0 else {
                call.reject("permission denied")
                return
            }
            var items: [[String: Any]] = []
            if wantsAudio { items += self.audioItems() }
            if wantsPhotos && (type == "video" || type == "all") {
                items += self.photoItems(mediaType: .video)
            }
            if wantsPhotos && (type == "image" || type == "all") {
                items += self.photoItems(mediaType: .image)
            }
            call.resolve(["items": items])
        }
    }

    /** Songs from the music library: only local files carry a playable URL. */
    private func audioItems() -> [[String: Any]] {
        var items: [[String: Any]] = []
        for song in MPMediaQuery.songsMediaQuery().items {
            guard let url = song.assetURL else { continue }
            let fileName = url.lastPathComponent
            let title = song.title ?? (fileName as NSString).deletingPathExtension
            let size = (try? url.resourceValues(forKeys: [.fileSizeKey]))?.fileSize ?? 0
            let lastPlayed = song.value(forProperty: MPMediaItemPropertyLastPlayedDate) as? Date
            items.append([
                "id": "audio:\\(song.persistentID)",
                "type": "audio",
                "title": title,
                "artist": song.artist ?? "",
                "album": song.albumTitle ?? "",
                "duration": song.playbackDuration,
                "size": size,
                "mimeType": self.mimeType(forFileName: fileName),
                "fileName": fileName,
                "uri": url.absoluteString,
                "addedAt": lastPlayed.map { NSNumber(value: Int64($0.timeIntervalSince1970 * 1000)) } ?? NSNull(),
            ])
        }
        return items
    }

    /** Videos or photos from the library, newest first. */
    private func photoItems(mediaType: PHAssetMediaType) -> [[String: Any]] {
        let options = PHFetchOptions()
        options.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
        options.includeHiddenAssets = false
        let result = PHAsset.fetchAssets(with: mediaType, options: options)
        let kind = mediaType == .video ? "video" : "image"
        var items: [[String: Any]] = []
        result.enumerateObjects { asset, _, _ in
            let resources = PHAssetResource.assetResources(for: asset)
            let resource = resources.first { $0.type == .photo || $0.type == .video || $0.type == .alternatePhoto } ?? resources.first
            let fileName = resource?.originalFilename ?? ""
            let title = fileName.isEmpty ? asset.localIdentifier : (fileName as NSString).deletingPathExtension
            let size = (resource?.value(forKey: "fileSize") as? NSNumber)?.int64Value ?? 0
            let created = asset.creationDate
            let item: [String: Any] = [
                "id": "\\(kind):\\(asset.localIdentifier)",
                "type": kind,
                "title": title,
                "artist": "",
                "album": "",
                "duration": mediaType == .video ? asset.duration as Any : NSNull(),
                "size": size,
                "mimeType": self.mimeType(forFileName: fileName),
                "fileName": fileName,
                "uri": self.localURL(for: asset) ?? "phasset://\\(asset.localIdentifier)",
                "addedAt": created.map { NSNumber(value: Int64($0.timeIntervalSince1970 * 1000)) } ?? NSNull(),
            ]
            items.append(item)
        }
        return items
    }

    /** The asset's own file URL when it lives on this device; nil for iCloud-only assets. */
    private func localURL(for asset: PHAsset) -> URL? {
        let semaphore = DispatchSemaphore(value: 0)
        var url: URL?
        if asset.mediaType == .video {
            PHImageManager.default().requestAVAsset(forVideo: asset, options: nil) { avAsset, _, _ in
                url = (avAsset as? AVURLAsset)?.url
                semaphore.signal()
            }
        } else {
            PHImageManager.default().requestContentEditingInput(for: asset, options: nil) { input, _ in
                url = input?.fullSizeImageURL
                semaphore.signal()
            }
        }
        _ = semaphore.wait(timeout: .now() + 5)
        return url
    }

    private func mimeType(forFileName fileName: String) -> String {
        let ext = (fileName as NSString).pathExtension
        return UTType(filenameExtension: ext)?.preferredMIMEType ?? ""
    }
}
`;

export const mediaLibraryNativeReadmeIos = () => `# MediaLibrary (el escaneo nativo en iOS)

\`MediaLibraryPlugin.swift\` es la mitad iOS del mismo plugin que en Android
lee MediaStore: aquí lee la librería de música (MediaPlayer) y la de fotos
(Photos), y responde al mismo \`scan({ type })\` con la misma forma. El lado
JavaScript (\`scanMedia()\`/\`filterMedia()\`) es uno solo para las tres
plataformas; en el navegador sin app instalada no hay escaneo del dispositivo
y se escanea lo que el usuario elija (archivos o carpeta).

## Cómo aplicarlo al proyecto iOS de esta app

1. Genera el proyecto una vez: \`flet-box build ios\` (o \`npx cap add ios\`).
2. Copia \`MediaLibraryPlugin.swift\` al target de la app, junto a
   \`AppDelegate.swift\`, en \`ios/App/App/\`. Capacitor descubre las clases
   \`CAPBridgedPlugin\` que están en el target al arrancar: no hay registro
   manual que escribir.
3. Añade las descripciones de uso a \`ios/App/App/Info.plist\` (sin ellas iOS
   cierra la app al pedir el permiso):

   \`\`\`xml
   <key>NSAppleMusicUsageDescription</key>
   <string>Para mostrar y reproducir tu música en la app.</string>
   <key>NSPhotoLibraryUsageDescription</key>
   <string>Para mostrar tus fotos y vídeos en la app.</string>
   \`\`\`

4. Compila (\`flet-box build ios\` o abre \`ios/App/App.xcworkspace\` en Xcode).

## Qué devuelve y qué no

Los mismos campos que en Android. Dos límites de la plataforma, honestos:

- \`uri\` reproducible solo cuando el archivo vive en el dispositivo. Un
  asset que solo está en iCloud llega con \`uri\` \`phasset://…\`: la metadata
  (título, duración, fecha) sí es real, pero el \`url\` no se puede reproducir
  sin descargar el asset primero.
- Con el acceso «limitado» a Fotos, el escaneo ve solo los ítems elegidos.

En el primer escaneo iOS pide el permiso de cada librería que el tipo
necesite; si se niega, la llamada falla con \`permission denied\`, igual que
en Android. Con \`type: "all"\` basta con que una de las dos librerías esté
concedida para responder con lo que se pudo leer.
`;

// Placeholder update URL used when `flet-box create` is run without --repo.
// The user replaces TU-USUARIO/TU-REPO with their real public GitHub names.
export const OTA_PLACEHOLDER_URL = "https://TU-USUARIO.github.io/TU-REPO/";

// The pictures a created app keeps in `assets/`. `flet-box create` makes that
// folder and writes `assets/logo.png` into it, so it is where an app's own
// images live — but `createBundle` copies only `src/assets` (icons, fonts) by
// itself. Undeclared, every bundled build served those screens with broken
// images while `npm run dev`, which serves the project root, looked perfect.
// One glob per extension: the asset matcher understands `*`, `**` and `?`,
// not braces. Images only — a source document parked in `assets/` (the PDF a
// catalogue was written from) must stay out of the bundle.
const PROJECT_ASSET_PATTERNS = [
  "assets/**/*.png",
  "assets/**/*.jpg",
  "assets/**/*.jpeg",
  "assets/**/*.svg",
  "assets/**/*.webp",
];

// OTA manifest written to every generated project. The loader (www/loader.js)
// reads `update.url` via www/config.json to know where to fetch updates.
export const fletboxConfig = (url = OTA_PLACEHOLDER_URL) => `${JSON.stringify(
  {
    update: {
      url,
      mode: "prompt",
      channel: "stable",
      mandatory: false,
      minNativeVersion: "0.0.0",
      notes: "",
      assets: PROJECT_ASSET_PATTERNS,
    },
    seo: {
      lang: "en",
      locale: "en_US",
      prerender: [],
    },
  },
  null,
  2,
)}\n`;

export const syncAndroidIconsScript = () => `import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const androidRes = path.join(projectRoot, "android", "app", "src", "main", "res");
const logoPath = path.join(projectRoot, "assets", "logo.png");
const splashLogoPath = path.join(projectRoot, "assets", "splash-logo.png");
const backgroundPath = path.join(androidRes, "values", "ic_launcher_background.xml");

for (const requiredPath of [logoPath, splashLogoPath, backgroundPath]) {
  try {
    await readFile(requiredPath);
  } catch {
    throw new Error(
      \`Missing \${requiredPath}. Run npm run android:init before generating Android icons.\`,
    );
  }
}

const logo = await readFile(logoPath);
const splashLogo = await readFile(splashLogoPath);
const densities = [
  ["mdpi", 48],
  ["hdpi", 72],
  ["xhdpi", 96],
  ["xxhdpi", 144],
  ["xxxhdpi", 192],
];
const background = { r: ${SHELL_BRAND_RGB.r}, g: ${SHELL_BRAND_RGB.g}, b: ${SHELL_BRAND_RGB.b} };

for (const [density, size] of densities) {
  const directory = path.join(androidRes, \`mipmap-\${density}\`);
  await mkdir(directory, { recursive: true });
  const icon = await sharp(logo)
    .resize(size, size, { fit: "contain" })
    .flatten({ background })
    .png()
    .toBuffer();
  const foregroundLayer = await sharp(logo)
    .resize(Math.round(size * 0.66), Math.round(size * 0.66), { fit: "contain" })
    .png()
    .toBuffer();
  const foreground = await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: foregroundLayer, gravity: "centre" }])
    .png()
    .toBuffer();

  await Promise.all([
    writeFile(path.join(directory, "ic_launcher.png"), icon),
    writeFile(path.join(directory, "ic_launcher_round.png"), icon),
    writeFile(path.join(directory, "ic_launcher_foreground.png"), foreground),
  ]);
}

const xml = await readFile(backgroundPath, "utf8");
const backgroundColor = /(<color name="ic_launcher_background">)#(?:[A-Fa-f0-9]{6}|[A-Fa-f0-9]{8})(<[/]color>)/;
if (!backgroundColor.test(xml)) {
  throw new Error(\`Invalid adaptive icon background resource: \${backgroundPath}\`);
}
await writeFile(backgroundPath, xml.replace(backgroundColor, "$1${SHELL_BRAND}$2"));

// SPLASH SCREENS
// The launch theme (AppTheme.NoActionBarLaunch) shows @drawable/splash while the
// WebView boots. Draw the app icon (the logo flattened on the brand color),
// centred and sized to ~30% of the shorter side, with rounded corners whose
// radius is 24dp at the mdpi baseline and scales with the device density.
const ICON_SCALE = 0.3;
const BORDER_RADIUS_DP = 24;

const roundedIcon = async(size, radius) => {
  const tile = await sharp(splashLogo)
    .resize(size, size, { fit: "contain" })
    .flatten({ background })
    .png()
    .toBuffer();
  const mask = Buffer.from(
    \`<svg xmlns="http://www.w3.org/2000/svg" width="\${size}" height="\${size}"><rect width="\${size}" height="\${size}" rx="\${radius}" ry="\${radius}"/></svg>\`,
  );
  return sharp(tile).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
};

const splashScreens = [
  ["drawable", 480, 320, 1],
  ["drawable-port-mdpi", 320, 480, 1],
  ["drawable-port-hdpi", 480, 800, 1.5],
  ["drawable-port-xhdpi", 720, 1280, 2],
  ["drawable-port-xxhdpi", 960, 1600, 3],
  ["drawable-port-xxxhdpi", 1280, 1920, 4],
  ["drawable-land-mdpi", 480, 320, 1],
  ["drawable-land-hdpi", 800, 480, 1.5],
  ["drawable-land-xhdpi", 1280, 720, 2],
  ["drawable-land-xxhdpi", 1600, 960, 3],
  ["drawable-land-xxxhdpi", 1920, 1280, 4],
];

for (const [directory, width, height, scale] of splashScreens) {
  const target = path.join(androidRes, directory);
  await mkdir(target, { recursive: true });
  const iconSize = Math.round(ICON_SCALE * Math.min(width, height));
  const radius = Math.min(Math.round(BORDER_RADIUS_DP * scale), Math.floor(iconSize / 2));
  const icon = await roundedIcon(iconSize, radius);
  const splash = await sharp({
    create: { width, height, channels: 4, background },
  })
    .composite([{ input: icon, gravity: "centre" }])
    .removeAlpha()
    .png()
    .toBuffer();
  await writeFile(path.join(target, "splash.png"), splash);
}

console.log("Android launcher icons and splash screens generated from assets/logo.png.");
`;

export const syncIOSAssetsScript = () => `import { access, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nativeAppDir = path.join(projectRoot, "ios", "App", "App");
const appIconSet = path.join(nativeAppDir, "Assets.xcassets", "AppIcon.appiconset");
const splashSet = path.join(nativeAppDir, "Assets.xcassets", "Splash.imageset");
const infoPlistPath = path.join(nativeAppDir, "Info.plist");
const launchScreenPath = path.join(nativeAppDir, "Base.lproj", "LaunchScreen.storyboard");
const logoPath = path.join(projectRoot, "assets", "logo.png");
const splashLogoPath = path.join(projectRoot, "assets", "splash-logo.png");

// Brand background, the same value as theme-color in index.html and manifest.json.
const background = { r: ${SHELL_BRAND_RGB.r}, g: ${SHELL_BRAND_RGB.g}, b: ${SHELL_BRAND_RGB.b} };
const backgroundComponent = (value) => Number((value / 255).toFixed(6));

const requireExists = async(target) => {
  try {
    await access(target);
  } catch {
    throw new Error(
      "Missing " + target + ". Run \`npm run ios:init\` before generating iOS assets.",
    );
  }
};

for (const target of [logoPath, splashLogoPath, appIconSet, splashSet, infoPlistPath, launchScreenPath]) {
  await requireExists(target);
}

const logo = await readFile(logoPath);
const splashLogo = await readFile(splashLogoPath);
const logoMetadata = await sharp(logo).metadata();
if ((logoMetadata.width ?? 0) < 512 || (logoMetadata.height ?? 0) < 512) {
  throw new Error(
    "assets/logo.png must be at least 512x512 pixels, found " +
      logoMetadata.width +
      "x" +
      logoMetadata.height +
      ".",
  );
}

const readContents = async(directory) =>
  JSON.parse(await readFile(path.join(directory, "Contents.json"), "utf8"));

// APP ICON
// The Capacitor template ships one universal 1024x1024 slot. Slot names and
// sizes come from Contents.json instead of being hardcoded, so a template with
// several slots keeps working. iOS rejects icons with an alpha channel, hence
// the flatten onto the brand color.
const iconContents = await readContents(appIconSet);
const iconSlots = iconContents.images.filter((image) => image.filename);
if (iconSlots.length === 0) {
  throw new Error("No icon slots found in " + path.join(appIconSet, "Contents.json"));
}

const slotPixels = (image) => {
  const base = Number(image.size ? image.size.split("x")[0] : 0);
  if (!base) return 1024;
  const scale = image.scale === "3x" ? 3 : image.scale === "2x" ? 2 : 1;
  return Math.round(base * scale);
};

for (const slot of iconSlots) {
  const size = slotPixels(slot);
  const icon = await sharp(logo)
    .resize(size, size, { fit: "contain" })
    .flatten({ background })
    .png()
    .toBuffer();
  await writeFile(path.join(appIconSet, slot.filename), icon);
}

// LAUNCH IMAGES
// LaunchScreen.storyboard stretches the "Splash" image with scaleAspectFill, so
// a square brand image covers every screen. Each file keeps the dimensions the
// template ships with, which the asset catalog scales per device.
// The app icon (logo flattened on the brand color) is centred at ~30% of the
// side with rounded corners. The corner radius is 24dp at the mdpi baseline, so
// the ratio comes from a 96px icon: 24 / 96.
const splashContents = await readContents(splashSet);
const splashSlots = splashContents.images.filter((image) => image.filename);
const ICON_SCALE = 0.3;
const BORDER_RADIUS_RATIO = 24 / 96;

for (const slot of splashSlots) {
  const target = path.join(splashSet, slot.filename);
  const metadata = await sharp(target).metadata();
  const side = metadata.width && metadata.width === metadata.height ? metadata.width : 2732;
  const iconSize = Math.round(side * ICON_SCALE);
  const radius = Math.min(
    Math.round(iconSize * BORDER_RADIUS_RATIO),
    Math.floor(iconSize / 2),
  );
  const tile = await sharp(splashLogo)
    .resize(iconSize, iconSize, { fit: "contain" })
    .flatten({ background })
    .png()
    .toBuffer();
  const mask = Buffer.from(
    \`<svg xmlns="http://www.w3.org/2000/svg" width="\${iconSize}" height="\${iconSize}"><rect width="\${iconSize}" height="\${iconSize}" rx="\${radius}" ry="\${radius}"/></svg>\`,
  );
  const badge = await sharp(tile)
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
  const splash = await sharp({
    create: {
      width: side,
      height: side,
      channels: 4,
      background,
    },
  })
    .composite([{ input: badge, gravity: "centre" }])
    .removeAlpha()
    .png()
    .toBuffer();
  await writeFile(target, splash);
}

// LAUNCH SCREEN BACKGROUND
// The splash image is laid out inside the safe area, so the notch strip and the
// home indicator keep the storyboard background color. Left as
// systemBackgroundColor it flashes white over the dark launch image.
const storyboard = await readFile(launchScreenPath, "utf8");
const brandedColor =
  '<color key="backgroundColor" red="' +
  backgroundComponent(background.r) +
  '" green="' +
  backgroundComponent(background.g) +
  '" blue="' +
  backgroundComponent(background.b) +
  '" alpha="1" colorSpace="custom" customColorSpace="sRGB"/>';
const systemColor = '<color key="backgroundColor" systemColor="systemBackgroundColor"/>';
const brandedStoryboard = storyboard.split(systemColor).join(brandedColor);
if (brandedStoryboard !== storyboard) {
  await writeFile(launchScreenPath, brandedStoryboard);
}

// STATUS BAR
// FletBox apps paint a dark app bar, and the template Info.plist leaves
// UIViewControllerBasedStatusBarAppearance enabled, which makes the plist status
// bar style ignored. Disable it so the light content style actually applies.
const setPlistValue = (xml, key, value) => {
  const openTag = "<key>" + key + "</key>";
  const valueTag = value.startsWith("<") ? value : "<string>" + value + "</string>";
  const keyStart = xml.indexOf(openTag);
  if (keyStart !== -1) {
    // The value follows on the next indented line, so jump to its first tag.
    const valueStart = xml.indexOf("<", keyStart + openTag.length);
    if (xml.startsWith("<string>", valueStart)) {
      const valueEnd = xml.indexOf("</string>", valueStart) + "</string>".length;
      return xml.slice(0, valueStart) + valueTag + xml.slice(valueEnd);
    }
    if (xml.startsWith("<true", valueStart) || xml.startsWith("<false", valueStart)) {
      const valueEnd = xml.indexOf("/>", valueStart) + 2;
      return xml.slice(0, valueStart) + valueTag + xml.slice(valueEnd);
    }
  }
  const closing = xml.lastIndexOf("</dict>");
  return (
    xml.slice(0, closing) +
    "\\t" + openTag + "\\n\\t" + valueTag + "\\n" +
    xml.slice(closing)
  );
};

const plist = await readFile(infoPlistPath, "utf8");
const brandedPlist = setPlistValue(
  setPlistValue(plist, "UIStatusBarStyle", "UIStatusBarStyleLightContent"),
  "UIViewControllerBasedStatusBarAppearance",
  "<false />",
);
if (brandedPlist !== plist) {
  await writeFile(infoPlistPath, brandedPlist);
}

console.log(
  "iOS app icon, launch images and launch screen generated from assets/logo.png " +
    "(" + iconSlots.length + " icon slot(s), " + splashSlots.length + " launch image(s)).",
);
`;

export const manifest = (appName = "FletBox App") => `{
  "name": ${JSON.stringify(appName)},
  "short_name": ${JSON.stringify(appName.slice(0, 12))},
  "description": ${JSON.stringify(`${appName} built with Flet-Box`)},
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "display_override": ["window-controls-overlay"],
  "theme_color": "${SHELL_BRAND}",
  "background_color": "${SHELL_BRAND}",
  "orientation": "any",
  "icons": [
    {
      "src": "./src/assets/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "./src/assets/icon-192-maskable.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "maskable"
    },
    {
      "src": "./src/assets/icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "./src/assets/icon-512-maskable.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "maskable"
    }
  ],
  "launch_handler": {
    "client_mode": "focus-existing"
  },
  "handle_links": "preferred"
}
`;

// GitHub Actions workflow that builds and publishes the WEB. Two jobs, the way
// the docs site does it: `build` checks and bundles `www/` and only *uploads* it,
// `deploy` is the sole job that can touch Pages — so a build that fails leaves
// the live site alone. The native builds are a second file (build-native.yml)
// that only runs when started by hand.
// NOTE: every GitHub `${{ }}` expression is escaped as `\${{ }}` because this is
// a JS template literal — an unescaped `${` would be parsed as interpolation.
//
// `siteUrl` is the Pages address `flet-box create` derived from `--repo`. It is
// written into the file as text, at the top, the way the docs repo states its
// own: whoever opens build.yml on GitHub reads where this app lives before
// reading a single step. Anything that is not an http(s) URL is refused, so a
// caller that passes the wrong thing gets the placeholder rather than a lie —
// and the placeholder keeps `TU-USUARIO` visible, because that is the one string
// the developer must edit.
export const githubWorkflow = (appName = "FletBox App", siteUrl = null) => {
  const slug = String(appName)
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "fletbox-app";
  const site = /^https?:\/\//i.test(String(siteUrl || ""))
    ? String(siteUrl).replace(/\/?$/, "/")
    : `https://TU-USUARIO.github.io/${slug}/`;
  // Only when the owner is still a guess. The build no longer trusts the
  // placeholder in fletbox.config.json (createBundle derives the real Pages
  // address from this repository), so what is left to correct here is the
  // address a human reads before reading a single step.
  const todo = site.includes("TU-USUARIO")
    ? `# The owner above is a placeholder: this project was created without \`--repo\`,
# so the folder name is only a guess at the repo name. Put the real owner here
# once the repository exists.
#
# \`fletbox.config.json\` may keep its own placeholder: the build recognises it as
# "not configured" and derives the address from this repo's repository field or
# git remote, so an installed app polls the site this workflow deploys. The URL
# that landed in the manifest is printed by the build and by the
# \`Where this lives\` step below. Set \`update.url\` by hand only when this app
# will live on another host.
`
    : "";
  return `name: Deploy ${appName}

# This app goes live at:
#   ${site}
${todo}#
# Web: AUTOMATIC. Every push to main/master (and every manual run) builds a fresh site;
# only the deploy job can touch Pages, so a broken bundle never replaces the
# live one. Enable the destination once: Settings -> Pages -> Build and
# deployment -> Source: GitHub Actions. Until you do, runs are green and no site
# exists — the "Where this lives" step below says so in the log.
#
# Android and iOS are NOT here: they live in build-native.yml and run only when
# you start them, because a macOS runner is not free.
#
# One consequence to know about: this Pages site is also what an installed app
# polls for an OTA update (www/config.json), and the app compares the bundle
# hash, not the version. So the manifest is left out of every build whose commit
# carries no \`v*\` tag (see "Ship the update feed only when this commit is a
# release" below): the site is live on every push, while installed apps keep
# running the last \`flet-box release\`.
#
# Publishing a release: \`flet-box release --patch --push\` pushes the branch and
# its tag together, and that branch run — seeing the tag on HEAD — is the run
# that puts config.json on the site. The tag push alone cannot deploy: GitHub
# refuses Pages deployments that start from a tag, so if a run ever started
# before the tag landed, Actions -> this workflow -> Run workflow replays it.

on:
  push:
    branches: [ main, master ]
    # Deliberately NO tags: trigger. The github-pages environment only accepts
    # deployments from the default branch, so a run that starts from a tag fails
    # at the deploy job with "Tag v1.0.0 is not allowed to deploy to github-pages
    # due to environment protection rules". A release therefore travels on the
    # branch push (\`flet-box release --push\` pushes branch and tag together):
    # that run is on the default branch and sees the tag on HEAD. Both usual
    # default-branch names are listed, because a workflow that only hears
    # \`main\` in a \`master\` repo never runs at all — no site, no OTA feed.
    # Rerun by hand from Actions only if a run ever raced ahead of the tag push.
  workflow_dispatch:

# The deploy job needs Pages write access; it is declared once, for the file.
permissions:
  contents: read
  pages: write
  id-token: write

# Allow only one concurrent deployment, skipping runs queued between the run
# in-progress and the latest queued. Do NOT cancel in-progress: a production
# deployment is allowed to finish, because the site that is live while it runs is
# the previous one, and a cancelled deploy leaves Pages holding a half-written
# artifact.
concurrency:
  group: pages
  cancel-in-progress: false

# The generated app depends on the public \`flet-box\` npm package. If you
# develop against a local copy, publish it (or vendor it) before these jobs can
# \`npm install\` it. package-lock.json is gitignored, so we use npm install.

jobs:
  # ---------- BUILD: check, bundle, upload. Nothing here reaches Pages. ----------
  build:
    name: Build site
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          # The release decision below reads the tags pointing at this commit, and
          # a shallow checkout of one commit does not fetch them by itself.
          fetch-tags: true
          # The OTA release notes in www/config.json are generated from the
          # git history since the previous tag — a depth-1 clone has none.
          fetch-depth: 0

      # Registers the Pages integration for this run and reports the site's base
      # path, which is /<repo>/ for a project site and empty on a custom domain.
      # It belongs in the build job, before the artifact is uploaded.
      - name: Setup Pages
        uses: actions/configure-pages@v5
        with:
          # Enable Pages with the GitHub Actions source when the repo has none
          # yet (without this the job fails with "Get Pages site failed" and a
          # fresh app ships no site — and therefore no OTA feed — at all).
          enablement: true

      - uses: actions/setup-node@v5
        with:
          # 22 is the current LTS. 20 is EOL, and the runner says so on every
          # build of a generated app.
          node-version: 22

      - name: Install dependencies
        run: npm install

      # Fails the build on an invented widget/prop, a positional widget call or a
      # foreign-framework import. See AGENTS.md section 4.
      - name: Check app API usage (npm run check)
        run: npm run check

      - name: Build site (flet-box createBundle www)
        run: npm run build

      # Printed before the deploy, because this is the address the whole workflow
      # is about, and because a missing Pages setting otherwise shows up as a
      # green run with no site: Pages lower-cases the owner, hence the tr.
      # The file header names one address too; this is the authority, because it
      # reads the repo the run actually belongs to — they disagree when the repo
      # was created with a different name than the folder, or never pushed.
      - name: Where this lives
        run: |
          owner=$(printf '%s' "$GITHUB_REPOSITORY_OWNER" | tr '[:upper:]' '[:lower:]')
          repo=\${GITHUB_REPOSITORY#*/}
          echo "  site:    https://$owner.github.io/$repo/"
          echo "  header:  ${site}"
          echo "  version: $(node -p "require('./package.json').version")"
          echo "  If a green run leaves that 404, the source is wrong:"
          echo "  Settings -> Pages -> Build and deployment -> Source: GitHub Actions"

      # www/config.json is the OTA manifest: an installed app fetches it and
      # compares its \`hash\` with the bundle it is running, so publishing it from
      # an ordinary push would offer that unfinished build to every device that
      # checks for updates. Dropping the file makes the poll fail as "not
      # deployed yet" (see bin/ota/loader.js), which is the behaviour wanted:
      # the site is live for reading, the release feed stays on tagged builds.
      #
      # The decision reads the commit, not the ref: a tag push cannot deploy (the
      # environment refuses it), so \`github.ref\` is always a branch here. To
      # publish a release, push main, tag that commit, then run this workflow by
      # hand from Actions - the manual run is on main and sees the tag.
      - name: Ship the update feed only when this commit is a release
        run: |
          tag=$(git tag --points-at HEAD --list 'v*' | sort -V | tail -1)
          if [ -n "$tag" ]; then
            echo "  ota:     $tag is on this commit: config.json ships, installed apps may update"
          else
            rm -f www/config.json
            echo "  ota:     web-only: no v* tag on $(git rev-parse --short HEAD), manifest left out"
          fi

      - name: Upload Pages artifact
        uses: actions/upload-pages-artifact@v5
        with:
          path: www

  # ---------- DEPLOY: the only job with a path to Pages ----------
  deploy:
    name: Deploy to Pages
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v5

      # The address in the job log and as a run annotation, so it is readable
      # from the workflow list without opening anything.
      - name: Published
        run: |
          echo "  live at: \${{ steps.deployment.outputs.page_url }}"
          echo "::notice title=Site published to GitHub Pages::\${{ steps.deployment.outputs.page_url }}"
`;
};

// Native builds: the same two jobs, but they run ONLY when started by hand from
// Actions -> Run workflow, with a choice of platform. A push never pays for a
// macOS runner, and `flet-box build android|ios` already covers a local build.
export const nativeWorkflow = (appName = "FletBox App") => {
  const slug = appName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "fletbox-app";
  return `name: Build ${appName} — native (manual)

# Nothing in here runs on a push. Start it by hand: Actions -> "${appName} —
# native (manual)" -> Run workflow, then pick the platform. Each job bundles the
# web first, because that bundle is what Capacitor copies into the app.

on:
  workflow_dispatch:
    inputs:
      platform:
        description: "What to build"
        type: choice
        options:
          - android
          - ios
          - both
        default: android

permissions:
  contents: read

jobs:
  # ---------- ANDROID: debug APK ----------
  android:
    name: Android (APK)
    if: inputs.platform == 'android' || inputs.platform == 'both'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - uses: actions/setup-node@v5
        with:
          node-version: 22

      - uses: actions/setup-java@v5
        with:
          distribution: temurin
          java-version: 17

      # ubuntu runners ship the Android SDK; this step accepts licences and
      # installs any packages the Capacitor Gradle build asks for.
      - uses: android-actions/setup-android@v4

      - name: Install dependencies
        run: npm install

      - name: Bundle web app
        run: npm run build

      - name: Add Android platform
        run: npx cap add android

      - name: Sync web assets to Android
        run: npx cap sync android

      - name: Build debug APK
        run: |
          cd android
          ./gradlew assembleDebug --no-daemon

      - name: Upload APK
        uses: actions/upload-artifact@v6
        with:
          name: ${slug}-android-debug
          path: android/app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error

      # An artifact has no public URL: it is on the run page, and this prints
      # which run. The debug APK installs as it is; a release one would have to be
      # signed with your own keystore first.
      - name: Where the APK is
        run: |
          echo "  artifact: ${slug}-android-debug"
          echo "  download: $GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID"
          echo "::notice title=APK ready::${slug}-android-debug, on this run page"

  # ---------- iOS: simulator build ----------
  ios:
    name: iOS (simulator)
    if: inputs.platform == 'ios' || inputs.platform == 'both'
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v5

      - uses: actions/setup-node@v5
        with:
          node-version: 22

      - name: Install dependencies
        run: npm install

      - name: Bundle web app
        run: npm run build

      - name: Add iOS platform
        run: npx cap add ios

      - name: Sync web assets to iOS
        run: npx cap sync ios

      - name: Install CocoaPods
        run: |
          cd ios/App
          pod install --repo-update

      # Signed device/App Store builds need your Apple certificates; CI here
      # builds an unsigned simulator app so no secrets are required.
      - name: Build for simulator
        run: |
          cd ios/App
          xcodebuild \\
            -workspace App.xcworkspace \\
            -scheme App \\
            -configuration Debug \\
            -sdk iphonesimulator \\
            -destination 'generic/platform=iOS Simulator' \\
            -derivedDataPath build \\
            CODE_SIGNING_ALLOWED=NO \\
            build

      - name: Upload .app
        uses: actions/upload-artifact@v6
        with:
          name: ${slug}-ios-simulator
          path: ios/App/build/Build/Products/Debug-iphonesimulator/App.app
          if-no-files-found: error

      - name: Where the build is
        run: |
          echo "  artifact: ${slug}-ios-simulator"
          echo "  download: $GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID"
          echo "::notice title=Simulator build ready::${slug}-ios-simulator, on this run page"
`;
};

export const gitignore = () => `node_modules/
dist/
www/
ios/build/
ios/App/Pods/
ios/App/App/public/
ios/capacitor-cordova-ios-plugins/
android/.gradle/
android/.idea/
android/build/
android/app/build/
android/local.properties
android/capacitor-cordova-android-plugins/
apk_signed/
*.keystore
*.jks
package-lock.json
.DS_Store
*.log
.fletbox/reports/
`;

export const readme = (name, template, appId) => {
    const describe = {
        basic: `FletBox app with 3 screens: Root (welcome), Home (what FletBox is)
and About (preferences), plus Drawer menu. Read \`src/screens/HomeScreen.js\`
first: it is the contract this app is built on, and \`npm run ui\` enforces it.`,
        full: `FletBox app with 3 screens: Root (welcome), Home (what FletBox is) and
About (preferences), plus a Drawer menu and a bottom navigation bar. Read
\`src/screens/HomeScreen.js\` first: it is the contract this app is built on,
and \`npm run ui\` enforces it.`,
        sidebar: `FletBox app with 3 screens: Root (welcome), Home (what FletBox is) and
About (preferences), plus a desktop sidebar layout. Read
\`src/screens/HomeScreen.js\` first: it is the contract this app is built on,
and \`npm run ui\` enforces it.`,
        adaptive: `FletBox app with 4 screens: Root (welcome), Home (what FletBox is),
About (preferences) and Profile, in a responsive shell — drawer and bottom bar
on a phone, sidebar on a desktop. Read \`src/screens/HomeScreen.js\` first: it
is the contract this app is built on, and \`npm run ui\` enforces it.`,
        blank: `A blank FletBox app with the same starter routes as every template —
Root (welcome), Home (what FletBox is) and Settings — and minimal copy. Add
screens with \`flet-box screen <Name>\` (they land in \`src/screens/\`) and
components with \`flet-box component <Name>\`.`,
    };
    const layouts = (names) =>
        names.map((n, i) => `│   │       ${i === names.length - 1 ? "└──" : "├──"} ${n}.js`).join("\n");
    const screensTree = (names) =>
        names.map((n, i) => `│   │   ${i === names.length - 1 ? "└──" : "├──"} ${n}`).join("\n");
    const layoutNames = {
        basic: ["AppBarComponent", "DrawerMenu"],
        full: ["AppBarComponent", "BottomNav", "DrawerMenu"],
        sidebar: ["AppBarComponent", "DrawerMenu", "Sidebar"],
        adaptive: ["AppBarComponent", "BottomNav", "DrawerMenu", "Sidebar"],
    };
    const treeFor = (key) => {
        if (key === "blank") {
            return `├── src/
│   ├── app.js
│   ├── core/
│   │   ├── appInfo.js
│   │   └── i18n.js
│   ├── database/
│   │   ├── backgrounds.js
│   │   └── themes.js
│   └── screens/
│       ├── RootScreen.js
│       ├── HomeScreen.js
│       ├── PreferencesScreen.js
│       └── index.js
├── index.html
├── package.json
└── run.sh`;
        }
        const screens =
            key === "adaptive"
                ? ["RootScreen.js", "HomeScreen.js", "AboutScreen.js", "ProfileScreen.js", "PreferencesScreen.js", "index.js"]
                : ["RootScreen.js", "HomeScreen.js", "AboutScreen.js", "PreferencesScreen.js", "index.js"];
        return `├── src/
│   ├── app.js
│   ├── components/
│   │   ├── Backdrop.js
│   │   └── layouts/
${layouts(layoutNames[key] || layoutNames.adaptive)}
│   ├── screens/
${screensTree(screens)}
│   ├── database/
│   │   ├── backgrounds.js
│   │   └── themes.js
│   └── core/
│       ├── appInfo.js
│       └── i18n.js
├── index.html
├── package.json
└── run.sh`;
    };
    const kind = template && describe[template] ? template : "adaptive";

    return `# ${name}

${describe[kind]}
The generated Capacitor configuration uses package id \`${appId}\`.

## Quick Start

\`\`\`bash
npm install
npm run dev
\`\`\`

## Autocomplete without TypeScript

\`jsconfig.json\` points the editor's own JavaScript language service at
\`flet-box\`'s bundled \`.d.ts\` — nothing to install, nothing to compile. Every
widget, prop, colour token and helper autocompletes in VS Code (or any editor
that reads jsconfig), and a prop that does not exist is underlined as an error
instead of failing silently at runtime. \`src/\` is the only folder checked;
\`npm run check\` remains the gate that runs in CI.

## Working with an AI assistant

This project ships an in-project agent contract, so an AI editing the app uses the
real FletBox API instead of inventing one and burning tokens relearning the
framework from scratch:

- \`AGENTS.md\` — the rules: FletBox syntax only, real widgets and props only, and the
  verification loop it must run after every edit.
- \`skills/\` — four files, one per subject, mirrored into \`.claude/skills/\`,
  \`.qoder/skills/\` and \`.cursor/rules/\` so any assistant reads the same contract:
  \`fletbox-rules\` (FletBox only, look an API up before using it, the rem contract),
  \`fletbox-design\` (the numbered design rules — tokens, the scale, hierarchy, the
  four states, measured contrast, the dated tells), \`fletbox-motion\` (when a screen
  may move and through which widget) and \`fletbox-memory\` (the journal that hands
  progress from one AI to the next). \`AGENTS.md\` §0 is the index.
- \`.claude/CLAUDE.md\`, \`.cursor/rules/fletbox.mdc\` — short pointers to \`AGENTS.md\` for
  Claude Code and Cursor.
- \`.fletbox/api/cheatsheet.md\` — every widget and its real props, generated from the
  installed package. This is the lookup an agent reads instead of the framework.
  A prop marked \`(deprecated → x)\` still works, but it is the name being retired;
  write \`x\`. The old spelling will not fail — nothing else will tell you.
- \`.fletbox/api/api.json\` — the same surface as data: per prop its engine target,
  default, aliases and a \`sample\` value the types prove works. Write calls from this.
- \`.fletbox/memory/\` — notes the agent keeps between sessions, so it does not
  rediscover the same thing twice.
- \`scripts/check-app.mjs\` — the gate that catches hallucinated APIs.
- \`scripts/check-ui.mjs\` — the gate that catches an unclean screen.

\`\`\`bash
npm run check                      # scan src/ for invented widgets, props, imports
npm run check -- --props Button    # print the real props of one widget
npm run check -- --list            # print every public export
npm run ui                         # clean-UI gate: tokens, scale, tap targets, labels,
                                   # contrast — each finding cites the rule it broke
npm run ui -- --tokens             # measured contrast of every token, on both surfaces
npm run ui -- --strict             # warnings (a one-off tint, an image with no alt) fail too
npm run fix                        # rewrite what it can prove: imports, prop typos,
                                   # renamed props
npm run api                        # regenerate .fletbox/api/api.json and api.md
flet-box unpack Button             # each prop, where it really goes, and what is dead
flet-box unpack Button --example   # a paste-ready call using only verified props
flet-box unpack Modal --diff       # where types, engine, docs and code disagree
\`\`\`

\`npm run check\` and \`npm run ui\` exit non-zero on a real error and also run in CI. If
you upgrade \`flet-box\`, regenerate the cheatsheet with \`flet-box check-api --emit-api\`
and the machine-readable surface with \`npm run api\`.

## Android

This project is preconfigured for Capacitor. Install Node.js 20.9 or newer,
Android Studio, and the Android SDK. Then create the native Android project:

\`\`\`bash
npm install
flet-box build android
\`\`\`

The command initializes Android on first use, builds and synchronizes the web
app, generates launcher icons from \`assets/logo.png\`, and compiles a debug APK
at \`android/app/build/outputs/apk/debug/app-debug.apk\`. It installs missing
project npm dependencies and prints the absolute APK path when finished.
Android Studio, Java, and the Android SDK must already be installed. Replace
that image with your app logo before distributing. To open the native project
in Android Studio, run \`npm run android:open\`. For a signed release APK,
put your \`.keystore\`/\`.jks\` in the project root, \`android/\` or
\`android/app/\` (generated projects gitignore keystores and \`apk_signed/\`),
set the credentials in your environment only —
\`export FLETBOX_KEY_ALIAS=<alias> FLETBOX_STORE_PASSWORD='<password>'\` — and
run \`npm run android:sign\`. It compiles the release APK, signs it, verifies
the signature (printing the signer fingerprint), and writes
\`apk_signed/app-release-signed.apk\`. Never commit the keystore or the
password. The PWA manifest icons are in \`src/assets/\`.

## iOS

This project is preconfigured for Capacitor iOS. On macOS, install the full
Xcode app, its iOS simulator runtime, and CocoaPods
(\`sudo gem install cocoapods\` then \`pod setup\`). Node.js 20.9 or newer is
required. Then build the simulator app:

\`\`\`bash
npm install
flet-box build ios
\`\`\`

The command initializes iOS on first use, builds and synchronizes the web app,
generates the app icon, launch images and launch screen background from
\`assets/logo.png\`, and compiles
\`ios/build/Build/Products/Debug-iphonesimulator/App.app\`. It prints the
absolute path when finished. Install it on a running simulator with
\`xcrun simctl install booted <path>\`.

For a real device or the App Store, build the unsigned archive and sign it with
your Apple team:

\`\`\`bash
flet-box build ios --archive
\`\`\`

That writes \`ios/build/App.xcarchive\`. Open it in Xcode (Product → Archive) with
a signing team selected to export an IPA. To open the native project directly,
run \`npm run ios:open\`.

Replace \`assets/logo.png\` with a 1024×1024 logo before distributing; the icon,
the launch images and the launch background are all generated from it. The
launch background is the app brand color \`${SHELL_BRAND}\`, which lives in
\`scripts/sync-ios-assets.mjs\`.

Capacitor uses a local HTTPS origin (\`https://localhost\`) in the Android and
iOS WebViews. If the app calls a remote API, allow that origin in the API's
CORS configuration and use HTTPS for the remote service.

## Continuous Integration (GitHub Actions)

Two workflow files ship with the project, and they answer to different triggers:

- \`.github/workflows/build.yml\` — **the web, automatic**. Every push to \`main\`
  (and a manual run) builds \`www/\` and publishes it to **GitHub Pages**, in two
  jobs: **Build site** checks the app, bundles it and uploads the result; **Deploy
  to Pages** is the only job that can replace the live site, so a bundle that
  fails to build leaves the current one running. A \`v*\` tag is deliberately not
  a trigger: the Pages environment refuses a run that starts from a tag, so the
  release is deployed by running this workflow again after tagging.
- \`.github/workflows/build-native.yml\` — **Android and iOS, manual only**. Nothing
  runs on a push. Open **Actions → "… — native (manual)" → Run workflow** and pick
  \`android\`, \`ios\` or \`both\`. Each job uploads its build as a run artifact and
  prints the artifact name and the run URL in its own log.

### Publish the web (one-time setup)

1. Push this project to a GitHub repository.
2. Open **Settings → Pages** in that repo.
3. Set **Source** to **GitHub Actions** (not "Deploy from a branch"). Skip this
   and the deploy step fails on every push.
4. Push. The **Where this lives** step prints the address before the deploy runs,
   and the **Published** step prints it again as a run annotation, so you do not
   have to hunt for the environment box under the job.

The address this project publishes to is written at the top of
\`.github/workflows/build.yml\`. \`flet-box create <name> --repo <user>/<repo>\`
fills it in from the repo; without \`--repo\` it stays
\`https://TU-USUARIO.github.io/<name>/\`, and the header explains what is still a
guess. The build ignores that placeholder in \`fletbox.config.json\` and derives
the real address from this repository, so the OTA feed is correct either way.

The Pages address is a sub-path, so \`index.html\` uses relative asset paths and
works without changes.

**Why a push does not update anyone's app:** this same address is the OTA feed
installed apps poll, and the update check compares bundle **hashes**, not version
numbers. So the workflow leaves \`www/config.json\` out of every artifact that is
not a \`v*\` tag: the site is live for reading, while a device keeps running the
last \`flet-box release\` until a tag publishes a manifest. The **Where this
lives** step prints which of the two a given run was. Cut a release with
\`flet-box release --patch --push\` when the app is worth updating.

### Download the mobile artifacts

Start it by hand — **Actions → "… — native (manual)" → Run workflow**, pick a
platform — and open that run: the Android APK and the iOS \`.app\` are listed
under **Artifacts** at the bottom of the run summary, and the job's own log prints
the artifact name plus the URL of the run it belongs to.

> The workflow installs dependencies with \`npm install\`, which resolves the
> \`flet-box\` package from npm. If you develop against a local copy of the
> framework, publish it first — or add a step that checks out the framework and
> runs \`npm pkg set dependencies.flet-box=file:<path>\` before \`npm install\`.

## Ads (AdSense & AdMob) — optional

Both ad integrations ship **disabled by default**, ready to switch on. Replace
every \`ca-pub-XXXXXXXXXXXXXXXX\` / \`ca-app-pub-XXXXXXXXXXXXXXXX\` placeholder
with your own IDs from the AdSense/AdMob console. While developing keep test
mode on and never click your own live ads — AdMob can ban the account.

### AdSense (web)

\`index.html\` has a commented-out AdSense \`<script>\` in the \`<head>\`. To
enable: get an approved domain at https://www.google.com/adsense, put your
publisher ID in the script, and delete the surrounding \`<!--\` / \`-->\` so the
tag goes live. Ads only render on an approved domain, not on localhost. You can
also drop the \`AdSense\` widget into any screen (see
https://github.com/kuko53348/flet-box/blob/features/docs/widget/AdSense.md).

### AdMob (Android / iOS)

1. Install the Capacitor plugin:

   \`\`\`bash
   npm install @capacitor-community/admob
   \`\`\`

2. Add your AdMob **App ID** to the native projects.

   Android — \`android/app/src/main/AndroidManifest.xml\`, inside \`<application>\`:

   \`\`\`xml
   <meta-data
       android:name="com.google.android.gms.ads.APPLICATION_ID"
       android:value="ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY"/>
   \`\`\`

   iOS — \`ios/App/App/Info.plist\`, inside the top-level \`<dict>\`:

   \`\`\`xml
   <key>GADApplicationIdentifier</key>
   <string>ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY</string>
   \`\`\`

3. Sync and rebuild:

   \`\`\`bash
   npm run android:sync && npm run ios:sync
   \`\`\`

${kind === "blank"
    ? "4. Add an \`AdMob({...})\` widget from \`flet-box\` wherever you need a banner. Full\n   props in\n   https://github.com/kuko53348/flet-box/blob/features/docs/widget/AdMob.md."
    : "4. Uncomment the \`AdMob\` import and the \`AdMob({...})\` widget in\n   \`src/screens/HomeScreen.js\` (they are marked with ADMOB comments). Full\n   props in\n   https://github.com/kuko53348/flet-box/blob/features/docs/widget/AdMob.md."}

## Over-the-air updates (OTA)

This app can update its web layer without a new store submission. The project
ships with \`fletbox.config.json\`, which tells the app where to check for
updates:

\`\`\`json
{
  "update": {
    "url": "https://TU-USUARIO.github.io/TU-REPO/",
    "mode": "prompt"
  }
}
\`\`\`

- The GitHub repository **must be public**.
- \`TU-USUARIO\`/\`TU-REPO\` are a placeholder, not a setting: the build sees them as
  "not configured" and derives the Pages address from this project's \`repository\`
  field or git remote, so pushing the folder is enough. Edit \`update.url\` only
  when the app lives on another HTTPS host that serves your \`config.json\` + bundle.
- Enable GitHub Pages: **Settings → Pages → Source: GitHub Actions**. Without
  that the deploy step is green and no site exists.
- Cut a release with \`flet-box release --push\` (bumps the version, rebuilds
  \`www/\`, commits and tags \`vX.Y.Z\`). CI then deploys \`www/\` and installed
  apps self-update the next time they open.
- A plain \`git push\` also deploys \`www/\` — that is the preview, and the job
  prints the address. It never publishes \`www/config.json\`, because that file
  is the update feed and the app compares bundle **hashes**: without it an
  installed app finds no manifest and stays on the last release. Do not "fix"
  that gate; the release tag is the only thing that should reach users.
- Android and iOS are not built on a push. Start
  \`.github/workflows/build-native.yml\` from **Actions → Run workflow** and pick
  \`android\`, \`ios\` or \`both\`.
- The update URL is also reflected in \`www/config.json\` after \`flet-box
  createBundle www\`; it is baked into Android/iOS builds at \`cap sync\` time.
- Only web files are updated OTA. Native changes (plugins, permissions,
  manifest/Info.plist edits) still require a new store submission.

## Features

${kind === "blank"
    ? "- A single starter screen in `src/app.js` — grow it with `flet-box screen <Name>` and `flet-box component <Name>`\n- PWA icons and Capacitor Android launcher/splash assets\n- Capacitor iOS project, icon and launch screen assets\n- Dark/Light theme support"
    : "- Root screen: one filled action, one quiet one\n- Home screen: the spacing rhythm, the type scale and the three color roles,\n  drawn from the framework's own scale\n- About screen: `useState`, an `Input`, a `Dropdown`, a labelled `Switch`,\n  a `Slider` that moves the base font size, a `SnackBar` reply and an\n  `AlertDialog` before the destructive action" +
      (kind === "adaptive" ? "\n- Profile screen: session data from storage, linked from the menu" : "") +
      "\n- Neutral app bar with a theme toggle that carries a `Tooltip` name" +
      (kind === "sidebar" ? "" : "\n- Drawer menu for navigation") +
      "\n- PWA icons and Capacitor Android launcher/splash assets\n- Capacitor iOS project, icon and launch screen assets\n- Dark/Light theme support"}

## Project Structure

\`\`\`
${treeFor(kind)}
\`\`\`

## License

MIT
`;
};
// ============================================================
// ADDITIONS: MISSING SCREENS, COMPONENTS, AND APP TEMPLATES
// ============================================================

// Additional screen for adaptive template
export const profileScreenJs = () => `// screens/ProfileScreen.js
import { Container, Column, Row, Text, Icon, Divider, colors, Storage, goTo } from 'flet-box';
import { backgroundGradient } from '../database/backgrounds.js';

// Two words, from whatever the reader typed on the Preferences screen.
const initials = (name) =>
    name.trim().split(/\\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase();

const linkRow = (icon, label, note, route) => Container({
    padding: 16,
    bgColor: colors.card,
    border: '1px solid ' + colors.border,
    borderRadius: 16,
    cursor: 'pointer',
    child: Row({
        gap: 12,
        alignItems: 'center',
        children: [
            Icon({ name: icon, size: 20, color: colors.textSecondary }),
            Column({
                flex: 1,
                gap: 4,
                alignItems: 'stretch',
                children: [
                    Text({ text: label, size: 16, color: colors.text }),
                    Text({ text: note, size: 12, color: colors.textSecondary })
                ]
            }),
            Icon({ name: 'chevron_right', size: 20, color: colors.textSecondary })
        ]
    }),
    onclick: () => goTo(route)
});

export const ProfileScreen = () => {
    const name = Storage.getData('displayName') || '';

    return Container({
        flex: 1,
        padding: 24,
        bgColor: colors.background,
        gradient: backgroundGradient(),
        bgImage: colors.doodleBackground,
        bgRepeat: 'repeat',
        bgSize: '380px auto',
        bgBlur: 3,
        child: Column({
            gap: 24,
            alignItems: 'stretch',
            maxWidth: 480,
            margin: '0 auto',
            children: [
                Row({
                    gap: 16,
                    alignItems: 'center',
                    children: [
                        Container({
                            width: 64,
                            height: 64,
                            borderRadius: 999,
                            backgroundColor: colors.primaryBg,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            child: Text({
                                text: initials(name) || 'P',
                                size: 24,
                                weight: 'bold',
                                color: colors.primary
                            })
                        }),
                        Column({
                            flex: 1,
                            gap: 4,
                            alignItems: 'stretch',
                            children: [
                                Text({ text: name || 'No name yet', size: 18, weight: 'bold', color: colors.text }),
                                Text({
                                    text: name ? 'Saved on this device' : 'Add one under Preferences',
                                    size: 14,
                                    color: colors.textSecondary
                                })
                            ]
                        })
                    ]
                }),
                Divider(),
                Column({
                    gap: 8,
                    alignItems: 'stretch',
                    children: [
                        linkRow('tune', 'Settings', 'theme, background, language and bars', '/ajustes'),
                        linkRow('home', 'FletBox demo', 'framework overview and design system', '/home')
                    ]
                })
            ]
        })
    });
};

export default ProfileScreen;
`;

export const screensIndexJs = (template) => {
    const about = template === "blank" ? "" : "export { AboutScreen } from './AboutScreen.js';\n";
    const profile = template === "adaptive" ? "export { ProfileScreen } from './ProfileScreen.js';\n" : "";
    return `// screens/index.js
export { RootScreen } from './RootScreen.js';
export { HomeScreen } from './HomeScreen.js';
${about}export { PreferencesScreen } from './PreferencesScreen.js';
${profile}`;
};

// Layout components
export const backdropComponentJs = () => `// components/Backdrop.js
// A full-bleed image behind a page, the wallpaper recipe WhatsApp and Telegram
// use: the picture is faded to a texture and blurred, so the content on top
// stays readable, and it never eats a tap.
//
//   Stack({
//       flex: 1,
//       children: [
//           Page(),                                              // the content
//           Backdrop({ image: './src/assets/wallpaper.webp' })   // the texture
//       ]
//   })
//
// Any image works: a photo, a doodle, a pattern. Tune \`opacity\` (0.02-0.08 reads
// as texture), \`blur\`, and \`fit\`/\`position\` for the crop. Pass \`darkImage\` when
// the artwork needs a different ink on the dark theme: the theme is read on
// every render, so flipping it repaints the layer.
import { Container, getTheme } from 'flet-box';

export const Backdrop = ({
    image,
    darkImage = null,
    opacity = 0.05,
    blur = 8,
    fit = 'cover',
    position = 'center'
}) => {
    const src = darkImage && getTheme() === 'dark' ? darkImage : image;
    return Container({
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        zIndex: 0,
        pointerEvents: 'none',
        bgImage: src ? 'url("' + src + '")' : 'none',
        bgSize: fit,
        bgPosition: position,
        bgRepeat: 'no-repeat',
        opacity,
        filter: 'blur(' + blur + 'px)'
    });
};

export default Backdrop;
`;

export const appBarComponentJs = () => `// components/layouts/AppBarComponent.js
import { AppBar, Icon, Tooltip, colors, openDrawer, toggleTheme, getTheme } from 'flet-box';

// The bar is neutral — the surface token, not the brand — because a coloured strip
// on every screen competes with the one action the screen is asking for. One
// elevation step is enough to keep it off the page.
//
// It reads the theme instead of subscribing to it: setTheme() re-renders the app,
// so a component that subscribed would add a listener on every render and never
// remove it.
export const AppBarComponent = (props) => {
    const { title, isMobile = false, showBack = false, onBack = () => {} } = props ?? {};
    const isDark = getTheme() === 'dark';
    let menuButton = null;
    if (isMobile) {
        menuButton = Tooltip({
            text: 'Open the menu',
            position: 'bottom',
            child: Icon({
                name: 'menu',
                size: 24,
                height: 40,
                color: colors.text,
                'aria-label': 'Open the menu',
                onclick: () => openDrawer()
            })
        });
    }

    return AppBar({
        title: title,
        backgroundColor: colors.surface,
        titleColor: colors.text,
        iconColor: colors.text,
        centerTitle: false,
        showBackButton: showBack,
        leading: menuButton,
        // An icon-only control still needs a name, and a Tooltip is a description
        // (aria-describedby), not a name: the aria-label is what a screen reader says.
        actions: [
            Tooltip({
                text: isDark ? 'Switch to light' : 'Switch to dark',
                position: 'bottom',
                child: Icon({
                    name: isDark ? 'light_mode' : 'dark_mode',
                    size: 24,
                    height: 40,
                    color: colors.text,
                    'aria-label': isDark ? 'Switch to light' : 'Switch to dark',
                    onclick: () => toggleTheme()
                })
            })
        ],
        onBackPress: onBack,
        elevation: 1
    });
};

export default AppBarComponent;
`;

export const bottomNavJs = () => `// components/layouts/BottomNav.js - rounded bottom bar in the demo's dark style
import { Container, Icon, Row, colors, getCurrentPath, goTo, openDrawer } from 'flet-box';
import { t } from '../../core/i18n.js';
import { uiAppearance } from '../../core/uiPrefs.js';

// Scaffold re-runs this on every route change, which is why the current path is
// read here rather than passed in by the app. An item can be a destination or
// a "Menu" action that opens the drawer.
export const BottomNav = ({ items = [] } = {}) => {
    const defaultItems = [
        { icon: 'home', label: t('home'), route: '/home' },
        { icon: 'info', label: t('about'), route: '/about' },
        { icon: 'tune', label: t('settings'), route: '/ajustes' }
    ];
    const navItems = items.length
        ? items.map((item) =>
              item.action === 'drawer' ? { ...item, route: null, onPress: () => openDrawer() } : item
          )
        : defaultItems;
    const path = getCurrentPath();
    const currentIndex = Math.max(
        0,
        navItems.findIndex(
            (item) =>
                item.route &&
                (path === item.route || (item.route !== '/' && path.startsWith(item.route)))
        )
    );

    const bar = Container({
        bgColor: colors.card,
        border: '1px solid ' + colors.border,
        borderRadius: 24,
        padding: 8,
        child: Row({
            justifyContent: 'space-around',
            alignItems: 'center',
            gap: 8,
            children: navItems.map((item, index) => {
                const active = index === currentIndex;
                return Container({
                    width: 48,
                    height: 48,
                    borderRadius: 16,
                    bgColor: active ? colors.navActiveBg : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    'aria-label': item.label,
                    onPress: () => {
                        if (item.onPress) item.onPress();
                        else if (item.route) goTo(item.route);
                    },
                    child: Icon({
                        name: item.icon,
                        size: 22,
                        color: active ? colors.navActiveIcon : colors.navInactive
                    })
                });
            })
        })
    });

    // The bar theme chosen in Settings (same preference shape as the framework).
    const paintBarTheme = (theme) => {
        const base = {
            borderRadius: 24,
            bgColor: colors.card,
            border: '1px solid ' + colors.border,
            boxShadow: 'none',
            backdropFilter: 'none'
        };
        if (theme === 'glass') {
            bar.update({ ...base, bgColor: colors.glass, border: '1px solid ' + colors.glassBorder, backdropFilter: 'blur(16px)' });
        } else if (theme === 'neon') {
            bar.update({
                ...base,
                border: '1px solid ' + colors.primary,
                boxShadow: '0 0 18px color-mix(in srgb, ' + colors.primary + ' 35%, transparent)'
            });
        } else if (theme === 'floating') {
            bar.update({ ...base, borderRadius: 999, bgColor: colors.glass, backdropFilter: 'blur(16px)', boxShadow: '0 12px 30px ' + colors.shadow });
        } else if (theme === 'bounce') {
            bar.update({ ...base, borderRadius: 32, boxShadow: '0 8px 20px ' + colors.shadow });
        } else if (theme === 'spotlight') {
            bar.update({ ...base, boxShadow: '0 0 0 1px ' + colors.border + ', 0 10px 30px ' + colors.shadow });
        } else if (theme === 'neon-wave') {
            bar.update({
                ...base,
                border: '1px solid ' + colors.secondary,
                boxShadow: '0 0 22px color-mix(in srgb, ' + colors.secondary + ' 30%, transparent)'
            });
        } else {
            bar.update(base);
        }
    };
    paintBarTheme(uiAppearance.get().bartheme);

    const wrapper = Container({
        padding: '8px 16px 12px 16px',
        bgColor: colors.background,
        child: bar
    });
    const off = uiAppearance.subscribe((prefs) => paintBarTheme(prefs.bartheme));
    wrapper.onUnmount(off);
    return wrapper;
};

export default BottomNav;
`;

export const sidebarJs = () => `// components/layouts/Sidebar.js - desktop navigation in the demo's dark style
import { CollapsibleSideBar, Icon, Row, Text, colors, getCurrentPath, goTo } from 'flet-box';
import { t } from '../../core/i18n.js';
import { uiPrefs, sidebarPinnedNow, currentRailPosition, uiAppearance } from '../../core/uiPrefs.js';
import { APP_NAME } from '../../core/appInfo.js';

export const SIDEBAR_EXPANDED = 240;
export const SIDEBAR_COLLAPSED = 72;

/** Width the shell must give the sidebar for its current pin. */
export const sidebarWidth = () => (sidebarPinnedNow() ? SIDEBAR_EXPANDED : SIDEBAR_COLLAPSED);

// Scaffold re-runs this on every route change, so the active row can read the
// route itself instead of being rebuilt by the app.
export const Sidebar = ({ items = [] } = {}) => {
    const defaultItems = [
        { icon: 'home', label: t('home'), route: '/home' },
        { icon: 'info', label: t('about'), route: '/about' },
        { icon: 'person', label: t('profile'), route: '/profile' },
        { icon: 'tune', label: t('settings'), route: '/ajustes' }
    ];
    const menuItems = items.length ? items : defaultItems;
    const currentRoute = getCurrentPath();
    const entries = menuItems.map((item) => {
        const active = item.route === currentRoute;
        const icon = Icon({
            name: item.icon,
            size: 22,
            color: active ? colors.primary : colors.textSecondary
        });
        const label = Text({
            text: item.label,
            size: 14,
            weight: active ? 700 : 500,
            color: active ? colors.primary : colors.textSecondary,
            lineClamp: 1
        });
        const row = Row({
            width: '100%',
            height: 44,
            gap: 12,
            paddingLeft: 12,
            paddingRight: 12,
            borderRadius: 999,
            alignItems: 'center',
            cursor: 'pointer',
            bgColor: active ? colors.surface2 : 'transparent',
            'aria-label': item.label,
            onPress: () => goTo(item.route),
            children: [icon, label]
        });
        return { item, row, label };
    });

    const brandMark = () => Icon({ name: 'rocket_launch', size: 24, color: colors.primary, 'aria-label': APP_NAME });

    const sidebar = CollapsibleSideBar({
        id: 'app-sidebar',
        header: Row({
            width: '100%',
            gap: 12,
            paddingLeft: 16,
            alignItems: 'center',
            children: [
                brandMark(),
                Text({ text: APP_NAME, size: 16, weight: 700, color: colors.text, lineClamp: 1 })
            ]
        }),
        collapsedHeader: Row({
            width: '100%',
            paddingLeft: 16,
            alignItems: 'center',
            children: [brandMark()]
        }),
        widthExpanded: SIDEBAR_EXPANDED,
        widthCollapsed: SIDEBAR_COLLAPSED,
        railGroups: [{ items: entries.map((entry) => entry.row), position: 'center' }],
        pinned: sidebarPinnedNow(),
        railPosition: currentRailPosition(),
        railBgColor: colors.surface2,
        onPinChange: (pinned) => uiPrefs.set({ sidebarPinned: pinned }),
        onExpansionChange: () => sync()
    });

    const layout = (narrow) => {
        entries.forEach(({ row, label }) => {
            row.update({
                width: narrow ? 44 : '100%',
                justifyContent: narrow ? 'center' : 'flex-start',
                paddingLeft: narrow ? 0 : 12,
                paddingRight: narrow ? 0 : 12,
                gap: narrow ? 0 : 12
            });
            label.update({ visible: !narrow });
        });
    };

    const paintPanel = () => {
        const expanded = (sidebar.getExpansion?.() || 'rail') !== 'rail';
        const navTheme = uiAppearance.get().nav;
        if (navTheme === 'glass') {
            sidebar.update({
                bgColor: expanded ? colors.glass : 'transparent',
                borderRight: expanded ? '1px solid ' + colors.glassBorder : 'none',
                backdropFilter: expanded ? 'blur(16px)' : 'none',
                borderRadius: 0,
                margin: 0
            });
        } else if (navTheme === 'rounded') {
            sidebar.update({
                bgColor: expanded ? colors.surface : 'transparent',
                borderRight: 'none',
                backdropFilter: 'none',
                borderRadius: expanded ? 24 : 0,
                margin: expanded ? 8 : 0
            });
        } else {
            sidebar.update({
                bgColor: expanded ? colors.surface : 'transparent',
                borderRight: expanded ? '1px solid ' + colors.border : 'none',
                backdropFilter: 'none',
                borderRadius: 0,
                margin: 0
            });
        }
    };

    const sync = () => {
        layout((sidebar.getExpansion?.() || 'rail') === 'rail');
        paintPanel();
    };

    const observer = new ResizeObserver(() => {
        if (sidebar.getBoundingClientRect().width > 0) sync();
    });
    observer.observe(sidebar);

    sync();

    const offPrefs = uiPrefs.subscribe(() => {
        if (sidebar.isPinned?.() !== sidebarPinnedNow()) {
            sidebar.setPinned(sidebarPinnedNow());
        }
        sidebar.setRailPosition(currentRailPosition());
        sync();
    });
    const offAppearance = uiAppearance.subscribe(() => paintPanel());
    sidebar.onUnmount(() => {
        observer.disconnect();
        offPrefs();
        offAppearance();
    });

    return sidebar;
};

export default Sidebar;
`;

export const drawerMenuModularJs = () => `// components/layouts/DrawerMenu.js
import { Drawer, DrawerItem, Container, Column, Text, Icon, colors, closeDrawer } from 'flet-box';
import { t } from '../../core/i18n.js';
import { APP_NAME, APP_VERSION } from '../../core/appInfo.js';

const HERO_GRADIENT = 'linear-gradient(135deg, ' + colors.heroFrom + ' 0%, ' + colors.heroTo + ' 100%)';

export const DrawerMenu = ({ items = [] } = {}) => {
    const defaultItems = [
        { icon: 'home', label: t('home'), route: '/home' },
        { icon: 'info', label: t('about'), route: '/about' },
        { icon: 'person', label: t('profile'), route: '/profile' },
        { icon: 'tune', label: t('settings'), route: '/ajustes' }
    ];
    const menuItems = items.length ? items : defaultItems;
    return Drawer({
        header: Container({
            padding: 24,
            bgColor: colors.surface,
            borderBottom: '1px solid ' + colors.border,
            child: Column({
                alignItems: 'center',
                gap: 8,
                children: [
                    Container({
                        width: 48,
                        height: 48,
                        borderRadius: 16,
                        gradient: HERO_GRADIENT,
                        alignItems: 'center',
                        justifyContent: 'center',
                        child: Icon({ name: 'rocket_launch', size: 22, color: colors.onHero })
                    }),
                    Text({ text: APP_NAME, size: 18, weight: 700, color: colors.text }),
                    Text({ text: 'Starter demo', size: 12, color: colors.textSecondary })
                ]
            })
        }),
        body: menuItems.map((item) =>
            DrawerItem({
                icon: item.icon,
                label: item.label,
                route: item.route,
                onPress: () => closeDrawer()
            })
        ),
        footer: Container({
            padding: 16,
            borderTop: '1px solid ' + colors.border,
            child: Text({ text: 'Version ' + APP_VERSION, size: 12, color: colors.textSecondary, align: 'center' })
        })
    });
};

export default DrawerMenu;
`;

export const appInfoJs = (appName = "FletBox App", repo = null) => `// core/appInfo.js
// One place to fill in when this project is yours: the error report and the
// Settings screen read the same values. APP_REPO is the project's own GitHub
// repository (from --repo when the app was created), so the error report files
// the issue in the right tracker.
export const APP_NAME = '${appName}';
export const APP_VERSION = '1.0.0';
export const APP_REPO = '${repo || "OWNER/REPO"}';
// The community group (one row above Appearance in Settings) and the license
// line in About. Change them per project.
export const APP_COMMUNITY = 'https://chat.whatsapp.com/Jqo7fxMOXXj5bcXpVd8SIE?mode=gi_t';
export const APP_LICENSE = 'MIT';
export const FRAMEWORK_REPO = 'kuko53348/flet-box';
`;

export const uiPrefsJs = () => `// core/uiPrefs.js
// Shell preferences (sidebar pin, rail position) and chrome appearance
// (icons, bottom bar, adaptive bar, app bar). Settings edits them and the
// navigation reads them. Chrome, not content.
import { getData, saveData } from 'flet-box';

const KEY = 'app.ui.v1';
const DEFAULTS = { sidebarPinned: true, railPosition: 'center' };

const listeners = new Set();
let state = { ...DEFAULTS };
try {
    Object.assign(state, getData(KEY) || {});
} catch {
    // Storage unavailable (private mode): defaults for this session.
}

export const uiPrefs = {
    get: () => state,

    set(patch) {
        state = { ...state, ...patch };
        try {
            saveData(KEY, state);
        } catch {
            // Storage unavailable: this session keeps the change.
        }
        for (const listener of [...listeners]) listener(state);
    },

    subscribe(listener) {
        listeners.add(listener);
        return () => listeners.delete (listener);
    }
};

/** The pin as the shell reads it: anything but an explicit false is pinned. */
export const sidebarPinnedNow = () => uiPrefs.get().sidebarPinned !== false;

/** @returns {'top' | 'center' | 'bottom'} The rail position, defaulting to center. */
export const currentRailPosition = () => {
    switch (uiPrefs.get().railPosition) {
        case 'top':
            return 'top';
        case 'bottom':
            return 'bottom';
        default:
            return 'center';
    }
};

// ── Apariencia del chrome (misma forma que fletbox-ui del framework) ───────
// Iconos, barra inferior, barra adaptable (lateral) y app bar. Se guardan en
// localStorage y se reflejan en <body data-…> para que CSS/framework las lean.
const APPEARANCE_KEY = 'fletbox-ui';
const APPEARANCE_DEFAULTS = { icons: 'filled', bartheme: 'solid', nav: 'solid', appbar: 'solid' };
const appearanceListeners = new Set();
let appearance = { ...APPEARANCE_DEFAULTS };
try {
    const stored = getData(APPEARANCE_KEY) || {};
    if (stored && typeof stored === 'object') Object.assign(appearance, stored);
} catch {
    // Sin almacenamiento: valores por defecto.
}
const applyAppearance = () => {
    if (typeof document === 'undefined' || !document.body) return;
    for (const key of Object.keys(APPEARANCE_DEFAULTS)) {
        if (appearance[key]) document.body.dataset[key] = appearance[key];
    }
};
applyAppearance();
export const uiAppearance = {
    get: () => ({ ...appearance }),
    set(patch) {
        appearance = { ...appearance, ...patch };
        try {
            saveData(APPEARANCE_KEY, appearance);
        } catch {
            // Sesión solamente.
        }
        applyAppearance();
        for (const listener of [...appearanceListeners]) listener(appearance);
    },
    subscribe(listener) {
        appearanceListeners.add(listener);
        return () => appearanceListeners.delete (listener);
    }
};
`;

export const i18nJs = () => `// core/i18n.js
// One dictionary per language; t() reads the current one.
import { useState, Storage } from 'flet-box';

const MESSAGES = {
    en: { home: 'Home', about: 'About', settings: 'Settings', profile: 'Profile', hello: 'Hello' },
    es: { home: 'Inicio', about: 'Acerca de', settings: 'Ajustes', profile: 'Perfil', hello: 'Hola' },
    pt: { home: 'Início', about: 'Sobre', settings: 'Configurações', profile: 'Perfil', hello: 'Olá' },
    fr: { home: 'Accueil', about: 'À propos', settings: 'Paramètres', profile: 'Profil', hello: 'Bonjour' },
    de: { home: 'Startseite', about: 'Über', settings: 'Einstellungen', profile: 'Profil', hello: 'Hallo' },
    it: { home: 'Home', about: 'Informazioni', settings: 'Impostazioni', profile: 'Profilo', hello: 'Ciao' },
    ru: { home: 'Главная', about: 'О приложении', settings: 'Настройки', profile: 'Профиль', hello: 'Привет' },
    uk: { home: 'Головна', about: 'Про застосунок', settings: 'Налаштування', profile: 'Профіль', hello: 'Привіт' },
    zh: { home: '首页', about: '关于', settings: '设置', profile: '个人资料', hello: '你好' },
    ja: { home: 'ホーム', about: '概要', settings: '設定', profile: 'プロフィール', hello: 'こんにちは' },
    ko: { home: '홈', about: '정보', settings: '설정', profile: '프로필', hello: '안녕하세요' },
    ar: { home: 'الرئيسية', about: 'حول', settings: 'الإعدادات', profile: 'الملف الشخصي', hello: 'مرحبًا' },
    hi: { home: 'होम', about: 'परिचय', settings: 'सेटिंग्स', profile: 'प्रोफ़ाइल', hello: 'नमस्ते' },
    tr: { home: 'Ana sayfa', about: 'Hakkında', settings: 'Ayarlar', profile: 'Profil', hello: 'Merhaba' },
    pl: { home: 'Główna', about: 'O aplikacji', settings: 'Ustawienia', profile: 'Profil', hello: 'Cześć' },
    nl: { home: 'Home', about: 'Over', settings: 'Instellingen', profile: 'Profiel', hello: 'Hallo' },
    id: { home: 'Beranda', about: 'Tentang', settings: 'Pengaturan', profile: 'Profil', hello: 'Halo' },
    vi: { home: 'Trang chủ', about: 'Giới thiệu', settings: 'Cài đặt', profile: 'Hồ sơ', hello: 'Xin chào' },
    th: { home: 'หน้าแรก', about: 'เกี่ยวกับ', settings: 'การตั้งค่า', profile: 'โปรไฟล์', hello: 'สวัสดี' },
    he: { home: 'בית', about: 'אודות', settings: 'הגדרות', profile: 'פרופיל', hello: 'שלום' },
    fa: { home: 'خانه', about: 'درباره', settings: 'تنظیمات', profile: 'نمایه', hello: 'سلام' },
    ro: { home: 'Acasă', about: 'Despre', settings: 'Setări', profile: 'Profil', hello: 'Salut' },
    el: { home: 'Αρχική', about: 'Σχετικά', settings: 'Ρυθμίσεις', profile: 'Προφίλ', hello: 'Γεια σου' },
    sv: { home: 'Hem', about: 'Om', settings: 'Inställningar', profile: 'Profil', hello: 'Hej' },
    fil: { home: 'Home', about: 'Tungkol', settings: 'Mga Setting', profile: 'Profile', hello: 'Kumusta' }
};

export const LANGUAGES = [
    { id: 'en', label: 'English' },
    { id: 'es', label: 'Español' },
    { id: 'pt', label: 'Português' },
    { id: 'fr', label: 'Français' },
    { id: 'de', label: 'Deutsch' },
    { id: 'it', label: 'Italiano' },
    { id: 'ru', label: 'Русский' },
    { id: 'uk', label: 'Українська' },
    { id: 'zh', label: '中文' },
    { id: 'ja', label: '日本語' },
    { id: 'ko', label: '한국어' },
    { id: 'ar', label: 'العربية' },
    { id: 'hi', label: 'हिन्दी' },
    { id: 'tr', label: 'Türkçe' },
    { id: 'pl', label: 'Polski' },
    { id: 'nl', label: 'Nederlands' },
    { id: 'id', label: 'Indonesia' },
    { id: 'vi', label: 'Tiếng Việt' },
    { id: 'th', label: 'ไทย' },
    { id: 'he', label: 'עברית' },
    { id: 'fa', label: 'فارسی' },
    { id: 'ro', label: 'Română' },
    { id: 'el', label: 'Ελληνικά' },
    { id: 'sv', label: 'Svenska' },
    { id: 'fil', label: 'Filipino' }
];

const [language, setLanguage] = useState('template-language', Storage.getData('language') || 'en');

export const currentLanguage = () => language;

export const changeLanguage = (id) => {
    Storage.saveData('language', id);
    setLanguage(id);
};

export const t = (key) => MESSAGES[language.valueOf()]?.[key] ?? MESSAGES.en[key] ?? key;
`;

export const backgroundsJs = () => `// database/backgrounds.js
// The app's background system: a gradient per preset (the shell repaints when
// the Settings screen changes it), a "cover" preset tinted by whatever the app
// is showing, and an optional wallpaper image an app can layer on top.
import { useState, Storage } from 'flet-box';

export const BACKGROUNDS = [
    { id: 'cover', label: 'Cover' },
    { id: 'default', label: 'Default' },
    { id: 'ocean', label: 'Ocean' },
    { id: 'sunset', label: 'Sunset' },
    { id: 'forest', label: 'Forest' },
    { id: 'black', label: 'Black' }
];

const GRADIENTS = {
    default: '',
    ocean: 'linear-gradient(160deg, #0b2545 0%, #13315c 55%, #08101c 100%)',
    sunset: 'linear-gradient(160deg, #3b0d1a 0%, #7a1f3d 55%, #14060b 100%)',
    forest: 'linear-gradient(160deg, #0b2a1d 0%, #14532d 55%, #06130c 100%)',
    black: '#000000'
};

// The "cover" preset: tinted by whatever the app is showing, darkened so text
// stays readable on top. The screen that opens something calls
// setBackgroundCover(url) and the shell follows.
const COVER_TINT = 'linear-gradient(180deg, rgba(9, 9, 11, 0.45) 0%, rgba(9, 9, 11, 0.92) 78%)';
const coverGradient = (url) => (url ? \`\${COVER_TINT}, url("\${url}") center / cover no-repeat\` : '');

const stored = Storage.getData('background') || 'default';
const [background, setBackgroundState] = useState('template-background', stored);
const [coverUrl, setCoverState] = useState('template-background-cover', '');
const [gradient, setGradientState] = useState(
    'template-background-gradient',
    stored === 'cover' ? coverGradient(Storage.getData('background-cover') || '') : GRADIENTS[stored] || ''
);

export const currentBackground = () => background;
export const backgroundGradient = () => gradient;

/** Follows what the app is showing (a video, a song): its artwork tints "cover". */
export const setBackgroundCover = (url) => {
    const clean = String(url || '');
    if (!clean || clean === coverUrl) return;
    Storage.saveData('background-cover', clean);
    setCoverState(clean);
    if (background === 'cover') setGradientState(coverGradient(clean));
};

export const changeBackground = (id) => {
    Storage.saveData('background', id);
    setBackgroundState(id);
    setGradientState(id === 'cover' ? coverGradient(coverUrl || Storage.getData('background-cover') || '') : GRADIENTS[id] || '');
};
`;

export const preferencesScreenJs = () => `// screens/PreferencesScreen.js - Settings with the starter's modern dark look
import {
    BottomSheet,
    Column,
    Container,
    Dropdown,
    Icon,
    Row,
    Switch,
    Text,
    colors,
    getTheme,
    isSystemTheme,
    setTheme,
    useSystemTheme,
    applySystemTheme,
    useState
} from 'flet-box';
import { APP_NAME, APP_VERSION, APP_REPO, FRAMEWORK_REPO, APP_COMMUNITY, APP_LICENSE } from '../core/appInfo.js';
import { LANGUAGES, currentLanguage, changeLanguage } from '../core/i18n.js';
import { uiPrefs, sidebarPinnedNow, currentRailPosition, uiAppearance } from '../core/uiPrefs.js';
import { BACKGROUNDS, currentBackground, changeBackground, backgroundGradient } from '../database/backgrounds.js';

const THEME_OPTIONS = [
    { id: 'dark', label: 'Dark' },
    { id: 'light', label: 'Light' },
    { id: 'system', label: 'System' }
];

const RAIL_OPTIONS = [
    { id: 'top', label: 'Top' },
    { id: 'center', label: 'Center' },
    { id: 'bottom', label: 'Bottom' }
];

// Dropdown reads { label, value }, not { id, label }.
const LANGUAGE_OPTIONS = LANGUAGES.map((language) => ({ label: language.label, value: language.id }));

const ICON_OPTIONS = [
    { id: 'filled', label: 'Filled' },
    { id: 'rounded', label: 'Rounded' },
    { id: 'rounded-medium', label: 'Rounded medium' },
    { id: 'outlined', label: 'Outlined' },
    { id: 'sharp', label: 'Sharp' }
];

const BAR_OPTIONS = [
    { id: 'solid', label: 'Solid' },
    { id: 'glass', label: 'Glass' },
    { id: 'neon', label: 'Neon' },
    { id: 'floating', label: 'Floating pill' },
    { id: 'bounce', label: 'Bounce' },
    { id: 'spotlight', label: 'Spotlight' },
    { id: 'neon-wave', label: 'Neon wave' }
];

const NAV_OPTIONS = [
    { id: 'solid', label: 'Solid' },
    { id: 'glass', label: 'Glass' },
    { id: 'rounded', label: 'Rounded' }
];

const APPBAR_OPTIONS = [
    { id: 'solid', label: 'Solid' },
    { id: 'glass', label: 'Glass' },
    { id: 'neon', label: 'Neon' },
    { id: 'floating', label: 'Floating' }
];

const themeOption = () => (isSystemTheme() ? 'system' : getTheme() === 'dark' ? 'dark' : 'light');
const labelOf = (options, id) => options.find((option) => option.id === id)?.label || id;

const openExternal = (url) => {
    if (url && typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
};

// One reusable BottomSheet picker for every Settings selector.
let pickerSheet = null;
const openPicker = ({ title, options, current, onPick }) => {
    const buildContent = () => Column({
        width: '100%',
        gap: 4,
        children: options.map((option) => Row({
            width: '100%',
            gap: 12,
            padding: 12,
            borderRadius: 12,
            alignItems: 'center',
            cursor: 'pointer',
            bgColor: option.id === current ? colors.chipBg : 'transparent',
            onPress: () => {
                pickerSheet?.close();
                onPick(option.id);
            },
            children: [
                Text({ text: option.label, size: 16, color: colors.text, flex: 1, align: 'left' }),
                option.id === current ? Icon({ name: 'check', size: 20, color: colors.primary }) : null
            ].filter(Boolean)
        }))
    });
    if (!pickerSheet) {
        pickerSheet = BottomSheet({
            title,
            content: buildContent(),
            maxHeight: '75vh',
            borderRadius: 24,
            closeOnOverlayClick: true
        });
    } else {
        pickerSheet.updateTitle?. (title);
        pickerSheet.updateContent(buildContent());
    }
    pickerSheet.open();
};

const SettingRow = ({ icon, title, subtitle, trailing, onPress }) => Row({
    width: '100%',
    gap: 12,
    alignItems: 'center',
    cursor: onPress ? 'pointer' : 'default',
    onPress,
    children: [
        Container({
            width: 40,
            height: 40,
            borderRadius: 12,
            bgColor: colors.chipBg,
            alignItems: 'center',
            justifyContent: 'center',
            child: Icon({ name: icon, size: 20, color: colors.primary })
        }),
        Column({
            flex: 1,
            gap: 4,
            children: [
                Text({ text: title, size: 14, weight: 600, color: colors.text, align: 'left' }),
                subtitle ? (typeof subtitle === 'string' ? Text({ text: subtitle, size: 12, color: colors.textSecondary, align: 'left' }) : subtitle) : null
            ].filter(Boolean)
        }),
        trailing || null
    ].filter(Boolean)
});

const SectionCard = ({ title, children }) => Column({
    width: '100%',
    gap: 8,
    children: [
        Text({ text: title, size: 14, weight: 600, color: colors.textSecondary, align: 'left' }),
        Container({
            width: '100%',
            padding: 12,
            borderRadius: 20,
            bgColor: colors.card,
            border: '1px solid ' + colors.border,
            child: Column({ width: '100%', gap: 12, children })
        })
    ]
});

const Chevron = () => Icon({ name: 'chevron_right', size: 20, color: colors.textSecondary });

// Subtitle texts are kept so a pick updates the row in place.
const subtitleNodes = {};
const subtitleText = (key, text) => {
    const node = Text({ text, size: 12, color: colors.textSecondary, align: 'left' });
    subtitleNodes[key] = node;
    return node;
};
const setSubtitle = (key, text) => subtitleNodes[key]?.update({ text });

export const PreferencesScreen = () => {
    const [themeId, setThemeId] = useState('app-prefs-theme', themeOption());
    const [backgroundId, setBackgroundId] = useState('app-prefs-bg', String(currentBackground()));
    const [pinned, setPinned] = useState('app-prefs-pinned', sidebarPinnedNow());
    const [railId, setRailId] = useState('app-prefs-rail', currentRailPosition());
    const [languageId, setLanguageId] = useState(
        'app-prefs-language',
        String(currentLanguage()?.valueOf?. () ?? currentLanguage() ?? 'en')
    );
    const initialAppearance = uiAppearance.get();
    const [iconId, setIconId] = useState('app-prefs-icons', initialAppearance.icons);
    const [barId, setBarId] = useState('app-prefs-bartheme', initialAppearance.bartheme);
    const [navId, setNavId] = useState('app-prefs-nav', initialAppearance.nav);
    const [appBarId, setAppBarId] = useState('app-prefs-appbar', initialAppearance.appbar);

    const pickTheme = (id) => {
        if (id === 'system') {
            useSystemTheme(true);
            applySystemTheme();
        } else {
            useSystemTheme(false);
            setTheme(id);
        }
        setThemeId(id);
        setSubtitle('theme', labelOf(THEME_OPTIONS, id));
    };

    const pickBackground = (id) => {
        changeBackground(id);
        setBackgroundId(id);
        setSubtitle('background', labelOf(BACKGROUNDS, id));
    };

    const pickRail = (id) => {
        uiPrefs.set({ railPosition: id });
        setRailId(id);
        setSubtitle('rail', labelOf(RAIL_OPTIONS, id));
    };

    const pickLanguage = (id) => {
        changeLanguage(id);
        setLanguageId(id);
        setSubtitle('language', labelOf(LANGUAGE_OPTIONS, id));
    };

    const pickAppearance = (key, id, setter, options) => {
        uiAppearance.set({ [key]: id });
        setter(id);
        setSubtitle(key, labelOf(options, id));
    };

    const currentThemeId = String(themeId?.valueOf?. () ?? themeId);
    const currentBackgroundId = String(backgroundId?.valueOf?. () ?? backgroundId);
    const currentRail = String(railId?.valueOf?. () ?? railId);
    const currentLanguageId = String(languageId?.valueOf?. () ?? languageId);
    const isPinned = Boolean(pinned?.valueOf?. () ?? pinned);
    const currentAppearance = uiAppearance.get();

    return Container({
        flex: 1,
        bgColor: colors.background,
        gradient: backgroundGradient(),
        bgImage: colors.doodleBackground,
        bgRepeat: 'repeat',
        bgSize: '380px auto',
        bgBlur: 3,
        child: Column({
            flex: 1,
            minHeight: 0,
            overflow: 'auto',
            alignItems: 'center',
            padding: 16,
            children: [
                Container({
                    width: '100%',
                    maxWidth: 640,
                    paddingBottom: 24,
                    child: Column({
                        width: '100%',
                        gap: 16,
                        children: [
                            // Header
                            Row({
                                justify: 'space-between',
                                alignItems: 'center',
                                children: [
                                    Column({
                                        gap: 4,
                                        children: [
                                            Text({ text: 'Settings', size: 24, weight: 700, color: colors.text, align: 'left' }),
                                            Text({ text: 'Appearance and preferences', size: 12, color: colors.textSecondary, align: 'left' })
                                        ]
                                    }),
                                    Container({
                                        width: 48,
                                        height: 48,
                                        borderRadius: 999,
                                        bgColor: colors.card,
                                        border: '1px solid ' + colors.border,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        child: Icon({ name: 'settings', size: 22, color: colors.text })
                                    })
                                ]
                            }),

                            // Appearance
                            SectionCard({
                                title: 'Appearance',
                                children: [
                                    SettingRow({
                                        icon: 'contrast',
                                        title: 'Theme',
                                        subtitle: subtitleText('theme', labelOf(THEME_OPTIONS, currentThemeId)),
                                        trailing: Chevron(),
                                        onPress: () => openPicker({
                                            title: 'Theme',
                                            options: THEME_OPTIONS,
                                            current: currentThemeId,
                                            onPick: pickTheme
                                        })
                                    }),
                                    SettingRow({
                                        icon: 'interests',
                                        title: 'Icons',
                                        subtitle: subtitleText('icons', labelOf(ICON_OPTIONS, currentAppearance.icons)),
                                        trailing: Chevron(),
                                        onPress: () => openPicker({
                                            title: 'Icons',
                                            options: ICON_OPTIONS,
                                            current: currentAppearance.icons,
                                            onPick: (id) => pickAppearance('icons', id, setIconId, ICON_OPTIONS)
                                        })
                                    }),
                                    SettingRow({
                                        icon: 'wallpaper',
                                        title: 'Background',
                                        subtitle: subtitleText('background', labelOf(BACKGROUNDS, currentBackgroundId)),
                                        trailing: Chevron(),
                                        onPress: () => openPicker({
                                            title: 'Background',
                                            options: BACKGROUNDS,
                                            current: currentBackgroundId,
                                            onPick: pickBackground
                                        })
                                    })
                                ]
                            }),

                            // Navigation
                            SectionCard({
                                title: 'Navigation',
                                children: [
                                    SettingRow({
                                        icon: 'tune',
                                        title: 'Bottom bar',
                                        subtitle: subtitleText('bartheme', labelOf(BAR_OPTIONS, currentAppearance.bartheme)),
                                        trailing: Chevron(),
                                        onPress: () => openPicker({
                                            title: 'Bottom bar',
                                            options: BAR_OPTIONS,
                                            current: currentAppearance.bartheme,
                                            onPick: (id) => pickAppearance('bartheme', id, setBarId, BAR_OPTIONS)
                                        })
                                    }),
                                    SettingRow({
                                        icon: 'dock_to_right',
                                        title: 'Adaptive bar',
                                        subtitle: subtitleText('nav', labelOf(NAV_OPTIONS, currentAppearance.nav)),
                                        trailing: Chevron(),
                                        onPress: () => openPicker({
                                            title: 'Adaptive bar',
                                            options: NAV_OPTIONS,
                                            current: currentAppearance.nav,
                                            onPick: (id) => pickAppearance('nav', id, setNavId, NAV_OPTIONS)
                                        })
                                    }),
                                    SettingRow({
                                        icon: 'web_asset',
                                        title: 'App bar',
                                        subtitle: subtitleText('appbar', labelOf(APPBAR_OPTIONS, currentAppearance.appbar)),
                                        trailing: Chevron(),
                                        onPress: () => openPicker({
                                            title: 'App bar',
                                            options: APPBAR_OPTIONS,
                                            current: currentAppearance.appbar,
                                            onPick: (id) => pickAppearance('appbar', id, setAppBarId, APPBAR_OPTIONS)
                                        })
                                    }),
                                    Row({
                                        width: '100%',
                                        gap: 12,
                                        alignItems: 'center',
                                        children: [
                                            Container({
                                                width: 40,
                                                height: 40,
                                                borderRadius: 12,
                                                bgColor: colors.chipBg,
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                child: Icon({ name: 'push_pin', size: 20, color: colors.primary })
                                            }),
                                            Column({
                                                flex: 1,
                                                gap: 4,
                                                children: [
                                                    Switch({
                                                        label: 'Pin sidebar',
                                                        value: isPinned,
                                                        activeColor: colors.primary,
                                                        width: '100%',
                                                        onToggle: (value) => {
                                                            uiPrefs.set({ sidebarPinned: value });
                                                            setPinned(value);
                                                            setSubtitle('pinned', value ? 'Expanded panel' : 'Icons only');
                                                        }
                                                    }),
                                                    subtitleText('pinned', isPinned ? 'Expanded panel' : 'Icons only')
                                                ]
                                            })
                                        ]
                                    }),
                                    SettingRow({
                                        icon: 'align_vertical_center',
                                        title: 'Rail position',
                                        subtitle: subtitleText('rail', labelOf(RAIL_OPTIONS, currentRail)),
                                        trailing: Chevron(),
                                        onPress: () => openPicker({
                                            title: 'Rail position',
                                            options: RAIL_OPTIONS,
                                            current: currentRail,
                                            onPick: pickRail
                                        })
                                    })
                                ]
                            }),

                            // Language
                            SectionCard({
                                title: 'Language',
                                children: [
                                    Dropdown({
                                        label: 'App language',
                                        value: languageId,
                                        options: LANGUAGE_OPTIONS,
                                        variant: 'filled',
                                        width: '100%',
                                        onPress: pickLanguage
                                    })
                                ]
                            }),

                            // About
                            SectionCard({
                                title: 'About',
                                children: [
                                    Row({
                                        width: '100%',
                                        gap: 12,
                                        alignItems: 'center',
                                        children: [
                                            Container({
                                                width: 48,
                                                height: 48,
                                                borderRadius: 16,
                                                gradient: 'linear-gradient(135deg, ' + colors.heroFrom + ' 0%, ' + colors.heroTo + ' 100%)',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                child: Icon({ name: 'swap_horiz', size: 24, color: colors.onHero })
                                            }),
                                            Column({
                                                flex: 1,
                                                gap: 4,
                                                children: [
                                                    Text({ text: APP_NAME, size: 16, weight: 700, color: colors.text, align: 'left' }),
                                                    Text({ text: 'Version ' + APP_VERSION, size: 12, color: colors.textSecondary, align: 'left' })
                                                ]
                                            })
                                        ]
                                    }),
                                    Container({ height: 1, bgColor: colors.divider }),
                                    SettingRow({
                                        icon: 'code',
                                        title: 'App repository',
                                        subtitle: APP_REPO,
                                        trailing: Icon({ name: 'open_in_new', size: 18, color: colors.textSecondary }),
                                        onPress: () => openExternal('https://github.com/' + APP_REPO)
                                    }),
                                    SettingRow({
                                        icon: 'widgets',
                                        title: 'Framework FletBox',
                                        subtitle: FRAMEWORK_REPO,
                                        trailing: Icon({ name: 'open_in_new', size: 18, color: colors.textSecondary }),
                                        onPress: () => openExternal('https://github.com/' + FRAMEWORK_REPO)
                                    }),
                                    SettingRow({
                                        icon: 'forum',
                                        title: 'Community',
                                        subtitle: 'WhatsApp group',
                                        trailing: Icon({ name: 'open_in_new', size: 18, color: colors.textSecondary }),
                                        onPress: () => openExternal(APP_COMMUNITY)
                                    }),
                                    SettingRow({
                                        icon: 'verified',
                                        title: 'License',
                                        subtitle: APP_LICENSE
                                    })
                                ]
                            }),

                            Text({
                                text: 'FletBox starter · adaptive shell, in-place theming and one call per widget.',
                                size: 12,
                                color: colors.textSecondary,
                                align: 'center'
                            })
                        ]
                    })
                })
            ]
        })
    });
};

export default PreferencesScreen;
`;

export const blankRootScreenJs = () => `// screens/RootScreen.js - blank template
import { Container, Column, Text, Button, goTo, colors } from 'flet-box';

export const RootScreen = () => Container({
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: colors.background,
    child: Column({
        gap: 16,
        alignItems: 'center',
        children: [
            Text({ text: 'Welcome', size: 32, weight: 'bold', color: colors.text }),
            Button({
                text: 'Next',
                bgColor: colors.primary,
                color: colors.onPrimary,
                onPress: () => goTo('/home')
            })
        ]
    })
});

export default RootScreen;
`;

export const blankHomeScreenJs = () => `// screens/HomeScreen.js - blank template
import { Container, Column, Text, Button, goTo, colors } from 'flet-box';

export const HomeScreen = () => Container({
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: colors.background,
    child: Column({
        gap: 16,
        alignItems: 'center',
        maxWidth: 480,
        children: [
            Text({ text: 'FletBox', size: 24, weight: 'bold', color: colors.text }),
            Text({
                text: 'A zero-dependency, vanilla-JS UI framework.',
                size: 14,
                color: colors.textSecondary,
                align: 'center'
            }),
            Button({
                text: 'Settings',
                variant: 'outlined',
                onPress: () => goTo('/ajustes')
            })
        ]
    })
});

export default HomeScreen;
`;

export const blankAppJs = () => `// app.js - Blank template (welcome, framework home, Settings)
import { runApp, Scaffold, colors, ensureErrorReporter } from 'flet-box';
// Registers this app's design tokens. Without it every screen paints
// with the framework's own palette, and the file that looks like the design
// system is decoration.
import './database/themes.js';
import { APP_NAME, APP_VERSION, APP_REPO, FRAMEWORK_REPO } from './core/appInfo.js';
import { backgroundGradient } from './database/backgrounds.js';
import { RootScreen } from './screens/RootScreen.js';
import { HomeScreen } from './screens/HomeScreen.js';
import { PreferencesScreen } from './screens/PreferencesScreen.js';

// Fill appInfo.js with the repositories this project lives in: the error
// report offers this app's tracker and FletBox's own.
ensureErrorReporter({
    githubRepo: APP_REPO,
    frameworkRepo: FRAMEWORK_REPO,
    appName: APP_NAME,
    appVersion: APP_VERSION
});

const routes = {
    '/': RootScreen,
    '/home': HomeScreen,
    '/ajustes': PreferencesScreen
};

runApp(
    Scaffold({
        // The background preset the Settings screen writes, bound reactively.
        gradient: backgroundGradient(),
        routes,
        backgroundColor: colors.background
    }),
    'root'
);
`;

export const basicAppJs = () => `// app.js - Basic template (AppBar + Drawer)
import { runApp, Scaffold, colors, useState, atLeast, onBreakpointChange, ensureErrorReporter } from 'flet-box';
// Registers this app's design tokens. Without it every screen paints
// with the framework's own palette, and the file that looks like the design
// system is decoration.
import './database/themes.js';
import { APP_NAME, APP_VERSION, APP_REPO, FRAMEWORK_REPO } from './core/appInfo.js';
import { backgroundGradient } from './database/backgrounds.js';
import { AppBarComponent } from './components/layouts/AppBarComponent.js';
import { DrawerMenu } from './components/layouts/DrawerMenu.js';

// make sure to export all screens in screens/index.js for easier imports
import { RootScreen } from './screens/RootScreen.js';
import { HomeScreen } from './screens/HomeScreen.js';
import { AboutScreen } from './screens/AboutScreen.js';
import { PreferencesScreen } from './screens/PreferencesScreen.js';

// The report offers this app's tracker and FletBox's own: one place, appInfo.js.
ensureErrorReporter({
    githubRepo: APP_REPO,
    frameworkRepo: FRAMEWORK_REPO,
    appName: APP_NAME,
    appVersion: APP_VERSION
});

const routes = {
    '/': RootScreen,
    '/home': HomeScreen,
    '/about': AboutScreen,
    '/ajustes': PreferencesScreen
};

// The drawer is only reachable through the AppBar's menu button, so the shell has
// to know whether it is on a phone. Key-based state keeps the answer across
// re-renders; the subscription is registered once, at module scope, and only
// fires when the viewport crosses a breakpoint, not on every pixel of a resize.
const [isWide, setIsWide] = useState('isWide', atLeast('md'));
onBreakpointChange(() => setIsWide(atLeast('md')));

const MyApp = () => {
    const isMobile = !isWide.valueOf();
    return Scaffold({
        routes,
        gradient: backgroundGradient(),
        appBar: AppBarComponent({ title: 'FletBox', isMobile }),
        drawer: DrawerMenu(),
        backgroundColor: colors.background
    });
};

runApp(MyApp, 'root');
`;

export const fullAppJs =
  () => `// app.js - Full template (AppBar + Drawer + BottomNav)
import { runApp, Scaffold, colors, useState, atLeast, onBreakpointChange, ensureErrorReporter } from 'flet-box';
// Registers this app's design tokens. Without it every screen paints
// with the framework's own palette, and the file that looks like the design
// system is decoration.
import './database/themes.js';
import { APP_NAME, APP_VERSION, APP_REPO, FRAMEWORK_REPO } from './core/appInfo.js';
import { backgroundGradient } from './database/backgrounds.js';
import { AppBarComponent } from './components/layouts/AppBarComponent.js';
import { DrawerMenu } from './components/layouts/DrawerMenu.js';
import { BottomNav } from './components/layouts/BottomNav.js';

// make sure to export all screens in screens/index.js for easier imports
import { RootScreen } from './screens/RootScreen.js';
import { HomeScreen } from './screens/HomeScreen.js';
import { AboutScreen } from './screens/AboutScreen.js';
import { PreferencesScreen } from './screens/PreferencesScreen.js';

// The report offers this app's tracker and FletBox's own: one place, appInfo.js.
ensureErrorReporter({
    githubRepo: APP_REPO,
    frameworkRepo: FRAMEWORK_REPO,
    appName: APP_NAME,
    appVersion: APP_VERSION
});

const routes = {
    '/': RootScreen,
    '/home': HomeScreen,
    '/about': AboutScreen,
    '/ajustes': PreferencesScreen
};

// State is key-based, so the layout answer survives re-renders. One breakpoint
// subscription feeds it from module scope: registering it inside the component
// would add a listener on every render, and it only fires when a step is crossed.
const [isWide, setIsWide] = useState('isWide', atLeast('md'));
onBreakpointChange(() => setIsWide(atLeast('md')));

const MyApp = () => {
    // Structural read of the key, so crossing the breakpoint re-renders the shell.
    const isMobile = !isWide.valueOf();
    return Scaffold({
        routes,
        gradient: backgroundGradient(),
        appBar: AppBarComponent({ title: 'FletBox', isMobile }),
        drawer: DrawerMenu(),
        // A function, not an element: Scaffold re-runs it on each route change,
        // which is what keeps the active tab lit.
        bottomBar: isMobile ? () => BottomNav() : null,
        backgroundColor: colors.background
    });
};

runApp(MyApp, 'root');
`;

export const sidebarAppJs = () => `// app.js - Sidebar template (desktop only)
import { runApp, Scaffold, colors, ensureErrorReporter } from 'flet-box';
// Registers this app's design tokens. Without it every screen paints
// with the framework's own palette, and the file that looks like the design
// system is decoration.
import './database/themes.js';
import { APP_NAME, APP_VERSION, APP_REPO, FRAMEWORK_REPO } from './core/appInfo.js';
import { backgroundGradient } from './database/backgrounds.js';
import { AppBarComponent } from './components/layouts/AppBarComponent.js';
import { Sidebar, sidebarWidth } from './components/layouts/Sidebar.js';
import { RootScreen, HomeScreen, AboutScreen, PreferencesScreen } from './screens/index.js';

// The report offers this app's tracker and FletBox's own: one place, appInfo.js.
ensureErrorReporter({
    githubRepo: APP_REPO,
    frameworkRepo: FRAMEWORK_REPO,
    appName: APP_NAME,
    appVersion: APP_VERSION
});

const routes = {
    '/': RootScreen,
    '/home': HomeScreen,
    '/about': AboutScreen,
    '/ajustes': PreferencesScreen
};

const MyApp = () => Scaffold({
    routes,
    gradient: backgroundGradient(),
    appBar: AppBarComponent({ title: 'FletBox', isMobile: false }),
    // A function, not an element: Scaffold re-runs it on each route change,
    // which is what keeps the active row lit.
    leftNavBar: () => Sidebar(),
    leftNavBarWidth: sidebarWidth(),
    backgroundColor: colors.background
});

runApp(MyApp, 'root');
`;

export const adaptiveAppJs = () => `// app.js - Adaptive starter demo (modern dark dashboard + adaptive scaffold)
import { runApp, Scaffold, colors, ensureErrorReporter, useState, atLeast, onBreakpointChange } from 'flet-box';
// Registers this app's design tokens. Without it every screen paints
// with the framework's own palette, and the file that looks like the design
// system is decoration.
import './database/themes.js';
import { APP_NAME, APP_VERSION, APP_REPO, FRAMEWORK_REPO } from './core/appInfo.js';
import { backgroundGradient } from './database/backgrounds.js';
import { t } from './core/i18n.js';
import { DrawerMenu } from './components/layouts/DrawerMenu.js';
import { BottomNav } from './components/layouts/BottomNav.js';
import { Sidebar, sidebarWidth } from './components/layouts/Sidebar.js';

import { RootScreen } from './screens/RootScreen.js';
import { HomeScreen } from './screens/HomeScreen.js';
import { AboutScreen } from './screens/AboutScreen.js';
import { ProfileScreen } from './screens/ProfileScreen.js';
import { PreferencesScreen } from './screens/PreferencesScreen.js';

// The report offers this app's tracker and FletBox's own: one place, appInfo.js.
ensureErrorReporter({
    githubRepo: APP_REPO,
    frameworkRepo: FRAMEWORK_REPO,
    appName: APP_NAME,
    appVersion: APP_VERSION
});

const routes = {
    // The welcome is a stage: no bars, just the way in.
    '/': { body: RootScreen, bottomBar: false, leftNavBar: false },
    '/home': HomeScreen,
    '/about': AboutScreen,
    '/profile': ProfileScreen,
    '/ajustes': PreferencesScreen
};

// State is key-based, so the layout answer survives re-renders. The breakpoint
// subscription is registered once at module scope; lg (1024), not md: a phone
// in landscape is ~844-932 wide and must keep its bottom bar when rotated.
const [isWide, setIsWide] = useState('isWide', atLeast('lg'));
onBreakpointChange(() => setIsWide(atLeast('lg')));

const MyApp = () => {
    // Built inside the render pass so the t() reads are structural: changing
    // the language repaints the shell in place.
    const menu = [
        { icon: 'home', label: t('home'), route: '/home' },
        { icon: 'info', label: t('about'), route: '/about' },
        { icon: 'person', label: t('profile'), route: '/profile' },
        { icon: 'tune', label: t('settings'), route: '/ajustes' }
    ];
    const bottomMenu = [
        ...menu.slice(0, 3),
        { icon: 'menu', label: 'Menu', action: 'drawer' }
    ];
    const isMobile = !isWide.valueOf();
    return Scaffold({
        routes,
        gradient: backgroundGradient(),
        backgroundColor: colors.background,
        closeDrawerOnNavigate: true,
        drawer: isMobile ? DrawerMenu({ items: menu }) : null,
        bottomBar: isMobile ? () => BottomNav({ items: bottomMenu }) : null,
        leftNavBar: !isMobile ? () => Sidebar({ items: menu }) : null,
        leftNavBarWidth: isMobile ? 0 : sidebarWidth()
    });
};

runApp(MyApp, 'root');
`;

export const claudeMd = () =>
  [
    '# CLAUDE.md',
    '',
    'The rules for this project live in [AGENTS.md](../AGENTS.md). Read it first and',
    'follow it exactly — FletBox syntax only, real props only.',
    '',
    'Two shortcuts replace guessing:',
    '',
    '- `flet-box unpack <Widget>` prints every prop the widget really honors, with',
    '  its type, default and engine target. `--example` gives a call you can paste,',
    '  `--diff` lists the props that are documented but dead or used but undeclared.',
    '  `.fletbox/api/api.json` is the same surface for all widgets, as data.',
    '- Design is not improvised. The rules are a file: read',
    '  [skills/fletbox-design/SKILL.md](skills/fletbox-design/SKILL.md) before writing',
    '  a screen (the same text is mirrored to `.claude/skills/` and `.qoder/skills/`,',
    '  so those loaders find it by themselves). The set is four files: `fletbox-rules`',
    '  for the API contract, `fletbox-design` for the screen, `fletbox-motion` before',
    '  anything moves, `fletbox-memory` for the journal.',
    '  `npm run ui` proves the part a checker can prove (tokens,',
    '  the scale, 40px targets, labels, contrast) and cites the rule number it',
    '  broke; AGENTS.md §4 has the tables. Scale: 4 · 8 · 12 · 16 · 18 · 24 · 32 ·',
    '  40 · 48 · 64 · 96 spacing, radii 4/8/12/16/20/24/999, type 12 · 14 · 16 · 18 · 24',
    '  · 32 · 40 · 48.',
    '',
    'After every edit: `npm run check` (does it exist), `npm run ui` (is it clean),',
    'then look at the screen — the checker has no eyes.',
    '',
    'Memory: read `.fletbox/memory/MEMORY.md` and `notes/current-status.md` before',
    'working, and write what you learn there — `fletbox-memory` is the format — when',
    'the next session should not have to rediscover it.',
    '',
  ].join('\n');

export const cursorRules = () =>
  [
    '---',
    'description: FletBox app rules — real APIs only, no other framework',
    'globs: "**/*.js"',
    'alwaysApply: true',
    '---',
    '',
    'This is a FletBox app (vanilla JS, ESM, offline). The full contract is',
    '[AGENTS.md](../../AGENTS.md); read it before editing.',
    '',
    '- Widgets are function calls returning an element: `Text({ text: "Hi", size: 18 })`.',
    '  No JSX, no positional args, no Flutter/Vue/Svelte/React syntax or imports.',
    '- Before using a widget or prop you have not just seen in',
    '  `.fletbox/api/cheatsheet.md`, look it up: `flet-box unpack <Widget>` (or',
    '  `npm run check -- --props <Widget>`). If it is not listed, it does not exist —',
    '  do not invent it. `unpack --example` prints a call that is safe to paste.',
    '- Design rules: read [fletbox-design.mdc](./fletbox-design.mdc) in this',
    '  folder — the numbered design rules the agent is expected to follow. One',
    '  brand color per screen, taken from the `colors` tokens — never a hex literal.',
    '  Sizes come from the scale only: 4 · 8 · 12 · 16 · 18 · 24 · 32 · 40 · 48 · 64',
    '  · 96 spacing, radii 4/8/12/16/20/24/999, type 12 · 14 · 16 · 18 · 24 · 32 · 40 · 48.',
    '  See AGENTS.md §4.',
    '- Run `npm run check` after every change (does this API exist) and `npm run ui`',
    '  (is this screen clean: tokens, scale, 40px targets, labels, contrast). Fix',
    '  what they report; a warning stays only with a one-sentence reason.',
    '- Check `.fletbox/memory/MEMORY.md` at session start; record new non-obvious',
    '  findings there instead of re-deriving them.',
    '',
  ].join('\n');

/**
 * The handover note every session rewrites instead of appending to. It ships
 * filled with the scaffold's own state, so the first real session has the shape
 * to copy, and `fletbox-memory` owns the rules for keeping it honest.
 *
 * @param {string} appName
 * @param {string} template
 * @returns {string}
 */
export const memoryStatusMd = (appName, template) => {
  const today = new Date().toISOString().slice(0, 10);
  return [
    '# Status',
    '',
    'The handover file. Rewrite these lines as you work; do not append to them.',
    'Whoever opens this next may be a different model with no memory of this',
    'session, so "done" has to mean "verified" and "next" has to be a sentence,',
    'not a mood.',
    '',
    `**Doing:** nothing yet. This is the fresh \`${template}\` scaffold of \`${appName}\`.`,
    '',
    '**Done and verified:** the app boots and both gates pass on the template as',
    'created — `npm run check` (only real APIs) and `npm run ui` (tokens, the scale,',
    'tap targets, labels, contrast). That is the baseline; anything under it is',
    "whatever the next session changed.",
    '',
    '**Not done / half-done:** the screens and copy are the demo the template ships',
    'with. They are placeholders until a real screen replaces them.',
    '',
    '**Next:** write one sentence about what this app is for, then delete the demo',
    'screens it does not need.',
    '',
    '**Blocked:** none. Put the question to ask here the moment one exists.',
    '',
    `**Updated:** ${today} · scaffold.`,
    '',
  ].join('\n');
};

export const metricsLogMd = () =>
  [
    '# Generations',
    '',
    'The log of every `npm run verify` run in this app, newest last. One row per',
    'run: when it happened, whether the gates were green, which gates failed and',
    'which codes they reported.',
    '',
    'A **generation** is a run of consecutive failing rows that ends at the first',
    'green one — the rows before it are the corrections that were needed. A green',
    'row that follows a green row is a generation that needed none.',
    '',
    '**The north metric** is the share of generations whose *first* run was green:',
    'the code that passed the gate with no correction at all. It is measured by',
    '`npm run metrics`, which also prints the three failures that recurred most',
    'often and the rule each one should belong to. That list is the loop: a code',
    'that keeps coming back and has no rule behind it is a rule that has not been',
    'written yet.',
    '',
    '## Gate defects',
    '',
    'A code listed here was reported by the gate, not by the code it checked. The',
    'window is the first and the last day it accounts for, so the runs inside it',
    'count as passed and never feed the rule loop: that is the framework\'s debt,',
    'not a correction this app needed. `Fixed` empty (`—`) means the defect is',
    'still open. A run after `Fixed` counts again — a defect that comes back is',
    'this app\'s finding until the window is reopened. Remove a row to hand its',
    'findings back.',
    '',
    '| Code | Seen | Fixed | Where |',
    '| --- | --- | --- | --- |',
    '',
    '| When | Project | Result | Gates | Codes |',
    '| --- | --- | --- | --- | --- |',
    '',
  ].join('\n');

export const memoryIndexMd = (appName) =>
  [
    '# Memory index',
    '',
    `Persistent notes for the AI agent working on \`${appName}\`. One line per entry.`,
    'Read this at the start of every session; open the files it points at.',
    '',
    '- [Current status](notes/current-status.md) — what is built now, what is verified, what is next: the handover between AIs',
    '- [Project baseline](notes/baseline.md) — template, flet-box version, verified commands',
    '',
  ].join('\n');

export const memoryBaselineMd = (appName, template, version) =>
  [
    '---',
    'name: project-baseline',
    'description: What this app is, which FletBox version it runs, and the commands that are known to work',
    'metadata:',
    '  type: project',
    '---',
    '',
    `App \`${appName}\` created with \`flet-box create\` using the \`${template}\` template,`,
    `against \`flet-box@${version}\`. Vanilla JS, ESM, no runtime dependencies, offline.`,
    '',
    '**Why:** the agent needs the version and shape of the project up front; API names',
    'and templates shift between releases, and re-deriving them costs tokens every session.',
    '',
    '**How to apply:** trust this for the project layout. For props and widget names,',
    'trust `.fletbox/api/cheatsheet.md` and `npm run check`, not memory — that file is',
    'regenerated from the installed package and this one is not.',
    '',
    'Verified commands: `npm run dev` (:8000), `npm run check`, `npm run build`.',
    '',
  ].join('\n');

export const checkAppScript = (appName) =>
  [
    '// scripts/check-app.mjs',
    `// Anti-hallucination gate for ${appName}: every widget, prop and import in src/`,
    '// is checked against the flet-box package that is actually installed.',
    '//',
    '//   npm run check                    scan src/',
    '//   npm run check -- --props Button  print the real props of a widget',
    '//   npm run check -- --list          list every public export',
    '//   npm run check -- --json          machine-readable findings',
    '//',
    '// The package exports map only publishes "." and "./package.json", so the',
    "// checker's own file is imported by URL rather than by specifier.",
    '',
    "import path from 'node:path';",
    "import { createRequire } from 'node:module';",
    "import { pathToFileURL } from 'node:url';",
    '',
    "const require = createRequire(import.meta.url);",
    '',
    'function resolvePackage() {',
    "  const candidates = [path.resolve(process.cwd(), 'node_modules/flet-box')];",
    '  try {',
    "    candidates.push(path.dirname(require.resolve('flet-box/package.json')));",
    '  } catch {',
    '    /* not installed yet */',
    '  }',
    '  for (const dir of candidates) {',
    "    if (require('fs').existsSync(path.join(dir, 'bin/commands/checkApi.js'))) {",
    '      return dir;',
    '    }',
    '  }',
    "  console.error('flet-box package not found. Run: npm install');",
    '  process.exit(1);',
    '}',
    '',
    "const pkgDir = resolvePackage();",
    "const checker = path.join(pkgDir, 'bin', 'commands', 'checkApi.js');",
    "const { checkApi } = await import(pathToFileURL(checker).href);",
    '',
    "const { exitCode } = await checkApi(process.argv.slice(2));",
    'process.exit(exitCode);',
    '',
  ].join('\n');

// ---------------------------------------------------------------------------
// Skills
// ---------------------------------------------------------------------------
// The text lives in the package-root skills/ folder, one kebab-case directory per
// subject (rules, design, motion, memory) with a SKILL.md inside. A real file keeps
// the contract editable, diffable, and checkable by scripts/check-skills.mjs, which
// proves every widget and prop a skill names actually exists. The design rules come
// from Angelene Wallis, "No bullshit guide to UX" (2022), and "The UI/UX Playbook"
// (uxpeak), measured against this framework: every number is read off the installed
// palette or src/tools/scale.js, and they are numbered so `flet-box check-ui` can
// cite the one it broke.

/**
 * Cursor has no skills folder, so every skill also ships as a pointer rule: its own
 * frontmatter description as the trigger, and the path an agent must open. One text,
 * three loaders, never three edits — and no summary that can drift from the skill.
 *
 * @param {string} name kebab-case skill folder name
 * @param {{alwaysApply?: boolean, globs?: string}} [options]
 * @returns {string}
 */
export const skillCursorRule = (name, options = {}) =>
  [
    "---",
    `description: ${skills.skillDescription(name).split(" - ")[0]}`,
    `globs: ${JSON.stringify(options.globs || "src/**/*.js")}`,
    `alwaysApply: ${options.alwaysApply ? "true" : "false"}`,
    "---",
    "",
    `Read [skills/${name}/SKILL.md](../../skills/${name}/SKILL.md) before the work it`,
    "describes. The same bytes sit at `.claude/skills/…` and `.qoder/skills/…` so the",
    "loaders find them automatically, and that mirror is generated — edit the file",
    "above and regenerate, never the copy.",
    "",
    "A summary of the skill here would only drift, so this rule is only a pointer.",
    "",
    "Never invent a widget or prop: `flet-box unpack <Widget>` prints the real ones.",
    "",
  ].join("\n");

/**
 * The app-side twin of scripts/check-app.mjs for the clean-UI gate. Same
 * resolution dance, because the package exports map only publishes "." and
 * "./package.json".
 *
 * @param {string} appName
 * @returns {string}
 */
export const checkUiScript = (appName) =>
  [
    '// scripts/check-ui.mjs',
    `// Clean-UI gate for ${appName}: tokens, the 8-based scale, tap targets, field`,
    '// labels and measured WCAG contrast, checked by the installed flet-box.',
    '//',
    '//   npm run ui              scan src/ and fail on a real finding',
    '//   npm run ui -- --tokens  print the measured contrast of every token',
    '//   npm run ui -- --strict  contrast warnings fail the run too',
    '//   npm run ui -- --json    machine-readable findings',
    '',
    "import path from 'node:path';",
    "import { createRequire } from 'node:module';",
    "import { pathToFileURL } from 'node:url';",
    '',
    "const require = createRequire(import.meta.url);",
    '',
    'function resolvePackage() {',
    "  const candidates = [path.resolve(process.cwd(), 'node_modules/flet-box')];",
    '  try {',
    "    candidates.push(path.dirname(require.resolve('flet-box/package.json')));",
    '  } catch {',
    '    /* not installed yet */',
    '  }',
    "  const fs = require('fs');",
    '  for (const dir of candidates) {',
    "    if (fs.existsSync(path.join(dir, 'bin/commands/checkUi.js'))) return dir;",
    '  }',
    "  console.error('flet-box package not found. Run: npm install');",
    '  process.exit(1);',
    '}',
    '',
    "const checker = path.join(resolvePackage(), 'bin', 'commands', 'checkUi.js');",
    "const { checkUi } = await import(pathToFileURL(checker).href);",
    '',
    "const { exitCode } = await checkUi(process.argv.slice(2));",
    'process.exit(exitCode);',
    '',
  ].join('\n');
