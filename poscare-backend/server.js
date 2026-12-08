require('dotenv').config();

const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const mysql = require('mysql2/promise');
const multer = require('multer');
const xlsx = require('xlsx');

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' }));

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });
const databaseConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || ''
};
const databaseName = process.env.DB_NAME || 'poscare_db';
let pool;

const VALID_ROLES = ['Partner', 'Reception', 'Technician', 'Manager'];
const VALID_STATUSES = [
  'Submitted', 'Received', 'Diagnosing', 'Awaiting approval', 'Repairing',
  'QC check', 'No fault / scrap', 'Ready to ship', 'Shipped', 'Closed'
];

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendError(res, error) {
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
  console.error(error);
  return res.status(500).json({ error: error.message || 'Internal server error.' });
}

function normalizeStatus(status) {
  const raw = String(status || '').trim();
  const key = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const map = {
    submitted: 'Submitted', soumise: 'Submitted', soumis: 'Submitted',
    received: 'Received', recue: 'Received', recu: 'Received',
    diagnosing: 'Diagnosing', diagnostic: 'Diagnosing', 'en diagnostic': 'Diagnosing',
    'awaiting approval': 'Awaiting approval', "en attente d'approbation": 'Awaiting approval',
    'en attente d approbation': 'Awaiting approval', 'attente approbation': 'Awaiting approval',
    repairing: 'Repairing', reparation: 'Repairing', 'en reparation': 'Repairing',
    'qc check': 'QC check', 'controle qualite': 'QC check',
    'no fault / scrap': 'No fault / scrap', 'aucun defaut / rebut': 'No fault / scrap',
    'ready to ship': 'Ready to ship', 'pret a expedier': 'Ready to ship',
    shipped: 'Shipped', expedie: 'Shipped', expediee: 'Shipped',
    closed: 'Closed', cloture: 'Closed', cloturee: 'Closed'
  };
  return map[key] || raw;
}

function normalizedRole(role) {
  return String(role || '').trim().toLowerCase();
}

function toIso(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

function parseJson(value, fallback) {
  if (value == null) return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch (error) {
    console.error('Unable to parse stored JSON value:', error);
    return fallback;
  }
}

function formatHistoryEntry(entry) {
  const status = normalizeStatus(entry.new_status || entry.status);
  const actor = entry.changed_by || entry.actor_name || entry.user_name || 'Système';
  const createdAt = toIso(entry.changed_at || entry.created_at || entry.timestamp) || new Date().toISOString();
  return {
    ...entry,
    status,
    new_status: status,
    changed_by: actor,
    actor_name: actor,
    user_name: actor,
    changed_at: createdAt,
    created_at: createdAt,
    timestamp: createdAt
  };
}

function isUnderWarranty(terminal) {
  if (!terminal || !terminal.warranty_end_date) return false;
  return new Date(`${String(terminal.warranty_end_date).slice(0, 10)}T00:00:00Z`) >=
    new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
}

function warrantyDaysRemaining(terminal) {
  if (!terminal || !terminal.warranty_end_date) return null;
  const expiry = new Date(`${String(terminal.warranty_end_date).slice(0, 10)}T00:00:00Z`);
  const today = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(expiry.getTime())) return null;
  return Math.ceil((expiry - today) / 86400000);
}

function partnerOwns(req, partnerId) {
  return normalizedRole(req.user.role) !== 'partner' || String(req.user.partner_id) === String(partnerId);
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentification requise.' });
    if (!allowedRoles.some(role => normalizedRole(role) === normalizedRole(req.user.role))) {
      return res.status(403).json({ error: 'Accès refusé pour votre rôle.' });
    }
    return next();
  };
}

async function initDb() {
  const connection = await mysql.createConnection(databaseConfig);
  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${databaseName.replace(/`/g, '``')}\`
       CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await connection.end();
  }

  pool = mysql.createPool({
    ...databaseConfig,
    database: databaseName,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
    dateStrings: true,
    decimalNumbers: true
  });

  const statements = [
    `CREATE TABLE IF NOT EXISTS partners (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(190) NOT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      UNIQUE KEY uq_partners_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS users (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(190) NOT NULL,
      email VARCHAR(254) NOT NULL,
      password VARCHAR(255) NOT NULL,
      role ENUM('Partner','Reception','Technician','Manager') NOT NULL,
      partner_id BIGINT UNSIGNED NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      UNIQUE KEY uq_users_email (email),
      KEY idx_users_partner (partner_id),
      CONSTRAINT fk_users_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS problems (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      label VARCHAR(255) NOT NULL,
      UNIQUE KEY uq_problems_label (label)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS parts (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      price DECIMAL(12,2) NOT NULL DEFAULT 0,
      UNIQUE KEY uq_parts_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS terminals (
      serial_number VARCHAR(190) NOT NULL PRIMARY KEY,
      model VARCHAR(190) NOT NULL,
      partner_id BIGINT UNSIGNED NOT NULL,
      batch_number VARCHAR(190) NULL,
      purchase_date DATE NULL,
      warranty_end_date DATE NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      KEY idx_terminals_partner (partner_id),
      KEY idx_terminals_batch (batch_number),
      CONSTRAINT fk_terminals_partner FOREIGN KEY (partner_id) REFERENCES partners(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS repair_requests (
      id VARCHAR(100) NOT NULL PRIMARY KEY,
      partner_id BIGINT UNSIGNED NOT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      KEY idx_requests_partner (partner_id),
      CONSTRAINT fk_requests_partner FOREIGN KEY (partner_id) REFERENCES partners(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS repairs (
      id VARCHAR(100) NOT NULL PRIMARY KEY,
      request_id VARCHAR(100) NULL,
      serial_number VARCHAR(190) NOT NULL,
      reported_problem_id BIGINT UNSIGNED NULL,
      description TEXT NULL,
      technician_diagnosis TEXT NULL,
      diagnosis_part_ids JSON NULL,
      force_out_of_warranty TINYINT(1) NOT NULL DEFAULT 0,
      status VARCHAR(50) NOT NULL,
      is_repeat_repair TINYINT(1) NOT NULL DEFAULT 0,
      photo_url LONGTEXT NULL,
      partner_received_at DATETIME(3) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      KEY idx_repairs_serial (serial_number),
      KEY idx_repairs_status (status),
      KEY idx_repairs_request (request_id),
      CONSTRAINT fk_repairs_terminal FOREIGN KEY (serial_number) REFERENCES terminals(serial_number),
      CONSTRAINT fk_repairs_request FOREIGN KEY (request_id) REFERENCES repair_requests(id) ON DELETE SET NULL,
      CONSTRAINT fk_repairs_problem FOREIGN KEY (reported_problem_id) REFERENCES problems(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS status_history (
      id VARCHAR(120) NOT NULL PRIMARY KEY,
      repair_id VARCHAR(100) NOT NULL,
      old_status VARCHAR(50) NULL,
      new_status VARCHAR(50) NOT NULL,
      changed_by VARCHAR(190) NOT NULL,
      role VARCHAR(50) NULL,
      note TEXT NULL,
      changed_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      KEY idx_history_repair (repair_id, changed_at),
      CONSTRAINT fk_history_repair FOREIGN KEY (repair_id) REFERENCES repairs(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS quotes (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      repair_id VARCHAR(100) NOT NULL,
      labor_cost DECIMAL(12,2) NOT NULL DEFAULT 0,
      total DECIMAL(12,2) NOT NULL DEFAULT 0,
      status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
      decided_by VARCHAR(190) NULL,
      decision VARCHAR(30) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      UNIQUE KEY uq_quotes_repair (repair_id),
      CONSTRAINT fk_quotes_repair FOREIGN KEY (repair_id) REFERENCES repairs(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS quote_parts (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      quote_id BIGINT UNSIGNED NOT NULL,
      part_id BIGINT UNSIGNED NULL,
      name VARCHAR(255) NOT NULL,
      price DECIMAL(12,2) NOT NULL,
      quantity INT UNSIGNED NOT NULL DEFAULT 1,
      KEY idx_quote_parts_quote (quote_id),
      CONSTRAINT fk_quote_parts_quote FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE,
      CONSTRAINT fk_quote_parts_part FOREIGN KEY (part_id) REFERENCES parts(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS parts_used (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      repair_id VARCHAR(100) NOT NULL,
      part_id BIGINT UNSIGNED NOT NULL,
      quantity INT UNSIGNED NOT NULL DEFAULT 1,
      added_by VARCHAR(190) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      KEY idx_parts_used_repair (repair_id),
      CONSTRAINT fk_parts_used_repair FOREIGN KEY (repair_id) REFERENCES repairs(id) ON DELETE CASCADE,
      CONSTRAINT fk_parts_used_part FOREIGN KEY (part_id) REFERENCES parts(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS notifications (
      id VARCHAR(120) NOT NULL PRIMARY KEY,
      role VARCHAR(50) NOT NULL,
      target_role VARCHAR(50) NOT NULL,
      partner_id BIGINT UNSIGNED NULL,
      target_partner_name VARCHAR(190) NULL,
      repair_id VARCHAR(100) NULL,
      serial_number VARCHAR(190) NULL,
      title VARCHAR(255) NOT NULL,
      message TEXT NOT NULL,
      is_read TINYINT(1) NOT NULL DEFAULT 0,
      read_at DATETIME(3) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      KEY idx_notifications_target (target_role, partner_id, created_at),
      CONSTRAINT fk_notifications_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE SET NULL,
      CONSTRAINT fk_notifications_repair FOREIGN KEY (repair_id) REFERENCES repairs(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS sessions (
      token CHAR(64) NOT NULL PRIMARY KEY,
      user_id BIGINT UNSIGNED NOT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      KEY idx_sessions_user (user_id),
      CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  ];

  for (const statement of statements) await pool.query(statement);
}

async function insertNotification(executor, role, repair, partnerId, title, message) {
  const [partnerRows] = role === 'Partner' && partnerId != null
    ? await executor.execute('SELECT name FROM partners WHERE id = ?', [partnerId])
    : [[]];
  const id = `NOT-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  await executor.execute(
    `INSERT INTO notifications
     (id, role, target_role, partner_id, target_partner_name, repair_id, serial_number, title, message)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, role, role, role === 'Partner' ? partnerId : null, partnerRows[0] ? partnerRows[0].name : null,
      repair.id, repair.serial_number, title, message]
  );
}

async function insertHistory(executor, repairId, oldStatus, newStatus, actor, role, note, changedAt = new Date()) {
  await executor.execute(
    `INSERT INTO status_history (id, repair_id, old_status, new_status, changed_by, role, note, changed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [`HIST-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`, repairId, oldStatus,
      normalizeStatus(newStatus), actor || 'Système', role || null, note || '', changedAt]
  );
}

async function notifyRepairStatus(executor, repair, terminal, oldStatus, newStatus, actorName) {
  const [[partner]] = await executor.execute('SELECT name FROM partners WHERE id = ?', [terminal.partner_id]);
  const partnerName = partner ? partner.name : 'Partenaire';
  const serial = repair.serial_number;
  if (newStatus === 'Received') {
    await insertNotification(executor, 'Technician', repair, null, 'Terminal reçu à l’atelier', `TPE ${serial} reçu à l’atelier, prêt pour diagnostic.`);
  }
  if (newStatus === 'Awaiting approval') {
    const [[quote]] = await executor.execute('SELECT total FROM quotes WHERE repair_id = ?', [repair.id]);
    const total = Number(quote ? quote.total : 0).toFixed(2);
    await insertNotification(executor, 'Partner', repair, terminal.partner_id, 'Validation du devis requise', `Devis en attente de votre validation pour le terminal ${serial} — Total : ${total} DH.`);
    await insertNotification(executor, 'Manager', repair, null, 'Devis transmis au partenaire', `Le devis hors garantie pour ${serial} a été transmis au partenaire propriétaire pour validation — Total : ${total} DH.`);
  }
  if (newStatus === 'Repairing' && oldStatus === 'Awaiting approval') {
    await insertNotification(executor, 'Technician', repair, null, 'Devis approuvé', `Devis approuvé pour ${serial}, réparation autorisée.`);
  }
  if (newStatus === 'Ready to ship' && oldStatus === 'QC check') {
    await insertNotification(executor, 'Reception', repair, null, 'Terminal prêt à expédier', `TPE ${serial} prêt pour expédition.`);
    await insertNotification(executor, 'Manager', repair, null, 'Terminal prêt à expédier', `TPE ${serial} prêt pour expédition.`);
  }
  if (newStatus === 'Shipped') {
    await insertNotification(executor, 'Partner', repair, terminal.partner_id, 'Terminal expédié', `Votre TPE ${serial} a été expédié — confirmez la réception.`);
  }
  if (newStatus === 'Closed' && oldStatus === 'Shipped') {
    await insertNotification(executor, 'Manager', repair, null, 'Ticket clôturé', `Ticket ${serial} clôturé par ${actorName || partnerName}.`);
  }
}

function userCanTransition(role, currentStatus, nextStatus) {
  const transitions = {
    Submitted: { Received: ['Reception', 'Manager'] },
    Received: { Diagnosing: ['Technician', 'Manager'] },
    Diagnosing: {
      Repairing: ['Technician', 'Manager'],
      'No fault / scrap': ['Technician', 'Manager'],
      'Awaiting approval': ['Technician', 'Manager']
    },
    'Awaiting approval': { Repairing: ['Partner', 'Manager'], 'Ready to ship': ['Partner', 'Manager'] },
    Repairing: { 'QC check': ['Technician', 'Manager'] },
    'QC check': { 'Ready to ship': ['Technician', 'Manager'], Repairing: ['Technician', 'Manager'] },
    'No fault / scrap': { 'Ready to ship': ['Technician', 'Manager'] },
    'Ready to ship': { Shipped: ['Reception', 'Manager'] },
    Shipped: { Closed: ['Partner', 'Manager'] }
  };
  const allowed = transitions[normalizeStatus(currentStatus)] &&
    transitions[normalizeStatus(currentStatus)][normalizeStatus(nextStatus)];
  return Boolean(allowed && allowed.some(value => normalizedRole(value) === normalizedRole(role)));
}

async function getQuote(repairId, executor = pool) {
  const [[quote]] = await executor.execute('SELECT * FROM quotes WHERE repair_id = ?', [repairId]);
  if (!quote) return null;
  const [parts] = await executor.execute(
    'SELECT part_id, name, price, quantity FROM quote_parts WHERE quote_id = ? ORDER BY id',
    [quote.id]
  );
  return {
    parts: parts.map(part => ({
      part_id: part.part_id,
      name: part.name,
      price: Number(part.price),
      ...(part.quantity > 1 ? { quantity: part.quantity } : {})
    })),
    labor_cost: Number(quote.labor_cost),
    total: Number(quote.total),
    created_at: toIso(quote.created_at),
    status: quote.status,
    ...(quote.decided_by ? { decided_by: quote.decided_by } : {}),
    ...(quote.decision ? { decision: quote.decision } : {})
  };
}

async function getRepair(repairId, executor = pool) {
  const [rows] = await executor.execute(
    `SELECT r.*, t.model, t.batch_number, t.purchase_date, t.warranty_end_date, t.partner_id,
            p.name AS partner_name, pr.label AS problem_label
     FROM repairs r
     LEFT JOIN terminals t ON t.serial_number = r.serial_number
     LEFT JOIN partners p ON p.id = t.partner_id
     LEFT JOIN problems pr ON pr.id = r.reported_problem_id
     WHERE r.id = ?`,
    [repairId]
  );
  if (!rows.length) return null;
  const repair = rows[0];
  const [history] = await executor.execute(
    'SELECT * FROM status_history WHERE repair_id = ? ORDER BY changed_at, id',
    [repairId]
  );
  const [partsUsed] = await executor.execute(
    `SELECT pu.id, pu.quantity, pt.name, pt.price, pu.part_id
     FROM parts_used pu JOIN parts pt ON pt.id = pu.part_id WHERE pu.repair_id = ? ORDER BY pu.id`,
    [repairId]
  );
  const [counts] = await executor.execute(
    'SELECT COUNT(*) AS repair_count FROM repairs WHERE serial_number = ?',
    [repair.serial_number]
  );
  const diagnosisParts = parseJson(repair.diagnosis_part_ids, []);
  const terminal = { warranty_end_date: repair.warranty_end_date };
  return {
    ...repair,
    created_at: toIso(repair.created_at),
    updated_at: toIso(repair.updated_at),
    partner_received_at: toIso(repair.partner_received_at),
    status: normalizeStatus(repair.status),
    is_repeat_repair: Boolean(repair.is_repeat_repair),
    force_out_of_warranty: Boolean(repair.force_out_of_warranty),
    diagnosis_part_ids: diagnosisParts,
    quote: await getQuote(repairId, executor),
    model: repair.model || 'Feitian F20',
    batch_number: repair.batch_number || 'N/A',
    partner_name: repair.partner_name || 'N/A',
    problem_label: repair.problem_label || 'Diagnostic requis',
    repair_count: Number(counts[0].repair_count),
    previous_repair_count: Math.max(0, Number(counts[0].repair_count) - 1),
    is_under_warranty: isUnderWarranty(terminal) && !Boolean(repair.force_out_of_warranty),
    warranty_days_remaining: warrantyDaysRemaining(terminal),
    status_history: history.map(formatHistoryEntry),
    parts_used: partsUsed.map(part => ({ ...part, price: Number(part.price) }))
  };
}

async function insertPartsUsed(executor, repairId, partIds, actor) {
  for (const partId of partIds) {
    await executor.execute(
      'INSERT INTO parts_used (repair_id, part_id, quantity, added_by) VALUES (?, ?, 1, ?)',
      [repairId, partId, actor || null]
    );
  }
}

async function createQuote(executor, repairId, partIds, laborCost) {
  const uniqueIds = [...new Set(partIds.map(Number))];
  const partRecords = [];
  if (uniqueIds.length) {
    const [rows] = await executor.query(
      `SELECT id, name, price FROM parts WHERE id IN (${uniqueIds.map(() => '?').join(',')})`,
      uniqueIds
    );
    if (rows.length !== uniqueIds.length) throw new HttpError(400, 'Une ou plusieurs pièces sélectionnées sont invalides.');
    partRecords.push(...rows);
  }
  const labor = Number(laborCost);
  if (!Number.isFinite(labor) || labor < 0) throw new HttpError(400, 'Le coût de main-d’œuvre doit être positif ou nul.');
  const total = partRecords.reduce((sum, part) => sum + Number(part.price), 0) + labor;
  await executor.execute(
    `INSERT INTO quotes (repair_id, labor_cost, total, status, created_at)
     VALUES (?, ?, ?, 'pending', ?) ON DUPLICATE KEY UPDATE labor_cost = VALUES(labor_cost),
     total = VALUES(total), status = 'pending', decided_by = NULL, decision = NULL, created_at = VALUES(created_at)`,
    [repairId, labor, total, new Date()]
  );
  const [[quote]] = await executor.execute('SELECT id FROM quotes WHERE repair_id = ?', [repairId]);
  await executor.execute('DELETE FROM quote_parts WHERE quote_id = ?', [quote.id]);
  for (const part of partRecords) {
    await executor.execute(
      'INSERT INTO quote_parts (quote_id, part_id, name, price, quantity) VALUES (?, ?, ?, ?, 1)',
      [quote.id, part.id, part.name, part.price]
    );
  }
  return { total, partRecords };
}

async function seedDb() {
  const demoPartners = ['Atlas Payments', 'CMI / Banques', 'Maghreb Pay', 'Bank X', 'Retail Co'];
  for (const name of demoPartners) {
    await pool.execute('INSERT IGNORE INTO partners (name) VALUES (?)', [name]);
  }

  const [[userCount]] = await pool.query('SELECT COUNT(*) AS total FROM users');
  if (Number(userCount.total) === 0) {
    const [[atlas]] = await pool.execute('SELECT id FROM partners WHERE name = ?', ['Atlas Payments']);
    const users = [
      ['Admin Manager', 'admin@poscare.ma', '123', 'Manager', null],
      ['Agent Réception', 'reception@poscare.ma', '123', 'Reception', null],
      ['Technicien Atelier', 'tech@poscare.ma', '123', 'Technician', null],
      ['Atlas Payments', 'partner@poscare.ma', '123', 'Partner', atlas.id]
    ];
    for (const user of users) {
      await pool.execute(
        'INSERT INTO users (name, email, password, role, partner_id) VALUES (?, ?, ?, ?, ?)',
        user
      );
    }
  }

  const [[problemCount]] = await pool.query('SELECT COUNT(*) AS total FROM problems');
  if (Number(problemCount.total) === 0) {
    const problems = [
      'Écran cassé / Tactile HS',
      'Lecteur carte puce défectueux',
      'Problème batterie / Charge',
      'Imprimante thermique bloquée',
      'Erreur système / Tamper'
    ];
    for (const label of problems) await pool.execute('INSERT INTO problems (label) VALUES (?)', [label]);
  }

  const [[partCount]] = await pool.query('SELECT COUNT(*) AS total FROM parts');
  if (Number(partCount.total) === 0) {
    const standardParts = [
      ['Écran LCD Feitian F20', 450],
      ['Batterie Li-ion 2600mAh', 180],
      ['Lecteur SmartCard', 220],
      ['Module Imprimante', 300],
      ['Carte Mère F20', 850],
      ['Clavier Numérique', 150],
      ['Connecteur USB-C', 120]
    ];
    for (const [name, price] of standardParts) {
      await pool.execute('INSERT INTO parts (name, price) VALUES (?, ?)', [name, price]);
    }
  }

  const sampleTerminals = [
    ['POSCARE-001', 'Feitian F20', 'Atlas Payments', 'BATCH-2026-A', '2026-03-15', '2030-03-15'],
    ['POSCARE-002', 'PAX A920 Pro', 'Atlas Payments', 'BATCH-2026-B', '2026-04-22', '2030-04-22'],
    ['POSCARE-003', 'Ingenico Move/5000', 'Atlas Payments', 'BATCH-2026-C', '2026-06-30', '2030-06-30'],
    ['POSCARE-004', 'Verifone V240m', 'Atlas Payments', 'BATCH-2026-D', '2026-08-14', '2030-08-14'],
    ['POSCARE-005', 'PAX A80', 'Atlas Payments', 'BATCH-2026-E', '2026-10-05', '2030-10-05'],
    ['POSCARE-006', 'Sunmi P2', 'Atlas Payments', 'BATCH-2026-F', '2026-12-01', '2030-12-01'],
    ['POSCARE-QUOTE-001', 'Verifone V240m', 'Atlas Payments', 'BATCH-2024-A', '2023-01-15', '2024-01-15']
  ];
  for (const terminal of sampleTerminals) {
    const [[partner]] = await pool.execute('SELECT id FROM partners WHERE name = ?', [terminal[2]]);
    await pool.execute(
      `INSERT IGNORE INTO terminals (serial_number, model, partner_id, batch_number, purchase_date, warranty_end_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [terminal[0], terminal[1], partner.id, terminal[3], terminal[4], terminal[5]]
    );
  }

  const [[repairCount]] = await pool.query('SELECT COUNT(*) AS total FROM repairs');
  if (Number(repairCount.total) === 0) {
    const [[atlas]] = await pool.execute('SELECT id FROM partners WHERE name = ?', ['Atlas Payments']);
    const [problemRows] = await pool.query('SELECT id FROM problems ORDER BY id');
    const problemId = problemRows.length ? problemRows[0].id : null;
    const samples = [
      ['DEMO-POS-SUBMITTED', 'POSCARE-001', 'Submitted', null, '2026-11-29 08:00:00.000'],
      ['DEMO-POS-RECEIVED', 'POSCARE-002', 'Received', null, '2026-11-20 08:00:00.000'],
      ['DEMO-POS-DIAGNOSING', 'POSCARE-003', 'Diagnosing', null, '2026-11-21 08:00:00.000'],
      ['DEMO-POS-QUOTE', 'POSCARE-QUOTE-001', 'Awaiting approval', 'Connecteur USB-C endommagé, remplacement nécessaire.', '2026-11-22 08:00:00.000'],
      ['DEMO-POS-REPAIRING', 'POSCARE-004', 'Repairing', 'Remplacement écran autorisé.', '2026-11-23 08:00:00.000'],
      ['DEMO-POS-QC', 'POSCARE-005', 'QC check', 'Batterie remplacée, contrôle qualité en cours.', '2026-11-24 08:00:00.000'],
      ['DEMO-POS-READY', 'POSCARE-006', 'Ready to ship', 'Contrôle qualité validé.', '2026-11-25 08:00:00.000'],
      ['DEMO-POS-CLOSED', 'POSCARE-001', 'Closed', 'Réparation terminée.', '2026-10-25 08:00:00.000']
    ];
    for (let index = 0; index < samples.length; index += 1) {
      const [id, serial, status, diagnosis, createdAt] = samples[index];
      const requestId = `REQ-${id}`;
      await pool.execute('INSERT INTO repair_requests (id, partner_id, created_at) VALUES (?, ?, ?)', [requestId, atlas.id, createdAt]);
      await pool.execute(
        `INSERT INTO repairs
         (id, request_id, serial_number, reported_problem_id, technician_diagnosis, status, is_repeat_repair, diagnosis_part_ids, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, requestId, serial, problemId, diagnosis, status, index === 7 ? 1 : 0,
          JSON.stringify(index === 3 ? [7] : []), createdAt, createdAt]
      );
      await insertHistory(pool, id, null, status, 'Demo Partner', 'Partner', 'Donnée de démonstration', createdAt);
    }

    const [[quoteRepair]] = await pool.execute('SELECT id FROM repairs WHERE id = ?', ['DEMO-POS-QUOTE']);
    const [[usbPart]] = await pool.execute('SELECT id, name, price FROM parts WHERE name = ?', ['Connecteur USB-C']);
    if (quoteRepair && usbPart) {
      await pool.execute(
        `INSERT INTO quotes (repair_id, labor_cost, total, status, created_at)
         VALUES (?, 150, 270, 'pending', ?)`,
        [quoteRepair.id, '2026-12-07 14:36:18.907']
      );
      const [[quote]] = await pool.execute('SELECT id FROM quotes WHERE repair_id = ?', [quoteRepair.id]);
      await pool.execute(
        'INSERT INTO quote_parts (quote_id, part_id, name, price, quantity) VALUES (?, ?, ?, ?, 1)',
        [quote.id, usbPart.id, usbPart.name, usbPart.price]
      );
    }
  }
}

app.get('/api/health', (req, res) => res.json({ status: 'OK', mode: 'Local MySQL' }));

app.post('/api/register', async (req, res) => {
  const { name, full_name, email, password, role, partner_name: partnerName } = req.body;
  const userName = typeof name === 'string' ? name.trim() : (typeof full_name === 'string' ? full_name.trim() : '');
  const userEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const userPassword = typeof password === 'string' ? password : '';
  if (!userName || !userEmail || !userPassword) return res.status(400).json({ error: 'Tous les champs sont obligatoires !' });
  if (!VALID_ROLES.includes(role)) return res.status(400).json({ error: 'Choisissez un rôle valide !' });
  if (role === 'Partner' && (typeof partnerName !== 'string' || !partnerName.trim())) {
    return res.status(400).json({ error: 'Le nom du partenaire est obligatoire !' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    let partnerId = null;
    if (role === 'Partner') {
      await connection.execute('INSERT IGNORE INTO partners (name) VALUES (?)', [partnerName.trim()]);
      const [[partner]] = await connection.execute('SELECT id FROM partners WHERE LOWER(name) = LOWER(?)', [partnerName.trim()]);
      partnerId = partner.id;
    }
    const [result] = await connection.execute(
      'INSERT INTO users (name, email, password, role, partner_id) VALUES (?, ?, ?, ?, ?)',
      [userName, userEmail, userPassword, role, partnerId]
    );
    const token = crypto.randomBytes(32).toString('hex');
    await connection.execute('INSERT INTO sessions (token, user_id) VALUES (?, ?)', [token, result.insertId]);
    await connection.commit();
    const [[partner]] = partnerId == null
      ? [[null]]
      : await pool.execute('SELECT name FROM partners WHERE id = ?', [partnerId]);
    return res.status(201).json({
      id: result.insertId, name: userName, email: userEmail, role, partner_id: partnerId,
      partner_name: partner ? partner.name : null, access_token: token
    });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Cet email existe déjà !' });
    return sendError(res, error);
  } finally {
    connection.release();
  }
});

app.post('/api/login', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  try {
    const [[user]] = await pool.execute(
      `SELECT u.id, u.name, u.email, u.role, u.partner_id, p.name AS partner_name
       FROM users u LEFT JOIN partners p ON p.id = u.partner_id
       WHERE LOWER(u.email) = ? AND u.password = ?`,
      [email, password]
    );
    if (!user) return res.status(401).json({ error: 'Email ou Mot de passe incorrect !' });
    const token = crypto.randomBytes(32).toString('hex');
    await pool.execute('INSERT INTO sessions (token, user_id) VALUES (?, ?)', [token, user.id]);
    return res.json({ ...user, access_token: token });
  } catch (error) {
    return sendError(res, error);
  }
});

app.use('/api', async (req, res, next) => {
  const authorization = req.get('authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'Authentification requise.' });
  try {
    const [[row]] = await pool.execute(
      `SELECT u.id, u.name, u.email, u.role, u.partner_id, p.name AS partner_name
       FROM sessions s JOIN users u ON u.id = s.user_id
       LEFT JOIN partners p ON p.id = u.partner_id WHERE s.token = ?`,
      [token]
    );
    if (!row) return res.status(401).json({ error: 'Session invalide.' });
    req.user = row;
    req.sessionToken = token;
    return next();
  } catch (error) {
    return sendError(res, error);
  }
});

app.post('/api/logout', async (req, res) => {
  try {
    await pool.execute('DELETE FROM sessions WHERE token = ?', [req.sessionToken]);
    return res.json({ success: true });
  } catch (error) {
    return sendError(res, error);
  }
});

app.get('/api/metadata', async (req, res) => {
  try {
    const [problems] = await pool.query('SELECT id, label FROM problems ORDER BY id');
    const [parts] = await pool.query('SELECT id, name, price FROM parts ORDER BY id');
    return res.json({ problems, parts });
  } catch (error) {
    return sendError(res, error);
  }
});

app.get('/api/notifications', async (req, res) => {
  const role = normalizedRole(req.query.role || req.user.role);
  if (!['partner', 'reception', 'technician', 'manager'].includes(role)) return res.status(400).json({ error: 'Rôle invalide.' });
  if (role !== normalizedRole(req.user.role)) return res.status(403).json({ error: 'Notifications non autorisées pour ce rôle.' });
  if (role === 'partner' && (String(req.query.partner_id || '') !== String(req.user.partner_id))) {
    return res.status(403).json({ error: 'Notifications non autorisées pour ce partenaire.' });
  }
  try {
    const params = role === 'partner' ? [role, req.user.partner_id] : [role];
    const [rows] = await pool.execute(
      `SELECT n.*, n.partner_id AS target_partner_id, n.is_read AS \`read\`
       FROM notifications n WHERE LOWER(n.target_role) = ?
       ${role === 'partner' ? 'AND (n.partner_id = ? OR n.partner_id IS NULL)' : ''}
       ORDER BY n.created_at DESC`,
      params
    );
    return res.json(rows.map(row => ({
      ...row,
      created_at: toIso(row.created_at),
      read_at: toIso(row.read_at),
      target_role: row.target_role,
      read: Boolean(row.is_read),
      is_read: Boolean(row.is_read)
    })));
  } catch (error) {
    return sendError(res, error);
  }
});

app.put('/api/notifications/read-all', async (req, res) => {
  const role = normalizedRole(req.user.role);
  if (role === 'partner' && req.user.partner_id == null) {
    return res.status(403).json({ error: 'Aucun partenaire associé à ce compte.' });
  }
  try {
    const [result] = role === 'partner'
      ? await pool.execute(
        `UPDATE notifications SET is_read = 1, read_at = CURRENT_TIMESTAMP(3)
         WHERE LOWER(target_role) = ? AND (partner_id = ? OR partner_id IS NULL) AND is_read = 0`,
        [role, req.user.partner_id]
      )
      : await pool.execute(
        'UPDATE notifications SET is_read = 1, read_at = CURRENT_TIMESTAMP(3) WHERE LOWER(target_role) = ? AND is_read = 0',
        [role]
      );
    return res.json({ success: true, updated: result.affectedRows });
  } catch (error) {
    return sendError(res, error);
  }
});

app.put('/api/notifications/:id/read', async (req, res) => {
  const role = normalizedRole(req.user.role);
  try {
    const [result] = role === 'partner'
      ? await pool.execute(
        `UPDATE notifications SET is_read = 1, read_at = CURRENT_TIMESTAMP(3)
         WHERE id = ? AND LOWER(target_role) = ? AND (partner_id = ? OR partner_id IS NULL)`,
        [req.params.id, role, req.user.partner_id]
      )
      : await pool.execute(
        'UPDATE notifications SET is_read = 1, read_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND LOWER(target_role) = ?',
        [req.params.id, role]
      );
    if (!result.affectedRows) return res.status(404).json({ error: 'Notification introuvable.' });
    const [[notification]] = await pool.execute(
      'SELECT *, partner_id AS target_partner_id, is_read AS `read` FROM notifications WHERE id = ?',
      [req.params.id]
    );
    return res.json({
      success: true,
      notification: { ...notification, created_at: toIso(notification.created_at), read_at: toIso(notification.read_at), read: true, is_read: true }
    });
  } catch (error) {
    return sendError(res, error);
  }
});

app.get('/api/terminals', async (req, res) => {
  try {
    const partnerFilter = normalizedRole(req.user.role) === 'partner' ? 'WHERE t.partner_id = ?' : '';
    const params = normalizedRole(req.user.role) === 'partner' ? [req.user.partner_id] : [];
    const [rows] = await pool.execute(
      `SELECT t.*, p.name AS partner_name, COUNT(r.id) AS repair_count
       FROM terminals t LEFT JOIN partners p ON p.id = t.partner_id
       LEFT JOIN repairs r ON r.serial_number = t.serial_number ${partnerFilter}
       GROUP BY t.serial_number ORDER BY t.serial_number`,
      params
    );
    return res.json(rows.map(terminal => ({
      ...terminal,
      repair_count: Number(terminal.repair_count),
      is_under_warranty: isUnderWarranty(terminal),
      warranty_days_remaining: warrantyDaysRemaining(terminal)
    })));
  } catch (error) {
    return sendError(res, error);
  }
});

app.get('/api/terminals/:serial', async (req, res) => {
  try {
    const [[terminal]] = await pool.execute(
      `SELECT t.*, p.name AS partner_name FROM terminals t
       LEFT JOIN partners p ON p.id = t.partner_id WHERE t.serial_number = ?`,
      [req.params.serial]
    );
    if (!terminal || !partnerOwns(req, terminal.partner_id)) {
      return res.status(404).json({ error: 'Terminal introuvable dans la base !' });
    }
    const [repairs] = await pool.execute(
      `SELECT r.*, pr.label AS problem_label FROM repairs r
       LEFT JOIN problems pr ON pr.id = r.reported_problem_id
       WHERE r.serial_number = ? ORDER BY r.created_at DESC`,
      [req.params.serial]
    );
    const history = await Promise.all(repairs.map(async repair => {
      const enriched = await getRepair(repair.id);
      return { ...enriched, problem_label: repair.problem_label || 'Autre' };
    }));
    return res.json({
      ...terminal,
      is_under_warranty: isUnderWarranty(terminal),
      warranty_days_remaining: warrantyDaysRemaining(terminal),
      repair_count: history.length,
      repair_history: history
    });
  } catch (error) {
    return sendError(res, error);
  }
});

app.get('/api/repairs', async (req, res) => {
  try {
    const partnerFilter = normalizedRole(req.user.role) === 'partner' ? 'AND t.partner_id = ?' : '';
    const params = normalizedRole(req.user.role) === 'partner' ? [req.user.partner_id] : [];
    const [rows] = await pool.execute(
      `SELECT r.id FROM repairs r JOIN terminals t ON t.serial_number = r.serial_number
       WHERE 1 = 1 ${partnerFilter} ORDER BY r.created_at DESC`,
      params
    );
    const repairs = await Promise.all(rows.map(row => getRepair(row.id)));
    return res.json(repairs);
  } catch (error) {
    return sendError(res, error);
  }
});

app.get('/api/repairs/:id', async (req, res) => {
  try {
    const repair = await getRepair(req.params.id);
    if (!repair || !partnerOwns(req, repair.partner_id)) return res.status(404).json({ error: 'Not found' });
    return res.json(repair);
  } catch (error) {
    return sendError(res, error);
  }
});

app.post('/api/requests', requireRole('Partner'), async (req, res) => {
  const { items } = req.body;
  if (!Array.isArray(items) || items.length === 0 || items.some(item =>
    !item || typeof item.serial_number !== 'string' || !item.serial_number.trim())) {
    return res.status(400).json({ error: 'Ajoutez au moins un terminal !' });
  }
  if (req.user.partner_id == null) return res.status(403).json({ error: 'Aucun partenaire associé à ce compte.' });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const requestId = `REQ-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const createdAt = new Date();
    await connection.execute('INSERT INTO repair_requests (id, partner_id, created_at) VALUES (?, ?, ?)', [requestId, req.user.partner_id, createdAt]);
    const createdRepairs = [];

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      const serial = item.serial_number.trim();
      const [[terminal]] = await connection.execute(
        'SELECT * FROM terminals WHERE LOWER(serial_number) = LOWER(?) FOR UPDATE',
        [serial]
      );
      if (terminal && String(terminal.partner_id) !== String(req.user.partner_id)) {
        throw new HttpError(403, `Le terminal ${serial} appartient à un autre partenaire.`);
      }
      if (!terminal && (
        typeof item.model !== 'string' || !item.model.trim() ||
        typeof item.purchase_date !== 'string' || Number.isNaN(Date.parse(item.purchase_date))
      )) {
        throw new HttpError(400, `Le modèle et la date d’achat sont requis pour le nouveau terminal ${serial}.`);
      }
      let actualTerminal = terminal;
      if (!actualTerminal) {
        const purchaseDate = new Date(`${item.purchase_date.slice(0, 10)}T00:00:00Z`);
        const warrantyEnd = new Date(purchaseDate);
        warrantyEnd.setUTCFullYear(warrantyEnd.getUTCFullYear() + 1);
        await connection.execute(
          `INSERT INTO terminals (serial_number, model, partner_id, batch_number, purchase_date, warranty_end_date)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [serial, item.model.trim(), req.user.partner_id, item.batch_number || 'LOT-2026',
            purchaseDate.toISOString().slice(0, 10), warrantyEnd.toISOString().slice(0, 10)]
        );
        [[actualTerminal]] = await connection.execute('SELECT * FROM terminals WHERE serial_number = ?', [serial]);
      }
      const [[prior]] = await connection.execute('SELECT COUNT(*) AS total FROM repairs WHERE serial_number = ?', [actualTerminal.serial_number]);
      const repairId = `REP-${Date.now()}-${index + 1}-${crypto.randomBytes(2).toString('hex')}`;
      const problemId = Number(item.reported_problem_id || item.problem_id) || 1;
      await connection.execute(
        `INSERT INTO repairs
         (id, request_id, serial_number, reported_problem_id, description, status, is_repeat_repair, photo_url, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'Submitted', ?, ?, ?, ?)`,
        [repairId, requestId, actualTerminal.serial_number, problemId, item.description || '',
          Number(prior.total) > 0 ? 1 : 0, item.photo_url || null, createdAt, createdAt]
      );
      const newRepair = {
        id: repairId, request_id: requestId, serial_number: actualTerminal.serial_number,
        reported_problem_id: problemId, description: item.description || '', status: 'Submitted',
        is_repeat_repair: Number(prior.total) > 0, created_at: createdAt.toISOString(), updated_at: createdAt.toISOString()
      };
      await insertHistory(connection, repairId, null, 'Submitted', req.user.name, req.user.role, 'Demande soumise par le partenaire', createdAt);
      await insertNotification(connection, 'Reception', newRepair, null, 'Nouvelle demande de réparation', `Nouveau ticket soumis pour le terminal ${actualTerminal.serial_number}.`);
      await insertNotification(connection, 'Manager', newRepair, null, 'Nouvelle demande de réparation', `Nouveau ticket soumis pour le terminal ${actualTerminal.serial_number}.`);
      createdRepairs.push(newRepair);
    }

    await connection.commit();
    return res.status(201).json({ request_id: requestId, requestId, repairs: createdRepairs });
  } catch (error) {
    await connection.rollback();
    return sendError(res, error);
  } finally {
    connection.release();
  }
});

async function handleTransition(req, res) {
  const rawStatus = req.body.status || req.body.new_status || req.body.newStatus;
  const nextStatus = normalizeStatus(rawStatus);
  const note = req.body.note || req.body.comment || '';
  if (!VALID_STATUSES.includes(nextStatus)) return res.status(400).json({ error: `Statut invalide: ${rawStatus}` });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[repair]] = await connection.execute('SELECT * FROM repairs WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!repair) throw new HttpError(404, 'Réparation introuvable.');
    const [[terminal]] = await connection.execute('SELECT * FROM terminals WHERE serial_number = ?', [repair.serial_number]);
    if (!partnerOwns(req, terminal.partner_id)) throw new HttpError(403, 'Accès non autorisé.');
    const currentStatus = normalizeStatus(repair.status);
    if (!userCanTransition(req.user.role, currentStatus, nextStatus)) {
      throw new HttpError(403, `Transition non autorisée de "${currentStatus}" vers "${nextStatus}" pour le rôle ${req.user.role}.`);
    }

    const now = new Date();
    const diagnosis = req.body.diagnosis !== undefined ? String(req.body.diagnosis) : repair.technician_diagnosis;
    let partIds = req.body.part_ids === undefined
      ? parseJson(repair.diagnosis_part_ids, [])
      : req.body.part_ids;
    if (!Array.isArray(partIds)) throw new HttpError(400, 'Une ou plusieurs pièces sélectionnées sont invalides.');
    partIds = [...new Set(partIds.map(Number))];
    const wantsQuote = nextStatus === 'Awaiting approval';
    const needsQuote = wantsQuote && (!isUnderWarranty(terminal) || Boolean(req.body.force_out_of_warranty));
    if (wantsQuote) {
      if (normalizedRole(req.user.role) !== 'technician' && normalizedRole(req.user.role) !== 'manager') {
        throw new HttpError(403, 'Le forçage hors garantie est réservé au devis du technicien.');
      }
      if (!diagnosis || !diagnosis.trim()) throw new HttpError(400, 'Saisissez le diagnostic avant de continuer.');
      if (isUnderWarranty(terminal) && req.body.force_out_of_warranty && normalizedRole(req.user.role) !== 'technician') {
        throw new HttpError(403, 'Le forçage hors garantie est réservé au devis du technicien.');
      }
      if (!needsQuote) throw new HttpError(400, 'Un terminal sous garantie ne nécessite pas de devis.');
      await createQuote(connection, repair.id, partIds, req.body.labor_cost === undefined ? 150 : req.body.labor_cost);
    }

    const forceOut = req.body.force_out_of_warranty === undefined
      ? Boolean(repair.force_out_of_warranty)
      : Boolean(req.body.force_out_of_warranty);
    if (nextStatus === 'Repairing' && currentStatus === 'Diagnosing') {
      if (!diagnosis || !diagnosis.trim()) throw new HttpError(400, 'Saisissez le diagnostic avant de continuer.');
      if (!isUnderWarranty(terminal) && !forceOut) {
        throw new HttpError(400, 'Un terminal hors garantie doit recevoir un devis approuvé.');
      }
      if (forceOut && normalizedRole(req.user.role) !== 'technician') {
        throw new HttpError(403, 'Le forçage hors garantie est réservé au devis du technicien.');
      }
      if (partIds.length) {
        const [parts] = await connection.query(
          `SELECT id FROM parts WHERE id IN (${partIds.map(() => '?').join(',')})`,
          partIds
        );
        if (parts.length !== partIds.length) throw new HttpError(400, 'Une ou plusieurs pièces sélectionnées sont invalides.');
      }
      await insertPartsUsed(connection, repair.id, partIds, req.user.name);
    }

    if (nextStatus === 'Repairing' && currentStatus === 'Awaiting approval') {
      const [[quote]] = await connection.execute('SELECT status FROM quotes WHERE repair_id = ?', [repair.id]);
      if (!quote || quote.status !== 'approved') throw new HttpError(400, 'Un terminal hors garantie doit recevoir un devis approuvé.');
      const [quoteParts] = await connection.execute('SELECT part_id, quantity FROM quote_parts WHERE quote_id = (SELECT id FROM quotes WHERE repair_id = ?)', [repair.id]);
      for (const part of quoteParts) {
        if (part.part_id != null) {
          await connection.execute(
            'INSERT INTO parts_used (repair_id, part_id, quantity, added_by) VALUES (?, ?, ?, ?)',
            [repair.id, part.part_id, part.quantity, req.user.name]
          );
        }
      }
    }

    await connection.execute(
      `UPDATE repairs SET status = ?, technician_diagnosis = ?, diagnosis_part_ids = ?,
       force_out_of_warranty = ?, updated_at = ? WHERE id = ?`,
      [nextStatus, diagnosis || null, JSON.stringify(partIds), forceOut ? 1 : 0, now, repair.id]
    );
    await insertHistory(connection, repair.id, currentStatus, nextStatus, req.user.name, req.user.role, note, now);
    const repairForNotification = { ...repair, id: repair.id, serial_number: repair.serial_number };
    await notifyRepairStatus(connection, repairForNotification, terminal, currentStatus, nextStatus, req.user.name);
    await connection.commit();
    return res.json({ success: true, repair: await getRepair(repair.id) });
  } catch (error) {
    await connection.rollback();
    return sendError(res, error);
  } finally {
    connection.release();
  }
}

app.put('/api/repairs/:id/transition', handleTransition);
app.put('/api/repairs/:id/status', handleTransition);
app.patch('/api/repairs/:id/status', handleTransition);
app.post('/api/repairs/:id/status', handleTransition);
app.put('/api/repairs/:id', handleTransition);
app.patch('/api/repairs/:id', handleTransition);

app.put('/api/repairs/:id/diagnosis', requireRole('Technician', 'Manager'), async (req, res) => {
  const diagnosis = typeof req.body.diagnosis === 'string' ? req.body.diagnosis.trim() : '';
  const partIds = Array.isArray(req.body.part_ids) ? [...new Set(req.body.part_ids.map(Number))] : [];
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[repair]] = await connection.execute('SELECT * FROM repairs WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!repair) throw new HttpError(404, 'Réparation introuvable.');
    if (normalizeStatus(repair.status) !== 'Diagnosing') throw new HttpError(400, 'Le diagnostic ne peut pas être modifié à cette étape.');
    if (!diagnosis) throw new HttpError(400, 'Saisissez le diagnostic avant de continuer.');
    if (partIds.length) {
      const [validParts] = await connection.query(
        `SELECT id FROM parts WHERE id IN (${partIds.map(() => '?').join(',')})`,
        partIds
      );
      if (validParts.length !== partIds.length) throw new HttpError(400, 'Une ou plusieurs pièces sélectionnées sont invalides.');
    }
    await connection.execute(
      'UPDATE repairs SET technician_diagnosis = ?, diagnosis_part_ids = ?, updated_at = ? WHERE id = ?',
      [diagnosis, JSON.stringify(partIds), new Date(), repair.id]
    );
    await connection.commit();
    return res.json({ success: true, repair: await getRepair(repair.id) });
  } catch (error) {
    await connection.rollback();
    return sendError(res, error);
  } finally {
    connection.release();
  }
});

app.post('/api/repairs/:id/quote-decision', async (req, res) => {
  const decision = String(req.body.decision || '').toLowerCase();
  if (!['approved', 'rejected'].includes(decision)) return res.status(400).json({ error: 'Décision de devis invalide.' });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[repair]] = await connection.execute('SELECT * FROM repairs WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!repair) throw new HttpError(404, 'Réparation introuvable.');
    const [[terminal]] = await connection.execute('SELECT * FROM terminals WHERE serial_number = ?', [repair.serial_number]);
    if (normalizedRole(req.user.role) !== 'manager' &&
        (normalizedRole(req.user.role) !== 'partner' || String(req.user.partner_id) !== String(terminal.partner_id))) {
      throw new HttpError(403, 'Seul le partenaire propriétaire peut décider de ce devis.');
    }
    if (normalizeStatus(repair.status) !== 'Awaiting approval') throw new HttpError(400, 'Aucun devis en attente pour cette réparation.');
    const [result] = await connection.execute(
      `UPDATE quotes SET status = ?, decision = ?, decided_by = ? WHERE repair_id = ? AND status = 'pending'`,
      [decision, decision, req.user.name, repair.id]
    );
    if (!result.affectedRows) throw new HttpError(400, 'Aucun devis en attente pour cette réparation.');

    if (decision === 'approved') {
      const now = new Date();
      await connection.execute(
        'UPDATE repairs SET status = ?, updated_at = ? WHERE id = ?',
        ['Repairing', now, repair.id]
      );
      await insertHistory(connection, repair.id, 'Awaiting approval', 'Repairing', req.user.name, req.user.role, 'Devis approuvé', now);
      await notifyRepairStatus(connection, repair, terminal, 'Awaiting approval', 'Repairing', req.user.name);
      const [quoteParts] = await connection.execute(
        'SELECT part_id, quantity FROM quote_parts WHERE quote_id = (SELECT id FROM quotes WHERE repair_id = ?)',
        [repair.id]
      );
      for (const part of quoteParts) {
        if (part.part_id != null) {
          await connection.execute(
            'INSERT INTO parts_used (repair_id, part_id, quantity, added_by) VALUES (?, ?, ?, ?)',
            [repair.id, part.part_id, part.quantity, req.user.name]
          );
        }
      }
    } else {
      const now = new Date();
      await connection.execute(
        'UPDATE repairs SET status = ?, updated_at = ? WHERE id = ?',
        ['No fault / scrap', now, repair.id]
      );
      await insertHistory(
        connection, repair.id, 'Awaiting approval', 'No fault / scrap',
        req.user.name, req.user.role, 'Devis refusé par le partenaire.', now
      );
    }
    await connection.commit();
    return res.json({ success: true, repair: await getRepair(repair.id) });
  } catch (error) {
    await connection.rollback();
    return sendError(res, error);
  } finally {
    connection.release();
  }
});

app.post('/api/repairs/:id/parts', requireRole('Technician', 'Manager'), async (req, res) => {
  const quantity = Math.max(1, Number(req.body.quantity) || 1);
  try {
    const [[repair]] = await pool.execute('SELECT id FROM repairs WHERE id = ?', [req.params.id]);
    if (!repair) return res.status(404).json({ error: 'Réparation introuvable.' });
    const [[part]] = await pool.execute('SELECT id FROM parts WHERE id = ?', [req.body.part_id]);
    if (!part) return res.status(404).json({ error: 'Pièce introuvable.' });
    const [result] = await pool.execute(
      'INSERT INTO parts_used (repair_id, part_id, quantity, added_by) VALUES (?, ?, ?, ?)',
      [repair.id, part.id, quantity, req.user.name]
    );
    return res.status(201).json({
      id: result.insertId, repair_id: repair.id, part_id: part.id, quantity,
      added_by: req.user.name, created_at: new Date().toISOString()
    });
  } catch (error) {
    return sendError(res, error);
  }
});

app.get('/api/stats', requireRole('Manager'), async (req, res) => {
  try {
    const [[totals]] = await pool.query(
      'SELECT COUNT(*) AS total_repairs, SUM(is_repeat_repair = 1) AS repeat_repairs FROM repairs'
    );
    const [byStatus] = await pool.query(
      'SELECT status, COUNT(*) AS count FROM repairs GROUP BY status ORDER BY count DESC'
    );
    const [topParts] = await pool.query(
      `SELECT pt.name, SUM(pu.quantity) AS total_used
       FROM parts_used pu JOIN parts pt ON pt.id = pu.part_id
       GROUP BY pt.id, pt.name ORDER BY total_used DESC LIMIT 5`
    );
    const [batches] = await pool.query(
      `SELECT t.batch_number, COUNT(DISTINCT t.serial_number) AS terminal_count,
       COUNT(DISTINCT r.serial_number) AS failed_count
       FROM terminals t LEFT JOIN repairs r ON r.serial_number = t.serial_number
       WHERE t.batch_number IS NOT NULL AND t.batch_number <> ''
       GROUP BY t.batch_number ORDER BY failed_count DESC, t.batch_number`
    );
    const [[mttr]] = await pool.query(
      `SELECT AVG(TIMESTAMPDIFF(SECOND, created_at, updated_at)) AS average_seconds,
       COUNT(*) AS completed_repairs FROM repairs WHERE status = 'Closed'`
    );
    const avgHours = Number(mttr.average_seconds || 0) / 3600;
    return res.json({
      total_repairs: Number(totals.total_repairs || 0),
      repeat_repairs: Number(totals.repeat_repairs || 0),
      by_status: byStatus.map(row => ({ status: normalizeStatus(row.status), count: Number(row.count) })),
      top_parts: topParts.map(row => ({ name: row.name, total_used: Number(row.total_used) })),
      failures_per_batch: batches.map(batch => ({
        batch_number: batch.batch_number,
        terminal_count: Number(batch.terminal_count),
        failed_count: Number(batch.failed_count),
        rate: Number(batch.terminal_count) ? Math.round(Number(batch.failed_count) / Number(batch.terminal_count) * 100) : 0
      })),
      mttr: Number(mttr.completed_repairs)
        ? { hours: Math.round(avgHours), days: Number((avgHours / 24).toFixed(1)), completed_repairs: Number(mttr.completed_repairs) }
        : null
    });
  } catch (error) {
    return sendError(res, error);
  }
});

function excelDate(value, fallback) {
  if (typeof value === 'number') {
    const parsed = xlsx.SSF.parse_date_code(value);
    if (parsed) return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
  }
  if (value) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString().slice(0, 10);
  }
  return fallback;
}

app.post('/api/import-excel', requireRole('Reception', 'Manager'), upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Aucun fichier envoyé' });
  let rows;
  try {
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer', cellDates: true });
    if (!workbook.SheetNames.length) return res.status(400).json({ error: 'Le fichier ne contient aucune feuille.' });
    rows = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: '' });
  } catch (error) {
    return res.status(400).json({ error: 'Fichier Excel invalide.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    let imported = 0;
    let repeats = 0;
    let terminalsCreated = 0;
    let problemsCreated = 0;
    let partsCreated = 0;
    let skipped = 0;
    const format = String(req.body.format || '');
    const now = new Date();

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const serial = String(row.Serial || row['S/N'] || row.serial_number || row['Numero de serie'] || row['Numéro de série'] || row.SN || '').trim();
      if (!serial) {
        skipped += 1;
        continue;
      }
      const model = String(row.Model || row['Modèle'] || row.modele || 'Feitian F20').trim();
      const partnerName = String(row.Partner || row.Client || row.Banque || 'Atlas Payments').trim();
      const batch = String(row.Batch || row.Lot || row.batch_number || 'BATCH-IMPORT').trim();
      const problemLabel = String(row.Problem || row.Panne || row.Diagnostic || row.problem || '').trim();
      const partName = String(row.Part || row.Piece || row['Pièce'] || '').trim();
      const status = normalizeStatus(String(row.Status || row.Statut || (format === 'repaired' ? 'Closed' : 'Submitted')).trim());
      const purchaseDate = excelDate(row.purchase_date || row['Purchase date'] || row['Date d’achat'], now.toISOString().slice(0, 10));
      const warrantyDate = excelDate(row.warranty_end_date || row['Warranty end date'], '');

      await connection.execute('INSERT IGNORE INTO partners (name) VALUES (?)', [partnerName]);
      const [[partner]] = await connection.execute('SELECT id FROM partners WHERE LOWER(name) = LOWER(?)', [partnerName]);
      let [[terminal]] = await connection.execute(
        'SELECT * FROM terminals WHERE LOWER(serial_number) = LOWER(?) FOR UPDATE',
        [serial]
      );
      if (!terminal) {
        const expiry = warrantyDate || `${Number(purchaseDate.slice(0, 4)) + 1}${purchaseDate.slice(4)}`;
        await connection.execute(
          `INSERT INTO terminals (serial_number, model, partner_id, batch_number, purchase_date, warranty_end_date)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [serial, model, partner.id, batch, purchaseDate, expiry]
        );
        terminalsCreated += 1;
        [[terminal]] = await connection.execute('SELECT * FROM terminals WHERE serial_number = ?', [serial]);
      }
      const [[prior]] = await connection.execute('SELECT COUNT(*) AS total FROM repairs WHERE serial_number = ?', [terminal.serial_number]);
      const repeat = Number(prior.total) > 0;
      if (repeat) repeats += 1;
      let problemId = null;
      if (problemLabel) {
        const [problemInsert] = await connection.execute('INSERT IGNORE INTO problems (label) VALUES (?)', [problemLabel]);
        const [[problem]] = await connection.execute('SELECT id FROM problems WHERE label = ?', [problemLabel]);
        problemId = problem.id;
        if (problemInsert.affectedRows) problemsCreated += 1;
      }
      const requestId = `IMP-${Date.now()}-${index}-${crypto.randomBytes(2).toString('hex')}`;
      await connection.execute('INSERT INTO repair_requests (id, partner_id, created_at) VALUES (?, ?, ?)', [requestId, partner.id, now]);
      const repairId = `REP-IMP-${Date.now()}-${index}-${crypto.randomBytes(2).toString('hex')}`;
      await connection.execute(
        `INSERT INTO repairs
         (id, request_id, serial_number, reported_problem_id, technician_diagnosis, status, is_repeat_repair, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [repairId, requestId, terminal.serial_number, problemId, problemLabel || 'Import Excel', status, repeat ? 1 : 0, now, now]
      );
      if (partName) {
        let [[part]] = await connection.execute('SELECT id FROM parts WHERE LOWER(name) = LOWER(?)', [partName]);
        if (!part) {
          await connection.execute('INSERT INTO parts (name, price) VALUES (?, 0)', [partName]);
          [[part]] = await connection.execute('SELECT id FROM parts WHERE name = ?', [partName]);
          partsCreated += 1;
        }
        await connection.execute(
          'INSERT INTO parts_used (repair_id, part_id, quantity, added_by) VALUES (?, ?, 1, ?)',
          [repairId, part.id, 'Excel Import']
        );
      }
      await insertHistory(connection, repairId, null, status, 'Excel Import', 'Manager', '', now);
      imported += 1;
    }
    await connection.commit();
    return res.json({
      success: true, rows: rows.length, imported, terminals_created: terminalsCreated,
      repeats, problems_created: problemsCreated, parts_created: partsCreated, skipped
    });
  } catch (error) {
    await connection.rollback();
    return sendError(res, error);
  } finally {
    connection.release();
  }
});

app.post('/api/terminals/import', requireRole('Reception', 'Manager', 'Partner'), upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Aucun fichier Excel fourni.' });
  const connection = await pool.getConnection();
  try {
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer', cellDates: true });
    if (!workbook.SheetNames.length) throw new HttpError(400, 'Le fichier ne contient aucune feuille.');
    const rows = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: '' });
    await connection.beginTransaction();
    let imported = 0;
    for (const row of rows) {
      const serial = String(row.serial_number || row.Serial || row.SN || '').trim();
      if (!serial) continue;
      const [[exists]] = await connection.execute('SELECT serial_number FROM terminals WHERE LOWER(serial_number) = LOWER(?)', [serial]);
      if (exists) continue;
      const partnerId = normalizedRole(req.user.role) === 'partner' ? req.user.partner_id : (Number(row.partner_id) || 1);
      const purchase = excelDate(row.purchase_date, new Date().toISOString().slice(0, 10));
      const expiry = excelDate(row.warranty_end_date, `${Number(purchase.slice(0, 4)) + 1}${purchase.slice(4)}`);
      await connection.execute(
        `INSERT INTO terminals (serial_number, model, partner_id, batch_number, purchase_date, warranty_end_date)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [serial, String(row.model || 'Feitian F20').trim(), partnerId, String(row.batch_number || 'LOT-IMPORT').trim(), purchase, expiry]
      );
      imported += 1;
    }
    await connection.commit();
    return res.json({ success: true, imported });
  } catch (error) {
    await connection.rollback();
    return sendError(res, error);
  } finally {
    connection.release();
  }
});

app.get('/api/users', requireRole('Manager'), async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT id, name, email, role, partner_id, created_at FROM users ORDER BY id'
    );
    return res.json(users.map(user => ({ ...user, created_at: toIso(user.created_at) })));
  } catch (error) {
    return sendError(res, error);
  }
});

async function startServer() {
  await initDb();
  await seedDb();
  const port = Number(process.env.PORT || 5000);
  app.listen(port, () => console.log(`PosCare MySQL Backend running on http://localhost:${port}`));
}

startServer().catch(error => {
  console.error('Unable to initialize the MySQL database:', error);
  process.exitCode = 1;
});
