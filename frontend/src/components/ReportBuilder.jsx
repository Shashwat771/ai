import React, { useState, useEffect } from 'react';
import '../styles/ReportBuilder.css';

const ReportBuilder = ({
  charts = [],
  onChartsChange = () => {},
  onLayoutSave = () => {},
  layoutName = 'Custom Layout'
}) => {
  const [items, setItems] = useState([]);
  const [draggedId, setDraggedId] = useState(null);
  const [editLayout, setEditLayout] = useState(false);
  const [layoutTitle, setLayoutTitle] = useState(layoutName);
  const [visibleCharts, setVisibleCharts] = useState(new Set());
  const [gridColumns, setGridColumns] = useState(2);

  // Initialize visible charts
  useEffect(() => {
    const visible = new Set(charts.map(c => c.id));
    setVisibleCharts(visible);
    setItems(charts.map((c, idx) => ({ ...c, order: idx })));
  }, [charts]);

  const handleDragStart = (e, chartId) => {
    setDraggedId(chartId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e, targetId) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) return;

    const draggedIndex = items.findIndex(item => item.id === draggedId);
    const targetIndex = items.findIndex(item => item.id === targetId);

    const newItems = [...items];
    [newItems[draggedIndex], newItems[targetIndex]] = [newItems[targetIndex], newItems[draggedIndex]];

    const reorderedItems = newItems.map((item, idx) => ({ ...item, order: idx }));
    setItems(reorderedItems);
    onChartsChange(reorderedItems);
    setDraggedId(null);
  };

  const toggleChartVisibility = (chartId) => {
    const newVisible = new Set(visibleCharts);
    if (newVisible.has(chartId)) {
      newVisible.delete(chartId);
    } else {
      newVisible.add(chartId);
    }
    setVisibleCharts(newVisible);
    onChartsChange(items.map(c => ({ ...c, visible: newVisible.has(c.id) })));
  };

  const removeChart = (chartId) => {
    const filtered = items.filter(c => c.id !== chartId);
    const reindexed = filtered.map((item, idx) => ({ ...item, order: idx }));
    setItems(reindexed);
    const newVisible = new Set(visibleCharts);
    newVisible.delete(chartId);
    setVisibleCharts(newVisible);
    onChartsChange(reindexed);
  };

  const duplicateChart = (chartId) => {
    const originalChart = items.find(c => c.id === chartId);
    if (!originalChart) return;

    const newChart = {
      ...originalChart,
      id: `${chartId}-copy-${Date.now()}`,
      title: `${originalChart.title} (Copy)`
    };

    const newItems = [...items, newChart];
    setItems(newItems);
    setVisibleCharts(new Set([...visibleCharts, newChart.id]));
    onChartsChange(newItems);
  };

  const saveLayout = () => {
    onLayoutSave({
      name: layoutTitle,
      charts: items,
      visible: Array.from(visibleCharts),
      columns: gridColumns,
      timestamp: new Date()
    });
    setEditLayout(false);
  };

  const exportLayout = () => {
    const data = {
      name: layoutTitle,
      version: '1.0',
      columns: gridColumns,
      charts: items.map(c => ({
        id: c.id,
        title: c.title,
        type: c.type,
        visible: visibleCharts.has(c.id),
        order: c.order
      }))
    };

    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${layoutTitle.replace(/\s+/g, '_')}_layout.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const visibleItems = items.filter(c => visibleCharts.has(c.id));

  return (
    <div className="report-builder">
      <div className="rb-header">
        <div className="rb-title-section">
          <h2 className="rb-title">📊 Report Builder</h2>
          {editLayout ? (
            <input
              type="text"
              className="rb-layout-input"
              value={layoutTitle}
              onChange={(e) => setLayoutTitle(e.target.value)}
              placeholder="Layout name..."
            />
          ) : (
            <p className="rb-layout-name">{layoutTitle}</p>
          )}
        </div>

        <div className="rb-toolbar">
          <div className="rb-toolbar-group">
            <label>
              Columns:
              <select
                value={gridColumns}
                onChange={(e) => setGridColumns(parseInt(e.target.value))}
                className="rb-select"
              >
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
                <option value={4}>4</option>
              </select>
            </label>
          </div>

          <div className="rb-toolbar-group">
            {editLayout ? (
              <>
                <button
                  onClick={saveLayout}
                  className="rb-btn rb-btn-primary"
                  title="Save layout"
                >
                  ✓ Save
                </button>
                <button
                  onClick={() => setEditLayout(false)}
                  className="rb-btn rb-btn-secondary"
                  title="Cancel"
                >
                  ✕ Cancel
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setEditLayout(true)}
                  className="rb-btn rb-btn-secondary"
                  title="Edit layout name"
                >
                  ✎ Edit
                </button>
                <button
                  onClick={exportLayout}
                  className="rb-btn rb-btn-secondary"
                  title="Export layout as JSON"
                >
                  ⇓ Export
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="rb-stats">
        <div className="rb-stat-item">
          <span>Total Charts:</span>
          <strong>{items.length}</strong>
        </div>
        <div className="rb-stat-item">
          <span>Visible:</span>
          <strong>{visibleItems.length}</strong>
        </div>
        <div className="rb-stat-item">
          <span>Hidden:</span>
          <strong>{items.length - visibleItems.length}</strong>
        </div>
      </div>

      <div className="rb-content">
        {items.length === 0 ? (
          <div className="rb-empty">
            <p>📭 No charts to organize. Upload data or generate charts first.</p>
          </div>
        ) : (
          <>
            <div className="rb-section">
              <h3 className="rb-section-title">Visible Charts ({visibleItems.length})</h3>
              <div
                className="rb-grid"
                style={{ gridTemplateColumns: `repeat(${gridColumns}, 1fr)` }}
              >
                {items
                  .filter(c => visibleCharts.has(c.id))
                  .sort((a, b) => a.order - b.order)
                  .map((chart) => (
                    <div
                      key={chart.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, chart.id)}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDrop(e, chart.id)}
                      className={`rb-chart-card ${draggedId === chart.id ? 'dragging' : ''}`}
                    >
                      <div className="rb-card-header">
                        <span className="rb-drag-handle">⋮⋮</span>
                        <h4 className="rb-card-title">{chart.title}</h4>
                        <span className="rb-chart-type">{chart.type}</span>
                      </div>

                      <div className="rb-card-preview">
                        <div className="rb-chart-placeholder">
                          {chart.type === 'bar' && '📊'}
                          {chart.type === 'line' && '📈'}
                          {chart.type === 'pie' && '🥧'}
                          {chart.type === 'scatter' && '⚬'}
                          {chart.type === 'table' && '📋'}
                          {chart.type === 'doughnut' && '⭕'}
                        </div>
                        <p className="rb-description">{chart.description || 'No description'}</p>
                      </div>

                      <div className="rb-card-actions">
                        <button
                          onClick={() => toggleChartVisibility(chart.id)}
                          className="rb-action-btn rb-action-hide"
                          title="Hide chart"
                        >
                          👁️
                        </button>
                        <button
                          onClick={() => duplicateChart(chart.id)}
                          className="rb-action-btn rb-action-duplicate"
                          title="Duplicate chart"
                        >
                          📋
                        </button>
                        <button
                          onClick={() => removeChart(chart.id)}
                          className="rb-action-btn rb-action-delete"
                          title="Remove chart"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {items.some(c => !visibleCharts.has(c.id)) && (
              <div className="rb-section">
                <h3 className="rb-section-title">Hidden Charts ({items.length - visibleItems.length})</h3>
                <div className="rb-hidden-list">
                  {items
                    .filter(c => !visibleCharts.has(c.id))
                    .map((chart) => (
                      <div key={chart.id} className="rb-hidden-item">
                        <span className="rb-hidden-title">{chart.title}</span>
                        <button
                          onClick={() => toggleChartVisibility(chart.id)}
                          className="rb-btn rb-btn-secondary"
                          title="Show chart"
                        >
                          👁️ Show
                        </button>
                        <button
                          onClick={() => removeChart(chart.id)}
                          className="rb-btn rb-btn-danger"
                          title="Remove chart"
                        >
                          🗑️
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="rb-footer">
        <p className="rb-tip">💡 Drag charts to reorder, use buttons to show/hide or delete</p>
      </div>
    </div>
  );
};

export default ReportBuilder;
