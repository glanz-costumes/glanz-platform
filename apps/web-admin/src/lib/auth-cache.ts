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
  // FIXED: Improved authorization header validation
  const authHeader = request.headers.get("authorization");
  
  if (!authHeader) {
    console.error("[Auth Cache] Missing authorization header");
    return { error: "Unauthorized - Missing authorization header", status: 401 };
  }

  if (!authHeader.startsWith("Bearer ")) {
    console.error("[Auth Cache] Invalid authorization header format");
    return { error: "Unauthorized - Invalid token format", status: 401 };
  }

  const token = authHeader.substring(7).trim();
  
  if (!token || token.length === 0) {
    console.error("[Auth Cache] Empty token");
    return { error: "Unauthorized - Empty token", status: 401 };
  }
  
  // Check cache first (before any async operations to prevent race conditions)
  const cached = authCache.get(token);
  if (cached && cached.expires > Date.now()) {
    return { user: cached.user };
  }

  // Verify admin - declare user variable outside try block to fix scope issue
  let verifiedUser: { id: string; email: string } | null = null;
  
  try {
    // FIXED: Use admin client's auth.admin.getUser for service role key compatibility
    // For admin client, we can verify tokens using auth.admin.getUser
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.error("[Auth Cache] Token verification failed:", authError?.message);
      return { error: "Invalid token", status: 401 };
    }

    // Verify user exists and is admin
    const { data: adminUser, error: userError } = await supabase
      .from("users")
      .select("id, role, email")
      .eq("id", user.id)
      .single();

    if (userError || !adminUser) {
      console.error("[Auth Cache] User lookup failed:", userError?.message);
      return { error: "Forbidden", status: 403 };
    }

    if (adminUser.role !== "admin") {
      console.error("[Auth Cache] User is not admin, role:", adminUser.role);
      return { error: "Forbidden", status: 403 };
    }

    // FIXED: Store verified user in variable accessible outside try block
    verifiedUser = {
      id: user.id,
      email: user.email || adminUser.email || "",
    };
  } catch (error: any) {
    console.error("[Auth Cache] Auth verification error:", error);
    console.error("[Auth Cache] Error details:", error.message, error.stack);
    return { error: "Authentication failed", status: 401 };
  }

  // FIXED: Verify user was successfully authenticated before caching
  if (!verifiedUser) {
    console.error("[Auth Cache] User verification failed - no user object");
    return { error: "Authentication failed", status: 401 };
  }

  // Cache the result (only after successful verification)
  authCache.set(token, {
    user: verifiedUser,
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

  return { user: verifiedUser };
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
