const navbarRoot = document.querySelector("#navbar-root");

async function loadNavbar() {
    if (!navbarRoot) return;

    try {
        const response = await fetch("./component/Navbar.html");
        if (!response.ok) throw new Error(`Navbar 로드 실패: ${response.status}`);

        navbarRoot.innerHTML = await response.text();
        initializeNavbar();
    } catch (error) {
        console.error(error);
    }
}

function initializeNavbar() {
    const toggle = navbarRoot.querySelector(".navbar__toggle");
    const menu = navbarRoot.querySelector(".navbar__menu");

    if (!toggle || !menu) return;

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

loadNavbar();