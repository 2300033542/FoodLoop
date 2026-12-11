import dotenv from 'dotenv';

dotenv.config();

const isTest = process.env.NODE_ENV === 'test';

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest,
  port: Number(process.env.PORT) || 5000,
  mongoUri: isTest
    ? process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/foodloop_test'
    : process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/foodloop',
  jwtSecret:
    process.env.JWT_SECRET ||
    (isTest
      ? 'test_jwt_secret_for_vitest_only_32chars'
      : 'dev_only_fallback_secret_change_in_env_file'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};
