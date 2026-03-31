import React, { useState, useEffect } from 'react';
import '../styles/TemplateSelector.css';

const TemplateSelector = ({
  onTemplateSelect = () => {},
  columns = [],
  analysis = {},
  autoRecommend = true
}) => {
  const [templates, setTemplates] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  // Load all templates and get recommendations
  useEffect(() => {
    fetchTemplates();
    if (autoRecommend && columns.length > 0) {
      fetchRecommendations();
    }
  }, []);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/dashboard/templates`);
      if (response.ok) {
        const data = await response.json();
        setTemplates(data.templates);
      }
    } catch (error) {
      console.error('Failed to fetch templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecommendations = async () => {
    try {
      const response = await fetch(`${API_URL}/api/dashboard/templates/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ columns })
      });
      if (response.ok) {
        const data = await response.json();
        setRecommendations(data.recommendations);
      }
    } catch (error) {
      console.error('Failed to fetch recommendations:', error);
    }
  };

  const handleSelectTemplate = async (template) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/dashboard/templates/adapt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateId: template.id,
          columns,
          analysis
        })
      });

      if (response.ok) {
        const data = await response.json();
        setSelectedTemplate(data.template);
        onTemplateSelect(data.template);
        setShowDetails(true);
      }
    } catch (error) {
      console.error('Failed to adapt template:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyTemplate = () => {
    if (selectedTemplate) {
      onTemplateSelect(selectedTemplate);
    }
  };

  return (
    <div className="template-selector">
      {!showDetails ? (
        <>
          <div className="ts-header">
            <h2 className="ts-title">📋 Dashboard Templates</h2>
            <p className="ts-subtitle">
              Choose a pre-built layout to get started quickly
            </p>
          </div>

          {recommendations.length > 0 && (
            <div className="ts-recommendations">
              <h3 className="ts-section-title">Recommended for your data</h3>
              <div className="ts-grid">
                {recommendations.map((template) => (
                  <div
                    key={template.id}
                    className="ts-template-card ts-recommended"
                    onClick={() => handleSelectTemplate(template)}
                  >
                    <div className="ts-card-badge">Recommended</div>
                    <div className="ts-card-icon" style={{ color: template.color }}>
                      {template.icon}
                    </div>
                    <h3 className="ts-card-title">{template.name}</h3>
                    <p className="ts-card-description">{template.description}</p>
                    <div className="ts-card-stats">
                      <span>{template.chartCount} charts</span>
                      <span>•</span>
                      <span>{template.metricCount} metrics</span>
                    </div>
                    <button className="ts-card-select">Select Template</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="ts-all-templates">
            <h3 className="ts-section-title">All Templates</h3>
            <div className="ts-grid">
              {templates.map((template) => (
                <div
                  key={template.id}
                  className={`ts-template-card ${
                    recommendations.find(r => r.id === template.id) ? 'ts-recommended' : ''
                  }`}
                  onClick={() => handleSelectTemplate(template)}
                >
                  <div className="ts-card-icon" style={{ color: template.color }}>
                    {template.icon}
                  </div>
                  <h3 className="ts-card-title">{template.name}</h3>
                  <p className="ts-card-description">{template.description}</p>
                  <div className="ts-card-stats">
                    <span>{template.chartCount} charts</span>
                    <span>•</span>
                    <span>{template.metricCount} metrics</span>
                  </div>
                  <button className="ts-card-select">
                    {loading ? '⟳' : 'Select'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="ts-preview">
          <button
            className="ts-back-btn"
            onClick={() => {
              setShowDetails(false);
              setSelectedTemplate(null);
            }}
          >
            ← Back to Templates
          </button>

          <div className="ts-preview-header">
            <div className="ts-preview-icon" style={{ color: selectedTemplate.color }}>
              {selectedTemplate.icon}
            </div>
            <div className="ts-preview-info">
              <h2>{selectedTemplate.name}</h2>
              <p>{selectedTemplate.description}</p>
            </div>
          </div>

          <div className="ts-preview-content">
            <div className="ts-preview-section">
              <h3>📊 Charts ({selectedTemplate.charts.length})</h3>
              <div className="ts-charts-list">
                {selectedTemplate.charts.map((chart) => (
                  <div key={chart.id} className="ts-chart-item">
                    <div className="ts-chart-icon">
                      {chart.type === 'bar' && '📊'}
                      {chart.type === 'line' && '📈'}
                      {chart.type === 'pie' && '🥧'}
                      {chart.type === 'scatter' && '⚬'}
                      {chart.type === 'table' && '📋'}
                      {chart.type === 'doughnut' && '⭕'}
                    </div>
                    <div className="ts-chart-details">
                      <strong>{chart.title}</strong>
                      <small>{chart.description}</small>
                    </div>
                    <span className="ts-chart-type">{chart.type}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="ts-preview-section">
              <h3>📈 Metrics ({selectedTemplate.metrics.length})</h3>
              <div className="ts-metrics-list">
                {selectedTemplate.metrics.map((metric) => (
                  <div key={metric.id} className="ts-metric-item">
                    <strong>{metric.label}</strong>
                    <small>{metric.aggregation}</small>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="ts-preview-actions">
            <button
              className="ts-btn ts-btn-secondary"
              onClick={() => {
                setShowDetails(false);
                setSelectedTemplate(null);
              }}
            >
              Cancel
            </button>
            <button
              className="ts-btn ts-btn-primary"
              onClick={handleApplyTemplate}
              disabled={loading}
            >
              {loading ? 'Applying...' : '✓ Apply Template'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TemplateSelector;
