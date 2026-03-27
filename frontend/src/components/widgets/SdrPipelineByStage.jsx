/**
 * SDR Total Pipeline Widget
 * Shows total pipeline broken down by stage and SDR with visual charts
 * Toggle between Total Deals (including Closed Won/Lost) and Active Pipe
 * Includes drill-down to see individual deals
 */

import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from 'recharts';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Colors for stages (same palette as other widgets)
const STAGE_COLORS = {
  'Closed Won': '#10B981', // emerald for won
  'Closed Lost': '#EF4444', // red for lost
  'Discovery': '#3B82F6', // blue
  'Technical & Compliance Scoping': '#8B5CF6', // purple
  'Proof of Value': '#F59E0B', // amber
  'Proving Value': '#F59E0B', // amber
  'Negotiation & Legal': '#EC4899', // pink
  'Negotiation / Paperwork': '#EC4899', // pink
  'Approvals & Signatures': '#06B6D4', // cyan
};

// Fallback colors for unknown stages
const DEFAULT_STAGE_COLORS = [
  '#3B82F6', // blue
  '#10B981', // emerald
  '#F59E0B', // amber
  '#8B5CF6', // purple
  '#EC4899', // pink
  '#06B6D4', // cyan
];

// Colors for SDRs
const SDR_COLORS = [
  '#3B82F6', // blue
  '#10B981', // emerald
  '#F59E0B', // amber
  '#EF4444', // red
  '#8B5CF6', // purple
  '#EC4899', // pink
  '#06B6D4', // cyan
  '#64748b', // slate (for Unknown SDR)
];

// Drill-down Modal Component
function DealsModal({ isOpen, onClose, title, deals, formatCurrency }) {
  const [expandedDealId, setExpandedDealId] = useState(null);

  if (!isOpen) return null;

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const totalAmount = deals.reduce((sum, d) => sum + d.amount, 0);

  // Check if any deals are Closed Lost to show loss reason column
  const hasClosedLostDeals = deals.some(d => d.stage === 'Closed Lost');

  const toggleExpand = (dealId) => {
    setExpandedDealId(expandedDealId === dealId ? null : dealId);
  };

  const modalContent = (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(4px)',
        }}
      />

      {/* Modal */}
      <div
        style={{
          position: 'relative',
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e5e7eb',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          width: '100%',
          maxWidth: '1000px',
          maxHeight: '80vh',
          margin: '16px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '20px 24px',
            borderBottom: '1px solid #e5e7eb',
          }}
        >
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', margin: 0 }}>
              {title}
            </h2>
            <p style={{ fontSize: '14px', color: '#111827', marginTop: '4px' }}>
              {deals.length} deals • Total: {formatCurrency(totalAmount)}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              padding: '8px',
              backgroundColor: 'transparent',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              color: '#111827',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Table */}
        <div style={{ overflow: 'auto', flex: 1 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f9fafb' }}>
                <th style={{ padding: '12px 16px', textAlign: 'left', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Deal Name
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'right', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Amount
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'left', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  SDR
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'left', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Stage
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Close Date
                </th>
                {hasClosedLostDeals && (
                  <th style={{ padding: '12px 16px', textAlign: 'left', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                    Loss Reason
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {deals.map((deal, index) => (
                <>
                  <tr
                    key={deal.dealId || index}
                    style={{ borderBottom: '1px solid #f3f4f6' }}
                  >
                    <td style={{ padding: '12px 16px', color: '#111827' }}>
                      {deal.dealName}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: deal.stage === 'Closed Lost' ? '#dc2626' : '#059669', fontWeight: '500' }}>
                      {formatCurrency(deal.amount)}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#111827' }}>
                      {deal.sdrSource}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{
                        padding: '4px 8px',
                        fontSize: '12px',
                        borderRadius: '9999px',
                        backgroundColor: deal.stage === 'Closed Won' ? '#d1fae5' : deal.stage === 'Closed Lost' ? '#fee2e2' : '#fef3c7',
                        color: deal.stage === 'Closed Won' ? '#059669' : deal.stage === 'Closed Lost' ? '#dc2626' : '#d97706',
                      }}>
                        {deal.stage}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: '#111827' }}>
                      {formatDate(deal.closeDate)}
                    </td>
                    {hasClosedLostDeals && (
                      <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                        {deal.stage === 'Closed Lost' && deal.lossReason ? (
                          <button
                            onClick={() => toggleExpand(deal.dealId || index)}
                            style={{
                              padding: '4px 8px',
                              fontSize: '12px',
                              borderRadius: '6px',
                              backgroundColor: expandedDealId === (deal.dealId || index) ? '#fecaca' : '#fee2e2',
                              color: '#991b1b',
                              border: 'none',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <span>{expandedDealId === (deal.dealId || index) ? 'Hide' : 'View'}</span>
                            <svg
                              width="12"
                              height="12"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              style={{ transform: expandedDealId === (deal.dealId || index) ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                        ) : deal.stage === 'Closed Lost' ? (
                          <span style={{ color: '#111827', fontSize: '12px' }}>Not Specified</span>
                        ) : (
                          <span style={{ color: '#d1d5db' }}>-</span>
                        )}
                      </td>
                    )}
                  </tr>
                  {/* Expanded loss reason row */}
                  {hasClosedLostDeals && expandedDealId === (deal.dealId || index) && deal.lossReason && (
                    <tr key={`${deal.dealId || index}-expanded`}>
                      <td colSpan={6} style={{ padding: '0 16px 16px 16px', backgroundColor: '#fef2f2', borderBottom: '1px solid #fecaca' }}>
                        <div style={{ backgroundColor: '#ffffff', border: '1px solid #fecaca', borderRadius: '8px', padding: '12px 16px' }}>
                          <p style={{ fontSize: '12px', color: '#991b1b', fontWeight: '600', marginBottom: '8px' }}>
                            Loss Reason:
                          </p>
                          <p style={{ fontSize: '14px', color: '#111827', lineHeight: '1.5', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                            {deal.lossReason}
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

export function SdrPipelineByStage({ forceRefresh = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeFilter, setTimeFilter] = useState('all'); // 'all', 'currentMonth', or 'currentQuarter'
  const [viewMode, setViewMode] = useState('activePipe'); // 'totalPipe' or 'activePipe'
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalDeals, setModalDeals] = useState([]);

  const fetchData = useCallback(async (refresh = false) => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (timeFilter === 'currentMonth') params.set('fiscalMonth', 'true');
      if (timeFilter === 'currentQuarter') params.set('fiscalQuarter', 'true');
      if (viewMode === 'totalPipe') params.set('includeClosedStages', 'true');
      if (refresh) params.set('refresh', 'true');
      const queryString = params.toString();
      const url = queryString
        ? `${API_BASE}/api/sdr/pipeline-by-stage?${queryString}`
        : `${API_BASE}/api/sdr/pipeline-by-stage`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch');
      const result = await response.json();
      setData(result);
    } catch (err) {
      setError('Failed to load pipeline data');
      console.error('Error fetching pipeline by stage:', err);
    } finally {
      setLoading(false);
    }
  }, [timeFilter, viewMode]);

  useEffect(() => {
    fetchData(forceRefresh);
  }, [fetchData, forceRefresh]);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  // Handle click on stage bar
  const handleStageClick = (stageKey) => {
    const stage = data.stages.find(s => s.stageKey === stageKey);
    if (stage && stage.deals) {
      setModalTitle(`${stage.stageKey} Deals`);
      setModalDeals(stage.deals);
      setModalOpen(true);
    }
  };

  // Handle click on SDR in legend
  const handleSdrClick = (sdrName) => {
    const sdr = data.bySdr.find(s => s.name === sdrName);
    if (sdr && sdr.deals) {
      setModalTitle(`${sdrName} Deals`);
      setModalDeals(sdr.deals);
      setModalOpen(true);
    }
  };

  // Loading state
  if (loading && !data) {
    return (
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        border: '1px solid #e5e7eb',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px' }}>
          <div style={{ color: '#111827' }}>Loading pipeline data...</div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        border: '1px solid #e5e7eb',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      }}>
        <p style={{ color: '#ef4444', textAlign: 'center' }}>{error}</p>
      </div>
    );
  }

  // Empty state
  if (!data || data.stages.length === 0) {
    return (
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        border: '1px solid #e5e7eb',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      }}>
        <p style={{ color: '#111827', textAlign: 'center' }}>No active pipeline data available</p>
      </div>
    );
  }

  // Prepare chart data
  const stageChartData = data.stages.map((stage) => ({
    name: stage.stageKey,
    shortName: stage.stage,
    amount: stage.amount,
    count: stage.count,
  }));

  const sdrChartData = data.bySdr.map((sdr) => ({
    name: sdr.name,
    value: sdr.amount,
    count: sdr.count,
  }));

  // Custom tooltip for bar chart
  const StageTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const d = payload[0].payload;
      return (
        <div style={{
          backgroundColor: '#1f2937',
          border: '1px solid #374151',
          borderRadius: '8px',
          padding: '12px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
        }}>
          <p style={{ color: '#ffffff', fontWeight: '600', margin: 0 }}>{d.name}</p>
          <p style={{ color: '#10b981', fontWeight: '500', margin: '4px 0 0 0' }}>{formatCurrency(d.amount)}</p>
          <p style={{ color: '#111827', fontSize: '12px', margin: '4px 0 0 0' }}>{d.count} deals</p>
          <p style={{ color: '#60a5fa', fontSize: '12px', margin: '4px 0 0 0' }}>Click to view deals →</p>
        </div>
      );
    }
    return null;
  };

  // Custom tooltip for pie chart
  const SdrTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const d = payload[0].payload;
      const pct = ((d.value / data.totalPipeline) * 100).toFixed(1);
      return (
        <div style={{
          backgroundColor: '#1f2937',
          border: '1px solid #374151',
          borderRadius: '8px',
          padding: '12px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
        }}>
          <p style={{ color: '#ffffff', fontWeight: '600', margin: 0 }}>{d.name}</p>
          <p style={{ color: '#10b981', fontWeight: '500', margin: '4px 0 0 0' }}>{formatCurrency(d.value)}</p>
          <p style={{ color: '#111827', fontSize: '12px', margin: '4px 0 0 0' }}>{pct}% of total</p>
          <p style={{ color: '#60a5fa', fontSize: '12px', margin: '4px 0 0 0' }}>{d.count} deals - Click to view →</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{
      backgroundColor: '#ffffff',
      borderRadius: '12px',
      border: '1px solid #e5e7eb',
      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid #e5e7eb',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div>
          <h3 style={{
            fontSize: '12px',
            fontWeight: '600',
            color: '#111827',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            margin: 0,
          }}>
            SDR-Sourced Total Pipeline
          </h3>
          <p style={{ fontSize: '12px', color: '#111827', marginTop: '4px' }}>
            {data.total} deals • {formatCurrency(data.totalPipeline)} • Click to drill down
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {/* View Mode Toggle */}
          <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #d1d5db' }}>
            <button
              onClick={() => setViewMode('totalPipe')}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: '500',
                border: 'none',
                cursor: 'pointer',
                backgroundColor: viewMode === 'totalPipe' ? '#3b82f6' : '#ffffff',
                color: viewMode === 'totalPipe' ? '#ffffff' : '#374151',
                transition: 'all 0.2s',
              }}
            >
              Total Pipe
            </button>
            <button
              onClick={() => setViewMode('activePipe')}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: '500',
                border: 'none',
                cursor: 'pointer',
                backgroundColor: viewMode === 'activePipe' ? '#3b82f6' : '#ffffff',
                color: viewMode === 'activePipe' ? '#ffffff' : '#374151',
                transition: 'all 0.2s',
              }}
            >
              Active Pipe
            </button>
          </div>
          {/* Time Filter Toggle */}
          <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #d1d5db' }}>
            <button
              onClick={() => setTimeFilter('all')}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: '500',
                border: 'none',
                cursor: 'pointer',
                backgroundColor: timeFilter === 'all' ? '#059669' : '#ffffff',
                color: timeFilter === 'all' ? '#ffffff' : '#374151',
                transition: 'all 0.2s',
              }}
            >
              All Time
            </button>
            <button
              onClick={() => setTimeFilter('currentMonth')}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: '500',
                border: 'none',
                cursor: 'pointer',
                backgroundColor: timeFilter === 'currentMonth' ? '#059669' : '#ffffff',
                color: timeFilter === 'currentMonth' ? '#ffffff' : '#374151',
                transition: 'all 0.2s',
              }}
            >
              Current Month
            </button>
            <button
              onClick={() => setTimeFilter('currentQuarter')}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: '500',
                border: 'none',
                cursor: 'pointer',
                backgroundColor: timeFilter === 'currentQuarter' ? '#059669' : '#ffffff',
                color: timeFilter === 'currentQuarter' ? '#ffffff' : '#374151',
                transition: 'all 0.2s',
              }}
            >
              Current Qtr
            </button>
          </div>
          {/* Refresh Button */}
          <button
            onClick={fetchData}
            disabled={loading}
            style={{
              padding: '6px 10px',
              fontSize: '12px',
              fontWeight: '500',
              backgroundColor: loading ? '#e5e7eb' : '#f3f4f6',
              color: loading ? '#9ca3af' : '#374151',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.2s',
            }}
            title="Refresh data"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }}
            >
              <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
              <path d="M21 3v5h-5" />
            </svg>
          </button>
        </div>
      </div>

      {/* Data Source Note */}
      <div style={{
        padding: '10px 20px',
        backgroundColor: '#eff6ff',
        borderBottom: '1px solid #dbeafe',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
      }}>
        <svg width="16" height="16" fill="none" stroke="#3b82f6" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span style={{ fontSize: '12px', color: '#1e40af' }}>
          Shows deals associated with contacts who have <strong>Sales Accepted = Yes</strong>
        </span>
      </div>

      {/* Total Pipeline Summary */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid #e5e7eb',
        backgroundColor: '#f9fafb',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <span style={{ color: '#111827', fontWeight: '500' }}>
          {viewMode === 'totalPipe' ? 'Total Pipeline (All Stages)' : 'Active Pipeline'}
        </span>
        <span style={{ fontSize: '24px', fontWeight: '700', color: '#059669' }}>
          {formatCurrency(data.totalPipeline)}
        </span>
      </div>

      {/* Pipeline by Stage - Horizontal Bar Chart */}
      <div style={{ padding: '20px' }}>
        <h4 style={{
          fontSize: '14px',
          fontWeight: '600',
          color: '#111827',
          marginBottom: '16px',
        }}>
          Pipeline by Stage
        </h4>
        <div style={{ height: 220 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={stageChartData}
              layout="vertical"
              margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
              style={{ cursor: 'pointer' }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={formatCurrency}
                tick={{ fill: '#111827', fontSize: 11 }}
                axisLine={{ stroke: '#d1d5db' }}
              />
              <YAxis
                type="category"
                dataKey="shortName"
                tick={{ fill: '#111827', fontSize: 12 }}
                axisLine={{ stroke: '#d1d5db' }}
                tickLine={false}
                width={140}
              />
              <Tooltip content={<StageTooltip />} cursor={{ fill: 'rgba(0, 0, 0, 0.04)' }} />
              <Bar
                dataKey="amount"
                radius={[0, 4, 4, 0]}
                onClick={(data) => {
                  if (data && data.name) {
                    handleStageClick(data.name);
                  }
                }}
              >
                {stageChartData.map((entry, index) => (
                  <Cell
                    key={entry.name}
                    fill={STAGE_COLORS[entry.name] || DEFAULT_STAGE_COLORS[index % DEFAULT_STAGE_COLORS.length]}
                    style={{ cursor: 'pointer' }}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Divider */}
      <div style={{ borderTop: '1px solid #e5e7eb' }} />

      {/* Pipeline by SDR - Donut Chart with Legend */}
      <div style={{ padding: '20px' }}>
        <h4 style={{
          fontSize: '14px',
          fontWeight: '600',
          color: '#111827',
          marginBottom: '16px',
        }}>
          Pipeline by SDR
        </h4>
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          {/* Donut Chart */}
          <div style={{ width: '280px', height: '280px', flexShrink: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sdrChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={120}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                  onClick={(entry) => handleSdrClick(entry.name)}
                  style={{ cursor: 'pointer' }}
                >
                  {sdrChartData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={entry.name === 'Unknown SDR' ? '#94a3b8' : SDR_COLORS[index % SDR_COLORS.length]}
                      style={{ cursor: 'pointer' }}
                    />
                  ))}
                </Pie>
                <Tooltip content={<SdrTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {/* Legend */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {sdrChartData.map((entry, index) => {
              const pct = ((entry.value / data.totalPipeline) * 100).toFixed(0);
              const color = entry.name === 'Unknown SDR' ? '#94a3b8' : SDR_COLORS[index % SDR_COLORS.length];
              return (
                <div
                  key={entry.name}
                  onClick={() => handleSdrClick(entry.name)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '14px',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    margin: '0 -8px',
                    cursor: 'pointer',
                    transition: 'background-color 0.15s',
                  }}
                  onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                  onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      backgroundColor: color,
                    }} />
                    <span style={{ color: '#111827' }}>{entry.name}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: '#3b82f6', fontSize: '12px' }}>{entry.count} deals</span>
                    <span style={{ color: '#059669', fontWeight: '500' }}>{formatCurrency(entry.value)}</span>
                    <span style={{ color: '#111827', fontSize: '12px', minWidth: '32px', textAlign: 'right' }}>{pct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer */}
      {data.lastUpdated && (
        <div style={{
          padding: '12px 20px',
          borderTop: '1px solid #e5e7eb',
          backgroundColor: '#f9fafb',
        }}>
          <p style={{ fontSize: '11px', color: '#111827', textAlign: 'right', margin: 0 }}>
            Updated: {new Date(data.lastUpdated).toLocaleString()}
          </p>
        </div>
      )}

      {/* Drill-down Modal */}
      <DealsModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        deals={modalDeals}
        formatCurrency={formatCurrency}
      />
    </div>
  );
}
