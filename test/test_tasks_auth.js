const http = require('http');

const PORT = 5000;
const HOST = 'localhost';

const JANE_EMAIL = 'jane.smith@example.com';
const ROHAN_EMAIL = 'rohan.verma@samplemail.com';
const ADMIN_EMAIL = 'admin.user@company.com';
const PASSWORD = 'Strong@123';

function makeRequest(options, payload = null) {
  return new Promise((resolve, reject) => {
    const defaultHeaders = {
      'Content-Type': 'application/json',
    };
    
    if (payload) {
      options.headers = {
        ...defaultHeaders,
        ...options.headers,
        'Content-Length': Buffer.byteLength(payload)
      };
    } else {
      options.headers = {
        ...options.headers
      };
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const parsed = body ? JSON.parse(body) : null;
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });

    req.on('error', reject);
    if (payload) {
      req.write(payload);
    }
    req.end();
  });
}

async function login(email, password) {
  const res = await makeRequest({
    hostname: HOST,
    port: PORT,
    path: '/api/v1/auth/login',
    method: 'POST'
  }, JSON.stringify({ email, password }));

  if (res.status === 200 && res.data && res.data.success) {
    return res.data.data.access_token;
  }
  throw new Error(`Login failed for ${email}: ${JSON.stringify(res.data)}`);
}

async function runTests() {
  console.log('=== Logging in users ===');
  const janeToken = await login(JANE_EMAIL, PASSWORD);
  const rohanToken = await login(ROHAN_EMAIL, PASSWORD);
  const adminToken = await login(ADMIN_EMAIL, PASSWORD);

  console.log('\n=== Test 1: Non-admin (Jane, ID 1) tries to create task assigned to Rohan (ID 2) ===');
  const t1 = await makeRequest({
    hostname: HOST,
    port: PORT,
    path: '/api/v1/tasks',
    method: 'POST',
    headers: { 'Authorization': `Bearer ${janeToken}` }
  }, JSON.stringify({
    title: 'Forbidden Assignment Task',
    description: 'Should not allow assigning to Rohan',
    assigned_to: 2
  }));
  console.log(`Status: ${t1.status} (Expected: 403)`);
  console.log(`Body:`, JSON.stringify(t1.data));

  console.log('\n=== Test 2: Non-admin (Jane, ID 1) creates task assigned to herself ===');
  const t2 = await makeRequest({
    hostname: HOST,
    port: PORT,
    path: '/api/v1/tasks',
    method: 'POST',
    headers: { 'Authorization': `Bearer ${janeToken}` }
  }, JSON.stringify({
    title: 'Janes Own Task',
    description: 'Assigned to Jane herself',
    assigned_to: 1
  }));
  console.log(`Status: ${t2.status} (Expected: 201)`);
  console.log(`Body:`, JSON.stringify(t2.data));
  const janesTaskId = t2.data.data.id;

  console.log('\n=== Test 3: Rohan (ID 2) tries to read Jane\'s task ===');
  const t3 = await makeRequest({
    hostname: HOST,
    port: PORT,
    path: `/api/v1/tasks/${janesTaskId}`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${rohanToken}` }
  });
  console.log(`Status: ${t3.status} (Expected: 403)`);
  console.log(`Body:`, JSON.stringify(t3.data));

  console.log('\n=== Test 4: Rohan (ID 2) tries to update Jane\'s task ===');
  const t4 = await makeRequest({
    hostname: HOST,
    port: PORT,
    path: `/api/v1/tasks/${janesTaskId}`,
    method: 'PUT',
    headers: { 'Authorization': `Bearer ${rohanToken}` }
  }, JSON.stringify({
    title: 'Hacked Title'
  }));
  console.log(`Status: ${t4.status} (Expected: 403)`);
  console.log(`Body:`, JSON.stringify(t4.data));

  console.log('\n=== Test 5: Jane (ID 1) tries to update her task\'s assignee to Rohan (ID 2) ===');
  const t5 = await makeRequest({
    hostname: HOST,
    port: PORT,
    path: `/api/v1/tasks/${janesTaskId}`,
    method: 'PUT',
    headers: { 'Authorization': `Bearer ${janeToken}` }
  }, JSON.stringify({
    assigned_to: 2
  }));
  console.log(`Status: ${t5.status} (Expected: 403)`);
  console.log(`Body:`, JSON.stringify(t5.data));

  console.log('\n=== Test 6: Admin creates and assigns task to Rohan ===');
  const t6 = await makeRequest({
    hostname: HOST,
    port: PORT,
    path: '/api/v1/tasks',
    method: 'POST',
    headers: { 'Authorization': `Bearer ${adminToken}` }
  }, JSON.stringify({
    title: 'Admin Created Task',
    description: 'Assigned to Rohan by Admin',
    assigned_to: 2
  }));
  console.log(`Status: ${t6.status} (Expected: 201)`);
  console.log(`Body:`, JSON.stringify(t6.data));
  const adminsTaskId = t6.data.data.id;

  console.log('\n=== Test 7: Admin reads Jane\'s task ===');
  const t7 = await makeRequest({
    hostname: HOST,
    port: PORT,
    path: `/api/v1/tasks/${janesTaskId}`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  console.log(`Status: ${t7.status} (Expected: 200)`);
  console.log(`Body:`, JSON.stringify(t7.data));

  console.log('\n=== Test 8: Admin updates Jane\'s task to assign to Rohan ===');
  const t8 = await makeRequest({
    hostname: HOST,
    port: PORT,
    path: `/api/v1/tasks/${janesTaskId}`,
    method: 'PUT',
    headers: { 'Authorization': `Bearer ${adminToken}` }
  }, JSON.stringify({
    assigned_to: 2
  }));
  console.log(`Status: ${t8.status} (Expected: 200)`);
  console.log(`Body:`, JSON.stringify(t8.data));

  console.log('\n=== Test 9: Admin deletes the created tasks ===');
  const d1 = await makeRequest({
    hostname: HOST,
    port: PORT,
    path: `/api/v1/tasks/${janesTaskId}`,
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  console.log(`Jane's task delete status: ${d1.status} (Expected: 200)`);

  const d2 = await makeRequest({
    hostname: HOST,
    port: PORT,
    path: `/api/v1/tasks/${adminsTaskId}`,
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  console.log(`Admin's task delete status: ${d2.status} (Expected: 200)`);

  console.log('\n=== All Tests Completed ===');
}

runTests().catch(console.error);
