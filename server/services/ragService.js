const natural = require('natural');
const fs = require('fs');
const path = require('path');

class RAGService {
  constructor() {
    this.embeddings = new Map(); // Simple in-memory vector store
    this.tfidf = new natural.TfIdf();
  }

  // Simple text chunking
  chunkText(text, chunkSize = 500, overlap = 50) {
    const words = text.split(/\s+/);
    const chunks = [];
    
    for (let i = 0; i < words.length; i += chunkSize - overlap) {
      const chunk = words.slice(i, i + chunkSize).join(' ');
      if (chunk.trim()) {
        chunks.push({
          text: chunk.trim(),
          startIndex: i,
          endIndex: Math.min(i + chunkSize, words.length)
        });
      }
    }
    
    return chunks;
  }

  // Simple embedding using TF-IDF
  createEmbedding(text) {
    const words = natural.PorterStemmer.stem(text.toLowerCase())
      .split(/\s+/)
      .filter(word => word.length > 2);
    
    console.log('Creating embedding for text:', text.substring(0, 100) + '...', 'Words:', words.length);
    
    const embedding = {};
    words.forEach(word => {
      embedding[word] = (embedding[word] || 0) + 1;
    });
    
    console.log('Embedding created with', Object.keys(embedding).length, 'unique words');
    return embedding;
  }

  // Calculate cosine similarity
  cosineSimilarity(vecA, vecB) {
    const keys = new Set([...Object.keys(vecA), ...Object.keys(vecB)]);
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    
    for (const key of keys) {
      const a = vecA[key] || 0;
      const b = vecB[key] || 0;
      dotProduct += a * b;
      normA += a * a;
      normB += b * b;
    }
    
    if (normA === 0 || normB === 0) {
      console.log('Zero norm detected:', { normA, normB, vecAKeys: Object.keys(vecA).length, vecBKeys: Object.keys(vecB).length });
      return 0;
    }
    
    const similarity = dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    console.log('Similarity calculation:', { dotProduct, normA, normB, similarity });
    return similarity;
  }

  // Process and store file content
  async processFile(filePath, filename, projectId) {
    try {
      console.log(`Processing file for RAG: ${filename}`);
      
      if (!fs.existsSync(filePath)) {
        console.log(`File not found: ${filePath}`);
        return;
      }

      const content = fs.readFileSync(filePath, 'utf8');
      const chunks = this.chunkText(content);
      
      console.log(`Created ${chunks.length} chunks for ${filename}`);
      
      chunks.forEach((chunk, index) => {
        const embedding = this.createEmbedding(chunk.text);
        const chunkId = `${projectId}_${filename}_${index}`;
        
        this.embeddings.set(chunkId, {
          id: chunkId,
          projectId,
          filename,
          text: chunk.text,
          embedding,
          startIndex: chunk.startIndex,
          endIndex: chunk.endIndex
        });
      });
      
      console.log(`Stored ${chunks.length} chunks for ${filename}`);
      return chunks.length;
    } catch (error) {
      console.error(`Error processing file ${filename}:`, error);
      return 0;
    }
  }

  // Retrieve relevant chunks for a query
  retrieveRelevantChunks(query, projectId, topK = 3) {
    console.log(`Retrieving chunks for query: "${query}" in project ${projectId}`);
    console.log(`Total embeddings available: ${this.embeddings.size}`);
    
    const queryEmbedding = this.createEmbedding(query);
    const projectChunks = Array.from(this.embeddings.values())
      .filter(chunk => chunk.projectId == projectId); // Use == for type coercion
    
    console.log(`Found ${projectChunks.length} chunks in project ${projectId}`);
    console.log('Available project IDs:', [...new Set(Array.from(this.embeddings.values()).map(c => c.projectId))]);
    
    if (projectChunks.length === 0) {
      console.log('No chunks found for project. Available chunks:');
      Array.from(this.embeddings.values()).forEach(chunk => {
        console.log(`- Chunk: ${chunk.id}, Project: ${chunk.projectId}, Filename: ${chunk.filename}`);
      });
    }
    
    const similarities = projectChunks.map(chunk => ({
      ...chunk,
      similarity: this.cosineSimilarity(queryEmbedding, chunk.embedding)
    }));
    
    // Sort by similarity and return top K
    const sortedChunks = similarities.sort((a, b) => b.similarity - a.similarity);
    console.log('Similarity scores:', sortedChunks.map(c => ({ filename: c.filename, similarity: c.similarity.toFixed(4) })));
    
    const relevantChunks = sortedChunks
      .slice(0, topK)
      .filter(chunk => chunk.similarity > 0.01); // Lower threshold for testing
    
    console.log(`Retrieved ${relevantChunks.length} relevant chunks (threshold: 0.01)`);
    return relevantChunks;
  }

  // Get context from relevant chunks
  getContextFromChunks(chunks) {
    if (chunks.length === 0) return '';
    
    const context = chunks.map(chunk => 
      `File: ${chunk.filename}\nContent: ${chunk.text}\nRelevance: ${chunk.similarity.toFixed(3)}\n`
    ).join('\n---\n\n');
    
    return `Here are the most relevant parts of your uploaded files:\n\n${context}`;
  }

  // Process all files for a project
  async processProjectFiles(projectFiles, projectId) {
    console.log(`Processing ${projectFiles.length} files for RAG`);
    console.log('Files to process:', projectFiles.map(f => ({ filename: f.filename, mimeType: f.mimeType, file_path: f.file_path, project_id: f.project_id })));
    
    for (const file of projectFiles) {
      const textMimeTypes = ['text/', 'application/json', 'application/xml', 'application/javascript'];
      const textExtensions = ['.txt', '.md', '.json', '.xml', '.js', '.py', '.html', '.css', '.csv'];
      
      // Check MIME type first, then file extension as fallback
      const isTextByMime = file.mimeType && textMimeTypes.some(type => file.mimeType.startsWith(type));
      const isTextByExtension = textExtensions.some(ext => file.filename.toLowerCase().endsWith(ext));
      const isTextFile = isTextByMime || isTextByExtension;
      
      console.log(`File ${file.filename}: mimeType=${file.mimeType}, isTextByMime=${isTextByMime}, isTextByExtension=${isTextByExtension}, isTextFile=${isTextFile}`);
      
      if (isTextFile) {
        // Use projectId parameter if file.project_id is undefined
        const effectiveProjectId = file.project_id || projectId;
        console.log(`Processing file ${file.filename} with project_id: ${effectiveProjectId}`);
        const chunksCreated = await this.processFile(file.file_path, file.filename, effectiveProjectId);
        console.log(`Created ${chunksCreated} chunks for ${file.filename}`);
      } else {
        console.log(`Skipping non-text file: ${file.filename}`);
      }
    }
    
    console.log(`Total embeddings stored: ${this.embeddings.size}`);
  }

  // Get relevant context for a query
  async getRelevantContext(query, projectId, projectFiles) {
    // First, ensure all files are processed
    await this.processProjectFiles(projectFiles, projectId);
    
    // Then retrieve relevant chunks
    const relevantChunks = this.retrieveRelevantChunks(query, projectId);
    
    return this.getContextFromChunks(relevantChunks);
  }

  // Clear embeddings for a project (useful when files are deleted)
  clearProjectEmbeddings(projectId) {
    const toDelete = Array.from(this.embeddings.keys())
      .filter(key => key.startsWith(`${projectId}_`));
    
    toDelete.forEach(key => this.embeddings.delete(key));
    console.log(`Cleared ${toDelete.length} embeddings for project ${projectId}`);
  }
}

module.exports = new RAGService();
