package vn.kimcuongviet.game

enum class GemColor(val fillHex: Int, val highlightHex: Int, val shadowHex: Int) {
    RUBY(0xFFE11D48.toInt(), 0xFFFDA4AF.toInt(), 0xFF881337.toInt()),
    SAPPHIRE(0xFF0284C7.toInt(), 0xFF7DD3FC.toInt(), 0xFF0C4A6E.toInt()),
    EMERALD(0xFF059669.toInt(), 0xFF6EE7B7.toInt(), 0xFF064E3B.toInt()),
    TOPAZ(0xFFD97706.toInt(), 0xFFFDE68A.toInt(), 0xFF78350F.toInt()),
    AMETHYST(0xFF7C3AED.toInt(), 0xFFC4B5FD.toInt(), 0xFF4C1D95.toInt()),
    AQUA(0xFF0891B2.toInt(), 0xFF67E8F9.toInt(), 0xFF164E63.toInt())
}

enum class SpecialType {
    NONE,
    LINE_H,
    LINE_V,
    BOMB
}

data class GemCell(
    val id: Int,
    val color: GemColor,
    val special: SpecialType = SpecialType.NONE
)

data class GridPos(val row: Int, val col: Int)

data class HintPair(val first: GridPos, val second: GridPos)

data class GameStats(
    val score: Int,
    val bestScore: Int,
    val level: Int,
    val targetScore: Int,
    val movesLeft: Int,
    val lastCombo: Int,
    val status: String
)
