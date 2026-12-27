import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';
import { getWeatherKind } from '../utils/weatherFormat';

interface WeatherIconProps {
  code: number;
  isDay?: boolean;
  className?: string;
}

export function WeatherIcon({ code, isDay = true, className = 'h-5 w-5' }: WeatherIconProps) {
  const kind = getWeatherKind(code);
  switch (kind) {
    case 'clear':
      return isDay ? (
        <Sun className={className} strokeWidth={1.75} />
      ) : (
        <Moon className={className} strokeWidth={1.75} />
      );
    case 'partly':
      return isDay ? (
        <CloudSun className={className} strokeWidth={1.75} />
      ) : (
        <CloudMoon className={className} strokeWidth={1.75} />
      );
    case 'cloudy':
      return <Cloud className={className} strokeWidth={1.75} />;
    case 'fog':
      return <CloudFog className={className} strokeWidth={1.75} />;
    case 'rain':
      return <CloudRain className={className} strokeWidth={1.75} />;
    case 'storm':
      return <CloudLightning className={className} strokeWidth={1.75} />;
  }
}
