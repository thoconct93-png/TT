import type { CityLocation, TemperatureUnit } from '../types/weather';

export const DEFAULT_VIETNAM_CITIES: CityLocation[] = [
  {
    id: 'hcmc',
    name: 'TP. Hồ Chí Minh',
    region: 'Miền Nam',
    country: 'Việt Nam',
    latitude: 10.8231,
    longitude: 106.6297,
  },
  {
    id: 'hanoi',
    name: 'Hà Nội',
    region: 'Miền Bắc',
    country: 'Việt Nam',
    latitude: 21.0285,
    longitude: 105.8542,
  },
  {
    id: 'danang',
    name: 'Đà Nẵng',
    region: 'Miền Trung',
    country: 'Việt Nam',
    latitude: 16.0544,
    longitude: 108.2022,
  },
  {
    id: 'cantho',
    name: 'Cần Thơ',
    region: 'Đồng bằng sông Cửu Long',
    country: 'Việt Nam',
    latitude: 10.0452,
    longitude: 105.7469,
  },
  {
    id: 'dalat',
    name: 'Đà Lạt',
    region: 'Tây Nguyên',
    country: 'Việt Nam',
    latitude: 11.9404,
    longitude: 108.4583,
  },
  {
    id: 'haiphong',
    name: 'Hải Phòng',
    region: 'Miền Bắc',
    country: 'Việt Nam',
    latitude: 20.8449,
    longitude: 106.6881,
  },
  {
    id: 'hue',
    name: 'Huế',
    region: 'Miền Trung',
    country: 'Việt Nam',
    latitude: 16.4637,
    longitude: 107.5909,
  },
  {
    id: 'nhatrang',
    name: 'Nha Trang',
    region: 'Miền Trung',
    country: 'Việt Nam',
    latitude: 12.2388,
    longitude: 109.1967,
  },
];

export const WEATHER_IMAGES = {
  clear: '/src/assets/images/weather_clear_sky_1798356219899.jpg',
  rain: '/src/assets/images/weather_rain_city_1798356220160.jpg',
  cloudy: '/src/assets/images/weather_cloudy_highlands_1798356221447.jpg',
  night: '/src/assets/images/weather_night_sky_1798356220543.jpg',
  appIcon: '/src/assets/images/app_launcher_icon_1798356222575.jpg',
} as const;

export function convertTemp(tempC: number, unit: TemperatureUnit): number {
  return unit === 'F' ? tempC * (9 / 5) + 32 : tempC;
}

export function formatTemp(tempC: number, unit: TemperatureUnit, withUnit = true): string {
  const val = Math.round(convertTemp(tempC, unit));
  return withUnit ? `${val}°${unit}` : `${val}°`;
}

export function getWeatherDescription(code: number): string {
  switch (code) {
    case 0:
      return 'Trời quang đãng';
    case 1:
      return 'Nắng nhẹ, ít mây';
    case 2:
      return 'Mây rải rác';
    case 3:
      return 'Trời nhiều mây';
    case 45:
    case 48:
      return 'Có sương mù';
    case 51:
    case 53:
      return 'Mưa phùn nhẹ';
    case 55:
      return 'Mưa phùn dày';
    case 56:
    case 57:
      return 'Mưa phùn lạnh';
    case 61:
      return 'Mưa nhỏ';
    case 63:
      return 'Mưa vừa';
    case 65:
      return 'Mưa to';
    case 66:
    case 67:
      return 'Mưa đá nhẹ';
    case 71:
    case 73:
    case 75:
    case 77:
      return 'Có tuyết';
    case 80:
      return 'Mưa rào nhẹ';
    case 81:
      return 'Mưa rào vừa';
    case 82:
      return 'Mưa rào lớn';
    case 95:
      return 'Có giông bão';
    case 96:
    case 99:
      return 'Giông mạnh kèm mưa đá';
    default:
      return 'Thời tiết biến đổi';
  }
}

export function getWeatherBackdrop(code: number, isDay: boolean): string {
  if (!isDay) {
    return WEATHER_IMAGES.night;
  }
  if (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    code >= 95
  ) {
    return WEATHER_IMAGES.rain;
  }
  if (code === 3 || code === 45 || code === 48) {
    return WEATHER_IMAGES.cloudy;
  }
  return WEATHER_IMAGES.clear;
}

export function getWeatherKind(code: number): 'clear' | 'partly' | 'cloudy' | 'fog' | 'rain' | 'storm' {
  if (code === 0) return 'clear';
  if (code === 1 || code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 95) return 'storm';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  return 'partly';
}

export function getWindDirectionLabel(deg: number): string {
  const dirs = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'];
  const idx = Math.round(((deg % 360) + 360) % 360 / 45) % 8;
  return dirs[idx];
}

export function getUvLabel(uv: number): string {
  if (uv < 3) return 'Thấp';
  if (uv < 6) return 'Trung bình';
  if (uv < 8) return 'Cao';
  if (uv < 11) return 'Rất cao';
  return 'Nguy hiểm';
}

export function formatClockTime(isoString: string): string {
  const timePart = isoString.includes('T') ? isoString.split('T')[1] : isoString;
  return timePart.slice(0, 5);
}

export function formatVietnameseDay(isoDate: string, index: number): { dayLabel: string; dateShort: string } {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dateObj = new Date(Date.UTC(y, m - 1, d));
  const weekdays = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const dayLabel = index === 0 ? 'Hôm nay' : weekdays[dateObj.getUTCDay()];
  const dateShort = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
  return { dayLabel, dateShort };
}
