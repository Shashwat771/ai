const express = require('express');
const multer = require('multer');
const path = require('path');
const {
  uploadAndGenerateDashboard,
  regenerateDashboard,
  calculateMetrics,
  generateInsights,
  processNLQuery,
  generateChartFromQuery,
  initChat,
  chatMessage,
  getChatHistory,
  getChatStats,
  deleteChat,
  listTemplates,
  getTemplateById,
  recommendDashboardTemplates,
  adaptTemplate,
  exportToPDF,
  exportToPowerPoint
} = require('../controllers/dashboard.controller');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    if (!require('fs').existsSync(uploadDir)) {
      require('fs').mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/json',
    ];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  },
});

// Routes
router.post('/upload', upload.single('file'), uploadAndGenerateDashboard);
router.post('/regenerate', regenerateDashboard);
router.post('/calculate-metrics', calculateMetrics);

// AI-powered features
router.post('/insights', generateInsights);
router.post('/nl-query', processNLQuery);
router.post('/chart-from-query', generateChartFromQuery);

// Multi-turn Chat endpoints
router.post('/chat/init', initChat);
router.post('/chat/message', chatMessage);
router.get('/chat/:conversationId/history', getChatHistory);
router.get('/chat/:conversationId/stats', getChatStats);
router.delete('/chat/:conversationId', deleteChat);

// Dashboard Templates endpoints
router.get('/templates', listTemplates);
router.get('/templates/:templateId', getTemplateById);
router.post('/templates/recommend', recommendDashboardTemplates);
router.post('/templates/adapt', adaptTemplate);

// Export endpoints
router.post('/export-pdf', exportToPDF);
router.post('/export-pptx', exportToPowerPoint);

module.exports = router;
