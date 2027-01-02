import { normalizeComponentLinks, siteRoot } from "./core.js";
import { isEventAvailable, eventSchedules } from "./events.js";
import { scheduleBoundary } from "./core.js";
import { initializeNavbarTicker } from "./ticker.js";

export async function loadNavbar() {
    const root = document.querySelector("#navbar-root");
    if (!root) return;

    try {
        const response = await fetch(new URL("component/Navbar.html", siteRoot), { cache: "no-store" });
        if (!response.ok) throw new Error(`Navbar 로드 실패: ${response.status}`);
        root.innerHTML = await response.text();
        initializeNavbar(root);
    } catch (error) {
        console.error(error);
    }
}

function initializeNavbar(root) {
    normalizeComponentLinks(root);
    const toggle = root.querySelector(".navbar__toggle");
    const menu = root.querySelector(".navbar__menu");
    if (!toggle || !menu) return;

    const updateEventLinks = () => {
        menu.querySelectorAll("[data-event]").forEach((link) => {
            link.hidden = !isEventAvailable(link.dataset.event);
        });
    };
    const updateTicker = initializeNavbarTicker(menu);
    updateEventLinks();

    const boundaries = Object.values(eventSchedules)
        .flatMap(({ start, end }) => [start, end + 1]);
    scheduleBoundary(() => {
        updateEventLinks();
        updateTicker();
    }, boundaries);

    toggle.addEventListener("click", () => {
        const isOpen = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!isOpen));
        toggle.setAttribute("aria-label", isOpen ? "메뉴 열기" : "메뉴 닫기");
        menu.classList.toggle("is-open", !isOpen);
    });

    const closeMenu = () => {
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "메뉴 열기");
        menu.classList.remove("is-open");
    };

    menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") closeMenu();
    });

    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    menu.querySelectorAll(".navbar__link").forEach((link) => {
        const targetPage = new URL(link.href).pathname.split("/").pop();
        const isCurrent = targetPage === currentPage;
        link.classList.toggle("is-active", isCurrent);
        if (isCurrent) link.setAttribute("aria-current", "page");
    });
}

export async function loadFooter() {
    const root = document.querySelector("#footer-root");
    if (!root) return;

    try {
        const response = await fetch(new URL("component/Footer.html", siteRoot), { cache: "no-store" });
        if (!response.ok) throw new Error(`Footer 로드 실패: ${response.status}`);
        root.innerHTML = await response.text();
        normalizeComponentLinks(root);

        const year = root.querySelector("#current-year");
        if (year) year.textContent = new Date().getFullYear();

        const currentPage = window.location.pathname.split("/").pop() || "index.html";
        root.querySelectorAll(".footer__link").forEach((link) => {
            const targetPage = new URL(link.href).pathname.split("/").pop();
            const isCurrent = targetPage === currentPage;
            link.classList.toggle("is-active", isCurrent);
            if (isCurrent) link.setAttribute("aria-current", "page");
        });
    } catch (error) {
        console.error(error);
    }
}
