const { Client } = require('pg');
const client = new Client({
  connectionString: "postgresql://postgres:aspire@localhost:5432/xclone"
});
client.connect()
  .then(() => client.query('SELECT COUNT(*) FROM "User"'))
  .then(res => {
    console.log('User count:', res.rows[0].count);
    return client.query('SELECT COUNT(*) FROM "Post"');
  })
  .then(res => {
    console.log('Post count:', res.rows[0].count);
    return client.query('SELECT COUNT(*) FROM "InstitutionalProfile"');
  })
  .then(res => {
    console.log('InstitutionalProfile count:', res.rows[0].count);
    process.exit(0);
  })
  .catch(err => {
    console.error('Database connection error:', err.message);
    process.exit(1);
  });
