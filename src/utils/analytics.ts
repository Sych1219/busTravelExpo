type AnalyticsParams = Record<string, string | number | boolean | null | undefined>;

const sessionStartedAt = Date.now();

export const trackEvent = (name: string, params?: AnalyticsParams) => {
    const payload = {
        name,
        sessionMs: Date.now() - sessionStartedAt,
        ...(params ?? {}),
    };

    if (__DEV__) {
        console.log('[analytics]', payload);
    }
};

export const createPerfTimer = (name: string, baseParams?: AnalyticsParams) => {
    const startedAt = Date.now();
    return (resultParams?: AnalyticsParams) => {
        trackEvent(name, {
            durationMs: Date.now() - startedAt,
            ...(baseParams ?? {}),
            ...(resultParams ?? {}),
        });
    };
};

