import { loadNavbar, loadFooter } from "./components.js";
import { initializeScheduledPages } from "./events.js";
import { checkServerMaintenance } from "./maintenance.js";
import { initializeGlobalSeasonalEvent, initializeSeasonalEvent } from "./seasonal-events.js";

export function startApp() {
    console.info("[MinDevX] app started");
    performance.mark("mindevx-app-start");

    initializeScheduledPages();
    initializeGlobalSeasonalEvent();
    console.info("[MinDevX] event status", window.MinDevXEvents?.status?.());
    void checkServerMaintenance();
    void loadNavbar().finally(() => {
        console.info("[MinDevX] navbar loaded");
    });
    void loadFooter();

    if (document.querySelector("[data-seasonal-event]")) {
        initializeSeasonalEvent();
    }

    if (document.querySelector("#news-list, #home-news-list")) {
        void import("./news.js?v=2027-events-2").then(({ loadNews, loadHomeNewsPreview }) => {
            void loadNews();
            void loadHomeNewsPreview();
        });
    }

    if (document.querySelector("#projects-catalog")) {
        void import("./projects.js?v=2027-events-2").then(({ loadProjects }) => {
            void loadProjects();
        });
    }
}
