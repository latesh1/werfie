const { Client } = require('pg');
const client = new Client({
  connectionString: "postgresql://postgres:aspire@localhost:5432/xclone"
});
client.connect()
  .then(() => client.query('SELECT COUNT(*) FROM "users"')) // Lowercase table
  .then(res => {
    console.log('Count in "users" (lowercase):', res.rows[0].count);
    return client.query('SELECT COUNT(*) FROM "User"'); // Mixed case table (Prisma default usually)
  })
  .then(res => {
    console.log('Count in "User" (mixed case):', res.rows[0].count);
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
