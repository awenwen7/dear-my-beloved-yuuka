
/* =========================================
   REANIMAL — MAIN STORY
   MAIN JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    /* =========================================
       01. SETTINGS
    ========================================= */

    const imagePath = "../images/reanimal/";
    const previewCount = 6;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;


    /* =========================================
       02. CHAPTER DATA
    ========================================= */

    const chapters = [

        {
            title: "水中死",
            subtitle: "DEAD IN THE WATER"
        },

        {
            title: "掃除屋",
            subtitle: "THE CLEANING HOUSE"
        },

        {
            title: "洪水の後で",
            subtitle: "AFTER THE FLOOD"
        },

        {
            title: "宿なし",
            subtitle: "NO SHELTER"
        },

        {
            title: "穴の中へ",
            subtitle: "DOWN IN A HOLE"
        },

        {
            title: "誰も置き去りにしない",
            subtitle: "NOBODY LEFT BEHIND"
        },

        {
            title: "戦利品",
            subtitle: "THE SPOILS"
        },

        {
            title: "監視者",
            subtitle: "THE WATCHER"
        },

        {
            title: "すべてを焼き尽くす過去",
            subtitle: "ALL-CONSUMING PAST"
        }

    ];






/* =========================================
   03. ADVENTURE COLLECTION
========================================= */

const adventure = [

    {
        type: "image",
        file: "main-story01.webp",
        chapter: null,
        note: "ずっと楽しみにしていたゲーム"
    },

    {
        type: "image",
        file: "main-story02.webp",
        chapter: null,
        note: "かわいいフクロウ"
    },

    {
        type: "image",
        file: "main-story03.webp",
        chapter: null,
        note: "敵？仲間？"
    },

    {
        type: "image",
        file: "main-story04.webp",
        chapter: null,
        note: "この先には何が待っているんだろう"
    },

    {
        type: "image",
        file: "main-story05.webp",
        chapter: null,
        note: "休憩タイム(,,ᴗ ᴗ,,) ⁾⁾"
    },

    {
        type: "image",
        file: "main-story06.webp",
        chapter: null,
        note: "人の皮をかぶった怪物にびっくりして、優花優花を置いて逃げちゃった(´;ω;`)"
    },

    {
        type: "image",
        file: "main-story07.webp",
        chapter: null,
        note: "人の皮をかぶった怪物...(・`ω´・)"
    },

    {
        type: "video",
        file: "main-story08.mp4",
        chapter: null,
        note: "（ぴょんぴょん⁽⁽ (♡ˊᵕˋ♡) ⁾⁾）"
    },

    {
        type: "image",
        file: "main-story09.webp",
        chapter: null,
        note: "怖くて先に進めない"
    },

    {
        type: "video",
        file: "main-story10.mp4",
        chapter: null,
        note: "怖い怖い怖い！！？"
    },

    {
        type: "image",
        file: "main-story11.webp",
        chapter: null,
        note: "おてて(♡˙︶˙♡)"
    },

    {
        type: "image",
        file: "main-story12.webp",
        chapter: null,
        note: "(｡•(oo)•｡)"
    },

    {
        type: "video",
        file: "main-story13.mp4",
        chapter: null,
        note: "楽しい滑り台ε٩(๑> ₃ᵕ <)۶з"
    },

    {
        type: "image",
        file: "main-story14.webp",
        chapter: null,
        note: "ＧＯＧＯ！"
    },

    {
        type: "image",
        file: "main-story15.webp",
        chapter: null,
        note: "頑張り中"
    },

    {
        type: "video",
        file: "main-story16.mp4",
        chapter: null,
        note: "何！？何！？何！？気持ち悪い！？！？！？？！？！？！？！？！？！"
    },

    {
        type: "video",
        file: "main-story17.mp4",
        chapter: null,
        note: "かっこいい優花優花♡♡♡"
    },

    {
        type: "image",
        file: "main-story18.webp",
        chapter: null,
        note: "✿ずっとこの綺麗なお花畑にいたい✿"
    },

    {
        type: "image",
        file: "main-story19.webp",
        chapter: null,
        note: "雨の夜"
    },

    {
        type: "image",
        file: "main-story20.webp",
        chapter: null,
        note: "(バス待ち中...|ू•ω•` )"
    },

    {
        type: "image",
        file: "main-story21.webp",
        chapter: null,
        note: "学校"
    },

    {
        type: "video",
        file: "main-story22.mp4",
        chapter: null,
        note: "優花優花バイバイ。･ﾟ･(つд`ﾟ)･ﾟ･"
    },

    {
        type: "image",
        file: "main-story23.webp",
        chapter: null,
        note: "₍ᐢ.ˬ.ᐢ₎"
    },

    {
        type: "image",
        file: "main-story24.webp",
        chapter: null,
        note: "(｀・ω・´)"
    },

    {
        type: "video",
        file: "main-story25.mp4",
        chapter: null,
        note: "優花優花!!!"
    },

    {
        type: "image",
        file: "main-story26.webp",
        chapter: null,
        note: "目的地はどこなんだろう"
    },

    {
        type: "image",
        file: "main-story27.webp",
        chapter: null,
        note: "このパイプはどこにつながっているんだろう"
    },

    {
        type: "image",
        file: "main-story28.webp",
        chapter: null,
        note: "(船の操縦って難しい)"
    },

    {
        type: "image",
        file: "main-story29.webp",
        chapter: null,
        note: "怠け者の仲間たち"
    },

    {
        type: "image",
        file: "main-story30.webp",
        chapter: null,
        note: "ダイビング体験"
    },

    {
        type: "image",
        file: "main-story31.webp",
        chapter: null,
        note: "優花優花とふたりで眼科医になった"
    },

    {
        type: "image",
        file: "main-story32.webp",
        chapter: null,
        note: "水中の世界は怖い"
    },

    {
        type: "image",
        file: "main-story33.webp",
        chapter: null,
        note: "珍しいお月さま ☽"
    },

    {
        type: "image",
        file: "main-story34.webp",
        chapter: null,
        note: "大丈夫...？"
    },

    {
        type: "image",
        file: "main-story35.webp",
        chapter: null,
        note: "ずっとずっと優花優花のそばにいるよ"
    },

    {
        type: "image",
        file: "main-story36.webp",
        chapter: null,
        note: "仲間がひとり減っちゃった...(｡•´-•`｡)"
    },

    {
        type: "image",
        file: "main-story37.webp",
        chapter: null,
        note: "ふたりきりになっちゃった"
    },

    {
        type: "video",
        file: "main-story38.mp4",
        chapter: null,
        note: "NOOOOO!!!♬"
    },

    {
        type: "image",
        file: "main-story39.webp",
        chapter: null,
        note: "邪魔したくないひととき"
    },

    {
        type: "video",
        file: "main-story40.mp4",
        chapter: null,
        note: "ずっとこうして、この優しいピアノの音色を聴いていたいな"
    },

    {
        type: "image",
        file: "main-story41.webp",
        chapter: null,
        note: "どんなに怖い場面でも、優花がそばにいてくれたら怖くないよ"
    },

    {
        type: "video",
        file: "main-story42.mp4",
        chapter: null,
        note: "バイバイ!!!"
    },

    {
        type: "image",
        file: "main-story43.webp",
        chapter: null,
        note: "真っ赤なスカート..."
    },

    {
        type: "image",
        file: "main-story44.webp",
        chapter: null,
        note: "そんなことしないで"
    },

    {
        type: "video",
        file: "main-story45.mp4",
        chapter: null,
        note: "REANIMAL"
    }

];



    /* =========================================
       04. STATE
    ========================================= */

    let collectionExpanded = false;
    let currentLightboxIndex = 0;

    let musicEnabled = true;
    let musicStarting = false;

    let touchStartX = 0;
    let touchStartY = 0;

    let previousBodyOverflow = "";
    let lastFocusedElement = null;


    /* =========================================
       05. DOM ELEMENTS
    ========================================= */

    const chapterList =
        document.getElementById("chapter-list");

    const adventureCollection =
        document.getElementById("adventure-collection");

    const adventureGrid =
        document.getElementById("adventure-grid");

    const adventureCount =
        document.getElementById("adventure-count");

    const adventureEmpty =
        document.getElementById("adventure-empty");

    const adventureProgress =
        document.getElementById("adventure-progress");

    const adventureToggle =
        document.getElementById("adventure-toggle");

    const toggleText =
        adventureToggle.querySelector(".toggle-text");


    /* LIGHTBOX */

    const lightbox =
        document.getElementById("media-lightbox");

    const lightboxStage =
        document.getElementById("lightbox-stage");

    const lightboxImage =
        document.getElementById("lightbox-image");

    const lightboxVideo =
        document.getElementById("lightbox-video");

    const lightboxPrevious =
        document.getElementById("lightbox-previous");

    const lightboxNext =
        document.getElementById("lightbox-next");

    const lightboxClose =
        document.getElementById("lightbox-close");

    const lightboxCounter =
        document.getElementById("lightbox-counter");


    /* CHAPTER INFORMATION */

    const lightboxChapter =
        document.getElementById("lightbox-chapter");

    const lightboxChapterNumber =
        document.getElementById("lightbox-chapter-number");

    const lightboxChapterTitle =
        document.getElementById("lightbox-chapter-title");

    const lightboxChapterSubtitle =
        document.getElementById("lightbox-chapter-subtitle");


    /* MEMORY NOTE */

    const lightboxNote =
        document.getElementById("lightbox-note");

    const lightboxNoteText =
        document.getElementById("lightbox-note-text");


    /* BACKGROUND MUSIC */

    const bgm =
        document.getElementById("reanimal-bgm");

    const musicToggle =
        document.getElementById("reanimal-music-toggle");

    const musicIcon =
        musicToggle.querySelector("i");

    const lightboxMusic =
        document.getElementById("lightbox-music");

    const lightboxMusicIcon =
        lightboxMusic.querySelector("i");


    /* BACK TO TOP */

    const backToTop =
        document.querySelector(".back-to-top");


    /* =========================================
       06. HELPER FUNCTIONS
    ========================================= */

    function formatNumber(number) {

        return String(number).padStart(2, "0");

    }


    function scrollToSection(element) {

        if (!element) return;

        const offset = 90;

        const position =
            element.getBoundingClientRect().top +
            window.scrollY -
            offset;

        window.scrollTo({

            top: Math.max(0, position),

            behavior: reducedMotion
                ? "instant"
                : "smooth"

        });

    }


    function restartAnimation(element, className) {

        element.classList.remove(className);

        void element.offsetWidth;

        element.classList.add(className);

    }


    /* =========================================
       07. RENDER CHAPTER LIST
    ========================================= */

    function renderChapters() {

        chapterList.innerHTML = "";

        const fragment =
            document.createDocumentFragment();

        chapters.forEach((chapter, index) => {

            const item =
                document.createElement("div");

            item.className = "chapter-item";


            const number =
                document.createElement("span");

            number.className = "chapter-number";

            number.textContent =
                formatNumber(index + 1);


            const info =
                document.createElement("div");

            info.className = "chapter-info";


            const title =
                document.createElement("h3");

            title.className = "chapter-title";

            title.textContent = chapter.title;


            const subtitle =
                document.createElement("p");

            subtitle.className = "chapter-subtitle";

            subtitle.textContent = chapter.subtitle;


            info.appendChild(title);
            info.appendChild(subtitle);

            item.appendChild(number);
            item.appendChild(info);

            fragment.appendChild(item);

        });

        chapterList.appendChild(fragment);

    }


    /* =========================================
       08. CREATE MEDIA CARD
    ========================================= */

    function createMediaCard(media, index) {

        const card =
            document.createElement("button");

        card.type = "button";

        card.className = "media-card";

        card.setAttribute(

            "aria-label",

            `${media.type === "video" ? "動画" : "写真"} ${formatNumber(index + 1)}`

        );


        /* PHOTO */

        if (media.type === "image") {

            const image =
                document.createElement("img");

            image.src = imagePath + media.file;

            image.alt =
                `REANIMAL ${formatNumber(index + 1)}`;

            image.loading = "lazy";

            image.decoding = "async";

            image.draggable = false;

            card.appendChild(image);

        }


        /* VIDEO */

        if (media.type === "video") {

            if (media.poster) {

                const image =
                    document.createElement("img");

                image.src = imagePath + media.poster;

                image.alt = "";

                image.loading = "lazy";

                image.decoding = "async";

                image.draggable = false;

                card.appendChild(image);

            } else {

                const video =
                    document.createElement("video");

                video.src =
                    imagePath + media.file + "#t=0.1";

                video.preload = "metadata";

                video.muted = true;

                video.playsInline = true;

                video.controls = false;

                video.autoplay = false;

                video.draggable = false;

                video.style.pointerEvents = "none";

                video.setAttribute("aria-hidden", "true");

                card.appendChild(video);

            }


            const playIcon =
                document.createElement("span");

            playIcon.className = "video-play-icon";

            playIcon.setAttribute("aria-hidden", "true");

            playIcon.innerHTML =
                '<i class="fa-solid fa-play"></i>';

            card.appendChild(playIcon);

        }


        /* MEDIA NUMBER */

        const number =
            document.createElement("span");

        number.className = "media-number";

        number.textContent =
            formatNumber(index + 1);

        card.appendChild(number);


        /* OPEN LIGHTBOX */

        card.addEventListener("click", () => {

            openLightbox(index);

        });

        return card;

    }


    /* =========================================
       09. RENDER COLLECTION
    ========================================= */

    function renderCollection() {

        adventureGrid.innerHTML = "";

        const total = adventure.length;

        const visibleCount = collectionExpanded
            ? total
            : Math.min(previewCount, total);


        adventureCount.textContent =
            `${total} ITEMS`;

        adventureEmpty.hidden = total !== 0;

        adventureGrid.hidden = total === 0;

        adventureProgress.hidden = total === 0;

        adventureToggle.hidden =
            total <= previewCount;


        const fragment =
            document.createDocumentFragment();


        adventure
            .slice(0, visibleCount)
            .forEach((media, index) => {

                fragment.appendChild(
                    createMediaCard(media, index)
                );

            });


        adventureGrid.appendChild(fragment);


        /* PROGRESS */

        adventureProgress.textContent =
            `${formatNumber(visibleCount)} / ${formatNumber(total)}`;


        /* TOGGLE BUTTON */

        adventureToggle.setAttribute(

            "aria-expanded",

            String(collectionExpanded)

        );


        toggleText.textContent = collectionExpanded

            ? "CLOSE COLLECTION"

            : `VIEW ALL — ${total} ITEMS`;

    }


    /* =========================================
       10. EXPAND / COLLAPSE COLLECTION
    ========================================= */

    adventureToggle.addEventListener("click", () => {

        collectionExpanded = !collectionExpanded;

        renderCollection();


        if (collectionExpanded) {

            restartAnimation(

                adventureGrid,

                "collection-reveal"

            );

        } else {

            scrollToSection(adventureCollection);

        }

    });


    /* =========================================
       11. OPEN LIGHTBOX
    ========================================= */

    function openLightbox(index) {

        if (!adventure[index]) return;

        currentLightboxIndex = index;

        lastFocusedElement = document.activeElement;

        previousBodyOverflow =
            document.body.style.overflow;


        if (!lightbox.open) {

            lightbox.showModal();

        }

        document.body.style.overflow = "hidden";

        showLightboxMedia();

    }


    /* =========================================
       12. SHOW LIGHTBOX MEDIA
    ========================================= */

    function showLightboxMedia() {

        const media =
            adventure[currentLightboxIndex];

        if (!media) return;


        /* RESET PREVIOUS MEDIA */

        lightboxVideo.pause();

        lightboxVideo.removeAttribute("src");

        lightboxVideo.load();

        lightboxVideo.hidden = true;

        lightboxImage.removeAttribute("src");

        lightboxImage.hidden = true;


        /* SHOW PHOTO */

        if (media.type === "image") {

            lightboxImage.src =
                imagePath + media.file;

            lightboxImage.alt =
                `REANIMAL ${formatNumber(currentLightboxIndex + 1)}`;

            lightboxImage.hidden = false;

        }


        /* SHOW VIDEO */

        if (media.type === "video") {

            lightboxVideo.src =
                imagePath + media.file;

            lightboxVideo.hidden = false;

            lightboxVideo.load();

            // Background music continues playing.

        }


        /* CHAPTER INFORMATION */

        const chapter = Number.isInteger(media.chapter)

            ? chapters[media.chapter - 1]

            : null;


        if (chapter) {

            lightboxChapter.hidden = false;

            lightboxChapterNumber.textContent =
                `CHAPTER ${formatNumber(media.chapter)}`;

            lightboxChapterTitle.textContent =
                chapter.title;

            lightboxChapterSubtitle.textContent =
                chapter.subtitle;

        } else {

            lightboxChapter.hidden = true;

            lightboxChapterNumber.textContent = "";

            lightboxChapterTitle.textContent = "";

            lightboxChapterSubtitle.textContent = "";

        }


        /* MEMORY NOTE */

        const note = typeof media.note === "string"

            ? media.note.trim()

            : "";


        lightboxNoteText.textContent = note;

        lightboxNote.hidden = !note;

        lightboxNote.scrollTop = 0;


        /* COUNTER */

        lightboxCounter.textContent =

            `${formatNumber(currentLightboxIndex + 1)} / ${formatNumber(adventure.length)}`;


        /* NAVIGATION BUTTONS */

        lightboxPrevious.disabled =
            currentLightboxIndex === 0;

        lightboxNext.disabled =
            currentLightboxIndex === adventure.length - 1;


        /* MUSIC BUTTON */

        updateMusicButton();

    }


    /* =========================================
       13. LIGHTBOX NAVIGATION
    ========================================= */

    function previousMedia() {

        if (currentLightboxIndex <= 0) return;

        currentLightboxIndex--;

        showLightboxMedia();

    }


    function nextMedia() {

        if (
            currentLightboxIndex >= adventure.length - 1
        ) return;

        currentLightboxIndex++;

        showLightboxMedia();

    }


    lightboxPrevious.addEventListener(

        "click",

        previousMedia

    );


    lightboxNext.addEventListener(

        "click",

        nextMedia

    );


    /* CLOSE BUTTON */

    lightboxClose.addEventListener("click", () => {

        lightbox.close();

    });


    /* RESET WHEN CLOSED */

    lightbox.addEventListener("close", () => {

        lightboxVideo.pause();

        lightboxVideo.removeAttribute("src");

        lightboxVideo.load();

        lightboxVideo.hidden = true;

        lightboxImage.removeAttribute("src");

        lightboxImage.hidden = true;

        document.body.style.overflow =
            previousBodyOverflow;


        if (lastFocusedElement?.isConnected) {

            lastFocusedElement.focus({

                preventScroll: true

            });

        }

    });


    /* =========================================
       14. KEYBOARD CONTROLS
    ========================================= */

    document.addEventListener("keydown", event => {

        if (!lightbox.open) return;

        if (event.defaultPrevented) return;


        /* KEEP NATIVE VIDEO CONTROLS */

        if (
            event.target instanceof Element &&
            event.target.closest("video")
        ) return;


        if (event.key === "ArrowLeft") {

            event.preventDefault();

            previousMedia();

        }


        if (event.key === "ArrowRight") {

            event.preventDefault();

            nextMedia();

        }

        // Escape uses the native dialog behavior.

    });


    /* =========================================
       15. MOBILE SWIPE
    ========================================= */

    lightboxStage.addEventListener(

        "touchstart",

        event => {

            if (!lightboxVideo.hidden) return;

            touchStartX =
                event.changedTouches[0].clientX;

            touchStartY =
                event.changedTouches[0].clientY;

        },

        { passive: true }

    );


    lightboxStage.addEventListener(

        "touchend",

        event => {

            if (!lightboxVideo.hidden) return;

            const touchEndX =
                event.changedTouches[0].clientX;

            const touchEndY =
                event.changedTouches[0].clientY;


            const differenceX =
                touchEndX - touchStartX;

            const differenceY =
                touchEndY - touchStartY;


            if (
                Math.abs(differenceX) < 50 ||
                Math.abs(differenceX) <=
                Math.abs(differenceY)
            ) return;


            if (differenceX > 0) {

                previousMedia();

            } else {

                nextMedia();

            }

        },

        { passive: true }

    );


    /* =========================================
       16. BACKGROUND MUSIC
    ========================================= */

    bgm.volume = 0.3;

    bgm.loop = true;


    function updateMusicButton() {

        const isPlaying =
            !bgm.paused && !bgm.ended;


        const iconClass = isPlaying

            ? "fa-solid fa-volume-high"

            : "fa-solid fa-volume-xmark";


        musicIcon.className = iconClass;

        lightboxMusicIcon.className = iconClass;


        const label = isPlaying

            ? "BGMを停止"

            : "BGMを再生";


        musicToggle.setAttribute(

            "aria-label",

            label

        );


        lightboxMusic.setAttribute(

            "aria-label",

            label

        );


        musicToggle.setAttribute(

            "aria-pressed",

            String(isPlaying)

        );


        lightboxMusic.setAttribute(

            "aria-pressed",

            String(isPlaying)

        );

    }


    async function startMusic() {

        if (
            !musicEnabled ||
            musicStarting ||
            !bgm.paused
        ) return;


        musicStarting = true;

        try {

            await bgm.play();

        } catch (error) {

            // Autoplay may require user interaction.

        } finally {

            musicStarting = false;

            updateMusicButton();

        }

    }


    /* =========================================
       17. MUSIC CONTROLS
    ========================================= */

    function toggleMusic() {

        if (!bgm.paused || musicStarting) {

            musicEnabled = false;

            bgm.pause();

        } else {

            musicEnabled = true;

            startMusic();

        }

        updateMusicButton();

    }


    /* MAIN PAGE MUSIC BUTTON */

    musicToggle.addEventListener(

        "click",

        toggleMusic

    );


    /* FULLSCREEN MUSIC BUTTON */

    lightboxMusic.addEventListener(

        "click",

        toggleMusic

    );


    /* AUTOPLAY FALLBACK */

    document.addEventListener("click", event => {

        if (
            musicToggle.contains(event.target) ||
            lightboxMusic.contains(event.target)
        ) return;


        if (musicEnabled && bgm.paused) {

            startMusic();

        }

    });


    /* SYNCHRONIZE BUTTON STATES */

    bgm.addEventListener(

        "play",

        updateMusicButton

    );


    bgm.addEventListener(

        "pause",

        updateMusicButton

    );


    bgm.addEventListener(

        "ended",

        updateMusicButton

    );


    bgm.addEventListener(

        "error",

        updateMusicButton

    );


    /* =========================================
       18. BACK TO TOP
    ========================================= */

    function updateBackToTop() {

        if (!backToTop) return;

        backToTop.classList.toggle(

            "visible",

            window.scrollY > 400

        );

    }


    window.addEventListener(

        "scroll",

        updateBackToTop,

        { passive: true }

    );


    if (backToTop) {

        backToTop.addEventListener("click", () => {

            window.scrollTo({

                top: 0,

                behavior: reducedMotion

                    ? "instant"

                    : "smooth"

            });

        });

    }


    /* =========================================
       19. INITIALIZATION
    ========================================= */

    renderChapters();

    renderCollection();

    updateMusicButton();

    updateBackToTop();

    startMusic();

});
