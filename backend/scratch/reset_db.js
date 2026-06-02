const { MongoClient } = require('mongodb');

// Configuration - matches your .env defaults
const url = 'mongodb://localhost:27017';
const dbName = 'rentchain';

async function resetDatabase() {
  const client = new MongoClient(url);

  try {
    await client.connect();
    console.log('Connected successfully to MongoDB');
    const db = client.db(dbName);

    console.log('--- RESETTING RENT-CHAIN DATA ---');

    const collections = [
      'properties',
      'tenants',
      'transactions',
      'notifications',
      'public_inquiries',
      'audit_logs'
    ];

    for (const col of collections) {
      const result = await db.collection(col).deleteMany({});
      console.log(`- Cleared ${result.deletedCount} items from [${col}]`);
    }

    // Special case for users: Delete everyone EXCEPT the admin
    const userResult = await db.collection('users').deleteMany({ role: { $ne: 'admin' } });
    console.log(`- Cleared ${userResult.deletedCount} agents/users (Admins preserved)`);

    console.log('-------------------------------');
    console.log('✅ DATABASE RESET COMPLETE');
    console.log('You can now start adding fresh data from the dashboard.');

  } catch (err) {
    console.error('CRITICAL ERROR DURING RESET:', err.message);
  } finally {
    await client.close();
    process.exit(0);
  }
}

resetDatabase();
