package vn.thoitietviet.app

data class CityOption(
    val name: String,
    val region: String,
    val latitude: Double,
    val longitude: Double
)

data class HourlyForecastItem(
    val timeLabel: String,
    val temperatureC: Double,
    val precipitationProbability: Int,
    val weatherCode: Int
)

data class DailyForecastItem(
    val dayLabel: String,
    val minTempC: Double,
    val maxTempC: Double,
    val precipitationProbability: Int,
    val weatherCode: Int
)

data class WeatherSnapshot(
    val cityName: String,
    val currentTempC: Double,
    val apparentTempC: Double,
    val humidityPercent: Int,
    val windSpeedKmh: Double,
    val pressureHpa: Double,
    val weatherCode: Int,
    val isDay: Boolean,
    val hourly: List<HourlyForecastItem>,
    val daily: List<DailyForecastItem>
)

object VietnamCities {
    val defaults = listOf(
        CityOption("TP. Hồ Chí Minh", "Miền Nam", 10.8231, 106.6297),
        CityOption("Hà Nội", "Miền Bắc", 21.0285, 105.8542),
        CityOption("Đà Nẵng", "Miền Trung", 16.0544, 108.2022),
        CityOption("Cần Thơ", "ĐBSCL", 10.0452, 105.7469),
        CityOption("Đà Lạt", "Tây Nguyên", 11.9404, 108.4583),
        CityOption("Hải Phòng", "Miền Bắc", 20.8449, 106.6881),
        CityOption("Huế", "Miền Trung", 16.4637, 107.5909),
        CityOption("Nha Trang", "Miền Trung", 12.2388, 109.1967)
    )
}

fun weatherCodeToVietnamese(code: Int): String = when (code) {
    0 -> "Trời quang"
    1 -> "Ít mây"
    2 -> "Mây rải rác"
    3 -> "Nhiều mây"
    45, 48 -> "Có sương mù"
    51, 53, 55 -> "Mưa phùn nhẹ"
    61 -> "Mưa nhỏ"
    63 -> "Mưa vừa"
    65 -> "Mưa to"
    80, 81, 82 -> "Mưa rào"
    95 -> "Có giông"
    96, 99 -> "Giông kèm mưa đá"
    else -> "Biến đổi mây"
}
