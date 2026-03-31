/**
 * PDF Export Service
 * Handles generation of interactive and static PDFs from charts and dashboards
 */

const html2canvas = require('html2canvas');
const { jsPDF } = require('jspdf');
const fs = require('fs');
const path = require('path');

/**
 * Generate PDF from charts with proper layout
 * @param {Array} charts - Array of chart configurations with base64 images
 * @param {Object} chartDataMap - Map of chart data
 * @param {string} dashboardTitle - Title of dashboard
 * @param {Object} options - Export options {orientation, size, includeMetrics, includeTimestamp, edaReport}
 */
const generateChartsPDF = async (charts, chartDataMap, dashboardTitle = 'Dashboard Report', options = {}) => {
  const {
    orientation = 'landscape',
    size = 'a4',
    includeMetrics = true,
    includeTimestamp = true,
    includeQR = false,
    pageNumbers = true,
    edaReport = null
  } = options;

  try {
    const pdf = new jsPDF({
      orientation,
      unit: 'mm',
      format: size
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 15;
    const contentWidth = pageWidth - (margin * 2);
    let currentY = margin;
    const lineHeight = 7;

    // Add title page
    pdf.setFontSize(24);
    pdf.setFont(undefined, 'bold');
    pdf.text(dashboardTitle, margin, currentY);
    currentY += lineHeight * 2;

    // Add metadata
    pdf.setFontSize(10);
    pdf.setFont(undefined, 'normal');
    if (includeTimestamp) {
      const now = new Date();
      pdf.text(`Generated: ${now.toLocaleString()}`, margin, currentY);
      currentY += lineHeight;
    }

    pdf.text(`Total Charts: ${charts.length}`, margin, currentY);
    currentY += lineHeight * 2;

    // Add summary
    pdf.setFontSize(12);
    pdf.setFont(undefined, 'bold');
    pdf.text('Dashboard Summary', margin, currentY);
    currentY += lineHeight;

    // Add chart summaries  
    pdf.setFontSize(10);
    pdf.setFont(undefined, 'normal');
    charts.forEach((chart, idx) => {
      const summary = `${idx + 1}. ${chart.title || 'Chart ' + (idx + 1)}`;
      pdf.text(summary, margin + 5, currentY);
      currentY += lineHeight;

      if (currentY > pageHeight - margin) {
        pdf.addPage();
        currentY = margin;
      }
    });

    // Add charts pages with images
    for (let chartIdx = 0; chartIdx < charts.length; chartIdx++) {
      const chart = charts[chartIdx];
      
      if (currentY > pageHeight - (margin * 3)) {
        pdf.addPage();
        currentY = margin;
      }

      // Chart title
      pdf.setFontSize(14);
      pdf.setFont(undefined, 'bold');
      pdf.text(chart.title || `Chart ${chartIdx + 1}`, margin, currentY);
      currentY += lineHeight * 1.5;

      // Chart type and description
      pdf.setFontSize(9);
      pdf.setFont(undefined, 'normal');
      pdf.setTextColor(100);
      pdf.text(`Type: ${chart.type || 'Unknown'}`, margin, currentY);
      currentY += lineHeight;
      if (chart.description) {
        const descLines = pdf.splitTextToSize(chart.description, contentWidth - 10);
        pdf.text(descLines, margin + 5, currentY);
        currentY += descLines.length * lineHeight;
      }
      pdf.setTextColor(0);

      currentY += lineHeight;

      // Add chart image if available
      const chartImage = chart.image || chart.base64;
      const chartHeight = 100;
      
      if (currentY + chartHeight > pageHeight - margin) {
        pdf.addPage();
        currentY = margin;
      }

      let imageAdded = false;
      if (chartImage) {
        try {
          // Image is in base64 format
          const imgData = chartImage.startsWith('data:') ? chartImage : `data:image/png;base64,${chartImage}`;
          pdf.addImage(imgData, 'PNG', margin + 5, currentY, contentWidth - 10, chartHeight);
          imageAdded = true;
          console.log(`[PDF] Added chart image: ${chart.title}`);
        } catch (imgError) {
          console.warn(`[PDF] Failed to add chart image, using placeholder: ${imgError.message}`);
        }
      }

      if (!imageAdded) {
        // Draw an improved placeholder with pattern
        pdf.setDrawColor(200);
        pdf.setLineWidth(0.5);
        pdf.rect(margin, currentY, contentWidth, chartHeight);
        
        // Draw a pattern inside
        const cellSize = 10;
        pdf.setDrawColor(220);
        pdf.setLineWidth(0.2);
        for (let x = margin; x < margin + contentWidth; x += cellSize) {
          for (let y = currentY; y < currentY + chartHeight; y += cellSize) {
            if ((Math.floor(x / cellSize) + Math.floor(y / cellSize)) % 2 === 0) {
              pdf.rect(x, y, cellSize, cellSize);
            }
          }
        }
        
        // Add text
        pdf.setDrawColor(0);
        pdf.setFontSize(14);
        pdf.setFont(undefined, 'bold');
        pdf.setTextColor(100);
        pdf.text(chart.type ? `📊 ${chart.type.toUpperCase()}` : '📊 CHART', margin + 5, currentY + chartHeight / 2.5);
        
        pdf.setFontSize(10);
        pdf.setFont(undefined, 'normal');
        pdf.setTextColor(150);
        pdf.text('[Chart Image Not Available]', margin + 5, currentY + chartHeight / 2 + 5);
        pdf.setTextColor(0);
      }

      currentY += chartHeight + lineHeight;

      // Add chart data summary if available
      if (chart.xAxis || chart.yAxis) {
        pdf.setFontSize(8);
        pdf.setFont(undefined, 'normal');
        if (chart.xAxis) {
          const xText = `X-Axis: ${chart.xAxis}`;
          pdf.text(xText, margin + 5, currentY);
          currentY += lineHeight * 0.8;
        }
        if (chart.yAxis) {
          const yText = `Y-Axis: ${chart.yAxis}`;
          pdf.text(yText, margin + 5, currentY);
          currentY += lineHeight * 0.8;
        }
        currentY += lineHeight;
      }
    }

    // Add EDA Report section if provided
    if (edaReport && (edaReport.summary || edaReport.insights || edaReport.correlations || edaReport.distributions)) {
      pdf.addPage();
      currentY = margin;

      pdf.setFontSize(16);
      pdf.setFont(undefined, 'bold');
      pdf.text('Exploratory Data Analysis (EDA) Report', margin, currentY);
      currentY += lineHeight * 2;

      pdf.setFontSize(11);
      pdf.setFont(undefined, 'bold');
      pdf.setTextColor(0, 0, 100);

      // Add EDA sections
      if (edaReport.summary) {
        pdf.text('📊 Summary Statistics', margin, currentY);
        currentY += lineHeight;
        
        pdf.setFont(undefined, 'normal');
        pdf.setTextColor(0);
        const summaryLines = pdf.splitTextToSize(
          typeof edaReport.summary === 'string' ? edaReport.summary : JSON.stringify(edaReport.summary).substring(0, 500), 
          contentWidth - 10
        );
        pdf.text(summaryLines, margin + 5, currentY);
        currentY += Math.min(summaryLines.length * lineHeight * 0.8, 40);
        currentY += lineHeight;

        if (currentY > pageHeight - (margin * 2)) {
          pdf.addPage();
          currentY = margin;
        }
      }

      if (edaReport.insights) {
        pdf.setFont(undefined, 'bold');
        pdf.setTextColor(0, 0, 100);
        pdf.text('💡 Key Insights', margin, currentY);
        currentY += lineHeight;
        
        pdf.setFont(undefined, 'normal');
        pdf.setTextColor(0);
        const insightLines = pdf.splitTextToSize(
          typeof edaReport.insights === 'string' ? edaReport.insights.substring(0, 1000) : JSON.stringify(edaReport.insights).substring(0, 1000), 
          contentWidth - 10
        );
        pdf.text(insightLines, margin + 5, currentY);
        currentY += Math.min(insightLines.length * lineHeight * 0.8, 40);
        currentY += lineHeight;

        if (currentY > pageHeight - (margin * 2)) {
          pdf.addPage();
          currentY = margin;
        }
      }

      if (edaReport.correlations) {
        pdf.setFont(undefined, 'bold');
        pdf.setTextColor(0, 0, 100);
        pdf.text('🔗 Data Correlations', margin, currentY);
        currentY += lineHeight;
        
        pdf.setFont(undefined, 'normal');
        pdf.setTextColor(0);
        const corrLines = pdf.splitTextToSize(
          typeof edaReport.correlations === 'string' ? edaReport.correlations.substring(0, 500) : JSON.stringify(edaReport.correlations).substring(0, 500), 
          contentWidth - 10
        );
        pdf.text(corrLines, margin + 5, currentY);
        currentY += Math.min(corrLines.length * lineHeight * 0.8, 30);
        currentY += lineHeight;

        if (currentY > pageHeight - (margin * 2)) {
          pdf.addPage();
          currentY = margin;
        }
      }

      if (edaReport.distributions) {
        pdf.setFont(undefined, 'bold');
        pdf.setTextColor(0, 0, 100);
        pdf.text('📈 Distribution Analysis', margin, currentY);
        currentY += lineHeight;
        
        pdf.setFont(undefined, 'normal');
        pdf.setTextColor(0);
        const distLines = pdf.splitTextToSize(
          typeof edaReport.distributions === 'string' ? edaReport.distributions.substring(0, 500) : JSON.stringify(edaReport.distributions).substring(0, 500), 
          contentWidth - 10
        );
        pdf.text(distLines, margin + 5, currentY);
        currentY += Math.min(distLines.length * lineHeight * 0.8, 30);
      }
    }

    // Add page numbers if requested
    if (pageNumbers) {
      const pageCount = pdf.internal.pages.length - 1;
      for (let i = 1; i <= pageCount; i++) {
        pdf.setPage(i);
        pdf.setFontSize(8);
        pdf.text(
          `Page ${i} of ${pageCount}`,
          pageWidth / 2,
          pageHeight - 10,
          { align: 'center' }
        );
      }
    }

    return pdf;
  } catch (error) {
    console.error('PDF generation error:', error);
    throw new Error(`Failed to generate PDF: ${error.message}`);
  }
};

/**
 * Generate interactive PDF with table of contents
 */
const generateInteractivePDF = async (charts, dashboardTitle = 'Dashboard', options = {}) => {
  const pdf = new jsPDF('landscape', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  // Table of Contents
  pdf.setFontSize(20);
  pdf.setFont(undefined, 'bold');
  pdf.text('Table of Contents', 15, 20);

  let y = 35;
  const toc = charts.map((chart, idx) => ({
    title: `${idx + 1}. ${chart.title}`,
    page: idx + 2
  }));

  toc.forEach(item => {
    pdf.setFontSize(11);
    pdf.text(item.title, 20, y);
    y += 8;
  });

  // Add chart pages
  charts.forEach((chart, idx) => {
    pdf.addPage();
    pdf.setFontSize(16);
    pdf.setFont(undefined, 'bold');
    pdf.text(chart.title, 15, 20);

    pdf.setFontSize(10);
    pdf.setFont(undefined, 'normal');
    pdf.text(`Chart Type: ${chart.type}`, 15, 30);
    pdf.text(`Page: ${idx + 2}`, pageWidth - 30, 30);

    // Chart placeholder
    pdf.setDrawColor(200);
    pdf.rect(15, 40, pageWidth - 30, pageHeight - 60);
    pdf.text('[Chart Visualization Area]', pageWidth / 2, pageHeight / 2, {
      align: 'center'
    });

    // Metadata footer
    pdf.setFontSize(9);
    pdf.setFont(undefined, 'italic');
    pdf.setTextColor(150);
    pdf.text(chart.description || 'No description available', 15, pageHeight - 15);
  });

  return pdf;
};

/**
 * Export PDF with data table
 */
const generateDataTablePDF = async (data, columns, title = 'Data Export', options = {}) => {
  const pdf = new jsPDF('landscape', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const columnWidth = (pageWidth - margin * 2) / columns.length;

  // Title
  pdf.setFontSize(16);
  pdf.setFont(undefined, 'bold');
  pdf.text(title, margin, 15);

  // Column headers
  pdf.setFontSize(10);
  pdf.setFont(undefined, 'bold');
  pdf.setFillColor(230, 230, 230);

  let x = margin;
  columns.forEach(col => {
    pdf.rect(x, 22, columnWidth, 8, 'F');
    pdf.text(col.substring(0, 12), x + 2, 26);
    x += columnWidth;
  });

  // Data rows
  let y = 30;
  const maxRows = 30; // Per page
  let rowCount = 0;

  for (const row of data) {
    if (rowCount >= maxRows) {
      pdf.addPage();
      y = margin;
      rowCount = 0;

      // Repeat headers
      pdf.setFontSize(10);
      pdf.setFont(undefined, 'bold');
      pdf.setFillColor(230, 230, 230);
      x = margin;
      columns.forEach(col => {
        pdf.rect(x, y, columnWidth, 8, 'F');
        pdf.text(col.substring(0, 12), x + 2, y + 4);
        x += columnWidth;
      });
      y += 10;
    }

    // Row data
    pdf.setFont(undefined, 'normal');
    pdf.setFontSize(9);
    x = margin;
    columns.forEach(col => {
      const value = row[col]?.toString().substring(0, 15) || '';
      pdf.text(value, x + 2, y + 4);
      x += columnWidth;
    });
    y += 8;
    rowCount++;
  }

  return pdf;
};

/**
 * Generate chart placeholder
 */
const generateChartPlaceholder = (chart) => {
  const emoji = {
    bar: '📊',
    line: '📈',
    pie: '🥧',
    scatter: '⚬',
    table: '📋',
    doughnut: '⭕'
  };
  return emoji[chart.type] || '📊';
};

/**
 * Export full dashboard to PDF
 */
const exportDashboardToPDF = async (dashboardData, options = {}) => {
  const {
    filename = 'dashboard.pdf',
    includeData = false
  } = options;

  try {
    let pdf;

    if (includeData && dashboardData.data) {
      pdf = await generateDataTablePDF(
        dashboardData.data,
        dashboardData.columns,
        dashboardData.title || 'Dashboard Data Export',
        options
      );
    } else {
      pdf = await generateChartsPDF(
        dashboardData.charts || [],
        dashboardData.chartData || {},
        dashboardData.title || 'Dashboard Report',
        options
      );
    }

    // Auto download
    if (typeof window !== 'undefined') {
      pdf.save(filename);
    }

    return pdf;
  } catch (error) {
    console.error('Dashboard export error:', error);
    throw error;
  }
};

module.exports = {
  generateChartsPDF,
  generateInteractivePDF,
  generateDataTablePDF,
  exportDashboardToPDF
};
