/**
 * Deals By Source Chart Widget
 * Pie chart showing all sales-assisted deals by deal source
 * Includes drill-down to see deal details
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Color palette for deal sources
const SOURCE_COLORS = {
  'Marketing Sourced': '#3B82F6',    // blue
  'Sales Sourced': '#10B981',         // emerald
  'Product Sourced': '#8B5CF6',       // purple
  'SDR Sourced': '#F59E0B',           // amber
  'Partner Sourced': '#EC4899',       // pink
  'Product Advocate Sourced': '#14B8A6', // teal
  'Other': '#6B7280',                 // gray
  'Not Specified': '#9CA3AF',         // slate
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
          maxWidth: '1100px',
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
            backgroundColor: '#eff6ff',
          }}
        >
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#1e40af', margin: 0 }}>
              {title}
            </h2>
            <p style={{ fontSize: '14px', color: '#3b82f6', marginTop: '4px' }}>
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
                  Segment
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Stage
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'right', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Amount
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Close Date
                </th>
                {hasClosedLostDeals && (
                  <>
                    <th style={{ padding: '12px 16px', textAlign: 'left', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                      Loss Reason
                    </th>
                    <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb', width: '60px' }}>
                      Details
                    </th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {deals.map((deal) => (
                <>
                  <tr
                    key={deal.dealId}
                    style={{ borderBottom: '1px solid #f3f4f6' }}
                  >
                    <td style={{ padding: '12px 16px', color: '#111827', fontWeight: '500' }}>
                      {deal.dealName}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <span style={{
                        padding: '4px 8px',
                        fontSize: '12px',
                        borderRadius: '9999px',
                        backgroundColor: deal.segment === 'Enterprise' ? '#dbeafe' : deal.segment === 'Velocity' ? '#fae8ff' : '#f1f5f9',
                        color: deal.segment === 'Enterprise' ? '#1d4ed8' : deal.segment === 'Velocity' ? '#a21caf' : '#64748b',
                      }}>
                        {deal.segment || 'Blank'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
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
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: deal.stage === 'Closed Lost' ? '#dc2626' : '#059669', fontWeight: '600' }}>
                      {formatCurrency(deal.amount)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: '#111827' }}>
                      {formatDate(deal.closeDate)}
                    </td>
                    {hasClosedLostDeals && (
                      <>
                        <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                          {deal.stage === 'Closed Lost' ? (
                            <span style={{
                              padding: '4px 8px',
                              fontSize: '12px',
                              borderRadius: '6px',
                              backgroundColor: '#fee2e2',
                              color: '#991b1b',
                            }}>
                              {deal.lossReason || 'Not Specified'}
                            </span>
                          ) : (
                            <span style={{ color: '#d1d5db' }}>—</span>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                          {deal.stage === 'Closed Lost' && deal.lossDetails ? (
                            <button
                              onClick={() => toggleExpand(deal.dealId)}
                              style={{
                                padding: '4px 8px',
                                fontSize: '12px',
                                borderRadius: '4px',
                                backgroundColor: expandedDealId === deal.dealId ? '#dc2626' : '#f3f4f6',
                                color: expandedDealId === deal.dealId ? '#ffffff' : '#111827',
                                border: 'none',
                                cursor: 'pointer',
                              }}
                            >
                              {expandedDealId === deal.dealId ? 'Hide' : 'View'}
                            </button>
                          ) : (
                            <span style={{ color: '#9ca3af', fontSize: '12px' }}>—</span>
                          )}
                        </td>
                      </>
                    )}
                  </tr>
                  {/* Expanded loss details row */}
                  {hasClosedLostDeals && expandedDealId === deal.dealId && deal.lossDetails && (
                    <tr key={`${deal.dealId}-expanded`}>
                      <td colSpan={7} style={{ padding: '0 16px 16px 16px', backgroundColor: '#fef2f2', borderBottom: '1px solid #fecaca' }}>
                        <div style={{ backgroundColor: '#ffffff', border: '1px solid #fecaca', borderRadius: '8px', padding: '12px 16px' }}>
                          <p style={{ fontSize: '12px', color: '#991b1b', fontWeight: '600', marginBottom: '8px' }}>
                            Loss Details:
                          </p>
                          <p style={{ fontSize: '14px', color: '#111827', lineHeight: '1.5', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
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
  { value: 'enterprise', label: 'Enterprise' },
  { value: 'velocity', label: 'Velocity' },
  { value: 'blank', label: 'Blank' },
  { value: 'all', label: 'All' },
];

// Deal status filter options
const DEAL_STATUS_FILTERS = [
  { value: 'active', label: 'Active Deals' },
  { value: 'all', label: 'All Deals' },
];

export function DealsBySourceChart({ forceRefresh = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalDeals, setModalDeals] = useState([]);
  const [modalTotalValue, setModalTotalValue] = useState(0);
  const [segmentFilter, setSegmentFilter] = useState('enterprise');
  const [dealStatusFilter, setDealStatusFilter] = useState('active');

  const fetchData = useCallback(async (refresh = false) => {
    try {
      setLoading(true);
      setError(null);
      const refreshParam = refresh ? '&refresh=true' : '';
      const response = await fetch(`${API_BASE}/api/enterprise/deals-by-source?segment=${segmentFilter}${refreshParam}`);
      if (!response.ok) throw new Error('Failed to fetch data');
      const result = await response.json();
      setData(result);
    } catch (err) {
      console.error('Error fetching deals by source:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [segmentFilter]);

  useEffect(() => {
    fetchData(forceRefresh);
  }, [fetchData, forceRefresh]);

  const chartData = useMemo(() => {
    if (!data?.sources) return [];

    // Filter out Closed Lost deals if active filter is selected
    const isActive = dealStatusFilter === 'active';

    // Process each source and filter deals if needed
    const processedSources = data.sources.map((s) => {
      const filteredDeals = isActive
        ? s.deals.filter(d => d.stage !== 'Closed Lost')
        : s.deals;

      const filteredAmount = filteredDeals.reduce((sum, d) => sum + d.amount, 0);
      const filteredCount = filteredDeals.length;

      return {
        source: s.source,
        amount: filteredAmount,
        count: filteredCount,
        deals: filteredDeals,
      };
    }).filter(s => s.count > 0); // Remove sources with no deals after filtering

    // Recalculate totals and percentages
    const totalDeals = processedSources.reduce((sum, s) => sum + s.count, 0);
    const totalValue = processedSources.reduce((sum, s) => sum + s.amount, 0);

    return processedSources.map((s) => ({
      name: s.source,
      value: s.amount,
      count: s.count,
      percentage: totalDeals > 0 ? ((s.count / totalDeals) * 100).toFixed(1) : '0.0',
      valuePercentage: totalValue > 0 ? ((s.amount / totalValue) * 100).toFixed(1) : '0.0',
      deals: s.deals,
      color: SOURCE_COLORS[s.source] || DEFAULT_COLOR,
    }));
  }, [data, dealStatusFilter]);

  // Compute filtered totals for display
  const filteredTotals = useMemo(() => {
    const totalDeals = chartData.reduce((sum, s) => sum + s.count, 0);
    const totalValue = chartData.reduce((sum, s) => sum + s.value, 0);
    return { totalDeals, totalValue };
  }, [chartData]);

  const handlePieClick = (entry) => {
    if (!entry || !entry.deals) return;
    setModalTitle(`${entry.name} Deals`);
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
          <p style={{ color: '#60a5fa', fontSize: '14px' }}>{formatCurrency(d.value)} ({d.valuePercentage}% of value)</p>
          <p style={{ color: '#e2e8f0', fontSize: '14px' }}>{d.count} deals ({d.percentage}% of deals)</p>
          <p style={{ color: '#cbd5e1', fontSize: '12px', marginTop: '4px' }}>Click to view deals</p>
        </div>
      );
    }
    return null;
  };

  const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    if (percent < 0.05) return null; // Don't show label for slices < 5%

    return (
      <text
        x={x}
        y={y}
        fill="#ffffff"
        textAnchor="middle"
        dominantBaseline="central"
        style={{ fontSize: '12px', fontWeight: '500', textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  if (loading) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500 mx-auto"></div>
        <p style={{ marginTop: '16px', color: '#6b7280' }}>Loading deals by source...</p>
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
        <p style={{ color: '#6b7280', marginBottom: '16px' }}>No deal data available</p>
        <button
          onClick={fetchData}
          style={{
            padding: '8px 16px',
            fontSize: '14px',
            fontWeight: '500',
            backgroundColor: '#3b82f6',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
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
          >
            <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
            <path d="M21 3v5h-5" />
          </svg>
          Refresh
        </button>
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
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', margin: 0 }}>Deals by Source</h3>
          <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px' }}>
            {filteredTotals.totalDeals} deals | {formatCurrency(filteredTotals.totalValue)} total value
            {segmentFilter !== 'both' && (
              <span style={{ marginLeft: '8px', fontSize: '12px', color: '#9ca3af' }}>
                ({getSegmentLabel()} segment only)
              </span>
            )}
            {dealStatusFilter === 'active' && (
              <span style={{ marginLeft: '8px', fontSize: '12px', color: '#9ca3af' }}>
                (excludes Closed Lost)
              </span>
            )}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Deal Status Filter */}
          <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #d1d5db' }}>
            {DEAL_STATUS_FILTERS.map((filter) => (
              <button
                key={filter.value}
                onClick={() => setDealStatusFilter(filter.value)}
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: '500',
                  backgroundColor: dealStatusFilter === filter.value ? '#10b981' : '#ffffff',
                  color: dealStatusFilter === filter.value ? '#ffffff' : '#374151',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
              >
                {filter.label}
              </button>
            ))}
          </div>
          {/* Segment Filter */}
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

      <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
        {/* Pie Chart */}
        <div style={{ width: '320px', height: '320px', flexShrink: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={140}
                paddingAngle={2}
                dataKey="value"
                stroke="none"
                onClick={(data) => handlePieClick(data)}
                style={{ cursor: 'pointer' }}
                labelLine={false}
                label={renderCustomLabel}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} style={{ cursor: 'pointer' }} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Source Legend/Details */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {chartData.map((s) => (
            <div
              key={s.name}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                borderRadius: '6px',
                cursor: 'pointer',
                transition: 'background-color 0.2s',
              }}
              onClick={() => handlePieClick(s)}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: s.color }} />
                <span style={{ color: '#111827', fontSize: '14px', fontWeight: '500' }}>{s.name}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <span style={{ color: '#6b7280', fontSize: '13px' }}>{s.count} deals</span>
                <span style={{ color: '#059669', fontSize: '14px', fontWeight: '600', minWidth: '80px', textAlign: 'right' }}>{formatCurrency(s.value)}</span>
                <span style={{ color: '#111827', fontSize: '12px', minWidth: '40px', textAlign: 'right' }}>{s.valuePercentage}%</span>
              </div>
            </div>
          ))}
        </div>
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
