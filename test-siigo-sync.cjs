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
    'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y25sanN6d2xkb2RpbnljeHZjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM0NzA1MjIsImV4cCI6MjA2OTA0NjUyMn0.yAJm0NTJYmp60K7d6ZYtfiHeN1s4O4olIpdkdu91RB8',
    'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y25sanN6d2xkb2RpbnljeHZjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM0NzA1MjIsImV4cCI6MjA2OTA0NjUyMn0.yAJm0NTJYmp60K7d6ZYtfiHeN1s4O4olIpdkdu91RB8',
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
      
      if (result.success === false || result.error) {
        console.log('\n❌ SYNC FAILED:');
        console.log(`Error: ${result.error || 'Unknown error'}`);
        if (result.errors?.length > 0) {
          console.log('\nDetailed Errors:');
          result.errors.slice(0, 5).forEach(err => console.log(`   - ${err}`));
        }
        return;
      }
      
      console.log('\n🎉 SYNC RESULT:');
      console.log(`✅ Success: ${result.success}`);
      console.log(`📊 Processed: ${result.processed}`);
      console.log(`🆕 Created: ${result.created || 0}`);
      console.log(`🔄 Updated: ${result.actuallyUpdated || 0}`);
      console.log(`🗑️ Deleted: ${result.deleted || 0}`);
      console.log(`👻 Orphaned: ${result.orphanedProducts || 0}`);
      console.log(`⚠️  Errors: ${result.errors?.length || 0}`);
      console.log(`⏱️  Duration: ${result.duration}ms`);
      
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