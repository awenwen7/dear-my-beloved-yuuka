/* 音樂播放器 */
const audio = document.getElementById("audio-player");
const progressBar = document.getElementById("progress-bar");
const playButton = document.getElementById("play-button");
const vinylRecord = document.getElementById("vinyl-record");
const albumCover = document.getElementById("album-cover");
const vinylLabel = document.getElementById("vinyl-label");

const tracks = [
  {
    title: "踊り子",
    artist: "Vaundy",
    src: "player/audio/踊り子.mp3",
    cover: "player/covers/odori-ko.webp",
  },
  {
    title: "金木犀の夜",
    artist: "きのこ帝国",
    src: "player/audio/金木犀の夜.mp3",
    cover: "player/covers/kinmokusei.webp",
  },
  {
    title: "21",
    artist: "Gracie Abrams",
    src: "player/audio/21.mp3",
    cover: "player/covers/21.webp",
  },
  { title: "her", artist: "JVKE", src: "player/audio/her.mp3", cover: "player/covers/her.webp" },
  {
    title: "梅雨",
    artist: "ゲシュタルト乙女",
    src: "player/audio/梅雨.mp3",
    cover: "player/covers/tsuyu.webp",
  },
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
    audio.play().catch((error) => console.log("無法播放音樂：", error));
  } else {
    audio.pause();
  }
}
function nextTrack() {
  currentTrack = (currentTrack + 1) % tracks.length;
  loadTrack();
  audio.play().catch((error) => console.log("無法播放音樂：", error));
}
function previousTrack() {
  currentTrack = (currentTrack - 1 + tracks.length) % tracks.length;
  loadTrack();
  audio.play().catch((error) => console.log("無法播放音樂：", error));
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
  document.getElementById("remaining-time").textContent =
    "-" + formatTime(Math.max(0, duration - currentTime));
  if (duration > 0) progressBar.value = currentTime;
});
progressBar.addEventListener("input", () => {
  if (Number.isFinite(audio.duration)) audio.currentTime = Number(progressBar.value);
});
loadTrack();

for (const action of [previousTrack, togglePlay, nextTrack]) {
  document.querySelector('[data-player="' + action.name + '"]').addEventListener("click", action);
}
