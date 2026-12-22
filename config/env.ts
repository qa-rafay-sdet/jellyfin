import { existsSync } from 'node:fs';
import path from 'node:path';

const envFile = path.resolve(__dirname, '..', '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}. Add it to .env`);
  return value;
}

export const env = {
  baseUrl: required('JF_BASE_URL'),
  username: required('JF_USERNAME'),
  password: required('JF_PASSWORD'),
};
