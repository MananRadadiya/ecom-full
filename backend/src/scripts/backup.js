const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const zlib = require('zlib');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = process.env.DB_PORT || 3306;
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_NAME = process.env.DB_NAME || 'grocery_ecommerce';

const backupDir = path.resolve(__dirname, '../../backups');
if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
}

const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupFile = path.join(backupDir, `${DB_NAME}-backup-${timestamp}.sql`);
const zipFile = `${backupFile}.gz`;

console.log(`⏳ Starting backup for database: ${DB_NAME}`);

// Use execFile (not exec) to prevent shell injection via env vars
const args = [
  `-h`, DB_HOST,
  `-P`, String(DB_PORT),
  `-u`, DB_USER,
  `--single-transaction`,  // consistent snapshot without locking
  `--routines`,            // include stored procedures
  `--triggers`,            // include triggers
  `--events`,              // include scheduled events
  `--set-gtid-purged=OFF`, // avoid GTID issues on restore
  DB_NAME,
];
if (DB_PASSWORD) args.splice(6, 0, `-p${DB_PASSWORD}`);

const outStream = fs.createWriteStream(backupFile);

const child = execFile('mysqldump', args, { maxBuffer: 1024 * 1024 * 100 }, (error) => {
  if (error) {
    console.error(`❌ Backup failed: ${error.message}`);
    // Clean up partial file
    try { fs.unlinkSync(backupFile); } catch {}
    process.exit(1);
  }
});

child.stdout.pipe(outStream);

outStream.on('finish', () => {
  // Compress the backup
  const gzip = zlib.createGzip({ level: 9 });
  const inp = fs.createReadStream(backupFile);
  const out = fs.createWriteStream(zipFile);

  inp.pipe(gzip).pipe(out).on('finish', () => {
    // Delete the uncompressed file
    fs.unlinkSync(backupFile);

    const stats = fs.statSync(zipFile);
    const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`✅ Backup successful! ${zipFile} (${sizeMB} MB)`);

    // Prune old backups (keep last 7 days)
    const files = fs.readdirSync(backupDir).filter(f => f.endsWith('.sql.gz'));
    const now = Date.now();
    const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days in ms
    let pruned = 0;

    files.forEach(file => {
      const filePath = path.join(backupDir, file);
      const fileStats = fs.statSync(filePath);
      if (now - fileStats.mtimeMs > maxAge) {
        fs.unlinkSync(filePath);
        pruned++;
      }
    });

    if (pruned > 0) {
      console.log(`🗑️ Pruned ${pruned} old backup(s).`);
    }
    process.exit(0);
  });
});
