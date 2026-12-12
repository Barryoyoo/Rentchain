const { MongoClient, ReadPreference } = require('mongodb');

let actualDb = null;
let readDbInstance = null;
let actualClient = null;
let readClient = null;

// Primary Database Proxy (Handles Writes and Strong-Consistency Reads)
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

// Secondary-Preferred Read Replica Proxy (Distributes heavy read/search queries away from Primary)
const readDbProxy = new Proxy({}, {
  get(target, prop) {
    const targetDb = readDbInstance || actualDb;
    if (!targetDb) {
      throw new Error('Database not initialized. Please call connectDB first.');
    }
    const value = targetDb[prop];
    if (typeof value === 'function') {
      return value.bind(targetDb);
    }
    return value;
  }
});

async function connectDB() {
  const mongoUrl = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017';
  const dbName = process.env.DB_NAME || 'rentchain';
  
  if (actualDb) return actualDb;

  // Primary Cluster Connection Pooling
  const client = new MongoClient(mongoUrl, {
    maxPoolSize: 50,                // Maximum active concurrent connections
    minPoolSize: 10,                // Keep 10 warm idle connections ready
    maxIdleTimeMS: 30000,           // Close connections idle > 30s
    serverSelectionTimeoutMS: 5000, // Fail fast if cluster is unreachable
    socketTimeoutMS: 45000,         // Protect against hung sockets
    connectTimeoutMS: 10000,        // Connection timeout
    retryWrites: true,              // Automatic single write retry on network blip
    retryReads: true                // Automatic read retry
  });

  // Reconnection and resilience listeners
  client.on('error', (err) => {
    const logger = require('./utils/logger');
    logger.error(`[MongoDB:Primary] Connection error: ${err.message}`);
  });

  client.on('timeout', () => {
    const logger = require('./utils/logger');
    logger.warn(`[MongoDB:Primary] Socket timeout detected, refreshing connection`);
  });

  await client.connect();
  actualClient = client;
  actualDb = client.db(dbName);

  // Initialize Read Replica Connection (or SecondaryPreferred on same cluster)
  if (process.env.MONGO_READ_URL) {
    try {
      readClient = new MongoClient(process.env.MONGO_READ_URL, {
        maxPoolSize: 50,
        minPoolSize: 5,
        readPreference: ReadPreference.SECONDARY_PREFERRED
      });
      await readClient.connect();
      readDbInstance = readClient.db(dbName);
      console.log('[MongoDB] Dedicated Read Replica Connected');
    } catch (e) {
      console.log('[MongoDB] Read Replica unavailable, routing reads to Primary');
      readDbInstance = actualDb;
    }
  } else {
    // Read preference on existing replica set
    readDbInstance = actualClient.db(dbName, { readPreference: ReadPreference.SECONDARY_PREFERRED });
  }

  return actualDb;
}

async function pingDB() {
  if (!actualDb) return { ok: false, error: 'Database not initialized' };
  const start = Date.now();
  await actualDb.command({ ping: 1 });
  const latency = Date.now() - start;
  return { ok: true, latency_ms: latency };
}

module.exports = {
  connectDB,
  db: dbProxy,
  readDb: readDbProxy,
  getClient: () => actualClient,
  pingDB
};
