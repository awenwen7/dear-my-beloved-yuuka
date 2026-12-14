/* =====================================
   WEATHER DATE
===================================== */

function updateWeatherDate() {
  const now = new Date();

  const date = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(now);

  const weekdayJP = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    weekday: "long",
  }).format(now);

  const weekdayEN = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tokyo",
    weekday: "long",
  }).format(now);

  document.getElementById("weather-date").textContent = date;

  document.getElementById("weather-weekday").textContent = `${weekdayJP} · ${weekdayEN}`;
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

  const url =
    "https://api.open-meteo.com/v1/forecast" +
    "?latitude=34.6794&longitude=135.6009" +
    "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
    "&timezone=Asia%2FTokyo&forecast_days=7";

  function getWeatherInfo(code, isDay = 1) {
    const weatherTypes = {
      0: ["晴れ", isDay ? "sun" : "moon"],
      1: ["おおむね晴れ", isDay ? "sun" : "moon"],
      2: ["晴れ時々曇り", isDay ? "cloud-sun" : "cloud-moon"],
      3: ["曇り", "cloud"],
      45: ["霧", "cloud-fog"],
      48: ["霧", "cloud-fog"],
      51: ["弱い霧雨", "cloud-drizzle"],
      53: ["霧雨", "cloud-drizzle"],
      55: ["強い霧雨", "cloud-rain"],
      56: ["凍結性の霧雨", "cloud-drizzle"],
      57: ["強い凍結性の霧雨", "cloud-rain"],
      61: ["弱い雨", "cloud-rain"],
      63: ["雨", "cloud-rain"],
      65: ["強い雨", "cloud-rain"],
      66: ["凍結性の雨", "cloud-rain"],
      67: ["強い凍結性の雨", "cloud-rain"],
      71: ["弱い雪", "cloud-snow"],
      73: ["雪", "cloud-snow"],
      75: ["強い雪", "cloud-snow"],
      77: ["雪あられ", "cloud-snow"],
      80: ["にわか雨", "cloud-drizzle"],
      81: ["雨", "cloud-rain"],
      82: ["強いにわか雨", "cloud-rain"],
      85: ["にわか雪", "cloud-snow"],
      86: ["強いにわか雪", "cloud-snow"],
      95: ["雷雨", "cloud-lightning"],
      96: ["ひょうを伴う雷雨", "cloud-lightning"],
      99: ["強い雷雨", "cloud-lightning"],
    };
    return weatherTypes[code] || ["天気情報", "cloud"];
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
    range.textContent =
      "最高 " +
      Math.round(daily.temperature_2m_max[0]) +
      "° ／ 最低 " +
      Math.round(daily.temperature_2m_min[0]) +
      "°";
    updated.textContent =
      "最終更新 " +
      new Date().toLocaleTimeString("ja-JP", {
        timeZone: "Asia/Tokyo",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }) +
      "（日本時間）";

    weeklyList.innerHTML = "";
    daily.time.forEach((date, index) => {
      const dayWeather = getWeatherInfo(daily.weather_code[index]);
      const dateObject = new Date(date + "T00:00:00+09:00");

      const monthDay = new Intl.DateTimeFormat("ja-JP", {
        timeZone: "Asia/Tokyo",
        month: "2-digit",
        day: "2-digit",
      }).format(dateObject);

      const dayName = new Intl.DateTimeFormat("ja-JP", {
        timeZone: "Asia/Tokyo",
        weekday: "long",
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
