const http = require('http');

console.log('=== Testing Task APIs ===\n');

// First, login to get a token
const loginData = JSON.stringify({
  email: "jane.smith@example.com",
  password: "Strong@123"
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
    
    if (loginResponse.success && loginResponse.data.token) {
      const token = loginResponse.data.token;
      console.log('Got token successfully\n');
      
      // Test 1: Create a new task
      console.log('=== Test 1: Create Task ===');
      const taskData = JSON.stringify({
        title: "Complete project documentation",
        description: "Write comprehensive docs for the CRM system",
        priority: "high",
        status: "pending"
      });
      
      const createReq = http.request({
        hostname: 'localhost',
        port: 5000,
        path: '/api/v1/tasks',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(taskData),
          'Authorization': `Bearer ${token}`
        }
      }, (createRes) => {
        let createBody = '';
        createRes.on('data', chunk => createBody += chunk);
        createRes.on('end', () => {
          console.log('Status:', createRes.statusCode);
          const createResponse = JSON.parse(createBody);
          console.log('Body:', JSON.stringify(createResponse, null, 2));
          
          if (createResponse.success && createResponse.data && createResponse.data.id) {
            const taskId = createResponse.data.id;
            
            // Test 2: Get all tasks
            console.log('\n=== Test 2: Get All Tasks ===');
            const getReq = http.request({
              hostname: 'localhost',
              port: 5000,
              path: '/api/v1/tasks',
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${token}`
              }
            }, (getRes) => {
              let getBody = '';
              getRes.on('data', chunk => getBody += chunk);
              getRes.on('end', () => {
                console.log('Status:', getRes.statusCode);
                const getResponse = JSON.parse(getBody);
                console.log('Total tasks:', getResponse.data ? getResponse.data.length : 0);
                
                // Test 3: Update task status
                console.log('\n=== Test 3: Update Task Status ===');
                const statusData = JSON.stringify({ status: 'in_progress' });
                const statusReq = http.request({
                  hostname: 'localhost',
                  port: 5000,
                  path: `/api/v1/tasks/${taskId}/status`,
                  method: 'PATCH',
                  headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(statusData),
                    'Authorization': `Bearer ${token}`
                  }
                }, (statusRes) => {
                  let statusBody = '';
                  statusRes.on('data', chunk => statusBody += chunk);
                  statusRes.on('end', () => {
                    console.log('Status:', statusRes.statusCode);
                    const statusResponse = JSON.parse(statusBody);
                    console.log('Body:', JSON.stringify(statusResponse, null, 2));
                  });
                });
                statusReq.on('error', (err) => console.error('Error:', err));
                statusReq.write(statusData);
                statusReq.end();
              });
            });
            getReq.on('error', (err) => console.error('Error:', err));
            getReq.end();
          }
        });
      });
      createReq.on('error', (err) => console.error('Error:', err));
      createReq.write(taskData);
      createReq.end();
    } else {
      console.log('Login failed');
    }
  });
});

loginReq.on('error', (err) => console.error('Error:', err));
loginReq.write(loginData);
loginReq.end();