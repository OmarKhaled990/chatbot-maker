const { getDatabase } = require('../config/database');

class Project {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.description = data.description;
    this.ownerId = data.owner_id;
    this.settings = {
      model: data.model,
      temperature: data.temperature,
      maxTokens: data.max_tokens,
      systemPrompt: data.system_prompt
    };
    this.isActive = data.is_active;
    this.createdAt = data.created_at;
    this.updatedAt = data.updated_at;
  }

  static async create(projectData) {
    const db = getDatabase();
    const { name, description, ownerId, settings = {} } = projectData;
    
    return new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        INSERT INTO projects (name, description, owner_id, model, temperature, max_tokens, system_prompt) 
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      
      stmt.run(
        name,
        description,
        ownerId,
        settings.model || 'llama2',
        settings.temperature || 0.7,
        settings.maxTokens || 1000,
        settings.systemPrompt || 'You are a helpful AI assistant.',
        function(err) {
          if (err) return reject(err);
          
          // Get the created project
          const selectStmt = db.prepare('SELECT * FROM projects WHERE id = ?');
          selectStmt.get(this.lastID, (err, project) => {
            if (err) return reject(err);
            resolve(new Project(project));
          });
        }
      );
    });
  }

  static async findById(id) {
    const db = getDatabase();
    return new Promise((resolve, reject) => {
      const stmt = db.prepare('SELECT * FROM projects WHERE id = ? AND is_active = 1');
      stmt.get(id, (err, project) => {
        if (err) return reject(err);
        resolve(project ? new Project(project) : null);
      });
    });
  }

  static async findByOwner(ownerId) {
    const db = getDatabase();
    return new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        SELECT * FROM projects 
        WHERE owner_id = ? AND is_active = 1 
        ORDER BY updated_at DESC
      `);
      stmt.all(ownerId, (err, projects) => {
        if (err) return reject(err);
        resolve(projects.map(project => new Project(project)));
      });
    });
  }

  static async findByOwnerAndId(ownerId, projectId) {
    const db = getDatabase();
    return new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        SELECT * FROM projects 
        WHERE id = ? AND owner_id = ? AND is_active = 1
      `);
      stmt.get(projectId, ownerId, (err, project) => {
        if (err) return reject(err);
        resolve(project ? new Project(project) : null);
      });
    });
  }

  async update(updateData) {
    const db = getDatabase();
    const { name, description, settings } = updateData;
    
    const stmt = db.prepare(`
      UPDATE projects 
      SET name = COALESCE(?, name),
          description = COALESCE(?, description),
          model = COALESCE(?, model),
          temperature = COALESCE(?, temperature),
          max_tokens = COALESCE(?, max_tokens),
          system_prompt = COALESCE(?, system_prompt),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    stmt.run(
      name,
      description,
      settings?.model,
      settings?.temperature,
      settings?.maxTokens,
      settings?.systemPrompt,
      this.id
    );
    
    return this.constructor.findById(this.id);
  }

  async delete() {
    const db = getDatabase();
    const stmt = db.prepare('UPDATE projects SET is_active = 0 WHERE id = ?');
    stmt.run(this.id);
    
    // Also deactivate all chat sessions for this project
    const sessionStmt = db.prepare('UPDATE chat_sessions SET is_active = 0 WHERE project_id = ?');
    sessionStmt.run(this.id);
  }

  toJSON() {
    return {
      _id: this.id,
      name: this.name,
      description: this.description,
      owner: this.ownerId,
      settings: this.settings,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = Project;