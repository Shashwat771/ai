// Dashboard Templates Service
// Pre-built template configurations for common business use cases

const templates = {
  sales: {
    id: 'sales',
    name: 'Sales Dashboard',
    description: 'Track revenue, deals, and sales performance',
    icon: '💰',
    color: '#10b981',
    charts: [
      {
        id: 'revenue-trend',
        title: 'Revenue Trend',
        type: 'line',
        xAxis: 'Month',
        yAxis: 'Revenue',
        description: 'Monthly revenue progression'
      },
      {
        id: 'sales-by-region',
        title: 'Sales by Region',
        type: 'bar',
        xAxis: 'Region',
        yAxis: 'Sales',
        description: 'Sales performance by geographical region'
      },
      {
        id: 'top-products',
        title: 'Top Products',
        type: 'pie',
        xAxis: 'Product',
        yAxis: 'Sales',
        description: 'Best-selling products market share'
      },
      {
        id: 'sales-rep-performance',
        title: 'Sales Rep Performance',
        type: 'bar',
        xAxis: 'Representative',
        yAxis: 'Total Sales',
        description: 'Individual sales representative metrics'
      },
      {
        id: 'pipeline-analysis',
        title: 'Deal Pipeline',
        type: 'funnel',
        xAxis: 'Stage',
        yAxis: 'Count',
        description: 'Sales pipeline by stage'
      },
      {
        id: 'year-comparison',
        title: 'YoY Comparison',
        type: 'bar',
        xAxis: 'Month',
        yAxis: 'Revenue',
        description: 'Year-over-year revenue comparison'
      }
    ],
    metrics: [
      { id: 'm1', label: 'Total Revenue', column: 'Revenue', aggregation: 'sum' },
      { id: 'm2', label: 'Avg Deal Size', column: 'DealAmount', aggregation: 'avg' },
      { id: 'm3', label: 'Active Deals', column: 'DealID', aggregation: 'count' },
      { id: 'm4', label: 'Win Rate', column: 'Status', aggregation: 'custom' }
    ]
  },

  marketing: {
    id: 'marketing',
    name: 'Marketing Dashboard',
    description: 'Monitor campaigns, engagement, and conversions',
    icon: '📢',
    color: '#f59e0b',
    charts: [
      {
        id: 'campaign-performance',
        title: 'Campaign Performance',
        type: 'bar',
        xAxis: 'Campaign',
        yAxis: 'Conversions',
        description: 'Conversion rates across campaigns'
      },
      {
        id: 'engagement-trend',
        title: 'Engagement Trend',
        type: 'line',
        xAxis: 'Date',
        yAxis: 'Engagement',
        description: 'Audience engagement over time'
      },
      {
        id: 'channel-performance',
        title: 'Channel Performance',
        type: 'pie',
        xAxis: 'Channel',
        yAxis: 'Traffic',
        description: 'Traffic distribution by channel'
      },
      {
        id: 'roi-analysis',
        title: 'ROI by Campaign',
        type: 'scatter',
        xAxis: 'Spend',
        yAxis: 'Revenue',
        description: 'campaign spend vs revenue'
      },
      {
        id: 'demographic-breakdown',
        title: 'Audience Demographics',
        type: 'bar',
        xAxis: 'AgeGroup',
        yAxis: 'Count',
        description: 'Audience breakdown by demographics'
      },
      {
        id: 'email-metrics',
        title: 'Email Metrics',
        type: 'line',
        xAxis: 'Week',
        yAxis: 'OpenRate',
        description: 'Email open and click rates'
      }
    ],
    metrics: [
      { id: 'm1', label: 'Total Conversions', column: 'Conversions', aggregation: 'sum' },
      { id: 'm2', label: 'Conversion Rate', column: 'ConversionRate', aggregation: 'avg' },
      { id: 'm3', label: 'Total Spend', column: 'Budget', aggregation: 'sum' },
      { id: 'm4', label: 'Campaign ROI', column: 'ROI', aggregation: 'avg' }
    ]
  },

  finance: {
    id: 'finance',
    name: 'Finance Dashboard',
    description: 'Analyze revenue, expenses, and profitability',
    icon: '💹',
    color: '#3b82f6',
    charts: [
      {
        id: 'profit-loss',
        title: 'Profit & Loss',
        type: 'bar',
        xAxis: 'Month',
        yAxis: 'Amount',
        description: 'Monthly P&L statement'
      },
      {
        id: 'expense-breakdown',
        title: 'Expense Categories',
        type: 'pie',
        xAxis: 'Category',
        yAxis: 'Amount',
        description: 'Expense distribution by category'
      },
      {
        id: 'cash-flow',
        title: 'Cash Flow',
        type: 'line',
        xAxis: 'Date',
        yAxis: 'Amount',
        description: 'Cash flow trend analysis'
      },
      {
        id: 'budget-vs-actual',
        title: 'Budget vs Actual',
        type: 'bar',
        xAxis: 'Department',
        yAxis: 'Amount',
        description: 'Budget performance comparison'
      },
      {
        id: 'revenue-sources',
        title: 'Revenue Sources',
        type: 'pie',
        xAxis: 'Source',
        yAxis: 'Revenue',
        description: 'Revenue composition'
      },
      {
        id: 'margin-analysis',
        title: 'Margin Trends',
        type: 'line',
        xAxis: 'Month',
        yAxis: 'Margin',
        description: 'Gross and net margin over time'
      }
    ],
    metrics: [
      { id: 'm1', label: 'Total Revenue', column: 'Revenue', aggregation: 'sum' },
      { id: 'm2', label: 'Total Expenses', column: 'Expenses', aggregation: 'sum' },
      { id: 'm3', label: 'Net Profit', column: 'Profit', aggregation: 'sum' },
      { id: 'm4', label: 'Profit Margin', column: 'Margin', aggregation: 'avg' }
    ]
  },

  hr: {
    id: 'hr',
    name: 'HR Dashboard',
    description: 'Track headcount, retention, and employee metrics',
    icon: '👥',
    color: '#8b5cf6',
    charts: [
      {
        id: 'headcount-trend',
        title: 'Headcount Trend',
        type: 'line',
        xAxis: 'Month',
        yAxis: 'Count',
        description: 'Employee count over time'
      },
      {
        id: 'department-breakdown',
        title: 'Employees by Department',
        type: 'pie',
        xAxis: 'Department',
        yAxis: 'Count',
        description: 'Headcount distribution'
      },
      {
        id: 'turnover-rate',
        title: 'Turnover Rate',
        type: 'bar',
        xAxis: 'Month',
        yAxis: 'Rate',
        description: 'Monthly employee turnover'
      },
      {
        id: 'salary-analysis',
        title: 'Salary Ranges',
        type: 'bar',
        xAxis: 'Level',
        yAxis: 'AvgSalary',
        description: 'Average salary by level'
      },
      {
        id: 'age-distribution',
        title: 'Age Distribution',
        type: 'bar',
        xAxis: 'AgeGroup',
        yAxis: 'Count',
        description: 'Employee age distribution'
      },
      {
        id: 'retention-cohort',
        title: 'Retention Cohort',
        type: 'line',
        xAxis: 'Month',
        yAxis: 'RetentionRate',
        description: 'Cohort retention analysis'
      }
    ],
    metrics: [
      { id: 'm1', label: 'Total Employees', column: 'EmployeeID', aggregation: 'count' },
      { id: 'm2', label: 'Avg Tenure', column: 'TenureMonths', aggregation: 'avg' },
      { id: 'm3', label: 'Turnover Rate', column: 'Turnover', aggregation: 'avg' },
      { id: 'm4', label: 'Avg Salary', column: 'Salary', aggregation: 'avg' }
    ]
  },

  operations: {
    id: 'operations',
    name: 'Operations Dashboard',
    description: 'Monitor processes, efficiency, and productivity',
    icon: '⚙️',
    color: '#ec4899',
    charts: [
      {
        id: 'throughput',
        title: 'Throughput',
        type: 'line',
        xAxis: 'Date',
        yAxis: 'Units',
        description: 'Daily production throughput'
      },
      {
        id: 'efficiency-by-unit',
        title: 'Unit Efficiency',
        type: 'bar',
        xAxis: 'Unit',
        yAxis: 'Efficiency',
        description: 'Production efficiency by unit'
      },
      {
        id: 'quality-metrics',
        title: 'Quality Scores',
        type: 'line',
        xAxis: 'Week',
        yAxis: 'QualityScore',
        description: 'Quality metrics trend'
      },
      {
        id: 'downtime-analysis',
        title: 'Downtime Analysis',
        type: 'pie',
        xAxis: 'Reason',
        yAxis: 'Hours',
        description: 'Equipment downtime breakdown'
      },
      {
        id: 'cost-per-unit',
        title: 'Cost per Unit',
        type: 'line',
        xAxis: 'Month',
        yAxis: 'Cost',
        description: 'Unit production cost trend'
      },
      {
        id: 'process-metrics',
        title: 'Process Performance',
        type: 'bar',
        xAxis: 'Process',
        yAxis: 'Score',
        description: 'Process performance indicators'
      }
    ],
    metrics: [
      { id: 'm1', label: 'Total Output', column: 'Output', aggregation: 'sum' },
      { id: 'm2', label: 'Avg Efficiency', column: 'Efficiency', aggregation: 'avg' },
      { id: 'm3', label: 'Defect Rate', column: 'Defects', aggregation: 'avg' },
      { id: 'm4', label: 'Total Downtime', column: 'Downtime', aggregation: 'sum' }
    ]
  },

  ecommerce: {
    id: 'ecommerce',
    name: 'E-Commerce Dashboard',
    description: 'Track orders, customers, and online sales',
    icon: '🛒',
    color: '#06b6d4',
    charts: [
      {
        id: 'daily-revenue',
        title: 'Daily Revenue',
        type: 'line',
        xAxis: 'Date',
        yAxis: 'Revenue',
        description: 'Daily sales revenue'
      },
      {
        id: 'product-sales',
        title: 'Top Products',
        type: 'bar',
        xAxis: 'Product',
        yAxis: 'Sales',
        description: 'Best-selling products'
      },
      {
        id: 'customer-segments',
        title: 'Customer Segments',
        type: 'pie',
        xAxis: 'Segment',
        yAxis: 'Count',
        description: 'Customer distribution'
      },
      {
        id: 'conversion-funnel',
        title: 'Checkout Funnel',
        type: 'bar',
        xAxis: 'Stage',
        yAxis: 'Users',
        description: 'Checkout conversion funnel'
      },
      {
        id: 'cart-abandonment',
        title: 'Cart Abandonment',
        type: 'line',
        xAxis: 'Week',
        yAxis: 'Rate',
        description: 'Weekly cart abandonment rate'
      },
      {
        id: 'customer-lifetime',
        title: 'Customer LTV',
        type: 'bar',
        xAxis: 'Cohort',
        yAxis: 'LTV',
        description: 'Customer lifetime value by cohort'
      }
    ],
    metrics: [
      { id: 'm1', label: 'Total Orders', column: 'OrderID', aggregation: 'count' },
      { id: 'm2', label: 'Avg Order Value', column: 'OrderValue', aggregation: 'avg' },
      { id: 'm3', label: 'Conversion Rate', column: 'Converted', aggregation: 'avg' },
      { id: 'm4', label: 'Total Revenue', column: 'Revenue', aggregation: 'sum' }
    ]
  }
};

/**
 * Get all available templates
 */
const getAllTemplates = () => {
  return Object.values(templates).map(t => ({
    id: t.id,
    name: t.name,
    description: t.description,
    icon: t.icon,
    color: t.color,
    chartCount: t.charts.length,
    metricCount: t.metrics.length
  }));
};

/**
 * Get a specific template by ID
 */
const getTemplate = (templateId) => {
  return templates[templateId] || null;
};

/**
 * Get template recommendations based on columns
 */
const recommendTemplates = (columns) => {
  const recommendations = [];

  // Simple heuristic: check column names for keywords
  const allColumnNames = columns.map(c => c.toLowerCase());
  const columnText = allColumnNames.join(' ');

  if (columnText.includes('revenue') || columnText.includes('sales') || columnText.includes('amount')) {
    recommendations.push('sales');
    recommendations.push('finance');
  }

  if (columnText.includes('campaign') || columnText.includes('engagement') || columnText.includes('conversion')) {
    recommendations.push('marketing');
  }

  if (columnText.includes('expense') || columnText.includes('budget') || columnText.includes('profit')) {
    recommendations.push('finance');
  }

  if (columnText.includes('employee') || columnText.includes('department') || columnText.includes('salary')) {
    recommendations.push('hr');
  }

  if (columnText.includes('product') || columnText.includes('order') || columnText.includes('customer')) {
    recommendations.push('sales');
    recommendations.push('ecommerce');
  }

  if (columnText.includes('process') || columnText.includes('efficiency') || columnText.includes('downtime')) {
    recommendations.push('operations');
  }

  // Remove duplicates and filter to exist
  const unique = [...new Set(recommendations)].filter(id => templates[id]);

  // Return recommended templates in order
  return unique.slice(0, 3).map(id => ({
    ...templates[id],
    rank: recommendations.indexOf(id) + 1
  }));
};

/**
 * Adapt template to actual columns (map template columns to real data)
 */
const adaptTemplateToData = (templateId, availableColumns) => {
  const template = templates[templateId];
  if (!template) return null;

  // Try to intelligently map template columns to available columns
  const columnMap = {};
  const numericCols = availableColumns.filter(c => c.type === 'numeric');
  const categoryCols = availableColumns.filter(c => c.type !== 'numeric');

  // Create adapted charts
  const adaptedCharts = template.charts.map(chart => {
    let xAxis = chart.xAxis;
    let yAxis = chart.yAxis;

    // Try to find matching columns
    if (!availableColumns.includes(xAxis)) {
      xAxis = categoryCols[0]?.name || availableColumns[0];
    }

    if (Array.isArray(yAxis)) {
      yAxis = yAxis.filter(y => availableColumns.includes(y));
      if (yAxis.length === 0) {
        yAxis = numericCols[0]?.name || availableColumns[0];
      }
    } else if (!availableColumns.includes(yAxis)) {
      yAxis = numericCols[0]?.name || availableColumns[1] || availableColumns[0];
    }

    return {
      ...chart,
      xAxis,
      yAxis,
      adapted: true
    };
  });

  return {
    ...template,
    charts: adaptedCharts,
    adapted: true
  };
};

module.exports = {
  getAllTemplates,
  getTemplate,
  recommendTemplates,
  adaptTemplateToData,
  templates
};
