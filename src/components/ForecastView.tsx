import {
  Droplets,
  Eye,
  Gauge,
  LocateFixed,
  RefreshCw,
  Sun,
  Sunrise,
  Sunset,
  Wind,
} from 'lucide-react';
import type {
  CityLocation,
  TemperatureUnit,
  WeatherForecast,
  WorkspaceTab,
} from '../types/weather';
import {
  formatTemp,
  getUvLabel,
  getWeatherBackdrop,
  getWeatherDescription,
  getWindDirectionLabel,
} from '../utils/weatherFormat';
import { AndroidPreviewCard } from './AndroidPreviewCard';
import { HourlyChart } from './HourlyChart';
import { WeatherIcon } from './WeatherIcon';

interface ForecastViewProps {
  forecast: WeatherForecast | null;
  cities: CityLocation[];
  selectedCity: CityLocation;
  unit: TemperatureUnit;
  loading: boolean;
  locating: boolean;
  error: string | null;
  onSelectCity: (city: CityLocation) => void;
  onToggleUnit: () => void;
  onRefresh: () => void;
  onUseCurrentLocation: () => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

export function ForecastView({
  forecast,
  cities,
  selectedCity,
  unit,
  loading,
  locating,
  error,
  onSelectCity,
  onToggleUnit,
  onRefresh,
  onUseCurrentLocation,
  onNavigateTab,
}: ForecastViewProps) {
  const backdropUrl = forecast
    ? getWeatherBackdrop(forecast.current.weatherCode, forecast.current.isDay)
    : getWeatherBackdrop(1, true);

  const today = forecast?.daily[0];
  const weekMin = forecast ? Math.min(...forecast.daily.map((d) => d.minTempC)) : 0;
  const weekMax = forecast ? Math.max(...forecast.daily.map((d) => d.maxTempC)) : 40;
  const weekRange = Math.max(1, weekMax - weekMin);

  return (
    <div className="space-y-6">
      {/* Atmospheric Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-slate-900">
        <img
          src={backdropUrl}
          alt={`Khung cảnh thời tiết tại ${selectedCity.name}`}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/35"
        />

        <div className="relative z-10 flex min-h-[280px] flex-col justify-between p-5 sm:min-h-[310px] sm:p-8">
          {/* Top toolbar inside hero */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <label htmlFor="city-select" className="sr-only">
                Chọn thành phố
              </label>
              <select
                id="city-select"
                value={selectedCity.id}
                onChange={(e) => {
                  const found = cities.find((c) => c.id === e.target.value);
                  if (found) onSelectCity(found);
                }}
                className="min-h-[40px] max-w-[240px] rounded-xl bg-slate-950/55 px-3.5 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-slate-950/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                {cities.map((city) => (
                  <option key={city.id} value={city.id} className="bg-slate-900 text-white">
                    {city.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={onUseCurrentLocation}
                disabled={locating}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-950/55 px-3.5 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-slate-950/75 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <LocateFixed className="h-3.5 w-3.5" />
                {locating ? 'Đang định vị...' : 'Vị trí của tôi'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-xl bg-slate-950/55 p-1 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => {
                    if (unit !== 'C') onToggleUnit();
                  }}
                  className={`min-h-[32px] whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                    unit === 'C' ? 'bg-white text-slate-900' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  °C
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (unit !== 'F') onToggleUnit();
                  }}
                  className={`min-h-[32px] whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                    unit === 'F' ? 'bg-white text-slate-900' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  °F
                </button>
              </div>

              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                aria-label="Làm mới dữ liệu thời tiết"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-slate-950/55 text-white backdrop-blur-md transition-colors hover:bg-slate-950/75 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Primary weather readout */}
          <div className="mt-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium text-sky-100/90">
                {selectedCity.region} · {selectedCity.country}
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {selectedCity.name}
              </h1>

              {forecast ? (
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-100">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <WeatherIcon
                      code={forecast.current.weatherCode}
                      isDay={forecast.current.isDay}
                      className="h-4 w-4 text-sky-200"
                    />
                    {getWeatherDescription(forecast.current.weatherCode)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Cảm giác {formatTemp(forecast.current.apparentTempC, unit)}
                  </span>
                  {today && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Cao {formatTemp(today.maxTempC, unit)} / Thấp{' '}
                        {formatTemp(today.minTempC, unit)}
                      </span>
                    </>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-200">
                  Đang tải dữ liệu khí tượng từ Open-Meteo...
                </p>
              )}
            </div>

            {forecast && (
              <div className="flex items-end gap-5 text-white">
                <div className="text-6xl font-semibold leading-none tracking-tight tabular-nums sm:text-7xl">
                  {formatTemp(forecast.current.temperatureC, unit)}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {/* Main 2-column balanced workspace */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Atmospheric Metrics Strip */}
          {forecast && (
            <section className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Droplets className="h-4 w-4 text-sky-700" strokeWidth={1.75} />
                  Độ ẩm
                </div>
                <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
                  {forecast.current.humidityPercent}%
                </p>
                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  Độ phủ mây {forecast.current.cloudCoverPercent}%
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Wind className="h-4 w-4 text-sky-700" strokeWidth={1.75} />
                  Gió
                </div>
                <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
                  {Math.round(forecast.current.windSpeedKmh)} km/h
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Hướng {getWindDirectionLabel(forecast.current.windDirectionDeg)}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Sun className="h-4 w-4 text-sky-700" strokeWidth={1.75} />
                  Chỉ số UV
                </div>
                <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
                  {forecast.current.uvIndex.toFixed(1)}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Mức {getUvLabel(forecast.current.uvIndex)}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Gauge className="h-4 w-4 text-sky-700" strokeWidth={1.75} />
                  Áp suất
                </div>
                <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
                  {Math.round(forecast.current.pressureHpa)} hPa
                </p>
                <p className="mt-0.5 text-xs text-slate-500">Mực nước biển</p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Eye className="h-4 w-4 text-sky-700" strokeWidth={1.75} />
                  Tầm nhìn
                </div>
                <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
                  {forecast.current.visibilityKm.toFixed(1)} km
                </p>
                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  Lượng mưa {forecast.current.precipitationMm.toFixed(1)} mm
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Sunrise className="h-4 w-4 text-sky-700" strokeWidth={1.75} />
                  Mặt trời
                </div>
                <p className="mt-2 text-lg font-semibold text-slate-900 tabular-nums">
                  {today?.sunrise ?? '--:--'}
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 tabular-nums">
                  <Sunset className="h-3.5 w-3.5" />
                  Lặn lúc {today?.sunset ?? '--:--'}
                </p>
              </div>
            </section>
          )}

          {/* Hourly SVG chart */}
          {forecast && <HourlyChart hourly={forecast.hourly} unit={unit} />}

          {/* 7-day Forecast Table */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-4 pb-4">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                Dự báo 7 ngày tới
              </h2>
              {forecast && (
                <span className="text-xs text-slate-500 tabular-nums">
                  Múi giờ {forecast.timezone}
                </span>
              )}
            </div>

            {forecast ? (
              <div className="divide-y divide-slate-100">
                {forecast.daily.map((day) => {
                  const leftPct = ((day.minTempC - weekMin) / weekRange) * 100;
                  const widthPct = Math.max(
                    8,
                    ((day.maxTempC - day.minTempC) / weekRange) * 100
                  );
                  return (
                    <div
                      key={day.isoDate}
                      className="grid grid-cols-[105px_1fr_auto] items-center gap-4 py-3.5 sm:grid-cols-[130px_140px_70px_1fr_auto]"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900">{day.dayLabel}</p>
                        <p className="text-xs text-slate-500 tabular-nums">{day.dateShort}</p>
                      </div>

                      <div className="hidden items-center gap-2 text-sm text-slate-600 sm:flex">
                        <WeatherIcon
                          code={day.weatherCode}
                          className="h-4 w-4 shrink-0 text-sky-700"
                        />
                        <span className="truncate">{getWeatherDescription(day.weatherCode)}</span>
                      </div>

                      <div className="hidden text-right text-xs font-medium text-sky-700 tabular-nums sm:block">
                        {day.precipitationProbability}% mưa
                      </div>

                      {/* Range bar */}
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 text-right text-xs font-medium text-slate-500 tabular-nums">
                          {formatTemp(day.minTempC, unit, false)}
                        </span>
                        <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="absolute top-0 h-full rounded-full bg-gradient-to-r from-sky-400 to-sky-700"
                            style={{
                              left: `${leftPct}%`,
                              width: `${widthPct}%`,
                            }}
                          />
                        </div>
                        <span className="w-8 text-xs font-semibold text-slate-900 tabular-nums">
                          {formatTemp(day.maxTempC, unit, false)}
                        </span>
                      </div>

                      <div className="text-right text-xs text-slate-500 tabular-nums sm:hidden">
                        {day.precipitationProbability}%
                      </div>
                      <div className="hidden text-right text-xs text-slate-500 tabular-nums sm:block">
                        {day.precipitationSumMm.toFixed(1)} mm
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3 py-2">
                {Array.from({ length: 7 }).map((_, idx) => (
                  <div key={idx} className="h-10 animate-pulse rounded-lg bg-slate-100" />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right column: Android Live Preview */}
        <div className="lg:col-span-4 lg:sticky lg:top-20">
          <AndroidPreviewCard
            forecast={forecast}
            unit={unit}
            loading={loading}
            onRefresh={onRefresh}
            onToggleUnit={onToggleUnit}
            onNavigateTab={onNavigateTab}
          />
        </div>
      </div>
    </div>
  );
}
