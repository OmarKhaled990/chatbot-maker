const { getDatabase } = require('../config/database');

class ChatSession {
  constructor(data) {
    this.id = data.id;
    this.projectId = data.project_id;
    this.userId = data.user_id;
    this.title = data.title;
    this.isActive = data.is_active;
    this.lastMessageAt = data.last_message_at;
    this.createdAt = data.created_at;
    this.updatedAt = data.updated_at;
    this.messages = data.messages || [];
  }

  static async create(sessionData) {
    const db = getDatabase();
    const { projectId, userId, title = 'New Chat' } = sessionData;
    
    return new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        INSERT INTO chat_sessions (project_id, user_id, title) 
        VALUES (?, ?, ?)
      `);
      
      stmt.run(projectId, userId, title, function(err) {
        if (err) return reject(err);
        
        // Get the created session
        const selectStmt = db.prepare('SELECT * FROM chat_sessions WHERE id = ?');
        selectStmt.get(this.lastID, (err, session) => {
          if (err) return reject(err);
          resolve(new ChatSession(session));
        });
      });
    });
  }

  static async findById(id) {
    const db = getDatabase();
    return new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        SELECT * FROM chat_sessions 
        WHERE id = ? AND is_active = 1
      `);
      stmt.get(id, (err, session) => {
        if (err) return reject(err);
        
        if (!session) return resolve(null);
        
        // Get messages for this session
        const messagesStmt = db.prepare(`
          SELECT * FROM messages 
          WHERE session_id = ? 
          ORDER BY created_at ASC
        `);
        messagesStmt.all(id, (err, messages) => {
          if (err) return reject(err);
          resolve(new ChatSession({ ...session, messages }));
        });
      });
    });
  }

  static async findByUserAndProject(userId, projectId) {
    const db = getDatabase();
    return new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        SELECT * FROM chat_sessions 
        WHERE user_id = ? AND project_id = ? AND is_active = 1 
        ORDER BY last_message_at DESC
      `);
      stmt.all(userId, projectId, (err, sessions) => {
        if (err) return reject(err);
        resolve(sessions.map(session => new ChatSession(session)));
      });
    });
  }

  static async findByUserAndId(userId, sessionId) {
    const db = getDatabase();
    return new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        SELECT * FROM chat_sessions 
        WHERE id = ? AND user_id = ? AND is_active = 1
      `);
      stmt.get(sessionId, userId, (err, session) => {
        if (err) return reject(err);
        
        if (!session) return resolve(null);
        
        // Get messages for this session
        const messagesStmt = db.prepare(`
          SELECT * FROM messages 
          WHERE session_id = ? 
          ORDER BY created_at ASC
        `);
        messagesStmt.all(sessionId, (err, messages) => {
          if (err) return reject(err);
          resolve(new ChatSession({ ...session, messages }));
        });
      });
    });
  }

  async addMessage(messageData) {
    const db = getDatabase();
    const { role, content, tokens = 0, model = 'llama2' } = messageData;
    
    return new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        INSERT INTO messages (session_id, role, content, tokens, model) 
        VALUES (?, ?, ?, ?, ?)
      `);
      
      stmt.run(this.id, role, content, tokens, model, function(err) {
        if (err) return reject(err);
        
        // Update last message time
        const updateStmt = db.prepare(`
          UPDATE chat_sessions 
          SET last_message_at = CURRENT_TIMESTAMP 
          WHERE id = ?
        `);
        updateStmt.run(this.id, (err) => {
          if (err) return reject(err);
          
          // Update title if it's the first message
          if (this.messages.length === 0) {
            const title = content.length > 50 ? content.substring(0, 50) + '...' : content;
            const titleStmt = db.prepare('UPDATE chat_sessions SET title = ? WHERE id = ?');
            titleStmt.run(title, this.id, (err) => {
              if (err) return reject(err);
              this.title = title;
              
              // Add to local messages array
              this.messages.push({
                id: this.lastID,
                role,
                content,
                timestamp: new Date().toISOString(),
                metadata: { tokens, model }
              });
              
              resolve(this.lastID);
            });
          } else {
            // Add to local messages array
            this.messages.push({
              id: this.lastID,
              role,
              content,
              timestamp: new Date().toISOString(),
              metadata: { tokens, model }
            });
            
            resolve(this.lastID);
          }
        });
      }.bind(this));
    });
  }

  async delete() {
    const db = getDatabase();
    return new Promise((resolve, reject) => {
      const stmt = db.prepare('UPDATE chat_sessions SET is_active = 0 WHERE id = ?');
      stmt.run(this.id, (err) => {
        if (err) return reject(err);
        resolve();
      });
    });
  }

  toJSON() {
    return {
      _id: this.id,
      project: this.projectId,
      user: this.userId,
      title: this.title,
      messages: this.messages,
      isActive: this.isActive,
      lastMessageAt: this.lastMessageAt,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = ChatSession;