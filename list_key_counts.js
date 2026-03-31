const { Client } = require('pg');
const client = new Client({ connectionString: 'postgresql://xclone:xclone_dev_password@localhost:5432/xclone' });

async function run() {
  await client.connect();
  const tables = ['User', 'Profile', 'Post', 'Comment', 'Follow', 'Trend', 'Notification'];
  for (const t of tables) {
    try {
      const res = await client.query(`SELECT COUNT(*) FROM "${t}"`);
      console.log(`${t}: ${res.rows[0].count}`);
    } catch (e) {
      // console.log(`${t}: Table not found`);
    }
  }
  await client.end();
}
run();
