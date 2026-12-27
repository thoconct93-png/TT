import type { CityLocation, GeocodingResult, WeatherForecast } from '../types/weather';
import { formatClockTime, formatVietnameseDay } from '../utils/weatherFormat';

const FORECAST_ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';

export async function fetchWeatherForecast(city: CityLocation, signal?: AbortSignal): Promise<WeatherForecast> {
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'pressure_msl',
      'wind_speed_10m',
      'wind_direction_10m',
    ].join(','),
    hourly: [
      'temperature_2m',
      'apparent_temperature',
      'relative_humidity_2m',
      'precipitation_probability',
      'weather_code',
      'wind_speed_10m',
      'is_day',
      'visibility',
      'uv_index',
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'sunrise',
      'sunset',
      'uv_index_max',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max',
    ].join(','),
    timezone: 'auto',
    forecast_days: '7',
  });

  const response = await fetch(`${FORECAST_ENDPOINT}?${params.toString()}`, { signal });
  if (!response.ok) {
    throw new Error(`Không thể tải dự báo thời tiết (HTTP ${response.status}).`);
  }

  const data = await response.json();
  const currentTimeStr: string = data.current.time;
  const hourlyTimes: string[] = data.hourly.time;

  // Locate the current hour index in hourly arrays
  let startIdx = hourlyTimes.findIndex((t) => t.slice(0, 13) === currentTimeStr.slice(0, 13));
  if (startIdx < 0) startIdx = 0;

  const hourly = hourlyTimes.slice(startIdx, startIdx + 24).map((isoTime, offset) => {
    const idx = startIdx + offset;
    return {
      isoTime,
      hourLabel: offset === 0 ? 'Bây giờ' : formatClockTime(isoTime),
      temperatureC: Number(data.hourly.temperature_2m[idx] ?? 0),
      apparentTempC: Number(data.hourly.apparent_temperature[idx] ?? 0),
      precipitationProbability: Number(data.hourly.precipitation_probability[idx] ?? 0),
      humidityPercent: Number(data.hourly.relative_humidity_2m[idx] ?? 0),
      windSpeedKmh: Number(data.hourly.wind_speed_10m[idx] ?? 0),
      weatherCode: Number(data.hourly.weather_code[idx] ?? 0),
      isDay: Number(data.hourly.is_day[idx] ?? 1) === 1,
    };
  });

  const dailyTimes: string[] = data.daily.time;
  const daily = dailyTimes.map((isoDate, idx) => {
    const { dayLabel, dateShort } = formatVietnameseDay(isoDate, idx);
    return {
      isoDate,
      dayLabel,
      dateShort,
      minTempC: Number(data.daily.temperature_2m_min[idx] ?? 0),
      maxTempC: Number(data.daily.temperature_2m_max[idx] ?? 0),
      precipitationProbability: Number(data.daily.precipitation_probability_max[idx] ?? 0),
      precipitationSumMm: Number(data.daily.precipitation_sum[idx] ?? 0),
      uvIndexMax: Number(data.daily.uv_index_max[idx] ?? 0),
      windSpeedMaxKmh: Number(data.daily.wind_speed_10m_max[idx] ?? 0),
      sunrise: formatClockTime(String(data.daily.sunrise[idx] ?? '06:00')),
      sunset: formatClockTime(String(data.daily.sunset[idx] ?? '18:00')),
      weatherCode: Number(data.daily.weather_code[idx] ?? 0),
    };
  });

  const currentVisibilityMeters = Number(data.hourly.visibility?.[startIdx] ?? 10000);
  const currentUv = Number(data.hourly.uv_index?.[startIdx] ?? 0);

  return {
    city,
    timezone: String(data.timezone ?? 'Asia/Ho_Chi_Minh'),
    updatedAtIso: currentTimeStr,
    current: {
      temperatureC: Number(data.current.temperature_2m ?? 0),
      apparentTempC: Number(data.current.apparent_temperature ?? 0),
      humidityPercent: Number(data.current.relative_humidity_2m ?? 0),
      windSpeedKmh: Number(data.current.wind_speed_10m ?? 0),
      windDirectionDeg: Number(data.current.wind_direction_10m ?? 0),
      pressureHpa: Number(data.current.pressure_msl ?? 1013),
      cloudCoverPercent: Number(data.current.cloud_cover ?? 0),
      visibilityKm: Math.max(0.1, currentVisibilityMeters / 1000),
      uvIndex: currentUv,
      precipitationMm: Number(data.current.precipitation ?? 0),
      weatherCode: Number(data.current.weather_code ?? 0),
      isDay: Number(data.current.is_day ?? 1) === 1,
    },
    hourly,
    daily,
  };
}

export async function searchCities(query: string, signal?: AbortSignal): Promise<GeocodingResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const params = new URLSearchParams({
    name: trimmed,
    count: '8',
    language: 'vi',
    format: 'json',
  });
  const response = await fetch(`${GEOCODING_ENDPOINT}?${params.toString()}`, { signal });
  if (!response.ok) {
    throw new Error('Không thể tìm kiếm thành phố lúc này.');
  }
  const data = await response.json();
  return Array.isArray(data.results) ? data.results : [];
}
