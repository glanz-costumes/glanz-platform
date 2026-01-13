/**
 * Clear lockout script - Node.js version
 * Run: node apps/web-admin/scripts/clear-lockout.js YOUR_EMAIL@example.com
 * 
 * Make sure you have SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your .env
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env.local') });

const { createClient } = require('@supabase/supabase-js');

const email = process.argv[2];

if (!email) {
  console.error('❌ Usage: node apps/web-admin/scripts/clear-lockout.js <email>');
  console.error('   Example: node apps/web-admin/scripts/clear-lockout.js admin@example.com');
  process.exit(1);
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials!');
  console.error('   Make sure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function clearLockout() {
  try {
    console.log(`🔓 Clearing lockout for: ${email}...`);
    
    const { error, data } = await supabase
      .from('login_attempts')
      .update({
        lockout_until: null,
        attempt_count: 0,
      })
      .eq('email', email.toLowerCase())
      .select();

    if (error) {
      console.error('❌ Error:', error.message);
      process.exit(1);
    }

    if (data && data.length > 0) {
      console.log(`✅ Lockout cleared! ${data.length} record(s) updated.`);
      console.log(`\n🎉 You can now try logging in again!`);
    } else {
      console.log(`ℹ️  No lockout records found for ${email}. You should be able to login.`);
    }
  } catch (error) {
    console.error('❌ Failed to clear lockout:', error.message);
    process.exit(1);
  }
}

clearLockout();
