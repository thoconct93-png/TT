package vn.kimcuongviet.game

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

    private val prefs by lazy {
        getSharedPreferences("kim_cuong_viet_prefs", Context.MODE_PRIVATE)
    }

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
            if (engine.score > bestScore) {
                bestScore = engine.score
                prefs.edit().putInt("best_score", bestScore).apply()
            }
            txtStatus.text = if (combo >= 2) "Combo x$combo · Đã phá $cleared viên" else "Đã phá $cleared viên"
            updateHud()
            checkEndState()
        }
        boardView.onInvalidSwap = {
            playTone(ToneGenerator.TONE_PROP_NACK)
            txtStatus.text = "Chưa tạo được hàng 3 viên cùng loại"
        }

        findViewById<Button>(R.id.btnHint).setOnClickListener {
            val hint = engine.findHint()
            boardView.showHint(hint)
            txtStatus.text = if (hint != null) "Đã gợi ý cặp kim cương hợp lệ" else "Đang xáo lại bàn cờ"
        }

        findViewById<Button>(R.id.btnShuffle).setOnClickListener {
            engine.shuffleBoard()
            boardView.clearHighlights()
            txtStatus.text = "Đã xáo lại bàn cờ"
        }

        findViewById<Button>(R.id.btnMode).setOnClickListener { btn ->
            isZenMode = !isZenMode
            (btn as Button).text = if (isZenMode) "Tự do" else "Vượt màn"
            engine.resetLevel(1, keepScore = false, zen = isZenMode)
            boardView.clearHighlights()
            txtStatus.text = if (isZenMode) "Chế độ tự do: không giới hạn lượt" else "Chế độ vượt màn"
            updateHud()
        }

        findViewById<Button>(R.id.btnRestart).setOnClickListener {
            engine.resetLevel(1, keepScore = false, zen = isZenMode)
            boardView.clearHighlights()
            txtStatus.text = "Ván mới đã sẵn sàng"
            updateHud()
        }

        updateHud()
    }

    private fun updateHud() {
        txtScore.text = engine.score.toString()
        txtBest.text = bestScore.toString()
        txtLevel.text = "Màn ${engine.level}"
        txtMoves.text = if (engine.isZenMode) "∞" else engine.movesLeft.toString()
        val pct = if (engine.isZenMode) 100 else ((engine.score.toFloat() / engine.targetScore) * 100).toInt().coerceIn(0, 100)
        progressGoal.progress = pct
    }

    private fun checkEndState() {
        when {
            engine.isLevelCleared() -> {
                AlertDialog.Builder(this)
                    .setTitle("Vượt màn ${engine.level}!")
                    .setMessage("Điểm hiện tại: ${engine.score}. Bạn muốn sang màn tiếp theo?")
                    .setCancelable(false)
                    .setPositiveButton("Màn ${engine.level + 1}") { _, _ ->
                        engine.resetLevel(engine.level + 1, keepScore = true, zen = false)
                        boardView.clearHighlights()
                        updateHud()
                    }
                    .show()
            }
            engine.isGameOver() -> {
                AlertDialog.Builder(this)
                    .setTitle("Hết lượt đi")
                    .setMessage("Điểm của bạn: ${engine.score} · Kỷ lục: $bestScore")
                    .setCancelable(false)
                    .setPositiveButton("Chơi lại") { _, _ ->
                        engine.resetLevel(1, keepScore = false, zen = false)
                        boardView.clearHighlights()
                        updateHud()
                    }
                    .show()
            }
        }
    }

    private var toneGenerator: ToneGenerator? = null

    private fun playTone(tone: Int) {
        try {
            if (toneGenerator == null) {
                toneGenerator = ToneGenerator(AudioManager.STREAM_MUSIC, 35)
            }
            toneGenerator?.startTone(tone, 90)
        } catch (_: Exception) {
            // Audio optional on devices without mixer
        }
    }

    override fun onDestroy() {
        toneGenerator?.release()
        toneGenerator = null
        super.onDestroy()
    }
}
