
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const supabaseUrl = 'https://dekelkpmdmskcewkwmqb.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzAyMDMyNiwiZXhwIjoyMDgyNTk2MzI2fQ.5MoHKZF3GDyvRRJ25rOFEWGSX0DRKdIuDq3vP53BG84';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkProducts() {
  try {
    const { data: silkSaree } = await supabase
      .from('products')
      .select('*, variants:product_variants(*), colors:product_colors(*), sizes:product_sizes(*)')
      .ilike('name', '%Silk Sareee part 02%');
    
    const { data: shirt } = await supabase
      .from('products')
      .select('*, variants:product_variants(*), colors:product_colors(*), sizes:product_sizes(*)')
      .ilike('name', '%Slim Fit Solid Cotton Shirt%');
    
    const results = {
      silkSaree,
      shirt
    };
    
    fs.writeFileSync('d:/personal/glanz-platform/product_comparison.json', JSON.stringify(results, null, 2));
    console.log('Results saved to product_comparison.json');
  } catch (e) {
    console.error(e);
  }
}

checkProducts();
