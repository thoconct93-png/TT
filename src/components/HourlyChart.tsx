import { useState } from 'react';
import type { HourlyPoint, TemperatureUnit } from '../types/weather';
import { convertTemp, formatTemp, getWeatherDescription } from '../utils/weatherFormat';
import { WeatherIcon } from './WeatherIcon';

interface HourlyChartProps {
  hourly: HourlyPoint[];
  unit: TemperatureUnit;
}

export function HourlyChart({ hourly, unit }: HourlyChartProps) {
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  if (hourly.length === 0) return null;

  const data = hourly.slice(0, 24);
  const safeIdx = Math.min(selectedIdx, data.length - 1);
  const activePoint = data[safeIdx];

  const temps = data.map((p) => convertTemp(p.temperatureC, unit));
  const minVal = Math.floor(Math.min(...temps)) - 1;
  const maxVal = Math.ceil(Math.max(...temps)) + 1;
  const range = Math.max(1, maxVal - minVal);

  const svgWidth = 760;
  const svgHeight = 200;
  const padLeft = 28;
  const padRight = 28;
  const padTop = 28;
  const padBottom = 38;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const coords = data.map((point, idx) => {
    const x = padLeft + (idx / Math.max(1, data.length - 1)) * plotW;
    const tVal = convertTemp(point.temperatureC, unit);
    const y = padTop + (1 - (tVal - minVal) / range) * plotH;
    return { x, y, point };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Biểu đồ nhiệt độ 24 giờ tới
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-500">
            <span className="font-medium text-slate-900 tabular-nums">{activePoint.hourLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-sky-700 tabular-nums">
              {formatTemp(activePoint.temperatureC, unit)}
            </span>
            <span aria-hidden="true">·</span>
            <span>{getWeatherDescription(activePoint.weatherCode)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Mưa {activePoint.precipitationProbability}%</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Gió {Math.round(activePoint.windSpeedKmh)} km/h</span>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full bg-sky-700" />
            Nhiệt độ (°{unit})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-200" />
            Xác suất mưa
          </span>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto pb-1">
        <div className="min-w-[640px]">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full"
            role="img"
            aria-label="Biểu đồ nhiệt độ và xác suất mưa 24 giờ tới"
          >
            <defs>
              <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0369A1" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#0369A1" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal baseline grid */}
            {[0, 0.5, 1].map((step) => {
              const y = padTop + step * plotH;
              return (
                <line
                  key={step}
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                  strokeDasharray={step === 1 ? undefined : '4 4'}
                />
              );
            })}

            {/* Precipitation bars */}
            {coords.map(({ x, point }, idx) => {
              const barH = (point.precipitationProbability / 100) * (plotH * 0.45);
              if (barH < 2) return null;
              return (
                <rect
                  key={`rain-${idx}`}
                  x={x - 5}
                  y={padTop + plotH - barH}
                  width={10}
                  height={barH}
                  rx={2}
                  fill="#BAE6FD"
                  opacity={idx === safeIdx ? 1 : 0.65}
                />
              );
            })}

            {/* Area & line */}
            <path d={areaPath} fill="url(#tempAreaGrad)" />
            <path
              d={linePath}
              fill="none"
              stroke="#0369A1"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Interactive nodes & sparse labels */}
            {coords.map(({ x, y, point }, idx) => {
              const isSelected = idx === safeIdx;
              const showLabel = idx % 3 === 0 || isSelected;
              return (
                <g
                  key={point.isoTime}
                  className="cursor-pointer"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => setSelectedIdx(idx)}
                >
                  <rect
                    x={x - plotW / data.length / 2}
                    y={0}
                    width={plotW / data.length}
                    height={svgHeight}
                    fill="transparent"
                  />
                  {isSelected && (
                    <line
                      x1={x}
                      y1={padTop}
                      x2={x}
                      y2={padTop + plotH}
                      stroke="#0369A1"
                      strokeOpacity="0.25"
                      strokeWidth="1"
                    />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 5 : 2.5}
                    fill={isSelected ? '#0369A1' : '#FFFFFF'}
                    stroke="#0369A1"
                    strokeWidth={isSelected ? 2.5 : 1.5}
                  />
                  {showLabel && (
                    <>
                      <text
                        x={x}
                        y={y - 10}
                        textAnchor="middle"
                        className="fill-slate-800 text-[11px] font-semibold tabular-nums"
                      >
                        {formatTemp(point.temperatureC, unit, false)}
                      </text>
                      <text
                        x={x}
                        y={svgHeight - 10}
                        textAnchor="middle"
                        className={`text-[11px] tabular-nums ${
                          isSelected ? 'fill-sky-700 font-semibold' : 'fill-slate-500'
                        }`}
                      >
                        {point.hourLabel}
                      </text>
                    </>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Scrollable compact hourly selector strip */}
      <div className="mt-3 flex gap-2 overflow-x-auto border-t border-slate-100 pt-4">
        {data.slice(0, 12).map((item, idx) => {
          const active = idx === safeIdx;
          return (
            <button
              key={item.isoTime}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`flex min-w-[68px] shrink-0 flex-col items-center gap-1.5 rounded-xl px-2.5 py-2.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                active
                  ? 'bg-sky-700 text-white'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className={`text-[11px] tabular-nums ${active ? 'text-sky-100' : 'text-slate-500'}`}>
                {item.hourLabel}
              </span>
              <WeatherIcon
                code={item.weatherCode}
                isDay={item.isDay}
                className={`h-4 w-4 ${active ? 'text-white' : 'text-sky-700'}`}
              />
              <span className="text-sm font-semibold tabular-nums">
                {formatTemp(item.temperatureC, unit, false)}
              </span>
              <span className={`text-[11px] tabular-nums ${active ? 'text-sky-100' : 'text-slate-500'}`}>
                {item.precipitationProbability}%
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
