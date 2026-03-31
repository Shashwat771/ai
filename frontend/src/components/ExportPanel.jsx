import React, { useState } from 'react';
import html2canvas from 'html2canvas';
import '../styles/ExportPanel.css';

const ExportPanel = ({
  dashboardTitle = 'Dashboard Report',
  charts = [],
  data = [],
  columns = [],
  edaReport = null,
  onExportStart = () => {},
  onExportComplete = () => {}
}) => {
  const [exporting, setExporting] = useState(false);
  const [format, setFormat] = useState('pdf');
  const [includeData, setIncludeData] = useState(false);
  const [includeMetrics, setIncludeMetrics] = useState(true);
  const [includeTimestamp, setIncludeTimestamp] = useState(true);
  const [includeEDA, setIncludeEDA] = useState(true);
  const [exportStatus, setExportStatus] = useState('');
  const [error, setError] = useState('');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  // Function to capture chart images from DOM
  const captureChartImages = async () => {
    const capturedCharts = [];

    // Find all chart containers in the page
    const chartContainers = document.querySelectorAll('.chart-body, [data-chart-id], [id*="chart"]');
    console.log(`Found ${chartContainers.length} potential chart containers`);

    for (let idx = 0; idx < charts.length; idx++) {
      const chart = charts[idx];
      const chartObj = { ...chart };
      
      try {
        console.log(`Processing chart ${idx + 1}/${charts.length}: ${chart.title}`);
        
        // Try to find the chart element multiple ways
        let chartElement = null;
        
        // Method 1: Find by chart title in text content
        for (let container of chartContainers) {
          if (container.textContent.includes(chart.title)) {
            chartElement = container;
            console.log(`✓ Found chart element by title match`);
            break;
          }
        }
        
        // Method 2: Find by index if no title match
        if (!chartElement && idx < chartContainers.length) {
          chartElement = chartContainers[idx];
          console.log(`✓ Found chart element by index`);
        }
        
        if (!chartElement) {
          console.warn(`Could not find chart element for: ${chart.title}`);
          capturedCharts.push(chartObj);
          continue;
        }
        
        // Ensure element is visible and has content
        const rect = chartElement.getBoundingClientRect();
        if (rect.height === 0 || rect.width === 0) {
          console.warn(`Chart element has zero dimensions: ${chart.title}`);
          capturedCharts.push(chartObj);
          continue;
        }

        console.log(`Capturing chart: ${chart.title} (${rect.width}x${rect.height})`);

        // Capture using html2canvas
        try {
          const canvas = await html2canvas(chartElement, {
            backgroundColor: '#ffffff',
            logging: false,
            useCORS: true,
            allowTaint: true,
            scale: 2,
            foreignObjectRendering: true,
            windowHeight: chartElement.scrollHeight,
            windowWidth: chartElement.scrollWidth
          });
          
          const imageData = canvas.toDataURL('image/png');
          chartObj.image = imageData;
          console.log(`✓ Chart captured: ${chart.title} (${(imageData.length / 1024).toFixed(2)}KB)`);
        } catch (e) {
          console.warn(`html2canvas failed: ${e.message}`);
          
          // Last resort: try to capture SVG or canvas directly
          const svg = chartElement.querySelector('svg');
          const canvasEl = chartElement.querySelector('canvas');
          
          if (canvasEl) {
            try {
              chartObj.image = canvasEl.toDataURL('image/png');
              console.log(`✓ Fallback: captured via canvas element`);
            } catch (e2) {
              console.warn(`Canvas capture failed: ${e2.message}`);
            }
          }
        }
      } catch (err) {
        console.error('Error capturing chart:', err);
      }
      
      capturedCharts.push(chartObj);
    }
    
    const successCount = capturedCharts.filter(c => c.image).length;
    console.log(`✅ Chart capture complete: ${successCount}/${charts.length} charts captured`);
    return capturedCharts;
  };

  const handleExport = async () => {
    if (!charts.length && !data.length) {
      setError('No data to export');
      return;
    }

    try {
      setExporting(true);
      setError('');
      setExportStatus('Preparing charts for export...');
      onExportStart();

      // Wait for all charts to render fully
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Capture chart images
      console.log(`[Export] Starting capture of ${charts.length} charts`);
      const chartImages = await captureChartImages();
      const chartsWithImage = chartImages.filter(c => c.image).length;
      console.log(`[Export] Captured ${chartsWithImage}/${chartImages.length} chart images`);
      
      setExportStatus(`Generating ${format.toUpperCase()}...`);

      // Serialize EDA report if available
      let serializedEDA = null;
      if (includeEDA && edaReport) {
        try {
          serializedEDA = {
            summary: edaReport.data_quality ? 
              `Data Quality: ${JSON.stringify(edaReport.data_quality, null, 2)}` : 
              'No data quality information available',
            insights: edaReport.column_stats ? 
              `Column Statistics:\n${JSON.stringify(edaReport.column_stats, null, 2)}` : 
              'No column statistics available',
            correlations: edaReport.correlations ? 
              JSON.stringify(edaReport.correlations, null, 2) : 
              null,
            distributions: edaReport ? 
              JSON.stringify({
                records_count: edaReport.top_records?.length || 0,
                columns: Object.keys(edaReport.column_stats || {}).length || 0,
                data_quality_score: edaReport.data_quality?.score || 'N/A'
              }, null, 2) :
              null
          };
          console.log('EDA Report serialized:', serializedEDA);
        } catch (e) {
          console.warn('Failed to serialize EDA:', e);
          serializedEDA = null;
        }
      }

      const exportData = {
        format,
        dashboardTitle,
        charts: chartImages.map(c => ({
          id: c.id,
          title: c.title,
          type: c.type,
          xAxis: c.xAxis,
          yAxis: c.yAxis,
          description: c.description,
          image: c.image || null
        })),
        data: includeData ? data : [],
        columns,
        edaReport: serializedEDA,
        options: {
          includeData,
          includeMetrics,
          includeTimestamp,
          includeEDA: includeEDA && serializedEDA !== null,
          edaReport: serializedEDA,
          filename: `${dashboardTitle.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}`
        }
      };

      console.log(`[Export] Sending ${chartsWithImage} charts with images to backend`);

      const response = await fetch(`${API_URL}/api/dashboard/export-${format}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(exportData)
      });

      if (!response.ok) {
        throw new Error(`Export failed: ${response.statusText}`);
      }

      // Get the blob
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = exportData.options.filename + (format === 'pdf' ? '.pdf' : '.pptx');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setExportStatus(`✓ ${format.toUpperCase()} exported successfully!`);
      onExportComplete({ format, filename: link.download });

      setTimeout(() => setExportStatus(''), 3000);
    } catch (err) {
      console.error('Export error:', err);
      setError(err.message || 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="export-panel">
      <div className="export-header">
        <h3>📥 Export Dashboard</h3>
      </div>

      <div className="export-content">
        <div className="export-format">
          <label className="export-label">Export Format</label>
          <div className="format-options">
            <button
              className={`format-btn ${format === 'pdf' ? 'active' : ''}`}
              onClick={() => setFormat('pdf')}
              disabled={exporting}
            >
              📄 PDF
            </button>
            <button
              className={`format-btn ${format === 'pptx' ? 'active' : ''}`}
              onClick={() => setFormat('pptx')}
              disabled={exporting}
            >
              🎯 PowerPoint
            </button>
          </div>
        </div>

        <div className="export-options">
          <label className="export-label">Options</label>

          <div className="option-item">
            <label className="checkbox-group">
              <input
                type="checkbox"
                checked={includeMetrics}
                onChange={(e) => setIncludeMetrics(e.target.checked)}
                disabled={exporting}
              />
              <span>Include Summary & Metrics</span>
            </label>
          </div>

          <div className="option-item">
            <label className="checkbox-group">
              <input
                type="checkbox"
                checked={includeTimestamp}
                onChange={(e) => setIncludeTimestamp(e.target.checked)}
                disabled={exporting}
              />
              <span>Include Generation Timestamp</span>
            </label>
          </div>

          {data.length > 0 && (
            <div className="option-item">
              <label className="checkbox-group">
                <input
                  type="checkbox"
                  checked={includeData}
                  onChange={(e) => setIncludeData(e.target.checked)}
                  disabled={exporting}
                />
                <span>Include Data Table ({data.length} rows)</span>
              </label>
            </div>
          )}

          {edaReport && (
            <div className="option-item">
              <label className="checkbox-group">
                <input
                  type="checkbox"
                  checked={includeEDA}
                  onChange={(e) => setIncludeEDA(e.target.checked)}
                  disabled={exporting}
                />
                <span>Include EDA Report (PDF only)</span>
              </label>
            </div>
          )}
        </div>

        <div className="export-info">
          <div className="info-item">
            <span className="info-label">Charts:</span>
            <span className="info-value">{charts.length}</span>
          </div>
          {data.length > 0 && (
            <div className="info-item">
              <span className="info-label">Data Rows:</span>
              <span className="info-value">{data.length}</span>
            </div>
          )}
          <div className="info-item">
            <span className="info-label">File Size:</span>
            <span className="info-value">~{Math.ceil((charts.length * 0.5 + (data.length * 0.01)) / 1024)}MB</span>
          </div>
        </div>

        {error && (
          <div className="export-error">
            <span>⚠️ {error}</span>
            <button onClick={() => setError('')}>✕</button>
          </div>
        )}

        {exportStatus && (
          <div className={`export-status ${exportStatus.includes('✓') ? 'success' : ''}`}>
            {exportStatus.includes('✓') ? '✓' : '⟳'} {exportStatus}
          </div>
        )}
      </div>

      <button
        className="export-btn"
        onClick={handleExport}
        disabled={exporting || (!charts.length && !data.length)}
      >
        {exporting ? (
          <>⟳ Exporting...</>
        ) : (
          <>↓ Export as {format.toUpperCase()}</>
        )}
      </button>

      <div className="export-footer">
        <p className="export-tip">
          💡 Tip: PDF for printing, PowerPoint for presentations and detailed editing
        </p>
      </div>
    </div>
  );
};

export default ExportPanel;
