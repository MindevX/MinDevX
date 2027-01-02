export const isCommunityEventPage = () => window.location.pathname.includes("/CommunityEvent/");

export const siteRoot = new URL(isCommunityEventPage() ? "../" : "./", window.location.href);

const jsonCache = new Map();

export async function fetchJson(path, options = {}) {
    if (options.cache === "no-store") {
        const response = await fetch(new URL(path, siteRoot), options);
        if (!response.ok) throw new Error(`데이터 로드 실패: ${response.status}`);
        return response.json();
    }

    if (jsonCache.has(path)) return jsonCache.get(path);

    const request = fetch(new URL(path, siteRoot), options).then(async (response) => {
        if (!response.ok) throw new Error(`데이터 로드 실패: ${response.status}`);
        return response.json();
    }).catch((error) => {
        jsonCache.delete(path);
        throw error;
    });

    jsonCache.set(path, request);
    return request;
}

export function clearJsonCache(path) {
    if (path) jsonCache.delete(path);
    else jsonCache.clear();
}

export function normalizeComponentLinks(root) {
    root.querySelectorAll("a[href]").forEach((link) => {
        link.href = new URL(link.getAttribute("href"), siteRoot).href;
    });
}

export function scheduleBoundary(callback, timestamps) {
    const now = Date.now();
    const next = timestamps
        .filter((timestamp) => timestamp > now)
        .sort((left, right) => left - right)[0];

    if (next === undefined) return;
    window.setTimeout(() => {
        callback();
        scheduleBoundary(callback, timestamps);
    }, Math.min(next - now, 2147483647));
}
