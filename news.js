/*==================================================
NIDMEGENT NEWS
==================================================*/

document.addEventListener("DOMContentLoaded", () => {

    /*==================================================
    NEWS FILTER
    ==================================================*/

    const filterButtons =
        document.querySelectorAll(".news-filter__btn");

    const newsCards =
        document.querySelectorAll(".news-card");

    const filterTimers = new WeakMap();

    filterButtons.forEach(button => {

        button.addEventListener("click", () => {

            filterButtons.forEach(btn => {
                btn.classList.remove("active");
            });

            button.classList.add("active");

            const filter = button.dataset.filter;

            newsCards.forEach(card => {

                clearTimeout(filterTimers.get(card));

                const match =
                    filter === "all" ||
                    card.dataset.category === filter;

                if (match) {

                    card.classList.remove("is-hidden");

                    const timer = setTimeout(() => {

                        card.classList.add("is-visible");

                        filterTimers.delete(card);

                    }, 20);

                    filterTimers.set(card, timer);

                } else {

                    card.classList.remove("is-visible");
                    card.classList.add("is-hidden");

                }

            });

        });

    });

    /*==================================================
    INITIAL STATE
    ==================================================*/

    newsCards.forEach(card => {
        card.classList.add("is-visible");
    });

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
            threshold: 0.1
        }
    );

    fadeElements.forEach(element => {
        observer.observe(element);
    });

});
