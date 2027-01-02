import { fetchJson, siteRoot } from "./core.js";

const noticeLeadTime = 5 * 60 * 1000;
let noticeTimer = null;
let clockTimer = null;

export async function checkServerMaintenance() {
    const maintenancePage = new URL("server-maintenance.html", siteRoot);
    const normalizedPath = (path) => path.replace(/\/+$/, "").replace(/\.html$/, "");
    const onMaintenancePage = normalizedPath(window.location.pathname) === normalizedPath(maintenancePage.pathname);

    try {
        const records = await fetchJson("api/Server.json", { cache: "no-store" });
        if (!Array.isArray(records)) throw new Error("서버 점검 데이터 형식이 올바르지 않습니다.");
        const maintenance = records.find((item) => item.category?.trim() === "서버 점검" && item.active === true);

        if (!maintenance) {
            removeNotice();
            if (onMaintenancePage) renderInactivePage();
            return;
        }

        const startTime = Date.parse(maintenance.start);
        const endTime = Date.parse(maintenance.end);
        if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) {
            throw new Error("서버 점검 시작/종료 시각이 올바르지 않습니다.");
        }

        if (onMaintenancePage) {
            removeNotice();
            renderMaintenancePage(maintenance, startTime, endTime);
            return;
        }

        const now = Date.now();
        if (now >= startTime) {
            window.location.replace(maintenancePage.href);
            return;
        }

        const untilStart = startTime - now;
        if (untilStart <= noticeLeadTime) {
            showNotice(maintenance, startTime);
        } else {
            removeNotice();
            scheduleCheck(untilStart - noticeLeadTime);
        }
        scheduleCheck(untilStart);
    } catch (error) {
        console.error(error);
        const message = document.querySelector("#maintenance-load-error");
        if (message) message.hidden = false;
    }
}

function scheduleCheck(delay) {
    window.setTimeout(() => checkServerMaintenance(), Math.min(Math.max(delay, 0), 2147483647));
}

function showNotice(maintenance, startTime) {
    let notice = document.querySelector("#server-maintenance-notice");
    if (!notice) {
        notice = document.createElement("aside");
        notice.id = "server-maintenance-notice";
        notice.className = "server-notice";
        notice.setAttribute("role", "status");
        const copy = document.createElement("div");
        const title = document.createElement("strong");
        title.className = "server-notice__title";
        const description = document.createElement("p");
        description.className = "server-notice__description";
        copy.append(title, description);
        const countdown = document.createElement("time");
        countdown.className = "server-notice__countdown";
        notice.append(copy, countdown);
        document.body.prepend(notice);
    }

    notice.querySelector(".server-notice__title").textContent = maintenance.title;
    notice.querySelector(".server-notice__description").textContent = maintenance.description;
    const countdown = notice.querySelector(".server-notice__countdown");

    const update = () => {
        countdown.textContent = `점검 시작까지 ${formatDuration(startTime - Date.now())}`;
    };
    update();
    if (noticeTimer !== null) window.clearInterval(noticeTimer);
    noticeTimer = window.setInterval(update, 1000);
}

function removeNotice() {
    document.querySelector("#server-maintenance-notice")?.remove();
    if (noticeTimer !== null) {
        window.clearInterval(noticeTimer);
        noticeTimer = null;
    }
}

function renderInactivePage() {
    setText("maintenance-status", "점검 중이 아닙니다");
    setText("maintenance-title", "서버 점검 정보가 없습니다");
    setText("maintenance-description", "현재 진행 중인 서버 점검이 없습니다.");
}

function renderMaintenancePage(maintenance, startTime, endTime) {
    setText("maintenance-title", maintenance.title);
    setText("maintenance-description", maintenance.description);
    setText("maintenance-expected-end", formatSeoulTime(endTime));

    const updateClock = () => {
        const now = Date.now();
        if (now < startTime) {
            setText("maintenance-status", "점검 예정");
            setText("maintenance-remaining-label", "점검 시작까지");
            setText("maintenance-remaining", formatDuration(startTime - now));
            setText("maintenance-extension", "시작 전");
        } else if (now < endTime) {
            setText("maintenance-status", "서버 점검 중");
            setText("maintenance-remaining-label", "예정 종료까지");
            setText("maintenance-remaining", formatDuration(endTime - now));
            setText("maintenance-extension", "연장 없음");
        } else {
            setText("maintenance-status", "점검 연장 중");
            setText("maintenance-remaining-label", "예정된 점검 시간");
            setText("maintenance-remaining", "종료 시각이 지났습니다");
            setText("maintenance-extension", formatDuration(now - endTime));
        }
        setText("maintenance-updated", formatSeoulTime(now));
    };

    updateClock();
    if (clockTimer !== null) window.clearInterval(clockTimer);
    clockTimer = window.setInterval(updateClock, 1000);

    document.querySelector("#maintenance-refresh")?.addEventListener("click", () => window.location.reload(), { once: true });
}

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

function formatDuration(milliseconds) {
    const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const clock = [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
    return days > 0 ? `${days}일 ${clock}` : clock;
}

function formatSeoulTime(timestamp) {
    return new Intl.DateTimeFormat("ko-KR", {
        timeZone: "Asia/Seoul",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
    }).format(timestamp);
}
