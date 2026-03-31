const Redis = require('ioredis');

const redis = new Redis({
  host: 'localhost',
  port: 6379,
  password: 'xclone_redis_password'
});

async function flush() {
    try {
        const keys = await redis.keys('timeline:*');
        if (keys.length > 0) {
            await redis.del(...keys);
            console.log(`Flushed ${keys.length} timeline caches`);
        } else {
            console.log('No timeline caches found to flush');
        }
    } catch (err) {
        console.error('Flush failed:', err.message);
    } finally {
        await redis.quit();
    }
}

flush();
