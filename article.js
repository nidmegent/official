
/*==================================================
NIDMEGENT ARTICLE JS
==================================================*/

document.addEventListener("DOMContentLoaded", () => {

    /*==================================================
    ARTICLE FADE
    ==================================================*/

    const fadeItems = document.querySelectorAll(
        ".article-body > *"
    );

    if (
        "IntersectionObserver" in window &&
        !window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches
    ) {

        const observer = new IntersectionObserver(

            entries => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {

                        entry.target.classList.add(
                            "article-visible"
                        );

                        observer.unobserve(entry.target);

                    }

                });

            },

            {
                threshold: .1
            }

        );

        fadeItems.forEach(item => {

            item.classList.add("article-fade");

            observer.observe(item);

        });

    }


    /*==================================================
    COPY LINK
    ==================================================*/

    const copyButton =
        document.querySelector(".copy-link");

    if (copyButton) {

        copyButton.addEventListener("click", async () => {

            try {

                await navigator.clipboard.writeText(
                    window.location.href
                );

                copyButton.innerHTML =
                    '<i class="ri-check-line"></i>';

                setTimeout(() => {

                    copyButton.innerHTML =
                        '<i class="ri-link"></i>';

                }, 1800);

            } catch (error) {

                console.log(
                    "Copy failed:",
                    error
                );

            }

        });

    }


    /*==================================================
    PAGE READY
    ==================================================*/

    document.body.classList.add("article-loaded");

    console.log(
        "%cNIDMEGENT ARTICLE READY",
        "color:#2962FF;font-size:16px;font-weight:bold;"
    );

});
