/**
 * Direct lockout clearing script using Supabase client
 * Run: npx tsx apps/web-admin/scripts/clear-lockout-direct.ts <email>
 */

import { createAdminClient } from "@glanz/supabase-client";

const email = process.argv[2];

if (!email) {
  console.error("❌ Usage: npx tsx apps/web-admin/scripts/clear-lockout-direct.ts <email>");
  console.error("   Example: npx tsx apps/web-admin/scripts/clear-lockout-direct.ts admin@example.com");
  process.exit(1);
}

async function clearLockout() {
  try {
    const supabase = createAdminClient();
    
    console.log(`🔓 Clearing lockout for: ${email}...`);
    
    // Clear lockout
    const { error, data } = await supabase
      .from("login_attempts")
      .update({
        lockout_until: null,
        attempt_count: 0,
      })
      .eq("email", email.toLowerCase())
      .select();

    if (error) {
      console.error("❌ Error:", error.message);
      process.exit(1);
    }

    if (data && data.length > 0) {
      console.log(`✅ Lockout cleared! ${data.length} record(s) updated.`);
      console.log(`\n🎉 You can now try logging in again!`);
    } else {
      console.log(`ℹ️  No lockout records found for ${email}. You should be able to login.`);
    }
  } catch (error: any) {
    console.error("❌ Failed to clear lockout:", error.message);
    process.exit(1);
  }
}

clearLockout();
