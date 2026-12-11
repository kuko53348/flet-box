// FletBox landing page — la web grande del framework (estilo reactnative.dev),
// construida con el propio FletBox (importa 'flet-box' como cualquier app
// generada: en local vía node_modules/flet-box enlazado al raíz del repo).
// Se publica en GitHub Pages desde este repo
// (workflow pages.yml): https://kuko53348.github.io/flet-box/
import {
    Button,
    CodeViewer,
    Column,
    Container,
    Icon,
    Row,
    SnackBar,
    Text,
    clipboard,
    colors,
    goTo,
    runApp,
    useState
} from 'flet-box';

const DOCS = 'https://kuko53348.github.io/flet-box-docs/';
const GALLERY = 'https://kuko53348.github.io/flet-box-widgets-exemples/';
const STUDIO = 'https://kuko53348.github.io/flet-box-UI/';
const GITHUB_REPO = 'https://github.com/kuko53348/flet-box';
const NPM = 'https://www.npmjs.com/package/flet-box';
const STUDIO_REPO = 'https://github.com/kuko53348/flet-box-UI';
const STUDIO_ACTIONS = 'https://github.com/kuko53348/flet-box-UI/actions/workflows/build-native.yml';
const STUDIO_API_NODE = 'https://github.com/kuko53348/flet-box-UI/tree/main/tools/flet-box-ui-server';
const STUDIO_API_PYTHON = 'https://github.com/kuko53348/flet-box-UI/tree/main/flet-box-ui-server-python';
const VERSION = 'v1.1.6';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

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
const navigate = (path) => {
    goTo(path);
    currentPageSetter?. (path === '/install' ? 'install' : 'home');
};

const routeLink = (label, path) => Button({
    text: label,
    variant: 'text',
    size: 'small',
    height: 40,
    color: colors.text,
    onPress: () => navigate(path)
});

const sectionHead = (eye, title, sub, align = 'center') => Column({
    gap: 12,
    alignItems: align === 'center' ? 'center' : 'flex-start',
    children: [
        eyebrow(eye),
        Text({ text: title, size: 32, weight: '700', color: colors.text, align }),
        Text({ text: sub, size: 16, color: colors.textSecondary, align })
    ]
});

// ---------------------------------------------------------- navegación
const navBar = () => Container({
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
        child: Row({
            gap: 12,
            alignItems: 'center',
            children: [
                Container({
                    onClick: () => navigate('/'),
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
                navLink('Docs', DOCS),
                navLink('Live gallery', GALLERY),
                navLink('Studio', STUDIO),
                routeLink('Install', '/install'),
                navLink('GitHub', GITHUB_REPO),
                Button({
                    text: 'Get started',
                    iconRight: 'arrow_forward',
                    size: 'small',
                    height: 40,
                    gradient: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)',
                    onPress: () => navigate('/install')
                })
            ]
        })
    })
});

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

const hero = () => Container({
    width: '100%',
    paddingTop: 96,
    child: Row({
        gap: 48,
        wrap: true,
        alignItems: 'center',
        children: [
            Container({
                flex: 1,
                minWidth: 320,
                child: Column({
                    gap: 16,
                    alignItems: 'flex-start',
                    children: [
                        pill(`${VERSION} · Zero runtime dependencies`, true),
                        Column({
                            gap: 0,
                            children: [
                                Text({ text: 'Build real interfaces', size: 48, weight: '700', lineHeight: 1.2, color: colors.text }),
                                Text({ text: 'in pure JavaScript.', size: 48, weight: '700', lineHeight: 1.2, color: colors.primary })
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
                                    onPress: () => navigate('/install')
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
                        installCard()
                    ]
                })
            }),
            Container({
                flex: 1,
                minWidth: 320,
                boxShadow: `0 24px 48px ${colors.shadow}`,
                borderRadius: 16,
                child: CodeViewer({
                    code: SAMPLE,
                    title: 'src/app.js',
                    showLineNumbers: true,
                    maxHeight: 440
                })
            })
        ]
    })
});

// ---------------------------------------------------------- secciones
const statCard = (value, label) => Container({
    flex: 1,
    minWidth: 160,
    padding: 24,
    borderRadius: 20,
    backgroundColor: colors.surface,
    border: `1px solid ${colors.border}`,
    boxShadow: `0 12px 32px ${colors.shadow}`,
    child: Column({
        gap: 4,
        alignItems: 'center',
        children: [
            Text({ text: value, size: 32, weight: '700', color: colors.primary, align: 'center' }),
            Text({ text: label, size: 12, color: colors.textSecondary, align: 'center' })
        ]
    })
});

const featureCard = (icon, title, body) => Container({
    flex: 1,
    minWidth: 260,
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
                bgImage: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 100%)`,
                alignItems: 'center',
                justifyContent: 'center',
                child: Icon({ name: icon, size: 24, color: colors.onPrimary })
            }),
            Text({ text: title, size: 18, weight: '700', color: colors.text }),
            Text({ text: body, size: 14, color: colors.textSecondary })
        ]
    })
});

const categoryCard = (initials, title, count, desc) => Container({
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
                        backgroundColor: colors.primaryBg,
                        alignItems: 'center',
                        justifyContent: 'center',
                        child: Text({ text: initials, size: 14, weight: '700', color: colors.primary })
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
const pageShell = (content) => Column({
    width: '100%',
    minHeight: '100dvh',
    backgroundColor: colors.background,
    bgImage: `radial-gradient(80% 40% at 85% -5%, ${colors.primary}26 0%, transparent 60%), radial-gradient(70% 35% at 0% 8%, ${colors.secondary}21 0%, transparent 60%)`,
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
                                        navLink('Documentation', DOCS),
                                        navLink('Live gallery', GALLERY),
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
                                    featureCard('code', 'Declarative by default', 'A widget is a function call that returns a real DOM element. Props are the whole API: look it up in the cheatsheet, type it, done.'),
                                    featureCard('bolt', 'Reactive state', 'Key-based useState with subscribers. Updates repaint only what changed, and scroll position and focus survive the repaint.'),
                                    featureCard('devices', 'Runs everywhere', 'The same screen serves as a web app, an installable PWA, an Android APK and an iOS app through Capacitor.'),
                                    featureCard('cloud_off', 'Offline by design', 'Zero runtime dependencies and no CDN. Everything an app needs ships inside the bundle it was built from.'),
                                    featureCard('touch_app', 'Build by dragging', 'FletBox Studio edits the real component tree — drag, drop, copy — and every prop keeps a clickable control. Export is a runnable project folder.'),
                                    featureCard('extension', 'Extensible widgets', 'Custom widgets follow the same factory pattern as the built-ins, with composeUpdate and lifecycle cleanup from day one.')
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
                                    categoryCard('LC', 'Layout & Containers', 9, 'Rows, columns, stacks and grids — the boxes everything else lives in.'),
                                    categoryCard('BC', 'Basic content', 6, 'Text, images, icons, video and media primitives.'),
                                    categoryCard('IA', 'Inputs & actions', 11, 'Buttons, fields, sliders, switches and pickers that work with keyboard and touch.'),
                                    categoryCard('FO', 'Feedback & overlays', 9, 'Dialogs, sheets, snackbars and tooltips with focus, Escape and scroll handled.')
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
    flex: 1,
    minWidth: 300,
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

// Una fila de modo dentro de la tarjeta de una app: Web / Android / iOS.
const modeRow = (icon, title, desc, label, onPress) => Container({
    width: '100%',
    padding: 12,
    borderRadius: 16,
    backgroundColor: colors.background,
    border: `1px solid ${colors.border}`,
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
                    Text({ text: desc, size: 12, color: colors.textSecondary })
                ]
            }),
            Button({
                text: label,
                variant: 'outlined',
                size: 'small',
                height: 40,
                borderRadius: 12,
                color: colors.text,
                borderColor: colors.border,
                onPress
            })
        ]
    })
});

// Tarjeta de app con sus tres modos: web, Android install e iOS install.
const appCard = ({ icon, name, tag, web, android, ios }) => Container({
    flex: 1,
    minWidth: 300,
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
                        width: 48,
                        height: 48,
                        borderRadius: 16,
                        backgroundColor: colors.primary,
                        bgImage: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 100%)`,
                        alignItems: 'center',
                        justifyContent: 'center',
                        child: Icon({ name: icon, size: 24, color: colors.onPrimary })
                    }),
                    Column({
                        gap: 4,
                        flex: 1,
                        children: [
                            Text({ text: name, size: 18, weight: '700', color: colors.text }),
                            Text({ text: tag, size: 12, color: colors.textSecondary })
                        ]
                    })
                ]
            }),
            modeRow('language', 'Web app', web.desc, 'Open', () => open(web.url)),
            modeRow('smartphone', 'Android install', android.desc, android.label, android.onPress),
            modeRow('devices', 'iOS install', ios.desc, ios.label, ios.onPress)
        ]
    })
});

const endpointRow = (method, path, desc) => Container({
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
                width: 88,
                child: Text({ text: method, size: 12, weight: '700', fontFamily: MONO, color: colors.primary })
            }),
            Column({
                gap: 4,
                flex: 1,
                children: [
                    Text({ text: path, size: 14, fontFamily: MONO, color: colors.text }),
                    Text({ text: desc, size: 12, color: colors.textSecondary })
                ]
            })
        ]
    })
});

const installContent = () => Container({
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
                paddingTop: 96,
                child: Column({
                    gap: 16,
                    alignItems: 'flex-start',
                    children: [
                        eyebrow('Install FletBox'),
                        Column({
                            gap: 0,
                            children: [
                                Text({ text: 'Install once.', size: 48, weight: '700', lineHeight: 1.2, color: colors.text }),
                                Text({ text: 'Open everywhere.', size: 48, weight: '700', lineHeight: 1.2, color: colors.primary })
                            ]
                        }),
                        Text({
                            text: 'Web, PWA, APK or API — pick a surface and copy the commands. The documentation, the live widget gallery and Studio are always one click away.',
                            size: 16,
                            color: colors.textSecondary
                        }),
                        Row({
                            gap: 12,
                            wrap: true,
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
                                    text: 'Open the live gallery',
                                    iconLeft: 'play_arrow',
                                    variant: 'outlined',
                                    height: 48,
                                    borderRadius: 16,
                                    color: colors.text,
                                    borderColor: colors.border,
                                    onPress: () => open(GALLERY)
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
                })
            }),
            Column({
                gap: 32,
                alignItems: 'stretch',
                children: [
                    sectionHead('Your apps', 'Each app, every mode.', 'Documentation, the live gallery and Studio — open on the web, or install them on Android and iOS.', 'left'),
                    Row({
                        gap: 16,
                        wrap: true,
                        alignItems: 'stretch',
                        children: [
                            appCard({
                                icon: 'menu_book',
                                name: 'Documentation',
                                tag: 'The FletBox book · installable PWA',
                                web: { desc: 'Read it in the browser, no install needed.', url: DOCS },
                                android: {
                                    desc: 'Installable PWA: open it in Android Chrome, then ⋮ → Add to Home screen.',
                                    label: 'Copy steps',
                                    onPress: () => copyText('Android: open the FletBox Docs in Chrome, tap ⋮ and choose Add to Home screen.')
                                },
                                ios: {
                                    desc: 'Installable PWA: open it in Safari, then Share → Add to Home Screen.',
                                    label: 'Copy steps',
                                    onPress: () => copyText('iOS: open the FletBox Docs in Safari, tap Share and choose Add to Home Screen.')
                                }
                            }),
                            appCard({
                                icon: 'play_arrow',
                                name: 'Live gallery',
                                tag: '66 widgets · 1029 examples · PWA',
                                web: { desc: 'Every widget rendered live, with the exact code underneath.', url: GALLERY },
                                android: {
                                    desc: 'Installable PWA: open it in Android Chrome, then ⋮ → Add to Home screen.',
                                    label: 'Copy steps',
                                    onPress: () => copyText('Android: open the FletBox Live gallery in Chrome, tap ⋮ and choose Add to Home screen.')
                                },
                                ios: {
                                    desc: 'Installable PWA: open it in Safari, then Share → Add to Home Screen.',
                                    label: 'Copy steps',
                                    onPress: () => copyText('iOS: open the FletBox Live gallery in Safari, tap Share and choose Add to Home Screen.')
                                }
                            }),
                            appCard({
                                icon: 'touch_app',
                                name: 'Studio',
                                tag: 'Drag-and-drop builder · Web + APK',
                                web: { desc: 'The full builder in the browser — projects, events, datasets and marketplace.', url: STUDIO },
                                android: {
                                    desc: 'Real APK via Capacitor: run the Android workflow on GitHub and download the debug artifact, or build locally with flet-box build android.',
                                    label: 'Build APK',
                                    onPress: () => open(STUDIO_ACTIONS)
                                },
                                ios: {
                                    desc: 'Simulator build from the same workflow (choose iOS). A device IPA needs your Apple certificates.',
                                    label: 'Build iOS',
                                    onPress: () => open(STUDIO_ACTIONS)
                                }
                            })
                        ]
                    })
                ]
            }),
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
            Column({
                gap: 32,
                alignItems: 'stretch',
                children: [
                    sectionHead('Studio API', 'One API, two servers.', 'Node and Python (FastAPI) serve the same routes and disk format: state, components, templates and scaffold export.', 'left'),
                    Row({
                        gap: 16,
                        wrap: true,
                        alignItems: 'stretch',
                        children: [
                            terminalCard('API · Node.js', [
                                'cd tools/flet-box-ui-server',
                                'npm install',
                                'npm run dev'
                            ], 'Serves the Studio and the API at http://127.0.0.1:8787.', { label: 'Node server source', url: STUDIO_API_NODE }),
                            terminalCard('API · Python FastAPI', [
                                'cd flet-box-ui-server-python',
                                'python3 -m venv .venv && source .venv/bin/activate',
                                'pip install -r requirements.txt',
                                'uvicorn app:app --port 8787'
                            ], 'Same endpoints and files on disk. Deploys free on PythonAnywhere (deploy_pythonanywhere.sh).', { label: 'Python server source', url: STUDIO_API_PYTHON })
                        ]
                    }),
                    Container({
                        padding: 24,
                        borderRadius: 20,
                        backgroundColor: colors.surface,
                        border: `1px solid ${colors.border}`,
                        boxShadow: `0 12px 32px ${colors.shadow}`,
                        child: Column({
                            gap: 12,
                            children: [
                                Text({ text: 'Endpoints', size: 18, weight: '700', color: colors.text }),
                                endpointRow('GET', '/api/health', 'Server status and disk roots'),
                                endpointRow('GET · PUT', '/api/state', 'Read and save projects, screens and modular code'),
                                endpointRow('POST', '/api/export-scaffold', 'Prepare the official runnable project structure'),
                                endpointRow('GET · POST', '/api/components', 'Marketplace components and their code'),
                                endpointRow('GET · POST', '/api/templates', 'Full-screen templates and their code'),
                                endpointRow('GET', '/docs', 'The server documentation page')
                            ]
                        })
                    })
                ]
            }),
            Container({
                padding: 32,
                borderRadius: 24,
                backgroundColor: colors.secondary,
                bgImage: 'radial-gradient(90% 160% at 95% 0%, rgba(255,255,255,0.28) 0%, transparent 55%), linear-gradient(135deg, #7c3aed 0%, #2563eb 55%, #0891b2 100%)',
                boxShadow: `0 24px 48px ${colors.shadow}`,
                child: Column({
                    gap: 16,
                    alignItems: 'flex-start',
                    children: [
                        Text({ text: 'Your first screen is a minute away.', size: 32, weight: '700', color: colors.onSecondary }),
                        Text({
                            text: 'Install the package, open the gallery to see what is possible, and let Studio drag the rest into place.',
                            size: 16,
                            color: colors.onSecondary
                        }),
                        Button({
                            text: 'Back to the overview',
                            iconLeft: 'arrow_back',
                            height: 48,
                            borderRadius: 16,
                            bgColor: colors.onSecondary,
                            textColor: colors.secondary,
                            onPress: () => navigate('/')
                        })
                    ]
                })
            })
        ]
    })
});

const InstallPage = () => pageShell(installContent());

const routes = {
    '/': Landing,
    '/install': InstallPage,
    '/404': Landing
};

const pageFromLocation = () => (
    typeof window !== 'undefined' && window.location.pathname.endsWith('/install')
        ? 'install'
        : 'home'
);

let popstateWired = false;

const AppRoot = () => {
    const [pageHook, setPage] = useState('lp.page', pageFromLocation());
    currentPageSetter = setPage;
    if (!popstateWired && typeof window !== 'undefined') {
        popstateWired = true;
        window.addEventListener('popstate', () => setPage(pageFromLocation()));
    }
    return pageHook.valueOf() === 'install' ? InstallPage() : Landing();
};

runApp(AppRoot, 'root', true, routes);
