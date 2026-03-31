const { Client } = require('pg');
const client = new Client({ connectionString: 'postgresql://xclone:xclone_dev_password@localhost:5432/xclone' });
async function main() {
  await client.connect();
  const resPosts = await client.query('SELECT COUNT(*) FROM "Post"');
  const resTrends = await client.query('SELECT COUNT(*) FROM "Trend"');
  const resUsers = await client.query('SELECT COUNT(*) FROM "User"');
  console.log({
    posts: resPosts.rows[0].count,
    trends: resTrends.rows[0].count,
    users: resUsers.rows[0].count
  });
  await client.end();
}
main();
