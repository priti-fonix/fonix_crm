const http = require('http');

const signupData = {
  first_name: "John",
  last_name: "Doe",
  email: "john.doe@example.com",
  password: "password123",
  confirm_password: "password123",
  user_type: "staff"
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
    console.log('Signup Response:');
    console.log('Status:', res.statusCode);
    console.log('Body:', JSON.parse(data));
  });
});

req.on('error', (error) => {
  console.error('Error:', error);
});

req.write(postData);
req.end();