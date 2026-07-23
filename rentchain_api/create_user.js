const bcrypt = require('bcrypt');
const { MongoClient } = require('mongodb');

(async () => {
  const client = new MongoClient('mongodb://localhost:27017');
  try {
    await client.connect();
    const db = client.db('rentchain');
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    // Reset password for demo@tenant.com
    await db.collection('users').updateOne(
      { email: 'demo@tenant.com' },
      { $set: { password_hash: hashedPassword, status: 'active', role: 'tenant' } }
    );
    console.log('demo@tenant.com password reset to password123');

    // Also reset for barricadeke@gmail.com
    await db.collection('users').updateOne(
      { email: 'barricadeke@gmail.com' },
      { $set: { password_hash: hashedPassword, status: 'active' } }
    );
    console.log('barricadeke@gmail.com password reset to password123');
  } catch (err) {
    console.error(err);
  } finally {
    await client.close();
  }
})();
