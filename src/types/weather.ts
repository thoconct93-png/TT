export interface CityLocation {
  id: string;
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface HourlyPoint {
  isoTime: string;
  hourLabel: string;
  temperatureC: number;
  apparentTempC: number;
  precipitationProbability: number;
  humidityPercent: number;
  windSpeedKmh: number;
  weatherCode: number;
  isDay: boolean;
}

export interface DailyPoint {
  isoDate: string;
  dayLabel: string;
  dateShort: string;
  minTempC: number;
  maxTempC: number;
  precipitationProbability: number;
  precipitationSumMm: number;
  uvIndexMax: number;
  windSpeedMaxKmh: number;
  sunrise: string;
  sunset: string;
  weatherCode: number;
}

export interface WeatherForecast {
  city: CityLocation;
  timezone: string;
  updatedAtIso: string;
  current: {
    temperatureC: number;
    apparentTempC: number;
    humidityPercent: number;
    windSpeedKmh: number;
    windDirectionDeg: number;
    pressureHpa: number;
    cloudCoverPercent: number;
    visibilityKm: number;
    uvIndex: number;
    precipitationMm: number;
    weatherCode: number;
    isDay: boolean;
  };
  hourly: HourlyPoint[];
  daily: DailyPoint[];
}

export interface GeocodingResult {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  country_code?: string;
  latitude: number;
  longitude: number;
}

export type TemperatureUnit = 'C' | 'F';

export type WorkspaceTab = 'forecast' | 'cities' | 'android' | 'actions';

export interface ProjectFileItem {
  path: string;
  label: string;
  category: 'workflow' | 'build' | 'kotlin' | 'layout' | 'script';
  language: string;
  description: string;
  content: string;
}
