const axios = require('axios');
const ragService = require('./ragService');

class AIService {
  constructor() {
    this.service = process.env.AI_SERVICE || 'ollama';
    this.ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434';
    this.huggingFaceUrl = 'https://api-inference.huggingface.co/models';
  }

  async generateResponse(messages, settings = {}, projectFiles = [], projectId = null) {
    try {
      // Add system prompt if provided
      if (settings.systemPrompt) {
        messages = [
          { role: 'system', content: settings.systemPrompt },
          ...messages
        ];
      }

      // Use RAG for file context if files are provided
      if (projectFiles && projectFiles.length > 0 && projectId) {
        console.log('Using RAG for file context:', projectFiles.length, 'files');
        
        // Get the user's latest message for context retrieval
        const userMessages = messages.filter(msg => msg.role === 'user');
        const latestUserMessage = userMessages[userMessages.length - 1];
        
        if (latestUserMessage) {
          const relevantContext = await ragService.getRelevantContext(
            latestUserMessage.content, 
            projectId, 
            projectFiles
          );
          
          if (relevantContext) {
            console.log('RAG context added to AI prompt, length:', relevantContext.length);
            messages = [
              { role: 'system', content: settings.systemPrompt || 'You are a helpful AI assistant.' },
              { role: 'system', content: relevantContext },
              ...messages
            ];
          } else {
            console.log('No relevant context found via RAG');
          }
        }
      } else {
        console.log('No files or project ID provided for RAG processing');
      }

      switch (this.service) {
        case 'ollama':
          return await this.generateWithOllama(messages, settings);
        case 'huggingface':
          return await this.generateWithHuggingFace(messages, settings);
        default:
          return await this.generateWithOllama(messages, settings);
      }
    } catch (error) {
      console.error('AI Service Error:', error);
      throw new Error('Failed to generate AI response');
    }
  }

  async generateWithOllama(messages, settings) {
    // Map GPT model names to Ollama models
    const modelMap = {
      'gpt-3.5-turbo': 'llama2',
      'gpt-4': 'llama2',
      'gpt-4-turbo-preview': 'llama2'
    };
    
    const ollamaModel = modelMap[settings.model] || settings.model || 'llama2';
    const { temperature = 0.7, maxTokens = 1000 } = settings;
    
    // Convert messages to Ollama format
    const prompt = this.formatMessagesForOllama(messages);
    
    const response = await axios.post(`${this.ollamaUrl}/api/generate`, {
      model: ollamaModel,
      prompt: prompt,
      stream: false,
      options: {
        temperature: temperature,
        num_predict: maxTokens
      }
    });

    return {
      content: response.data.response,
      tokens: response.data.eval_count || 0,
      model: settings.model || 'gpt-3.5-turbo'
    };
  }

  async generateWithHuggingFace(messages, settings) {
    const { model = 'microsoft/DialoGPT-medium' } = settings;
    
    // Get the last user message
    const lastMessage = messages[messages.length - 1];
    const prompt = lastMessage.content;

    const response = await axios.post(
      `${this.huggingFaceUrl}/${model}`,
      {
        inputs: prompt,
        parameters: {
          max_length: settings.maxTokens || 100,
          temperature: settings.temperature || 0.7,
          return_full_text: false
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.HUGGING_FACE_TOKEN || ''}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return {
      content: response.data[0]?.generated_text || 'Sorry, I could not generate a response.',
      tokens: 0,
      model: model
    };
  }

  formatMessagesForOllama(messages) {
    let prompt = '';
    
    messages.forEach((msg, index) => {
      if (msg.role === 'system') {
        prompt += `System: ${msg.content}\n\n`;
      } else if (msg.role === 'user') {
        prompt += `Human: ${msg.content}\n\n`;
      } else if (msg.role === 'assistant') {
        prompt += `Assistant: ${msg.content}\n\n`;
      }
    });
    
    prompt += 'Assistant: ';
    return prompt;
  }

  async processFiles(projectFiles) {
    const fs = require('fs');
    const path = require('path');
    let fileContext = '';

    console.log('Processing files:', projectFiles);

    for (const file of projectFiles) {
      try {
        // Process text files and common document types
        const textMimeTypes = ['text/', 'application/json', 'application/xml', 'application/javascript'];
        const isTextFile = textMimeTypes.some(type => file.mimeType && file.mimeType.startsWith(type));
        
        if (isTextFile) {
          // Use the correct file path from database
          const filePath = file.file_path;
          console.log('Reading file:', filePath);
          
          if (fs.existsSync(filePath)) {
            const content = fs.readFileSync(filePath, 'utf8');
            fileContext += `File: ${file.filename}\n${content}\n\n`;
            console.log(`Successfully processed file: ${file.filename}`);
          } else {
            console.log(`File not found: ${filePath}`);
          }
        } else {
          console.log(`Skipping non-text file: ${file.filename} (${file.mimeType})`);
        }
      } catch (error) {
        console.error(`Error reading file ${file.filename}:`, error);
      }
    }

    console.log('File context length:', fileContext.length);
    return fileContext;
  }

  async checkOllamaConnection() {
    try {
      const response = await axios.get(`${this.ollamaUrl}/api/tags`);
      return {
        connected: true,
        models: response.data.models || []
      };
    } catch (error) {
      return {
        connected: false,
        error: error.message
      };
    }
  }

  async pullModel(modelName = 'llama2') {
    try {
      const response = await axios.post(`${this.ollamaUrl}/api/pull`, {
        name: modelName,
        stream: false
      });
      return { success: true, response: response.data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

module.exports = new AIService();

