
/*==================================================
NIDMEGENT ESPORTS
COMMON COMPONENTS
==================================================*/

(() => {

    "use strict";

    /*==================================================
    SITE ROOT & PATH RESOLVER
    ==================================================*/

    const SITE_ROOT = new URL(
        "./",
        document.currentScript.src
    );

    function resolvePath(path) {
        return new URL(path, SITE_ROOT).href;
    }


    /*==================================================
    CONFIG
    ==================================================*/

    const CONFIG = {

        logo: "logo/logo-back.png",

        slogan: "Keep Pushing Forward. Claim the Top.",

        menu: [
            { name: "ABOUT", href: "about.html" },
            { name: "PLAYERS", href: "players.html" },
            { name: "NEWS", href: "news.html" },
            { name: "SPONSORS", href: "sponsor.html" },
            { name: "RECRUIT", href: "recruit.html" },
            { name: "CONTACT", href: "contact.html" }
        ],

        company: [
            {
                name: "Mellena Studio",
                href: "https://mellenastudio.github.io/official/"
            }
        ],

        social: [
            {
                name: "X",
                href: "https://x.com/Nidmegent"
            },
            {
                name: "YouTube",
                href: "https://www.youtube.com/@Nidmegent"
            },
            {
                name: "Discord",
                href: "https://discord.com/invite/t7JfJrfwGf"
            },
            {
                name: "Blog",
                href: "blog.html"
            }
        ]

    };


    /*==================================================
    CURRENT PAGE
    ==================================================*/

    const currentPath = window.location.pathname;

    const relativePath =
        currentPath.startsWith(SITE_ROOT.pathname)
            ? currentPath.slice(SITE_ROOT.pathname.length)
            : currentPath;

    const currentPage = relativePath || "index.html";

    const isHome = currentPage === "index.html";


        /*==================================================
    ACTIVE PAGE
    ==================================================*/

    function isCurrentPage(href) {

        if (currentPage === href) {
            return true;
        }

        /* PLAYER PROFILE */

        if (
            href === "players.html" &&
            currentPage === "player.html"
        ) {
            return true;
        }

        /* NEWS DETAIL */

        if (
            href === "news.html" &&
            currentPage.startsWith("news/")
        ) {
            return true;
        }

        /* RECRUIT DETAIL */

        if (
            href === "recruit.html" &&
            currentPage.startsWith("recruit-")
        ) {
            return true;
        }

        return false;

    }


    /*==================================================
    NAVIGATION HTML
    ==================================================*/

    function createNavigation() {

        return CONFIG.menu.map(item => {

            const active = isCurrentPage(item.href);

            return `
                <a
                    href="${resolvePath(item.href)}"
                    ${active ? 'class="is-current" aria-current="page"' : ""}
                >
                    ${item.name}
                </a>
            `;

        }).join("");

    }


    /*==================================================
    HEADER
    ==================================================*/

    function createHeader() {

        const target = document.getElementById("site-header");

        if (!target) return;

        target.innerHTML = `

            <header class="nd-header ${isHome ? "nd-header--home" : ""}">

                <div class="nd-container nd-header__inner">

                    <a href="${resolvePath("index.html")}" class="nd-logo">

                        <img
                            src="${resolvePath(CONFIG.logo)}"
                            alt="Nidmegent Esports"
                        >

                    </a>

                    ${isHome ? "" : `

                        <nav
                            class="nd-nav"
                            id="nd-navigation"
                            aria-label="メインメニュー"
                        >

                            ${createNavigation()}

                        </nav>

                        <button
                            class="nd-menu"
                            type="button"
                            aria-label="メニューを開く"
                            aria-expanded="false"
                            aria-controls="nd-navigation"
                        >

                            <span></span>
                            <span></span>
                            <span></span>

                        </button>

                    `}

                </div>

            </header>

        `;

    }


    /*==================================================
    FOOTER LINK
    ==================================================*/

    function createLinks(items) {

        return items.map(item => {

            const external = /^https?:\/\//i.test(item.href);

            return `
                <a
                    href="${resolvePath(item.href)}"
                    ${external ? 'target="_blank" rel="noopener noreferrer"' : ""}
                >
                    ${item.name}
                </a>
            `;

        }).join("");

    }


    /*==================================================
    FOOTER
    ==================================================*/

    function createFooter() {

        const target = document.getElementById("site-footer");

        if (!target) return;

        const year = new Date().getFullYear();

        target.innerHTML = `

            <footer class="nd-footer">

                <div class="nd-container">

                    <div class="nd-footer__top">

                        <div class="nd-footer__brand">

                            <a href="${resolvePath("index.html")}">

                                <img
                                    src="${resolvePath(CONFIG.logo)}"
                                    alt="Nidmegent Esports"
                                >

                            </a>

                            <p>${CONFIG.slogan}</p>

                        </div>

                        <div class="nd-footer__menu nd-os">

    <!-- OS TOP BAR -->

    <div class="nd-os__topbar">

        <div class="nd-os__identity">
            <span class="nd-os__indicator"></span>
            NID <strong>OS.</strong>
        </div>

        <span class="nd-os__version">
            SYSTEM / V.1.0
        </span>

    </div>


    <!-- OS DESKTOP -->

    <div class="nd-os__desktop">

        <div class="nd-os__caption">
            NIDMEGENT NAVIGATION SYSTEM
        </div>


        <!-- MENU WINDOW -->

        <div class="nd-footer__group nd-os__window nd-os__window--menu">

            <h4>
                <span>menu.exe</span>

                <span class="nd-os__controls" aria-hidden="true">
                    ─ □ ×
                </span>
            </h4>

            <div class="nd-os__links">

                ${createLinks(CONFIG.menu)}

            </div>

        </div>


        <!-- COMPANY WINDOW -->

        <div class="nd-footer__group nd-os__window nd-os__window--company">

            <h4>
                <span>company.exe</span>

                <span class="nd-os__controls" aria-hidden="true">
                    ─ □ ×
                </span>
            </h4>

            <div class="nd-os__links">

                ${createLinks(CONFIG.company)}

            </div>

        </div>


        <!-- SOCIAL WINDOW -->

        <div class="nd-footer__group nd-os__window nd-os__window--social">

            <h4>
                <span>social.exe</span>

                <span class="nd-os__controls" aria-hidden="true">
                    ─ □ ×
                </span>
            </h4>

            <div class="nd-os__links">

                ${createLinks(CONFIG.social)}

            </div>

        </div>

    </div>


    <!-- OS TASKBAR -->

    <div class="nd-os__taskbar">

        <span class="nd-os__start">
            NID OS
        </span>

        <span class="nd-os__task">
            OFFICIAL WEBSITE
        </span>

        <div class="nd-os__status">

            <span class="nd-os__status-dot"></span>

            READY

        </div>

    </div>

</div>

                    </div>

                    <div class="nd-footer__bottom">

                        <span>
                            © ${year} Nidmegent Esports.
                            All Rights Reserved.
                        </span>

                    </div>

                </div>

            </footer>

        `;

    }


    /*==================================================
    MOBILE MENU
    ==================================================*/

    function initMobileMenu() {

        const menu = document.querySelector(".nd-menu");
        const nav = document.querySelector(".nd-nav");
        const header = document.querySelector(".nd-header");

        if (!menu || !nav || !header) return;

        function setMenu(open) {

            menu.classList.toggle("is-open", open);
            nav.classList.toggle("is-open", open);

            menu.setAttribute(
                "aria-expanded",
                String(open)
            );

            menu.setAttribute(
                "aria-label",
                open
                    ? "メニューを閉じる"
                    : "メニューを開く"
            );

        }

        menu.addEventListener("click", () => {

            setMenu(
                !menu.classList.contains("is-open")
            );

        });

        nav.querySelectorAll("a").forEach(link => {

            link.addEventListener("click", () => {
                setMenu(false);
            });

        });

        document.addEventListener("click", event => {

            if (!header.contains(event.target)) {
                setMenu(false);
            }

        });

        document.addEventListener("keydown", event => {

            if (
                event.key === "Escape" &&
                menu.classList.contains("is-open")
            ) {

                setMenu(false);
                menu.focus();

            }

        });

        window.addEventListener("resize", () => {

            if (window.innerWidth > 900) {
                setMenu(false);
            }

        });

    }


    /*==================================================
    FOOTER ANIMATION
    ==================================================*/

    function initFooterAnimation() {

        const footer = document.querySelector(".nd-footer");

        if (!footer) return;

        if (
            !("IntersectionObserver" in window) ||
            window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
        ) {
            return;
        }

        footer.classList.add("is-animated");

        const observer = new IntersectionObserver(

            entries => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {

                        footer.classList.add("is-visible");

                        observer.unobserve(footer);

                    }

                });

            },

            {
                threshold: 0
            }

        );

        observer.observe(footer);

    }


    /*==================================================
    INITIALIZE
    ==================================================*/

    function init() {

        createHeader();
        createFooter();
        initMobileMenu();
        initFooterAnimation();

    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            init
        );

    } else {

        init();

    }

})();
