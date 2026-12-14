// 此處載入首頁各區塊。內容與樣式分別放在各自的資料夾。
import "../navigation/navigation.js";
import "../player/player.js";
import "../weather/weather.js";
import "../about/about.js";
import "../login/login.js";

window.lucide?.createIcons();
document.querySelectorAll("[data-close]").forEach((button) => {
  button.onclick = () => button.closest("dialog").close();
});
