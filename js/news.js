import { fetchJson } from "./core.js";

let newsRequest = null;

async function getNews() {
    if (!newsRequest) newsRequest = fetchJson("api/news.json");
    return newsRequest;
}

export async function loadNews() {
    const newsList = document.querySelector("#news-list");
    const newsStatus = document.querySelector("#news-status");
    const newsHeading = document.querySelector("#news-heading");
    if (!newsList || !newsStatus || !newsHeading) return;

    try {
        const news = await getNews();
        if (!Array.isArray(news)) throw new Error("뉴스 데이터 형식이 올바르지 않습니다.");
        const selectedId = new URLSearchParams(window.location.search).get("id");
        newsList.replaceChildren();

        if (selectedId !== null) {
            const item = news.find((entry) => String(entry.id) === selectedId);
            if (!item) {
                newsHeading.textContent = "뉴스를 찾을 수 없습니다";
                newsStatus.textContent = "요청한 뉴스가 없거나 삭제되었습니다.";
                return;
            }
            document.title = `${item.title} | 뉴스 | MinDevX`;
            newsHeading.textContent = item.title;
            const article = document.createElement("article");
            article.className = "news-item news-item--detail";
            article.append(createMeta(item));

            const content = document.createElement("div");
            content.className = "news-item__content";
            item.content.split("\n\n").forEach((text) => {
                const paragraph = document.createElement("p");
                paragraph.textContent = text;
                content.append(paragraph);
            });
            const back = document.createElement("a");
            back.className = "news-back";
            back.href = "./news.html";
            back.textContent = "뉴스 목록으로";
            article.append(content, back);
            newsList.append(article);
            newsStatus.hidden = true;
            return;
        }

        newsHeading.textContent = "최신 소식";
        news.forEach((item) => {
            const article = document.createElement("article");
            article.className = "news-item";
            article.append(createMeta(item));

            const heading = document.createElement("h3");
            const detail = document.createElement("a");
            detail.className = "news-item__title";
            detail.href = `./news.html?id=${encodeURIComponent(item.id)}`;
            detail.textContent = item.title;
            heading.append(detail);

            const summary = document.createElement("p");
            summary.className = "news-item__summary";
            summary.textContent = shorten(item.summary, 72);

            const more = document.createElement("a");
            more.className = "news-item__more";
            more.href = detail.href;
            more.textContent = "자세히";
            article.append(heading, summary, more);
            newsList.append(article);
        });
        newsStatus.hidden = news.length > 0;
        if (news.length === 0) newsStatus.textContent = "등록된 뉴스가 없습니다.";
    } catch (error) {
        console.error(error);
        newsStatus.textContent = "뉴스를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.";
    }
}

export async function loadHomeNewsPreview() {
    const list = document.querySelector("#home-news-list");
    const status = document.querySelector("#home-news-status");
    if (!list || !status) return;

    try {
        const news = await getNews();
        list.replaceChildren();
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
            summary.textContent = shorten(item.summary, 58);
            link.append(meta, title, summary);
            list.append(link);
        });
        status.hidden = news.length > 0;
        if (news.length === 0) status.textContent = "등록된 뉴스가 없습니다.";
    } catch (error) {
        console.error(error);
        status.textContent = "뉴스를 불러오지 못했습니다.";
    }
}

function createMeta({ date, category }) {
    const meta = document.createElement("p");
    meta.className = "news-item__meta";
    const time = document.createElement("time");
    time.dateTime = date;
    time.textContent = date.replaceAll("-", ".");
    const categoryElement = document.createElement("span");
    categoryElement.className = "news-item__category";
    categoryElement.textContent = category;
    meta.append(time, categoryElement);
    return meta;
}

function shorten(text, limit) {
    const characters = Array.from(text);
    return characters.length > limit ? `${characters.slice(0, limit).join("")}...` : text;
}
