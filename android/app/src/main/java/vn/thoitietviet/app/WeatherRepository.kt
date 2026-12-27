package vn.thoitietviet.app

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL

class WeatherRepository {

    suspend fun fetchForecast(city: CityOption): WeatherSnapshot = withContext(Dispatchers.IO) {
        val urlStr = buildString {
            append("https://api.open-meteo.com/v1/forecast")
            append("?latitude=${city.latitude}&longitude=${city.longitude}")
            append("&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,pressure_msl,wind_speed_10m")
            append("&hourly=temperature_2m,precipitation_probability,weather_code")
            append("&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max")
            append("&timezone=auto&forecast_days=7")
        }

        val connection = (URL(urlStr).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = 10_000
            readTimeout = 10_000
        }

        val body = try {
            val stream = if (connection.responseCode in 200..299) {
                connection.inputStream
            } else {
                throw IllegalStateException("HTTP ${connection.responseCode}")
            }
            BufferedReader(InputStreamReader(stream)).use { it.readText() }
        } finally {
            connection.disconnect()
        }

        val root = JSONObject(body)
        val current = root.getJSONObject("current")
        val hourlyObj = root.getJSONObject("hourly")
        val dailyObj = root.getJSONObject("daily")

        val hourlyTimes = hourlyObj.getJSONArray("time")
        val hourlyTemps = hourlyObj.getJSONArray("temperature_2m")
        val hourlyRain = hourlyObj.getJSONArray("precipitation_probability")
        val hourlyCodes = hourlyObj.getJSONArray("weather_code")

        val hourlyList = mutableListOf<HourlyForecastItem>()
        val maxHours = minOf(24, hourlyTimes.length())
        for (i in 0 until maxHours) {
            val rawTime = hourlyTimes.getString(i)
            val hourPart = rawTime.substringAfter("T", rawTime).take(5)
            hourlyList.add(
                HourlyForecastItem(
                    timeLabel = hourPart,
                    temperatureC = hourlyTemps.getDouble(i),
                    precipitationProbability = hourlyRain.optInt(i, 0),
                    weatherCode = hourlyCodes.getInt(i)
                )
            )
        }

        val dailyTimes = dailyObj.getJSONArray("time")
        val dailyMax = dailyObj.getJSONArray("temperature_2m_max")
        val dailyMin = dailyObj.getJSONArray("temperature_2m_min")
        val dailyRain = dailyObj.getJSONArray("precipitation_probability_max")
        val dailyCodes = dailyObj.getJSONArray("weather_code")

        val dailyList = mutableListOf<DailyForecastItem>()
        for (i in 0 until dailyTimes.length()) {
            dailyList.add(
                DailyForecastItem(
                    dayLabel = if (i == 0) "Hôm nay" else dailyTimes.getString(i).takeLast(5),
                    minTempC = dailyMin.getDouble(i),
                    maxTempC = dailyMax.getDouble(i),
                    precipitationProbability = dailyRain.optInt(i, 0),
                    weatherCode = dailyCodes.getInt(i)
                )
            )
        }

        WeatherSnapshot(
            cityName = city.name,
            currentTempC = current.getDouble("temperature_2m"),
            apparentTempC = current.getDouble("apparent_temperature"),
            humidityPercent = current.getInt("relative_humidity_2m"),
            windSpeedKmh = current.getDouble("wind_speed_10m"),
            pressureHpa = current.optDouble("pressure_msl", 1012.0),
            weatherCode = current.getInt("weather_code"),
            isDay = current.optInt("is_day", 1) == 1,
            hourly = hourlyList,
            daily = dailyList
        )
    }
}
