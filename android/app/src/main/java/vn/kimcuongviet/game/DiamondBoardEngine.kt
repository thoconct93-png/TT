package vn.kimcuongviet.game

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

    init {
        resetLevel(1, keepScore = false, zen = false)
    }

    fun resetLevel(newLevel: Int, keepScore: Boolean, zen: Boolean) {
        level = newLevel
        isZenMode = zen
        if (!keepScore) score = 0
        targetScore = score + 1000 + (newLevel - 1) * 450
        movesLeft = (22 - (newLevel - 1) / 2).coerceAtLeast(14)
        lastCombo = 0
        generatePlayableBoard()
    }

    private fun randomGem(color: GemColor = colors[Random.nextInt(colors.size)]): GemCell {
        return GemCell(id = nextId++, color = color)
    }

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
                        )
                    ) {
                        picked = colors[Random.nextInt(colors.size)]
                        guard++
                    }
                    board[r][c] = randomGem(picked)
                }
            }
            attempts++
        } while (findHint() == null && attempts < 20)
    }

    fun areAdjacent(a: GridPos, b: GridPos): Boolean {
        return abs(a.row - b.row) + abs(a.col - b.col) == 1
    }

    fun swapAndResolve(a: GridPos, b: GridPos): Int {
        if (!areAdjacent(a, b)) return 0
        if (a.row !in 0 until size || a.col !in 0 until size) return 0
        if (b.row !in 0 until size || b.col !in 0 until size) return 0

        swapRaw(a, b)
        val initialGroups = findMatchGroups()
        if (initialGroups.isEmpty()) {
            swapRaw(a, b)
            return 0
        }

        if (!isZenMode && movesLeft > 0) {
            movesLeft--
        }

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
                    val anchor = if (group.cells.contains(b)) b
                    else if (group.cells.contains(a)) a
                    else group.cells[group.cells.size / 2]

                    val originColor = board[anchor.row][anchor.col]?.color ?: colors[0]
                    val special = when {
                        group.cells.size >= 5 -> SpecialType.BOMB
                        group.isHorizontal -> SpecialType.LINE_H
                        else -> SpecialType.LINE_V
                    }
                    spawnSpecials[anchor] = GemCell(id = nextId++, color = originColor, special = special)
                }
            }

            // Expand line/bomb triggers
            val queue = ArrayDeque(toClear)
            while (queue.isNotEmpty()) {
                val p = queue.removeFirst()
                val cell = board[p.row][p.col] ?: continue
                when (cell.special) {
                    SpecialType.LINE_H -> {
                        for (c in 0 until size) {
                            val np = GridPos(p.row, c)
                            if (toClear.add(np)) queue.add(np)
                        }
                    }
                    SpecialType.LINE_V -> {
                        for (r in 0 until size) {
                            val np = GridPos(r, p.col)
                            if (toClear.add(np)) queue.add(np)
                        }
                    }
                    SpecialType.BOMB -> {
                        for (dr in -1..1) {
                            for (dc in -1..1) {
                                val nr = p.row + dr
                                val nc = p.col + dc
                                if (nr in 0 until size && nc in 0 until size) {
                                    val np = GridPos(nr, nc)
                                    if (toClear.add(np)) queue.add(np)
                                }
                            }
                        }
                    }
                    SpecialType.NONE -> Unit
                }
            }

            for (pos in toClear) {
                board[pos.row][pos.col] = null
            }
            for ((pos, specialGem) in spawnSpecials) {
                board[pos.row][pos.col] = specialGem
            }

            totalCleared += toClear.size
            score += toClear.size * 15 * combo
            applyGravityAndRefill()
            groups = findMatchGroups()
        }

        lastCombo = combo
        if (findHint() == null) {
            shuffleBoard()
        }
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

        // Horizontal runs
        for (r in 0 until size) {
            var runStart = 0
            for (c in 1..size) {
                val prev = board[r][c - 1]?.color
                val curr = if (c < size) board[r][c]?.color else null
                if (curr == null || curr != prev) {
                    val len = c - runStart
                    if (prev != null && len >= 3) {
                        groups.add(MatchGroup((runStart until c).map { GridPos(r, it) }, true))
                    }
                    runStart = c
                }
            }
        }

        // Vertical runs
        for (c in 0 until size) {
            var runStart = 0
            for (r in 1..size) {
                val prev = board[r - 1][c]?.color
                val curr = if (r < size) board[r][c]?.color else null
                if (curr == null || curr != prev) {
                    val len = r - runStart
                    if (prev != null && len >= 3) {
                        groups.add(MatchGroup((runStart until r).map { GridPos(it, c) }, false))
                    }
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
            for (r in writeRow downTo 0) {
                board[r][c] = randomGem()
            }
        }
    }

    fun findHint(): HintPair? {
        for (r in 0 until size) {
            for (c in 0 until size) {
                val p = GridPos(r, c)
                val neighbors = listOf(GridPos(r, c + 1), GridPos(r + 1, c))
                for (n in neighbors) {
                    if (n.row in 0 until size && n.col in 0 until size) {
                        swapRaw(p, n)
                        val valid = findMatchGroups().isNotEmpty()
                        swapRaw(p, n)
                        if (valid) return HintPair(p, n)
                    }
                }
            }
        }
        return null
    }

    fun shuffleBoard() {
        val pool = mutableListOf<GemCell>()
        for (r in 0 until size) {
            for (c in 0 until size) {
                board[r][c]?.let { pool.add(it) }
            }
        }
        var attempts = 0
        do {
            pool.shuffle()
            var idx = 0
            for (r in 0 until size) {
                for (c in 0 until size) {
                    board[r][c] = pool[idx++]
                }
            }
            attempts++
        } while ((findMatchGroups().isNotEmpty() || findHint() == null) && attempts < 20)

        if (findMatchGroups().isNotEmpty() || findHint() == null) {
            generatePlayableBoard()
        }
    }

    fun isLevelCleared(): Boolean = !isZenMode && score >= targetScore
    fun isGameOver(): Boolean = !isZenMode && movesLeft <= 0 && score < targetScore
}
