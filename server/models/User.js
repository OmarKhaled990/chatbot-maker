const { getDatabase } = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.email = data.email;
    this.password = data.password;
    this.avatar = data.avatar;
    this.isActive = data.is_active;
    this.lastLogin = data.last_login;
    this.createdAt = data.created_at;
    this.updatedAt = data.updated_at;
  }

  static async create(userData) {
    const db = getDatabase();
    const { name, email, password } = userData;
    
    // Hash password
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    return new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        INSERT INTO users (name, email, password) 
        VALUES (?, ?, ?)
      `);
      
      stmt.run(name, email, hashedPassword, function(err) {
        if (err) return reject(err);
        // Get the created user
        const selectStmt = db.prepare('SELECT * FROM users WHERE id = ?');
        selectStmt.get(this.lastID, (err, user) => {
          if (err) return reject(err);
          resolve(new User(user));
        });
      });
    });
  }

  static async findById(id) {
    const db = getDatabase();
    return new Promise((resolve, reject) => {
      const stmt = db.prepare('SELECT * FROM users WHERE id = ? AND is_active = 1');
      stmt.get(id, (err, user) => {
        if (err) return reject(err);
        resolve(user ? new User(user) : null);
      });
    });
  }

  static async findByEmail(email) {
    const db = getDatabase();
    return new Promise((resolve, reject) => {
      const stmt = db.prepare('SELECT * FROM users WHERE email = ? AND is_active = 1');
      stmt.get(email, (err, user) => {
        if (err) return reject(err);
        resolve(user ? new User(user) : null);
      });
    });
  }

  static async findByEmailWithPassword(email) {
    const db = getDatabase();
    return new Promise((resolve, reject) => {
      const stmt = db.prepare('SELECT * FROM users WHERE email = ? AND is_active = 1');
      stmt.get(email, (err, user) => {
        if (err) return reject(err);
        resolve(user ? new User(user) : null);
      });
    });
  }

  async comparePassword(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
  }

  async updateLastLogin() {
    const db = getDatabase();
    return new Promise((resolve, reject) => {
      const stmt = db.prepare('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?');
      stmt.run(this.id, (err) => {
        if (err) return reject(err);
        resolve();
      });
    });
  }

  toJSON() {
    const { password, ...userWithoutPassword } = this;
    return userWithoutPassword;
  }

  static async exists(email) {
    const db = getDatabase();
    return new Promise((resolve, reject) => {
      const stmt = db.prepare('SELECT COUNT(*) as count FROM users WHERE email = ?');
      stmt.get(email, (err, result) => {
        if (err) return reject(err);
        resolve(result.count > 0);
      });
    });
  }
}

module.exports = User;