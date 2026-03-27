/**
 * Churned By Industry Widget
 * Shows churned customers aggregated by consolidated industry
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
} from 'recharts';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Industry colors matching DealsByIndustryChart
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
  { value: 'all', label: 'All' },
];

// Time filter options (for Chargebee-based accurate cancellation dates)
const TIME_FILTERS = [
  { value: 'all', label: 'All Time' },
  { value: 'currentFiscalYear', label: 'This FY' },
  { value: 'currentQuarter', label: 'This Quarter' },
  { value: 'currentMonth', label: 'This Month' },
  { value: 'last30Days', label: 'Last 30 Days' },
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

// Format date
const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

// Industry Details Modal for drill-down
function IndustryDetailsModal({ isOpen, onClose, industry, customers }) {
  const [sortConfig, setSortConfig] = useState({ key: 'dealValue', direction: 'desc' });

  if (!isOpen || !industry) return null;

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc',
    }));
  };

  const getSortIndicator = (key) => {
    if (sortConfig.key !== key) return '';
    return sortConfig.direction === 'desc' ? ' ↓' : ' ↑';
  };

  // Sort customers
  const sortedCustomers = customers ? [...customers].sort((a, b) => {
    let aVal = a[sortConfig.key];
    let bVal = b[sortConfig.key];

    if (aVal === null || aVal === undefined) aVal = sortConfig.key.includes('At') ? 0 : '';
    if (bVal === null || bVal === undefined) bVal = sortConfig.key.includes('At') ? 0 : '';

    if (sortConfig.key === 'activatedAt' || sortConfig.key === 'cancelledAt') {
      aVal = aVal ? new Date(aVal).getTime() : 0;
      bVal = bVal ? new Date(bVal).getTime() : 0;
    }

    if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  }) : [];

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
            backgroundColor: '#fef2f2',
          }}
        >
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#991b1b', margin: 0 }}>
              {industry.industry || industry.fullName} - Churned Customers
            </h2>
            <p style={{ fontSize: '14px', color: '#dc2626', marginTop: '4px' }}>
              {industry.count} customers | Total: {formatCurrency(industry.totalValue)}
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
                  Company
                </th>
                <th
                  style={{ padding: '12px 16px', textAlign: 'right', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb', cursor: 'pointer', whiteSpace: 'nowrap' }}
                  onClick={() => handleSort('dealValue')}
                >
                  Deal Value{getSortIndicator('dealValue')}
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Segment
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Region
                </th>
                <th
                  style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb', cursor: 'pointer', whiteSpace: 'nowrap' }}
                  onClick={() => handleSort('activatedAt')}
                >
                  Activated{getSortIndicator('activatedAt')}
                </th>
                <th
                  style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb', cursor: 'pointer', whiteSpace: 'nowrap' }}
                  onClick={() => handleSort('cancelledAt')}
                >
                  Cancelled{getSortIndicator('cancelledAt')}
                </th>
                <th
                  style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb', cursor: 'pointer', whiteSpace: 'nowrap' }}
                  onClick={() => handleSort('status')}
                >
                  Status{getSortIndicator('status')}
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedCustomers.map((customer) => (
                <tr key={customer.companyId} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '12px 16px', color: '#111827', fontWeight: '500' }}>
                    {customer.companyName}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', color: '#dc2626', fontWeight: '600' }}>
                    {formatCurrency(customer.dealValue)}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                    <span style={{
                      padding: '4px 8px',
                      fontSize: '12px',
                      borderRadius: '9999px',
                      backgroundColor: customer.segment === 'Enterprise' ? '#dbeafe' : customer.segment === 'Velocity' ? '#fae8ff' : '#f1f5f9',
                      color: customer.segment === 'Enterprise' ? '#1d4ed8' : customer.segment === 'Velocity' ? '#a21caf' : '#64748b',
                    }}>
                      {customer.segment || 'Blank'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center', color: '#6b7280', fontSize: '12px' }}>
                    {customer.region}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center', color: '#059669' }}>
                    {formatDate(customer.activatedAt)}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center', color: '#dc2626' }}>
                    {formatDate(customer.cancelledAt)}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                    <span style={{
                      padding: '4px 8px',
                      fontSize: '11px',
                      borderRadius: '9999px',
                      backgroundColor: customer.status === 'cancelled' ? '#fef2f2' : customer.status === 'non_renewing' ? '#fefce8' : '#f1f5f9',
                      color: customer.status === 'cancelled' ? '#dc2626' : customer.status === 'non_renewing' ? '#ca8a04' : '#64748b',
                      textTransform: 'capitalize',
                    }}>
                      {customer.status?.replace('_', ' ') || 'N/A'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', backgroundColor: '#f9fafb' }}>
          <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>
            Click column headers to sort.
          </p>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

// Storage key for filter persistence
const STORAGE_KEY_SEGMENT = 'churnIndustry_segment';
const STORAGE_KEY_TIME = 'churnIndustry_time';

export function ChurnedByIndustryWidget({ forceRefresh = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [segmentFilter, setSegmentFilter] = useState(() => {
    return localStorage.getItem(STORAGE_KEY_SEGMENT) || 'all';
  });
  const [timeFilter, setTimeFilter] = useState(() => {
    return localStorage.getItem(STORAGE_KEY_TIME) || 'last30Days';
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedIndustry, setSelectedIndustry] = useState(null);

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
      // Use v2 endpoint with Chargebee data for accurate cancellation dates
      const response = await fetch(
        `${API_BASE}/api/churn/by-industry-v2?segment=${segmentFilter}&timeFilter=${timeFilter}${refreshParam}`
      );
      if (!response.ok) throw new Error('Failed to fetch data');
      const result = await response.json();
      setData(result);
    } catch (err) {
      console.error('Error fetching churn by industry:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [segmentFilter, timeFilter]);

  const handleRefresh = () => {
    fetchData(true);
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Trigger refresh when forceRefresh prop changes to true
  useEffect(() => {
    if (forceRefresh) {
      fetchData(true);
    }
  }, [forceRefresh, fetchData]);

  // Transform data for chart
  const chartData = useMemo(() => {
    if (!data?.industries) return [];

    return data.industries.map((industry) => ({
      name: industry.industry.length > 20 ? industry.industry.substring(0, 18) + '...' : industry.industry,
      fullName: industry.industry,
      count: industry.count,
      totalValue: industry.totalValue,
      customers: industry.customers,
      color: INDUSTRY_COLORS[industry.industry] || '#9CA3AF',
    }));
  }, [data]);

  const handleBarClick = (entry) => {
    if (!entry) return;
    setSelectedIndustry(entry);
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
          <p style={{ color: '#f87171', fontSize: '14px' }}>{d.count} churned customers</p>
          <p style={{ color: '#fbbf24', fontSize: '14px' }}>Total: {formatCurrency(d.totalValue)}</p>
          <p style={{ color: '#cbd5e1', fontSize: '12px', marginTop: '4px' }}>Click to view details</p>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500 mx-auto"></div>
        <p style={{ marginTop: '16px', color: '#6b7280' }}>Loading churn by industry...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <p style={{ color: '#dc2626' }}>Error: {error}</p>
        <button
          onClick={handleRefresh}
          style={{ marginTop: '12px', padding: '8px 16px', backgroundColor: '#dc2626', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data?.industries?.length) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <p style={{ color: '#6b7280' }}>No churned customers found for the selected filters</p>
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
            Churn by Industry
          </h3>
          <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px' }}>
            <span style={{ color: '#dc2626' }}>{data.totals.count} churned</span> |
            Total: <span style={{ color: '#dc2626', fontWeight: '600' }}>{formatCurrency(data.totals.totalValue)}</span>
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Time Filter */}
          <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #d1d5db' }}>
            {TIME_FILTERS.map((filter) => (
              <button
                key={filter.value}
                onClick={() => handleTimeChange(filter.value)}
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: '500',
                  backgroundColor: timeFilter === filter.value ? '#dc2626' : '#ffffff',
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
      <div style={{ padding: '20px', height: Math.max(350, chartData.length * 40) }}>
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
              width={150}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
            <Bar
              dataKey="totalValue"
              onClick={(data) => handleBarClick(data)}
              style={{ cursor: 'pointer' }}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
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
          Click on any bar to view churned customers in that industry.
        </p>
      </div>

      {/* Drill-down Modal */}
      <IndustryDetailsModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        industry={selectedIndustry}
        customers={selectedIndustry?.customers}
      />
    </div>
  );
}
