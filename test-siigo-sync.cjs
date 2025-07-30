// Direct test script for SIIGO sync
// Run with: node test-siigo-sync.js

const https = require('https');
const url = require('url');

const options = {
  hostname: 'vwcnljszwldodinycxvc.supabase.co',
  port: 443,
  path: '/functions/v1/sync-inventory',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer dummy', // Edge functions might still require this header
    'User-Agent': 'SIIGO-Test-Script/1.0'
  }
};

const req = https.request(options, (res) => {
  console.log(`Status: ${res.statusCode}`);
  console.log(`Headers:`, res.headers);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const result = JSON.parse(data);
      console.log('\n🎉 SYNC RESULT:');
      console.log(`✅ Success: ${result.success}`);
      console.log(`📊 Processed: ${result.processed}`);
      console.log(`🆕 Created: ${result.created || 0}`);
      console.log(`🔄 Updated: ${result.actuallyUpdated || 0}`);
      console.log(`⚠️  Errors: ${result.errors?.length || 0}`);
      
      if (result.anniick_product) {
        console.log('\n💰 ANNIICK 037:');
        console.log(`   Price: $${result.anniick_product.price.toLocaleString()}`);
        console.log(`   Stock: ${result.anniick_product.available_quantity}`);
      }
      
      if (result.errors?.length > 0) {
        console.log('\n❌ Errors:');
        result.errors.slice(0, 3).forEach(err => console.log(`   - ${err}`));
      }
    } catch (e) {
      console.log('\n📄 Raw Response:');
      console.log(data);
    }
  });
});

req.on('error', (error) => {
  console.error('❌ Request failed:', error);
});

console.log('🚀 Starting SIIGO sync test...');
req.end();