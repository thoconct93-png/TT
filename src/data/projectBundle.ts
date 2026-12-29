import type { ProjectFileItem } from '../types/game';

export const GITHUB_ACTIONS_YAML = `name: Build Android Diamond Game APK (Linux VM + Theos)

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
    name: Linux VM · Theos + KimCuongViet APK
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
          cp android/app/build/outputs/apk/debug/app-debug.apk artifacts/KimCuongViet-debug.apk

      - name: 10. Xuất Artifact APK để tải về
        uses: actions/upload-artifact@v4
        with:
          name: KimCuongViet-android-apk
          path: artifacts/KimCuongViet-debug.apk
          retention-days: 30
`;

export const PROJECT_FILES: ProjectFileItem[] = [
  {
    path: '.github/workflows/android-theos-build.yml',
    label: 'android-theos-build.yml',
    category: 'workflow',
    language: 'yaml',
    description: 'Workflow GitHub Actions chạy trên Linux VM có Theos, mirror Maven Central của Google và xuất KimCuongViet-debug.apk.',
    content: GITHUB_ACTIONS_YAML,
  },
  {
    path: 'android/Makefile',
    label: 'Makefile',
    category: 'build',
    language: 'makefile',
    description: 'Makefile tương thích Theos điều phối biên dịch Gradle APK với --max-workers=2.',
    content: `# Kim Cương Việt — Theos-compatible Makefile cho Linux VM
SHELL := /bin/bash
THEOS ?= $(HOME)/theos
APP_NAME := KimCuongViet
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
	@echo "==> Biên dịch gói game Android KimCuongViet debug APK..."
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
    description: 'Ưu tiên mirror Maven Central của Google để tránh lỗi HTTP 429 trên runner GitHub Actions.',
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

rootProject.name = "KimCuongViet"
include(":app")
`,
  },
  {
    path: 'android/app/build.gradle.kts',
    label: 'app/build.gradle.kts',
    category: 'build',
    language: 'kotlin',
    description: 'Cấu hình biên dịch APK Android API 24–34 cho package vn.kimcuongviet.game.',
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "vn.kimcuongviet.game"
    compileSdk = 34

    defaultConfig {
        applicationId = "vn.kimcuongviet.game"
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
    implementation("com.google.android.material:material:1.12.0")
}
`,
  },
  {
    path: 'android/app/src/main/AndroidManifest.xml',
    label: 'AndroidManifest.xml',
    category: 'layout',
    language: 'xml',
    description: 'Khai báo MainActivity chế độ màn hình dọc cho trải nghiệm chơi cảm ứng.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <application
        android:allowBackup="true"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.KimCuongViet">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:screenOrientation="portrait">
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
    path: 'android/app/src/main/java/vn/kimcuongviet/game/GemModels.kt',
    label: 'GemModels.kt',
    category: 'kotlin',
    language: 'kotlin',
    description: '6 loại đá quý, loại đặc biệt (Tia Sét / Bom Pha Lê) và cấu trúc ô bàn cờ.',
    content: `package vn.kimcuongviet.game

enum class GemColor(val fillHex: Int, val highlightHex: Int, val shadowHex: Int) {
    RUBY(0xFFE11D48.toInt(), 0xFFFDA4AF.toInt(), 0xFF881337.toInt()),
    SAPPHIRE(0xFF0284C7.toInt(), 0xFF7DD3FC.toInt(), 0xFF0C4A6E.toInt()),
    EMERALD(0xFF059669.toInt(), 0xFF6EE7B7.toInt(), 0xFF064E3B.toInt()),
    TOPAZ(0xFFD97706.toInt(), 0xFFFDE68A.toInt(), 0xFF78350F.toInt()),
    AMETHYST(0xFF7C3AED.toInt(), 0xFFC4B5FD.toInt(), 0xFF4C1D95.toInt()),
    AQUA(0xFF0891B2.toInt(), 0xFF67E8F9.toInt(), 0xFF164E63.toInt())
}

enum class SpecialType { NONE, LINE_H, LINE_V, BOMB }

data class GemCell(
    val id: Int,
    val color: GemColor,
    val special: SpecialType = SpecialType.NONE
)

data class GridPos(val row: Int, val col: Int)
data class HintPair(val first: GridPos, val second: GridPos)
`,
  },
  {
    path: 'android/app/src/main/java/vn/kimcuongviet/game/DiamondBoardEngine.kt',
    label: 'DiamondBoardEngine.kt',
    category: 'kotlin',
    language: 'kotlin',
    description: 'Bộ máy Match-3 8x8 xử lý ghép 3/4/5, chuỗi combo, trọng lực rơi và tự xáo bàn cờ.',
    content: `package vn.kimcuongviet.game

import kotlin.math.abs
import kotlin.random.Random

class DiamondBoardEngine(val size: Int = 8) {
    private var nextId = 1
    private val colors = GemColor.entries.toTypedArray()
    var board: Array<Array<GemCell?>> = Array(size) { arrayOfNulls(size) }
        private set
    var score: Int = 0
        private set
    var level: Int = 1
        private set
    var targetScore: Int = 1200
        private set
    var movesLeft: Int = 22
        private set
    var lastCombo: Int = 0
        private set
    var isZenMode: Boolean = false
        private set

    init { resetLevel(1, keepScore = false, zen = false) }

    fun resetLevel(newLevel: Int, keepScore: Boolean, zen: Boolean) {
        level = newLevel
        isZenMode = zen
        if (!keepScore) score = 0
        targetScore = score + 1000 + (newLevel - 1) * 450
        movesLeft = (22 - (newLevel - 1) / 2).coerceAtLeast(14)
        lastCombo = 0
        generatePlayableBoard()
    }

    private fun randomGem(color: GemColor = colors[Random.nextInt(colors.size)]) =
        GemCell(id = nextId++, color = color)

    private fun generatePlayableBoard() {
        var attempts = 0
        do {
            for (r in 0 until size) {
                for (c in 0 until size) {
                    var picked = colors[Random.nextInt(colors.size)]
                    var guard = 0
                    while (guard < 20 && (
                        (c >= 2 && board[r][c - 1]?.color == picked && board[r][c - 2]?.color == picked) ||
                        (r >= 2 && board[r - 1][c]?.color == picked && board[r - 2][c]?.color == picked)
                    )) {
                        picked = colors[Random.nextInt(colors.size)]
                        guard++
                    }
                    board[r][c] = randomGem(picked)
                }
            }
            attempts++
        } while (findHint() == null && attempts < 20)
    }

    fun areAdjacent(a: GridPos, b: GridPos) = abs(a.row - b.row) + abs(a.col - b.col) == 1

    fun swapAndResolve(a: GridPos, b: GridPos): Int {
        if (!areAdjacent(a, b)) return 0
        swapRaw(a, b)
        val initialGroups = findMatchGroups()
        if (initialGroups.isEmpty()) {
            swapRaw(a, b)
            return 0
        }
        if (!isZenMode && movesLeft > 0) movesLeft--
        var totalCleared = 0
        var combo = 0
        var groups = initialGroups
        while (groups.isNotEmpty()) {
            combo++
            val toClear = mutableSetOf<GridPos>()
            val spawnSpecials = mutableMapOf<GridPos, GemCell>()
            for (group in groups) {
                toClear.addAll(group.cells)
                if (group.cells.size >= 4) {
                    val anchor = if (group.cells.contains(b)) b else if (group.cells.contains(a)) a else group.cells[group.cells.size / 2]
                    val originColor = board[anchor.row][anchor.col]?.color ?: colors[0]
                    val special = when {
                        group.cells.size >= 5 -> SpecialType.BOMB
                        group.isHorizontal -> SpecialType.LINE_H
                        else -> SpecialType.LINE_V
                    }
                    spawnSpecials[anchor] = GemCell(id = nextId++, color = originColor, special = special)
                }
            }
            val queue = ArrayDeque(toClear)
            while (queue.isNotEmpty()) {
                val p = queue.removeFirst()
                val cell = board[p.row][p.col] ?: continue
                when (cell.special) {
                    SpecialType.LINE_H -> for (c in 0 until size) GridPos(p.row, c).let { if (toClear.add(it)) queue.add(it) }
                    SpecialType.LINE_V -> for (r in 0 until size) GridPos(r, p.col).let { if (toClear.add(it)) queue.add(it) }
                    SpecialType.BOMB -> for (dr in -1..1) for (dc in -1..1) {
                        val nr = p.row + dr; val nc = p.col + dc
                        if (nr in 0 until size && nc in 0 until size) GridPos(nr, nc).let { if (toClear.add(it)) queue.add(it) }
                    }
                    SpecialType.NONE -> Unit
                }
            }
            for (pos in toClear) board[pos.row][pos.col] = null
            for ((pos, gem) in spawnSpecials) board[pos.row][pos.col] = gem
            totalCleared += toClear.size
            score += toClear.size * 15 * combo
            applyGravityAndRefill()
            groups = findMatchGroups()
        }
        lastCombo = combo
        if (findHint() == null) shuffleBoard()
        return totalCleared
    }

    private fun swapRaw(a: GridPos, b: GridPos) {
        val temp = board[a.row][a.col]
        board[a.row][a.col] = board[b.row][b.col]
        board[b.row][b.col] = temp
    }

    private data class MatchGroup(val cells: List<GridPos>, val isHorizontal: Boolean)

    private fun findMatchGroups(): List<MatchGroup> {
        val groups = mutableListOf<MatchGroup>()
        for (r in 0 until size) {
            var runStart = 0
            for (c in 1..size) {
                val prev = board[r][c - 1]?.color
                val curr = if (c < size) board[r][c]?.color else null
                if (curr == null || curr != prev) {
                    if (prev != null && c - runStart >= 3) groups.add(MatchGroup((runStart until c).map { GridPos(r, it) }, true))
                    runStart = c
                }
            }
        }
        for (c in 0 until size) {
            var runStart = 0
            for (r in 1..size) {
                val prev = board[r - 1][c]?.color
                val curr = if (r < size) board[r][c]?.color else null
                if (curr == null || curr != prev) {
                    if (prev != null && r - runStart >= 3) groups.add(MatchGroup((runStart until r).map { GridPos(it, c) }, false))
                    runStart = r
                }
            }
        }
        return groups
    }

    private fun applyGravityAndRefill() {
        for (c in 0 until size) {
            var writeRow = size - 1
            for (r in size - 1 downTo 0) {
                val gem = board[r][c]
                if (gem != null) {
                    board[writeRow][c] = gem
                    if (writeRow != r) board[r][c] = null
                    writeRow--
                }
            }
            for (r in writeRow downTo 0) board[r][c] = randomGem()
        }
    }

    fun findHint(): HintPair? {
        for (r in 0 until size) for (c in 0 until size) {
            val p = GridPos(r, c)
            for (n in listOf(GridPos(r, c + 1), GridPos(r + 1, c))) {
                if (n.row in 0 until size && n.col in 0 until size) {
                    swapRaw(p, n)
                    val ok = findMatchGroups().isNotEmpty()
                    swapRaw(p, n)
                    if (ok) return HintPair(p, n)
                }
            }
        }
        return null
    }

    fun shuffleBoard() {
        val pool = mutableListOf<GemCell>()
        for (r in 0 until size) for (c in 0 until size) board[r][c]?.let { pool.add(it) }
        var attempts = 0
        do {
            pool.shuffle()
            var idx = 0
            for (r in 0 until size) for (c in 0 until size) board[r][c] = pool[idx++]
            attempts++
        } while ((findMatchGroups().isNotEmpty() || findHint() == null) && attempts < 20)
        if (findMatchGroups().isNotEmpty() || findHint() == null) generatePlayableBoard()
    }

    fun isLevelCleared() = !isZenMode && score >= targetScore
    fun isGameOver() = !isZenMode && movesLeft <= 0 && score < targetScore
}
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
    path: 'android/app/proguard-rules.pro',
    label: 'proguard-rules.pro',
    category: 'build',
    language: 'text',
    description: 'Giữ nguyên class game trong bản build ProGuard.',
    content: `# Keep game classes
-keep class vn.kimcuongviet.game.** { *; }
`,
  },
  {
    path: 'android/app/src/main/java/vn/kimcuongviet/game/DiamondBoardView.kt',
    label: 'DiamondBoardView.kt',
    category: 'kotlin',
    language: 'kotlin',
    description: 'Custom Canvas View vẽ 6 hình dạng đá quý sắc nét, nhận thao tác chạm và vuốt.',
    content: `package vn.kimcuongviet.game

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.util.AttributeSet
import android.view.MotionEvent
import android.view.View
import kotlin.math.abs
import kotlin.math.min

class DiamondBoardView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null
) : View(context, attrs) {

    var engine: DiamondBoardEngine = DiamondBoardEngine()
        set(value) {
            field = value
            selected = null
            hintPair = null
            invalidate()
        }

    var onMoveResolved: ((cleared: Int, combo: Int) -> Unit)? = null
    var onInvalidSwap: (() -> Unit)? = null

    private var selected: GridPos? = null
    private var hintPair: HintPair? = null
    private var dragStart: GridPos? = null
    private var downX = 0f
    private var downY = 0f
    private var cellSize = 0f
    private var boardLeft = 0f
    private var boardTop = 0f

    private val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#111B2E") }
    private val cellEvenPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#16233B") }
    private val cellOddPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#131F35") }
    private val selectStroke = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 6f; color = Color.parseColor("#F59E0B") }
    private val hintStroke = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 5f; color = Color.parseColor("#38BDF8") }
    private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 2.5f; color = Color.argb(120, 255, 255, 255) }
    private val specialPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 5f; color = Color.WHITE }
    private val cellRect = RectF()
    private val path = Path()

    fun showHint(pair: HintPair?) { hintPair = pair; invalidate() }
    fun clearHighlights() { selected = null; hintPair = null; invalidate() }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val w = MeasureSpec.getSize(widthMeasureSpec)
        val h = MeasureSpec.getSize(heightMeasureSpec)
        val side = min(w, if (h == 0) w else h)
        setMeasuredDimension(side, side)
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val n = engine.size
        val avail = min(width, height) - 32f
        cellSize = avail / n
        boardLeft = (width - avail) / 2f
        boardTop = (height - avail) / 2f
        cellRect.set(boardLeft - 8f, boardTop - 8f, boardLeft + avail + 8f, boardTop + avail + 8f)
        canvas.drawRoundRect(cellRect, 28f, 28f, bgPaint)
        for (r in 0 until n) for (c in 0 until n) {
            val x = boardLeft + c * cellSize
            val y = boardTop + r * cellSize
            cellRect.set(x + 3f, y + 3f, x + cellSize - 3f, y + cellSize - 3f)
            canvas.drawRoundRect(cellRect, 14f, 14f, if ((r + c) % 2 == 0) cellEvenPaint else cellOddPaint)
            engine.board[r][c]?.let { drawGem(canvas, x + cellSize / 2f, y + cellSize / 2f, cellSize * 0.36f, it) }
            val pos = GridPos(r, c)
            if (pos == selected) canvas.drawRoundRect(cellRect, 14f, 14f, selectStroke)
            else if (hintPair != null && (pos == hintPair?.first || pos == hintPair?.second)) canvas.drawRoundRect(cellRect, 14f, 14f, hintStroke)
        }
    }

    private fun drawGem(canvas: Canvas, cx: Float, cy: Float, rad: Float, gem: GemCell) {
        path.reset()
        when (gem.color) {
            GemColor.RUBY -> {
                val k = rad * 0.55f
                path.moveTo(cx - k, cy - rad); path.lineTo(cx + k, cy - rad); path.lineTo(cx + rad, cy - k)
                path.lineTo(cx + rad, cy + k); path.lineTo(cx + k, cy + rad); path.lineTo(cx - k, cy + rad)
                path.lineTo(cx - rad, cy + k); path.lineTo(cx - rad, cy - k); path.close()
            }
            GemColor.SAPPHIRE -> {
                path.moveTo(cx, cy - rad); path.lineTo(cx + rad * 0.88f, cy - rad * 0.1f)
                path.lineTo(cx, cy + rad); path.lineTo(cx - rad * 0.88f, cy - rad * 0.1f); path.close()
            }
            GemColor.EMERALD -> {
                val w = rad * 0.78f; val h = rad * 0.92f; val cut = rad * 0.28f
                path.moveTo(cx - w + cut, cy - h); path.lineTo(cx + w - cut, cy - h); path.lineTo(cx + w, cy - h + cut)
                path.lineTo(cx + w, cy + h - cut); path.lineTo(cx + w - cut, cy + h); path.lineTo(cx - w + cut, cy + h)
                path.lineTo(cx - w, cy + h - cut); path.lineTo(cx - w, cy - h + cut); path.close()
            }
            GemColor.TOPAZ -> {
                path.moveTo(cx, cy - rad); path.lineTo(cx + rad, cy); path.lineTo(cx, cy + rad); path.lineTo(cx - rad, cy); path.close()
            }
            GemColor.AMETHYST -> {
                path.moveTo(cx, cy - rad); path.lineTo(cx + rad * 0.92f, cy - rad * 0.25f); path.lineTo(cx + rad * 0.6f, cy + rad * 0.85f)
                path.lineTo(cx, cy + rad); path.lineTo(cx - rad * 0.6f, cy + rad * 0.85f); path.lineTo(cx - rad * 0.92f, cy - rad * 0.25f); path.close()
            }
            GemColor.AQUA -> {
                path.moveTo(cx, cy - rad); path.lineTo(cx + rad * 0.88f, cy - rad * 0.5f); path.lineTo(cx + rad * 0.88f, cy + rad * 0.5f)
                path.lineTo(cx, cy + rad); path.lineTo(cx - rad * 0.88f, cy + rad * 0.5f); path.lineTo(cx - rad * 0.88f, cy - rad * 0.5f); path.close()
            }
        }
        fillPaint.color = gem.color.fillHex
        canvas.drawPath(path, fillPaint)
        canvas.drawPath(path, strokePaint)
        fillPaint.color = gem.color.highlightHex
        path.reset()
        path.moveTo(cx, cy - rad * 0.72f); path.lineTo(cx + rad * 0.42f, cy - rad * 0.12f)
        path.lineTo(cx, cy + rad * 0.08f); path.lineTo(cx - rad * 0.42f, cy - rad * 0.12f); path.close()
        canvas.drawPath(path, fillPaint)
        when (gem.special) {
            SpecialType.LINE_H -> canvas.drawLine(cx - rad * 0.7f, cy, cx + rad * 0.7f, cy, specialPaint)
            SpecialType.LINE_V -> canvas.drawLine(cx, cy - rad * 0.7f, cx, cy + rad * 0.7f, specialPaint)
            SpecialType.BOMB -> canvas.drawCircle(cx, cy, rad * 0.38f, specialPaint)
            SpecialType.NONE -> Unit
        }
    }

    private fun hitCell(x: Float, y: Float): GridPos? {
        if (cellSize <= 0f) return null
        val col = ((x - boardLeft) / cellSize).toInt()
        val row = ((y - boardTop) / cellSize).toInt()
        return if (row in 0 until engine.size && col in 0 until engine.size) GridPos(row, col) else null
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> { downX = event.x; downY = event.y; dragStart = hitCell(event.x, event.y); return true }
            MotionEvent.ACTION_UP -> {
                val start = dragStart ?: return false
                val dx = event.x - downX; val dy = event.y - downY
                if (abs(dx) > cellSize * 0.28f || abs(dy) > cellSize * 0.28f) {
                    val target = if (abs(dx) > abs(dy)) GridPos(start.row, start.col + if (dx > 0) 1 else -1)
                    else GridPos(start.row + if (dy > 0) 1 else -1, start.col)
                    trySwap(start, target)
                } else {
                    val prev = selected
                    selected = when {
                        prev == null -> start
                        prev == start -> null
                        engine.areAdjacent(prev, start) -> { trySwap(prev, start); null }
                        else -> start
                    }
                }
                dragStart = null; invalidate(); return true
            }
        }
        return super.onTouchEvent(event)
    }

    private fun trySwap(a: GridPos, b: GridPos) {
        if (b.row !in 0 until engine.size || b.col !in 0 until engine.size) return
        hintPair = null; selected = null
        val cleared = engine.swapAndResolve(a, b)
        if (cleared > 0) onMoveResolved?.invoke(cleared, engine.lastCombo) else onInvalidSwap?.invoke()
        invalidate()
    }
}
`,
  },
  {
    path: 'android/app/src/main/java/vn/kimcuongviet/game/MainActivity.kt',
    label: 'MainActivity.kt',
    category: 'kotlin',
    language: 'kotlin',
    description: 'Điều phối HUD điểm, kỷ lục SharedPreferences, âm thanh ToneGenerator và hộp thoại qua màn.',
    content: `package vn.kimcuongviet.game

import android.content.Context
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Bundle
import android.widget.Button
import android.widget.ProgressBar
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {

    private lateinit var boardView: DiamondBoardView
    private lateinit var txtScore: TextView
    private lateinit var txtBest: TextView
    private lateinit var txtLevel: TextView
    private lateinit var txtMoves: TextView
    private lateinit var txtStatus: TextView
    private lateinit var progressGoal: ProgressBar

    private val engine = DiamondBoardEngine(8)
    private var bestScore = 0
    private var isZenMode = false
    private var toneGenerator: ToneGenerator? = null

    private val prefs by lazy { getSharedPreferences("kim_cuong_viet_prefs", Context.MODE_PRIVATE) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)
        bestScore = prefs.getInt("best_score", 0)
        boardView = findViewById(R.id.boardView)
        txtScore = findViewById(R.id.txtScore)
        txtBest = findViewById(R.id.txtBest)
        txtLevel = findViewById(R.id.txtLevel)
        txtMoves = findViewById(R.id.txtMoves)
        txtStatus = findViewById(R.id.txtStatus)
        progressGoal = findViewById(R.id.progressGoal)
        boardView.engine = engine
        boardView.onMoveResolved = { cleared, combo ->
            playTone(if (combo >= 2) ToneGenerator.TONE_PROP_ACK else ToneGenerator.TONE_PROP_BEEP)
            if (engine.score > bestScore) { bestScore = engine.score; prefs.edit().putInt("best_score", bestScore).apply() }
            txtStatus.text = if (combo >= 2) "Combo x\$combo · Đã phá \$cleared viên" else "Đã phá \$cleared viên"
            updateHud(); checkEndState()
        }
        boardView.onInvalidSwap = { playTone(ToneGenerator.TONE_PROP_NACK); txtStatus.text = "Chưa tạo được hàng 3 viên cùng loại" }
        findViewById<Button>(R.id.btnHint).setOnClickListener {
            val hint = engine.findHint(); boardView.showHint(hint)
            txtStatus.text = if (hint != null) "Đã gợi ý cặp kim cương hợp lệ" else "Đang xáo lại bàn cờ"
        }
        findViewById<Button>(R.id.btnShuffle).setOnClickListener { engine.shuffleBoard(); boardView.clearHighlights(); txtStatus.text = "Đã xáo lại bàn cờ" }
        findViewById<Button>(R.id.btnMode).setOnClickListener { btn ->
            isZenMode = !isZenMode; (btn as Button).text = if (isZenMode) "Tự do" else "Vượt màn"
            engine.resetLevel(1, keepScore = false, zen = isZenMode); boardView.clearHighlights(); updateHud()
        }
        findViewById<Button>(R.id.btnRestart).setOnClickListener { engine.resetLevel(1, keepScore = false, zen = isZenMode); boardView.clearHighlights(); updateHud() }
        updateHud()
    }

    private fun updateHud() {
        txtScore.text = engine.score.toString(); txtBest.text = bestScore.toString()
        txtLevel.text = "Màn \${engine.level}"; txtMoves.text = if (engine.isZenMode) "∞" else engine.movesLeft.toString()
        progressGoal.progress = if (engine.isZenMode) 100 else ((engine.score.toFloat() / engine.targetScore) * 100).toInt().coerceIn(0, 100)
    }

    private fun checkEndState() {
        if (engine.isLevelCleared()) {
            AlertDialog.Builder(this).setTitle("Vượt màn \${engine.level}!").setMessage("Điểm hiện tại: \${engine.score}")
                .setCancelable(false).setPositiveButton("Màn \${engine.level + 1}") { _, _ ->
                    engine.resetLevel(engine.level + 1, keepScore = true, zen = false); boardView.clearHighlights(); updateHud()
                }.show()
        } else if (engine.isGameOver()) {
            AlertDialog.Builder(this).setTitle("Hết lượt đi").setMessage("Điểm: \${engine.score} · Kỷ lục: \$bestScore")
                .setCancelable(false).setPositiveButton("Chơi lại") { _, _ ->
                    engine.resetLevel(1, keepScore = false, zen = false); boardView.clearHighlights(); updateHud()
                }.show()
        }
    }

    private fun playTone(tone: Int) {
        try { if (toneGenerator == null) toneGenerator = ToneGenerator(AudioManager.STREAM_MUSIC, 35); toneGenerator?.startTone(tone, 90) } catch (_: Exception) {}
    }

    override fun onDestroy() { toneGenerator?.release(); toneGenerator = null; super.onDestroy() }
}
`,
  },
  {
    path: 'android/app/src/main/res/layout/activity_main.xml',
    label: 'activity_main.xml',
    category: 'layout',
    language: 'xml',
    description: 'Bố cục màn hình chính game Kim Cương Việt trên Android.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@color/arena_bg"
    android:orientation="vertical"
    android:padding="16dp">
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:gravity="center_vertical" android:orientation="horizontal">
        <TextView android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:text="@string/app_name" android:textColor="@color/white" android:textSize="20sp" android:textStyle="bold" />
        <TextView android:id="@+id/txtLevel" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="Màn 1" android:textColor="@color/accent_gold" android:textSize="14sp" android:textStyle="bold" />
    </LinearLayout>
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="12dp" android:background="@color/panel_surface" android:orientation="horizontal" android:padding="12dp">
        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical">
            <TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="Điểm" android:textColor="@color/text_muted" android:textSize="11sp" />
            <TextView android:id="@+id/txtScore" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="0" android:textColor="@color/white" android:textSize="22sp" android:textStyle="bold" />
        </LinearLayout>
        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical">
            <TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="Kỷ lục" android:textColor="@color/text_muted" android:textSize="11sp" />
            <TextView android:id="@+id/txtBest" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="0" android:textColor="@color/accent_gold" android:textSize="22sp" android:textStyle="bold" />
        </LinearLayout>
        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:gravity="end" android:orientation="vertical">
            <TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="Lượt còn" android:textColor="@color/text_muted" android:textSize="11sp" />
            <TextView android:id="@+id/txtMoves" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="22" android:textColor="@color/accent_sky" android:textSize="22sp" android:textStyle="bold" />
        </LinearLayout>
    </LinearLayout>
    <ProgressBar android:id="@+id/progressGoal" style="?android:attr/progressBarStyleHorizontal" android:layout_width="match_parent" android:layout_height="8dp" android:layout_marginTop="10dp" android:max="100" android:progress="0" android:progressTint="@color/accent_gold" />
    <TextView android:id="@+id/txtStatus" android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="8dp" android:gravity="center" android:text="Chạm hoặc vuốt để ghép 3 viên kim cương trở lên" android:textColor="@color/text_muted" android:textSize="12sp" />
    <FrameLayout android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:gravity="center">
        <vn.kimcuongviet.game.DiamondBoardView android:id="@+id/boardView" android:layout_width="match_parent" android:layout_height="match_parent" android:layout_gravity="center" />
    </FrameLayout>
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal">
        <Button android:id="@+id/btnHint" android:layout_width="0dp" android:layout_height="48dp" android:layout_weight="1" android:text="Gợi ý" android:textSize="12sp" />
        <Button android:id="@+id/btnShuffle" android:layout_width="0dp" android:layout_height="48dp" android:layout_marginStart="6dp" android:layout_weight="1" android:text="Xáo lại" android:textSize="12sp" />
        <Button android:id="@+id/btnMode" android:layout_width="0dp" android:layout_height="48dp" android:layout_marginStart="6dp" android:layout_weight="1" android:text="Vượt màn" android:textSize="12sp" />
        <Button android:id="@+id/btnRestart" android:layout_width="0dp" android:layout_height="48dp" android:layout_marginStart="6dp" android:layout_weight="1" android:text="Chơi lại" android:textSize="12sp" />
    </LinearLayout>
</LinearLayout>
`,
  },
  {
    path: 'android/app/src/main/res/values/strings.xml',
    label: 'strings.xml',
    category: 'layout',
    language: 'xml',
    description: 'Tên ứng dụng tiếng Việt.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Kim Cương Việt</string>
</resources>
`,
  },
  {
    path: 'android/app/src/main/res/values/colors.xml',
    label: 'colors.xml',
    category: 'layout',
    language: 'xml',
    description: 'Bảng màu sapphire-obsidian cho ứng dụng Android.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="arena_bg">#0B1220</color>
    <color name="panel_surface">#111B2E</color>
    <color name="accent_gold">#F59E0B</color>
    <color name="accent_sky">#38BDF8</color>
    <color name="text_muted">#94A3B8</color>
    <color name="white">#FFFFFF</color>
</resources>
`,
  },
  {
    path: 'android/app/src/main/res/values/themes.xml',
    label: 'themes.xml',
    category: 'layout',
    language: 'xml',
    description: 'Chủ đề Material 3 Dark cho game Kim Cương Việt.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.KimCuongViet" parent="Theme.Material3.Dark.NoActionBar">
        <item name="colorPrimary">@color/accent_gold</item>
        <item name="android:statusBarColor">@color/arena_bg</item>
        <item name="android:navigationBarColor">@color/arena_bg</item>
    </style>
</resources>
`,
  },
  {
    path: 'scripts/verify-theos.sh',
    label: 'verify-theos.sh',
    category: 'script',
    language: 'bash',
    description: 'Script xác minh biến $THEOS, Java và Gradle trên máy ảo Linux.',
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
];
