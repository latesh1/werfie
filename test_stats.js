const auth = await fetch('http://localhost:3012/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@example.com', password: 'admin' })
});
const authData = await auth.json();
const token = authData.data.token;
console.log('Got token:', token.substring(0, 10) + '...');

const stats = await fetch('http://localhost:3012/api/admin/dashboard/stats', {
    headers: { 'Authorization': `Bearer ${token}` }
});
const statsData = await stats.json();
console.log('Stats Response:', JSON.stringify(statsData, null, 2));
