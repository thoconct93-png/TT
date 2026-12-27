package vn.thoitietviet.app

import android.os.Bundle
import android.view.View
import android.widget.AdapterView
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.Spinner
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

class MainActivity : AppCompatActivity() {

    private val repository = WeatherRepository()
    private val cities = VietnamCities.defaults
    private var selectedCity = cities.first()
    private var useFahrenheit = false
    private var lastSnapshot: WeatherSnapshot? = null

    private lateinit var spinnerCity: Spinner
    private lateinit var btnRefresh: Button
    private lateinit var btnUnit: Button
    private lateinit var progressBar: ProgressBar
    private lateinit var txtCity: TextView
    private lateinit var txtTemp: TextView
    private lateinit var txtCondition: TextView
    private lateinit var txtMeta: TextView
    private lateinit var txtError: TextView
    private lateinit var hourlyContainer: LinearLayout
    private lateinit var dailyContainer: LinearLayout

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        spinnerCity = findViewById(R.id.spinnerCity)
        btnRefresh = findViewById(R.id.btnRefresh)
        btnUnit = findViewById(R.id.btnUnit)
        progressBar = findViewById(R.id.progressBar)
        txtCity = findViewById(R.id.txtCity)
        txtTemp = findViewById(R.id.txtTemp)
        txtCondition = findViewById(R.id.txtCondition)
        txtMeta = findViewById(R.id.txtMeta)
        txtError = findViewById(R.id.txtError)
        hourlyContainer = findViewById(R.id.hourlyContainer)
        dailyContainer = findViewById(R.id.dailyContainer)

        val adapter = ArrayAdapter(
            this,
            android.R.layout.simple_spinner_dropdown_item,
            cities.map { it.name }
        )
        spinnerCity.adapter = adapter
        spinnerCity.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                selectedCity = cities[position]
                loadWeather()
            }

            override fun onNothingSelected(parent: AdapterView<*>?) = Unit
        }

        btnRefresh.setOnClickListener { loadWeather() }
        btnUnit.setOnClickListener {
            useFahrenheit = !useFahrenheit
            btnUnit.text = if (useFahrenheit) "°F" else "°C"
            lastSnapshot?.let { render(it) }
        }
    }

    private fun formatTemp(tempC: Double): String {
        val value = if (useFahrenheit) (tempC * 9.0 / 5.0) + 32.0 else tempC
        val suffix = if (useFahrenheit) "°F" else "°C"
        return "${value.roundToInt()}$suffix"
    }

    private fun loadWeather() {
        progressBar.visibility = View.VISIBLE
        txtError.visibility = View.GONE
        lifecycleScope.launch {
            try {
                val snapshot = repository.fetchForecast(selectedCity)
                lastSnapshot = snapshot
                render(snapshot)
            } catch (ex: Exception) {
                txtError.visibility = View.VISIBLE
                txtError.text = "Không tải được dữ liệu thời tiết: ${ex.message ?: "lỗi kết nối"}"
            } finally {
                progressBar.visibility = View.GONE
            }
        }
    }

    private fun render(data: WeatherSnapshot) {
        txtCity.text = data.cityName
        txtTemp.text = formatTemp(data.currentTempC)
        txtCondition.text = weatherCodeToVietnamese(data.weatherCode)
        txtMeta.text = "Cảm giác ${formatTemp(data.apparentTempC)} · Độ ẩm ${data.humidityPercent}% · Gió ${data.windSpeedKmh.roundToInt()} km/h · ${data.pressureHpa.roundToInt()} hPa"

        hourlyContainer.removeAllViews()
        data.hourly.take(12).forEach { item ->
            val row = TextView(this).apply {
                text = "${item.timeLabel}   ${formatTemp(item.temperatureC)}   Mưa ${item.precipitationProbability}%"
                textSize = 14f
                setPadding(16, 12, 16, 12)
                setTextColor(getColor(R.color.ink_primary))
            }
            hourlyContainer.addView(row)
        }

        dailyContainer.removeAllViews()
        data.daily.forEach { day ->
            val row = TextView(this).apply {
                text = "${day.dayLabel}  ·  ${weatherCodeToVietnamese(day.weatherCode)}  ·  ${formatTemp(day.minTempC)} / ${formatTemp(day.maxTempC)}  ·  Mưa ${day.precipitationProbability}%"
                textSize = 14f
                setPadding(16, 14, 16, 14)
                setTextColor(getColor(R.color.ink_primary))
            }
            dailyContainer.addView(row)
        }
    }
}
