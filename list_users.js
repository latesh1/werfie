const { Client } = require('pg');
const client = new Client({
  connectionString: "postgresql://postgres:aspire@localhost:5432/xclone"
});
client.connect()
  .then(() => client.query('SELECT id, email FROM "User" LIMIT 5'))
  .then(res => {
    console.log('Users:', res.rows);
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
