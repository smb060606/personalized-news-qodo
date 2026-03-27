/**
 * Deals By Rep Chart Widget
 * Stacked horizontal bar chart showing active pipeline deals by rep (owner)
 * - Each bar represents a rep's total active pipeline value
 * - Stacked by deal stage
 * - Filtered by segment (Enterprise/Velocity/Both) and time (Current Quarter/FY)
 * - Click on any segment to drill down into deals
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
  Legend,
} from 'recharts';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Color palette for deal stages - progression from early to closed
const STAGE_COLORS = {
  'Discovery': '#60A5FA',                    // blue-400
  'Technical & Compliance Scoping': '#38BDF8', // sky-400
  'Proving Value': '#34D399',                // emerald-400
  'Proof of Value': '#2DD4BF',               // teal-400
  'Negotiation / Paperwork': '#FBBF24',      // amber-400
  'Negotiation & Legal': '#F59E0B',          // amber-500
  'Approvals & Signatures': '#FB923C',       // orange-400
};

const DEFAULT_COLOR = '#64748B';

// Segment filter options
const SEGMENT_FILTERS = [
  { value: 'enterprise', label: 'Enterprise' },
  { value: 'velocity', label: 'Velocity' },
  { value: 'blank', label: 'Blank' },
  { value: 'all', label: 'All' },
];

// Time filter options
const TIME_FILTERS = [
  { value: 'quarter', label: 'Current Qtr' },
  { value: 'next_quarter', label: 'Next Qtr' },
  { value: 'next_quarter_plus_1', label: 'Next Qtr+1' },
  { value: 'all', label: 'All Open' },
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
function DealsModal({ isOpen, onClose, title, subtitle, deals, totalValue }) {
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
          maxWidth: '1200px',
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
            backgroundColor: '#f0f9ff',
          }}
        >
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#0369a1', margin: 0 }}>
              {title}
            </h2>
            {subtitle && (
              <p style={{ fontSize: '14px', color: '#0284c7', marginTop: '4px' }}>
                {subtitle}
              </p>
            )}
            <p style={{ fontSize: '14px', color: '#059669', marginTop: '4px' }}>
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
                  Stage
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Segment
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
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <span style={{
                        padding: '4px 8px',
                        fontSize: '12px',
                        borderRadius: '9999px',
                        backgroundColor: STAGE_COLORS[deal.stage] ? `${STAGE_COLORS[deal.stage]}20` : '#f3f4f6',
                        color: STAGE_COLORS[deal.stage] || '#374151',
                        border: `1px solid ${STAGE_COLORS[deal.stage] || '#d1d5db'}`,
                      }}>
                        {deal.stage}
                      </span>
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
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: deal.stage === 'Closed Lost' ? '#dc2626' : '#059669', fontWeight: '600' }}>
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

export function DealsByRepChart({ forceRefresh = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [segmentFilter, setSegmentFilter] = useState('enterprise');
  const [timeFilter, setTimeFilter] = useState('quarter');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalSubtitle, setModalSubtitle] = useState('');
  const [modalDeals, setModalDeals] = useState([]);
  const [modalTotalValue, setModalTotalValue] = useState(0);

  const fetchData = useCallback(async (refresh = false) => {
    try {
      setLoading(true);
      setError(null);
      const refreshParam = refresh ? '&refresh=true' : '';
      const response = await fetch(
        `${API_BASE}/api/enterprise/deals-by-rep?segment=${segmentFilter}&timeFilter=${timeFilter}${refreshParam}`
      );
      if (!response.ok) throw new Error('Failed to fetch data');
      const result = await response.json();
      setData(result);
    } catch (err) {
      console.error('Error fetching deals by rep:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [segmentFilter, timeFilter]);

  useEffect(() => {
    fetchData(forceRefresh);
  }, [fetchData, forceRefresh]);

  // Transform data for stacked bar chart
  const chartData = useMemo(() => {
    if (!data?.reps) return [];

    return data.reps.map((rep) => {
      const entry = {
        name: rep.rep,
        total: rep.totalAmount,
        dealCount: rep.dealCount,
        deals: rep.deals,
        stages: rep.stages,
      };

      // Add each stage as a separate data key for stacking
      rep.stages.forEach((stage) => {
        entry[stage.stage] = stage.amount;
        entry[`${stage.stage}_deals`] = stage.deals;
        entry[`${stage.stage}_count`] = stage.count;
      });

      return entry;
    });
  }, [data]);

  // Handle click on a stacked bar segment
  const handleBarClick = (repName, stageName, stageDeals, stageAmount) => {
    setModalTitle(`${repName}`);
    setModalSubtitle(stageName ? `${stageName} Deals` : 'All Active Deals');
    setModalDeals(stageDeals);
    setModalTotalValue(stageAmount);
    setModalOpen(true);
  };

  // Handle click on entire bar (all deals for rep)
  const handleRepClick = (entry) => {
    if (!entry || !entry.deals) return;
    setModalTitle(entry.name);
    setModalSubtitle('All Active Deals');
    setModalDeals(entry.deals);
    setModalTotalValue(entry.total);
    setModalOpen(true);
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const entry = payload[0].payload;
      return (
        <div style={{
          backgroundColor: '#1e293b',
          border: '1px solid #475569',
          borderRadius: '8px',
          padding: '12px',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)',
          maxWidth: '300px',
        }}>
          <p style={{ color: '#ffffff', fontWeight: '600', marginBottom: '8px' }}>{entry.name}</p>
          <p style={{ color: '#34d399', fontSize: '16px', fontWeight: '600', marginBottom: '4px' }}>
            {formatCurrency(entry.total)}
          </p>
          <p style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '8px' }}>
            {entry.dealCount} deals
          </p>
          <div style={{ borderTop: '1px solid #475569', paddingTop: '8px' }}>
            {entry.stages && entry.stages.map((s) => (
              <div key={s.stage} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                <span style={{ color: STAGE_COLORS[s.stage] || '#94a3b8' }}>{s.stage}</span>
                <span style={{ color: '#e2e8f0' }}>{formatCurrency(s.amount)} ({s.count})</span>
              </div>
            ))}
          </div>
          <p style={{ color: '#60a5fa', fontSize: '11px', marginTop: '8px' }}>Click to view deals</p>
        </div>
      );
    }
    return null;
  };

  // Format date range for display
  const getDateRangeLabel = () => {
    if (timeFilter === 'all') return 'All Open Deals';
    if (!data?.dateRange) return '';
    const { fiscalQuarter, fiscalYear } = data.dateRange;
    if ((timeFilter === 'quarter' || timeFilter === 'next_quarter' || timeFilter === 'next_quarter_plus_1') && fiscalQuarter) {
      return `Q${fiscalQuarter} FY${fiscalYear}`;
    }
    return `FY${fiscalYear}`;
  };

  if (loading) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500 mx-auto"></div>
        <p style={{ marginTop: '16px', color: '#6b7280' }}>Loading deals by rep...</p>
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

  if (!data?.reps?.length) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <p style={{ color: '#6b7280' }}>No active deals found for the selected filters</p>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', overflow: 'hidden' }}>
      {/* Header with filters */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid #e5e7eb',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
      }}>
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', margin: 0 }}>
            Active Pipeline by Rep
          </h3>
          <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px' }}>
            {data.total} deals | {formatCurrency(data.totalValue)} total | {getDateRangeLabel()}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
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

          {/* Time Filter with label */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '11px', color: '#6b7280', whiteSpace: 'nowrap' }}>
              Forecast Close:
            </span>
            <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #d1d5db' }}>
              {TIME_FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  onClick={() => setTimeFilter(filter.value)}
                  style={{
                    padding: '6px 12px',
                    fontSize: '12px',
                    fontWeight: '500',
                    backgroundColor: timeFilter === filter.value ? '#059669' : '#ffffff',
                    color: timeFilter === filter.value ? '#ffffff' : '#374151',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  {filter.label}
                </button>
              ))}
            </div>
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

      {/* Chart */}
      <div style={{ padding: '20px', height: Math.max(300, chartData.length * 50) }}>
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
              tick={{ fill: '#111827', fontSize: 12 }}
              axisLine={{ stroke: '#d1d5db' }}
              width={120}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
            <Legend
              wrapperStyle={{ paddingTop: '20px' }}
              formatter={(value) => <span style={{ color: '#374151', fontSize: '12px' }}>{value}</span>}
            />

            {/* Render stacked bars for each stage with individual click handlers */}
            {data.stages && data.stages.map((stage) => (
              <Bar
                key={stage}
                dataKey={stage}
                stackId="a"
                fill={STAGE_COLORS[stage] || DEFAULT_COLOR}
                radius={0}
                style={{ cursor: 'pointer' }}
                onClick={(data, index) => {
                  // data contains the clicked bar's info, index is the bar index
                  const entry = chartData[index];
                  if (entry && entry[`${stage}_deals`]) {
                    handleBarClick(entry.name, stage, entry[`${stage}_deals`], entry[stage]);
                  }
                }}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Footer note */}
      <div style={{
        padding: '12px 20px',
        borderTop: '1px solid #e5e7eb',
        backgroundColor: '#f9fafb',
      }}>
        <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>
          Based on forecast close date. Click on any bar segment to view deal details.
        </p>
      </div>

      {/* Drill-down Modal */}
      <DealsModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        subtitle={modalSubtitle}
        deals={modalDeals}
        totalValue={modalTotalValue}
      />
    </div>
  );
}
