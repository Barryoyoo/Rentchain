const { MongoClient } = require('mongodb');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const url = process.env.MONGO_URL || 'mongodb://localhost:27017';
const dbName = process.env.DB_NAME || 'rentchain';

const collectionsToClear = [
  'properties',
  'tenants',
  'tenant_accounts',
  'transactions',
  'notifications',
  'public_inquiries',
  'audit_logs',
  'companies',
  'verifications',
  'maintenance_requests',
  'communities',
  'login_attempts',
  'newsletter_subscribers',
];

async function resetDatabase() {
  const client = new MongoClient(url);

  try {
    await client.connect();
    console.log('Connected successfully to MongoDB');
    const db = client.db(dbName);

    console.log('--- RESETTING RENT-CHAIN DATA ---');

    for (const col of collectionsToClear) {
      const result = await db.collection(col).deleteMany({});
      console.log(`- Cleared ${result.deletedCount} items from [${col}]`);
    }

    const userResult = await db.collection('users').deleteMany({ role: { $ne: 'superadmin' } });
    console.log(`- Cleared ${userResult.deletedCount} non-superadmin users`);

    const remainingUsers = await db.collection('users').find({}, { projection: { email: 1, role: 1, _id: 0 } }).toArray();
    console.log(`- Remaining users (${remainingUsers.length}):`, remainingUsers);

    console.log('-------------------------------');
    console.log('DATABASE RESET COMPLETE');
    console.log('Only superadmin account(s) remain.');
  } catch (err) {
    console.error('CRITICAL ERROR DURING RESET:', err.message);
    process.exitCode = 1;
  } finally {
    await client.close();
    process.exit();
  }
}

resetDatabase();
