const axios = require('axios');

async function check() {
  try {
    // We can't easily get Bob's token without login, 
    // so let's check the timeline service directly on port 3004 
    // (bypassing auth if it allows, but it likely uses Auth header)
    // Actually, I'll just check if the service logs show activity.
    console.log('Checking timeline service status...');
    const res = await axios.get('http://localhost:3004/api/timeline/health');
    console.log('Health:', res.data);
  } catch (err) {
    console.error('Check failed:', err.message);
  }
}
check();
