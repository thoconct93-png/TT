import type { ProjectFileItem } from '../types/weather';

export const GITHUB_ACTIONS_YAML = `name: Build Android Weather APK (Linux VM + Theos)

on:
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]
  workflow_dispatch:

permissions:
  contents: read

env:
  THEOS: \${{ github.workspace }}/.theos-env
  ANDROID_COMPILE_SDK: "34"
  ANDROID_BUILD_TOOLS: "34.0.0"

jobs:
  build-android-theos:
    name: Linux VM · Theos + Android APK Build
    runs-on: ubuntu-latest

    steps:
      - name: 1. Tải mã nguồn từ GitHub
        uses: actions/checkout@v4

      - name: 2. Cài đặt gói phụ thuộc Linux cho Theos
        run: |
          sudo apt-get update
          sudo apt-get install -y --no-install-recommends \\
            build-essential curl git make perl fakeroot rsync unzip zip python3 ca-certificates

      - name: 3. Thiết lập môi trường Theos trên Linux VM
        run: |
          if [ ! -d "$THEOS" ]; then
            git clone --depth=1 --recursive https://github.com/theos/theos.git "$THEOS"
          fi
          echo "THEOS=$THEOS" >> "$GITHUB_ENV"
          echo "THEOS_PLATFORM_NAME=linux" >> "$GITHUB_ENV"
          ls -la "$THEOS"

      - name: 4. Cài đặt OpenJDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: "17"

      - name: 5. Thiết lập Android SDK (API 34)
        uses: android-actions/setup-android@v3
        with:
          packages: "platforms;android-34 build-tools;34.0.0 platform-tools"

      - name: 6. Thiết lập Gradle 8.7
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: "8.7"

      - name: 7. Cấu hình mirror Maven Central của Google (tránh lỗi HTTP 429)
        run: |
          mkdir -p "$HOME/.gradle/init.d"
          cat << 'EOF' > "$HOME/.gradle/init.d/maven-mirror.gradle"
          import org.gradle.api.artifacts.repositories.MavenArtifactRepository
          def mirrorUrl = "https://maven-central.storage-download.googleapis.com/maven2/"
          def replaceRepo = { repos ->
            repos.all { repo ->
              if (repo instanceof MavenArtifactRepository && repo.url != null) {
                def u = repo.url.toString()
                if (u.startsWith("https://repo.maven.apache.org/maven2") || u.startsWith("https://repo1.maven.org/maven2")) {
                  repo.setUrl(mirrorUrl)
                }
              }
            }
          }
          settingsEvaluated { settings ->
            replaceRepo(settings.pluginManagement.repositories)
            replaceRepo(settings.dependencyResolutionManagement.repositories)
          }
          EOF

      - name: 8. Kiểm tra cấu trúc Theos Makefile & biên dịch APK
        working-directory: android
        run: |
          chmod +x ../scripts/verify-theos.sh || true
          for attempt in 1 2 3; do
            echo "==> Lần biên dịch #$attempt"
            if make package; then
              exit 0
            fi
            echo "Biên dịch thất bại ở lần #$attempt, thử lại sau 10 giây..."
            sleep 10
          done
          exit 1

      - name: 9. Kiểm tra tệp APK đầu ra
        run: |
          ls -lh android/app/build/outputs/apk/debug/app-debug.apk
          mkdir -p artifacts
          cp android/app/build/outputs/apk/debug/app-debug.apk artifacts/ThoiTietViet-debug.apk

      - name: 10. Xuất Artifact APK để tải về
        uses: actions/upload-artifact@v4
        with:
          name: ThoiTietViet-android-apk
          path: artifacts/ThoiTietViet-debug.apk
          retention-days: 30
`;

export const PROJECT_FILES: ProjectFileItem[] = [
  {
    path: '.github/workflows/android-theos-build.yml',
    label: 'android-theos-build.yml',
    category: 'workflow',
    language: 'yaml',
    description: 'Workflow GitHub Actions chạy trên Linux VM (ubuntu-latest), cài đặt Theos, OpenJDK 17, Android SDK 34 và xuất APK.',
    content: GITHUB_ACTIONS_YAML,
  },
  {
    path: 'android/Makefile',
    label: 'Makefile',
    category: 'build',
    language: 'makefile',
    description: 'Makefile tương thích Theos dùng trên Linux VM để xác minh biến $THEOS và gọi Gradle đóng gói APK.',
    content: `# Thời Tiết Việt — Theos-compatible Makefile cho Linux VM
SHELL := /bin/bash
THEOS ?= $(HOME)/theos
APP_NAME := ThoiTietViet
APK_SOURCE := app/build/outputs/apk/debug/app-debug.apk
PACKAGE_DIR := packages
APK_OUTPUT := $(PACKAGE_DIR)/$(APP_NAME)-debug.apk
GRADLE := $(shell command -v gradle 2>/dev/null)

.PHONY: all package clean check-theos

all: package

check-theos:
	@echo "==> Kiểm tra môi trường Theos trên Linux VM"
	@echo "    THEOS=$(THEOS)"
	@if [ -d "$(THEOS)" ]; then \\
		echo "    Đã tìm thấy thư mục Theos."; \\
	else \\
		echo "    Chưa cài đặt Theos tại $(THEOS) — vẫn tiếp tục biên dịch Android qua Gradle."; \\
	fi
	@echo "    Java: $$(java -version 2>&1 | head -n 1)"
	@echo "    Gradle: $$(command -v gradle || echo 'chưa cài')"

package: check-theos
	@if [ -z "$(GRADLE)" ]; then \\
		echo "Lỗi: Chưa tìm thấy Gradle trong PATH."; \\
		exit 1; \\
	fi
	@echo "==> Biên dịch gói Android debug APK..."
	gradle --no-daemon --max-workers=2 \\
		-Dorg.gradle.internal.http.connectionTimeout=60000 \\
		-Dorg.gradle.internal.http.socketTimeout=60000 \\
		assembleDebug
	@mkdir -p $(PACKAGE_DIR)
	@cp $(APK_SOURCE) $(APK_OUTPUT)
	@echo "==> Hoàn tất: $(APK_OUTPUT)"

clean:
	@if [ -n "$(GRADLE)" ]; then gradle --no-daemon clean; fi
	@rm -rf $(PACKAGE_DIR) build app/build
`,
  },
  {
    path: 'android/settings.gradle.kts',
    label: 'settings.gradle.kts',
    category: 'build',
    language: 'kotlin',
    description: 'Khai báo kho lưu trữ Google/Maven và module :app.',
    content: `pluginManagement {
    repositories {
        google()
        // Mirror Maven Central của Google để tránh giới hạn tần suất HTTP 429 trên GitHub Actions
        maven {
            name = "GoogleMavenCentralMirror"
            url = uri("https://maven-central.storage-download.googleapis.com/maven2/")
        }
        gradlePluginPortal()
        mavenCentral()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        maven {
            name = "GoogleMavenCentralMirror"
            url = uri("https://maven-central.storage-download.googleapis.com/maven2/")
        }
        mavenCentral()
    }
}

rootProject.name = "ThoiTietViet"
include(":app")
`,
  },
  {
    path: 'android/build.gradle.kts',
    label: 'build.gradle.kts',
    category: 'build',
    language: 'kotlin',
    description: 'Khai báo plugin Android Gradle 8.4.1 và Kotlin 1.9.24.',
    content: `plugins {
    id("com.android.application") version "8.4.1" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
`,
  },
  {
    path: 'android/gradle.properties',
    label: 'gradle.properties',
    category: 'build',
    language: 'properties',
    description: 'Cấu hình bộ nhớ JVM và AndroidX.',
    content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
kotlin.code.style=official
`,
  },
  {
    path: 'android/app/build.gradle.kts',
    label: 'app/build.gradle.kts',
    category: 'build',
    language: 'kotlin',
    description: 'Cấu hình SDK 34, minSdk 24 và phụ thuộc Material 3 + Coroutines.',
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "vn.thoitietviet.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "vn.thoitietviet.app"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.2")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.constraintlayout:constraintlayout:2.1.4")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")
}
`,
  },
  {
    path: 'android/app/src/main/AndroidManifest.xml',
    label: 'AndroidManifest.xml',
    category: 'layout',
    language: 'xml',
    description: 'Quyền truy cập Internet, trạng thái mạng và định vị thô.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />

    <application
        android:allowBackup="true"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.ThoiTietViet">
        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>

</manifest>
`,
  },
  {
    path: 'android/app/src/main/java/vn/thoitietviet/app/WeatherModels.kt',
    label: 'WeatherModels.kt',
    category: 'kotlin',
    language: 'kotlin',
    description: 'Mô hình dữ liệu thời tiết, danh sách tỉnh thành Việt Nam và ánh xạ mã WMO tiếng Việt.',
    content: `package vn.thoitietviet.app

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
`,
  },
  {
    path: 'android/app/src/main/java/vn/thoitietviet/app/WeatherRepository.kt',
    label: 'WeatherRepository.kt',
    category: 'kotlin',
    language: 'kotlin',
    description: 'Gọi API Open-Meteo trực tiếp bằng HttpURLConnection và Kotlin Coroutines.',
    content: `package vn.thoitietviet.app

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
            append("?latitude=\${city.latitude}&longitude=\${city.longitude}")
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
                throw IllegalStateException("HTTP \${connection.responseCode}")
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
`,
  },
  {
    path: 'android/app/src/main/java/vn/thoitietviet/app/MainActivity.kt',
    label: 'MainActivity.kt',
    category: 'kotlin',
    language: 'kotlin',
    description: 'Màn hình chính hiển thị chọn thành phố, chuyển đổi °C/°F, làm mới và dự báo 12 giờ / 7 ngày.',
    content: `package vn.thoitietviet.app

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
        return "\${value.roundToInt()}$suffix"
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
                txtError.text = "Không tải được dữ liệu thời tiết: \${ex.message ?: "lỗi kết nối"}"
            } finally {
                progressBar.visibility = View.GONE
            }
        }
    }

    private fun render(data: WeatherSnapshot) {
        txtCity.text = data.cityName
        txtTemp.text = formatTemp(data.currentTempC)
        txtCondition.text = weatherCodeToVietnamese(data.weatherCode)
        txtMeta.text = "Cảm giác \${formatTemp(data.apparentTempC)} · Độ ẩm \${data.humidityPercent}% · Gió \${data.windSpeedKmh.roundToInt()} km/h · \${data.pressureHpa.roundToInt()} hPa"

        hourlyContainer.removeAllViews()
        data.hourly.take(12).forEach { item ->
            val row = TextView(this).apply {
                text = "\${item.timeLabel}   \${formatTemp(item.temperatureC)}   Mưa \${item.precipitationProbability}%"
                textSize = 14f
                setPadding(16, 12, 16, 12)
                setTextColor(getColor(R.color.ink_primary))
            }
            hourlyContainer.addView(row)
        }

        dailyContainer.removeAllViews()
        data.daily.forEach { day ->
            val row = TextView(this).apply {
                text = "\${day.dayLabel}  ·  \${weatherCodeToVietnamese(day.weatherCode)}  ·  \${formatTemp(day.minTempC)} / \${formatTemp(day.maxTempC)}  ·  Mưa \${day.precipitationProbability}%"
                textSize = 14f
                setPadding(16, 14, 16, 14)
                setTextColor(getColor(R.color.ink_primary))
            }
            dailyContainer.addView(row)
        }
    }
}
`,
  },
  {
    path: 'android/app/src/main/res/layout/activity_main.xml',
    label: 'activity_main.xml',
    category: 'layout',
    language: 'xml',
    description: 'Bố cục giao diện chính Material 3 cho ứng dụng Android.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<ScrollView xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@color/surface_canvas">

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:orientation="vertical"
        android:padding="20dp">

        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:gravity="center_vertical"
            android:orientation="horizontal">

            <Spinner
                android:id="@+id/spinnerCity"
                android:layout_width="0dp"
                android:layout_height="48dp"
                android:layout_weight="1" />

            <Button
                android:id="@+id/btnUnit"
                android:layout_width="wrap_content"
                android:layout_height="48dp"
                android:layout_marginStart="8dp"
                android:text="°C" />

            <Button
                android:id="@+id/btnRefresh"
                android:layout_width="wrap_content"
                android:layout_height="48dp"
                android:layout_marginStart="8dp"
                android:text="Làm mới" />
        </LinearLayout>

        <ProgressBar
            android:id="@+id/progressBar"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_gravity="center_horizontal"
            android:layout_marginTop="12dp"
            android:visibility="gone" />

        <TextView
            android:id="@+id/txtError"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="8dp"
            android:textColor="@color/alert_crimson"
            android:visibility="gone" />

        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="16dp"
            android:background="@color/brand_cerulean"
            android:orientation="vertical"
            android:padding="24dp">

            <TextView
                android:id="@+id/txtCity"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="TP. Hồ Chí Minh"
                android:textColor="@color/white"
                android:textSize="20sp"
                android:textStyle="bold" />

            <TextView
                android:id="@+id/txtTemp"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:layout_marginTop="8dp"
                android:text="--°C"
                android:textColor="@color/white"
                android:textSize="54sp"
                android:textStyle="bold" />

            <TextView
                android:id="@+id/txtCondition"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="Đang tải..."
                android:textColor="@color/white"
                android:textSize="18sp" />

            <TextView
                android:id="@+id/txtMeta"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:layout_marginTop="12dp"
                android:textColor="@color/white_muted"
                android:textSize="13sp" />
        </LinearLayout>

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginTop="24dp"
            android:text="Dự báo 12 giờ tới"
            android:textColor="@color/ink_primary"
            android:textSize="16sp"
            android:textStyle="bold" />

        <LinearLayout
            android:id="@+id/hourlyContainer"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="8dp"
            android:background="@color/white"
            android:orientation="vertical"
            android:padding="8dp" />

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginTop="24dp"
            android:text="Dự báo 7 ngày"
            android:textColor="@color/ink_primary"
            android:textSize="16sp"
            android:textStyle="bold" />

        <LinearLayout
            android:id="@+id/dailyContainer"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="8dp"
            android:background="@color/white"
            android:orientation="vertical"
            android:padding="8dp" />

    </LinearLayout>
</ScrollView>
`,
  },
  {
    path: 'scripts/verify-theos.sh',
    label: 'verify-theos.sh',
    category: 'script',
    language: 'bash',
    description: 'Script xác minh cài đặt Theos và Android SDK trên Linux VM.',
    content: `#!/usr/bin/env bash
set -euo pipefail

echo "=== Kiểm tra môi trường Theos & Android SDK trên Linux VM ==="
echo "THEOS: \${THEOS:-<chưa đặt>}"
if [ -n "\${THEOS:-}" ] && [ -d "$THEOS" ]; then
  echo "Trạng thái Theos: Đã cài đặt tại $THEOS"
else
  echo "Trạng thái Theos: Không tìm thấy thư mục Theos (Gradle vẫn sẽ tiếp tục build APK)."
fi
echo "ANDROID_HOME: \${ANDROID_HOME:-<chưa đặt>}"
command -v java && java -version 2>&1 | head -n 1 || true
command -v gradle && gradle --version | head -n 3 || true
`,
  },
  {
    path: 'android/app/src/main/res/values/strings.xml',
    label: 'strings.xml',
    category: 'layout',
    language: 'xml',
    description: 'Chuỗi tên ứng dụng tiếng Việt.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Thời Tiết Việt</string>
</resources>
`,
  },
  {
    path: 'android/app/src/main/res/values/colors.xml',
    label: 'colors.xml',
    category: 'layout',
    language: 'xml',
    description: 'Bảng màu hệ thống cho ứng dụng Android.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="surface_canvas">#F5F7FA</color>
    <color name="brand_cerulean">#0369A1</color>
    <color name="ink_primary">#0F172A</color>
    <color name="white">#FFFFFF</color>
    <color name="white_muted">#E0F2FE</color>
    <color name="alert_crimson">#DC2626</color>
</resources>
`,
  },
  {
    path: 'android/app/src/main/res/values/themes.xml',
    label: 'themes.xml',
    category: 'layout',
    language: 'xml',
    description: 'Chủ đề Material 3 Light không thanh tiêu đề mặc định.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.ThoiTietViet" parent="Theme.Material3.Light.NoActionBar">
        <item name="colorPrimary">@color/brand_cerulean</item>
        <item name="android:statusBarColor">@color/brand_cerulean</item>
    </style>
</resources>
`,
  },
  {
    path: 'android/app/proguard-rules.pro',
    label: 'proguard-rules.pro',
    category: 'build',
    language: 'text',
    description: 'Quy tắc giữ nguyên model dữ liệu khi thu gọn mã nguồn.',
    content: `# Keep app models
-keep class vn.thoitietviet.app.** { *; }
`,
  },
];
