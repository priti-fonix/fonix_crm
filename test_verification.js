const http = require('http');

console.log('=== Testing Verification Endpoints ===\n');

// Test 1: GET /api/v1/verification/verify-email
console.log('Test 1: GET /api/v1/verification/verify-email');
const req1 = http.request({
  hostname: 'localhost',
  port: 5000,
  path: '/api/v1/verification/verify-email',
  method: 'GET'
}, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Body:', JSON.parse(data, null, 2));
    
    // Test 2: GET /api/v1/verification/resend
    console.log('\nTest 2: GET /api/v1/verification/resend');
    const req2 = http.request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/v1/verification/resend',
      method: 'GET'
    }, (res2) => {
      let data2 = '';
      res2.on('data', chunk => data2 += chunk);
      res2.on('end', () => {
        console.log('Status:', res2.statusCode);
        console.log('Body:', JSON.parse(data2, null, 2));
        
        // Test 3: POST /api/v1/verification/verify-email
        console.log('\nTest 3: POST /api/v1/verification/verify-email');
        const postData = JSON.stringify({ email: 'jane.smith@example.com' });
        const req3 = http.request({
          hostname: 'localhost',
          port: 5000,
          path: '/api/v1/verification/verify-email',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(postData)
          }
        }, (res3) => {
          let data3 = '';
          res3.on('data', chunk => data3 += chunk);
          res3.on('end', () => {
            console.log('Status:', res3.statusCode);
            console.log('Body:', JSON.parse(data3, null, 2));
          });
        });
        req3.on('error', (err) => console.error('Error:', err));
        req3.write(postData);
        req3.end();
      });
    });
    req2.on('error', (err) => console.error('Error:', err));
    req2.end();
  });
});

req1.on('error', (err) => console.error('Error:', err));
req1.end();