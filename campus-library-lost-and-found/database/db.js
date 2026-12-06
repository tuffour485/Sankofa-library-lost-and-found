const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DB_FILE = process.env.DB_FILE || path.join(__dirname, 'library_lost_found.json');

const VALID_ROLES = ['STUDENT', 'ADMINISTRATOR'];
const VALID_STATUSES = ['Pending', 'Approved', 'Rejected', 'Matched', 'Recovered'];

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, key] = storedHash.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function createInitialData() {
  const now = new Date().toISOString();
  const adminPass = hashPassword('Admin@123');

  return {
    counters: {
      Users: 1,
      Lost_Items: 0,
      Found_Items: 3,
      Recovery_Requests: 0
    },
    Users: [
      {
        id: 1,
        full_name: 'Sankofa Crest University Library Administrator',
        student_id: 'LIB-STAFF-001',
        email: 'admin@library.edu',
        phone: '+233 20 100 0001',
        password_hash: adminPass,
        role: 'ADMINISTRATOR',
        created_at: now
      }
    ],
    Lost_Items: [],
    Found_Items: [
      {
        id: 1,
        reported_by: 1,
        item_name: 'Sankofa Crest University Student ID Card',
        category: 'Student ID Card',
        description: 'Student ID card found near the main library security scanner.',
        date_found: '2026-12-04',
        location_found: 'Library Entrance & Lockers',
        image_path: '',
        status: 'Approved',
        admin_comment: 'Verified and held safely at Circulation Desk.',
        created_at: now,
        updated_at: now
      },
      {
        id: 2,
        reported_by: 1,
        item_name: 'HP Type-C Laptop Charger (65W)',
        category: 'Charger / Cable',
        description: 'Black USB-C laptop power adapter left beside study carrel #14.',
        date_found: '2026-12-04',
        location_found: 'Silent Study & Carrels Zone (2nd Floor)',
        image_path: '',
        status: 'Approved',
        admin_comment: 'Approved for public listing.',
        created_at: now,
        updated_at: now
      },
      {
        id: 3,
        reported_by: 1,
        item_name: 'Stainless Steel Water Bottle',
        category: 'Water Bottle',
        description: '750ml insulated water bottle left on a reading table.',
        date_found: '2026-12-05',
        location_found: 'Main Reading Hall (Ground Floor)',
        image_path: '',
        status: 'Approved',
        admin_comment: 'Approved for public listing.',
        created_at: now,
        updated_at: now
      }
    ],
    Recovery_Requests: []
  };
}

function readDb() {
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialData();
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  return JSON.parse(raw);
}

function writeDb(data) {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function nextId(db, table) {
  db.counters[table] = (db.counters[table] || 0) + 1;
  return db.counters[table];
}

function assertValidStatus(status) {
  if (!VALID_STATUSES.includes(status)) {
    throw new Error(`Invalid status "${status}". Must be one of: ${VALID_STATUSES.join(', ')}`);
  }
}

function assertValidRole(role) {
  if (!VALID_ROLES.includes(role)) {
    throw new Error(`Invalid role "${role}". Must be one of: ${VALID_ROLES.join(', ')}`);
  }
}

if (require.main === module) {
  const db = readDb();
  console.log(`Database ready at ${DB_FILE}`);
  console.log(`Tables: Users(${db.Users.length}), Lost_Items(${db.Lost_Items.length}), Found_Items(${db.Found_Items.length}), Recovery_Requests(${db.Recovery_Requests.length})`);
}

module.exports = {
  DB_FILE,
  VALID_ROLES,
  VALID_STATUSES,
  hashPassword,
  verifyPassword,
  readDb,
  writeDb,
  nextId,
  assertValidStatus,
  assertValidRole,
  createInitialData
};
