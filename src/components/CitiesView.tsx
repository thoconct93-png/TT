import { useEffect, useState } from 'react';
import { MapPin, Plus, Search, Trash2 } from 'lucide-react';
import { fetchWeatherForecast, searchCities } from '../services/weatherApi';
import type {
  CityLocation,
  GeocodingResult,
  TemperatureUnit,
  WeatherForecast,
} from '../types/weather';
import { formatTemp, getWeatherDescription } from '../utils/weatherFormat';
import { WeatherIcon } from './WeatherIcon';

interface CitiesViewProps {
  cities: CityLocation[];
  selectedCity: CityLocation;
  unit: TemperatureUnit;
  onSelectCity: (city: CityLocation) => void;
  onAddCity: (city: CityLocation) => void;
  onRemoveCity: (cityId: string) => void;
}

export function CitiesView({
  cities,
  selectedCity,
  unit,
  onSelectCity,
  onAddCity,
  onRemoveCity,
}: CitiesViewProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodingResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<Record<string, WeatherForecast>>({});

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const list = await searchCities(trimmed, controller.signal);
        setResults(list);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSearchError('Không tìm được thành phố lúc này. Vui lòng thử lại.');
        }
      } finally {
        setSearching(false);
      }
    }, 320);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const loadMissing = async () => {
      const pending = cities.filter((c) => !snapshots[c.id]);
      if (pending.length === 0) return;

      const entries = await Promise.allSettled(
        pending.map((city) => fetchWeatherForecast(city, controller.signal))
      );

      if (!active) return;
      setSnapshots((prev) => {
        const next = { ...prev };
        entries.forEach((res) => {
          if (res.status === 'fulfilled') {
            next[res.value.city.id] = res.value;
          }
        });
        return next;
      });
    };

    void loadMissing();
    return () => {
      active = false;
      controller.abort();
    };
  }, [cities, snapshots]);

  const handleAddResult = (item: GeocodingResult) => {
    const newCity: CityLocation = {
      id: `geo-${item.id}`,
      name: item.name,
      region: item.admin1 || 'Khu vực',
      country: item.country || item.country_code || '',
      latitude: item.latitude,
      longitude: item.longitude,
    };
    onAddCity(newCity);
    setQuery('');
    setResults([]);
  };

  return (
    <div className="space-y-6">
      {/* Search box */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
        <div className="max-w-xl">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Quản lý thành phố theo dõi
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Tìm kiếm bất kỳ địa phương nào tại Việt Nam hoặc trên thế giới bằng dữ liệu Open-Meteo.
          </p>

          <div className="relative mt-4">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập tên thành phố (ví dụ: Quy Nhơn, Sa Pa, Tokyo)..."
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
          </div>

          {searching && (
            <p className="mt-3 text-xs text-slate-500">Đang tìm kiếm địa điểm...</p>
          )}
          {searchError && <p className="mt-3 text-xs text-red-600">{searchError}</p>}

          {results.length > 0 && (
            <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {results.map((item) => {
                const exists = cities.some((c) => c.id === `geo-${item.id}`);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {[item.admin1, item.country].filter(Boolean).join(' · ')}
                        {' · '}
                        <span className="tabular-nums">
                          {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={exists}
                      onClick={() => handleAddResult(item)}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-sky-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-sky-800 disabled:bg-slate-200 disabled:text-slate-500"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {exists ? 'Đã thêm' : 'Thêm'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Saved cities grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cities.map((city) => {
          const snap = snapshots[city.id];
          const isSelected = city.id === selectedCity.id;
          return (
            <div
              key={city.id}
              className={`group flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                isSelected
                  ? 'border-sky-700 bg-sky-50/40'
                  : 'border-slate-200/80 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectCity(city)}
                  className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-lg"
                >
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-sky-700" />
                    <span className="truncate">{city.region}</span>
                  </div>
                  <h2 className="mt-1 truncate text-lg font-semibold text-slate-900">
                    {city.name}
                  </h2>
                </button>

                {cities.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveCity(city.id)}
                    aria-label={`Xóa ${city.name}`}
                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => onSelectCity(city)}
                className="mt-5 flex items-end justify-between text-left"
              >
                {snap ? (
                  <>
                    <div>
                      <div className="flex items-center gap-2 text-sm text-slate-700">
                        <WeatherIcon
                          code={snap.current.weatherCode}
                          isDay={snap.current.isDay}
                          className="h-5 w-5 text-sky-700"
                        />
                        <span>{getWeatherDescription(snap.current.weatherCode)}</span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                        Ẩm {snap.current.humidityPercent}% · Gió{' '}
                        {Math.round(snap.current.windSpeedKmh)} km/h
                      </p>
                    </div>
                    <span className="text-3xl font-semibold text-slate-900 tabular-nums">
                      {formatTemp(snap.current.temperatureC, unit)}
                    </span>
                  </>
                ) : (
                  <div className="h-10 w-full animate-pulse rounded-lg bg-slate-100" />
                )}
              </button>
            </div>
          );
        })}
      </section>
    </div>
  );
}
