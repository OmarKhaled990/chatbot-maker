const sqlite3 = require('sqlite3').verbose();
const path = require('path');

let db;

const initDatabase = async () => {
  const dbPath = process.env.DATABASE_PATH || './database.sqlite';
  db = new sqlite3.Database(dbPath);
  
  // Create tables
  await createTables();
  
  console.log(`SQLite database connected: ${dbPath}`);
  return db;
};

const createTables = () => {
  return new Promise((resolve, reject) => {
    // Users table
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        avatar TEXT,
        is_active BOOLEAN DEFAULT 1,
        last_login DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) return reject(err);
      
      // Projects table
      db.run(`
        CREATE TABLE IF NOT EXISTS projects (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          description TEXT,
          owner_id INTEGER NOT NULL,
          model TEXT DEFAULT 'llama2',
          temperature REAL DEFAULT 0.7,
          max_tokens INTEGER DEFAULT 1000,
          system_prompt TEXT DEFAULT 'You are a helpful AI assistant.',
          is_active BOOLEAN DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) return reject(err);
        
        // Chat sessions table
        db.run(`
          CREATE TABLE IF NOT EXISTS chat_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            title TEXT DEFAULT 'New Chat',
            is_active BOOLEAN DEFAULT 1,
            last_message_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
          )
        `, (err) => {
          if (err) return reject(err);
          
          // Messages table
          db.run(`
            CREATE TABLE IF NOT EXISTS messages (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              session_id INTEGER NOT NULL,
              role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
              content TEXT NOT NULL,
              tokens INTEGER DEFAULT 0,
              model TEXT DEFAULT 'llama2',
              created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
              FOREIGN KEY (session_id) REFERENCES chat_sessions (id) ON DELETE CASCADE
            )
          `, (err) => {
            if (err) return reject(err);
            
            // Files table
            db.run(`
              CREATE TABLE IF NOT EXISTS files (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id INTEGER NOT NULL,
                filename TEXT NOT NULL,
                file_path TEXT NOT NULL,
                file_size INTEGER,
                mime_type TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
              )
            `, (err) => {
              if (err) return reject(err);
              
              // Create indexes
              db.run(`CREATE INDEX IF NOT EXISTS idx_users_email ON users (email)`, (err) => {
                if (err) return reject(err);
                
                db.run(`CREATE INDEX IF NOT EXISTS idx_projects_owner ON projects (owner_id)`, (err) => {
                  if (err) return reject(err);
                  
                  db.run(`CREATE INDEX IF NOT EXISTS idx_sessions_project ON chat_sessions (project_id)`, (err) => {
                    if (err) return reject(err);
                    
                    db.run(`CREATE INDEX IF NOT EXISTS idx_sessions_user ON chat_sessions (user_id)`, (err) => {
                      if (err) return reject(err);
                      
                      db.run(`CREATE INDEX IF NOT EXISTS idx_messages_session ON messages (session_id)`, (err) => {
                        if (err) return reject(err);
                        
                        db.run(`CREATE INDEX IF NOT EXISTS idx_files_project ON files (project_id)`, (err) => {
                          if (err) return reject(err);
                          resolve();
                        });
                      });
                    });
                  });
                });
              });
            });
          });
        });
      });
    });
  });
};

const getDatabase = () => {
  if (!db) {
    return initDatabase();
  }
  return db;
};

module.exports = { initDatabase, getDatabase };