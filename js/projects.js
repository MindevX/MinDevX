import { fetchJson } from "./core.js";

export async function loadProjects() {
    const catalog = document.querySelector("#projects-catalog");
    if (!catalog) return;

    const labels = { present: "서비스 중", past: "서비스 종료", future: "개발 중" };
    try {
        const games = await fetchJson("api/game.json");
        if (!Array.isArray(games)) throw new Error("게임 데이터 형식이 올바르지 않습니다.");

        Object.entries(labels).forEach(([category, label]) => {
            const section = catalog.querySelector(`[data-project-category="${category}"]`);
            if (!section) return;
            const list = section.querySelector("[data-project-list]");
            const items = games.filter((game) => game.category === category);
            list.replaceChildren();

            const count = document.querySelector(`[data-project-count="${category}"]`);
            if (count) count.textContent = items.length;
            if (items.length === 0) {
                const empty = document.createElement("p");
                empty.className = "project-empty";
                empty.textContent = "등록된 게임이 없습니다.";
                list.append(empty);
                return;
            }

            items.forEach((game) => list.append(createProjectCard(game, category, label)));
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

function createProjectCard(game, category, label) {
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
    status.textContent = label;
    const title = document.createElement("h3");
    title.textContent = game.title;
    header.append(status, title);

    const description = document.createElement("p");
    description.className = "project-card__description";
    description.textContent = game.description || "";
    article.append(header, description);

    if (typeof game.link === "string" && game.link.trim()) {
        const link = document.createElement("a");
        link.className = "project-card__link";
        link.href = game.link;
        link.textContent = "사이트로 이동";
        try {
            if (new URL(game.link, window.location.href).origin !== window.location.origin) {
                link.target = "_blank";
                link.rel = "noopener noreferrer";
            }
        } catch {
            link.removeAttribute("href");
        }
        article.append(link);
    }

    return article;
}
