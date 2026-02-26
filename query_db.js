
const supabaseUrl = "https://dekelkpmdmskcewkwmqb.supabase.co";
const serviceRoleKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzAyMDMyNiwiZXhwIjoyMDgyNTk2MzI2fQ.5MoHKZF3GDyvRRJ25rOFEWGSX0DRKdIuDq3vP53BG84";

async function query() {
    try {
        console.log("Checking payment methods across all orders...");
        const resp = await fetch(`${supabaseUrl}/rest/v1/orders?select=payment_method_at_order_time`, {
            headers: { "apikey": serviceRoleKey, "Authorization": `Bearer ${serviceRoleKey}` }
        });
        const data = await resp.json();
        const stats = data.reduce((acc, obj) => {
            acc[obj.payment_method_at_order_time] = (acc[obj.payment_method_at_order_time] || 0) + 1;
            return acc;
        }, {});
        console.log("Stats:", stats);
    } catch (e) {
        console.error("Error:", e);
    }
}

query();
