const { GoogleGenerativeAI } = require('@google/generative-ai');
const ConversationModel = require('../model/conversation.model');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// In-memory cache for active conversations (to avoid constant DB queries)
const conversationCache = new Map();

/**
 * Initialize a new conversation session
 * @param {string} conversationId - Unique conversation ID (usually userId + timestamp)
 * @param {Object} context - Dataset context {data, columns, analysis, charts}
 * @returns {Object} Conversation initialized
 */
const initializeConversation = async (conversationId, context) => {
  if (!conversationId) {
    throw new Error('conversationId is required');
  }
  
  if (!context || !context.columns) {
    throw new Error('context with columns is required');
  }

  try {
    // Create new conversation
    const { data, columns, analysis, charts } = context;
    const systemInstruction = buildSystemPrompt({ 
      data, 
      columns, 
      analysis, 
      charts 
    });
    
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.0-flash',
      systemInstruction: systemInstruction
    });

    // Store metadata to MongoDB (not raw data - too large)
    const dbContext = {
      columns: columns || [],
      analysis: analysis || {},
      charts: charts || [],
      dataRowCount: (data && data.length) || 0
    };

    // Use findOneAndUpdate with upsert to handle duplicates gracefully
    let conversation = await ConversationModel.findOneAndUpdate(
      { conversationId },
      {
        conversationId,
        messages: [],
        context: dbContext,
        createdAt: new Date(),
        lastActivity: new Date(),
        updatedAt: new Date()
      },
      { 
        upsert: true,  // Create if doesn't exist
        returnDocument: 'after'  // Return the new document
      }
    );
    
    // Store full context and model in memory cache (for current session only)
    conversationCache.set(conversationId, {
      conversationId: conversation.conversationId,
      messages: conversation.messages || [],
      context: { data, columns, analysis, charts },  // Full data in cache
      data: data,  // Keep reference to data for easy access
      model: model,  // Model for chat
      createdAt: conversation.createdAt,
      lastActivity: conversation.lastActivity
    });

    console.log(`✅ Initialized conversation: ${conversationId}`);
    return conversation;

  } catch (error) {
    console.error(`❌ Error initializing conversation ${conversationId}:`, error.message);
    console.error('Stack:', error.stack);
    throw new Error(`Failed to initialize conversation: ${error.message}`);
  }
};

/**
 * Build system instruction based on dataset context
 */
const buildSystemPrompt = (context) => {
  const { data = [], columns = [], analysis = {}, charts = [] } = context;
  const dataLength = (data && Array.isArray(data)) ? data.length : 0;
  const numericCols = columns.filter(col => analysis[col]?.type === 'numeric');
  const textCols = columns.filter(col => analysis[col]?.type === 'text');

  return `You are an expert data analysis assistant helping users explore and understand their dataset.

DATASET CONTEXT:
- Total records: ${dataLength}
- Columns: ${columns.join(', ') || 'None'}
- Numeric fields: ${numericCols.join(', ') || 'None'}
- Category fields: ${textCols.join(', ') || 'None'}
- Current dashboard charts: ${charts.map(c => c?.title || c).join(', ') || 'None'}

COLUMN STATISTICS:
${columns.map(col => {
  const stat = analysis[col];
  if (!stat) return `- ${col}: Unknown type`;
  if (stat.type === 'numeric') {
    return `- ${col}: numeric (min: ${stat.min}, max: ${stat.max}, avg: ${stat.avg?.toFixed(2)})`;
  }
  return `- ${col}: ${stat.type}`;
}).join('\n') || 'No column statistics available'}

Your role:
1. Answer questions about the data accurately
2. Suggest relevant visualizations and analyses
3. Provide actionable insights and trends
4. Help interpret patterns and anomalies
5. Recommend next steps for exploration

When answering:
- Be specific with numbers and facts from the data
- Suggest charts or filters when relevant
- Acknowledge limitations in the data
- Ask clarifying questions when needed
- Format responses clearly for readability

Remember previous context from this conversation to provide coherent, progressive analysis.`;
};

/**
 * Generate fallback response when API is unavailable
 */
const generateFallbackResponse = (userMessage, context) => {
  const { data, columns, analysis, dataRowCount } = context;
  const rowCount = (data && data.length) || dataRowCount || 0;
  
  // Analyze the question to determine response type
  const msgLower = userMessage.toLowerCase();
  
  // Keyword-based responses
  if (msgLower.includes('trend') || msgLower.includes('pattern')) {
    const numericCols = columns.filter(col => analysis[col]?.type === 'numeric');
    if (numericCols.length > 0) {
      return `Based on the data analysis, key trends identified in your dataset:
- Dataset contains ${rowCount} records across ${columns.length} columns
- ${numericCols.length} numeric columns were analyzed for trends
- Primary metrics include: ${numericCols.slice(0, 3).join(', ')}

To see detailed trend analysis, please use the dashboard visualizations or upgrade the API service.`;
    }
  }
  
  if (msgLower.includes('top') || msgLower.includes('highest') || msgLower.includes('best')) {
    const numericCols = columns.filter(col => analysis[col]?.type === 'numeric');
    if (numericCols.length > 0) {
      const col = numericCols[0];
      const stat = analysis[col];
      return `Top performers analysis for your dataset:
- Highest ${col}: ${stat?.max || 'N/A'}
- Dataset average: ${stat?.avg?.toFixed(2) || 'N/A'}
- Total records analyzed: ${rowCount}

Use the Report Builder or Dashboard Templates to visualize top performers in detail.`;
    }
  }
  
  if (msgLower.includes('comparison') || msgLower.includes('compare') || msgLower.includes('vs')) {
    const numericCols = columns.filter(col => analysis[col]?.type === 'numeric');
    return `Comparison analysis available in your dataset:
- Total columns for analysis: ${columns.length}
- Numeric fields available: ${numericCols.length} (${numericCols.join(', ')})
- Records for comparison: ${rowCount}

Use Dashboard Templates or the Report Builder to create comparative visualizations.`;
  }
  
  if (msgLower.includes('insight') || msgLower.includes('summary')) {
    const numericCols = columns.filter(col => analysis[col]?.type === 'numeric');
    const textCols = columns.filter(col => analysis[col]?.type === 'text');
    return `Data summary and insights:
- Total records: ${rowCount}
- Numeric fields: ${numericCols.length} (${numericCols.slice(0, 3).join(', ')})
- Category fields: ${textCols.length} (${textCols.slice(0, 3).join(', ')})
- Columns: ${columns.length}

For AI-powered insights, please upgrade your Gemini API plan or use the EDA Report tab for statistical analysis.`;
  }
  
  // Default response
  return `I can help analyze your data! Your dataset has:
- ${rowCount} total records
- ${columns.length} columns: ${columns.slice(0, 5).join(', ')}${columns.length > 5 ? '...' : ''}

Try asking about:
- Top performers
- Trends over time
- Comparisons
- Specific metrics

Note: Advanced AI analysis requires API quota. Use Dashboard Templates and EDA Report for instant analysis!`;
};

/**
 * Add a message to conversation and get AI response
 * @param {string} conversationId - Conversation ID
 * @param {string} userMessage - User's message
 * @returns {Promise<Object>} Response with AI message
 */
const addMessageAndRespond = async (conversationId, userMessage) => {
  try {
    // Get from cache first (has full context and model)
    let cachedConv = conversationCache.get(conversationId);
    
    if (!cachedConv) {
      // Try loading from DB
      const dbConv = await ConversationModel.findOne({ conversationId });
      if (!dbConv) {
        console.error(`❌ Conversation not found: ${conversationId}`);
        const available = await ConversationModel.find().select('conversationId').limit(5);
        console.error(`📋 Available conversations: ${available.map(c => c.conversationId).join(', ') || 'none'}`);
        throw new Error('Conversation not found. Please initialize first.');
      }
      
      // If exists in DB but not in cache, return error (no model/data)
      console.error(`⚠️ Conversation in DB but not in memory (expired): ${conversationId}`);
      throw new Error('Conversation expired. Please upload data and start new chat.');
    }

    // Add user message to cache
    cachedConv.messages.push({
      role: 'user',
      content: userMessage,
      timestamp: new Date()
    });

    console.log(`💬 User message (${conversationId}): ${userMessage.substring(0, 50)}...`);

    // Build chat history
    const history = cachedConv.messages.slice(0, -1).map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    }));

    // Get model from cache
    if (!cachedConv.model) {
      throw new Error('Model not available in cache. Conversation may have expired.');
    }

    // Start chat with history
    const chat = cachedConv.model.startChat({ history });

    console.log('🤖 Processing multi-turn query...');
    const result = await chat.sendMessage(userMessage);
    const aiResponse = result.response.text();

    console.log(`✅ AI response received (${aiResponse.length} chars)`);

    // Add AI response to cache
    cachedConv.messages.push({
      role: 'assistant',
      content: aiResponse,
      timestamp: new Date()
    });

    // Save ONLY messages to DB (not data)
    cachedConv.lastActivity = new Date();
    await ConversationModel.findOneAndUpdate(
      { conversationId },
      { 
        messages: cachedConv.messages,
        lastActivity: cachedConv.lastActivity,
        updatedAt: new Date()
      },
      { returnDocument: 'after' }
    );

    // Extract structured response
    const structuredResponse = parseAIResponse(aiResponse);

    return {
      success: true,
      userMessage,
      aiResponse,
      structured: structuredResponse,
      messageCount: cachedConv.messages.length,
      conversationId,
      source: 'ai'
    };

  } catch (error) {
    console.error('Multi-turn chat error:', error.message);
    
    // Handle Gemini API quota exceeded - use fallback
    if (error.message && (error.message.includes('Quota exceeded') || error.message.includes('429 Too Many Requests'))) {
      console.log('⚠️  API quota exceeded, using fallback response...');
      
      const cachedConv = conversationCache.get(conversationId);
      if (!cachedConv) {
        throw new Error('Conversation not available for fallback response');
      }

      const fallbackResponse = generateFallbackResponse(userMessage, cachedConv.context);
      
      // Add fallback response to history
      cachedConv.messages.push({
        role: 'assistant',
        content: fallbackResponse,
        timestamp: new Date()
      });

      cachedConv.lastActivity = new Date();

      // Save to DB
      await ConversationModel.findOneAndUpdate(
        { conversationId },
        { 
          messages: cachedConv.messages,
          lastActivity: cachedConv.lastActivity,
          updatedAt: new Date()
        },
        { returnDocument: 'after' }
      );
      
      return {
        success: true,
        userMessage,
        aiResponse: fallbackResponse,
        structured: parseAIResponse(fallbackResponse),
        messageCount: cachedConv.messages.length,
        conversationId,
        source: 'fallback',
        warning: 'API quota exceeded - showing offline analysis'
      };
    }
    
    // Handle other errors
    throw new Error(`Chat processing failed: ${error.message}`);
  }
};

/**
 * Parse AI response to extract insights and suggestions
 */
const parseAIResponse = (response) => {
  const structured = {
    text: response,
    suggestCharts: [],
    suggestFilters: [],
    keywords: [],
    hasNumbers: false
  };

  // Extract charts suggestions
  const chartMatches = response.match(/(?:chart|visualization|graph|plot)[\s\w]*:?\s*([^.!?]+)/gi);
  if (chartMatches) {
    structured.suggestCharts = chartMatches.slice(0, 3);
  }

  // Extract filter suggestions
  const filterMatches = response.match(/(?:filter|show|by)\s+([^.,;]+)/gi);
  if (filterMatches) {
    structured.suggestFilters = filterMatches.slice(0, 2);
  }

  // Extract numbers
  structured.hasNumbers = /\d+/.test(response);

  // Extract keywords
  const keywords = response.match(/\b(?:trend|pattern|anomaly|outlier|correlation|insight|increase|decrease)\b/gi) || [];
  structured.keywords = [...new Set(keywords)];

  return structured;
};

/**
 * Get conversation history
 */
const getConversationHistory = async (conversationId) => {
  const conversation = await ConversationModel.findOne({ conversationId });
  if (!conversation) return null;
  
  return {
    id: conversationId,
    messages: conversation.messages,
    createdAt: conversation.createdAt,
    lastActivity: conversation.lastActivity,
    messageCount: conversation.messages.length
  };
};

/**
 * Clear old conversations (older than 24 hours)
 */
const cleanupOldConversations = async () => {
  const now = new Date();
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours
  const cutoffDate = new Date(now - maxAge);

  try {
    const result = await ConversationModel.deleteMany({
      lastActivity: { $lt: cutoffDate }
    });
    
    if (result.deletedCount > 0) {
      console.log(`🧹 Cleaned up ${result.deletedCount} old conversations`);
    }

    // Also cleanup cache
    for (const [id, conv] of conversationCache.entries()) {
      if (new Date(conv.lastActivity) < cutoffDate) {
        conversationCache.delete(id);
      }
    }
  } catch (error) {
    console.error('Error cleaning up conversations:', error.message);
  }
};

/**
 * Delete conversation
 */
const deleteConversation = async (conversationId) => {
  try {
    const result = await ConversationModel.deleteOne({ conversationId });
    conversationCache.delete(conversationId);
    return result.deletedCount > 0;
  } catch (error) {
    console.error('Error deleting conversation:', error.message);
    return false;
  }
};

/**
 * Get conversation stats
 */
const getConversationStats = async (conversationId) => {
  const conversation = await ConversationModel.findOne({ conversationId });
  if (!conversation) return null;

  const userMessages = conversation.messages.filter(m => m.role === 'user').length;
  const assistantMessages = conversation.messages.filter(m => m.role === 'assistant').length;

  return {
    conversationId,
    totalMessages: conversation.messages.length,
    userMessages,
    assistantMessages,
    duration: new Date() - conversation.createdAt,
    lastActive: new Date() - conversation.lastActivity
  };
};

// Cleanup old conversations every hour
setInterval(cleanupOldConversations, 60 * 60 * 1000);

module.exports = {
  initializeConversation,
  addMessageAndRespond,
  getConversationHistory,
  deleteConversation,
  getConversationStats,
  cleanupOldConversations
};
