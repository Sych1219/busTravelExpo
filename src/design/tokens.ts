export const designTokens = {
    color: {
        light: {
            surface: {
                background: '#F7F9FC',
                container: '#FFFFFF',
                muted: '#EEF2F7',
            },
            text: {
                primary: '#0F172A',
                secondary: '#334155',
                tertiary: '#64748B',
                onPrimary: '#FFFFFF',
            },
            primary: '#0B6BFF',
            success: '#1C8C4B',
            warning: '#B76E00',
            error: '#B42318',
            border: '#D8E1EA',
            focus: '#2563EB',
        },
        dark: {
            surface: {
                background: '#0B1220',
                container: '#111B2E',
                muted: '#1C273A',
            },
            text: {
                primary: '#E5ECF5',
                secondary: '#C1CCDB',
                tertiary: '#93A4BA',
                onPrimary: '#052B63',
            },
            primary: '#7DB4FF',
            success: '#57D38C',
            warning: '#F7C56A',
            error: '#FF8A80',
            border: '#2D3B52',
            focus: '#9EC5FF',
        },
    },
    typography: {
        title: {
            l: {fontSize: 28, lineHeight: 34, fontWeight: '700' as const},
            m: {fontSize: 22, lineHeight: 28, fontWeight: '700' as const},
            s: {fontSize: 18, lineHeight: 24, fontWeight: '600' as const},
        },
        body: {
            l: {fontSize: 17, lineHeight: 24, fontWeight: '400' as const},
            m: {fontSize: 15, lineHeight: 22, fontWeight: '400' as const},
        },
        label: {
            l: {fontSize: 15, lineHeight: 20, fontWeight: '600' as const},
            m: {fontSize: 13, lineHeight: 18, fontWeight: '600' as const},
        },
        caption: {fontSize: 12, lineHeight: 16, fontWeight: '400' as const},
    },
    spacing: {
        xxs: 4,
        xs: 8,
        sm: 12,
        md: 16,
        lg: 20,
        xl: 24,
        '2xl': 32,
        '3xl': 40,
    },
    radius: {
        sm: 8,
        md: 12,
        lg: 16,
        xl: 24,
        pill: 999,
    },
    elevation: {
        none: 0,
        sm: 1,
        md: 3,
        lg: 6,
    },
    motion: {
        quick: 100,
        regular: 220,
        screen: 240,
    },
} as const;

export type ThemeMode = keyof typeof designTokens.color;
export type ThemeColors = (typeof designTokens.color)[ThemeMode];
