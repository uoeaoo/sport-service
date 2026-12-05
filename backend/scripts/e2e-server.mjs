/**
 * Поднимает backend для e2e-тестов: in-memory MongoDB (replica set) + dist/main.js.
 * Playwright запускает этот скрипт как webServer и останавливает по завершении.
 */
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import mongoose from 'mongoose';

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.MONGOMS_DOWNLOAD_DIR ??= path.join(backendDir, '.cache', 'mongodb-binaries');

const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? 'e2e-admin-pass';

const mongo = await MongoMemoryReplSet.create({
  replSet: { count: 1, storageEngine: 'wiredTiger' },
});
const uri = mongo.getUri('shop_e2e');

const child = spawn(process.execPath, ['dist/main.js'], {
  cwd: backendDir,
  env: {
    ...process.env,
    NODE_ENV: 'test',
    PORT: '3000',
    MONGO_URI: uri,
    JWT_ACCESS_SECRET: 'e2e-access-secret',
    JWT_REFRESH_SECRET: 'e2e-refresh-secret',
    ADMIN_LOGIN: 'admin',
    ADMIN_PASSWORD,
    ADMIN_EMAIL: 'admin@e2e.local',
    SMTP_HOST: '',
    UPLOADS_DIR: '.tmp-e2e-uploads',
    CORS_ORIGINS: 'http://localhost:5173',
    TRUST_PROXY: '',
    THROTTLE_DISABLED: 'true',
  },
  stdio: 'inherit',
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Клиент для проверки страницы «Клиенты»: создаём напрямую в тестовой БД. */
async function seedCustomer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
      break;
    } catch {
      await sleep(500);
    }
  }

  const db = mongoose.connection.db;
  await db.collection('users').updateOne(
    { email: 'client@e2e.local' },
    {
      $setOnInsert: {
        role: 'CUSTOMER',
        email: 'client@e2e.local',
        passwordHash: 'e2e-hash',
        firstName: 'Тест',
        lastName: 'Клиент',
        phone: '+79990000000',
        isActive: true,
        emailVerifiedAt: new Date(),
        loyaltyMember: false,
        permissions: [],
        personalDataConsent: true,
        personalDataConsentAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    },
    { upsert: true },
  );
  await mongoose.disconnect();
}

// Ждём, пока backend поднимется, затем досеиваем клиента.
for (let attempt = 0; attempt < 120; attempt += 1) {
  try {
    const response = await fetch('http://127.0.0.1:3000/api/v1/health');
    if (response.ok) break;
  } catch {
    // backend ещё стартует
  }
  await sleep(500);
}
await seedCustomer();

async function shutdown() {
  child.kill('SIGTERM');
  await mongo.stop();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
child.on('exit', async (code) => {
  await mongo.stop();
  process.exit(code ?? 0);
});
