// src/main/migrations/001_initial.js
//
// Initial database schema migration.
// Wraps the CREATE TABLE statements from database.js

module.exports = {
  up: async ({ context: db }) => {
    const createTablesSql = `
      CREATE TABLE IF NOT EXISTS leads (
        id TEXT PRIMARY KEY,
        businessName TEXT NOT NULL,
        category TEXT,
        website TEXT,
        phone TEXT,
        email TEXT,
        address TEXT,
        googleMapsUrl TEXT,
        rating REAL,
        reviewCount INTEGER,
        tags TEXT,
        priority TEXT DEFAULT 'B',
        leadSource TEXT DEFAULT 'chrome-extension',
        createdDate TEXT NOT NULL,
        updatedDate TEXT NOT NULL,
        status TEXT DEFAULT 'New',
        owner TEXT,
        notes TEXT,
        history TEXT,
        customFields TEXT,
        dedupeKey TEXT,
        decisionMaker TEXT,
        companySize TEXT,
        enrichmentScore REAL
      );

      CREATE INDEX IF NOT EXISTS idx_leads_dedupe ON leads(dedupeKey);
      CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
      CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(createdDate);

      CREATE TABLE IF NOT EXISTS sync_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        receivedAt TEXT NOT NULL,
        leadCount INTEGER NOT NULL,
        source TEXT
      );

      CREATE TABLE IF NOT EXISTS blacklist (
        id TEXT PRIMARY KEY,
        matchType TEXT NOT NULL,
        value TEXT NOT NULL,
        reason TEXT,
        createdDate TEXT NOT NULL
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_blacklist_match ON blacklist(matchType, value);

      CREATE TABLE IF NOT EXISTS email_accounts (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        provider TEXT NOT NULL,
        authType TEXT NOT NULL,
        displayName TEXT,
        signature TEXT,
        imapHost TEXT, imapPort INTEGER,
        smtpHost TEXT, smtpPort INTEGER,
        credentialsEncrypted TEXT,
        status TEXT DEFAULT 'unverified',
        lastError TEXT,
        lastSyncUid INTEGER DEFAULT 0,
        dailySendCount INTEGER DEFAULT 0,
        dailySendDate TEXT,
        createdAt TEXT
      );

      CREATE TABLE IF NOT EXISTS threads (
        id TEXT PRIMARY KEY,
        accountId TEXT NOT NULL,
        leadId TEXT,
        subject TEXT,
        lastMessageAt TEXT
      );

      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        threadId TEXT NOT NULL,
        accountId TEXT NOT NULL,
        leadId TEXT,
        direction TEXT NOT NULL,
        fromAddr TEXT, toAddr TEXT,
        subject TEXT,
        bodyText TEXT,
        snippet TEXT,
        messageId TEXT,
        inReplyTo TEXT,
        uid INTEGER,
        status TEXT,
        at TEXT,
        isRead INTEGER DEFAULT 0,
        isStarred INTEGER DEFAULT 0,
        folder TEXT DEFAULT 'inbox'
      );

      CREATE INDEX IF NOT EXISTS idx_messages_thread ON messages(threadId);
      CREATE INDEX IF NOT EXISTS idx_messages_lead ON messages(leadId);

      CREATE TABLE IF NOT EXISTS oauth_apps (
        provider TEXT PRIMARY KEY,
        clientId TEXT,
        clientSecretEncrypted TEXT,
        redirectUri TEXT,
        updatedAt TEXT
      );
    `

    // Split and execute each statement
    const statements = createTablesSql
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)

    for (const statement of statements) {
      try {
        db.run(statement + ';')
      } catch (err) {
        // Table/index may already exist, which is fine
        if (!err.message.includes('already exists')) {
          throw err
        }
      }
    }
  },

  down: async ({ context: db }) => {
    // Down migration: drop all tables (careful with this in production!)
    const tables = [
      'oauth_apps',
      'messages',
      'threads',
      'email_accounts',
      'blacklist',
      'sync_log',
      'leads'
    ]

    for (const table of tables) {
      try {
        db.run(`DROP TABLE IF EXISTS ${table}`)
      } catch (err) {
        // Table may not exist, which is fine
      }
    }
  }
}
