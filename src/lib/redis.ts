import IORedis, { RedisOptions } from 'ioredis';

const redisOptions: RedisOptions = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: false,
};

const globalForRedis = globalThis as unknown as {
  redisConnection: IORedis | undefined;
};

export const redisConnection =
  globalForRedis.redisConnection ?? new IORedis(redisOptions);

if (process.env.NODE_ENV !== 'production') {
  globalForRedis.redisConnection = redisConnection;
}

export { redisOptions };
