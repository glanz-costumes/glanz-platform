/**
 * Auth Cache - Performance Optimization
 * Caches admin verification results to reduce database queries
 * Cache TTL: 60 seconds
 */

interface CachedAuth {
  user: { id: string; email: string };
  expires: number;
}

const authCache = new Map<string, CachedAuth>();
const CACHE_TTL_MS = 60 * 1000; // 60 seconds

/**
 * Get cached admin user or verify and cache
 */
export async function getCachedAdmin(
  request: Request,
  supabase: any
): Promise<{ user: { id: string; email: string } } | { error: string; status: number }> {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { error: "Unauthorized", status: 401 };
  }

  const token = authHeader.substring(7);
  
  // Check cache
  const cached = authCache.get(token);
  if (cached && cached.expires > Date.now()) {
    return { user: cached.user };
  }

  // Verify admin (original logic)
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return { error: "Invalid token", status: 401 };
  }

  const { data: adminUser, error: userError } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (userError || !adminUser) {
    return { error: "Forbidden", status: 403 };
  }

  if (adminUser.role !== "admin") {
    return { error: "Forbidden", status: 403 };
  }

  // Cache the result
  authCache.set(token, {
    user: { id: user.id, email: user.email || "" },
    expires: Date.now() + CACHE_TTL_MS,
  });

  // Cleanup expired entries periodically (every 5 minutes)
  if (Math.random() < 0.01) { // 1% chance on each call
    const now = Date.now();
    for (const [key, value] of authCache.entries()) {
      if (value.expires <= now) {
        authCache.delete(key);
      }
    }
  }

  return { user: { id: user.id, email: user.email || "" } };
}

/**
 * Clear auth cache for a specific token (on logout)
 */
export function clearAuthCache(token: string): void {
  authCache.delete(token);
}

/**
 * Clear all auth cache
 */
export function clearAllAuthCache(): void {
  authCache.clear();
}
