/**
 * Проверка подключения к MongoDB из .env.
 * Запуск: npm run db:check
 */
import mongoose from 'mongoose';

try {
  process.loadEnvFile();
} catch {
  console.warn('Файл .env не найден — читаю переменные окружения');
}

const uri = process.env.MONGO_URI;
if (!uri) {
  console.error('MONGO_URI не задан (backend/.env или переменная окружения)');
  process.exit(1);
}

const masked = uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@');
const started = Date.now();

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 20_000 });
  const db = mongoose.connection.db;
  const ping = await db.admin().ping();
  const hello = await db.admin().command({ hello: 1 });
  const collections = await db.listCollections().toArray();

  console.log(`ok: ${masked}`);
  console.log(`ping: ${JSON.stringify(ping)}`);
  console.log(`кластер: ${hello.setName ?? 'standalone'}, MongoDB wire ${hello.maxWireVersion}`);
  console.log(`база: ${db.databaseName}, коллекций: ${collections.length}`);
  console.log(`время подключения: ${Date.now() - started} мс`);

  await mongoose.disconnect();
} catch (error) {
  console.error(`Не удалось подключиться: ${error.message}`);
  process.exit(1);
}
