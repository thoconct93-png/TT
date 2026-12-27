import { useCallback, useEffect, useState } from 'react';
import {
  CloudSun,
  Code2,
  Download,
  GitBranch,
  MapPin,
} from 'lucide-react';
import { AndroidCodeView } from './components/AndroidCodeView';
import { CitiesView } from './components/CitiesView';
import { ForecastView } from './components/ForecastView';
import { GitHubActionsView } from './components/GitHubActionsView';
import { fetchWeatherForecast } from './services/weatherApi';
import type {
  CityLocation,
  TemperatureUnit,
  WeatherForecast,
  WorkspaceTab,
} from './types/weather';
import { DEFAULT_VIETNAM_CITIES } from './utils/weatherFormat';
import { downloadAndroidProjectZip } from './utils/zipExport';

const STORAGE_KEYS = {
  cities: 'thoitietviet_saved_cities_v1',
  selectedCityId: 'thoitietviet_selected_city_v1',
  unit: 'thoitietviet_unit_v1',
} as const;

const NAV_ITEMS: { id: WorkspaceTab; label: string }[] = [
  { id: 'forecast', label: 'Dự báo' },
  { id: 'cities', label: 'Thành phố' },
  { id: 'android', label: 'Mã Android' },
  { id: 'actions', label: 'GitHub Actions' },
];

function loadSavedCities(): CityLocation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.cities);
    if (!raw) return DEFAULT_VIETNAM_CITIES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Fallback to default cities
  }
  return DEFAULT_VIETNAM_CITIES;
}

function loadUnit(): TemperatureUnit {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.unit);
    return raw === 'F' ? 'F' : 'C';
  } catch {
    return 'C';
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('forecast');
  const [cities, setCities] = useState<CityLocation[]>(loadSavedCities);
  const [selectedCityId, setSelectedCityId] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.selectedCityId) || DEFAULT_VIETNAM_CITIES[0].id;
    } catch {
      return DEFAULT_VIETNAM_CITIES[0].id;
    }
  });
  const [unit, setUnit] = useState<TemperatureUnit>(loadUnit);
  const [forecast, setForecast] = useState<WeatherForecast | null>(null);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zipBusy, setZipBusy] = useState(false);

  const selectedCity =
    cities.find((c) => c.id === selectedCityId) ?? cities[0] ?? DEFAULT_VIETNAM_CITIES[0];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cities, JSON.stringify(cities));
    } catch {
      // Ignore storage quota issues
    }
  }, [cities]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.selectedCityId, selectedCity.id);
    } catch {
      // Ignore storage errors
    }
  }, [selectedCity.id]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.unit, unit);
    } catch {
      // Ignore storage errors
    }
  }, [unit]);

  const loadForecastForCity = useCallback(async (city: CityLocation, signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchWeatherForecast(city, signal);
      setForecast(data);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setError(
          err instanceof Error
            ? err.message
            : 'Không thể kết nối dịch vụ thời tiết Open-Meteo.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadForecastForCity(selectedCity, controller.signal);
    return () => controller.abort();
  }, [selectedCity, loadForecastForCity]);

  const handleToggleUnit = () => {
    setUnit((prev) => (prev === 'C' ? 'F' : 'C'));
  };

  const handleSelectCity = (city: CityLocation) => {
    setSelectedCityId(city.id);
    setActiveTab('forecast');
  };

  const handleAddCity = (city: CityLocation) => {
    setCities((prev) => (prev.some((c) => c.id === city.id) ? prev : [city, ...prev]));
    setSelectedCityId(city.id);
  };

  const handleRemoveCity = (cityId: string) => {
    setCities((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((c) => c.id !== cityId);
      if (selectedCityId === cityId) {
        setSelectedCityId(next[0].id);
      }
      return next;
    });
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Trình duyệt không hỗ trợ định vị vị trí.');
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const gpsCity: CityLocation = {
          id: 'gps-current',
          name: 'Vị trí hiện tại',
          region: 'Định vị GPS',
          country: `${position.coords.latitude.toFixed(2)}, ${position.coords.longitude.toFixed(2)}`,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setCities((prev) => {
          const withoutOldGps = prev.filter((c) => c.id !== 'gps-current');
          return [gpsCity, ...withoutOldGps];
        });
        setSelectedCityId(gpsCity.id);
        setLocating(false);
      },
      () => {
        setError('Không thể lấy vị trí hiện tại. Vui lòng cho phép quyền định vị.');
        setLocating(false);
      },
      { timeout: 10000 }
    );
  };

  const handleDownloadZip = async () => {
    setZipBusy(true);
    try {
      await downloadAndroidProjectZip();
    } catch {
      setError('Không tạo được tệp ZIP dự án. Vui lòng thử lại.');
    } finally {
      setZipBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900">
      {/* Top Bar: 3-zone contract */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('forecast')}
            className="shrink-0 whitespace-nowrap text-base font-semibold tracking-tight text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-md"
          >
            Thời Tiết Việt
          </button>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden items-center gap-7 md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`shrink-0 whitespace-nowrap border-b-2 py-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                    active
                      ? 'border-sky-700 text-sky-800'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={zipBusy}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-sky-800 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
            >
              <Download className="h-3.5 w-3.5" />
              {zipBusy ? 'Đang nén...' : 'Tải mã nguồn'}
            </button>
          </div>
        </div>
      </header>

      {/* Main content container */}
      <main className="mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-6 md:pb-12 lg:px-8">
        {activeTab === 'forecast' && (
          <ForecastView
            forecast={forecast}
            cities={cities}
            selectedCity={selectedCity}
            unit={unit}
            loading={loading}
            locating={locating}
            error={error}
            onSelectCity={handleSelectCity}
            onToggleUnit={handleToggleUnit}
            onRefresh={() => void loadForecastForCity(selectedCity)}
            onUseCurrentLocation={handleUseCurrentLocation}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'cities' && (
          <CitiesView
            cities={cities}
            selectedCity={selectedCity}
            unit={unit}
            onSelectCity={handleSelectCity}
            onAddCity={handleAddCity}
            onRemoveCity={handleRemoveCity}
          />
        )}

        {activeTab === 'android' && (
          <AndroidCodeView onDownloadZip={() => void handleDownloadZip()} />
        )}

        {activeTab === 'actions' && (
          <GitHubActionsView onDownloadZip={() => void handleDownloadZip()} />
        )}
      </main>

      {/* Desktop quiet footer */}
      <footer className="hidden border-t border-slate-200/80 bg-white md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4 text-xs text-slate-500 lg:px-8">
          <span>Thời Tiết Việt · Dữ liệu khí tượng từ Open-Meteo</span>
          <span>Dự án Android Kotlin &amp; GitHub Actions (Linux VM + Theos)</span>
        </div>
      </footer>

      {/* Mobile bottom tab navigation (56px height, total sticky <= 15% of phone viewport) */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed right-0 bottom-0 left-0 z-30 grid h-14 grid-cols-4 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          const Icon =
            item.id === 'forecast'
              ? CloudSun
              : item.id === 'cities'
                ? MapPin
                : item.id === 'android'
                  ? Code2
                  : GitBranch;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active ? 'text-sky-700' : 'text-slate-500'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2 : 1.75} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
