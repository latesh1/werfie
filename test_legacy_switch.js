const { Client } = require('pg');
const client = new Client({
  connectionString: "postgresql://postgres:aspire@localhost:5432/xclone?options=-c%20search_path=legacy,public"
});
client.connect()
  .then(() => client.query('SELECT COUNT(*) FROM "users"')) // Use the table name from legacy
  .then(res => {
    console.log('Count with legacy search path:', res.rows[0].count);
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
