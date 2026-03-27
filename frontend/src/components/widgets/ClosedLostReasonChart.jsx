/**
 * Closed Lost Reason Analytics Widget
 * Horizontal bar chart showing loss reasons by value
 * Includes drill-down to see deal details and full loss reason text
 * Supports filtering by segment (Enterprise/Velocity/Both)
 * Segment is auto-populated by HubSpot workflow based on employee count
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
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
} from 'recharts';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Color palette for loss reasons
const REASON_COLORS = {
  'Unresponsive': '#6B7280',
  'Lost to Competition': '#EF4444',
  'Stayed with Status Quo': '#F59E0B',
  'Product Does Not Meet Requirements': '#8B5CF6',
  'Poor Technical Fit': '#EC4899',
  'Lack of Internal Consensus': '#14B8A6',
  'Lost Due to Pricing': '#F97316',
  'Timing (Other Priorities)': '#6366F1',
  'Security Concerns': '#DC2626',
  'Poor Sales Qualification': '#84CC16',
  'Lost Champion': '#A855F7',
  'Change In Management': '#0EA5E9',
  'Lack of Budget': '#FBBF24',
  'Other': '#9CA3AF',
  'Not Specified': '#4B5563',
};

const DEFAULT_COLOR = '#64748B';

// Format currency
const formatCurrency = (value) => {
  if (value >= 1000000) {
    return `$${(value / 1000000).toFixed(1)}M`;
  }
  if (value >= 1000) {
    return `$${(value / 1000).toFixed(0)}K`;
  }
  return `$${value.toLocaleString()}`;
};

// Deal Details Modal for drill-down
function DealsModal({ isOpen, onClose, title, deals, totalValue }) {
  const [expandedDeal, setExpandedDeal] = useState(null);

  if (!isOpen) return null;

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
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
          maxWidth: '900px',
          maxHeight: '85vh',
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
            backgroundColor: '#fef2f2',
          }}
        >
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#991b1b', margin: 0 }}>
              {title}
            </h2>
            <p style={{ fontSize: '14px', color: '#dc2626', marginTop: '4px' }}>
              {deals.length} deals totaling {formatCurrency(totalValue)}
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
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Pipeline
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'right', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Amount
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Close Date
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb', width: '60px' }}>
                  Details
                </th>
              </tr>
            </thead>
            <tbody>
              {deals.map((deal, index) => (
                <>
                  <tr
                    key={deal.dealId}
                    style={{
                      borderBottom: expandedDeal === deal.dealId ? 'none' : '1px solid #f3f4f6',
                      backgroundColor: expandedDeal === deal.dealId ? '#fef2f2' : 'transparent'
                    }}
                  >
                    <td style={{ padding: '12px 16px', color: '#111827', fontWeight: '500' }}>
                      {deal.dealName}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <span style={{
                        padding: '4px 8px',
                        fontSize: '12px',
                        borderRadius: '9999px',
                        backgroundColor: deal.pipeline === 'Enterprise' ? '#dbeafe' : '#fae8ff',
                        color: deal.pipeline === 'Enterprise' ? '#1d4ed8' : '#a21caf',
                      }}>
                        {deal.pipeline}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: '#059669', fontWeight: '600' }}>
                      {formatCurrency(deal.amount)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: '#111827' }}>
                      {formatDate(deal.closeDate)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      {deal.lossDetails ? (
                        <button
                          onClick={() => setExpandedDeal(expandedDeal === deal.dealId ? null : deal.dealId)}
                          style={{
                            padding: '4px 8px',
                            backgroundColor: expandedDeal === deal.dealId ? '#dc2626' : '#f3f4f6',
                            color: expandedDeal === deal.dealId ? '#ffffff' : '#111827',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px',
                          }}
                        >
                          {expandedDeal === deal.dealId ? 'Hide' : 'View'}
                        </button>
                      ) : (
                        <span style={{ color: '#111827', fontSize: '12px' }}>-</span>
                      )}
                    </td>
                  </tr>
                  {expandedDeal === deal.dealId && deal.lossDetails && (
                    <tr key={`${deal.dealId}-details`}>
                      <td colSpan={5} style={{
                        padding: '0 16px 16px 16px',
                        backgroundColor: '#fef2f2',
                        borderBottom: '1px solid #fecaca'
                      }}>
                        <div style={{
                          backgroundColor: '#ffffff',
                          border: '1px solid #fecaca',
                          borderRadius: '8px',
                          padding: '12px 16px',
                        }}>
                          <p style={{ fontSize: '12px', color: '#991b1b', fontWeight: '600', marginBottom: '8px' }}>
                            Loss Details:
                          </p>
                          <p style={{ fontSize: '14px', color: '#111827', lineHeight: '1.5', whiteSpace: 'pre-wrap' }}>
                            {deal.lossDetails}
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

// Segment filter options (segment is auto-populated based on employee count)
const SEGMENT_FILTERS = [
  { value: 'both', label: 'Both' },
  { value: 'enterprise', label: 'Enterprise' },
  { value: 'velocity', label: 'Velocity' },
];

export function ClosedLostReasonChart({ forceRefresh = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalDeals, setModalDeals] = useState([]);
  const [modalTotalValue, setModalTotalValue] = useState(0);
  const [segmentFilter, setSegmentFilter] = useState('enterprise');

  const fetchData = useCallback(async (refresh = false) => {
    try {
      setLoading(true);
      setError(null);
      const refreshParam = refresh ? '&refresh=true' : '';
      const response = await fetch(`${API_BASE}/api/sdr/closed-lost-analytics?segment=${segmentFilter}${refreshParam}`);
      if (!response.ok) throw new Error('Failed to fetch data');
      const result = await response.json();
      setData(result);
    } catch (err) {
      console.error('Error fetching closed lost analytics:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [segmentFilter]);

  useEffect(() => {
    fetchData(forceRefresh);
  }, [fetchData, forceRefresh]);

  const chartData = useMemo(() => {
    if (!data?.reasons) return [];
    return data.reasons.map((r) => ({
      name: r.reason,
      value: r.amount,
      count: r.count,
      percentage: r.percentage,
      valuePercentage: r.valuePercentage,
      deals: r.deals,
      color: REASON_COLORS[r.reason] || DEFAULT_COLOR,
    }));
  }, [data]);

  const handleBarClick = (entry) => {
    if (!entry || !entry.deals) return;
    setModalTitle(`Lost: ${entry.name}`);
    setModalDeals(entry.deals);
    setModalTotalValue(entry.value);
    setModalOpen(true);
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const d = payload[0].payload;
      return (
        <div style={{
          backgroundColor: '#1e293b',
          border: '1px solid #475569',
          borderRadius: '8px',
          padding: '12px',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)',
        }}>
          <p style={{ color: '#ffffff', fontWeight: '500', marginBottom: '4px' }}>{d.name}</p>
          <p style={{ color: '#f87171', fontSize: '14px' }}>{formatCurrency(d.value)} ({d.valuePercentage}% of value)</p>
          <p style={{ color: '#e2e8f0', fontSize: '14px' }}>{d.count} deals ({d.percentage}% of deals)</p>
          <p style={{ color: '#cbd5e1', fontSize: '12px', marginTop: '4px' }}>Click to view deals</p>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500 mx-auto"></div>
        <p style={{ marginTop: '16px', color: '#6b7280' }}>Loading loss reason data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <p style={{ color: '#dc2626' }}>Error: {error}</p>
      </div>
    );
  }

  if (!chartData.length) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <p style={{ color: '#6b7280' }}>No closed lost data available</p>
      </div>
    );
  }

  const getSegmentLabel = () => {
    const filter = SEGMENT_FILTERS.find(f => f.value === segmentFilter);
    return filter ? filter.label : 'Both';
  };

  return (
    <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', margin: 0 }}>Closed Lost by Reason</h3>
          <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px' }}>
            {data.total} deals | {formatCurrency(data.totalValue)} total value
            {segmentFilter !== 'both' && (
              <span style={{ marginLeft: '8px', fontSize: '12px', color: '#9ca3af' }}>
                ({getSegmentLabel()} only)
              </span>
            )}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #d1d5db' }}>
            {SEGMENT_FILTERS.map((filter) => (
              <button
                key={filter.value}
                onClick={() => setSegmentFilter(filter.value)}
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: '500',
                  backgroundColor: segmentFilter === filter.value ? '#3b82f6' : '#ffffff',
                  color: segmentFilter === filter.value ? '#ffffff' : '#374151',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
              >
                {filter.label}
              </button>
            ))}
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

      <div style={{ height: Math.max(300, chartData.length * 40), backgroundColor: '#ffffff', borderRadius: '8px', padding: '8px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: '#111827', fontSize: 11 }}
              axisLine={{ stroke: '#d1d5db' }}
              tickFormatter={(value) => formatCurrency(value)}
            />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fill: '#111827', fontSize: 11 }}
              axisLine={{ stroke: '#d1d5db' }}
              width={180}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar
              dataKey="value"
              radius={[0, 4, 4, 0]}
              onClick={(data) => handleBarClick(data)}
              style={{ cursor: 'pointer' }}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} style={{ cursor: 'pointer' }} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Top Reasons Summary */}
      <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
        {chartData.slice(0, 3).map((r, i) => (
          <div
            key={r.name}
            style={{
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '8px',
              padding: '12px',
              cursor: 'pointer',
              transition: 'background-color 0.2s',
            }}
            onClick={() => handleBarClick(r)}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#fee2e2'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#fef2f2'}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: r.color }} />
              <span style={{ color: '#6b7280', fontSize: '12px' }}>#{i + 1}</span>
            </div>
            <p style={{ color: '#111827', fontSize: '14px', fontWeight: '500', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</p>
            <p style={{ color: '#dc2626', fontSize: '14px' }}>{formatCurrency(r.value)}</p>
            <p style={{ color: '#6b7280', fontSize: '12px' }}>{r.count} deals</p>
          </div>
        ))}
      </div>

      {/* Drill-down Modal */}
      <DealsModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        deals={modalDeals}
        totalValue={modalTotalValue}
      />
    </div>
  );
}
