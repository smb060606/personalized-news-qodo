/**
 * All Churned Customers Table Widget
 * Shows full data table of all churned customers
 * Includes segment and time filters, search, sorting, and pagination
 */

import { useState, useEffect, useMemo, useCallback } from 'react';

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

// Storage key for filter persistence
const STORAGE_KEY_SEGMENT = 'churnTable_segment';
const STORAGE_KEY_TIME = 'churnTable_time';

const ITEMS_PER_PAGE = 15;

export function AllChurnedCustomersTable({ forceRefresh = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [segmentFilter, setSegmentFilter] = useState(() => {
    return localStorage.getItem(STORAGE_KEY_SEGMENT) || 'all';
  });
  const [timeFilter, setTimeFilter] = useState(() => {
    return localStorage.getItem(STORAGE_KEY_TIME) || 'last30Days';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'dealValue', direction: 'desc' });
  const [currentPage, setCurrentPage] = useState(1);

  // Persist filter changes to localStorage
  const handleSegmentChange = (value) => {
    setSegmentFilter(value);
    localStorage.setItem(STORAGE_KEY_SEGMENT, value);
    setCurrentPage(1);
  };

  const handleTimeChange = (value) => {
    setTimeFilter(value);
    localStorage.setItem(STORAGE_KEY_TIME, value);
    setCurrentPage(1);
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
      setData(result);
    } catch (err) {
      console.error('Error fetching all churned customers:', err);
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

  // Filter and sort customers
  const filteredAndSortedCustomers = useMemo(() => {
    if (!data?.customers) return [];

    let filtered = data.customers;

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.companyName?.toLowerCase().includes(query) ||
          c.industry?.toLowerCase().includes(query) ||
          c.region?.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];

      // Handle null/undefined
      if (aVal === null || aVal === undefined) aVal = '';
      if (bVal === null || bVal === undefined) bVal = '';

      // Handle dates
      if (sortConfig.key === 'activatedAt' || sortConfig.key === 'cancelledAt') {
        aVal = aVal ? new Date(aVal).getTime() : 0;
        bVal = bVal ? new Date(bVal).getTime() : 0;
      }

      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }

      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [data, searchQuery, sortConfig]);

  // Pagination
  const totalPages = Math.ceil(filteredAndSortedCustomers.length / ITEMS_PER_PAGE);
  const paginatedCustomers = filteredAndSortedCustomers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc',
    }));
    setCurrentPage(1);
  };

  const getSortIndicator = (key) => {
    if (sortConfig.key !== key) return '';
    return sortConfig.direction === 'desc' ? ' ↓' : ' ↑';
  };

  if (loading) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500 mx-auto"></div>
        <p style={{ marginTop: '16px', color: '#6b7280' }}>Loading all churned customers...</p>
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
            All Churned Customers
          </h3>
          <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px' }}>
            <span style={{ color: '#dc2626' }}>{data?.totals?.count || 0} churned</span> |
            Total: <span style={{ color: '#dc2626', fontWeight: '600' }}>{formatCurrency(data?.totals?.totalValue || 0)}</span>
            {searchQuery && ` | Showing ${filteredAndSortedCustomers.length} matches`}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Search */}
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search company, industry, region..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              style={{
                padding: '6px 12px 6px 32px',
                fontSize: '12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                width: '220px',
                outline: 'none',
              }}
            />
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#9ca3af"
              strokeWidth="2"
              style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }}
            >
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
          </div>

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
              <th
                style={{ padding: '12px 16px', textAlign: 'left', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb', cursor: 'pointer', whiteSpace: 'nowrap' }}
                onClick={() => handleSort('companyName')}
              >
                Company{getSortIndicator('companyName')}
              </th>
              <th
                style={{ padding: '12px 16px', textAlign: 'right', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb', cursor: 'pointer', whiteSpace: 'nowrap' }}
                onClick={() => handleSort('dealValue')}
              >
                Deal Value{getSortIndicator('dealValue')}
              </th>
              <th
                style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb', cursor: 'pointer', whiteSpace: 'nowrap' }}
                onClick={() => handleSort('segment')}
              >
                Segment{getSortIndicator('segment')}
              </th>
              <th
                style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb', cursor: 'pointer', whiteSpace: 'nowrap' }}
                onClick={() => handleSort('industry')}
              >
                Industry{getSortIndicator('industry')}
              </th>
              <th
                style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb', cursor: 'pointer', whiteSpace: 'nowrap' }}
                onClick={() => handleSort('region')}
              >
                Region{getSortIndicator('region')}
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
            {paginatedCustomers.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ padding: '32px', textAlign: 'center', color: '#6b7280' }}>
                  {searchQuery ? 'No customers match your search' : 'No churned customers found'}
                </td>
              </tr>
            ) : (
              paginatedCustomers.map((customer, index) => (
                <tr
                  key={customer.companyId}
                  style={{
                    borderBottom: '1px solid #f3f4f6',
                    backgroundColor: index % 2 === 0 ? '#ffffff' : '#fafafa',
                  }}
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
                  <td style={{ padding: '12px 16px', textAlign: 'center', color: '#6b7280', fontSize: '12px' }}>
                    {customer.industry}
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
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{
          padding: '12px 20px',
          borderTop: '1px solid #e5e7eb',
          backgroundColor: '#f9fafb',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>
            Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, filteredAndSortedCustomers.length)} of {filteredAndSortedCustomers.length}
          </p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                backgroundColor: currentPage === 1 ? '#e5e7eb' : '#ffffff',
                color: currentPage === 1 ? '#9ca3af' : '#374151',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
              }}
            >
              Previous
            </button>
            <span style={{ display: 'flex', alignItems: 'center', padding: '0 8px', fontSize: '12px', color: '#374151' }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                backgroundColor: currentPage === totalPages ? '#e5e7eb' : '#ffffff',
                color: currentPage === totalPages ? '#9ca3af' : '#374151',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
              }}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Footer note */}
      {totalPages <= 1 && (
        <div style={{
          padding: '12px 20px',
          borderTop: '1px solid #e5e7eb',
          backgroundColor: '#f9fafb',
        }}>
          <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>
            Click column headers to sort. Uses Chargebee for accurate cancellation dates.
          </p>
        </div>
      )}
    </div>
  );
}
