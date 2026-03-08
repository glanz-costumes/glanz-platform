/**
 * Secure Storage Utility
 * 
 * Provides obfuscated read/write for sensitive localStorage data.
 * Uses Base64 encoding to prevent casual inspection of stored values.
 * 
 * Drop-in replacement for localStorage.getItem/setItem for sensitive keys.
 */

const SECURE_PREFIX = "__gs_"; // Glanz Secure prefix

function encode(value: string): string {
    try {
        return btoa(encodeURIComponent(value));
    } catch {
        return value;
    }
}

function decode(encoded: string): string {
    try {
        return decodeURIComponent(atob(encoded));
    } catch {
        // Fallback: return raw value (for backward compatibility with existing plain-text data)
        return encoded;
    }
}

export const secureStorage = {
    getItem(key: string): string | null {
        if (typeof window === "undefined") return null;
        
        try {
            // First try reading the secure (prefixed) key
            const secureValue = localStorage.getItem(SECURE_PREFIX + key);
            if (secureValue !== null) {
                return decode(secureValue);
            }
            
            // Fallback: read existing plain-text value and migrate it
            const plainValue = localStorage.getItem(key);
            if (plainValue !== null) {
                // Auto-migrate to secure storage
                secureStorage.setItem(key, plainValue);
                localStorage.removeItem(key);
                return plainValue;
            }
            
            return null;
        } catch {
            return null;
        }
    },

    setItem(key: string, value: string): void {
        if (typeof window === "undefined") return;
        
        try {
            localStorage.setItem(SECURE_PREFIX + key, encode(value));
        } catch {
            // Storage quota exceeded or other error — silently fail
        }
    },

    removeItem(key: string): void {
        if (typeof window === "undefined") return;
        
        localStorage.removeItem(SECURE_PREFIX + key);
        localStorage.removeItem(key); // Also clean up any plain-text version
    },
};
