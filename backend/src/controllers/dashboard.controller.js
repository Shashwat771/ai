const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { parseCSV, parseExcel, parseJSON, analyzeData } = require('../services/parseData');
const { generateDashboardConfig, generateInsights: generateBasicInsights } = require('../services/gemini');
const { generateInsightsReport, processNLQuery: processQuery, generateChartFromQuery: generateChart } = require('../services/aiQuery');
const { initializeConversation, addMessageAndRespond, getConversationHistory, deleteConversation, getConversationStats } = require('../services/conversationManager');
const { getAllTemplates, getTemplate, recommendTemplates, adaptTemplateToData } = require('../services/templateManager');
const { generateChartsPDF, generateDataTablePDF, generateFullDashboardPDF } = require('../services/exportPDF');
const { generateChartsPowerPoint } = require('../services/exportPowerPoint');

// ─── helpers ────────────────────────────────────────────────────────────────

/**
 * Run the Python EDA script on the uploaded file.
 * Returns a Promise that resolves to the parsed JSON result.
 */
const runPythonEDA = (filePath) => {
  return new Promise((resolve, reject) => {
    // Try python3 first, then python
    const pythonCmds = ['python3', 'python'];
    const scriptPath = path.join(__dirname, 'eda_runner.py');

    const tryCmd = (cmds) => {
      if (cmds.length === 0) {
        return reject(new Error('Python not available on this server'));
      }
      const cmd = cmds[0];
      execFile(cmd, [scriptPath, filePath], { maxBuffer: 50 * 1024 * 1024 }, (err, stdout, stderr) => {
        if (err) {
          if (err.code === 'ENOENT') {
            // binary not found, try next
            return tryCmd(cmds.slice(1));
          }
          return reject(new Error(`Python EDA failed: ${stderr || err.message}`));
        }
        try {
          const result = JSON.parse(stdout);
          resolve(result);
        } catch (parseErr) {
          reject(new Error(`Could not parse EDA output: ${stdout.slice(0, 300)}`));
        }
      });
    };

    tryCmd(pythonCmds);
  });
};

// ─── controllers ────────────────────────────────────────────────────────────

/**
 * Upload file, run Python EDA, and optionally enhance with Gemini AI.
 */
const uploadAndGenerateDashboard = async (req, res) => {
  let filePath = null;
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    filePath = req.file.path;
    const fileExt = path.extname(req.file.originalname).toLowerCase();

    // Validate extension
    if (!['.csv', '.xlsx', '.xls', '.json'].includes(fileExt)) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ error: 'Unsupported file type. Use CSV, Excel, or JSON' });
    }

    // ── Step 1: Parse file for row count / basic info ──────────────────
    let parseResult;
    if (fileExt === '.csv') {
      parseResult = parseCSV(filePath);
    } else if (['.xlsx', '.xls'].includes(fileExt)) {
      parseResult = parseExcel(filePath);
    } else {
      parseResult = parseJSON(filePath);
    }
    const { data, columns, rowCount } = parseResult;

    // ── Step 2: Run pandas EDA ─────────────────────────────────────────
    let edaResult = null;
    let edaError = null;
    try {
      edaResult = await runPythonEDA(filePath);
      if (!edaResult.success) {
        edaError = edaResult.error;
        edaResult = null;
      }
    } catch (e) {
      edaError = e.message;
      console.warn('[EDA] Python EDA unavailable, falling back to JS analysis:', edaError);
    }

    // ── Step 3: JS-based analysis (always run as backup / supplement) ──
    const analysis = analyzeData(data, columns);

    // ── Step 4: Generate dashboard config (AI or rule-based) ───────────
    const { prompt } = req.body;
    let dashboardConfig;
    let insights;

    if (edaResult) {
      // Use EDA output directly — charts and metrics are pre-computed
      dashboardConfig = {
        dashboardTitle: edaResult.dashboard_title,
        charts: edaResult.charts,
        metrics: edaResult.metrics,
        insights: edaResult.insights.join('\n'),
      };
      insights = edaResult.insights.join('\n\n');
    } else {
      // Fallback: use Gemini / rule-based JS
      dashboardConfig = await generateDashboardConfig(data, columns, analysis, prompt);
      insights = await generateInsightsHelper(data, columns, analysis);
    }

    // ── Step 5: Cleanup ────────────────────────────────────────────────
    fs.unlinkSync(filePath);
    filePath = null;

    res.json({
      success: true,
      fileInfo: {
        name: req.file.originalname,
        type: fileExt,
        rowCount,
        columnCount: columns.length,
      },
      columns,
      dashboardConfig,
      insights,
      // Send EDA enriched data so frontend has real stats
      edaResult: edaResult || null,
      data: data.slice(0, 200),   // first 200 rows for charts/table
      totalRows: data.length,
    });
  } catch (error) {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    console.error('[Dashboard] Error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Regenerate dashboard config from already-uploaded data.
 */
const regenerateDashboard = async (req, res) => {
  try {
    const { data, columns, prompt } = req.body;
    if (!data || !columns) {
      return res.status(400).json({ error: 'Data and columns are required' });
    }
    const analysis = analyzeData(data, columns);
    const dashboardConfig = await generateDashboardConfig(data, columns, analysis, prompt);
    res.json({ success: true, dashboardConfig });
  } catch (error) {
    console.error('[Regenerate] Error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Calculate aggregated metrics accurately using raw data.
 */
const calculateMetrics = (req, res) => {
  try {
    const { data, metrics } = req.body;

    if (!data || !metrics) {
      return res.status(400).json({ error: 'Data and metrics are required' });
    }
    if (!Array.isArray(data) || data.length === 0) {
      return res.status(400).json({ error: 'Data must be a non-empty array' });
    }
    if (!Array.isArray(metrics) || metrics.length === 0) {
      return res.status(400).json({ error: 'Metrics must be a non-empty array' });
    }

    const results = {};

    metrics.forEach((metric) => {
      try {
        const { id, column, aggregation } = metric;
        if (!id || !column || !aggregation) throw new Error('Each metric must have id, column, and aggregation');

        const rawValues = data.map((row) => row[column]);
        const numericValues = rawValues
          .map((val) => {
            if (val === null || val === undefined || val === '') return null;
            const num = Number(val);
            return isNaN(num) ? null : num;
          })
          .filter((v) => v !== null && isFinite(v));

        let result = 0;
        const validCount = numericValues.length;

        switch (aggregation.toLowerCase()) {
          case 'sum':
            result = numericValues.reduce((a, b) => a + b, 0);
            break;
          case 'avg':
          case 'average':
          case 'mean':
            result = validCount > 0
              ? parseFloat((numericValues.reduce((a, b) => a + b, 0) / validCount).toFixed(4))
              : 0;
            break;
          case 'count':
            result = data.length;
            break;
          case 'max':
          case 'maximum':
            result = validCount > 0 ? Math.max(...numericValues) : 0;
            break;
          case 'min':
          case 'minimum':
            result = validCount > 0 ? Math.min(...numericValues) : 0;
            break;
          case 'median': {
            if (validCount > 0) {
              const sorted = [...numericValues].sort((a, b) => a - b);
              result = validCount % 2 === 0
                ? (sorted[validCount / 2 - 1] + sorted[validCount / 2]) / 2
                : sorted[Math.floor(validCount / 2)];
            }
            break;
          }
          case 'stddev':
          case 'standarddeviation': {
            if (validCount > 1) {
              const avg = numericValues.reduce((a, b) => a + b, 0) / validCount;
              const variance = numericValues.reduce((sq, n) => sq + Math.pow(n - avg, 2), 0) / validCount;
              result = parseFloat(Math.sqrt(variance).toFixed(4));
            }
            break;
          }
          case 'distinct':
          case 'unique':
            result = new Set(numericValues).size;
            break;
          default:
            throw new Error(`Unknown aggregation: ${aggregation}`);
        }

        results[id] = {
          value: typeof result === 'number' ? result : 0,
          label: metric.label || column,
          column,
          aggregation,
          validCount,
          totalCount: rawValues.length,
        };
      } catch (metricError) {
        console.error(`[Metrics] Error for metric ${metric.id}:`, metricError);
        results[metric.id] = { value: 0, error: metricError.message };
      }
    });

    res.json({ success: true, metrics: results, timestamp: new Date().toISOString() });
  } catch (error) {
    console.error('[Metrics] Error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Internal helper: Generate AI-powered insights report with trends and predictions
 */
const generateInsightsHelper = async (data, columns, analysis, charts = []) => {
  const insightsReport = await generateInsightsReport(data, columns, analysis, charts);
  return insightsReport;
};

/**
 * Generate AI-powered insights report with trends and predictions (Route handler)
 */
const generateInsights = async (req, res) => {
  try {
    const { data, columns, analysis, charts } = req.body;
    
    if (!data || !columns || !analysis) {
      return res.status(400).json({ error: 'Data, columns, and analysis are required' });
    }

    const insightsReport = await generateInsightsHelper(data, columns, analysis, charts || []);
    
    res.json({ success: true, insightsReport });
  } catch (error) {
    console.error('[Insights] Error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Process natural language query and find matching charts
 */
const processNLQuery = async (req, res) => {
  try {
    const { query, charts, columns, data } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    const queryResult = await processQuery(query, charts || [], columns || [], data || []);
    
    res.json({ success: true, queryResult });
  } catch (error) {
    console.error('[NL Query] Error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Generate a new chart based on user query
 */
const generateChartFromQuery = async (req, res) => {
  try {
    const { query, columns, data, analysis } = req.body;
    
    if (!query || !columns || !data) {
      return res.status(400).json({ error: 'Query, columns, and data are required' });
    }

    const chartConfig = await generateChart(query, columns, data, analysis || {});
    
    res.json({ success: true, chartConfig });
  } catch (error) {
    console.error('[Chart Generation] Error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Initialize a new conversation session
 */
const initChat = async (req, res) => {
  try {
    const { conversationId, data, columns, analysis, charts } = req.body;

    if (!conversationId) {
      return res.status(400).json({ error: 'conversationId is required' });
    }

    if (!data || !columns || !analysis) {
      return res.status(400).json({ error: 'data, columns, and analysis are required' });
    }

    const context = { data, columns, analysis, charts: charts || [] };
    const conversation = await initializeConversation(conversationId, context);

    res.json({
      success: true,
      conversationId: conversation.conversationId,
      message: 'Chat session initialized. Ask me anything about your data!',
      createdAt: conversation.createdAt
    });
  } catch (error) {
    console.error('[Chat Init] Error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Send a message and get AI response (multi-turn chat)
 */
const chatMessage = async (req, res) => {
  try {
    const { conversationId, message } = req.body;

    if (!conversationId || !message) {
      return res.status(400).json({ error: 'conversationId and message are required' });
    }

    const response = await addMessageAndRespond(conversationId, message);

    res.json({
      success: true,
      ...response
    });
  } catch (error) {
    console.error('[Chat Message] Error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Get conversation history
 */
const getChatHistory = async (req, res) => {
  try {
    const { conversationId } = req.params;

    if (!conversationId) {
      return res.status(400).json({ error: 'conversationId is required' });
    }

    const history = await getConversationHistory(conversationId);

    if (!history) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    res.json({
      success: true,
      conversation: history
    });
  } catch (error) {
    console.error('[Chat History] Error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Get conversation statistics
 */
const getChatStats = async (req, res) => {
  try {
    const { conversationId } = req.params;

    if (!conversationId) {
      return res.status(400).json({ error: 'conversationId is required' });
    }

    const stats = await getConversationStats(conversationId);

    if (!stats) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    console.error('[Chat Stats] Error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Delete conversation
 */
const deleteChat = async (req, res) => {
  try {
    const { conversationId } = req.params;

    if (!conversationId) {
      return res.status(400).json({ error: 'conversationId is required' });
    }

    const deleted = await deleteConversation(conversationId);

    if (!deleted) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    res.json({
      success: true,
      message: 'Conversation deleted'
    });
  } catch (error) {
    console.error('[Chat Delete] Error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Get all available dashboard templates
 */
const listTemplates = async (req, res) => {
  try {
    const templates = getAllTemplates();
    res.json({
      success: true,
      templates,
      count: templates.length
    });
  } catch (error) {
    console.error('[Templates List] Error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Get a specific template by ID
 */
const getTemplateById = async (req, res) => {
  try {
    const { templateId } = req.params;

    if (!templateId) {
      return res.status(400).json({ error: 'templateId is required' });
    }

    const template = getTemplate(templateId);

    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    res.json({
      success: true,
      template
    });
  } catch (error) {
    console.error('[Template Get] Error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Recommend templates based on data columns
 */
const recommendDashboardTemplates = async (req, res) => {
  try {
    const { columns } = req.body;

    if (!columns || !Array.isArray(columns)) {
      return res.status(400).json({ error: 'columns array is required' });
    }

    const recommendations = recommendTemplates(columns);

    res.json({
      success: true,
      recommendations
    });
  } catch (error) {
    console.error('[Template Recommend] Error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Adapt template to actual data columns
 */
const adaptTemplate = async (req, res) => {
  try {
    const { templateId, columns, analysis } = req.body;

    if (!templateId || !columns) {
      return res.status(400).json({ error: 'templateId and columns are required' });
    }

    // Convert analysis to include type info
    const columnInfo = columns.map(col => ({
      name: col,
      type: analysis && analysis[col] ? analysis[col].type : 'unknown'
    }));

    const adaptedTemplate = adaptTemplateToData(templateId, columns);

    if (!adaptedTemplate) {
      return res.status(404).json({ error: 'Template not found' });
    }

    res.json({
      success: true,
      template: adaptedTemplate
    });
  } catch (error) {
    console.error('[Template Adapt] Error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Export dashboard as PDF
 */
const exportToPDF = async (req, res) => {
  try {
    const { charts, dashboardTitle, data, columns, analysis, edaReport, options } = req.body;

    console.log('[PDF Export] Received request:', { chartsCount: charts?.length, dashboardTitle, hasEDA: !!edaReport });

    if (!charts || !Array.isArray(charts)) {
      return res.status(400).json({ error: 'charts array is required' });
    }

    // Create a map of chart data for rendering
    const chartDataMap = {};
    if (data && Array.isArray(data)) {
      data.forEach((row, index) => {
        chartDataMap[index] = row;
      });
    }

    console.log('[PDF Export] Calling generateChartsPDF with:', { chartsCount: charts.length, dataRows: Object.keys(chartDataMap).length, hasEDA: !!edaReport });

    // Generate PDF with EDA report if provided
    const pdf = await generateChartsPDF(
      charts,
      chartDataMap,
      dashboardTitle || 'Dashboard Report',
      {
        ...(options || {}),
        edaReport: edaReport
      }
    );

    console.log('[PDF Export] PDF generated successfully, type:', typeof pdf);

    if (!pdf) {
      throw new Error('PDF generation returned null or undefined');
    }

    // Convert PDF to buffer - handle both ArrayBuffer and Uint8Array
    let pdfBuffer;
    if (Buffer.isBuffer(pdf)) {
      pdfBuffer = pdf;
    } else if (pdf instanceof ArrayBuffer) {
      pdfBuffer = Buffer.from(pdf);
    } else if (pdf.output && typeof pdf.output === 'function') {
      const arrayBuffer = pdf.output('arraybuffer');
      pdfBuffer = Buffer.from(arrayBuffer);
    } else {
      throw new Error('Invalid PDF object format');
    }

    console.log('[PDF Export] Buffer created, size:', pdfBuffer.length);

    // Send PDF as file download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="dashboard-report.pdf"');
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);

    console.log('[PDF Export] PDF sent successfully');
  } catch (error) {
    console.error('[PDF Export] Error:', error.message, error.stack);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Export dashboard as PowerPoint
 */
const exportToPowerPoint = async (req, res) => {
  let tempFile = null;
  try {
    const { charts, dashboardTitle, insights, data, columns, analysis, options } = req.body;

    if (!charts || !Array.isArray(charts)) {
      return res.status(400).json({ error: 'charts array is required' });
    }

    // Generate PowerPoint
    const pres = await generateChartsPowerPoint(
      charts,
      dashboardTitle || 'Dashboard Report',
      options || {}
    );

    // Create temporary file
    tempFile = path.join(__dirname, `../../uploads/temp-${Date.now()}.pptx`);
    
    // Write to file
    await pres.writeFile(tempFile);
    
    // Read the file
    const fileBuffer = fs.readFileSync(tempFile);
    
    // Send PPTX as file download
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    res.setHeader('Content-Disposition', 'attachment; filename="dashboard-report.pptx"');
    res.send(fileBuffer);
    
    // Clean up temporary file
    setTimeout(() => {
      if (fs.existsSync(tempFile)) {
        fs.unlinkSync(tempFile);
      }
    }, 1000);
  } catch (error) {
    console.error('[PowerPoint Export] Error:', error);
    // Clean up on error
    if (tempFile && fs.existsSync(tempFile)) {
      fs.unlinkSync(tempFile);
    }
    res.status(500).json({ error: error.message });
  }
};

module.exports = { 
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
};
