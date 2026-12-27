import { Code2, RefreshCw, Smartphone } from 'lucide-react';
import type { TemperatureUnit, WeatherForecast, WorkspaceTab } from '../types/weather';
import {
  WEATHER_IMAGES,
  formatTemp,
  getWeatherDescription,
} from '../utils/weatherFormat';
import { WeatherIcon } from './WeatherIcon';

interface AndroidPreviewCardProps {
  forecast: WeatherForecast | null;
  unit: TemperatureUnit;
  loading: boolean;
  onRefresh: () => void;
  onToggleUnit: () => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

export function AndroidPreviewCard({
  forecast,
  unit,
  loading,
  onRefresh,
  onToggleUnit,
  onNavigateTab,
}: AndroidPreviewCardProps) {
  return (
    <aside className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5">
      <div className="flex items-center justify-between gap-2 pb-4">
        <div className="flex items-center gap-2.5">
          <img
            src={WEATHER_IMAGES.appIcon}
            alt="Biểu tượng ứng dụng Thời Tiết Việt trên Android"
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-xl object-cover"
          />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Xem trước Android</h2>
            <p className="text-xs text-slate-500">MainActivity · Material 3</p>
          </div>
        </div>
        <Smartphone className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
      </div>

      {/* Android viewport frame */}
      <div className="mx-auto flex w-full max-w-[310px] flex-1 flex-col overflow-hidden rounded-[26px] border-[6px] border-slate-900 bg-[#F5F7FA]">
        {/* Status bar */}
        <div className="flex items-center justify-between bg-sky-700 px-4 pt-2 pb-1 text-[10px] font-medium text-sky-100 tabular-nums">
          <span>09:41</span>
          <span>5G · 100%</span>
        </div>

        {/* App bar */}
        <div className="flex items-center justify-between bg-sky-700 px-3.5 py-2 text-white">
          <span className="truncate text-xs font-semibold">
            {forecast ? forecast.city.name : 'Thời Tiết Việt'}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleUnit}
              className="rounded-md bg-white/15 px-2 py-1 text-[10px] font-medium hover:bg-white/25"
              title="Đổi đơn vị nhiệt độ"
            >
              °{unit}
            </button>
            <button
              type="button"
              onClick={onRefresh}
              className="rounded-md bg-white/15 p-1 hover:bg-white/25"
              aria-label="Làm mới dữ liệu trong bản xem trước Android"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Hero weather card inside Android */}
        <div className="bg-sky-700 px-4 pt-2 pb-5 text-white">
          {forecast ? (
            <>
              <div className="flex items-center justify-between">
                <span className="text-4xl font-semibold tracking-tight tabular-nums">
                  {formatTemp(forecast.current.temperatureC, unit)}
                </span>
                <WeatherIcon
                  code={forecast.current.weatherCode}
                  isDay={forecast.current.isDay}
                  className="h-9 w-9 text-sky-100"
                />
              </div>
              <p className="mt-1 text-xs font-medium text-sky-50">
                {getWeatherDescription(forecast.current.weatherCode)}
              </p>
              <p className="mt-2 text-[11px] text-sky-100/90 tabular-nums">
                Ẩm {forecast.current.humidityPercent}% · Gió{' '}
                {Math.round(forecast.current.windSpeedKmh)} km/h ·{' '}
                {Math.round(forecast.current.pressureHpa)} hPa
              </p>
            </>
          ) : (
            <div className="space-y-2 py-3">
              <div className="h-8 w-24 animate-pulse rounded bg-white/20" />
              <div className="h-3 w-32 animate-pulse rounded bg-white/15" />
            </div>
          )}
        </div>

        {/* Mini hourly & daily lists */}
        <div className="flex-1 space-y-3 p-3">
          <div>
            <p className="px-1 text-[11px] font-semibold text-slate-700">12 giờ tới</p>
            <div className="mt-1.5 flex gap-1.5 overflow-x-auto pb-1">
              {(forecast?.hourly.slice(0, 6) ?? []).map((h) => (
                <div
                  key={h.isoTime}
                  className="flex min-w-[46px] shrink-0 flex-col items-center gap-1 rounded-lg bg-white px-1.5 py-2 text-center"
                >
                  <span className="text-[10px] text-slate-500 tabular-nums">
                    {h.hourLabel === 'Bây giờ' ? 'Nay' : h.hourLabel.slice(0, 2) + 'h'}
                  </span>
                  <WeatherIcon
                    code={h.weatherCode}
                    isDay={h.isDay}
                    className="h-3.5 w-3.5 text-sky-700"
                  />
                  <span className="text-[11px] font-semibold text-slate-900 tabular-nums">
                    {formatTemp(h.temperatureC, unit, false)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="px-1 text-[11px] font-semibold text-slate-700">7 ngày tới</p>
            <div className="mt-1.5 divide-y divide-slate-100 rounded-xl bg-white px-2.5">
              {(forecast?.daily.slice(0, 5) ?? []).map((d) => (
                <div
                  key={d.isoDate}
                  className="flex items-center justify-between py-2 text-[11px]"
                >
                  <span className="w-16 font-medium text-slate-800">{d.dayLabel}</span>
                  <div className="flex items-center gap-1 text-slate-500 tabular-nums">
                    <WeatherIcon code={d.weatherCode} className="h-3.5 w-3.5 text-sky-700" />
                    <span>{d.precipitationProbability}%</span>
                  </div>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatTemp(d.minTempC, unit, false)} /{' '}
                    {formatTemp(d.maxTempC, unit, false)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Gesture pill */}
        <div className="flex justify-center pb-2 pt-1">
          <div className="h-1 w-20 rounded-full bg-slate-300" />
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => onNavigateTab('android')}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
        >
          <Code2 className="h-4 w-4 text-sky-700" />
          Xem mã nguồn Kotlin Android
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('actions')}
          className="inline-flex w-full items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
        >
          Cấu hình GitHub Actions (Linux + Theos)
        </button>
      </div>
    </aside>
  );
}
