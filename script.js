/*==================================================
NIDMEGENT ESPORTS
HOME SCRIPT
==================================================*/


/*==================================================
LOADER
==================================================*/

window.addEventListener("load", () => {

    const loader = document.querySelector(".loader");

    if (!loader) return;

    setTimeout(() => {

        loader.classList.add("loaded");

    }, 1400);

});


/*==================================================
CUSTOM CURSOR
==================================================*/

document.addEventListener("DOMContentLoaded", () => {

    const cursor = document.querySelector(".cursor");

    if (!cursor || typeof gsap === "undefined") return;

    document.addEventListener("mousemove", event => {

        gsap.to(cursor, {

            x: event.clientX,
            y: event.clientY,

            duration: .18,
            ease: "power2.out"

        });

    });

    document.querySelectorAll("a, button").forEach(item => {

        item.addEventListener("mouseenter", () => {

            gsap.to(cursor, {

                scale: 2,
                duration: .25

            });

        });

        item.addEventListener("mouseleave", () => {

            gsap.to(cursor, {

                scale: 1,
                duration: .25

            });

        });

    });

});


/*==================================================
SCROLL PROGRESS
==================================================*/

const progress = document.createElement("div");

progress.className = "scroll-progress";

document.body.appendChild(progress);

function updateScrollProgress() {

    const height =
        document.documentElement.scrollHeight -
        window.innerHeight;

    const percent =
        height > 0
            ? (window.scrollY / height) * 100
            : 0;

    progress.style.width =
        Math.min(100, Math.max(0, percent)) + "%";

}

window.addEventListener(
    "scroll",
    updateScrollProgress,
    { passive: true }
);

window.addEventListener(
    "resize",
    updateScrollProgress
);

updateScrollProgress();
