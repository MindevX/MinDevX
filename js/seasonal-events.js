import { isEventAvailable } from "./events.js";

export function initializeGlobalSeasonalEvent() {
    const activeEvent = ["newYear", "christmas", "chuseok"].find(isEventAvailable);
    document.body.dataset.seasonalGlobal = activeEvent || "";

    let ambient = document.querySelector("#seasonal-ambient");
    if (!ambient) {
        ambient = document.createElement("aside");
        ambient.id = "seasonal-ambient";
        ambient.className = "seasonal-ambient";
        ambient.setAttribute("aria-label", "계절 이벤트 장식");
        ambient.innerHTML = '<span class="seasonal-ambient__decor" aria-hidden="true"></span><div class="seasonal-ambient__badge"><strong id="seasonal-ambient-title"></strong><time id="seasonal-ambient-time" hidden></time></div>';
        document.body.append(ambient);
    }

    if (!activeEvent) {
        ambient.hidden = true;
        const banner = document.querySelector("#seasonal-global-banner");
        if (banner) banner.hidden = true;
        document.body.classList.remove("seasonal-global-new-year", "seasonal-global-christmas", "seasonal-global-chuseok");
        return;
    }

    document.body.classList.remove("seasonal-global-new-year", "seasonal-global-christmas", "seasonal-global-chuseok");
    document.body.classList.add(`seasonal-global-${activeEvent === "newYear" ? "new-year" : activeEvent}`);

    ambient.hidden = false;
    ambient.dataset.season = activeEvent;

    let banner = document.querySelector("#seasonal-global-banner");
    if (!banner) {
        banner = document.createElement("aside");
        banner.id = "seasonal-global-banner";
        banner.className = "seasonal-global-banner";
        banner.setAttribute("role", "region");
        banner.setAttribute("aria-label", "계절 이벤트 배너");
        banner.innerHTML = '<span class="seasonal-global-banner__mark" aria-hidden="true"></span><div class="seasonal-global-banner__copy"><strong id="seasonal-global-title"></strong><span id="seasonal-global-description"></span></div><time id="seasonal-global-time" hidden></time><a id="seasonal-global-link" class="seasonal-global-banner__link">이벤트 보기</a>';
        document.body.prepend(banner);
    }

    banner.hidden = false;
    banner.dataset.season = activeEvent;

    const titles = {
        newYear: "새해 이벤트",
        christmas: "크리스마스 이벤트",
        chuseok: "추석 이벤트"
    };
    const descriptions = {
        newYear: "따뜻한 새해의 빛과 제야의 종을 만나보세요",
        christmas: "크리스마스의 트리와 겨울불빛이 모든 페이지를 밝힙니다",
        chuseok: "보름달과 소원등이 있는 풍성한 한가위를 보내세요"
    };
    const links = {
        newYear: "CommunityEvent/new-year.html",
        christmas: "CommunityEvent/christmas.html",
        chuseok: "CommunityEvent/chuseok.html"
    };

    document.querySelector("#seasonal-ambient-title").textContent = titles[activeEvent];
    document.querySelector("#seasonal-global-title").textContent = titles[activeEvent];
    document.querySelector("#seasonal-global-description").textContent = descriptions[activeEvent];

    const eventLink = document.querySelector("#seasonal-global-link");
    eventLink.href = new URL(links[activeEvent], window.location.pathname.includes("/CommunityEvent/") ? new URL("../", window.location.href) : window.location.href).href;

    const decor = ambient.querySelector(".seasonal-ambient__decor");
    decor.replaceChildren();

    if (activeEvent === "christmas") {
        for (let index = 0; index < 18; index += 1) {
            const snow = document.createElement("span");
            snow.className = "global-snowflake";
            snow.style.setProperty("--global-x", `${(index * 53) % 100}%`);
            snow.style.setProperty("--global-delay", `${-((index * 31) % 80) / 10}s`);
            decor.append(snow);
        }
    } else if (activeEvent === "newYear") {
        for (let index = 0; index < 5; index += 1) {
            const spark = document.createElement("span");
            spark.className = "global-spark";
            spark.style.setProperty("--global-x", `${15 + index * 18}%`);
            spark.style.setProperty("--global-delay", `${index * -0.7}s`);
            decor.append(spark);
        }
    } else {
        const moon = document.createElement("span");
        moon.className = "global-moon";
        decor.append(moon);
    }

    updateGlobalSeasonalBadge(activeEvent);
    window.clearInterval(initializeGlobalSeasonalEvent.timer);
    initializeGlobalSeasonalEvent.timer = window.setInterval(() => updateGlobalSeasonalBadge(activeEvent), 1000);
}

function updateGlobalSeasonalBadge(activeEvent) {
    const badgeTime = document.querySelector("#seasonal-ambient-time");
    const bannerTime = document.querySelector("#seasonal-global-time");
    if (!badgeTime) return;

    if (activeEvent !== "christmas") {
        badgeTime.hidden = true;
        if (bannerTime) bannerTime.hidden = true;
        return;
    }

    const now = new Date();
    const kstParts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Seoul",
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).formatToParts(now);
    const getPart = (type) => Number(kstParts.find((part) => part.type === type)?.value);
    const year = getPart("year");
    const month = getPart("month");
    const day = getPart("day");
    const hour = getPart("hour");
    const minute = getPart("minute");

    document.body.classList.toggle("christmas-peak", month === 12 && (day === 24 || day === 25));
    if (month === 12 && day === 31 && hour === 23 && minute >= 59) {
        const nextYear = new Date(Date.UTC(year + 1, 0, 1, -9));
        const countdownText = `새해까지 ${formatCountdown(nextYear.getTime() - now.getTime())}`;
        badgeTime.hidden = false;
        badgeTime.textContent = countdownText;
        if (bannerTime) {
            bannerTime.hidden = false;
            bannerTime.textContent = countdownText;
        }
    } else {
        badgeTime.hidden = true;
        if (bannerTime) bannerTime.hidden = true;
    }
}

export function initializeSeasonalEvent() {
    const eventName = document.body.dataset.seasonalEvent;
    if (!eventName) return;

    if (eventName === "new-year") initializeNewYear();
    if (eventName === "christmas") initializeChristmas();
    if (eventName === "chuseok") initializeChuseok();
}

function initializeNewYear() {
    const fireworkField = document.querySelector(".firework-field");
    const starField = document.querySelector(".seasonal-sky-stars");
    createParticles(starField, 35, "sky-star");

    const button = document.querySelector("#bell-button");
    const count = document.querySelector("#bell-count");
    let bellCount = 0;

    const ringBell = () => {
        bellCount = bellCount >= 33 ? 1 : bellCount + 1;
        count.textContent = `${bellCount} / 33`;
        button.classList.remove("is-ringing");
        void button.offsetWidth;
        button.classList.add("is-ringing");
        createFireworks(fireworkField, 3);
    };

    button?.addEventListener("click", ringBell);
    createFireworks(fireworkField, 8);
}

function initializeChristmas() {
    const tree = document.querySelector("#christmas-tree");
    const snowField = document.querySelector(".snow-field");
    createParticles(snowField, 55, "snowflake");

    if (!tree) return;
    for (let index = 0; index < 28; index += 1) {
        const light = document.createElement("span");
        light.className = "tree-light";
        light.style.setProperty("--light-x", `${18 + ((index * 29) % 64)}%`);
        light.style.setProperty("--light-y", `${14 + ((index * 17) % 68)}%`);
        light.style.setProperty("--light-delay", `${(index % 7) * -0.18}s`);
        tree.append(light);
    }

    const updatePhase = () => {
        const now = new Date();
        const kstParts = new Intl.DateTimeFormat("en-US", {
            timeZone: "Asia/Seoul",
            year: "numeric",
            month: "numeric",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23"
        }).formatToParts(now);
        const getPart = (type) => Number(kstParts.find((part) => part.type === type)?.value);
        const year = getPart("year");
        const month = getPart("month");
        const day = getPart("day");
        const hour = getPart("hour");
        const minute = getPart("minute");

        document.body.classList.toggle("christmas-peak", month === 12 && (day === 24 || day === 25));
        const message = document.querySelector("#christmas-message");
        if (day === 24) message.textContent = "크리스마스 이브의 설렘이 도시를 밝힙니다.";
        if (day === 25) message.textContent = "오늘은 더 밝고 따뜻한 크리스마스의 하루입니다.";

        const countdown = document.querySelector("#christmas-countdown");
        const countdownValue = document.querySelector("#christmas-countdown-value");
        const countdownStarted = month === 1 && day === 2 && hour === 21 && minute >= 38;

        if (countdownStarted) {
            countdown.hidden = false;
            const nextYear = new Date(Date.UTC(year + 1, 0, 1, -9));
            const remaining = Math.max(0, nextYear.getTime() - now.getTime());
            countdownValue.textContent = formatCountdown(remaining);
        } else {
            countdown.hidden = true;
        }
    };

    updatePhase();
    window.setInterval(updatePhase, 1000);
}

function initializeChuseok() {
    const lightField = document.querySelector(".chuseok-lights");
    createParticles(lightField, 18, "wish-light");
}

function createParticles(container, count, className) {
    if (!container) return;
    for (let index = 0; index < count; index += 1) {
        const particle = document.createElement("span");
        particle.className = className;
        particle.style.setProperty("--x", `${(index * 47) % 100}%`);
        particle.style.setProperty("--delay", `${-((index * 37) % 100) / 10}s`);
        particle.style.setProperty("--duration", `${5 + (index % 7)}s`);
        container.append(particle);
    }
}

function createFireworks(container, count) {
    if (!container) return;
    for (let index = 0; index < count; index += 1) {
        const firework = document.createElement("span");
        firework.className = "firework";
        firework.style.setProperty("--x", `${20 + ((index * 37) % 65)}%`);
        firework.style.setProperty("--y", `${10 + ((index * 23) % 50)}%`);
        firework.style.setProperty("--hue", `${40 + index * 22}`);
        container.append(firework);
        window.setTimeout(() => firework.remove(), 1700);
    }
}

function formatCountdown(milliseconds) {
    const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
}
