const navbarRoot = document.querySelector("#navbar-root");
const footerRoot = document.querySelector("#footer-root");
const siteRoot = new URL(window.location.pathname.includes("/CommunityEvent/") ? "../" : "./", window.location.href);
const kstTimestamp = (year, month, day, hour = 0, minute = 0, second = 0, millisecond = 0) =>
    Date.UTC(year, month - 1, day, hour - 9, minute, second, millisecond);
const eventSchedules = {
    unidentified: {
        start: kstTimestamp(2027, 1, 15),
        end: kstTimestamp(2027, 3, 3, 23, 59, 59, 999)
    },
    memories: {
        start: kstTimestamp(2027, 1, 2),
        end: kstTimestamp(2027, 12, 31, 23, 59, 59, 999)
    },
    survey: {
        start: kstTimestamp(2027, 1, 2),
        end: kstTimestamp(2027, 1, 31, 23, 59, 59, 999)
    },
    beginning: {
        start: kstTimestamp(2027, 1, 2),
        end: kstTimestamp(2027, 2, 15, 23, 59, 59, 999)
    }
};
const serverNoticeLeadTime = 5 * 60 * 1000;
let serverNoticeTimer = null;
let maintenanceClockTimer = null;

async function loadNavbar() {
    if (!navbarRoot) return;

    try {
        const response = await fetch(new URL("component/Navbar.html", siteRoot));
        if (!response.ok) throw new Error(`Navbar 로드 실패: ${response.status}`);

        navbarRoot.innerHTML = await response.text();
        initializeNavbar();
    } catch (error) {
        console.error(error);
    }
}

function initializeNavbar() {
    normalizeComponentLinks(navbarRoot);
    const toggle = navbarRoot.querySelector(".navbar__toggle");
    const menu = navbarRoot.querySelector(".navbar__menu");

    if (!toggle || !menu) return;

    const updateEventLinks = () => {
        menu.querySelectorAll("[data-event]").forEach((link) => {
            link.hidden = !isEventAvailable(link.dataset.event);
        });
    };
    const updateTicker = initializeNavbarTicker(menu);
    updateEventLinks();
    scheduleEventRefresh(() => {
        updateEventLinks();
        updateTicker();
    });

    const closeMenu = () => {
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "메뉴 열기");
        menu.classList.remove("is-open");
    };

    toggle.addEventListener("click", () => {
        const isOpen = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!isOpen));
        toggle.setAttribute("aria-label", isOpen ? "메뉴 열기" : "메뉴 닫기");
        menu.classList.toggle("is-open", !isOpen);
    });

    menu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") closeMenu();
    });

    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    menu.querySelectorAll(".navbar__link").forEach((link) => {
        const targetPage = new URL(link.href).pathname.split("/").pop();
        const isCurrent = targetPage === currentPage;
        link.classList.toggle("is-active", isCurrent);
        if (isCurrent) {
            link.setAttribute("aria-current", "page");
        }
    });
}

function initializeNavbarTicker(menu) {
    const links = Array.from(menu.querySelectorAll(".navbar__link"));
    const tickerAnimations = new WeakMap();
    links.forEach((link) => {
        if (link.querySelector(".navbar__ticker-clip")) return;

        const label = link.textContent.trim();
        const clip = document.createElement("span");
        clip.className = "navbar__ticker-clip";
        const text = document.createElement("span");
        text.className = "navbar__ticker-text";
        text.textContent = label;
        clip.append(text);
        link.replaceChildren(clip);
    });

    const measureOverflow = () => {
        links.forEach((link) => {
            const clip = link.querySelector(".navbar__ticker-clip");
            const text = link.querySelector(".navbar__ticker-text");
            const distance = Math.max(0, text.scrollWidth - clip.clientWidth);
            link.classList.toggle("navbar__link--overflowing", distance > 1);
            const currentAnimation = tickerAnimations.get(text);

            if (!link.hidden && distance > 1 && currentAnimation?.distance !== distance) {
                currentAnimation?.animation.cancel();
                const animation = text.animate(
                    [
                        { transform: "translateX(0)" },
                        { transform: `translateX(-${distance}px)` }
                    ],
                    { duration: 6000, direction: "alternate", easing: "ease-in-out", iterations: Infinity }
                );
                tickerAnimations.set(text, { distance, animation });
            } else if ((link.hidden || distance <= 1) && currentAnimation) {
                currentAnimation.animation.cancel();
                tickerAnimations.delete(text);
            }
        });
    };

    window.requestAnimationFrame(measureOverflow);
    if (document.fonts?.ready) document.fonts.ready.then(measureOverflow);
    window.addEventListener("resize", measureOverflow);
    if ("ResizeObserver" in window) {
        const observer = new ResizeObserver(measureOverflow);
        links.forEach((link) => observer.observe(link));
    }

    return measureOverflow;
}

async function loadFooter() {
    if (!footerRoot) return;
    try {
        const response = await fetch(new URL("component/Footer.html", siteRoot));
        if (!response.ok) throw new Error(`Footer 로드 실패: ${response.status}`);
        footerRoot.innerHTML = await response.text();
        const yearEl = document.getElementById("current-year");
        if (yearEl) {
            yearEl.textContent = new Date().getFullYear();
        }
        initializeFooter();
    } catch (error) {
        console.error(error);
    }
}

function initializeFooter() {
    normalizeComponentLinks(footerRoot);
    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    footerRoot.querySelectorAll(".footer__link").forEach((link) => {
        const targetPage = new URL(link.href).pathname.split("/").pop();
        const isCurrent = targetPage === currentPage;
        link.classList.toggle("is-active", isCurrent);
        if (isCurrent) {
            link.setAttribute("aria-current", "page");
        }
    });
}

function normalizeComponentLinks(root) {
    root.querySelectorAll("a[href]").forEach((link) => {
        link.href = new URL(link.getAttribute("href"), siteRoot).href;
    });
}

function isEventAvailable(eventName) {
    const schedule = eventSchedules[eventName];
    const now = Date.now();
    return Boolean(schedule && now >= schedule.start && now <= schedule.end);
}

function scheduleEventRefresh(callback) {
    const now = Date.now();
    const nextBoundary = Object.values(eventSchedules)
        .flatMap(({ start, end }) => [start, end + 1])
        .filter((timestamp) => timestamp > now)
        .sort((left, right) => left - right)[0];
    if (nextBoundary === undefined) return;

    window.setTimeout(() => {
        callback();
        scheduleEventRefresh(callback);
    }, Math.min(nextBoundary - now, 2147483647));
}

async function checkServerMaintenance() {
    const maintenancePage = new URL("server-maintenance.html", siteRoot);
    const normalizePath = (path) => path.replace(/\/+$/, "").replace(/\.html$/, "");
    const onMaintenancePage =
        normalizePath(window.location.pathname) === normalizePath(maintenancePage.pathname);

    try {
        const response = await fetch(new URL("api/Server.json", siteRoot), { cache: "no-store" });
        if (!response.ok) throw new Error(`서버 점검 정보 로드 실패: ${response.status}`);

        const records = await response.json();
        if (!Array.isArray(records)) throw new Error("서버 점검 데이터 형식이 올바르지 않습니다.");
        const maintenance = records.find((item) => item.category?.trim() === "서버 점검" && item.active === true);

        if (!maintenance) {
            removeServerNotice();
            if (onMaintenancePage) renderInactiveMaintenancePage();
            return;
        }

        const startTime = Date.parse(maintenance.start);
        const endTime = Date.parse(maintenance.end);
        if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) {
            throw new Error("서버 점검 시작/종료 시각이 올바르지 않습니다.");
        }

        if (onMaintenancePage) {
            removeServerNotice();
            renderMaintenancePage(maintenance, startTime, endTime);
            return;
        }

        const now = Date.now();
        if (now >= startTime) {
            window.location.replace(maintenancePage.href);
            return;
        }

        const untilStart = startTime - now;
        if (untilStart <= serverNoticeLeadTime) {
            showServerNotice(maintenance, startTime);
        } else {
            removeServerNotice();
            scheduleServerCheck(untilStart - serverNoticeLeadTime);
        }
        scheduleServerCheck(untilStart);
    } catch (error) {
        console.error(error);
        const message = document.querySelector("#maintenance-load-error");
        if (message) message.hidden = false;
    }
}

function scheduleServerCheck(delay) {
    window.setTimeout(() => checkServerMaintenance(), Math.min(Math.max(delay, 0), 2147483647));
}

function showServerNotice(maintenance, startTime) {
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
    const updateCountdown = () => {
        countdown.textContent = `점검 시작까지 ${formatDuration(startTime - Date.now())}`;
    };
    updateCountdown();
    if (serverNoticeTimer !== null) window.clearInterval(serverNoticeTimer);
    serverNoticeTimer = window.setInterval(updateCountdown, 1000);
}

function removeServerNotice() {
    document.querySelector("#server-maintenance-notice")?.remove();
    if (serverNoticeTimer !== null) {
        window.clearInterval(serverNoticeTimer);
        serverNoticeTimer = null;
    }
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

function renderInactiveMaintenancePage() {
    const status = document.querySelector("#maintenance-status");
    const title = document.querySelector("#maintenance-title");
    const description = document.querySelector("#maintenance-description");
    if (!status || !title || !description) return;

    status.textContent = "점검 중이 아닙니다";
    title.textContent = "서버 점검 정보가 없습니다";
    description.textContent = "현재 진행 중인 서버 점검이 없습니다.";
}

function renderMaintenancePage(maintenance, startTime, endTime) {
    const status = document.querySelector("#maintenance-status");
    const title = document.querySelector("#maintenance-title");
    const description = document.querySelector("#maintenance-description");
    const remainingLabel = document.querySelector("#maintenance-remaining-label");
    const remaining = document.querySelector("#maintenance-remaining");
    const extension = document.querySelector("#maintenance-extension");
    const expectedEnd = document.querySelector("#maintenance-expected-end");
    const updated = document.querySelector("#maintenance-updated");
    if (!status || !title || !description || !remainingLabel || !remaining || !extension || !expectedEnd || !updated) return;

    title.textContent = maintenance.title;
    description.textContent = maintenance.description;
    expectedEnd.textContent = formatSeoulTime(endTime);

    const updateClock = () => {
        const now = Date.now();
        if (now < startTime) {
            status.textContent = "점검 예정";
            remainingLabel.textContent = "점검 시작까지";
            remaining.textContent = formatDuration(startTime - now);
            extension.textContent = "시작 전";
        } else if (now < endTime) {
            status.textContent = "서버 점검 중";
            remainingLabel.textContent = "예정 종료까지";
            remaining.textContent = formatDuration(endTime - now);
            extension.textContent = "연장 없음";
        } else {
            status.textContent = "점검 연장 중";
            remainingLabel.textContent = "예정된 점검 시간";
            remaining.textContent = "종료 시각이 지났습니다";
            extension.textContent = formatDuration(now - endTime);
        }
        updated.textContent = formatSeoulTime(now);
    };

    updateClock();
    if (maintenanceClockTimer !== null) window.clearInterval(maintenanceClockTimer);
    maintenanceClockTimer = window.setInterval(updateClock, 1000);

    document.querySelector("#maintenance-refresh")?.addEventListener("click", () => window.location.reload());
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

function initializeScheduledPages() {
    if (window.location.pathname.includes("/CommunityEvent/")) {
        const eventPages = {
            "memories-2026.html": "memories",
            "survey.html": "survey",
            "unidentified.html": "unidentified",
            "beginning.html": "beginning"
        };
        const currentPage = window.location.pathname.split("/").pop();
        const eventName = eventPages[currentPage];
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
        scheduleEventRefresh(updateAccess);
    });
}

loadNavbar();
loadFooter();
loadNews();
loadHomeNewsPreview();
loadProjects();
initializeScheduledPages();
checkServerMaintenance();

async function loadNews() {
    const newsList = document.querySelector("#news-list");
    const newsStatus = document.querySelector("#news-status");
    const newsHeading = document.querySelector("#news-heading");
    if (!newsList || !newsStatus || !newsHeading) return;

    const selectedId = new URLSearchParams(window.location.search).get("id");

    try {
        const response = await fetch("./api/news.json");
        if (!response.ok) throw new Error(`뉴스 로드 실패: ${response.status}`);

        const news = await response.json();
        if (!Array.isArray(news)) throw new Error("뉴스 데이터 형식이 올바르지 않습니다.");

        newsList.replaceChildren();
        const renderMeta = ({ date, category }) => {
            const meta = document.createElement("p");
            meta.className = "news-item__meta";
            const dateElement = document.createElement("time");
            dateElement.dateTime = date;
            dateElement.textContent = date.replaceAll("-", ".");
            const categoryElement = document.createElement("span");
            categoryElement.className = "news-item__category";
            categoryElement.textContent = category;
            meta.append(dateElement, categoryElement);
            return meta;
        };

        if (selectedId !== null) {
            const selectedNews = news.find((item) => String(item.id) === selectedId);
            if (!selectedNews) {
                newsHeading.textContent = "뉴스를 찾을 수 없습니다";
                newsStatus.textContent = "요청한 뉴스가 없거나 삭제되었습니다.";
                return;
            }

            document.title = `${selectedNews.title} | 뉴스 | MinDevX`;
            newsHeading.textContent = selectedNews.title;
            const article = document.createElement("article");
            article.className = "news-item news-item--detail";
            article.append(renderMeta(selectedNews));

            const content = document.createElement("div");
            content.className = "news-item__content";
            selectedNews.content.split("\n\n").forEach((paragraphText) => {
                const paragraph = document.createElement("p");
                paragraph.textContent = paragraphText;
                content.append(paragraph);
            });

            const backLink = document.createElement("a");
            backLink.className = "news-back";
            backLink.href = "./news.html";
            backLink.textContent = "뉴스 목록으로";
            article.append(content, backLink);
            newsList.append(article);
            newsStatus.hidden = true;
            return;
        }

        newsHeading.textContent = "최신 소식";
        news.forEach((item) => {
            const article = document.createElement("article");
            article.className = "news-item";
            article.append(renderMeta(item));

            const heading = document.createElement("h3");
            const detailLink = document.createElement("a");
            detailLink.className = "news-item__title";
            detailLink.href = `./news.html?id=${encodeURIComponent(item.id)}`;
            detailLink.textContent = item.title;
            heading.append(detailLink);

            const summary = document.createElement("p");
            summary.className = "news-item__summary";
            const excerpt = Array.from(item.summary);
            summary.textContent = excerpt.length > 72 ? `${excerpt.slice(0, 72).join("")}...` : item.summary;

            const moreLink = document.createElement("a");
            moreLink.className = "news-item__more";
            moreLink.href = detailLink.href;
            moreLink.textContent = "자세히";
            article.append(heading, summary, moreLink);
            newsList.append(article);
        });

        newsStatus.hidden = news.length > 0;
        if (news.length === 0) newsStatus.textContent = "등록된 뉴스가 없습니다.";
    } catch (error) {
        console.error(error);
        newsStatus.textContent = "뉴스를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.";
    }
}

async function loadHomeNewsPreview() {
    const newsList = document.querySelector("#home-news-list");
    const newsStatus = document.querySelector("#home-news-status");
    if (!newsList || !newsStatus) return;

    try {
        const response = await fetch("./api/news.json");
        if (!response.ok) throw new Error(`뉴스 로드 실패: ${response.status}`);
        const news = await response.json();
        if (!Array.isArray(news)) throw new Error("뉴스 데이터 형식이 올바르지 않습니다.");

        newsList.replaceChildren();
        news.slice(0, 3).forEach((item) => {
            const link = document.createElement("a");
            link.className = "home-news__item";
            link.href = `./news.html?id=${encodeURIComponent(item.id)}`;

            const meta = document.createElement("span");
            meta.className = "home-news__meta";
            meta.textContent = `${item.date.replaceAll("-", ".")} · ${item.category}`;
            const title = document.createElement("strong");
            title.className = "home-news__title";
            title.textContent = item.title;
            const summary = document.createElement("span");
            summary.className = "home-news__summary";
            const excerpt = Array.from(item.summary);
            summary.textContent = excerpt.length > 58 ? `${excerpt.slice(0, 58).join("")}...` : item.summary;
            link.append(meta, title, summary);
            newsList.append(link);
        });

        newsStatus.hidden = news.length > 0;
        if (news.length === 0) newsStatus.textContent = "등록된 뉴스가 없습니다.";
    } catch (error) {
        console.error(error);
        newsStatus.textContent = "뉴스를 불러오지 못했습니다.";
    }
}

async function loadProjects() {
    const catalog = document.querySelector("#projects-catalog");
    if (!catalog) return;

    const labels = {
        present: "서비스 중",
        past: "서비스 종료",
        future: "개발 중"
    };

    try {
        const response = await fetch("./api/game.json");
        if (!response.ok) throw new Error(`게임 목록 로드 실패: ${response.status}`);
        const games = await response.json();
        if (!Array.isArray(games)) throw new Error("게임 데이터 형식이 올바르지 않습니다.");

        Object.keys(labels).forEach((category) => {
            const section = catalog.querySelector(`[data-project-category="${category}"]`);
            const list = section.querySelector("[data-project-list]");
            const items = games.filter((game) => game.category === category);
            list.replaceChildren();
            const count = document.querySelector(`[data-project-count="${category}"]`);
            if (count) count.textContent = items.length;

            if (items.length === 0) {
                const emptyMessage = document.createElement("p");
                emptyMessage.className = "project-empty";
                emptyMessage.textContent = "등록된 게임이 없습니다.";
                list.append(emptyMessage);
                return;
            }

            items.forEach((game) => {
                const article = document.createElement("article");
                article.className = `project-card project-card--${category}`;

                if (typeof game.image === "string" && game.image.trim()) {
                    const image = document.createElement("img");
                    image.className = "project-card__image";
                    image.src = game.image;
                    image.alt = `${game.title} 이미지`;
                    image.loading = "lazy";
                    image.addEventListener("error", () => image.remove(), { once: true });
                    article.append(image);
                }

                const header = document.createElement("div");
                header.className = "project-card__header";
                const status = document.createElement("span");
                status.className = "project-card__status";
                status.textContent = labels[category];
                const title = document.createElement("h3");
                title.textContent = game.title;
                header.append(status, title);

                const description = document.createElement("p");
                description.className = "project-card__description";
                description.textContent = game.description || "";
                article.append(header, description);

                if (typeof game.link === "string" && game.link.trim()) {
                    const siteLink = document.createElement("a");
                    siteLink.className = "project-card__link";
                    siteLink.href = game.link;
                    siteLink.textContent = "사이트로 이동";
                    try {
                        if (new URL(game.link, window.location.href).origin !== window.location.origin) {
                            siteLink.target = "_blank";
                            siteLink.rel = "noopener noreferrer";
                        }
                    } catch (error) {
                        siteLink.removeAttribute("href");
                    }
                    article.append(siteLink);
                }

                list.append(article);
            });
        });
    } catch (error) {
        console.error(error);
        catalog.querySelectorAll("[data-project-list]").forEach((list) => {
            list.replaceChildren();
            const message = document.createElement("p");
            message.className = "project-empty";
            message.textContent = "게임 목록을 불러오지 못했습니다.";
            list.append(message);
        });
    }
}

