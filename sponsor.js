/*==================================================
NIDMEGENT SPONSOR PAGE
==================================================*/

document.addEventListener("DOMContentLoaded", () => {

    /*==================================================
    FADE UP
    ==================================================*/

    const fadeElements =
        document.querySelectorAll(".fade-up");

    if (
        !("IntersectionObserver" in window) ||
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches
    ) {

        fadeElements.forEach(element => {
            element.classList.add("show");
        });

        return;

    }

    const observer = new IntersectionObserver(
        entries => {

            entries.forEach(entry => {

                if (!entry.isIntersecting) return;

                entry.target.classList.add("show");

                observer.unobserve(entry.target);

            });

        },
        {
            threshold: 0.12
        }
    );

    fadeElements.forEach(element => {
        observer.observe(element);
    });

});
