import { scheduleBoundary, isCommunityEventPage, siteRoot } from "./core.js";

const kstTimestamp = (year, month, day, hour = 0, minute = 0, second = 0, millisecond = 0) =>
    Date.UTC(year, month - 1, day, hour - 9, minute, second, millisecond);

const chuseokRangeCache = new Map();

export function getChuseokRange(year) {
    if (chuseokRangeCache.has(year)) return chuseokRangeCache.get(year);

    const dates = [];
    const lunarFormatter = new Intl.DateTimeFormat("ko-KR", {
        calendar: "chinese",
        month: "numeric",
        day: "numeric",
        timeZone: "Asia/Seoul"
    });

    for (let month = 8; month <= 10; month += 1) {
        const lastDay = month === 10 ? 31 : new Date(Date.UTC(year, month, 0)).getUTCDate();
        for (let day = 1; day <= lastDay; day += 1) {
            const date = new Date(Date.UTC(year, month - 1, day, 12));
            const parts = lunarFormatter.formatToParts(date);
            const lunarMonth = Number(parts.find((part) => part.type === "month")?.value);
            const lunarDay = Number(parts.find((part) => part.type === "day")?.value);
            if (lunarMonth === 8 && lunarDay >= 12 && lunarDay <= 17) {
                dates.push({ month, day });
            }
        }
    }

    const result = dates.length >= 6
        ? {
            start: kstTimestamp(year, dates[0].month, dates[0].day),
            end: kstTimestamp(year, dates[5].month, dates[5].day, 23, 59, 59, 999)
        }
        : null;
    chuseokRangeCache.set(year, result);
    return result;
}

const currentYear = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", year: "numeric" }).formatToParts(new Date()).find((part) => part.type === "year")?.value;
const yearNumber = Number(currentYear);
const chuseokRange = getChuseokRange(yearNumber);

export const eventSchedules = {
    unidentified: { start: kstTimestamp(2027, 1, 15), end: kstTimestamp(2027, 3, 3, 23, 59, 59, 999) },
    memories: { start: kstTimestamp(2027, 1, 2), end: kstTimestamp(2027, 12, 31, 23, 59, 59, 999) },
    survey: { start: kstTimestamp(2027, 1, 2), end: kstTimestamp(2027, 1, 31, 23, 59, 59, 999) },
    beginning: { start: kstTimestamp(2027, 1, 2), end: kstTimestamp(2027, 2, 15, 23, 59, 59, 999) },
    newYear: { start: kstTimestamp(yearNumber, 1, 1), end: kstTimestamp(yearNumber, 1, yearNumber === 2027 ? 31 : 15, 23, 59, 59, 999) },
    christmas: { start: kstTimestamp(yearNumber, 12, 20), end: kstTimestamp(yearNumber, 12, 31, 23, 59, 59, 999) },
    chuseok: chuseokRange || { start: kstTimestamp(yearNumber, 9, 12), end: kstTimestamp(yearNumber, 9, 17, 23, 59, 59, 999) }
};

export function getEventStatus() {
    const now = Date.now();
    return Object.fromEntries(Object.entries(eventSchedules).map(([name, schedule]) => [name, {
        available: now >= schedule.start && now <= schedule.end,
        start: new Date(schedule.start).toISOString(),
        end: new Date(schedule.end).toISOString()
    }]));
}

export function isEventAvailable(eventName) {
    const schedule = eventSchedules[eventName];
    if (!schedule) return false;
    const now = Date.now();
    return now >= schedule.start && now <= schedule.end;
}

export function initializeScheduledPages() {
    console.info("[MinDevX] events module loaded", getEventStatus());
    window.MinDevXEvents = {
        schedules: eventSchedules,
        status: getEventStatus
    };

    if (isCommunityEventPage()) {
        const eventPages = {
            "memories-2026.html": "memories",
            "survey.html": "survey",
            "unidentified.html": "unidentified",
            "beginning.html": "beginning",
            "new-year.html": "newYear",
            "christmas.html": "christmas",
            "chuseok.html": "chuseok"
        };
        const eventName = eventPages[window.location.pathname.split("/").pop()];
        if (!eventName || !isEventAvailable(eventName)) {
            window.location.replace(new URL("index.html", siteRoot));
            return;
        }
    }

    Object.keys(eventSchedules).forEach((eventName) => {
        const content = document.querySelector(`[data-event-content="${eventName}"]`);
        if (!content) return;
        const unavailable = document.querySelector(`[data-event-unavailable="${eventName}"]`);

        const updateAccess = () => {
            const allowed = isEventAvailable(eventName);
            content.hidden = !allowed;
            if (unavailable) unavailable.hidden = allowed;
        };

        updateAccess();
        const boundaries = Object.values(eventSchedules)
            .flatMap(({ start, end }) => [start, end + 1]);
        scheduleBoundary(updateAccess, boundaries);
    });
}
