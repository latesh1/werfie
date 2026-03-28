const auth = await fetch('http://localhost:3012/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@example.com', password: 'admin' })
});
const authData = await auth.json();
const token = authData.data.token;

const usersReq = await fetch('http://localhost:3012/api/admin/users?page=1&limit=5', {
    headers: { 'Authorization': `Bearer ${token}` }
});
const usersData = await usersReq.json();
console.log('Users Response:', JSON.stringify(usersData, null, 2));

const usersReq2 = await fetch('http://localhost:3012/api/admin/users?page=2&limit=5', {
    headers: { 'Authorization': `Bearer ${token}` }
});
const usersData2 = await usersReq2.json();
if (usersData2.data && usersData2.data.users) {
    console.log(`Page 2 returned ${usersData2.data.users.length} users. First email on page 2:`, usersData2.data.users[0]?.email);
} else {
    console.log("No data on page 2");
}

