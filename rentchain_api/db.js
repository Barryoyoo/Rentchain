const { MongoClient } = require('mongodb');

let actualDb = null;

// Proxy to allow route files to query db directly via db.collection(...) without re-binding
const dbProxy = new Proxy({}, {
  get(target, prop) {
    if (!actualDb) {
      throw new Error('Database not initialized. Please call connectDB first.');
    }
    const value = actualDb[prop];
    if (typeof value === 'function') {
      return value.bind(actualDb);
    }
    return value;
  }
});

async function connectDB() {
  const mongoUrl = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017';
  const dbName = process.env.DB_NAME || 'rentchain';
  const client = new MongoClient(mongoUrl);
  await client.connect();
  actualDb = client.db(dbName);
  return actualDb;
}

module.exports = {
  connectDB,
  db: dbProxy
};
