/**
 * Top Churned Customers Widget
 * Shows top 10 churned customers by deal value
 * Includes segment and time filters with drill-down support
 */

import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

const API_BASE = import.meta.env.VITE_API_URL || '';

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

// Customer Details Modal for drill-down
function CustomerDetailsModal({ isOpen, onClose, customer }) {
  if (!isOpen || !customer) return null;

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
          maxWidth: '800px',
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
              {customer.companyName}
            </h2>
            <p style={{ fontSize: '14px', color: '#dc2626', marginTop: '4px' }}>
              Total Deal Value: {formatCurrency(customer.dealValue)} | Status: {customer.status}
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

        {/* Customer Info */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #e5e7eb' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
            <div>
              <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Segment</p>
              <p style={{ fontSize: '14px', color: '#111827', fontWeight: '500' }}>
                {customer.segment || 'Blank'}
              </p>
            </div>
            <div>
              <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Industry</p>
              <p style={{ fontSize: '14px', color: '#111827', fontWeight: '500' }}>
                {customer.industry}
              </p>
            </div>
            <div>
              <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Activated</p>
              <p style={{ fontSize: '14px', color: '#059669', fontWeight: '500' }}>
                {formatDate(customer.activatedAt)}
              </p>
            </div>
            <div>
              <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Cancelled</p>
              <p style={{ fontSize: '14px', color: '#dc2626', fontWeight: '500' }}>
                {formatDate(customer.cancelledAt)}
              </p>
            </div>
            <div>
              <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Chargebee Status</p>
              <span style={{
                padding: '4px 8px',
                fontSize: '12px',
                borderRadius: '9999px',
                backgroundColor: customer.status === 'cancelled' ? '#fef2f2' : customer.status === 'non_renewing' ? '#fefce8' : '#f1f5f9',
                color: customer.status === 'cancelled' ? '#dc2626' : customer.status === 'non_renewing' ? '#ca8a04' : '#64748b',
                textTransform: 'capitalize',
              }}>
                {customer.status?.replace('_', ' ') || 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* Deals Table */}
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
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Close Date
                </th>
              </tr>
            </thead>
            <tbody>
              {customer.deals?.map((deal) => (
                <tr key={deal.dealId} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '12px 16px', color: '#111827', fontWeight: '500' }}>
                    {deal.dealName}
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

// Storage key for filter persistence
const STORAGE_KEY_SEGMENT = 'churnTop_segment';
const STORAGE_KEY_TIME = 'churnTop_time';

export function TopChurnedCustomersWidget({ forceRefresh = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [segmentFilter, setSegmentFilter] = useState(() => {
    return localStorage.getItem(STORAGE_KEY_SEGMENT) || 'all';
  });
  const [timeFilter, setTimeFilter] = useState(() => {
    return localStorage.getItem(STORAGE_KEY_TIME) || 'last30Days';
  });
  const [sortConfig, setSortConfig] = useState({ key: 'dealValue', direction: 'desc' });
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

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
        `${API_BASE}/api/churn/customers-v2?segment=${segmentFilter}&timeFilter=${timeFilter}${refreshParam}`
      );
      if (!response.ok) throw new Error('Failed to fetch data');
      const result = await response.json();
      // Limit to top 10 (API returns all)
      setData({
        ...result,
        customers: result.customers?.slice(0, 10) || []
      });
    } catch (err) {
      console.error('Error fetching top churned customers:', err);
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

  // Sort customers by selected column
  const sortedCustomers = data?.customers
    ? [...data.customers].sort((a, b) => {
        let aVal = a[sortConfig.key];
        let bVal = b[sortConfig.key];

        // Handle null/undefined
        if (aVal === null || aVal === undefined) aVal = sortConfig.key.includes('At') ? 0 : '';
        if (bVal === null || bVal === undefined) bVal = sortConfig.key.includes('At') ? 0 : '';

        // Handle dates
        if (sortConfig.key === 'activatedAt' || sortConfig.key === 'cancelledAt') {
          aVal = aVal ? new Date(aVal).getTime() : 0;
          bVal = bVal ? new Date(bVal).getTime() : 0;
        }

        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      })
    : [];

  const handleRowClick = (customer) => {
    setSelectedCustomer(customer);
    setModalOpen(true);
  };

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

  if (loading) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500 mx-auto"></div>
        <p style={{ marginTop: '16px', color: '#6b7280' }}>Loading churned customers...</p>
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

  if (!data?.customers?.length) {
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
            Top 10 Churned Customers
          </h3>
          <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px' }}>
            <span style={{ color: '#dc2626' }}>{data.totals.count} churned</span> |
            Total Value: <span style={{ color: '#dc2626', fontWeight: '600' }}>{formatCurrency(data.totals.totalValue)}</span>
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

      {/* Table */}
      <div style={{ overflow: 'auto' }}>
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
            {sortedCustomers.map((customer, index) => (
              <tr
                key={customer.companyId}
                onClick={() => handleRowClick(customer)}
                style={{
                  borderBottom: '1px solid #f3f4f6',
                  cursor: 'pointer',
                  backgroundColor: index % 2 === 0 ? '#ffffff' : '#fafafa',
                  transition: 'background-color 0.15s',
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#fef2f2'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = index % 2 === 0 ? '#ffffff' : '#fafafa'}
              >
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

      {/* Footer note */}
      <div style={{
        padding: '12px 20px',
        borderTop: '1px solid #e5e7eb',
        backgroundColor: '#f9fafb',
      }}>
        <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>
          Click column headers to sort. Click any row to view deal details. Uses Chargebee for accurate cancellation dates.
        </p>
      </div>

      {/* Drill-down Modal */}
      <CustomerDetailsModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        customer={selectedCustomer}
      />
    </div>
  );
}
