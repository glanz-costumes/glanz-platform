/**
 * Color name to hex code mapping utility
 * Maps common color names to their hex codes for UI display
 */

const COLOR_MAP: Record<string, string> = {
    // Basic colors
    "red": "#EF4444",
    "blue": "#3B82F6",
    "green": "#10B981",
    "yellow": "#F59E0B",
    "orange": "#F97316",
    "purple": "#8B5CF6",
    "pink": "#EC4899",
    "black": "#111827",
    "white": "#FFFFFF",
    "gray": "#6B7280",
    "grey": "#6B7280",
    "brown": "#92400E",
    "beige": "#F5F5DC",
    "navy": "#1E3A8A",
    "maroon": "#991B1B",
    "teal": "#14B8A6",
    "cyan": "#06B6D4",
    "lime": "#84CC16",
    "indigo": "#6366F1",
    "violet": "#7C3AED",
    "magenta": "#D946EF",
    "amber": "#F59E0B",
    "emerald": "#10B981",
    "rose": "#F43F5E",
    "sky": "#0EA5E9",
    "slate": "#64748B",
    "zinc": "#71717A",
    "neutral": "#737373",
    "stone": "#78716C",
    
    // Common color variations
    "ocean blue": "#2563EB",
    "rose red": "#E11D48",
    "forest green": "#059669",
    "royal blue": "#1D4ED8",
    "crimson": "#DC2626",
    "gold": "#D97706",
    "silver": "#9CA3AF",
    "bronze": "#92400E",
    "ivory": "#FFFBEB",
    "cream": "#FEF3C7",
    "pearl": "#F5F5F0",
    "charcoal": "#374151",
    "burgundy": "#7F1D1D",
    "wine": "#991B1B",
    "coral": "#F87171",
    "salmon": "#FB7185",
    "mint": "#6EE7B7",
    "turquoise": "#14B8A6",
    "lavender": "#C4B5FD",
    "plum": "#7C3AED",
    "olive": "#65A30D",
    "khaki": "#A3A3A3",
    "tan": "#D4A574",
    "coffee": "#78350F",
    "chocolate": "#92400E",
    "default": "#111827",
};

/**
 * Get hex color code from color name
 * @param colorName - The color name (case-insensitive)
 * @returns Hex color code or default gray if not found
 */
export function getColorCode(colorName: string | null | undefined): string {
    if (!colorName) return "#111827";
    
    const normalized = colorName.toLowerCase().trim();
    
    // Direct match
    if (COLOR_MAP[normalized]) {
        return COLOR_MAP[normalized];
    }
    
    // Try to find partial match (e.g., "dark blue" -> "blue")
    const words = normalized.split(/\s+/);
    for (const word of words) {
        if (COLOR_MAP[word]) {
            return COLOR_MAP[word];
        }
    }
    
    // Try to parse as hex code if it's already a hex
    if (normalized.startsWith("#") && /^#[0-9A-Fa-f]{6}$/.test(normalized)) {
        return normalized;
    }
    
    // Default fallback
    return "#111827";
}

/**
 * Check if a string is a valid hex color
 */
export function isValidHexColor(color: string): boolean {
    return /^#[0-9A-Fa-f]{6}$/i.test(color);
}
