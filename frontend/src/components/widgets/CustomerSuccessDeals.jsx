/**
 * Customer Success Deals Widget
 * Shows deals from the Customer Success pipeline (renewals/expansions)
 * Filtered by pipeline ID, NOT by segment
 * Separate from the segment-based new deal widgets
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

// Color palette for Customer Success stages
const CS_STAGE_COLORS = {
  'Pending Renewal': '#60A5FA',   // blue-400
  'Negotiation': '#FBBF24',       // amber-400
  'Closed Won': '#22C55E',        // green-500
  'Closed Lost': '#EF4444',       // red-500
};

const DEFAULT_COLOR = '#64748B';

// Stage filter options
const STAGE_FILTERS = [
  { value: 'all', label: 'All Stages' },
  { value: 'closedWon', label: 'Closed Won' },
  { value: 'closedLost', label: 'Closed Lost' },
  { value: 'active', label: 'Active Pipeline' },
];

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
function DealsModal({ isOpen, onClose, title, deals, totalValue, showLossReason }) {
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
            backgroundColor: showLossReason ? '#fef2f2' : '#f0fdf4',
          }}
        >
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: '600', color: showLossReason ? '#991b1b' : '#166534', margin: 0 }}>
              {title}
            </h2>
            <p style={{ fontSize: '14px', color: showLossReason ? '#dc2626' : '#22c55e', marginTop: '4px' }}>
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
                  Owner
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Source
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'right', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Amount
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Close Date
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'left', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb', minWidth: '150px' }}>
                  Loss Reason
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb', width: '60px' }}>
                  Details
                </th>
              </tr>
            </thead>
            <tbody>
              {deals.map((deal) => (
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
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontSize: '12px' }}>
                      {deal.owner || 'Unassigned'}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontSize: '12px' }}>
                      {deal.source || 'Not Specified'}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: showLossReason ? '#dc2626' : '#059669', fontWeight: '600' }}>
                      {formatCurrency(deal.amount)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: '#111827' }}>
                      {formatDate(deal.closeDate)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'left', color: deal.lossReason ? '#dc2626' : '#9ca3af', fontSize: '12px' }}>
                      {deal.lossReason || '—'}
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
                        <span style={{ color: '#9ca3af', fontSize: '12px' }}>—</span>
                      )}
                    </td>
                  </tr>
                  {expandedDeal === deal.dealId && deal.lossDetails && (
                    <tr key={`${deal.dealId}-details`}>
                      <td colSpan={7} style={{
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

export function CustomerSuccessDeals({ forceRefresh = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalDeals, setModalDeals] = useState([]);
  const [modalTotalValue, setModalTotalValue] = useState(0);
  const [showLossReason, setShowLossReason] = useState(false);
  const [stageFilter, setStageFilter] = useState('all');

  // Fetch Customer Success deals
  const fetchData = useCallback(async (refresh = false) => {
    try {
      setLoading(true);
      setError(null);
      const refreshParam = refresh ? '?refresh=true' : '';
      const response = await fetch(`${API_BASE}/api/enterprise/customer-success-deals${refreshParam}`);

      if (!response.ok) {
        throw new Error('Failed to fetch data');
      }

      const result = await response.json();
      setData(result);
    } catch (err) {
      console.error('Error fetching customer success deals:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(forceRefresh);
  }, [fetchData, forceRefresh]);

  // Process chart data
  const chartData = useMemo(() => {
    if (!data?.stages) return [];

    let filteredStages = [...data.stages];

    // Apply stage filter
    if (stageFilter === 'closedWon') {
      filteredStages = filteredStages.filter(s => s.stage === 'Closed Won');
    } else if (stageFilter === 'closedLost') {
      filteredStages = filteredStages.filter(s => s.stage === 'Closed Lost');
    } else if (stageFilter === 'active') {
      filteredStages = filteredStages.filter(s => s.stage !== 'Closed Won' && s.stage !== 'Closed Lost');
    }

    // Recalculate percentages based on filtered data
    const totalValue = filteredStages.reduce((sum, s) => sum + s.amount, 0);
    const totalCount = filteredStages.reduce((sum, s) => sum + s.count, 0);

    return filteredStages.map((s) => ({
      name: s.stage,
      value: s.amount,
      count: s.count,
      percentage: totalCount > 0 ? ((s.count / totalCount) * 100).toFixed(1) : '0.0',
      valuePercentage: totalValue > 0 ? ((s.amount / totalValue) * 100).toFixed(1) : '0.0',
      deals: s.deals,
      color: CS_STAGE_COLORS[s.stage] || DEFAULT_COLOR,
    }));
  }, [data, stageFilter]);

  const handleBarClick = (entry) => {
    if (!entry || !entry.deals) return;
    const isClosedLost = entry.name === 'Closed Lost';
    setModalTitle(`Customer Success - ${entry.name}`);
    setModalDeals(entry.deals);
    setModalTotalValue(entry.value);
    setShowLossReason(isClosedLost);
    setModalOpen(true);
  };

  const handleSummaryCardClick = (filterType) => {
    setStageFilter(stageFilter === filterType ? 'all' : filterType);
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
          <p style={{ color: '#34d399', fontSize: '14px' }}>{formatCurrency(d.value)} ({d.valuePercentage}% of value)</p>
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
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500 mx-auto"></div>
        <p style={{ marginTop: '16px', color: '#6b7280' }}>Loading customer success deals...</p>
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

  if (!data || data.total === 0) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <p style={{ color: '#6b7280' }}>No customer success deals found</p>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px' }}>🔄</span>
            Customer Success Pipeline
          </h3>
          <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px' }}>
            Renewals & Expansions | {data.total} deals | {formatCurrency(data.totalValue)} total value
          </p>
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

      {/* Summary Cards - Clickable to filter chart */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '16px' }}>
        <div
          style={{
            borderRadius: '8px',
            padding: '12px',
            cursor: 'pointer',
            transition: 'all 0.2s',
            backgroundColor: stageFilter === 'closedWon' ? '#d1fae5' : '#f0fdf4',
            border: stageFilter === 'closedWon' ? '2px solid #10b981' : '1px solid #a7f3d0',
          }}
          onClick={() => handleSummaryCardClick('closedWon')}
        >
          <p style={{ color: '#059669', fontSize: '12px', fontWeight: '500' }}>
            Closed Won {stageFilter === 'closedWon' && '(filtered)'}
          </p>
          <p style={{ color: '#111827', fontSize: '18px', fontWeight: '600' }}>{formatCurrency(data.summary?.closedWon?.value || 0)}</p>
          <p style={{ color: '#10b981', fontSize: '12px' }}>{data.summary?.closedWon?.count || 0} renewals</p>
        </div>
        <div
          style={{
            borderRadius: '8px',
            padding: '12px',
            cursor: 'pointer',
            transition: 'all 0.2s',
            backgroundColor: stageFilter === 'closedLost' ? '#fee2e2' : '#fef2f2',
            border: stageFilter === 'closedLost' ? '2px solid #ef4444' : '1px solid #fecaca',
          }}
          onClick={() => handleSummaryCardClick('closedLost')}
        >
          <p style={{ color: '#dc2626', fontSize: '12px', fontWeight: '500' }}>
            Closed Lost {stageFilter === 'closedLost' && '(filtered)'}
          </p>
          <p style={{ color: '#111827', fontSize: '18px', fontWeight: '600' }}>{formatCurrency(data.summary?.closedLost?.value || 0)}</p>
          <p style={{ color: '#ef4444', fontSize: '12px' }}>{data.summary?.closedLost?.count || 0} churned</p>
        </div>
        <div
          style={{
            borderRadius: '8px',
            padding: '12px',
            cursor: 'pointer',
            transition: 'all 0.2s',
            backgroundColor: stageFilter === 'active' ? '#cffafe' : '#ecfeff',
            border: stageFilter === 'active' ? '2px solid #06b6d4' : '1px solid #a5f3fc',
          }}
          onClick={() => handleSummaryCardClick('active')}
        >
          <p style={{ color: '#0891b2', fontSize: '12px', fontWeight: '500' }}>
            Active Pipeline {stageFilter === 'active' && '(filtered)'}
          </p>
          <p style={{ color: '#111827', fontSize: '18px', fontWeight: '600' }}>{formatCurrency(data.summary?.active?.value || 0)}</p>
          <p style={{ color: '#06b6d4', fontSize: '12px' }}>{data.summary?.active?.count || 0} pending</p>
        </div>
      </div>

      {/* Clear filter button when filtered */}
      {stageFilter !== 'all' && (
        <div style={{ marginBottom: '12px' }}>
          <button
            onClick={() => setStageFilter('all')}
            style={{
              padding: '4px 10px',
              fontSize: '11px',
              backgroundColor: '#f3f4f6',
              color: '#374151',
              border: '1px solid #d1d5db',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            Clear filter - Show all stages
          </button>
        </div>
      )}

      {/* Bar Chart */}
      {chartData.length > 0 ? (
        <div style={{
          backgroundColor: '#ecfeff',
          borderRadius: '8px',
          padding: '16px',
          border: '1px solid #a5f3fc20',
        }}>
          <div style={{ height: Math.max(150, chartData.length * 50) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: '#111827', fontSize: 10 }}
                  axisLine={{ stroke: '#d1d5db' }}
                  tickFormatter={(value) => formatCurrency(value)}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fill: '#111827', fontSize: 11 }}
                  axisLine={{ stroke: '#d1d5db' }}
                  width={120}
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
        </div>
      ) : (
        <div style={{
          backgroundColor: '#ecfeff',
          borderRadius: '8px',
          padding: '24px',
          textAlign: 'center',
        }}>
          <p style={{ color: '#6b7280' }}>No deals match the current filter</p>
        </div>
      )}

      {/* Drill-down Modal */}
      <DealsModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        deals={modalDeals}
        totalValue={modalTotalValue}
        showLossReason={showLossReason}
      />
    </div>
  );
}
