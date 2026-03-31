const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    timestamp: { type: Date, default: Date.now }
});

const conversationSchema = new mongoose.Schema({
    conversationId: { type: String, required: true, unique: true, index: true },
    messages: [messageSchema],
    context: {
        columns: [String],
        analysis: mongoose.Schema.Types.Mixed,
        charts: [mongoose.Schema.Types.Mixed],
        dataRowCount: Number  // Store just the row count, not the actual data
    },
    createdAt: { type: Date, default: Date.now, index: true },
    lastActivity: { type: Date, default: Date.now, index: true },
    updatedAt: { type: Date, default: Date.now }
});

const ConversationModel = mongoose.model('Conversation', conversationSchema);
module.exports = ConversationModel;
