const { Client } = require('pg');
const client = new Client({
  connectionString: "postgresql://postgres:aspire@localhost:5432/xclone"
});
client.connect()
  .then(() => client.query('SELECT COUNT(*) FROM "legacy"."users"'))
  .then(res => {
    console.log('User count in legacy.users:', res.rows[0].count);
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
