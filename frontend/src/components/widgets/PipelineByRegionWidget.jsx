/**
 * Pipeline by Region Widget
 * Shows active pipeline value breakdown by geographic region
 * Mirrors the Revenue by Region widget style from Booked Revenue Analysis
 * Includes segment and time period filters
 */

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const API_BASE = import.meta.env.VITE_API_URL || '';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];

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
  { value: 'next_quarter_plus_1', label: 'Next+1 Qtr' },
  { value: 'all', label: 'All Open' },
];

// Deal Details Modal for drill-down
function DealsModal({ isOpen, onClose, title, deals, totalValue }) {
  if (!isOpen) return null;

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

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
            <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px' }}>
              {deals.length} deals • Total: {formatCurrency(totalValue)}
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
              color: '#6b7280',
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
                <th style={{ padding: '12px 16px', textAlign: 'left', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Company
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
              </tr>
            </thead>
            <tbody>
              {deals.map((deal, index) => (
                <tr
                  key={deal.dealId || index}
                  style={{ borderBottom: '1px solid #f3f4f6' }}
                >
                  <td style={{ padding: '12px 16px', color: '#111827', fontWeight: '500' }}>
                    {deal.dealName}
                  </td>
                  <td style={{ padding: '12px 16px', color: '#6b7280' }}>
                    {deal.companyName || '-'}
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
                      backgroundColor: '#fef3c7',
                      color: '#d97706',
                    }}>
                      {deal.stage}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', color: '#059669', fontWeight: '600' }}>
                    {formatCurrency(deal.amount)}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center', color: '#6b7280' }}>
                    {formatDate(deal.closeDate)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

// Country/State breakdown modal
function BreakdownModal({ isOpen, onClose, title, data, type, onDrillDown }) {
  if (!isOpen) return null;

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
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

      <div
        style={{
          position: 'relative',
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e5e7eb',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          width: '100%',
          maxWidth: '800px',
          maxHeight: '80vh',
          margin: '16px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '20px 24px',
            borderBottom: '1px solid #e5e7eb',
          }}
        >
          <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', margin: 0 }}>
            {title}
          </h2>
          <button
            onClick={onClose}
            style={{
              padding: '8px',
              backgroundColor: 'transparent',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              color: '#6b7280',
            }}
          >
            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div style={{ overflow: 'auto', flex: 1 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f9fafb' }}>
                <th style={{ padding: '12px 16px', textAlign: 'left', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  {type === 'state' ? 'State' : 'Country'}
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Deals
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'right', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Pipeline Value
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((item, index) => (
                <tr
                  key={index}
                  onClick={() => onDrillDown(item)}
                  style={{
                    borderBottom: '1px solid #f3f4f6',
                    cursor: 'pointer',
                    transition: 'background-color 0.15s',
                  }}
                  onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                  onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <td style={{ padding: '12px 16px', color: '#111827', fontWeight: '500' }}>
                    {type === 'state' ? item.state : item.country}
                    <span style={{ color: '#60a5fa', marginLeft: '8px', fontSize: '12px' }}>Click to view deals →</span>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center', color: '#3b82f6' }}>
                    {item.count}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', color: '#059669', fontWeight: '600' }}>
                    {formatCurrency(item.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

export function PipelineByRegionWidget({ forceRefresh = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [segment, setSegment] = useState('enterprise');
  const [timeFilter, setTimeFilter] = useState('quarter');

  // Modal states
  const [dealsModalOpen, setDealsModalOpen] = useState(false);
  const [dealsModalTitle, setDealsModalTitle] = useState('');
  const [dealsModalDeals, setDealsModalDeals] = useState([]);
  const [dealsModalTotal, setDealsModalTotal] = useState(0);

  const [breakdownModalOpen, setBreakdownModalOpen] = useState(false);
  const [breakdownModalTitle, setBreakdownModalTitle] = useState('');
  const [breakdownModalData, setBreakdownModalData] = useState([]);
  const [breakdownModalType, setBreakdownModalType] = useState('country');

  const fetchData = async (retryCount = 0, refresh = false) => {
    const maxRetries = 3;
    try {
      if (retryCount === 0) setLoading(true);
      const params = new URLSearchParams({ segment, timeFilter });
      if (refresh) params.set('refresh', 'true');
      const response = await fetch(`${API_BASE}/api/enterprise/deals-by-region?${params}`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const result = await response.json();
      setData(result);
      setError(null);
      setLoading(false);
    } catch (err) {
      console.error(`Error fetching pipeline by region (attempt ${retryCount + 1}):`, err);
      if (retryCount < maxRetries) {
        // Exponential backoff: 1s, 2s, 4s
        const delay = Math.pow(2, retryCount) * 1000;
        setTimeout(() => fetchData(retryCount + 1, refresh), delay);
        return;
      }
      setError('Failed to load pipeline by region data');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(0, forceRefresh);
  }, [segment, timeFilter, forceRefresh]);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleRegionClick = (entry) => {
    if (entry.region === 'United States' && data.usStates?.length > 0) {
      // Show state breakdown
      setBreakdownModalTitle('United States - Pipeline by State');
      setBreakdownModalData(data.usStates);
      setBreakdownModalType('state');
      setBreakdownModalOpen(true);
    } else if (['LATAM', 'Western Europe', 'Eastern Europe', 'APAC', 'Other'].includes(entry.region) && data.regionBreakdown?.[entry.region]?.length > 0) {
      // Show country breakdown
      setBreakdownModalTitle(`${entry.region} - Pipeline by Country`);
      setBreakdownModalData(data.regionBreakdown[entry.region]);
      setBreakdownModalType('country');
      setBreakdownModalOpen(true);
    } else {
      // Show deals directly (e.g., India, Canada)
      setDealsModalTitle(`${entry.region} Pipeline Deals`);
      setDealsModalDeals(entry.deals || []);
      setDealsModalTotal(entry.amount);
      setDealsModalOpen(true);
    }
  };

  const handleBreakdownDrillDown = (item) => {
    // Drill down from country/state breakdown to deal list
    setBreakdownModalOpen(false);
    const name = item.state || item.country;
    setDealsModalTitle(`${name} Pipeline Deals`);
    setDealsModalDeals(item.deals || []);
    setDealsModalTotal(item.amount);
    setDealsModalOpen(true);
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const entry = payload[0].payload;
      const pct = data?.totalValue > 0 ? ((entry.amount / data.totalValue) * 100).toFixed(1) : 0;
      return (
        <div style={{ backgroundColor: '#1f2937', border: '1px solid #374151', padding: '12px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
          <p style={{ fontWeight: '600', color: '#ffffff', margin: 0 }}>{entry.region}</p>
          <p style={{ color: '#10b981', fontWeight: '500', margin: '4px 0 0 0' }}>{formatCurrency(entry.amount)}</p>
          <p style={{ color: '#9ca3af', fontSize: '12px', margin: '4px 0 0 0' }}>{pct}% of total • {entry.count} deals</p>
          {entry.isDrillable && (
            <p style={{ color: '#60a5fa', fontSize: '12px', margin: '4px 0 0 0' }}>Click to drill down →</p>
          )}
        </div>
      );
    }
    return null;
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
          <div style={{ color: '#6b7280' }}>Loading pipeline by region...</div>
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

  const chartData = data?.regions || [];
  const total = data?.totalValue || 0;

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
            Pipeline by Region
          </h3>
          <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
            {data?.total || 0} deals • {formatCurrency(total)} • Click to drill down
          </p>
          <p style={{ fontSize: '10px', color: '#9ca3af', marginTop: '2px', fontStyle: 'italic' }}>
            % calculated by revenue, not deal count
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {/* Segment Filter */}
          <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #d1d5db' }}>
            {SEGMENT_FILTERS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setSegment(opt.value)}
                style={{
                  padding: '4px 8px',
                  fontSize: '11px',
                  fontWeight: '500',
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: segment === opt.value ? '#3b82f6' : '#ffffff',
                  color: segment === opt.value ? '#ffffff' : '#374151',
                  transition: 'all 0.2s',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {/* Time Filter */}
          <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #d1d5db' }}>
            {TIME_FILTERS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setTimeFilter(opt.value)}
                style={{
                  padding: '4px 8px',
                  fontSize: '11px',
                  fontWeight: '500',
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: timeFilter === opt.value ? '#059669' : '#ffffff',
                  color: timeFilter === opt.value ? '#ffffff' : '#374151',
                  transition: 'all 0.2s',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Refresh Button */}
          <button
            onClick={() => fetchData(0)}
            disabled={loading}
            style={{
              padding: '4px 8px',
              fontSize: '11px',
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
              width="12"
              height="12"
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

      {/* Content */}
      {chartData.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#6b7280' }}>
          No pipeline data found for selected filters
        </div>
      ) : (
        <div style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '24px' }}>
          {/* Donut Chart */}
          <div style={{ width: '192px', height: '192px', flexShrink: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={2}
                  dataKey="amount"
                  stroke="none"
                  onClick={(data) => handleRegionClick(data)}
                  style={{ cursor: 'pointer' }}
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {chartData.map((entry, index) => {
              const pct = total > 0 ? ((entry.amount / total) * 100).toFixed(0) : 0;
              return (
                <div
                  key={entry.region}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '14px',
                    cursor: 'pointer',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    margin: '0 -8px',
                  }}
                  onClick={() => handleRegionClick(entry)}
                  onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                  onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      backgroundColor: entry.color || COLORS[index % COLORS.length],
                    }} />
                    <span style={{ color: '#111827', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {entry.region}
                      {entry.isDrillable && <span style={{ color: '#9ca3af', marginLeft: '4px' }}>▸</span>}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: '#3b82f6', fontSize: '12px', minWidth: '50px' }}>{entry.count} deals</span>
                    <span style={{ color: '#059669', fontWeight: '500', minWidth: '60px', textAlign: 'right' }}>{formatCurrency(entry.amount)}</span>
                    <span style={{ color: '#6b7280', fontSize: '12px', minWidth: '32px', textAlign: 'right' }}>{pct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer with last updated */}
      {data?.lastUpdated && (
        <div style={{
          padding: '12px 20px',
          borderTop: '1px solid #e5e7eb',
          backgroundColor: '#f9fafb',
        }}>
          <p style={{ fontSize: '11px', color: '#6b7280', textAlign: 'right', margin: 0 }}>
            Updated: {new Date(data.lastUpdated).toLocaleString()}
          </p>
        </div>
      )}

      {/* Deals Modal */}
      <DealsModal
        isOpen={dealsModalOpen}
        onClose={() => setDealsModalOpen(false)}
        title={dealsModalTitle}
        deals={dealsModalDeals}
        totalValue={dealsModalTotal}
      />

      {/* Breakdown Modal */}
      <BreakdownModal
        isOpen={breakdownModalOpen}
        onClose={() => setBreakdownModalOpen(false)}
        title={breakdownModalTitle}
        data={breakdownModalData}
        type={breakdownModalType}
        onDrillDown={handleBreakdownDrillDown}
      />
    </div>
  );
}
