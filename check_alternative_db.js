const { Client } = require('pg');
const client = new Client({
  connectionString: "postgresql://postgres:aspire@localhost:5432/xclone_db"
});
client.connect()
  .then(() => client.query('SELECT COUNT(*) FROM "User"'))
  .then(res => { console.log('Count:', res.rows[0].count); process.exit(0); })
  .catch(err => { console.error('Error:', err.message); process.exit(1); });
