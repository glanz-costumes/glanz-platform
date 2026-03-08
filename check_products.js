
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://dekelkpmdmskcewkwmqb.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzAyMDMyNiwiZXhwIjoyMDgyNTk2MzI2fQ.5MoHKZF3GDyvRRJ25rOFEWGSX0DRKdIuDq3vP53BG84';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkProducts() {
  try {
    const { data: silkSaree, error: err1 } = await supabase
      .from('products')
      .select('*, variants:product_variants(*), colors:product_colors(*), sizes:product_sizes(*)')
      .ilike('name', '%Silk Sareee part 02%');
    
    if (err1) console.error('Error fetching Silk Saree:', err1);

    const { data: shirt, error: err2 } = await supabase
      .from('products')
      .select('*, variants:product_variants(*), colors:product_colors(*), sizes:product_sizes(*)')
      .ilike('name', '%Slim Fit Solid Cotton Shirt%');
    
    if (err2) console.error('Error fetching Shirt:', err2);

    console.log('--- SILK SAREE PART 02 ---');
    console.log(JSON.stringify(silkSaree, null, 2));
    console.log('\n--- SLIM FIT SOLID COTTON SHIRT ---');
    console.log(JSON.stringify(shirt, null, 2));
  } catch (e) {
    console.error(e);
  }
}

checkProducts();
