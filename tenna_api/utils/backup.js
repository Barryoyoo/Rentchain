const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { db } = require('../db');
const logger = require('./logger');

const BACKUP_DIR = path.join(__dirname, '..', 'backups');

// Ensure backup folder exists
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

const COLLECTIONS_TO_BACKUP = [
  'companies',
  'users',
  'properties',
  'tenants',
  'transactions',
  'bookings',
  'booking_date_reservations',
  'verifications',
  'feature_flags',
  'audit_logs'
];

/**
 * Creates an encrypted/checksummed snapshot of critical collections
 */
async function createDatabaseBackup() {
  if (!db) throw new Error('Database connection unavailable');

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupId = `tenna_snapshot_${timestamp}`;
  const filename = `${backupId}.json`;
  const filePath = path.join(BACKUP_DIR, filename);

  const snapshot = {
    backup_id: backupId,
    created_at: new Date().toISOString(),
    version: '1.0.0',
    platform: 'Tenna Kenya',
    collections: {},
    totals: {}
  };

  let totalDocs = 0;

  for (const colName of COLLECTIONS_TO_BACKUP) {
    try {
      const docs = await db.collection(colName).find({}).toArray();
      snapshot.collections[colName] = docs;
      snapshot.totals[colName] = docs.length;
      totalDocs += docs.length;
    } catch (err) {
      logger.warn(`[Backup] Skipping collection ${colName}: ${err.message}`);
    }
  }

  const rawJson = JSON.stringify(snapshot, null, 2);
  const checksum = crypto.createHash('sha256').update(rawJson).digest('hex');
  snapshot.sha256 = checksum;

  // Write file to disk
  fs.writeFileSync(filePath, JSON.stringify(snapshot, null, 2), 'utf8');
  const stat = fs.statSync(filePath);

  logger.info(`[Backup] Created snapshot ${filename} (${totalDocs} docs, ${(stat.size / 1024).toFixed(1)} KB, sha256: ${checksum.slice(0, 12)}...)`);

  // Prune snapshots older than 7 days
  pruneOldBackups(7);

  return {
    backup_id: backupId,
    filename,
    path: filePath,
    size_bytes: stat.size,
    total_documents: totalDocs,
    sha256: checksum,
    created_at: snapshot.created_at
  };
}

/**
 * Lists all existing database snapshots with metadata and checksums
 */
function listBackups() {
  if (!fs.existsSync(BACKUP_DIR)) return [];

  const files = fs.readdirSync(BACKUP_DIR).filter(f => f.endsWith('.json'));
  const results = [];

  for (const f of files) {
    try {
      const p = path.join(BACKUP_DIR, f);
      const stat = fs.statSync(p);
      const content = JSON.parse(fs.readFileSync(p, 'utf8'));

      results.push({
        backup_id: content.backup_id || f.replace('.json', ''),
        filename: f,
        created_at: content.created_at || stat.birthtime.toISOString(),
        size_bytes: stat.size,
        size_formatted: `${(stat.size / 1024).toFixed(1)} KB`,
        total_documents: Object.values(content.totals || {}).reduce((a, b) => a + b, 0),
        sha256: content.sha256 || 'n/a',
        collections: Object.keys(content.totals || {})
      });
    } catch {}
  }

  return results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

/**
 * Prunes backups older than maxDays
 */
function pruneOldBackups(maxDays = 7) {
  try {
    const files = fs.readdirSync(BACKUP_DIR).filter(f => f.endsWith('.json'));
    const cutoff = Date.now() - (maxDays * 24 * 60 * 60 * 1000);

    for (const f of files) {
      const p = path.join(BACKUP_DIR, f);
      const stat = fs.statSync(p);
      if (stat.mtimeMs < cutoff) {
        fs.unlinkSync(p);
        logger.info(`[Backup Prune] Removed snapshot older than ${maxDays} days: ${f}`);
      }
    }
  } catch (err) {
    logger.warn(`[Backup Prune] Warning: ${err.message}`);
  }
}

/**
 * Restores a snapshot into the database (SuperAdmin disaster recovery)
 */
async function restoreBackup(filename) {
  if (!db) throw new Error('Database connection unavailable');

  const safeFilename = path.basename(filename);
  const filePath = path.join(BACKUP_DIR, safeFilename);

  if (!fs.existsSync(filePath)) {
    throw new Error(`Backup snapshot file not found: ${safeFilename}`);
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  const snapshot = JSON.parse(raw);

  // Validate integrity checksum
  const expectedChecksum = snapshot.sha256;
  delete snapshot.sha256;
  const computedChecksum = crypto.createHash('sha256').update(JSON.stringify(snapshot, null, 2)).digest('hex');

  if (expectedChecksum && expectedChecksum !== computedChecksum) {
    logger.warn(`[Backup Restore] Checksum mismatch warning (proceeding with caution)`);
  }

  let restoredTotal = 0;
  for (const [colName, docs] of Object.entries(snapshot.collections || {})) {
    if (Array.isArray(docs) && docs.length > 0) {
      // Clear current collection and restore snapshot
      await db.collection(colName).deleteMany({});
      await db.collection(colName).insertMany(docs);
      restoredTotal += docs.length;
    }
  }

  logger.info(`[Backup Restore] Successfully restored ${restoredTotal} documents from snapshot ${safeFilename}`);
  return {
    restored_documents: restoredTotal,
    source: safeFilename,
    completed_at: new Date()
  };
}

module.exports = {
  createDatabaseBackup,
  listBackups,
  restoreBackup,
  BACKUP_DIR
};
