const http = require('http');

// Test with weak password (no capital, no special char)
const signupData = {
  first_name: "Test",
  last_name: "User",
  email: "test.validation@example.com",
  password: "password123", // weak - no uppercase, no special char
  confirm_password: "password123",
  user_type: "client"
};

const postData = JSON.stringify(signupData);

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/v1/auth/signup',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData)
  }
};

const req = http.request(options, (res) => {
  let data = '';

  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    console.log('Password Validation Test (weak password):');
    console.log('Status:', res.statusCode);
    console.log('Body:', JSON.parse(data, null, 2));
    console.log('\n--- Expected: 400 with validation errors ---\n');
  });
});

req.on('error', (error) => {
  console.error('Error:', error);
});

req.write(postData);
req.end();