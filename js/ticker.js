export function initializeNavbarTicker(menu) {
    const links = Array.from(menu.querySelectorAll(".navbar__link"));
    const animations = new WeakMap();

    links.forEach((link) => {
        if (link.querySelector(".navbar__ticker-clip")) return;
        const clip = document.createElement("span");
        clip.className = "navbar__ticker-clip";
        const text = document.createElement("span");
        text.className = "navbar__ticker-text";
        text.textContent = link.textContent.trim();
        clip.append(text);
        link.replaceChildren(clip);
    });

    const measure = () => {
        links.forEach((link) => {
            const clip = link.querySelector(".navbar__ticker-clip");
            const text = link.querySelector(".navbar__ticker-text");
            const distance = Math.max(0, text.scrollWidth - clip.clientWidth);
            link.classList.toggle("navbar__link--overflowing", distance > 1);
            const current = animations.get(text);

            if (!link.hidden && distance > 1 && current?.distance !== distance) {
                current?.animation.cancel();
                const animation = text.animate(
                    [{ transform: "translateX(0)" }, { transform: `translateX(-${distance}px)` }],
                    { duration: 6000, direction: "alternate", easing: "ease-in-out", iterations: Infinity }
                );
                animations.set(text, { distance, animation });
            } else if ((link.hidden || distance <= 1) && current) {
                current.animation.cancel();
                animations.delete(text);
            }
        });
    };

    window.requestAnimationFrame(measure);
    if (document.fonts?.ready) document.fonts.ready.then(measure);
    window.addEventListener("resize", measure, { passive: true });


    return measure;
}
