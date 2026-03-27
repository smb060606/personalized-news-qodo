/**
 * Win/Loss By Industry Widget
 * Shows win/loss analysis by industry category
 * Includes segment and time filters with drill-down support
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
  Legend,
} from 'recharts';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Industry colors matching backend
const INDUSTRY_COLORS = {
  'Software & Technology': '#3B82F6',
  'Financial Services': '#10B981',
  'Healthcare & Life Sciences': '#EC4899',
  'Retail & Consumer': '#F59E0B',
  'Media & Entertainment': '#8B5CF6',
  'Education & Training': '#06B6D4',
  'Telecommunications': '#EF4444',
  'Manufacturing & Logistics': '#6366F1',
  'Travel & Hospitality': '#14B8A6',
  'Real Estate & Construction': '#F97316',
  'Energy & Utilities': '#84CC16',
  'Business Services': '#A855F7',
  'Government & Non-Profit': '#64748B',
  'Aerospace & Defense': '#0EA5E9',
  'Unmapped': '#9CA3AF',
};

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
  { value: 'fiscal_year', label: 'Current FY' },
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
function DealsModal({ isOpen, onClose, title, deals, stats }) {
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
          maxWidth: '1300px',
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
            <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#1d4ed8', margin: 0 }}>
              {title}
            </h2>
            <p style={{ fontSize: '14px', color: '#3b82f6', marginTop: '4px' }}>
              {stats.opened} opened | {stats.closedWon} won ({stats.winRate}%) | {stats.closedLost} lost ({stats.lossRate}%)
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
                  Created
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
                        backgroundColor: deal.stage === 'Closed Won' ? '#dcfce7' : deal.stage === 'Closed Lost' ? '#fee2e2' : '#f3f4f6',
                        color: deal.stage === 'Closed Won' ? '#166534' : deal.stage === 'Closed Lost' ? '#991b1b' : '#374151',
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
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: deal.stage === 'Closed Won' ? '#059669' : deal.stage === 'Closed Lost' ? '#dc2626' : '#111827', fontWeight: '600' }}>
                      {formatCurrency(deal.amount)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: '#111827' }}>
                      {formatDate(deal.createDate)}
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

// Storage keys for filter persistence
const STORAGE_KEY_SEGMENT = 'winLossIndustry_segment';
const STORAGE_KEY_TIME = 'winLossIndustry_time';

export function WinLossByIndustryWidget({ forceRefresh = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [segmentFilter, setSegmentFilter] = useState(() => {
    return localStorage.getItem(STORAGE_KEY_SEGMENT) || 'all';
  });
  const [timeFilter, setTimeFilter] = useState(() => {
    return localStorage.getItem(STORAGE_KEY_TIME) || 'quarter';
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalDeals, setModalDeals] = useState([]);
  const [modalStats, setModalStats] = useState({});

  // Persist filter changes to localStorage
  const handleSegmentChange = (value) => {
    setSegmentFilter(value);
    localStorage.setItem(STORAGE_KEY_SEGMENT, value);
  };

  const handleTimeChange = (value) => {
    setTimeFilter(value);
    localStorage.setItem(STORAGE_KEY_TIME, value);
  };

  const fetchData = useCallback(async (forceRefresh = false) => {
    try {
      setLoading(true);
      setError(null);
      const refreshParam = forceRefresh ? '&refresh=true' : '';
      const response = await fetch(
        `${API_BASE}/api/enterprise/win-loss-by-industry?segment=${segmentFilter}&timeFilter=${timeFilter}${refreshParam}`
      );
      if (!response.ok) throw new Error('Failed to fetch data');
      const result = await response.json();
      setData(result);
    } catch (err) {
      console.error('Error fetching win/loss by industry:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [segmentFilter, timeFilter]);

  const handleRefresh = () => {
    fetchData(true);
  };

  useEffect(() => {
    fetchData(forceRefresh);
  }, [fetchData, forceRefresh]);

  // Transform data for chart
  const chartData = useMemo(() => {
    if (!data?.industries) return [];

    return data.industries.map((ind) => ({
      name: ind.industry.length > 20 ? ind.industry.substring(0, 18) + '...' : ind.industry,
      fullName: ind.industry,
      opened: ind.opened,
      closedWon: ind.closedWon,
      closedLost: ind.closedLost,
      stillOpen: ind.stillOpen,
      winRate: ind.winRate,
      lossRate: ind.lossRate,
      deals: ind.deals,
      color: ind.color || INDUSTRY_COLORS[ind.industry] || '#9CA3AF',
    }));
  }, [data]);

  const handleBarClick = (entry) => {
    if (!entry || !entry.deals) return;
    setModalTitle(`${entry.fullName} - Win/Loss Details`);
    setModalDeals(entry.deals);
    setModalStats({
      opened: entry.opened,
      closedWon: entry.closedWon,
      closedLost: entry.closedLost,
      winRate: entry.winRate,
      lossRate: entry.lossRate,
    });
    setModalOpen(true);
  };

  // Custom tooltip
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
          <p style={{ color: '#ffffff', fontWeight: '500', marginBottom: '4px' }}>{d.fullName}</p>
          <p style={{ color: '#94a3b8', fontSize: '14px' }}>{d.opened} deals opened</p>
          <p style={{ color: '#34d399', fontSize: '14px' }}>Won: {d.closedWon} ({d.winRate}%)</p>
          <p style={{ color: '#f87171', fontSize: '14px' }}>Lost: {d.closedLost} ({d.lossRate}%)</p>
          <p style={{ color: '#fbbf24', fontSize: '14px' }}>Still Open: {d.stillOpen}</p>
          <p style={{ color: '#cbd5e1', fontSize: '12px', marginTop: '4px' }}>Click to view deals</p>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
        <p style={{ marginTop: '16px', color: '#6b7280' }}>Loading win/loss by industry...</p>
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

  if (!data?.industries?.length) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <p style={{ color: '#6b7280' }}>No deals found for the selected filters</p>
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
            Win/Loss by Industry
          </h3>
          <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px' }}>
            {data.totals.opened} opened |
            <span style={{ color: '#059669' }}> {data.totals.closedWon} won ({data.totals.winRate}%)</span> |
            <span style={{ color: '#dc2626' }}> {data.totals.closedLost} lost ({data.totals.lossRate}%)</span>
            {data.timeRange && ` | ${data.timeRange.label}`}
          </p>
          <p style={{ fontSize: '11px', color: '#9ca3af', marginTop: '2px', fontStyle: 'italic' }}>
            Win/Loss % calculated by revenue, not deal count
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Segment Filter */}
          <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #d1d5db' }}>
            {SEGMENT_FILTERS.map((filter) => (
              <button
                key={filter.value}
                onClick={() => handleSegmentChange(filter.value)}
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

          {/* Time Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '11px', color: '#6b7280', whiteSpace: 'nowrap' }}>
              Deals Opened:
            </span>
            <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #d1d5db' }}>
              {TIME_FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  onClick={() => handleTimeChange(filter.value)}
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
            onClick={handleRefresh}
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
      <div style={{ padding: '20px', height: Math.max(350, chartData.length * 45) }}>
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
            />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fill: '#111827', fontSize: 11 }}
              axisLine={{ stroke: '#d1d5db' }}
              width={150}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
            <Legend />
            <Bar
              dataKey="closedWon"
              name="Closed Won"
              stackId="stack"
              fill="#10B981"
              onClick={(data) => handleBarClick(data)}
              style={{ cursor: 'pointer' }}
            />
            <Bar
              dataKey="closedLost"
              name="Closed Lost"
              stackId="stack"
              fill="#EF4444"
              onClick={(data) => handleBarClick(data)}
              style={{ cursor: 'pointer' }}
            />
            <Bar
              dataKey="stillOpen"
              name="Still Open"
              stackId="stack"
              fill="#F59E0B"
              onClick={(data) => handleBarClick(data)}
              style={{ cursor: 'pointer' }}
            />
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
          Based on deal create date. Win/Loss % = Closed Won/Lost ÷ Total Opened. Click on any bar to view deal details.
        </p>
      </div>

      {/* Drill-down Modal */}
      <DealsModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        deals={modalDeals}
        stats={modalStats}
      />
    </div>
  );
}
