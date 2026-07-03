const http = require('http');

console.log('=== Step 1: Login to get fresh token ===');

const loginData = JSON.stringify({
  email: "jane.smith@example.com",
  password: "password123"
});

const loginReq = http.request({
  hostname: 'localhost',
  port: 5000,
  path: '/api/v1/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(loginData)
  }
}, (loginRes) => {
  let loginBody = '';
  loginRes.on('data', chunk => loginBody += chunk);
  loginRes.on('end', () => {
    const loginResponse = JSON.parse(loginBody);
    console.log('Login Status:', loginRes.statusCode);
    
    if (loginResponse.success && loginResponse.data.access_token) {
      const token = loginResponse.data.access_token;
      console.log('Got token successfully\n');
      
      // Test 1: Access protected route without token
      console.log('=== Test 2: Access users without token ===');
      const req1 = http.request({
        hostname: 'localhost',
        port: 5000,
        path: '/api/v1/users',
        method: 'GET'
      }, (res1) => {
        let data1 = '';
        res1.on('data', chunk => data1 += chunk);
        res1.on('end', () => {
          console.log('Status:', res1.statusCode);
          console.log('Body:', JSON.parse(data1, null, 2));
          
          // Test 2: Access with staff token
          console.log('\n=== Test 3: Access users with staff token ===');
          const req2 = http.request({
            hostname: 'localhost',
            port: 5000,
            path: '/api/v1/users',
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }, (res2) => {
            let data2 = '';
            res2.on('data', chunk => data2 += chunk);
            res2.on('end', () => {
              console.log('Status:', res2.statusCode);
              console.log('Body:', JSON.parse(data2, null, 2));
            });
          });
          req2.on('error', (err) => console.error('Error:', err));
          req2.end();
        });
      });
      req1.on('error', (err) => console.error('Error:', err));
      req1.end();
    } else {
      console.log('Login failed');
    }
  });
});

loginReq.on('error', (err) => console.error('Error:', err));
loginReq.write(loginData);
loginReq.end();
