// FletBox landing page — la web grande del framework (estilo reactnative.dev),
// construida con el propio FletBox (importa 'flet-box' como cualquier app
// generada: en local vía node_modules/flet-box enlazado al raíz del repo).
// Se publica en GitHub Pages desde este repo
// (workflow pages.yml): https://kuko53348.github.io/flet-box/
import {
    AnimatedBox,
    Button,
    CodeViewer,
    Column,
    Container,
    Icon,
    QRCode,
    Row,
    SnackBar,
    Text,
    clipboard,
    colors,
    atLeast,
    goTo,
    onBreakpointChange,
    runApp,
    useState
} from 'flet-box';

const DOCS = 'https://kuko53348.github.io/flet-box-docs/';
const GALLERY = 'https://kuko53348.github.io/flet-box-widgets-exemples/';
const STUDIO = 'https://kuko53348.github.io/flet-box-UI/';
const TEMPLATES_URL = 'https://kuko53348.github.io/flet-box-UI/templates';
const GITHUB_REPO = 'https://github.com/kuko53348/flet-box';
const NPM = 'https://www.npmjs.com/package/flet-box';
const STUDIO_ACTIONS = 'https://github.com/kuko53348/flet-box-UI/actions/workflows/build-native.yml';
// Links de descarga directa por plataforma (los pasa el usuario).
// Vacío = aún no hay enlace público: los botones caen al workflow de
// build o a copiar los comandos. Al rellenar uno, descarga directo.
const DOWNLOAD_LINKS = {
    docsAndroidApk: 'https://www.apklis.cu/application/com.fletbox.flet.box.docs',
    studioAndroidApk: '',
    studioIos: '',
    runnerAndroidApk: '',
    runnerIos: '',
    storeAndroidApk: '',
    storeIos: '',
    serviciosAndroidApk: 'https://www.apklis.cu/application/com.fletbox.servicios.gastronomicos',
    guantanameraAndroidApk: 'https://www.apklis.cu/application/com.fletbox.guantanamera'
};
const VERSION = 'v1.1.6';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';
const REDUCED_MOTION = typeof window !== 'undefined' && window.matchMedia?. ('(prefers-reduced-motion: reduce)')?.matches;

const open = (url) => {
    if (typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
};

const notify = (message) => SnackBar({ message, type: 'success', duration: 2200 }).show();

const copyText = (text) => {
    clipboard.copy(text);
    notify('Copied to clipboard');
};

const SAMPLE = `import {
  Button, Column, Container, Text,
  colors, runApp, useState
} from 'flet-box';

const App = () => {
  const [count, setCount] = useState('count', 0);
  const label = \`Clicked \${count.valueOf()} times\`;
  return Container({
    padding: 24,
    child: Column({
      gap: 16,
      children: [
        Text({ text: label, size: 24, color: colors.text }),
        Button({
          text: 'Click me',
          onPress: () => setCount(count.valueOf() + 1)
        })
      ]
    })
  });
};

runApp(App, 'root');`;

// ---------------------------------------------------------- piezas base
const pill = (text, strong = false) => Container({
    padding: 8,
    borderRadius: 999,
    backgroundColor: strong ? colors.glass : colors.primaryBg,
    border: strong ? `1px solid ${colors.glassBorder}` : undefined,
    child: Text({ text, size: 12, weight: '700', color: strong ? colors.text : colors.primary })
});

const eyebrow = (text) => pill(text.toUpperCase());

const logoTile = (size = 40) => Container({
    width: size,
    height: size,
    borderRadius: 12,
    backgroundColor: colors.primary,
    bgImage: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 100%)`,
    alignItems: 'center',
    justifyContent: 'center',
    child: Icon({ name: 'rocket_launch', size: 24, color: colors.onPrimary })
});

const avatarCircle = (from, to, initial) => Container({
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: colors.primary,
    bgImage: `linear-gradient(135deg, ${from} 0%, ${to} 100%)`,
    alignItems: 'center',
    justifyContent: 'center',
    child: Text({ text: initial, size: 12, weight: '700', color: colors.onPrimary })
});

const divider = () => Container({
    width: '100%',
    height: 2,
    borderRadius: 999,
    bgImage: `linear-gradient(90deg, transparent 0%, ${colors.primary}55 50%, transparent 100%)`
});

const navLink = (label, url) => Button({
    text: label,
    variant: 'text',
    size: 'small',
    height: 40,
    color: colors.text,
    onPress: () => open(url)
});

// runApp con routes no renderiza la ruta por sí solo (eso es trabajo de
// Scaffold): la raíz ramifica con su propio estado y navigate() mueve
// ambas cosas a la vez — URL del router + página visible.
let currentPageSetter = null;
let transitionHandler = null;
let wipeBusy = false;
const navigate = (path, event) => {
    if (transitionHandler) {
        transitionHandler(path, event);
        return;
    }
    goTo(path);
    currentPageSetter?. (pageKeyFromPath(path));
};

const routeLink = (label, path) => Button({
    text: label,
    variant: 'text',
    size: 'small',
    height: 40,
    color: colors.text,
    onPress: (event) => navigate(path, event)
});

const sectionHead = (eye, title, sub, align = 'center') => Column({
    className: 'fb-reveal',
    'data-fb-key': `head-${title}`,
    gap: 12,
    alignItems: align === 'center' ? 'center' : 'flex-start',
    children: [
        eyebrow(eye),
        Text({ text: title, size: 40, weight: '700', color: colors.text, align }),
        Text({ text: sub, size: 16, color: colors.textSecondary, align })
    ]
});

// ---------------------------------------------------------- navegación
const navBar = () => {
    const [wideHook, setWide] = useState('lp.navWide', atLeast('md'));
    const [menuHook, setMenu] = useState('lp.navMenu', false);
    onBreakpointChange(() => setWide(atLeast('md')));
    const wide = Boolean(wideHook.valueOf());
    const menuOpen = Boolean(menuHook.valueOf());
    const goClose = (path) => (event) => {
        setMenu(false);
        navigate(path, event);
    };
    const mobileLink = (label, path) => Button({
        text: label,
        variant: 'text',
        height: 48,
        color: colors.text,
        onPress: goClose(path)
    });
    return Container({
        pos: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        z: 6,
        width: '100%',
        backgroundColor: colors.glass,
        backdropFilter: 'blur(16px) saturate(1.4)',
        borderBottom: `1px solid ${colors.glassBorder}`,
        child: Container({
            width: '100%',
            maxWidth: 1152,
            alignSelf: 'center',
            padding: '8px 24px',
            child: Column({
                gap: 8,
                alignItems: 'stretch',
                children: [
                    Row({
                        gap: 12,
                        wrap: true,
                        alignItems: 'center',
                        children: [
                            Container({
                                onClick: (event) => navigate('/', event),
                                child: Row({
                                    gap: 8,
                                    alignItems: 'center',
                                    children: [
                                        logoTile(36),
                                        Text({ text: 'FletBox', size: 18, weight: '700', color: colors.text })
                                    ]
                                })
                            }),
                            pill(VERSION),
                            Container({ flex: 1 }),
                            ...(wide ? [
                                routeLink('Docs', '/install/docs'),
                                routeLink('Live gallery', '/install/gallery'),
                                routeLink('Studio', '/install/studio'),
                                routeLink('Templates', '/install/templates'),
                                routeLink('Projects', '/projects'),
                                routeLink('Install', '/install'),
                                navLink('GitHub', GITHUB_REPO),
                                Button({
                                    text: 'Get started',
                                    iconRight: 'arrow_forward',
                                    size: 'small',
                                    height: 40,
                                    gradient: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)',
                                    onPress: (event) => navigate('/install', event)
                                })
                            ] : [Button({
                                icon: menuOpen ? 'close' : 'menu',
                                'aria-label': menuOpen ? 'Close menu' : 'Open menu',
                                width: 48,
                                height: 48,
                                minWidth: 48,
                                borderRadius: 999,
                                gradient: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)',
                                onPress: () => setMenu(!menuOpen)
                            })])
                        ]
                    }),
                    ...(menuOpen && !wide ? [Column({
                        gap: 4,
                        alignItems: 'stretch',
                        children: [
                            mobileLink('Documentation', '/install/docs'),
                            mobileLink('Live gallery', '/install/gallery'),
                            mobileLink('Studio', '/install/studio'),
                            mobileLink('Templates', '/install/templates'),
                            mobileLink('Projects', '/projects'),
                            mobileLink('Install', '/install'),
                            Button({
                                text: 'GitHub repository',
                                variant: 'text',
                                height: 48,
                                color: colors.text,
                                onPress: () => {
                                    setMenu(false);
                                    open(GITHUB_REPO);
                                }
                            }),
                            Button({
                                text: 'Get started',
                                iconRight: 'arrow_forward',
                                height: 48,
                                borderRadius: 16,
                                gradient: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)',
                                onPress: goClose('/install')
                            })
                        ]
                    })] : [])
                ]
            })
        })
    });
};

// ---------------------------------------------------------- hero
const installCard = () => Container({
    width: '100%',
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.surface,
    border: `1px solid ${colors.border}`,
    boxShadow: `0 12px 32px ${colors.shadow}`,
    child: Column({
        gap: 8,
        children: [
            Row({
                gap: 8,
                alignItems: 'center',
                children: [
                    Text({ text: 'INSTALL', size: 12, weight: '700', color: colors.primary }),
                    Text({ text: 'FletBox from npm', size: 14, weight: '600', color: colors.text, flex: 1 }),
                    Button({
                        icon: 'content_copy',
                        'aria-label': 'Copy install command',
                        variant: 'text',
                        width: 40,
                        height: 40,
                        minWidth: 40,
                        padding: 0,
                        borderRadius: 12,
                        color: colors.textSecondary,
                        onPress: () => copyText('npm install flet-box')
                    })
                ]
            }),
            Text({ text: '$ npm install flet-box', size: 14, fontFamily: MONO, color: colors.text }),
            Text({ text: '$ npx flet-box create my-app', size: 14, fontFamily: MONO, color: colors.textSecondary })
        ]
    })
});

const codeGhost = (text, style) => AnimatedBox({
    child: Text({
        text,
        pos: 'absolute',
        z: 0,
        size: 32,
        weight: '700',
        fontFamily: MONO,
        color: `${colors.primary}40`,
        ...style
    }),
    // Bucle de fondo: flotacion continua ida y vuelta (sin blur de entrada,
    // que al re-renderizar parpadeaba repitiendo el desenfoque).
    animations: REDUCED_MOTION ? [] : [{
        effect: 'translateY',
        from: -4,
        to: 5,
        duration: 2600,
        loop: true,
        reverse: true,
        delay: (text.length * 7) % 4 * 1000
    }],
    timing: 'ease-in-out',
    fillMode: 'both'
});
const glyphField = (items) => items.map(([text, style]) => codeGhost(text, style));

const hero = () => Container({
    width: '100%',
    paddingTop: 128,
    pos: 'relative',
    overflow: 'hidden',
        child: Row({
        gap: 48,
        wrap: true,
        alignItems: 'center',
        children: [
            ...glyphField([
                ['</>', { top: 20, right: '5%' }],
                ['//', { top: 36, left: '30%', size: 20, color: `${colors.secondary}2e` }],
                [';', { top: 90, left: '8%', size: 28, color: `${colors.secondary}33` }],
                ['{}', { top: '44%', left: '1%', size: 40, color: `${colors.secondary}33` }],
                ['()', { top: '34%', left: '45%', size: 26, color: `${colors.primary}26` }],
                ['[]', { top: 64, right: '2%', size: 28, color: `${colors.secondary}2e` }],
                ['&&', { bottom: 24, left: '3%', size: 22, color: `${colors.primary}26` }],
                ['::', { top: '70%', right: '1%', size: 24, color: `${colors.secondary}26` }],
                ['=>', { bottom: 8, right: '26%', size: 24, color: `${colors.primary}2e` }],
                ['++', { bottom: 40, left: '40%', size: 20, color: `${colors.primary}2e` }],
                ['</>', { top: 14, left: '42%', size: 64, color: `${colors.primary}1f` }],
                ['=>', { top: '52%', right: '1%', size: 56, color: `${colors.primary}26` }],
                ['{}', { bottom: 6, left: '30%', size: 72, color: `${colors.secondary}1a` }]
            ], 'landing'),
            Container({
                className: 'fb-reveal',
                'data-fb-key': 'hero-left',
                flex: 1,
                minWidth: 272,
                child: Column({
                    gap: 16,
                    alignItems: 'flex-start',
                    children: [
                        pill(`${VERSION} · Zero runtime dependencies`, true),
                        Column({
                            gap: 0,
                            children: [
                                Text({ text: 'Build real interfaces', size: atLeast('md') ? 48 : 32, weight: '700', lineHeight: 1.2, color: colors.text }),
                                Text({ text: 'in pure JavaScript.', size: atLeast('md') ? 48 : 32, weight: '700', lineHeight: 1.2, color: colors.primary })
                            ]
                        }),
                        Text({
                            text: 'FletBox is a vanilla-JavaScript UI framework: declarative widgets, reactive state and one file per screen. No build step to learn, no lock-in — the same code runs in the browser, as a PWA, as an APK and as an IPA.',
                            size: 16,
                            color: colors.textSecondary
                        }),
                        Row({
                            gap: 12,
                            wrap: true,
                            children: [
                                Button({
                                    text: 'Get started',
                                    iconRight: 'arrow_forward',
                                    height: 48,
                                    borderRadius: 16,
                                    gradient: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)',
                                    onPress: (event) => navigate('/install', event)
                                }),
                                Button({
                                    text: 'See the widgets live',
                                    iconLeft: 'play_arrow',
                                    variant: 'outlined',
                                    height: 48,
                                    borderRadius: 16,
                                    color: colors.text,
                                    borderColor: colors.border,
                                    onPress: () => open(GALLERY)
                                })
                            ]
                        }),
                        installCard(),
                        Row({
                            gap: 12,
                            alignItems: 'center',
                            wrap: true,
                            children: [
                                Row({
                                    gap: 8,
                                    children: [
                                        avatarCircle('#f97316', '#dc2626', 'S'),
                                        avatarCircle('#0ea5e9', '#2563eb', 'G'),
                                        avatarCircle('#7c3aed', '#2563eb', 'D')
                                    ]
                                }),
                                Column({
                                    gap: 4,
                                    flex: 1,
                                    children: [
                                        Text({ text: 'Real apps shipped with FletBox', size: 14, weight: '700', color: colors.text }),
                                        Text({ text: 'Servicios Gastronómicos · Guantanamera · Docs', size: 12, color: colors.textSecondary })
                                    ]
                                }),
                                routeLink('See projects', '/projects')
                            ]
                        })
                    ]
                })
            }),
            Container({
                className: 'fb-reveal',
                'data-fb-key': 'hero-code',
                flex: 1,
                minWidth: 272,
                padding: 2,
                borderRadius: 18,
                bgImage: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 55%, #0891b2 100%)',
                boxShadow: `0 24px 48px ${colors.shadow}`,
                child: Container({
                    borderRadius: 16,
                    overflow: 'hidden',
                    child: AnimatedBox({
                        preset: 'zoomIn',
                        child: CodeViewer({
                            code: SAMPLE,
                            title: 'src/app.js',
                            showLineNumbers: true,
                            maxHeight: 440
                        })
                    })
                })
            })
        ]
    })
});

// ---------------------------------------------------------- secciones
const statCard = (value, label) => Container({
    className: 'fb-reveal',
    'data-fb-key': `stat-${label}`,
    flex: 1,
    minWidth: 160,
    padding: 24,
    borderRadius: 20,
    backgroundColor: colors.surface,
    border: `1px solid ${colors.border}`,
    boxShadow: `0 12px 32px ${colors.shadow}`,
    child: Column({
        gap: 8,
        alignItems: 'center',
        children: [
            Container({
                width: 40,
                height: 4,
                borderRadius: 999,
                bgImage: `linear-gradient(90deg, ${colors.primary} 0%, ${colors.secondary} 100%)`
            }),
            Text({ text: value, size: 40, weight: '700', color: colors.primary, align: 'center' }),
            Text({ text: label, size: 12, color: colors.textSecondary, align: 'center' })
        ]
    })
});

const featureCard = (icon, title, body, from, to, wide = false) => Container({
    className: 'fb-reveal fb-lift fb-shake-hover',
    'data-fb-key': `feature-${title}`,
    flex: wide ? 2 : 1,
    minWidth: wide ? 272 : 260,
    padding: 24,
    borderRadius: 20,
    backgroundColor: colors.surface,
    border: `1px solid ${colors.border}`,
    boxShadow: `0 12px 32px ${colors.shadow}`,
    child: Column({
        gap: 12,
        children: [
            Container({
                width: 48,
                height: 48,
                borderRadius: 16,
                backgroundColor: colors.primary,
                bgImage: `linear-gradient(135deg, ${from} 0%, ${to} 100%)`,
                alignItems: 'center',
                justifyContent: 'center',
                child: Icon({ name: icon, size: 24, color: colors.onPrimary })
            }),
            Text({ text: title, size: 18, weight: '700', color: colors.text }),
            Text({ text: body, size: 14, color: colors.textSecondary })
        ]
    })
});

const categoryCard = (initials, title, count, desc, from, to) => Container({
    className: 'fb-reveal fb-lift fb-shake-hover',
    'data-fb-key': `cat-${title}`,
    flex: 1,
    minWidth: 240,
    padding: 24,
    borderRadius: 20,
    backgroundColor: colors.surface,
    border: `1px solid ${colors.border}`,
    boxShadow: `0 12px 32px ${colors.shadow}`,
    onClick: () => open(GALLERY),
    child: Column({
        gap: 12,
        children: [
            Row({
                gap: 12,
                alignItems: 'center',
                children: [
                    Container({
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        backgroundColor: colors.primary,
                        bgImage: `linear-gradient(135deg, ${from} 0%, ${to} 100%)`,
                        alignItems: 'center',
                        justifyContent: 'center',
                        child: Text({ text: initials, size: 14, weight: '700', color: colors.onPrimary })
                    }),
                    Text({ text: title, size: 16, weight: '700', color: colors.text, flex: 1 })
                ]
            }),
            Text({ text: desc, size: 14, color: colors.textSecondary }),
            Text({ text: `${count} widgets · live examples`, size: 12, weight: '700', color: colors.primary })
        ]
    })
});

const stepCard = (number, title, lines) => Container({
    flex: 1,
    minWidth: 260,
    padding: 24,
    borderRadius: 20,
    backgroundColor: colors.surface,
    border: `1px solid ${colors.border}`,
    boxShadow: `0 12px 32px ${colors.shadow}`,
    child: Column({
        gap: 16,
        children: [
            Row({
                gap: 12,
                alignItems: 'center',
                children: [
                    Container({
                        width: 40,
                        height: 40,
                        borderRadius: 999,
                        backgroundColor: colors.primary,
                        bgImage: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 100%)`,
                        alignItems: 'center',
                        justifyContent: 'center',
                        child: Text({ text: number, size: 16, weight: '700', color: colors.onPrimary })
                    }),
                    Text({ text: title, size: 16, weight: '700', color: colors.text, flex: 1 })
                ]
            }),
            Column({
                gap: 8,
                children: lines.map((line) => Container({
                    width: '100%',
                    padding: 12,
                    borderRadius: 12,
                    backgroundColor: colors.background,
                    border: `1px solid ${colors.border}`,
                    child: Text({ text: `$ ${line}`, size: 14, fontFamily: MONO, color: colors.text })
                }))
            })
        ]
    })
});

// ---------------------------------------------------------- página
// Fondo fijo: aurora + rejilla anclados al viewport (el contenido se
// desliza delante, con profundidad). Con movimiento reducido, se queda.
const BG_ATTACHMENT = (
    typeof window !== 'undefined'
    && window.matchMedia?. ('(prefers-reduced-motion: reduce)').matches
) ? 'scroll' : 'fixed';

const pageShell = (content) => Column({
    width: '100%',
    minHeight: '100dvh',
    backgroundColor: colors.background,
    bgImage: `radial-gradient(1100px 560px at 88% 0%, ${colors.primary}4d 0%, transparent 70%), radial-gradient(900px 500px at 0% 0%, ${colors.secondary}40 0%, transparent 70%), radial-gradient(circle at 1px 1px, ${colors.primary}26 1.5px, transparent 0)`,
    backgroundSize: '100% 100%, 100% 100%, 26px 26px',
    backgroundAttachment: BG_ATTACHMENT,
    children: [
        navBar(),
        content,
        Container({
            width: '100%',
            backgroundColor: colors.surface,
            borderTop: `1px solid ${colors.border}`,
            child: Container({
                width: '100%',
                maxWidth: 1152,
                alignSelf: 'center',
                padding: 24,
                child: Column({
                    gap: 24,
                    children: [
                        Row({
                            gap: 32,
                            wrap: true,
                            alignItems: 'flex-start',
                            children: [
                                Column({
                                    gap: 8,
                                    flex: 1,
                                    children: [
                                        Row({
                                            gap: 8,
                                            alignItems: 'center',
                                            children: [
                                                logoTile(36),
                                                Text({ text: 'FletBox', size: 18, weight: '700', color: colors.text })
                                            ]
                                        }),
                                        Text({ text: 'Vanilla-JavaScript UI framework. Web, PWA, Android and iOS from the same code.', size: 14, color: colors.textSecondary })
                                    ]
                                }),
                                Column({
                                    gap: 4,
                                    alignItems: 'flex-start',
                                    children: [
                                        Text({ text: 'FRAMEWORK', size: 12, weight: '700', color: colors.textSecondary }),
                                        routeLink('Documentation', '/install/docs'),
                                        routeLink('Live gallery', '/install/gallery'),
                                        routeLink('Install', '/install'),
                                        navLink('npm package', NPM)
                                    ]
                                }),
                                Column({
                                    gap: 4,
                                    alignItems: 'flex-start',
                                    children: [
                                        Text({ text: 'BUILD', size: 12, weight: '700', color: colors.textSecondary }),
                                        navLink('FletBox Studio', STUDIO),
                                        navLink('Templates', TEMPLATES_URL),
                                        navLink('GitHub repository', GITHUB_REPO)
                                    ]
                                })
                            ]
                        }),
                        Text({
                            text: 'FletBox · Declarative widgets, reactive state, zero dependencies.',
                            size: 12,
                            color: colors.textSecondary
                        })
                    ]
                })
            })
        })
    ]
});

const homeContent = () => Container({
            width: '100%',
            maxWidth: 1152,
            alignSelf: 'center',
            padding: 24,
            child: Column({
                gap: 64,
                alignItems: 'stretch',
                children: [
                    hero(),
                    divider(),
                    Row({
                        gap: 16,
                        wrap: true,
                        children: [
                            statCard('66', 'widgets in the live gallery'),
                            statCard('1029', 'live examples to read'),
                            statCard('721', 'typed engine props'),
                            statCard('0', 'runtime dependencies')
                        ]
                    }),
                    divider(),
                    Column({
                        gap: 32,
                        alignItems: 'stretch',
                        children: [
                            sectionHead('Why FletBox', 'Learn once, write anywhere.', 'One declarative model for every surface your app lives on — browser, home screen, phone and desktop web.'),
                            Row({
                                gap: 16,
                                wrap: true,
                                alignItems: 'stretch',
                                children: [
                                    featureCard('code', 'Declarative by default', 'A widget is a function call that returns a real DOM element. Props are the whole API: look it up in the cheatsheet, type it, done.', '#7c3aed', '#2563eb', true),
                                    featureCard('bolt', 'Reactive state', 'Key-based useState with subscribers. Updates repaint only what changed, and scroll position and focus survive the repaint.', '#f59e0b', '#db2777'),
                                    featureCard('devices', 'Runs everywhere', 'The same screen serves as a web app, an installable PWA, an Android APK and an iOS app through Capacitor.', '#059669', '#0ea5e9'),
                                    featureCard('cloud_off', 'Offline by design', 'Zero runtime dependencies and no CDN. Everything an app needs ships inside the bundle it was built from.', '#0891b2', '#7c3aed'),
                                    featureCard('touch_app', 'Build by dragging', 'FletBox Studio edits the real component tree — drag, drop, copy — and every prop keeps a clickable control. Export is a runnable project folder.', '#ea580c', '#dc2626'),
                                    featureCard('extension', 'Extensible widgets', 'Custom widgets follow the same factory pattern as the built-ins, with composeUpdate and lifecycle cleanup from day one.', '#65a30d', '#059669')
                                ]
                            })
                        ]
                    }),
                    Column({
                        gap: 32,
                        alignItems: 'stretch',
                        children: [
                            sectionHead('The widget set', 'Everything is a widget.', 'Every exported widget, each variant rendered live in the gallery with the exact call that produced it underneath.', 'left'),
                            Row({
                                gap: 16,
                                wrap: true,
                                alignItems: 'stretch',
                                children: [
                                    categoryCard('LC', 'Layout & Containers', 9, 'Rows, columns, stacks and grids — the boxes everything else lives in.', '#7c3aed', '#2563eb'),
                                    categoryCard('BC', 'Basic content', 6, 'Text, images, icons, video and media primitives.', '#059669', '#0ea5e9'),
                                    categoryCard('IA', 'Inputs & actions', 11, 'Buttons, fields, sliders, switches and pickers that work with keyboard and touch.', '#f59e0b', '#db2777'),
                                    categoryCard('FO', 'Feedback & overlays', 9, 'Dialogs, sheets, snackbars and tooltips with focus, Escape and scroll handled.', '#0891b2', '#7c3aed')
                                ]
                            }),
                            Container({
                                padding: 24,
                                borderRadius: 24,
                                backgroundColor: colors.secondary,
                                bgImage: 'radial-gradient(90% 160% at 95% 0%, rgba(255,255,255,0.28) 0%, transparent 55%), linear-gradient(135deg, #7c3aed 0%, #2563eb 55%, #0891b2 100%)',
                                boxShadow: `0 24px 48px ${colors.shadow}`,
                                child: Row({
                                    gap: 16,
                                    wrap: true,
                                    alignItems: 'center',
                                    children: [
                                        Column({
                                            gap: 4,
                                            flex: 1,
                                            children: [
                                                Text({ text: '66 widgets · 1029 live examples', size: 24, weight: '700', color: colors.onSecondary }),
                                                Text({ text: 'Read the property table, watch the same prop move something.', size: 14, color: colors.onSecondary })
                                            ]
                                        }),
                                        Button({
                                            text: 'Explore the gallery',
                                            iconLeft: 'play_arrow',
                                            height: 48,
                                            borderRadius: 16,
                                            bgColor: colors.onSecondary,
                                            textColor: colors.secondary,
                                            onPress: () => open(GALLERY)
                                        })
                                    ]
                                })
                            })
                        ]
                    }),
                    divider(),
                    Column({
                        gap: 32,
                        alignItems: 'stretch',
                        children: [
                            sectionHead('Quick start', 'Get started in a minute.', 'From empty folder to a running screen in three commands.'),
                            Row({
                                gap: 16,
                                wrap: true,
                                alignItems: 'stretch',
                                children: [
                                    stepCard('1', 'Install', ['npm install flet-box']),
                                    stepCard('2', 'Create your app', ['npx flet-box create my-app']),
                                    stepCard('3', 'Run and build', ['npm run dev', 'npm run build'])
                                ]
                            })
                        ]
                    }),
                    Container({
                        padding: 32,
                        borderRadius: 24,
                        backgroundColor: colors.secondary,
                        bgImage: 'radial-gradient(90% 160% at 0% 0%, rgba(255,255,255,0.28) 0%, transparent 55%), linear-gradient(135deg, #0891b2 0%, #2563eb 55%, #7c3aed 100%)',
                        boxShadow: `0 24px 48px ${colors.shadow}`,
                        child: Column({
                            gap: 16,
                            alignItems: 'flex-start',
                            children: [
                                Text({ text: 'Build without a terminal', size: 32, weight: '700', color: colors.onSecondary }),
                                Text({
                                    text: 'FletBox Studio is a full drag-and-drop builder that works like the CLI — without leaving the app. Projects, events, datasets and marketplace components, exported as a runnable folder.',
                                    size: 16,
                                    color: colors.onSecondary
                                }),
                                Button({
                                    text: 'Open FletBox Studio',
                                    iconRight: 'arrow_forward',
                                    height: 48,
                                    borderRadius: 16,
                                    bgColor: colors.onSecondary,
                                    textColor: colors.secondary,
                                    onPress: () => open(STUDIO)
                                })
                            ]
                        })
                    })
                ]
            })
        });

const Landing = () => pageShell(homeContent());

// ---------------------------------------------------------- /install
const commandRow = (line) => Container({
    width: '100%',
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.background,
    border: `1px solid ${colors.border}`,
    child: Row({
        gap: 8,
        alignItems: 'center',
        children: [
            Text({ text: `$ ${line}`, size: 14, fontFamily: MONO, color: colors.text, flex: 1 }),
            Button({
                icon: 'content_copy',
                'aria-label': `Copy command: ${line}`,
                variant: 'text',
                width: 40,
                height: 40,
                minWidth: 40,
                padding: 0,
                borderRadius: 12,
                color: colors.textSecondary,
                onPress: () => copyText(line)
            })
        ]
    })
});

const terminalCard = (title, lines, note, action) => Container({
    className: 'fb-reveal',
    'data-fb-key': `term-${title}`,
    flex: 1,
    minWidth: 272,
    padding: 24,
    borderRadius: 20,
    backgroundColor: colors.surface,
    border: `1px solid ${colors.border}`,
    boxShadow: `0 12px 32px ${colors.shadow}`,
    child: Column({
        gap: 16,
        children: [
            Row({
                gap: 8,
                alignItems: 'center',
                children: [
                    Text({ text: title, size: 18, weight: '700', color: colors.text, flex: 1 }),
                    Button({
                        text: 'Copy all',
                        variant: 'outlined',
                        size: 'small',
                        height: 40,
                        borderRadius: 12,
                        color: colors.text,
                        borderColor: colors.border,
                        onPress: () => copyText(lines.join('\n'))
                    })
                ]
            }),
            Column({
                gap: 8,
                children: lines.map(commandRow)
            }),
            ...(note ? [Text({ text: note, size: 12, color: colors.textSecondary })] : []),
            ...(action ? [Button({
                text: action.label,
                iconRight: 'arrow_forward',
                size: 'small',
                height: 40,
                borderRadius: 12,
                variant: 'outlined',
                color: colors.text,
                borderColor: colors.border,
                onPress: () => open(action.url)
            })] : [])
        ]
    })
});

const SOURCE_EXCERPT = `import {
    Button, CodeViewer, Column, Container,
    Icon, Row, SnackBar, Text,
    clipboard, colors, goTo, runApp, useState
} from 'flet-box';

const routes = {
    '/': Landing,
    '/install': InstallPage,
    '/projects': ProjectsPage,
    '/install/docs': () => AppDetailPage('docs'),
    '/install/runner': () => AppDetailPage('runner'),
    '/install/store': () => AppDetailPage('store'),
    '/install/servicios': () => AppDetailPage('servicios'),
    '/install/guantanamera': () => AppDetailPage('guantanamera'),
    '/install/templates': () => AppDetailPage('templates'),
    '/404': Landing
};

const AppRoot = () => {
    const [pageHook, setPage] = useState('lp.page', pageFromLocation());
    currentPageSetter = setPage;
    const page = pageHook.valueOf();
    if (page === 'install') return InstallPage();
    if (page === 'projects') return ProjectsPage();
    if (page === 'docs' || page === 'gallery' || page === 'studio' || page === 'runner' || page === 'store' || page === 'servicios' || page === 'guantanamera') {
        return AppDetailPage(page);
    }
    return Landing();
};

runApp(AppRoot, 'root', true, routes);`;

const sourcePoint = (icon, title, desc) => Container({
    className: 'fb-reveal',
    'data-fb-key': `point-${title}`,
    width: '100%',
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.surface,
    border: `1px solid ${colors.border}`,
    boxShadow: `0 12px 32px ${colors.shadow}`,
    child: Row({
        gap: 12,
        alignItems: 'center',
        children: [
            Container({
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: colors.primaryBg,
                alignItems: 'center',
                justifyContent: 'center',
                child: Icon({ name: icon, size: 20, color: colors.primary })
            }),
            Column({
                gap: 4,
                flex: 1,
                children: [
                    Text({ text: title, size: 14, weight: '700', color: colors.text }),
                    Text({ text: desc, size: 14, color: colors.textSecondary })
                ]
            })
        ]
    })
});

let sourceFetched = false;

const sourceSection = () => {
    const [codeHook, setCode] = useState('lp.sourceCode', SOURCE_EXCERPT);
    if (!sourceFetched && typeof window !== 'undefined') {
        sourceFetched = true;
        fetch(new URL('src/app.js', window.location.href))
            .then((r) => (r.ok ? r.text() : ''))
            .then((text) => {
                if (text && text.includes('const appSelector')) setCode(text);
            })
            .catch (() => {});
    }
    return Column({
    gap: 32,
    alignItems: 'stretch',
    children: [
        sectionHead('Source code', 'This page is 100% FletBox.', 'No React, no Vue, no CDN: one HTML shell and one JavaScript file that imports the framework like any generated app. What you see is the source.', 'left'),
        Row({
            gap: 16,
            wrap: true,
            alignItems: 'stretch',
            children: [
                Container({
                    flex: 1,
                    minWidth: 272,
                    borderRadius: 16,
                    boxShadow: `0 24px 48px ${colors.shadow}`,
                    child: CodeViewer({
                        code: String(codeHook.valueOf() || SOURCE_EXCERPT),
                        title: '/src/app.js',
                        showLineNumbers: true,
                        maxHeight: 640
                    })
                }),
                Container({
                    flex: 1,
                    minWidth: 272,
                    child: Column({
                        gap: 16,
                        alignItems: 'stretch',
                        children: [
                            sourcePoint('code', 'One file does everything', 'Landing, /install and the per-app pages all live in src/app.js of this repo (tools/website).'),
                            sourcePoint('extension', 'Framework imports only', 'Widgets come from the flet-box package itself — Button, Row, Column, CodeViewer, SnackBar — the same API your apps use.'),
                            sourcePoint('devices', 'Any surface, same code', 'This page ships as a single-file bundle built with flet-box createBundle, PWA shell included.'),
                            Row({
                                gap: 16,
                                wrap: true,
                                alignItems: 'stretch',
                                children: [
                                    terminalCard('Run this page locally', [
                                        'cd tools/website',
                                        'npm link flet-box',
                                        'node ../../bin/cli.js run-spa --port 9090'
                                    ], 'Then open http://localhost:9090 — this install page lives at /install.', { label: 'Framework repository', url: GITHUB_REPO })
                                ]
                            })
                        ]
                    })
                })
            ]
        }),
        Container({
            className: 'fb-reveal',
            width: '100%',
            padding: 24,
            borderRadius: 20,
            backgroundColor: colors.surface,
            border: `1px solid ${colors.border}`,
            boxShadow: `0 12px 32px ${colors.shadow}`,
            child: Column({
                gap: 12,
                children: [
                    Text({ text: 'Repository tree', size: 18, weight: '700', color: colors.text }),
                    Text({ text: 'tools/website/index.html — shell + importmap (flet-box → node_modules)', size: 12, fontFamily: MONO, color: colors.textSecondary }),
                    Text({ text: 'tools/website/src/app.js — landing, /install and per-app pages', size: 12, fontFamily: MONO, color: colors.textSecondary }),
                    Text({ text: 'tools/website/manifest.json — PWA install (Android & iOS home screen)', size: 12, fontFamily: MONO, color: colors.textSecondary }),
                    Text({ text: 'tools/website/service-worker.js — offline shell', size: 12, fontFamily: MONO, color: colors.textSecondary })
                ]
            })
        })
    ]
    });
};

// ---------------------------------------------------------- hero estilo Expo Go
// Titular centrado, tabs por plataforma, mockup de teléfono con un mini
// Runner funcional, QR escaneable a esta misma página y badges de
// instalación. El destino del QR cambia con el tab (en el emulador
// Android, 10.0.2.2 alcanza la máquina anfitriona).
const INSTALL_TABS = {
    android: {
        label: 'Android',
        caption: 'Scan with your Android phone',
        urlFor: (origin) => `${origin}/install`,
        steps: [
            'Scan the QR with your Android phone camera',
            'Open this install page on the device',
            'Pick your app Android version below'
        ]
    },
    ios: {
        label: 'iOS',
        caption: 'Scan with your iPhone',
        urlFor: (origin) => `${origin}/install`,
        steps: [
            'Scan the QR with your iPhone camera',
            'Open this install page in Safari',
            'Install the PWA, or build the Studio app below'
        ]
    },
    emulator: {
        label: 'Android Emulator',
        caption: 'Open in the Android Emulator',
        urlFor: (origin) => `${origin.replace('localhost', '10.0.2.2')}/install`,
        steps: [
            'Start run-spa on your PC (port 9090)',
            'Open the Android Emulator browser',
            'Visit the QR address — 10.0.2.2 reaches your machine'
        ]
    },
    simulator: {
        label: 'iOS Simulator',
        caption: 'Open in the iOS Simulator',
        urlFor: (origin) => `${origin}/install`,
        steps: [
            'Start run-spa on your PC (port 9090)',
            'Open the iOS Simulator browser',
            'Visit the QR address — localhost is your machine'
        ]
    }
};

const phoneRow = (from, to, name, host) => Container({
    width: '100%',
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.background,
    border: `1px solid ${colors.border}`,
    child: Row({
        gap: 12,
        alignItems: 'center',
        children: [
            Container({
                width: 36,
                height: 36,
                borderRadius: 12,
                backgroundColor: colors.primary,
                bgImage: `linear-gradient(135deg, ${from} 0%, ${to} 100%)`,
                alignItems: 'center',
                justifyContent: 'center',
                child: Text({ text: name.charAt(0), size: 14, weight: '700', color: colors.onPrimary })
            }),
            Column({
                gap: 4,
                flex: 1,
                children: [
                    Text({ text: name, size: 14, weight: '600', color: colors.text, lineClamp: 1 }),
                    Text({ text: host, size: 12, color: colors.textSecondary, lineClamp: 1 })
                ]
            })
        ]
    })
});

const phoneMockup = () => Container({
    width: '100%',
    maxWidth: 300,
    padding: 12,
    borderRadius: 24,
    backgroundColor: colors.secondary,
    boxShadow: `0 24px 48px ${colors.shadow}`,
    child: Container({
        width: '100%',
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: colors.surface,
        child: Column({
            children: [
                Container({
                    width: '100%',
                    padding: 16,
                    child: Column({
                        gap: 12,
                        children: [
                            Text({ text: '9:41', size: 12, weight: '700', color: colors.text }),
                            Text({ text: 'FletBox Runner', size: 18, weight: '700', color: colors.text }),
                            Text({ text: 'Your projects, full-screen', size: 12, color: colors.textSecondary }),
                            phoneRow('#7c3aed', '#2563eb', 'Studio on the web', 'github.io/flet-box-UI'),
                            phoneRow('#db2777', '#f59e0b', 'Widget gallery', 'github.io/flet-box-widgets'),
                            phoneRow('#059669', '#0ea5e9', 'Docs FletBox', 'github.io/flet-box-docs'),
                            Button({
                                text: 'Open',
                                iconLeft: 'play_arrow',
                                height: 40,
                                borderRadius: 12,
                                gradient: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)',
                                onPress: () => open(STUDIO)
                            })
                        ]
                    })
                }),
                Container({
                    width: '100%',
                    padding: 12,
                    borderTop: `1px solid ${colors.border}`,
                    alignItems: 'center',
                    child: Text({ text: 'Scan · Install · Go', size: 12, color: colors.textSecondary })
                })
            ]
        })
    })
});

const expoHero = () => {
    const [tabHook, setTab] = useState('lp.installTab', 'android');
    const tabKey = String(tabHook.valueOf() || 'android');
    const tab = INSTALL_TABS[tabKey] || INSTALL_TABS.android;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:9090';
    const targetUrl = tab.urlFor(origin);
    const tabButton = (keyName) => Button({
        text: INSTALL_TABS[keyName].label,
        variant: tabKey === keyName ? 'filled' : 'outlined',
        size: 'small',
        height: 40,
        borderRadius: 999,
        gradient: tabKey === keyName ? 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)' : undefined,
        color: tabKey === keyName ? undefined : colors.text,
        borderColor: colors.border,
        onPress: () => setTab(keyName)
    });
    return Container({
        width: '100%',
        paddingTop: 128,
        pos: 'relative',
        overflow: 'hidden',
                child: Column({
            gap: 32,
            alignItems: 'center',
            children: [
                ...glyphField([
                    ['{}', { top: 88, left: '5%', size: 36, color: `${colors.secondary}33` }],
                    ['</>', { top: 120, right: '4%' }],
                    ['()', { top: 150, left: '10%', size: 28, color: `${colors.primary}26` }],
                    ['[]', { top: 70, right: '12%', size: 26, color: `${colors.secondary}2e` }],
                    ['//', { bottom: 120, left: '3%', size: 22, color: `${colors.primary}26` }],
                    ['&&', { top: '52%', left: '2%', size: 24, color: `${colors.secondary}26` }],
                    ['::', { top: '38%', right: '2%', size: 24, color: `${colors.primary}26` }],
                    ['=>', { bottom: 60, right: '6%', size: 26, color: `${colors.primary}33` }],
                    ['++', { bottom: 24, right: '38%', size: 20, color: `${colors.secondary}2e` }],
                    [';', { top: 200, right: '18%', size: 28, color: `${colors.primary}2e` }],
                    ['npm', { bottom: 16, left: '12%', size: 20, color: `${colors.primary}2e` }],
                    ['{}', { top: 36, left: '42%', size: 72, color: `${colors.secondary}1a` }],
                    ['</>', { bottom: 180, right: '3%', size: 88, color: `${colors.primary}1f` }]
                ], 'install'),
                Column({
                    className: 'fb-reveal',
                    'data-fb-key': 'expo-headline',
                    gap: 16,
                    alignItems: 'center',
                    children: [
                        pill('INSTALL FLETBOX · FOR EVERY PLATFORM', true),
                        Column({
                            gap: 0,
                            alignItems: 'center',
                            children: [
                                Text({ text: 'Install once.', size: atLeast('md') ? 48 : 32, weight: '700', lineHeight: 1.2, color: colors.text, align: 'center' }),
                                Text({ text: 'Open everywhere.', size: atLeast('md') ? 48 : 32, weight: '700', lineHeight: 1.2, color: colors.primary, align: 'center' })
                            ]
                        }),
                        Text({
                            text: 'Web, PWA, APK or API — scan the code with your phone, or pick a platform. The documentation, the live gallery and Studio are always one click away.',
                            size: 16,
                            color: colors.textSecondary,
                            align: 'center'
                        }),
                        Row({
                            gap: 12,
                            wrap: true,
                            justifyContent: 'center',
                            children: [
                                Button({
                                    text: 'Open the documentation',
                                    iconRight: 'arrow_forward',
                                    height: 48,
                                    borderRadius: 16,
                                    gradient: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)',
                                    onPress: () => open(DOCS)
                                }),
                                Button({
                                    text: 'Open Studio',
                                    iconLeft: 'touch_app',
                                    variant: 'outlined',
                                    height: 48,
                                    borderRadius: 16,
                                    color: colors.text,
                                    borderColor: colors.border,
                                    onPress: () => open(STUDIO)
                                })
                            ]
                        })
                    ]
                }),
                Row({
                    gap: 8,
                    wrap: true,
                    justifyContent: 'center',
                    children: Object.keys(INSTALL_TABS).map(tabButton)
                }),
                Row({
                    gap: 48,
                    wrap: true,
                    alignItems: 'flex-start',
                    justifyContent: 'center',
                    children: [
                        phoneMockup(),
                        Container({
                            width: '100%',
                            maxWidth: 300,
                            padding: 24,
                            borderRadius: 24,
                            backgroundColor: colors.surface,
                            border: `1px solid ${colors.border}`,
                            boxShadow: `0 24px 48px ${colors.shadow}`,
                            child: Column({
                                gap: 16,
                                alignItems: 'center',
                                children: [
                                    Text({ text: tab.caption, size: 18, weight: '700', color: colors.text, align: 'center' }),
                                    Container({
                                        padding: 16,
                                        borderRadius: 16,
                                        backgroundColor: colors.background,
                                        border: `1px solid ${colors.border}`,
                                        child: QRCode({
                                            value: targetUrl,
                                            size: 180,
                                            errorCorrection: 'M',
                                            bgColor: '#ffffff',
                                            fgColor: '#09090b'
                                        })
                                    }),
                                    Text({ text: targetUrl, size: 12, fontFamily: MONO, color: colors.textSecondary, align: 'center' }),
                                    Button({
                                        text: 'Copy URL',
                                        iconLeft: 'content_copy',
                                        variant: 'outlined',
                                        size: 'small',
                                        height: 40,
                                        borderRadius: 12,
                                        color: colors.text,
                                        borderColor: colors.border,
                                        onPress: () => copyText(targetUrl)
                                    }),
                                ]
                            })
                        })
                    ]
                }),
                Row({
                    gap: 16,
                    wrap: true,
                    alignItems: 'stretch',
                    children: tab.steps.map((step, i) => Container({
                        flex: 1,
                        minWidth: 240,
                        padding: 16,
                        borderRadius: 16,
                        backgroundColor: colors.surface,
                        border: `1px solid ${colors.border}`,
                        child: Row({
                            gap: 12,
                            alignItems: 'center',
                            children: [
                                Container({
                                    width: 32,
                                    height: 32,
                                    borderRadius: 999,
                                    backgroundColor: colors.primary,
                                    bgImage: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 100%)`,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    child: Text({ text: String(i + 1), size: 14, weight: '700', color: colors.onPrimary })
                                }),
                                Text({ text: step, size: 14, color: colors.textSecondary, flex: 1 })
                            ]
                        })
                    }))
                })
            ]
        })
    });
};

// ---------------------------------------------------------- selector de apps
// Un selector compacto: eliges la app y la plataforma y el panel se
// completa en esta misma página (preview + descarga de esa versión),
// en vez de desplegar las ocho tarjetas una tras otra.
const APP_SELECTOR_KEYS = ['docs', 'gallery', 'studio', 'runner', 'store', 'templates', 'servicios', 'guantanamera'];

const PLATFORMS = [
    { key: 'web', label: 'Web', icon: 'web' },
    { key: 'android', label: 'Android', icon: 'android' },
    { key: 'ios', label: 'iOS', icon: 'apple' }
];

const PLATFORM_PATHS = {
    docs: '/install/docs',
    gallery: '/install/gallery',
    studio: '/install/studio',
    runner: '/install/runner',
    store: '/install/store',
    templates: '/install/templates',
    servicios: '/install/servicios',
    guantanamera: '/install/guantanamera'
};

const appSelector = () => {
    const [appHook, setApp] = useState('lp.selApp', 'docs');
    const [platHook, setPlat] = useState('lp.selPlatform', 'web');
    const appKey = String(appHook.valueOf() || 'docs');
    const platKey = String(platHook.valueOf() || 'web');
    const app = APP_DETAILS[appKey] || APP_DETAILS.docs;
    const plat = PLATFORMS.find((item) => item.key === platKey) || PLATFORMS[0];
    const data = platKey === 'web' ? app.web : platKey === 'android' ? app.android : app.ios;
    const appChip = (keyName) => {
        const item = APP_DETAILS[keyName];
        const selected = appKey === keyName;
        return Button({
            text: item.name,
            iconLeft: item.icon,
            size: 'small',
            height: 40,
            borderRadius: 999,
            variant: selected ? 'filled' : 'outlined',
            gradient: selected ? 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)' : undefined,
            color: selected ? undefined : colors.text,
            borderColor: colors.border,
            onPress: () => setApp(keyName)
        });
    };
    const platButton = (item) => Button({
        text: item.label,
        iconLeft: item.icon,
        size: 'small',
        height: 40,
        borderRadius: 999,
        variant: platKey === item.key ? 'filled' : 'outlined',
        gradient: platKey === item.key ? 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)' : undefined,
        color: platKey === item.key ? undefined : colors.text,
        borderColor: colors.border,
        onPress: () => setPlat(item.key)
    });
    return Column({
        gap: 24,
        alignItems: 'stretch',
        children: [
            sectionHead('Your apps', 'Pick an app and a platform.', 'The panel below completes itself with that version — preview, download steps and assets — all on this same page.', 'left'),
            Row({
                gap: 8,
                wrap: true,
                children: APP_SELECTOR_KEYS.map(appChip)
            }),
            Row({
                gap: 8,
                wrap: true,
                alignItems: 'center',
                children: [
                    ...PLATFORMS.map(platButton),
                    Container({ flex: 1 }),
                    Button({
                        text: 'Open introduction page',
                        iconRight: 'arrow_forward',
                        variant: 'outlined',
                        size: 'small',
                        height: 40,
                        borderRadius: 999,
                        color: colors.text,
                        borderColor: colors.border,
                        onPress: (event) => navigate(PLATFORM_PATHS[appKey], event)
                    })
                ]
            }),
            Row({
                gap: 16,
                wrap: true,
                alignItems: 'stretch',
                children: [
                    appVisual(app, appKey),
                    detailModeCard({
                        icon: plat.icon,
                        platform: plat.label.toUpperCase(),
                        title: platKey === 'web' ? 'Web app' : data.title,
                        desc: data.desc,
                        steps: data.steps,
                        lines: data.lines,
                        assets: data.assets,
                        ctaLabel: platKey === 'web' ? (app.webCtaLabel || 'Open the web app') : data.ctaLabel,
                        onCta: platKey === 'web' ? (app.webOnPress || (() => open(app.url))) : data.onCta,
                        copyLabel: platKey === 'web' ? 'Copy URL' : data.copyLabel,
                        copyValue: platKey === 'web' ? app.url : data.copyText
                    })
                ]
            })
        ]
    });
};

const installContent = () => Container({
    width: '100%',
    maxWidth: 1152,
    alignSelf: 'center',
    padding: 24,
    child: Column({
        gap: 64,
        alignItems: 'stretch',
        children: [
            expoHero(),
            appSelector(),
            divider(),
            Column({
                gap: 32,
                alignItems: 'stretch',
                children: [
                    sectionHead('Your project', 'Install the framework.', 'One npm package, zero runtime dependencies. Create an app and run it in the browser first.', 'left'),
                    Row({
                        gap: 16,
                        wrap: true,
                        alignItems: 'stretch',
                        children: [
                            terminalCard('Web / PWA project', [
                                'npm install flet-box',
                                'npx flet-box create my-app',
                                'cd my-app',
                                'npm run dev',
                                'npm run build'
                            ], 'dev serves the app locally; build writes the single-file bundle (www/) with PWA shell and OTA loader.', null)
                        ]
                    })
                ]
            }),
            Column({
                gap: 32,
                alignItems: 'stretch',
                children: [
                    sectionHead('Android APK', 'Same code, installable app.', 'Capacitor wraps the bundle you already built. Debug APKs install as-is; release builds are unsigned until you sign them.', 'left'),
                    Row({
                        gap: 16,
                        wrap: true,
                        alignItems: 'stretch',
                        children: [
                            terminalCard('APK from your project', [
                                'flet-box build android',
                                'flet-box run-native android',
                                'flet-box build android --release --aab'
                            ], 'Needs a Capacitor-enabled project (android:init / android:sync scripts). The release/AAB output is unsigned: sign it with your keystore before publishing.', null),
                            terminalCard('APK for Studio itself', [
                                'git clone https://github.com/kuko53348/flet-box-UI.git',
                                'cd flet-box-UI && npm install',
                                'npm run android:init',
                                'npm run android:sync'
                            ], 'Then run flet-box build android inside flet-box-UI — or start the manual Android workflow on GitHub and download the debug artifact from the run page.', { label: 'Open the Android workflow', url: STUDIO_ACTIONS })
                        ]
                    })
                ]
            }),
            divider(),
            sourceSection(),
            Container({
                padding: 32,
                borderRadius: 24,
                backgroundColor: colors.surface,
                border: `1px solid ${colors.border}`,
                boxShadow: `0 12px 32px ${colors.shadow}`,
                child: Column({
                    gap: 16,
                    alignItems: 'flex-start',
                    children: [
                        Text({ text: 'Your first screen is a minute away.', size: 32, weight: '700', color: colors.text }),
                        Text({
                            text: 'Install the package, open the gallery to see what is possible, and let Studio drag the rest into place.',
                            size: 16,
                            color: colors.textSecondary
                        }),
                        Button({
                            text: 'Back to the overview',
                            iconLeft: 'arrow_back',
                            height: 48,
                            borderRadius: 16,
                            gradient: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)',
                            onPress: (event) => navigate('/', event)
                        })
                    ]
                })
            })
        ]
    })
});

const InstallPage = () => pageShell(installContent());

// ---------------------------------------------------------- detalle de app
// Página de introducción de cada app con sus 3 versiones (Web / Android /
// iOS): forma de descarga honesta por plataforma y sus assets reales.
const APP_DETAILS = {
    docs: {
        icon: 'menu_book',
        name: 'Documentation',
        tag: 'The FletBox book · installable PWA',
        intro: 'The complete FletBox book: guides and a page per widget with every prop explained — readable offline once installed.',
        url: DOCS,
        urlText: 'kuko53348.github.io/flet-box-docs',
        from: '#7c3aed',
        to: '#2563eb',
        modesSub: 'Read it in the browser, or pin it to your home screen as an app on Android and iOS.',
        web: {
            desc: 'The full book in your browser. No account, no install — every page has a shareable link.',
            assets: [
                { label: 'Live URL', value: DOCS },
                { label: 'PWA manifest', value: 'https://kuko53348.github.io/flet-box-docs/manifest.json' }
            ]
        },
        android: {
            title: 'Install on Android',
            desc: 'Native Android app published on Apklis — download it from the store, or install the PWA from Chrome without the store.',
            steps: ['Open the Apklis listing (Download APK below)', 'Tap Install', 'Launch FletBox Docs from your home screen'],
            assets: [
                { label: 'Apklis listing', value: DOWNLOAD_LINKS.docsAndroidApk },
                { label: 'PWA manifest', value: 'https://kuko53348.github.io/flet-box-docs/manifest.json' }
            ],
            ctaLabel: DOWNLOAD_LINKS.docsAndroidApk ? 'Download APK' : 'Open in Chrome first',
            onCta: () => open(DOWNLOAD_LINKS.docsAndroidApk || DOCS),
            copyLabel: 'Copy steps',
            copyText: 'Android: open https://kuko53348.github.io/flet-box-docs/ in Chrome, tap ⋮ and choose Add to Home screen.'
        },
        ios: {
            title: 'Install on iOS',
            desc: 'The same PWA on iPhone and iPad through Safari — it opens standalone and full-screen, like a native app.',
            steps: ['Open the docs in Safari', 'Tap Share', 'Choose Add to Home Screen', 'Launch FletBox Docs from your home screen'],
            assets: [{ label: 'PWA manifest', value: 'https://kuko53348.github.io/flet-box-docs/manifest.json' }],
            ctaLabel: 'Open in Safari first',
            onCta: () => open(DOCS),
            copyLabel: 'Copy steps',
            copyText: 'iOS: open https://kuko53348.github.io/flet-box-docs/ in Safari, tap Share and choose Add to Home Screen.'
        }
    },
    gallery: {
        icon: 'play_arrow',
        name: 'Live gallery',
        tag: '66 widgets · 1029 examples · PWA',
        intro: 'Every exported widget rendered live in your browser, each variant with the exact call that produced it underneath.',
        url: GALLERY,
        urlText: 'kuko53348.github.io/flet-box-widgets-exemples',
        from: '#db2777',
        to: '#f59e0b',
        modesSub: 'Explore the widgets on the web, or pin the gallery to your home screen as an app.',
        web: {
            desc: 'Search 66 widgets and 1029 live examples, with property tables and code included on every page.',
            assets: [
                { label: 'Live URL', value: GALLERY },
                { label: 'PWA manifest', value: 'https://kuko53348.github.io/flet-box-widgets-exemples/manifest.json' }
            ]
        },
        android: {
            title: 'Install on Android',
            desc: 'Installable PWA with a standalone manifest: one tap from Chrome puts the whole widget set on your home screen.',
            steps: ['Open the gallery in Android Chrome', 'Tap ⋮ (menu)', 'Choose Add to Home screen', 'Launch the gallery from your home screen'],
            assets: [{ label: 'PWA manifest', value: 'https://kuko53348.github.io/flet-box-widgets-exemples/manifest.json' }],
            ctaLabel: 'Open in Chrome first',
            onCta: () => open(GALLERY),
            copyLabel: 'Copy steps',
            copyText: 'Android: open https://kuko53348.github.io/flet-box-widgets-exemples/ in Chrome, tap ⋮ and choose Add to Home screen.'
        },
        ios: {
            title: 'Install on iOS',
            desc: 'The same PWA on iPhone and iPad through Safari — standalone and full-screen, like a native app.',
            steps: ['Open the gallery in Safari', 'Tap Share', 'Choose Add to Home Screen', 'Launch the gallery from your home screen'],
            assets: [{ label: 'PWA manifest', value: 'https://kuko53348.github.io/flet-box-widgets-exemples/manifest.json' }],
            ctaLabel: 'Open in Safari first',
            onCta: () => open(GALLERY),
            copyLabel: 'Copy steps',
            copyText: 'iOS: open https://kuko53348.github.io/flet-box-widgets-exemples/ in Safari, tap Share and choose Add to Home Screen.'
        }
    },
    studio: {
        icon: 'touch_app',
        name: 'Studio',
        tag: 'Drag-and-drop builder · Web + APK',
        intro: 'A full drag-and-drop app builder that works like the FletBox CLI without leaving the app: projects, events, datasets and marketplace, exported as runnable folders.',
        url: STUDIO,
        urlText: 'kuko53348.github.io/flet-box-UI',
        from: '#0891b2',
        to: '#7c3aed',
        modesSub: 'Build in the browser, carry it in your pocket as an APK, or run it in the iOS simulator.',
        web: {
            desc: 'The complete Studio in the browser. Connect your API server (Node or Python) to unlock saving and publishing.',
            assets: [
                { label: 'Live URL', value: STUDIO },
                { label: 'Templates', value: TEMPLATES_URL },
                { label: 'PWA manifest', value: 'https://kuko53348.github.io/flet-box-UI/manifest.json' }
            ]
        },
        android: {
            title: 'Download the APK',
            desc: 'Studio for Android is a real Capacitor build: run the manual Android workflow on GitHub and download the debug artifact from the run page — or build it locally.',
            lines: ['flet-box build android', 'flet-box run-native android'],
            assets: [
                { label: 'APK artifact', value: 'flet-box-ui-android-debug/app-debug.apk' },
                { label: 'Workflow', value: STUDIO_ACTIONS }
            ],
            ctaLabel: DOWNLOAD_LINKS.studioAndroidApk ? 'Download APK' : 'Open the Android workflow',
            onCta: () => open(DOWNLOAD_LINKS.studioAndroidApk || STUDIO_ACTIONS),
            copyLabel: 'Copy build commands',
            copyText: 'cd flet-box-UI && npm install && flet-box build android'
        },
        ios: {
            title: 'Install on iOS (simulator)',
            desc: 'The same workflow builds an unsigned iOS simulator app. Installing on a real iPhone requires your Apple certificates.',
            lines: ['flet-box build ios', 'flet-box run-native ios'],
            assets: [
                { label: 'Simulator artifact', value: 'flet-box-ui-ios-simulator/App.app' },
                { label: 'Workflow', value: STUDIO_ACTIONS }
            ],
            ctaLabel: DOWNLOAD_LINKS.studioIos ? 'Download iOS build' : 'Open the iOS workflow',
            onCta: () => open(DOWNLOAD_LINKS.studioIos || STUDIO_ACTIONS),
            copyLabel: 'Copy build commands',
            copyText: 'cd flet-box-UI && npm install && flet-box build ios'
        }
    },
    runner: {
        icon: 'rocket_launch',
        name: 'FletBox Runner',
        tag: 'Expo-style project wrapper · Web + APK + iOS',
        intro: 'Your Expo Go for FletBox: save project addresses on the device and open any FletBox project full-screen on your phone, with a debug bar to reload, resize and copy the address.',
        url: 'http://localhost:8000/',
        urlText: 'localhost:8000 · run-spa',
        from: '#7c3aed',
        to: '#0891b2',
        webCtaLabel: 'Copy local setup',
        webOnPress: () => copyText('cd fletbox-runner && npm install && npm run dev'),
        modesSub: 'Run it locally in the browser, or install it on Android and iOS as a real Capacitor app.',
        web: {
            desc: 'Runs locally with run-spa — there is no public deployment yet, and your saved projects stay on this device (localStorage).',
            assets: [
                { label: 'Local dev URL', value: 'http://localhost:8000/' },
                { label: 'Bundle output', value: 'npm run build → www/' }
            ]
        },
        android: {
            title: 'Install on Android (APK)',
            desc: 'A real Capacitor app (com.fletbox.runner): init the Android platform, sync the bundle and build a debug APK with the framework CLI.',
            lines: ['npm run android:init', 'npm run android:sync', 'flet-box build android'],
            assets: [
                { label: 'APK artifact', value: 'app-debug.apk (Capacitor debug build)' },
                { label: 'App ID', value: 'com.fletbox.runner' }
            ],
            ctaLabel: DOWNLOAD_LINKS.runnerAndroidApk ? 'Download APK' : 'Copy build commands',
            onCta: () => {
                if (DOWNLOAD_LINKS.runnerAndroidApk) open(DOWNLOAD_LINKS.runnerAndroidApk);
                else copyText('cd fletbox-runner && npm install && npm run android:init && npm run android:sync && flet-box build android');
            },
            copyLabel: 'Copy steps',
            copyText: 'Android: cd fletbox-runner, npm install, npm run android:init, npm run android:sync, then flet-box build android.'
        },
        ios: {
            title: 'Install on iOS (simulator)',
            desc: 'The same Capacitor project builds for the iOS simulator. Installing on a real iPhone requires your Apple certificates.',
            lines: ['npm run ios:init', 'npm run ios:sync', 'flet-box build ios'],
            assets: [
                { label: 'Simulator build', value: 'App.app (unsigned, simulator)' },
                { label: 'App ID', value: 'com.fletbox.runner' }
            ],
            ctaLabel: DOWNLOAD_LINKS.runnerIos ? 'Download iOS build' : 'Copy build commands',
            onCta: () => {
                if (DOWNLOAD_LINKS.runnerIos) open(DOWNLOAD_LINKS.runnerIos);
                else copyText('cd fletbox-runner && npm install && npm run ios:init && npm run ios:sync && flet-box build ios');
            },
            copyLabel: 'Copy steps',
            copyText: 'iOS: cd fletbox-runner, npm install, npm run ios:init, npm run ios:sync, then flet-box build ios.'
        }
    },
    store: {
        icon: 'shopping_bag',
        name: 'Store (SPA)',
        tag: 'Single-page store · Coming next',
        intro: 'The next FletBox app: a store built as a single-page application — catalog, product, cart and checkout in one FletBox codebase, shipped to web, Android and iOS from the same bundle.',
        url: STUDIO,
        urlText: 'Next · SPA store',
        from: '#f59e0b',
        to: '#db2777',
        webCtaLabel: "See today's marketplace",
        webOnPress: () => open(STUDIO),
        modesSub: 'One FletBox SPA for the storefront — web first, then the same bundle as an Android APK and an iOS app.',
        web: {
            desc: 'Coming next: catalog, product pages, cart and checkout without page reloads. Today the marketplace already lives inside Studio, with components and templates you can publish and reuse.',
            assets: [
                { label: 'Format', value: 'SPA · single-file bundle (www/)' },
                { label: 'Available today', value: 'Marketplace inside Studio' }
            ]
        },
        android: {
            title: 'Android install (planned)',
            desc: 'The same SPA packaged with Capacitor into a real APK: create the app, install dependencies and build with the framework CLI.',
            lines: ['flet-box build android'],
            assets: [{ label: 'APK artifact', value: 'app-debug.apk (Capacitor debug build)' }],
            ctaLabel: DOWNLOAD_LINKS.storeAndroidApk ? 'Download APK' : 'Copy build commands',
            onCta: () => {
                if (DOWNLOAD_LINKS.storeAndroidApk) open(DOWNLOAD_LINKS.storeAndroidApk);
                else copyText('npx flet-box create store-app && cd store-app && npm install && flet-box build android');
            },
            copyLabel: 'Copy steps',
            copyText: 'Android (planned): npx flet-box create store-app, cd store-app, npm install, then flet-box build android.'
        },
        ios: {
            title: 'iOS install (planned)',
            desc: 'The same bundle builds for the iOS simulator. Installing on a real iPhone requires your Apple certificates.',
            lines: ['flet-box build ios'],
            assets: [{ label: 'Simulator build', value: 'App.app (unsigned, simulator)' }],
            ctaLabel: DOWNLOAD_LINKS.storeIos ? 'Download iOS build' : 'Copy build commands',
            onCta: () => {
                if (DOWNLOAD_LINKS.storeIos) open(DOWNLOAD_LINKS.storeIos);
                else copyText('npx flet-box create store-app && cd store-app && npm install && flet-box build ios');
            },
            copyLabel: 'Copy steps',
            copyText: 'iOS (planned): npx flet-box create store-app, cd store-app, npm install, then flet-box build ios.'
        }
    },
    templates: {
        icon: 'style',
        name: 'Templates',
        tag: 'Full-screen screens · inside Studio',
        intro: 'Complete screens by category — onboarding, paywalls, chat, settings and more — ready to apply in Studio. Applying a template always creates a new screen; your current screen is never overwritten.',
        url: TEMPLATES_URL,
        urlText: 'kuko53348.github.io/flet-box-UI/templates',
        from: '#059669',
        to: '#84cc16',
        modesSub: 'Open the templates on the web, or reach them from Studio installed on Android and iOS.',
        web: {
            desc: 'The template library in the browser: browse by category and apply any screen to your project in Studio.',
            assets: [
                { label: 'Live URL', value: TEMPLATES_URL },
                { label: 'PWA manifest', value: 'https://kuko53348.github.io/flet-box-UI/manifest.json' }
            ]
        },
        android: {
            title: 'Install via Studio on Android',
            desc: 'Templates ship inside Studio: install Studio on Android (real APK or PWA), open it and go to Templates from the rail.',
            steps: ['Install Studio on Android (see its Android modes)', 'Open Studio', 'Go to Templates and pick a category', 'Apply — it creates a new screen, never overwrites yours'],
            assets: [{ label: 'Studio guide (this site)', value: '/install/studio' }],
            ctaLabel: 'See Studio Android modes',
            onCta: (event) => navigate('/install/studio', event),
            copyLabel: 'Copy steps',
            copyText: 'Android: install Studio (APK or PWA), open Studio and go to Templates.'
        },
        ios: {
            title: 'Install via Studio on iOS',
            desc: 'Same library from Studio on iOS: install it as a PWA from Safari, or run the simulator build.',
            steps: ['Install Studio on iOS (see its iOS modes)', 'Open Studio', 'Go to Templates and pick a category', 'Apply — it creates a new screen, never overwrites yours'],
            assets: [{ label: 'PWA manifest', value: 'https://kuko53348.github.io/flet-box-UI/manifest.json' }],
            ctaLabel: 'See Studio iOS modes',
            onCta: (event) => navigate('/install/studio', event),
            copyLabel: 'Copy steps',
            copyText: 'iOS: install Studio (PWA or simulator build), open Studio and go to Templates.'
        }
    },
    servicios: {
        icon: 'restaurant',
        name: 'Servicios Gastronómicos',
        tag: 'Real app built with FletBox · Varadero gastronomy course',
        intro: 'Servicios Gastronómicos — a real course app for gastronomy students and workers in Varadero: “El secreto de los maestros”, based on the 7 missions of the Cuban salon, with XP and ranks from “Mochila” to “Ayudante de salón”. Not a programming tutorial: a working product, developed by Frank Medina Reyes and published on Apklis.',
        url: DOWNLOAD_LINKS.serviciosAndroidApk,
        urlText: 'apklis.cu/application/com.fletbox.servicios.gastronomicos',
        from: '#f97316',
        to: '#dc2626',
        webCtaLabel: 'Open on Apklis',
        webOnPress: () => open(DOWNLOAD_LINKS.serviciosAndroidApk),
        modesSub: 'Download the Android app on Apklis today; the same bundle targets iOS next.',
        web: {
            desc: 'Its public listing lives on Apklis (37 downloads). The same FletBox bundle also runs in the browser as a web/PWA app.',
            assets: [
                { label: 'Apklis listing', value: DOWNLOAD_LINKS.serviciosAndroidApk },
                { label: 'Downloads', value: '37 · v1.0 · 10 MB · Apklis' }
            ]
        },
        android: {
            title: 'Download on Android (Apklis)',
            desc: 'Published on Apklis (v1.0 · 10 MB · 37 downloads) — tap Install in the listing and launch it from your home screen.',
            steps: ['Open the Apklis listing (Download APK below)', 'Tap Install', 'Launch Servicios Gastronómicos from your home screen'],
            assets: [
                { label: 'Apklis listing', value: DOWNLOAD_LINKS.serviciosAndroidApk },
                { label: 'Package', value: 'com.fletbox.servicios.gastronomicos' },
                { label: 'Downloads', value: '37 · v1.0 · 10 MB · Apklis' }
            ],
            ctaLabel: 'Download APK',
            onCta: () => open(DOWNLOAD_LINKS.serviciosAndroidApk),
            copyLabel: 'Copy link',
            copyText: DOWNLOAD_LINKS.serviciosAndroidApk
        },
        ios: {
            title: 'Install on iOS (planned)',
            desc: 'The same FletBox bundle builds for the iOS simulator. Installing on a real iPhone requires your Apple certificates.',
            lines: ['flet-box build ios'],
            assets: [{ label: 'Simulator build', value: 'App.app (unsigned, simulator)' }],
            ctaLabel: 'Copy build commands',
            onCta: () => copyText('flet-box build ios'),
            copyLabel: 'Copy steps',
            copyText: 'iOS (planned): build the same bundle with flet-box build ios.'
        }
    },
    guantanamera: {
        icon: 'music_note',
        name: 'Guantanamera',
        tag: 'Real app built with FletBox · Varadero restaurant',
        intro: 'Guantanamera — the website of a Cuban restaurant in Varadero (Plaza América, two minutes from the beach, through the blue door): cover, menu (/menu) and thank-you (/developer) pages in 10 languages, always as buttons, never a dropdown. Reservations: (53 45) 668181 · @guantanamera397. Developed by Frank Medina Reyes and published on Apklis.',
        url: 'https://kuko53348.github.io/guantanamera/',
        urlText: 'kuko53348.github.io/guantanamera',
        from: '#0ea5e9',
        to: '#2563eb',
        modesSub: 'Download the Android app on Apklis today; the same bundle targets iOS next.',
        web: {
            desc: 'The restaurant website: cover, menu (/menu) and reservations — in 10 languages (EN ES FR PT IT DE ZH RU TR HI), always as buttons, never a dropdown.',
            assets: [
                { label: 'Live URL', value: 'https://kuko53348.github.io/guantanamera/' },
                { label: 'Apklis listing', value: DOWNLOAD_LINKS.guantanameraAndroidApk }
            ]
        },
        android: {
            title: 'Download on Android (Apklis)',
            desc: 'Published on Apklis (v1.0 · 7 MB · 6 downloads) — tap Install in the listing and launch it from your home screen.',
            steps: ['Open the Apklis listing (Download APK below)', 'Tap Install', 'Launch Guantanamera from your home screen'],
            assets: [
                { label: 'Apklis listing', value: DOWNLOAD_LINKS.guantanameraAndroidApk },
                { label: 'Package', value: 'com.fletbox.guantanamera' },
                { label: 'Downloads', value: '6 · v1.0 · 7 MB · Apklis' }
            ],
            ctaLabel: 'Download APK',
            onCta: () => open(DOWNLOAD_LINKS.guantanameraAndroidApk),
            copyLabel: 'Copy link',
            copyText: DOWNLOAD_LINKS.guantanameraAndroidApk
        },
        ios: {
            title: 'Install on iOS (planned)',
            desc: 'The same FletBox bundle builds for the iOS simulator. Installing on a real iPhone requires your Apple certificates.',
            lines: ['flet-box build ios'],
            assets: [{ label: 'Simulator build', value: 'App.app (unsigned, simulator)' }],
            ctaLabel: 'Copy build commands',
            onCta: () => copyText('flet-box build ios'),
            copyLabel: 'Copy steps',
            copyText: 'iOS (planned): build the same bundle with flet-box build ios.'
        }
    }
};

const assetRow = (label, value) => Container({
    width: '100%',
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.background,
    border: `1px solid ${colors.border}`,
    child: Row({
        gap: 8,
        alignItems: 'center',
        children: [
            Column({
                gap: 4,
                flex: 1,
                children: [
                    Text({ text: label.toUpperCase(), size: 12, weight: '700', color: colors.textSecondary }),
                    Text({ text: value, size: 12, fontFamily: MONO, color: colors.text, lineClamp: 1 })
                ]
            }),
            Button({
                icon: 'content_copy',
                'aria-label': `Copy ${label}`,
                variant: 'text',
                width: 40,
                height: 40,
                minWidth: 40,
                padding: 0,
                borderRadius: 12,
                color: colors.textSecondary,
                onPress: () => copyText(value)
            })
        ]
    })
});

const stepsList = (steps) => Column({
    gap: 12,
    children: steps.map((step, i) => Row({
        gap: 12,
        alignItems: 'center',
        children: [
            Container({
                width: 24,
                height: 24,
                borderRadius: 999,
                backgroundColor: colors.primaryBg,
                alignItems: 'center',
                justifyContent: 'center',
                child: Text({ text: String(i + 1), size: 12, weight: '700', color: colors.primary })
            }),
            Text({ text: step, size: 14, color: colors.textSecondary, flex: 1 })
        ]
    }))
});

const detailModeCard = ({ icon, platform, title, desc, steps, lines, assets, ctaLabel, onCta, copyLabel, copyValue }) => Container({
    className: 'fb-reveal fb-lift fb-shake-hover',
    'data-fb-key': `mode-${platform}-${title}`,
    flex: 1,
    minWidth: 272,
    padding: 24,
    borderRadius: 24,
    backgroundColor: colors.surface,
    border: `1px solid ${colors.border}`,
    boxShadow: `0 12px 32px ${colors.shadow}`,
    child: Column({
        gap: 16,
        children: [
            Row({
                gap: 12,
                alignItems: 'center',
                children: [
                    Container({
                        width: 48,
                        height: 48,
                        borderRadius: 16,
                        backgroundColor: colors.primaryBg,
                        alignItems: 'center',
                        justifyContent: 'center',
                        child: Icon({ name: icon, size: 24, color: colors.primary })
                    }),
                    Column({
                        gap: 4,
                        flex: 1,
                        children: [
                            Text({ text: title, size: 18, weight: '700', color: colors.text }),
                            Text({ text: platform, size: 12, weight: '700', color: colors.textSecondary })
                        ]
                    })
                ]
            }),
            Text({ text: desc, size: 14, color: colors.textSecondary }),
            ...(steps ? [stepsList(steps)] : []),
            ...(lines ? [Column({ gap: 8, children: lines.map(commandRow) })] : []),
            ...(assets ? [Column({ gap: 8, children: assets.map((a) => assetRow(a.label, a.value)) })] : []),
            Container({
                alignItems: 'flex-start',
                child: Column({
                    gap: 8,
                    alignItems: 'flex-start',
                    children: [
                        Button({
                            text: ctaLabel,
                            iconRight: 'arrow_forward',
                            height: 48,
                            borderRadius: 16,
                            gradient: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)',
                            onPress: onCta
                        }),
                        ...(copyLabel ? [Button({
                            text: copyLabel,
                            variant: 'outlined',
                            size: 'small',
                            height: 40,
                            borderRadius: 12,
                            color: colors.text,
                            borderColor: colors.border,
                            onPress: () => copyText(copyValue)
                        })] : [])
                    ]
                })
            })
        ]
    })
});

const previewBar = (width) => Container({
    width,
    height: 10,
    borderRadius: 999,
    backgroundColor: colors.glass
});

// Mini UI de cada app: lo que trata cada una, en una vista previa.
const previewContent = (key) => {
    if (key === 'gallery') {
        return Row({
            gap: 8,
            wrap: true,
            children: [['code', 'Button'], ['bolt', 'State'], ['devices', 'Layout'], ['language', 'Media'], ['smartphone', 'Mobile'], ['touch_app', 'Canvas']].map(([icon, label]) => Container({
                width: 84,
                padding: 12,
                borderRadius: 12,
                backgroundColor: colors.glass,
                child: Column({
                    gap: 8,
                    alignItems: 'center',
                    children: [
                        Icon({ name: icon, size: 20, color: colors.text }),
                        Text({ text: label, size: 12, color: colors.onSecondary, align: 'center' })
                    ]
                })
            }))
        });
    }
    if (key === 'studio') {
        return Row({
            gap: 12,
            alignItems: 'stretch',
            children: [
                Column({
                    gap: 8,
                    flex: 1,
                    children: [
                        Container({ width: '100%', height: 48, borderRadius: 12, backgroundColor: colors.glass }),
                        Container({
                            width: '100%',
                            height: 48,
                            borderRadius: 12,
                            backgroundColor: colors.glass,
                            bgImage: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 100%)`
                        }),
                        Container({ width: '100%', height: 48, borderRadius: 12, backgroundColor: colors.glass })
                    ]
                }),
                Container({
                    width: 120,
                    padding: 12,
                    borderRadius: 12,
                    backgroundColor: colors.glass,
                    child: Column({
                        gap: 8,
                        children: [
                            previewBar('100%'),
                            Container({ width: '100%', height: 32, borderRadius: 12, border: `1px solid ${colors.glassBorder}` }),
                            Container({ width: '100%', height: 32, borderRadius: 12, border: `1px solid ${colors.glassBorder}` }),
                            Container({ width: '100%', height: 32, borderRadius: 12, border: `1px solid ${colors.glassBorder}` })
                        ]
                    })
                })
            ]
        });
    }
    if (key === 'runner') {
        return Column({
            gap: 8,
            alignItems: 'stretch',
            children: [
                phoneRow('#7c3aed', '#2563eb', 'Studio on the web', 'github.io/flet-box-UI'),
                phoneRow('#db2777', '#f59e0b', 'Widget gallery', 'github.io/flet-box-widgets'),
                phoneRow('#059669', '#0ea5e9', 'Docs FletBox', 'github.io/flet-box-docs')
            ]
        });
    }
    if (key === 'store') {
        const productTile = (price) => Container({
            flex: 1,
            padding: 12,
            borderRadius: 12,
            backgroundColor: colors.glass,
            child: Column({
                gap: 8,
                alignItems: 'flex-start',
                children: [
                    Icon({ name: 'shopping_bag', size: 20, color: colors.text }),
                    previewBar('100%'),
                    previewBar('70%'),
                    Container({
                        padding: 8,
                        borderRadius: 999,
                        backgroundColor: colors.onSecondary,
                        child: Text({ text: price, size: 12, weight: '700', color: colors.secondary })
                    })
                ]
            })
        });
        return Column({
            gap: 8,
            alignItems: 'stretch',
            children: [
                Row({
                    gap: 8,
                    alignItems: 'stretch',
                    children: [productTile('$24'), productTile('$49')]
                }),
                Container({
                    width: '100%',
                    padding: 12,
                    borderRadius: 12,
                    backgroundColor: colors.onSecondary,
                    alignItems: 'center',
                    child: Text({ text: 'Checkout', size: 14, weight: '700', color: colors.secondary })
                })
            ]
        });
    }
    if (key === 'templates') {
        return Column({
            gap: 8,
            alignItems: 'stretch',
            children: [
                Row({
                    gap: 8,
                    alignItems: 'stretch',
                    children: [
                        Container({
                            flex: 1,
                            height: 64,
                            padding: 12,
                            borderRadius: 12,
                            backgroundColor: colors.glass,
                            child: Column({
                                gap: 8,
                                children: [previewBar('80%'), previewBar('55%')]
                            })
                        }),
                        Container({
                            flex: 1,
                            height: 64,
                            padding: 12,
                            borderRadius: 12,
                            backgroundColor: colors.glass,
                            child: Column({
                                gap: 8,
                                children: [previewBar('70%'), previewBar('45%')]
                            })
                        })
                    ]
                }),
                Container({
                    width: '100%',
                    padding: 12,
                    borderRadius: 12,
                    backgroundColor: colors.onSecondary,
                    alignItems: 'center',
                    child: Text({ text: 'Apply as new screen', size: 12, weight: '700', color: colors.secondary })
                })
            ]
        });
    }
    if (key === 'servicios') {
        const dishTile = (label, cta) => Container({
            flex: 1,
            padding: 12,
            borderRadius: 12,
            backgroundColor: colors.glass,
            child: Column({
                gap: 8,
                alignItems: 'flex-start',
                children: [
                    Icon({ name: 'restaurant', size: 20, color: colors.text }),
                    Text({ text: label, size: 12, weight: '700', color: colors.onSecondary }),
                    Container({
                        padding: 8,
                        borderRadius: 999,
                        backgroundColor: colors.onSecondary,
                        child: Text({ text: cta, size: 12, weight: '700', color: colors.secondary })
                    })
                ]
            })
        });
        return Column({
            gap: 8,
            alignItems: 'stretch',
            children: [
                Row({
                    gap: 8,
                    alignItems: 'stretch',
                    children: [dishTile('7 missions', 'Start'), dishTile('XP & ranks', 'Level up')]
                })
            ]
        });
    }
    if (key === 'guantanamera') {
        return Column({
            gap: 8,
            alignItems: 'stretch',
            children: [
                Row({
                    gap: 12,
                    alignItems: 'center',
                    children: [
                        Container({
                            width: 52,
                            height: 52,
                            borderRadius: 16,
                            backgroundColor: colors.glass,
                            alignItems: 'center',
                            justifyContent: 'center',
                            child: Icon({ name: 'restaurant', size: 24, color: colors.text })
                        }),
                        Column({
                            gap: 4,
                            flex: 1,
                            children: [
                                Text({ text: 'Guantanamera', size: 14, weight: '700', color: colors.onSecondary }),
                                Text({ text: 'Plaza América · Varadero', size: 12, color: colors.onSecondary })
                            ]
                        })
                    ]
                }),
                Container({
                    width: '100%',
                    padding: 12,
                    borderRadius: 12,
                    backgroundColor: colors.onSecondary,
                    alignItems: 'center',
                    child: Text({ text: 'See the menu · Book a table', size: 12, weight: '700', color: colors.secondary })
                })
            ]
        });
    }
    // docs (por defecto): página del libro con sus líneas y su chip de código
    return Column({
        gap: 12,
        alignItems: 'stretch',
        children: [
            Text({ text: 'Getting started', size: 18, weight: '700', color: colors.onSecondary }),
            previewBar('100%'),
            previewBar('92%'),
            previewBar('78%'),
            Container({
                padding: 8,
                borderRadius: 999,
                backgroundColor: colors.glass,
                alignSelf: 'flex-start',
                child: Text({ text: 'npm install flet-box', size: 12, fontFamily: MONO, color: colors.text })
            }),
            previewBar('88%'),
            previewBar('64%')
        ]
    });
};

const appVisual = (app, key) => Container({
    className: 'fb-reveal',
    'data-fb-key': `visual-${key}`,
    flex: 1,
    minWidth: 272,
    padding: 24,
    borderRadius: 24,
    backgroundColor: colors.secondary,
    bgImage: `radial-gradient(90% 130% at 90% 0%, rgba(255,255,255,0.28) 0%, transparent 55%), linear-gradient(135deg, ${app.from} 0%, ${app.to} 100%)`,
    boxShadow: `0 24px 48px ${colors.shadow}`,
    child: Column({
        gap: 16,
        alignItems: 'flex-start',
        children: [
            Container({
                width: 64,
                height: 64,
                borderRadius: 20,
                backgroundColor: colors.glass,
                alignItems: 'center',
                justifyContent: 'center',
                child: Icon({ name: app.icon, size: 32, color: colors.text })
            }),
            Column({
                gap: 4,
                children: [
                    Text({ text: app.name, size: 32, weight: '700', color: colors.onSecondary }),
                    Text({ text: app.tag, size: 14, color: colors.onSecondary })
                ]
            }),
            previewContent(key),
            Container({
                padding: 8,
                borderRadius: 999,
                backgroundColor: colors.glass,
                child: Text({ text: app.urlText, size: 12, fontFamily: MONO, color: colors.text })
            })
        ]
    })
});

const AppDetailPage = (key) => {
    const app = APP_DETAILS[key];
    return pageShell(Container({
        width: '100%',
        maxWidth: 1152,
        alignSelf: 'center',
        padding: 24,
        child: Column({
            gap: 64,
            alignItems: 'stretch',
            children: [
                Container({
                    width: '100%',
                    paddingTop: 128,
                    pos: 'relative',
                    overflow: 'hidden',
                                        child: Row({
                        gap: 48,
                        wrap: true,
                        alignItems: 'center',
                        children: [
                    ...glyphField([
                        ['</>', { top: 24, right: '5%' }],
                        ['{}', { top: '40%', left: '1%', size: 36, color: `${colors.secondary}33` }],
                        ['()', { top: 80, left: '30%', size: 24, color: `${colors.primary}26` }],
                        ['[]', { bottom: 48, left: '6%', size: 28, color: `${colors.secondary}26` }],
                        ['=>', { bottom: 12, right: '24%', size: 24, color: `${colors.primary}2e` }],
                        ['//', { top: '64%', right: '2%', size: 22, color: `${colors.primary}2e` }],
                        ['</>', { top: 36, right: '30%', size: 64, color: `${colors.primary}1f` }],
                        ['{}', { bottom: 20, left: '2%', size: 72, color: `${colors.secondary}1a` }]
                    ], 'detail'),
                            Container({
                                flex: 1,
                                minWidth: 272,
                                child: Column({
                                    gap: 16,
                                    alignItems: 'flex-start',
                                    children: [
                                        pill(app.tag.toUpperCase(), true),
                                        Text({ text: app.name, size: atLeast('md') ? 48 : 32, weight: '700', lineHeight: 1.2, color: colors.text }),
                                        Text({ text: app.intro, size: 16, color: colors.textSecondary }),
                                        Row({
                                            gap: 12,
                                            wrap: true,
                                            children: [
                                                Button({
                                                    text: app.webCtaLabel || 'Open the web app',
                                                    iconRight: 'arrow_forward',
                                                    height: 48,
                                                    borderRadius: 16,
                                                    gradient: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)',
                                                    onPress: app.webOnPress || (() => open(app.url))
                                                }),
                                                Button({
                                                    text: 'All installs',
                                                    iconLeft: 'arrow_back',
                                                    variant: 'outlined',
                                                    height: 48,
                                                    borderRadius: 16,
                                                    color: colors.text,
                                                    borderColor: colors.border,
                                                    onPress: (event) => navigate('/install', event)
                                                })
                                            ]
                                        })
                                    ]
                                })
                            }),
                            appVisual(app, key)
                        ]
                    })
                }),
                Column({
                    gap: 32,
                    alignItems: 'stretch',
                    children: [
                        sectionHead('Three versions', 'One app, three platforms.', app.modesSub, 'left'),
                        Row({
                            gap: 16,
                            wrap: true,
                            alignItems: 'stretch',
                            children: [
                                detailModeCard({
                                    icon: 'web',
                                    platform: 'WEB',
                                    title: 'Web app',
                                    desc: app.web.desc,
                                    assets: app.web.assets,
                                    ctaLabel: app.webCtaLabel || 'Open the web app',
                                    onCta: app.webOnPress || (() => open(app.url)),
                                    copyLabel: 'Copy URL',
                                    copyValue: app.url
                                }),
                                detailModeCard({
                                    icon: 'android',
                                    platform: 'ANDROID',
                                    title: app.android.title,
                                    desc: app.android.desc,
                                    steps: app.android.steps,
                                    lines: app.android.lines,
                                    assets: app.android.assets,
                                    ctaLabel: app.android.ctaLabel,
                                    onCta: app.android.onCta,
                                    copyLabel: app.android.copyLabel,
                                    copyValue: app.android.copyText
                                }),
                                detailModeCard({
                                    icon: 'apple',
                                    platform: 'IOS',
                                    title: app.ios.title,
                                    desc: app.ios.desc,
                                    steps: app.ios.steps,
                                    lines: app.ios.lines,
                                    assets: app.ios.assets,
                                    ctaLabel: app.ios.ctaLabel,
                                    onCta: app.ios.onCta,
                                    copyLabel: app.ios.copyLabel,
                                    copyValue: app.ios.copyText
                                })
                            ]
                        })
                    ]
                }),
                Container({
                    padding: 32,
                    borderRadius: 24,
                    backgroundColor: colors.surface,
                    border: `1px solid ${colors.border}`,
                    boxShadow: `0 24px 48px ${colors.shadow}`,
                    child: Column({
                        gap: 16,
                        alignItems: 'flex-start',
                        children: [
                            Text({ text: 'Start with the web version.', size: 32, weight: '700', color: colors.text }),
                            Text({
                                text: 'It opens instantly in any browser. Install it on Android or iOS whenever you want it on your home screen.',
                                size: 16,
                                color: colors.textSecondary
                            }),
                            Row({
                                gap: 12,
                                wrap: true,
                                children: [
                                    Button({
                                        text: app.webCtaLabel || 'Open the web app',
                                        iconRight: 'arrow_forward',
                                        height: 48,
                                        borderRadius: 16,
                                        gradient: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)',
                                        onPress: app.webOnPress || (() => open(app.url))
                                    }),
                                    Button({
                                        text: 'All installs',
                                        iconLeft: 'arrow_back',
                                        variant: 'outlined',
                                        height: 48,
                                        borderRadius: 16,
                                        color: colors.text,
                                        borderColor: colors.border,
                                        onPress: (event) => navigate('/install', event)
                                    })
                                ]
                            })
                        ]
                    })
                })
            ]
        })
    }));
};

// ---------------------------------------------------------- /projects
// El almacén: proyectos terminados hechos con FletBox (apps reales de
// negocio publicadas en Apklis), presentados como fichas de tienda.
const MADE_PROJECTS = [
    {
        key: 'servicios',
        apk: DOWNLOAD_LINKS.serviciosAndroidApk,
        downloads: '37 downloads',
        size: '10 MB',
        version: 'v1.0',
        category: 'Education · Food & drink',
        blurb: 'The 7 missions of the Cuban salon as an interactive course with XP and ranks — for gastronomy students and workers in Varadero.'
    },
    {
        key: 'guantanamera',
        apk: DOWNLOAD_LINKS.guantanameraAndroidApk,
        web: 'https://kuko53348.github.io/guantanamera/',
        downloads: '6 downloads',
        size: '7 MB',
        version: 'v1.0',
        category: 'Travel · Lifestyle',
        blurb: 'The restaurant at Plaza América: cover, menu and reservations in 10 languages, two minutes from the beach in Varadero.'
    }
];

const storeCard = (project) => {
    const app = APP_DETAILS[project.key];
    const statPill = (text) => Container({
        padding: 8,
        borderRadius: 999,
        backgroundColor: colors.primaryBg,
        child: Text({ text, size: 12, weight: '700', color: colors.primary })
    });
    return Container({
        className: 'fb-reveal fb-lift fb-shake-hover',
        'data-fb-key': `store-${project.key}`,
        flex: 1,
        minWidth: 272,
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: colors.surface,
        border: `1px solid ${colors.border}`,
        boxShadow: `0 12px 32px ${colors.shadow}`,
        child: Column({
            children: [
                Container({
                    width: '100%',
                    padding: 24,
                    backgroundColor: colors.secondary,
                    bgImage: `linear-gradient(135deg, ${app.from} 0%, ${app.to} 100%)`,
                    child: previewContent(project.key)
                }),
                Container({
                    width: '100%',
                    padding: 24,
                    child: Column({
                        gap: 12,
                        children: [
                            Row({
                                gap: 12,
                                alignItems: 'center',
                                children: [
                                    Column({
                                        gap: 4,
                                        flex: 1,
                                        children: [
                                            Text({ text: app.name, size: 20, weight: '700', color: colors.text }),
                                            Text({ text: 'by Frank Medina Reyes · on Apklis', size: 12, color: colors.textSecondary })
                                        ]
                                    }),
                                    statPill(project.version)
                                ]
                            }),
                            Text({ text: project.blurb, size: 14, color: colors.textSecondary }),
                            Row({
                                gap: 8,
                                wrap: true,
                                children: [statPill(project.downloads), statPill(project.size), statPill(project.category)]
                            }),
                            Row({
                                gap: 12,
                                wrap: true,
                                children: [
                                    Button({
                                        text: 'Download APK',
                                        iconLeft: 'android',
                                        height: 48,
                                        borderRadius: 16,
                                        gradient: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)',
                                        onPress: () => open(project.apk)
                                    }),
                                    Button({
                                        text: 'See its page',
                                        iconRight: 'arrow_forward',
                                        variant: 'outlined',
                                        height: 48,
                                        borderRadius: 16,
                                        color: colors.text,
                                        borderColor: colors.border,
                                        onPress: (event) => navigate(PLATFORM_PATHS[project.key], event)
                                    }),
                                    ...(project.web ? [Button({
                                        text: 'Website',
                                        iconLeft: 'web',
                                        variant: 'outlined',
                                        height: 48,
                                        borderRadius: 16,
                                        color: colors.text,
                                        borderColor: colors.border,
                                        onPress: () => open(project.web)
                                    })] : [])
                                ]
                            })
                        ]
                    })
                })
            ]
        })
    });
};

const ProjectsPage = () => pageShell(Container({
    width: '100%',
    maxWidth: 1152,
    alignSelf: 'center',
    padding: 24,
    child: Column({
        gap: 64,
        alignItems: 'stretch',
        children: [
                    ...glyphField([
                        ['{}', { top: 24, left: '4%', size: 36, color: `${colors.secondary}33` }],
                        ['</>', { top: 60, right: '5%' }],
                        ['=>', { bottom: 16, right: '18%', size: 24, color: `${colors.primary}2e` }],
                        ['()', { bottom: 40, left: '8%', size: 28, color: `${colors.primary}26` }],
                        ['//', { top: '52%', right: '2%', size: 22, color: `${colors.secondary}2e` }],
                        ['{}', { top: 30, right: '30%', size: 64, color: `${colors.secondary}1a` }],
                        ['</>', { bottom: 24, left: '30%', size: 56, color: `${colors.primary}1f` }]
                    ], 'projects'),
            Container({
                width: '100%',
                paddingTop: 128,
                pos: 'relative',
                overflow: 'hidden',
                                child: Column({
                    gap: 16,
                    alignItems: 'flex-start',
                    children: [
                        pill('MADE WITH FLETBOX', true),
                        Column({
                            gap: 0,
                            children: [
                                Text({ text: 'Real apps,', size: atLeast('md') ? 48 : 32, weight: '700', lineHeight: 1.2, color: colors.text }),
                                Text({ text: 'made with FletBox.', size: atLeast('md') ? 48 : 32, weight: '700', lineHeight: 1.2, color: colors.primary })
                            ]
                        }),
                        Text({
                            text: 'A little storehouse of finished apps built with the same technology — a gastronomy course in Varadero and a restaurant by the beach — published by their author on Apklis and ready to download.',
                            size: 16,
                            color: colors.textSecondary
                        }),
                        Row({
                            gap: 12,
                            wrap: true,
                            children: [
                                Button({
                                    text: 'Install the framework',
                                    iconRight: 'arrow_forward',
                                    height: 48,
                                    borderRadius: 16,
                                    gradient: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)',
                                    onPress: (event) => navigate('/install', event)
                                }),
                                Button({
                                    text: 'See the live gallery',
                                    iconLeft: 'play_arrow',
                                    variant: 'outlined',
                                    height: 48,
                                    borderRadius: 16,
                                    color: colors.text,
                                    borderColor: colors.border,
                                    onPress: () => open(GALLERY)
                                })
                            ]
                        })
                    ]
                })
            }),
            Row({
                gap: 16,
                wrap: true,
                alignItems: 'stretch',
                children: MADE_PROJECTS.map(storeCard)
            }),
            Container({
                padding: 24,
                borderRadius: 20,
                backgroundColor: colors.surface,
                border: `1px solid ${colors.border}`,
                boxShadow: `0 12px 32px ${colors.shadow}`,
                child: Column({
                    gap: 12,
                    alignItems: 'flex-start',
                    children: [
                        Text({ text: 'Also made with FletBox', size: 18, weight: '700', color: colors.text }),
                        Text({
                            text: 'The framework’s own apps — documentation, builder, runner and templates — built and shipped with the same codebase.',
                            size: 14,
                            color: colors.textSecondary
                        }),
                        Row({
                            gap: 8,
                            wrap: true,
                            children: [
                                routeLink('Documentation', '/install/docs'),
                                routeLink('Studio', '/install/studio'),
                                routeLink('FletBox Runner', '/install/runner'),
                                routeLink('Templates', '/install/templates')
                            ]
                        })
                    ]
                })
            })
        ]
    })
}));

const routes = {
    '/': Landing,
    '/install': InstallPage,
    '/projects': ProjectsPage,
    '/install/docs': () => AppDetailPage('docs'),
    '/install/gallery': () => AppDetailPage('gallery'),
    '/install/studio': () => AppDetailPage('studio'),
    '/install/runner': () => AppDetailPage('runner'),
    '/install/store': () => AppDetailPage('store'),
    '/install/servicios': () => AppDetailPage('servicios'),
    '/install/guantanamera': () => AppDetailPage('guantanamera'),
    '/install/templates': () => AppDetailPage('templates'),
    '/404': Landing
};

const pageKeyFromPath = (path) => {
    if (path.endsWith('/install/templates')) return 'templates';
    if (path.endsWith('/install/guantanamera')) return 'guantanamera';
    if (path.endsWith('/install/servicios')) return 'servicios';
    if (path.endsWith('/install/store')) return 'store';
    if (path.endsWith('/install/runner')) return 'runner';
    if (path.endsWith('/install/docs')) return 'docs';
    if (path.endsWith('/install/gallery')) return 'gallery';
    if (path.endsWith('/install/studio')) return 'studio';
    if (path.endsWith('/install')) return 'install';
    if (path.endsWith('/projects')) return 'projects';
    return 'home';
};

const pageFromLocation = () => pageKeyFromPath(
    (typeof window !== 'undefined' ? window.location.pathname : '').replace(/\/+$/, '')
);

let popstateWired = false;

const AppRoot = () => {
    const [pageHook, setPage] = useState('lp.page', pageFromLocation());
    const [wipeHook, setWipe] = useState('lp.wipe', 'idle');
    const [wipeOriginHook, setWipeOrigin] = useState('lp.wipeOrigin', { x: 0, y: 0 });
    currentPageSetter = setPage;
    // Transicion entre pantallas (solo ida): cortina circular que se
    // expande desde el punto del clic; al cubrir, cambia la pagina y
    // desaparece al instante, revelando la nueva.
    transitionHandler = (path, event) => {
        const key = pageKeyFromPath(path);
        if (REDUCED_MOTION || String(pageHook.valueOf() || '') === key) {
            goTo(path);
            setPage(key);
            return;
        }
        if (wipeBusy) return;
        const vw = typeof window !== 'undefined' ? window.innerWidth || 1 : 1;
        const vh = typeof window !== 'undefined' ? window.innerHeight || 1 : 1;
        const ox = event?.clientX != null ? Math.round(event.clientX) : Math.round(vw / 2);
        const oy = event?.clientY != null ? Math.round(event.clientY) : Math.round(vh / 2);
        wipeBusy = true;
        setWipeOrigin({ x: ox, y: oy });
        goTo(path);
        setWipe('in');
        setTimeout(() => {
            setPage(key);
            setWipe('idle');
            wipeBusy = false;
        }, 680);
    };
    if (!popstateWired && typeof window !== 'undefined') {
        popstateWired = true;
        window.addEventListener('popstate', () => setPage(pageFromLocation()));
    }
    const page = pageHook.valueOf();
    const phase = String(wipeHook.valueOf() || 'idle');
    const origin = wipeOriginHook.valueOf() || { x: 0, y: 0 };
    const wipeMaxR = typeof window !== 'undefined'
        ? Math.ceil(Math.hypot(window.innerWidth || 1, window.innerHeight || 1)) + 100
        : 1600;
    const content = page === 'install' ? InstallPage()
        : page === 'projects' ? ProjectsPage()
        : (page === 'docs' || page === 'gallery' || page === 'studio' || page === 'runner' || page === 'store' || page === 'templates' || page === 'servicios' || page === 'guantanamera') ? AppDetailPage(page)
        : Landing();
    return Column({
        width: '100%',
        children: [
            content,
            ...(phase === 'idle' ? [] : [AnimatedBox({
                child: Container({
                    pos: 'fixed',
                    inset: 0,
                    z: 50,
                    pointerEvents: 'none',
                    bgImage: 'linear-gradient(135deg, #0000001F 0%, #0000001F 100%)',
                    clipPath: `circle(0px at ${origin.x}px ${origin.y}px)`
                }),
                animations: [{
                    effect: 'clipPath',
                    from: `circle(0px at ${origin.x}px ${origin.y}px)`,
                    to: `circle(${wipeMaxR}px at ${origin.x}px ${origin.y}px)`,
                    duration: 650
                }],
                timing: 'cubic-bezier(.22, 1, .36, 1)',
                fillMode: 'forwards'
            })])
        ]
    });
};

runApp(AppRoot, 'root', true, routes);
