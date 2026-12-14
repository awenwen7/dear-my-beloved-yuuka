
/* 音樂播放器 */
const audio = document.getElementById("audio-player");
const progressBar = document.getElementById("progress-bar");
const playButton = document.getElementById("play-button");
const vinylRecord = document.getElementById("vinyl-record");
const albumCover = document.getElementById("album-cover");
const vinylLabel = document.getElementById("vinyl-label");

const tracks = [
    { title: "踊り子", artist: "Vaundy", src: "music/踊り子.mp3", cover: "images/music-covers/odori-ko.webp" },
    { title: "金木犀の夜", artist: "きのこ帝国", src: "music/金木犀の夜.mp3", cover: "images/music-covers/kinmokusei.webp" },
    { title: "21", artist: "Gracie Abrams", src: "music/21.mp3", cover: "images/music-covers/21.webp" },
    { title: "her", artist: "JVKE", src: "music/her.mp3", cover: "images/music-covers/her.webp" },
    { title: "梅雨", artist: "ゲシュタルト乙女", src: "music/梅雨.mp3", cover: "images/music-covers/tsuyu.webp" }
];
let currentTrack = 0;

const playIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5L20 12L7 19.5Z"/></svg>`;
const pauseIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4H10V20H6Z"/><path d="M14 4H18V20H14Z"/></svg>`;

function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
    return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}
function updateVinylAnimation() {
    vinylRecord.classList.toggle("is-playing", !audio.paused && !audio.ended);
}
function loadTrack() {
    const track = tracks[currentTrack];
    audio.pause();
    vinylRecord.classList.remove("is-playing");
    audio.src = track.src;
    audio.load();
    document.getElementById("song-title").textContent = track.title;
    document.getElementById("song-artist").textContent = track.artist;
    albumCover.style.visibility = "visible";
    albumCover.src = track.cover;
    vinylLabel.src = track.cover;
    document.getElementById("player-time").textContent = "0:00";
    document.getElementById("remaining-time").textContent = "-0:00";
    progressBar.value = 0;
    progressBar.max = 100;
    playButton.innerHTML = playIcon;
    playButton.setAttribute("aria-label", "Play");
}
function togglePlay() {
    if (audio.paused) {
        audio.play().catch(error => console.log("無法播放音樂：", error));
    } else {
        audio.pause();
    }
}
function nextTrack() {
    currentTrack = (currentTrack + 1) % tracks.length;
    loadTrack();
    audio.play().catch(error => console.log("無法播放音樂：", error));
}
function previousTrack() {
    currentTrack = (currentTrack - 1 + tracks.length) % tracks.length;
    loadTrack();
    audio.play().catch(error => console.log("無法播放音樂：", error));
}
audio.addEventListener("play", () => {
    playButton.innerHTML = pauseIcon;
    playButton.setAttribute("aria-label", "Pause");
    updateVinylAnimation();
});
audio.addEventListener("pause", () => {
    playButton.innerHTML = playIcon;
    playButton.setAttribute("aria-label", "Play");
    updateVinylAnimation();
});
audio.addEventListener("ended", () => {
    updateVinylAnimation();
    nextTrack();
});
audio.addEventListener("loadedmetadata", () => {
    if (Number.isFinite(audio.duration)) {
        progressBar.max = audio.duration;
        document.getElementById("remaining-time").textContent = "-" + formatTime(audio.duration);
    }
});
audio.addEventListener("timeupdate", () => {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    const currentTime = audio.currentTime;
    document.getElementById("player-time").textContent = formatTime(currentTime);
    document.getElementById("remaining-time").textContent = "-" + formatTime(Math.max(0, duration - currentTime));
    if (duration > 0) progressBar.value = currentTime;
});
progressBar.addEventListener("input", () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = Number(progressBar.value);
});
loadTrack();


/* =====================================
   WEATHER DATE
===================================== */

function updateWeatherDate() {
    const now = new Date();

    const date = new Intl.DateTimeFormat("ja-JP", {
        timeZone: "Asia/Tokyo",
        year: "numeric",
        month: "long",
        day: "numeric"
    }).format(now);

    const weekdayJP = new Intl.DateTimeFormat("ja-JP", {
        timeZone: "Asia/Tokyo",
        weekday: "long"
    }).format(now);

    const weekdayEN = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Tokyo",
        weekday: "long"
    }).format(now);

    document.getElementById("weather-date").textContent = date;

    document.getElementById("weather-weekday").textContent =
        `${weekdayJP} · ${weekdayEN}`;
}

updateWeatherDate();
setInterval(updateWeatherDate, 60000);
/* 大阪・東大阪天氣 */
async function loadOsakaWeather() {
    const icon = document.getElementById("weather-icon");
    const temperature = document.getElementById("weather-temperature");
    const description = document.getElementById("weather-description");
    const feels = document.getElementById("weather-feels");
    const humidity = document.getElementById("weather-humidity");
    const wind = document.getElementById("weather-wind");
    const range = document.getElementById("weather-range");
    const updated = document.getElementById("weather-updated");
    const weeklyList = document.getElementById("weekly-weather-list");
    if (!icon || !temperature || !description) return;

    const url = "https://api.open-meteo.com/v1/forecast" +
        "?latitude=34.6794&longitude=135.6009" +
        "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day" +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
        "&timezone=Asia%2FTokyo&forecast_days=7";

    function getWeatherInfo(code, isDay = 1) {
        const weatherTypes = {
            0:["晴れ",isDay?"sun":"moon"], 1:["おおむね晴れ",isDay?"sun":"moon"],
            2:["晴れ時々曇り",isDay?"cloud-sun":"cloud-moon"], 3:["曇り","cloud"],
            45:["霧","cloud-fog"], 48:["霧","cloud-fog"],
            51:["弱い霧雨","cloud-drizzle"], 53:["霧雨","cloud-drizzle"],
            55:["強い霧雨","cloud-rain"], 56:["凍結性の霧雨","cloud-drizzle"],
            57:["強い凍結性の霧雨","cloud-rain"], 61:["弱い雨","cloud-rain"],
            63:["雨","cloud-rain"], 65:["強い雨","cloud-rain"], 66:["凍結性の雨","cloud-rain"],
            67:["強い凍結性の雨","cloud-rain"], 71:["弱い雪","cloud-snow"],
            73:["雪","cloud-snow"], 75:["強い雪","cloud-snow"], 77:["雪あられ","cloud-snow"],
            80:["にわか雨","cloud-drizzle"], 81:["雨","cloud-rain"], 82:["強いにわか雨","cloud-rain"],
            85:["にわか雪","cloud-snow"], 86:["強いにわか雪","cloud-snow"],
            95:["雷雨","cloud-lightning"], 96:["ひょうを伴う雷雨","cloud-lightning"],
            99:["強い雷雨","cloud-lightning"]
        };
        return weatherTypes[code] || ["天気情報","cloud"];
    }

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error("Weather data unavailable");
        const data = await response.json();
        const current = data.current;
        const daily = data.daily;
        const todayWeather = getWeatherInfo(current.weather_code, current.is_day);

        icon.innerHTML = '<i data-lucide="' + todayWeather[1] + '"></i>';
        temperature.textContent = Math.round(current.temperature_2m) + "°C";
        description.textContent = todayWeather[0];
        feels.textContent = "体感 " + Math.round(current.apparent_temperature) + "°C";
        humidity.textContent = "湿度 " + current.relative_humidity_2m + "%";
        wind.textContent = "風速 " + Math.round(current.wind_speed_10m) + " km/h";
        range.textContent = "最高 " + Math.round(daily.temperature_2m_max[0]) + "° ／ 最低 " + Math.round(daily.temperature_2m_min[0]) + "°";
        updated.textContent = "最終更新 " + new Date().toLocaleTimeString("ja-JP", {
            timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit", hour12: false
        }) + "（日本時間）";

        weeklyList.innerHTML = "";
        daily.time.forEach((date, index) => {
            const dayWeather = getWeatherInfo(daily.weather_code[index]);
            const dateObject = new Date(date + "T00:00:00+09:00");

const monthDay = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "2-digit",
    day: "2-digit"
}).format(dateObject);

const dayName = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    weekday: "long"
}).format(dateObject);
            const rainChance = daily.precipitation_probability_max[index];
            const day = document.createElement("div");
            day.className = "weekly-day";
            day.innerHTML = `
    <div class="weekly-day-date">${monthDay}</div>
    <div class="weekly-day-name">${index === 0 ? "今日 · " : ""}${dayName}</div>
    <div class="weekly-day-icon">
        <i data-lucide="${dayWeather[1]}"></i>
    </div>
    <div class="weekly-day-max">
        ${Math.round(daily.temperature_2m_max[index])}°
    </div>
    <div class="weekly-day-min">
        ${Math.round(daily.temperature_2m_min[index])}°
    </div>
    <div class="weekly-day-rain">
        ${rainChance == null ? "--" : rainChance + "%"}
    </div>
`;
            weeklyList.appendChild(day);
        });
        lucide.createIcons();
    } catch (error) {
        description.textContent = "天気情報を取得できませんでした";
        feels.textContent = "";
        humidity.textContent = "";
        wind.textContent = "";
        weeklyList.innerHTML = '<div class="weekly-loading">天気予報を取得できませんでした</div>';
        console.error("Weather error:", error);
    }
}
loadOsakaWeather();
setInterval(loadOsakaWeather, 30 * 60 * 1000);

/* 初始化所有 Lucide 圖示 */
lucide.createIcons();

for (const action of [previousTrack, togglePlay, nextTrack]) {
    document.querySelector('[data-player="' + action.name + '"]').addEventListener('click', action);
}
function closeAbout() {
    const modal = document.getElementById("aboutModal");
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
}
document.querySelectorAll("[data-about-close]").forEach(b => b.addEventListener("click", closeAbout));
document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !document.getElementById("aboutModal").hidden) closeAbout();
});
