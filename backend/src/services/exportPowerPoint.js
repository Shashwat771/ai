/**
 * PowerPoint Export Service
 * Generates PowerPoint presentations from dashboard charts
 * 
 * REQUIRES: npm install pptxgen-js
 * 
 * Usage:
 * const { generateChartsPowerPoint } = require('../services/exportPowerPoint');
 * const pres = await generateChartsPowerPoint(charts, 'My Dashboard');
 * pres.writeFile('dashboard.pptx');
 */

/**
 * Generate PowerPoint presentation with charts
 * @param {Array} charts - Array of chart configurations
 * @param {string} dashboardTitle - Title of presentation
 * @param {Object} options - Export options
 */
const generateChartsPowerPoint = async (charts, dashboardTitle = 'Dashboard Report', options = {}) => {
  // Dynamic import to handle optional dependency
  let PptxGenJs;
  try {
    // Try to require pptxgen-js
    PptxGenJs = require('pptxgen-js');
  } catch (err) {
    throw new Error(
      'pptxgen-js is required for PowerPoint export. ' +
      'Install it with: npm install pptxgen-js'
    );
  }

  const {
    theme = 'default',
    includeMetrics = true,
    includeTimestamp = true,
    chartsPerSlide = 2
  } = options;

  try {
    const pres = new PptxGenJs();

    // Set theme colors
    const colors = {
      default: {
        primary: '667eea',
        secondary: '764ba2',
        accent: '2ecc71',
        bg: 'f8f9fa',
        text: '333333'
      },
      professional: {
        primary: '1f4788',
        secondary: '2978b5',
        accent: 'ed8c55',
        bg: 'f5f5f5',
        text: '1a1a1a'
      },
      modern: {
        primary: '00d4ff',
        secondary: '0099cc',
        accent: 'ff6b6b',
        bg: 'f0f0f0',
        text: '222222'
      }
    };

    const themeColors = colors[theme] || colors.default;

    // Title Slide
    const titleSlide = pres.defineLayout({ name: 'TITLE_SLIDE' });
    titleSlide.background = { color: themeColors.primary };

    const slide1 = pres.addSlide();
    slide1.background = { color: themeColors.primary };

    slide1.addText(dashboardTitle, {
      x: 0.5,
      y: 1.5,
      w: 9,
      h: 1,
      fontSize: 44,
      bold: true,
      color: 'FFFFFF',
      align: 'center'
    });

    slide1.addText('Dashboard Report', {
      x: 0.5,
      y: 2.7,
      w: 9,
      h: 0.5,
      fontSize: 24,
      color: 'FFFFFF',
      align: 'center'
    });

    if (includeTimestamp) {
      const now = new Date();
      slide1.addText(now.toLocaleString(), {
        x: 0.5,
        y: 5,
        w: 9,
        h: 0.4,
        fontSize: 12,
        color: 'FFFFFF',
        align: 'center',
        italic: true
      });
    }

    // Table of Contents Slide
    if (charts.length > 0) {
      const tocSlide = pres.addSlide();
      tocSlide.background = { color: 'FFFFFF' };

      tocSlide.addText('Contents', {
        x: 0.5,
        y: 0.3,
        w: 9,
        h: 0.5,
        fontSize: 32,
        bold: true,
        color: themeColors.primary
      });

      let yPos = 1.0;
      charts.forEach((chart, idx) => {
        tocSlide.addText(`${idx + 1}. ${chart.title}`, {
          x: 1,
          y: yPos,
          w: 8,
          h: 0.4,
          fontSize: 16,
          color: '#333333'
        });
        yPos += 0.5;
      });
    }

    // Chart slides
    for (let i = 0; i < charts.length; i += chartsPerSlide) {
      const slide = pres.addSlide();
      slide.background = { color: 'FFFFFF' };

      // Slide title
      const chromasPerSlide = Math.min(chartsPerSlide, charts.length - i);
      const title = chromasPerSlide === 1 ? charts[i].title : `Charts ${i + 1}-${i + chromasPerSlide}`;

      slide.addText(title, {
        x: 0.3,
        y: 0.2,
        w: 9.4,
        h: 0.5,
        fontSize: 24,
        bold: true,
        color: themeColors.primary
      });

      // Add chart placeholders
      let chartYPos = 0.9;
      const chartSlideHeight = 4.5;

      for (let j = 0; j < chartsPerSlide && i + j < charts.length; j++) {
        const chart = charts[i + j];

        // Chart container
        slide.addShape(pres.ShapeType.rect, {
          x: 0.3,
          y: chartYPos,
          w: 9.4,
          h: chartSlideHeight,
          fill: { color: themeColors.bg },
          line: { color: themeColors.secondary, width: 2 }
        });

        // Chart title
        slide.addText(chart.title, {
          x: 0.5,
          y: chartYPos + 0.2,
          w: 9,
          h: 0.4,
          fontSize: 14,
          bold: true,
          color: themeColors.text
        });

        // Chart type info
        slide.addText(`Type: ${chart.type} | Axes: ${chart.xAxis} vs ${Array.isArray(chart.yAxis) ? chart.yAxis.join(', ') : chart.yAxis}`, {
          x: 0.5,
          y: chartYPos + 0.65,
          w: 9,
          h: 0.3,
          fontSize: 10,
          color: '#666666',
          italic: true
        });

        // Placeholder for chart image
        const chartEmoji = getChartEmoji(chart.type);
        slide.addText(chartEmoji, {
          x: 5,
          y: chartYPos + 1.8,
          w: 1,
          h: 1,
          fontSize: 40,
          align: 'center'
        });

        // Chart description
        if (chart.description) {
          slide.addText(chart.description, {
            x: 0.5,
            y: chartYPos + 3.2,
            w: 9,
            h: 1,
            fontSize: 11,
            color: '#555555'
          });
        }

        chartYPos += chartSlideHeight + 0.3;
      }
    }

    // Summary slide
    if (includeMetrics) {
      const summarySlide = pres.addSlide();
      summarySlide.background = { color: 'FFFFFF' };

      summarySlide.addText('Summary', {
        x: 0.5,
        y: 0.3,
        w: 9,
        h: 0.5,
        fontSize: 28,
        bold: true,
        color: themeColors.primary
      });

      let summaryY = 1.2;

      // Statistics
      const stats = [
        { label: 'Total Charts', value: charts.length.toString() },
        { label: 'Chart Types', value: [...new Set(charts.map(c => c.type))].join(', ') },
        { label: 'Generated', value: new Date().toLocaleString() }
      ];

      stats.forEach((stat, idx) => {
        // Background box
        summarySlide.addShape(pres.ShapeType.rect, {
          x: 0.5,
          y: summaryY,
          w: 9,
          h: 0.8,
          fill: { color: themeColors.bg }
        });

        summarySlide.addText(stat.label, {
          x: 1,
          y: summaryY + 0.1,
          w: 3,
          h: 0.6,
          fontSize: 14,
          bold: true,
          color: themeColors.primary
        });

        summarySlide.addText(stat.value, {
          x: 4.5,
          y: summaryY + 0.1,
          w: 4.5,
          h: 0.6,
          fontSize: 14,
          color: themeColors.text
        });

        summaryY += 1.0;
      });
    }

    return pres;
  } catch (error) {
    console.error('PowerPoint generation error:', error);
    throw new Error(`Failed to generate PowerPoint: ${error.message}`);
  }
};

/**
 * Generate PowerPoint with data table
 */
const generateDataTablePowerPoint = async (data, columns, title = 'Data Export', options = {}) => {
  let PptxGenJs;
  try {
    PptxGenJs = require('pptxgen-js');
  } catch (err) {
    throw new Error(
      'pptxgen-js is required. Install it with: npm install pptxgen-js'
    );
  }

  try {
    const pres = new PptxGenJs();

    // Title slide
    const slide1 = pres.addSlide();
    slide1.background = { color: '667eea' };

    slide1.addText(title, {
      x: 0.5,
      y: 2,
      w: 9,
      h: 1,
      fontSize: 40,
      bold: true,
      color: 'FFFFFF',
      align: 'center'
    });

    // Data table slides
    const rowsPerSlide = 20;
    const start = 0;

    for (let startIdx = start; startIdx < data.length; startIdx += rowsPerSlide) {
      const slide = pres.addSlide();
      slide.background = { color: 'FFFFFF' };

      const endIdx = Math.min(startIdx + rowsPerSlide, data.length);
      const tableData = [];

      // Header row
      tableData.push(columns);

      // Data rows
      for (let i = startIdx; i < endIdx; i++) {
        const row = data[i];
        tableData.push(columns.map(col => String(row[col] || '')));
      }

      // Add table
      slide.addTable(tableData, {
        x: 0.3,
        y: 0.5,
        w: 9.4,
        colW: 9.4 / columns.length,
        border: { pt: 1, color: 'CCCCCC' },
        fill: {
          color: 'F0F0F0'
        },
        fontSize: 10,
        color: '#333333'
      });
    }

    return pres;
  } catch (error) {
    console.error('Data table PowerPoint error:', error);
    throw error;
  }
};

/**
 * Get emoji representation of chart type
 */
const getChartEmoji = (type) => {
  const emojis = {
    bar: '📊',
    line: '📈',
    pie: '🥧',
    scatter: '⚬',
    table: '📋',
    doughnut: '⭕',
    area: '📉',
    bubble: '🫧'
  };
  return emojis[type] || '📊';
};

module.exports = {
  generateChartsPowerPoint,
  generateDataTablePowerPoint,
  getChartEmoji
};
