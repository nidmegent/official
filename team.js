/*==================================================

NIDMEGENT TEAM PAGE

==================================================*/

gsap.registerPlugin(ScrollTrigger);

/*==================================================

LOADER

==================================================*/

window.addEventListener("load", () => {

    const loader = document.querySelector(".loader");

    if (!loader) return;

    const tl = gsap.timeline();

    tl.to(".loader__text", {

        opacity: 0,

        y: -40,

        duration: .8,

        ease: "power3.out"

    })

    .to(loader, {

        opacity: 0,

        duration: .6

    })

    .set(loader, {

        display: "none"

    });

});

/*==================================================

HERO ANIMATION

==================================================*/

if(document.querySelector(".team-hero")){

    const tl = gsap.timeline({
        delay:.3
    });

    tl.from(".team-hero__eyebrow",{

        y:40,
        opacity:0,
        duration:.8

    })

    .from(".team-hero__title",{

        y:70,
        opacity:0,
        duration:1

    },"-=0.4")

    .from(".team-hero__subtitle",{

        y:70,
        opacity:0,
        duration:1

    },"-=0.6")

    .from(".team-hero p",{

        y:40,
        opacity:0,
        duration:.8

    },"-=0.6")

    .from(".btn",{

        y:30,
        opacity:0,
        duration:.6

    },"-=0.5");

}


/*==================================================

PARALLAX

==================================================*/

const hero = document.querySelector(".team-hero");

if(hero){

    hero.addEventListener("mousemove",(e)=>{

        const x = (e.clientX / window.innerWidth - .5) * 20;

        const y = (e.clientY / window.innerHeight - .5) * 20;

        gsap.to(".team-hero__gradient",{

            x,

            y,

            duration:1

        });

    });

}


/*==================================================

SCROLL PROGRESS

==================================================*/

const progress = document.createElement("div");

progress.className = "scroll-progress";

document.body.appendChild(progress);

function updateScrollProgress() {

    const total =
        document.documentElement.scrollHeight
        - window.innerHeight;

    const percent = total > 0
        ? Math.min(
            100,
            Math.max(
                0,
                (window.scrollY / total) * 100
            )
        )
        : 0;

    progress.style.width = percent + "%";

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


/*==================================================

REFRESH

==================================================*/

window.addEventListener("resize",()=>{

    ScrollTrigger.refresh();

});

/*==================================================
PLAYER FILTER - delegated for static and Firestore cards
==================================================*/
document.addEventListener("click", (event) => {
    const button = event.target.closest(".filter-btn");
    if (!button) return;
    const filter = button.dataset.filter || "all";
    document.querySelectorAll(".filter-btn").forEach((item) => {
        const active = item === button;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
    });
    const cards = [...document.querySelectorAll(".player-card")];
    cards.forEach((card, index) => {
        const match = filter === "all" || card.dataset.category === filter;
        card.classList.remove("is-filter-hidden", "is-filter-visible");
        if (!match) {
            card.style.display = "none";
            card.style.opacity = "0";
            card.style.transform = "translateY(14px)";
            return;
        }
        card.style.display = "block";
        card.style.opacity = "0";
        card.style.transform = "translateY(14px)";
        window.setTimeout(() => {
            card.style.transition = "opacity .38s ease, transform .38s ease";
            card.style.opacity = "1";
            card.style.transform = "translateY(0)";
        }, Math.min(index * 35, 280));
    });
});

/*==================================================

TEAM STATS

==================================================*/

document.querySelectorAll(".stat-box h2").forEach(counter => {

    const target = Number(counter.dataset.target);

    if (!target) return;

    ScrollTrigger.create({

        trigger: counter,

        start: "top 85%",

        once: true,

        onEnter: () => {

            gsap.fromTo(counter,

                {
                    innerText: 0
                },

                {

                    innerText: target,

                    duration: 2,

                    snap: {
                        innerText: 1
                    },

                    ease: "power2.out",

                    onUpdate() {

                        counter.innerText =
                            Math.floor(counter.innerText);

                    }

                }

            );

        }

    });

});

/*==================================================

SECTION TITLE

==================================================*/

gsap.utils.toArray(".section-title").forEach(title=>{

    gsap.from(title,{

        y:80,

        opacity:0,

        duration:1,

        ease:"power4.out",

        scrollTrigger:{

            trigger:title,

            start:"top 90%"

        }

    });

});

/*==================================================

MAGNET BUTTON

==================================================*/

document.querySelectorAll(".btn").forEach(button=>{

    button.addEventListener("mousemove",e=>{

        const rect = button.getBoundingClientRect();

        const x = e.clientX - rect.left - rect.width/2;

        const y = e.clientY - rect.top - rect.height/2;

        gsap.to(button,{

            x:x*0.18,

            y:y*0.18,

            duration:.35

        });

    });

    button.addEventListener("mouseleave",()=>{

        gsap.to(button,{

            x:0,

            y:0,

            duration:.35

        });

    });

});

/*==================================================

MOUSE LIGHT

==================================================*/

const light = document.createElement("div");

light.className = "mouse-light";

document.body.appendChild(light);

document.addEventListener("mousemove",e=>{

    gsap.to(light,{

        x:e.clientX,

        y:e.clientY,

        duration:.3,

        ease:"power2.out"

    });

});

/*==================================================

REVEAL

==================================================*/

gsap.utils.toArray(".fade-up").forEach(el=>{

    gsap.from(el,{

        y:70,

        opacity:0,

        duration:1,

        ease:"power3.out",

        scrollTrigger:{

            trigger:el,

            start:"top 85%"

        }

    });

});

/*==================================================

READY

==================================================*/

window.addEventListener("load",()=>{

    ScrollTrigger.refresh();

});
