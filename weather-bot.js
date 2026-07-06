const {
  TELEGRAM_BOT_TOKEN,
  TELEGRAM_CHAT_ID,
  LATITUDE = "1.3521",
  LONGITUDE = "103.8198",
  LOCATION_NAME = "Singapore",
  TIMEZONE = "Asia/Singapore",
} = process.env;

function requireEnv(name, value) {
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
}

function weatherCodeToText(code) {
  const map = {
    0: "晴朗",
    1: "大致晴朗",
    2: "局部多云",
    3: "阴天",
    45: "有雾",
    48: "雾凇",
    51: "小毛毛雨",
    53: "中等毛毛雨",
    55: "较大毛毛雨",
    61: "小雨",
    63: "中雨",
    65: "大雨",
    80: "小阵雨",
    81: "中等阵雨",
    82: "强阵雨",
    95: "雷暴",
    96: "雷暴伴小冰雹",
    99: "雷暴伴大冰雹",
  };

  return map[code] || `天气代码 ${code}`;
}

async function getWeather() {
  const params = new URLSearchParams({
    latitude: LATITUDE,
    longitude: LONGITUDE,
    timezone: TIMEZONE,
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m",
    daily:
      "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    forecast_days: "1",
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Open-Meteo API failed: ${response.status}`);
  }

  return response.json();
}

function formatWeatherMessage(data) {
  const current = data.current;
  const daily = data.daily;

  const now = new Date().toLocaleString("zh-SG", {
    timeZone: TIMEZONE,
    hour12: false,
  });

  return [
    "🌤 每日天气提醒",
    "",
    `地点：${LOCATION_NAME}`,
    `天气：${weatherCodeToText(current.weather_code)}`,
    `当前温度：${current.temperature_2m}°C`,
    `体感温度：${current.apparent_temperature}°C`,
    `湿度：${current.relative_humidity_2m}%`,
    `降雨量：${current.precipitation} mm`,
    `风速：${current.wind_speed_10m} km/h`,
    "",
    `今日最高：${daily.temperature_2m_max[0]}°C`,
    `今日最低：${daily.temperature_2m_min[0]}°C`,
    `最大降雨概率：${daily.precipitation_probability_max[0]}%`,
    "",
    `时间：${now}`,
  ].join("\n");
}

async function sendTelegramMessage(text) {
  const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      chat_id: TELEGRAM_CHAT_ID,
      text,
    }),
  });

  const result = await response.json();

  if (!response.ok || !result.ok) {
    throw new Error(`Telegram API failed: ${JSON.stringify(result)}`);
  }

  return result;
}

async function main() {
  requireEnv("TELEGRAM_BOT_TOKEN", TELEGRAM_BOT_TOKEN);
  requireEnv("TELEGRAM_CHAT_ID", TELEGRAM_CHAT_ID);

  const weather = await getWeather();
  const message = formatWeatherMessage(weather);

  await sendTelegramMessage(message);

  console.log("Weather message sent successfully.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});