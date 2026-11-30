/** The bot endpoints' absolute URL, so a script outside the browser can call it. */
export function botApiUrl(): string {
    const base = new URL(
        import.meta.env.VITE_API_URL ?? '/api/v1',
        window.location.origin,
    );

    return `${base.origin}${base.pathname.replace(/\/$/, '')}/bot`;
}

/** Google's servers cannot reach an address that only exists on this computer. */
export function isLocalAddress(url: string): boolean {
    const { hostname } = new URL(url);

    return (
        hostname === 'localhost' ||
        hostname.endsWith('.local') ||
        /^(127\.|10\.|192\.168\.)/.test(hostname)
    );
}
