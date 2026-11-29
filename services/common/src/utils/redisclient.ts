import { createClient, type RedisClientType } from 'redis';
import type EnvironmentConfig from './environmentconfig';
import logger from './logger';

export default class RedisClient {
  private static instance: RedisClient | null = null;
  static getInstance(envConfig?: EnvironmentConfig) {
    if (!RedisClient.instance) {
      if (!envConfig) {
        throw new Error('envConfig is required');
      }
      RedisClient.instance = new RedisClient(envConfig);
    }
    return RedisClient.instance;
  }

  private client: RedisClientType | null = null;
  private envConfig: EnvironmentConfig;

  get: (key: string) => Promise<string | null> = () => Promise.resolve(null);
  set: (
    key: string,
    value: string,
    options?: { expiration?: { type: 'EX'; value: number } }
  ) => Promise<string | null> = () => Promise.resolve(null);
  getDel: (key: string) => Promise<string | null> = () => Promise.resolve(null);
  incr: (key: string) => Promise<number> = () => Promise.resolve(-1);
  del: (key: string) => Promise<number> = () => Promise.resolve(-1);
  expire: (key: string, seconds: number) => Promise<number> = () =>
    Promise.resolve(-1);
  keys: (pattern: string) => Promise<string[]> = () => Promise.resolve([]);

  private constructor(envConfig: EnvironmentConfig) {
    this.envConfig = envConfig;
  }

  async connect() {
    const config = this.envConfig.getValues();
    const obfuscatedConfig = this.envConfig.getObfuscatedValues();
    logger.debug(`db connecting to ${obfuscatedConfig.REDIS_URL}...`);
    if (!config.REDIS_URL) {
      throw new Error('REDIS_URL is not set');
    }
    let redisUrlAsString = config.REDIS_URL;
    if (config.REDIS_PASSWORD) {
      const redisUrl = new URL(redisUrlAsString);
      redisUrl.username = 'default';
      redisUrl.password = config.REDIS_PASSWORD;
      redisUrlAsString = redisUrl.toString();
    }
    this.client = createClient({
      url: redisUrlAsString
    });
    this.client.on('error', (err) => logger.error('Redis Error', err));
    this.client.on('connect', () => logger.debug('Redis connected'));
    this.client.on('reconnecting', () => logger.info('Redis reconnecting'));
    this.client.on('ready', () => {
      logger.debug('Redis ready');
    });

    this.get = this.client.get.bind(this.client);
    this.set = this.client.set.bind(this.client);
    this.getDel = this.client.getDel.bind(this.client);
    this.incr = this.client.incr.bind(this.client);
    this.del = this.client.del.bind(this.client);
    this.expire = this.client.expire.bind(this.client);
    this.keys = this.client.keys.bind(this.client);

    await this.client.connect();
  }

  async disconnect() {
    if (!this.client) {
      throw new Error('cannot quit, connection not established');
    }

    await this.client.quit();
  }
}
