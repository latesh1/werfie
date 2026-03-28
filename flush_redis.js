const { createClient } = require('redis');

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

const redisClient = createClient({ url: REDIS_URL });

redisClient.on('error', (err) => console.log('Redis error:', err));

async function flush() {
  await redisClient.connect();
  console.log('Connected to Redis');
  const res = await redisClient.flushAll();
  console.log('Flush Result:', res);
  await redisClient.disconnect();
}

flush().catch(err => {
  console.error('Flush failed:', err.message);
  process.exit(1);
});
