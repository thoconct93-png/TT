package vn.kimcuongviet.game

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

    private val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#111B2E")
    }
    private val cellEvenPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#16233B")
    }
    private val cellOddPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#131F35")
    }
    private val selectStroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 6f
        color = Color.parseColor("#F59E0B")
    }
    private val hintStroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 5f
        color = Color.parseColor("#38BDF8")
    }
    private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 2.5f
        color = Color.argb(120, 255, 255, 255)
    }
    private val specialPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 5f
        color = Color.WHITE
    }
    private val cellRect = RectF()
    private val path = Path()

    fun showHint(pair: HintPair?) {
        hintPair = pair
        invalidate()
    }

    fun clearHighlights() {
        selected = null
        hintPair = null
        invalidate()
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val w = MeasureSpec.getSize(widthMeasureSpec)
        val h = MeasureSpec.getSize(heightMeasureSpec)
        val side = min(w, if (h == 0) w else h)
        setMeasuredDimension(side, side)
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val n = engine.size
        val padding = 16f
        val avail = min(width, height) - padding * 2
        cellSize = avail / n
        boardLeft = (width - avail) / 2f
        boardTop = (height - avail) / 2f

        cellRect.set(boardLeft - 8f, boardTop - 8f, boardLeft + avail + 8f, boardTop + avail + 8f)
        canvas.drawRoundRect(cellRect, 28f, 28f, bgPaint)

        for (r in 0 until n) {
            for (c in 0 until n) {
                val x = boardLeft + c * cellSize
                val y = boardTop + r * cellSize
                val inset = 3f
                cellRect.set(x + inset, y + inset, x + cellSize - inset, y + cellSize - inset)
                canvas.drawRoundRect(
                    cellRect,
                    14f,
                    14f,
                    if ((r + c) % 2 == 0) cellEvenPaint else cellOddPaint
                )

                val gem = engine.board[r][c]
                if (gem != null) {
                    drawGem(canvas, x + cellSize / 2f, y + cellSize / 2f, cellSize * 0.36f, gem)
                }

                val pos = GridPos(r, c)
                if (pos == selected) {
                    canvas.drawRoundRect(cellRect, 14f, 14f, selectStroke)
                } else if (hintPair != null && (pos == hintPair?.first || pos == hintPair?.second)) {
                    canvas.drawRoundRect(cellRect, 14f, 14f, hintStroke)
                }
            }
        }
    }

    private fun drawGem(canvas: Canvas, cx: Float, cy: Float, rad: Float, gem: GemCell) {
        path.reset()
        when (gem.color) {
            GemColor.RUBY -> {
                // Octagon ruby
                val k = rad * 0.55f
                path.moveTo(cx - k, cy - rad)
                path.lineTo(cx + k, cy - rad)
                path.lineTo(cx + rad, cy - k)
                path.lineTo(cx + rad, cy + k)
                path.lineTo(cx + k, cy + rad)
                path.lineTo(cx - k, cy + rad)
                path.lineTo(cx - rad, cy + k)
                path.lineTo(cx - rad, cy - k)
                path.close()
            }
            GemColor.SAPPHIRE -> {
                // Brilliant kite diamond
                path.moveTo(cx, cy - rad)
                path.lineTo(cx + rad * 0.88f, cy - rad * 0.1f)
                path.lineTo(cx, cy + rad)
                path.lineTo(cx - rad * 0.88f, cy - rad * 0.1f)
                path.close()
            }
            GemColor.EMERALD -> {
                // Emerald cut rectangle
                val w = rad * 0.78f
                val h = rad * 0.92f
                val cut = rad * 0.28f
                path.moveTo(cx - w + cut, cy - h)
                path.lineTo(cx + w - cut, cy - h)
                path.lineTo(cx + w, cy - h + cut)
                path.lineTo(cx + w, cy + h - cut)
                path.lineTo(cx + w - cut, cy + h)
                path.lineTo(cx - w + cut, cy + h)
                path.lineTo(cx - w, cy + h - cut)
                path.lineTo(cx - w, cy - h + cut)
                path.close()
            }
            GemColor.TOPAZ -> {
                // Classic rhombus
                path.moveTo(cx, cy - rad)
                path.lineTo(cx + rad, cy)
                path.lineTo(cx, cy + rad)
                path.lineTo(cx - rad, cy)
                path.close()
            }
            GemColor.AMETHYST -> {
                // Shield crystal
                path.moveTo(cx, cy - rad)
                path.lineTo(cx + rad * 0.92f, cy - rad * 0.25f)
                path.lineTo(cx + rad * 0.6f, cy + rad * 0.85f)
                path.lineTo(cx, cy + rad)
                path.lineTo(cx - rad * 0.6f, cy + rad * 0.85f)
                path.lineTo(cx - rad * 0.92f, cy - rad * 0.25f)
                path.close()
            }
            GemColor.AQUA -> {
                // Hexagon
                path.moveTo(cx, cy - rad)
                path.lineTo(cx + rad * 0.88f, cy - rad * 0.5f)
                path.lineTo(cx + rad * 0.88f, cy + rad * 0.5f)
                path.lineTo(cx, cy + rad)
                path.lineTo(cx - rad * 0.88f, cy + rad * 0.5f)
                path.lineTo(cx - rad * 0.88f, cy - rad * 0.5f)
                path.close()
            }
        }

        fillPaint.color = gem.color.fillHex
        canvas.drawPath(path, fillPaint)
        canvas.drawPath(path, strokePaint)

        // Top facet highlight
        fillPaint.color = gem.color.highlightHex
        path.reset()
        path.moveTo(cx, cy - rad * 0.72f)
        path.lineTo(cx + rad * 0.42f, cy - rad * 0.12f)
        path.lineTo(cx, cy + rad * 0.08f)
        path.lineTo(cx - rad * 0.42f, cy - rad * 0.12f)
        path.close()
        canvas.drawPath(path, fillPaint)

        // Special marker
        when (gem.special) {
            SpecialType.LINE_H -> {
                canvas.drawLine(cx - rad * 0.7f, cy, cx + rad * 0.7f, cy, specialPaint)
            }
            SpecialType.LINE_V -> {
                canvas.drawLine(cx, cy - rad * 0.7f, cx, cy + rad * 0.7f, specialPaint)
            }
            SpecialType.BOMB -> {
                canvas.drawCircle(cx, cy, rad * 0.38f, specialPaint)
            }
            SpecialType.NONE -> Unit
        }
    }

    private fun hitCell(x: Float, y: Float): GridPos? {
        if (cellSize <= 0f) return null
        val col = ((x - boardLeft) / cellSize).toInt()
        val row = ((y - boardTop) / cellSize).toInt()
        return if (row in 0 until engine.size && col in 0 until engine.size) {
            GridPos(row, col)
        } else null
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                downX = event.x
                downY = event.y
                dragStart = hitCell(event.x, event.y)
                return true
            }
            MotionEvent.ACTION_UP -> {
                val start = dragStart ?: return false
                val dx = event.x - downX
                val dy = event.y - downY
                val threshold = cellSize * 0.28f

                if (abs(dx) > threshold || abs(dy) > threshold) {
                    val target = if (abs(dx) > abs(dy)) {
                        GridPos(start.row, start.col + if (dx > 0) 1 else -1)
                    } else {
                        GridPos(start.row + if (dy > 0) 1 else -1, start.col)
                    }
                    trySwap(start, target)
                } else {
                    val prev = selected
                    if (prev == null) {
                        selected = start
                    } else if (prev == start) {
                        selected = null
                    } else if (engine.areAdjacent(prev, start)) {
                        trySwap(prev, start)
                    } else {
                        selected = start
                    }
                }
                dragStart = null
                invalidate()
                return true
            }
        }
        return super.onTouchEvent(event)
    }

    private fun trySwap(a: GridPos, b: GridPos) {
        if (b.row !in 0 until engine.size || b.col !in 0 until engine.size) return
        hintPair = null
        selected = null
        val cleared = engine.swapAndResolve(a, b)
        if (cleared > 0) {
            onMoveResolved?.invoke(cleared, engine.lastCombo)
        } else {
            onInvalidSwap?.invoke()
        }
        invalidate()
    }
}
