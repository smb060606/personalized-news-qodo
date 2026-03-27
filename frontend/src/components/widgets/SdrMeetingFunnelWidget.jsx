/**
 * SDR Meeting Funnel Widget
 * Shows progression: Booked → Completed → Sales Accepted → Deals Open
 * Includes clickable drill-down for each stage with paginated modal
 */

import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Funnel stage colors
const FUNNEL_COLORS = [
  '#3B82F6', // Booked - blue
  '#10B981', // Completed - emerald
  '#8B5CF6', // Sales Accepted - purple
  '#059669', // Deals Open - green
];

// Time filter options
const TIME_FILTERS = [
  { value: 'all', label: 'All Time' },
  { value: 'currentFiscalYear', label: 'This FY' },
  { value: 'currentQuarter', label: 'This Quarter' },
  { value: 'currentMonth', label: 'This Month' },
];

// Format date for display
const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

// Paginated Drill-Down Modal Component
function MeetingsDrillDownModal({ isOpen, onClose, title, meetings, stageColor }) {
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState({ key: 'meetingDate', direction: 'desc' });
  const ITEMS_PER_PAGE = 15;

  // Reset page when modal opens or meetings change
  useEffect(() => {
    setCurrentPage(1);
  }, [meetings]);

  if (!isOpen) return null;

  // Sort meetings
  const sortedMeetings = [...meetings].sort((a, b) => {
    let aVal = a[sortConfig.key];
    let bVal = b[sortConfig.key];

    // Handle dates
    if (sortConfig.key === 'meetingDate') {
      aVal = aVal ? new Date(aVal) : new Date(0);
      bVal = bVal ? new Date(bVal) : new Date(0);
    }

    // Handle booleans
    if (typeof aVal === 'boolean') {
      aVal = aVal ? 1 : 0;
      bVal = bVal ? 1 : 0;
    }

    // Handle strings
    if (typeof aVal === 'string') {
      aVal = aVal.toLowerCase();
      bVal = bVal.toLowerCase();
    }

    if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  // Pagination
  const totalPages = Math.ceil(sortedMeetings.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentMeetings = sortedMeetings.slice(startIndex, endIndex);

  // Handle sort
  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
  };

  // Sort indicator
  const SortIndicator = ({ columnKey }) => {
    if (sortConfig.key !== columnKey) return null;
    return (
      <span style={{ marginLeft: '4px' }}>
        {sortConfig.direction === 'asc' ? '↑' : '↓'}
      </span>
    );
  };

  // Generate page numbers
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, '...', totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    return pages;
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
            backgroundColor: stageColor + '10',
          }}
        >
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', margin: 0 }}>
              {title}
            </h2>
            <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px' }}>
              {meetings.length} meetings total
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
                <th
                  onClick={() => handleSort('companyName')}
                  style={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    color: '#111827',
                    fontWeight: '500',
                    borderBottom: '1px solid #e5e7eb',
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  Company <SortIndicator columnKey="companyName" />
                </th>
                <th
                  onClick={() => handleSort('contactName')}
                  style={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    color: '#111827',
                    fontWeight: '500',
                    borderBottom: '1px solid #e5e7eb',
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  Contact <SortIndicator columnKey="contactName" />
                </th>
                <th
                  onClick={() => handleSort('jobTitle')}
                  style={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    color: '#111827',
                    fontWeight: '500',
                    borderBottom: '1px solid #e5e7eb',
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  Title <SortIndicator columnKey="jobTitle" />
                </th>
                <th
                  onClick={() => handleSort('sdrName')}
                  style={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    color: '#111827',
                    fontWeight: '500',
                    borderBottom: '1px solid #e5e7eb',
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  SDR <SortIndicator columnKey="sdrName" />
                </th>
                <th
                  onClick={() => handleSort('meetingDate')}
                  style={{
                    padding: '12px 16px',
                    textAlign: 'center',
                    color: '#111827',
                    fontWeight: '500',
                    borderBottom: '1px solid #e5e7eb',
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  Date <SortIndicator columnKey="meetingDate" />
                </th>
                <th
                  onClick={() => handleSort('status')}
                  style={{
                    padding: '12px 16px',
                    textAlign: 'center',
                    color: '#111827',
                    fontWeight: '500',
                    borderBottom: '1px solid #e5e7eb',
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  Status <SortIndicator columnKey="status" />
                </th>
                <th
                  onClick={() => handleSort('salesAccepted')}
                  style={{
                    padding: '12px 16px',
                    textAlign: 'center',
                    color: '#111827',
                    fontWeight: '500',
                    borderBottom: '1px solid #e5e7eb',
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  SA <SortIndicator columnKey="salesAccepted" />
                </th>
                <th
                  onClick={() => handleSort('hasDeals')}
                  style={{
                    padding: '12px 16px',
                    textAlign: 'center',
                    color: '#111827',
                    fontWeight: '500',
                    borderBottom: '1px solid #e5e7eb',
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  Deal <SortIndicator columnKey="hasDeals" />
                </th>
              </tr>
            </thead>
            <tbody>
              {currentMeetings.map((meeting, index) => (
                <tr
                  key={meeting.recordId || index}
                  style={{
                    borderBottom: '1px solid #f3f4f6',
                    backgroundColor: index % 2 === 0 ? '#ffffff' : '#f9fafb',
                  }}
                >
                  <td style={{ padding: '12px 16px', color: '#111827', fontWeight: '500' }}>
                    {meeting.companyName || '-'}
                  </td>
                  <td style={{ padding: '12px 16px', color: '#374151' }}>
                    {meeting.contactName || '-'}
                  </td>
                  <td style={{ padding: '12px 16px', color: '#6b7280', fontSize: '13px' }}>
                    {meeting.jobTitle || '-'}
                  </td>
                  <td style={{ padding: '12px 16px', color: '#374151' }}>
                    {meeting.sdrName || '-'}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center', color: '#374151' }}>
                    {formatDate(meeting.meetingDate)}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                    <span
                      style={{
                        padding: '4px 8px',
                        fontSize: '12px',
                        borderRadius: '9999px',
                        backgroundColor:
                          meeting.status?.toLowerCase() === 'completed' ? '#d1fae5' :
                          meeting.status?.toLowerCase() === 'scheduled' ? '#dbeafe' :
                          meeting.status?.toLowerCase().includes('no show') ? '#fef3c7' :
                          '#fee2e2',
                        color:
                          meeting.status?.toLowerCase() === 'completed' ? '#059669' :
                          meeting.status?.toLowerCase() === 'scheduled' ? '#2563eb' :
                          meeting.status?.toLowerCase().includes('no show') ? '#d97706' :
                          '#dc2626',
                      }}
                    >
                      {meeting.status || 'Unknown'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                    {meeting.salesAccepted ? (
                      <span style={{ color: '#059669', fontWeight: '600' }}>✓</span>
                    ) : (
                      <span style={{ color: '#d1d5db' }}>-</span>
                    )}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                    {meeting.hasDeals ? (
                      <span style={{ color: '#059669', fontWeight: '600' }}>✓</span>
                    ) : (
                      <span style={{ color: '#d1d5db' }}>-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div
            style={{
              padding: '16px 24px',
              borderTop: '1px solid #e5e7eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f9fafb',
            }}
          >
            <p style={{ fontSize: '13px', color: '#6b7280', margin: 0 }}>
              Showing {startIndex + 1}-{Math.min(endIndex, meetings.length)} of {meetings.length}
            </p>
            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                style={{
                  padding: '6px 10px',
                  fontSize: '13px',
                  backgroundColor: currentPage === 1 ? '#e5e7eb' : '#ffffff',
                  color: currentPage === 1 ? '#9ca3af' : '#374151',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                }}
              >
                ←
              </button>
              {getPageNumbers().map((page, idx) => (
                <button
                  key={idx}
                  onClick={() => typeof page === 'number' && setCurrentPage(page)}
                  disabled={page === '...'}
                  style={{
                    padding: '6px 10px',
                    fontSize: '13px',
                    minWidth: '36px',
                    backgroundColor: page === currentPage ? stageColor : '#ffffff',
                    color: page === currentPage ? '#ffffff' : page === '...' ? '#9ca3af' : '#374151',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    cursor: page === '...' ? 'default' : 'pointer',
                    fontWeight: page === currentPage ? '600' : '400',
                  }}
                >
                  {page}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                style={{
                  padding: '6px 10px',
                  fontSize: '13px',
                  backgroundColor: currentPage === totalPages ? '#e5e7eb' : '#ffffff',
                  color: currentPage === totalPages ? '#9ca3af' : '#374151',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                }}
              >
                →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

// Main Funnel Widget Component
export function SdrMeetingFunnelWidget({ forceRefresh = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeFilter, setTimeFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedStage, setSelectedStage] = useState(null);

  const fetchData = useCallback(async (refresh = false) => {
    try {
      setLoading(true);
      setError(null);
      const refreshParam = refresh ? '&refresh=true' : '';
      const response = await fetch(
        `${API_BASE}/api/sdr/meeting-funnel?timeFilter=${timeFilter}${refreshParam}`
      );
      if (!response.ok) throw new Error('Failed to fetch funnel data');
      const result = await response.json();
      setData(result);
    } catch (err) {
      console.error('Error fetching meeting funnel:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [timeFilter]);

  useEffect(() => {
    fetchData(forceRefresh);
  }, [fetchData, forceRefresh]);

  // Handle stage click for drill-down
  const handleStageClick = (stage, index) => {
    setSelectedStage({ ...stage, color: FUNNEL_COLORS[index] });
    setModalOpen(true);
  };

  // Loading state
  if (loading && !data) {
    return (
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e5e7eb',
          padding: '32px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ color: '#6b7280' }}>Loading funnel data...</div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e5e7eb',
          padding: '32px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        }}
      >
        <p style={{ color: '#ef4444', textAlign: 'center' }}>{error}</p>
        <button
          onClick={fetchData}
          style={{
            display: 'block',
            margin: '16px auto 0',
            padding: '8px 16px',
            backgroundColor: '#3b82f6',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const maxCount = data.funnel[0]?.count || 1;

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        border: '1px solid #e5e7eb',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <h3
            style={{
              fontSize: '16px',
              fontWeight: '600',
              color: '#111827',
              margin: 0,
            }}
          >
            SDR Meeting Funnel
          </h3>
          <p style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>
            Overall Conversion: <span style={{ fontWeight: '600', color: '#059669' }}>{data.overallConversion}</span>
            <span style={{ color: '#d1d5db', margin: '0 8px' }}>|</span>
            Click stages for details
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {/* Time Filter */}
          <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #d1d5db' }}>
            {TIME_FILTERS.map((filter) => (
              <button
                key={filter.value}
                onClick={() => setTimeFilter(filter.value)}
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: '500',
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: timeFilter === filter.value ? '#059669' : '#ffffff',
                  color: timeFilter === filter.value ? '#ffffff' : '#374151',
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

      {/* Funnel Visualization */}
      <div style={{ padding: '24px 20px' }}>
        {data.funnel.map((stage, index) => {
          const barWidth = maxCount > 0 ? (stage.count / maxCount) * 100 : 0;
          const prevStage = index > 0 ? data.funnel[index - 1] : null;
          const conversionFromPrev = prevStage && prevStage.count > 0
            ? ((stage.count / prevStage.count) * 100).toFixed(0)
            : null;

          return (
            <div key={stage.stage} style={{ marginBottom: index < data.funnel.length - 1 ? '8px' : 0 }}>
              {/* Conversion arrow (between stages) */}
              {conversionFromPrev && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-start',
                    marginBottom: '8px',
                    paddingLeft: '140px',
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2">
                    <path d="M12 5v14M19 12l-7 7-7-7" />
                  </svg>
                  <span style={{ fontSize: '12px', color: '#6b7280', marginLeft: '8px' }}>
                    {conversionFromPrev}% conversion
                  </span>
                </div>
              )}

              {/* Funnel bar row */}
              <div
                onClick={() => handleStageClick(stage, index)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  transition: 'background-color 0.15s',
                }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                {/* Stage label */}
                <div style={{ width: '140px', flexShrink: 0 }}>
                  <span style={{ fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                    {stage.stage}
                  </span>
                </div>

                {/* Bar */}
                <div
                  style={{
                    flex: 1,
                    height: '32px',
                    backgroundColor: '#f3f4f6',
                    borderRadius: '6px',
                    overflow: 'hidden',
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      width: `${barWidth}%`,
                      height: '100%',
                      backgroundColor: FUNNEL_COLORS[index],
                      borderRadius: '6px',
                      transition: 'width 0.3s ease',
                      minWidth: stage.count > 0 ? '8px' : '0',
                    }}
                  />
                </div>

                {/* Count */}
                <div style={{ width: '60px', textAlign: 'right', flexShrink: 0 }}>
                  <span style={{ fontSize: '16px', fontWeight: '600', color: FUNNEL_COLORS[index] }}>
                    {stage.count}
                  </span>
                </div>

                {/* Rate (conversion from first stage) */}
                <div style={{ width: '50px', textAlign: 'right', flexShrink: 0 }}>
                  <span style={{ fontSize: '13px', color: '#6b7280' }}>
                    {stage.rate}
                  </span>
                </div>

                {/* Click indicator */}
                <div style={{ width: '20px', flexShrink: 0 }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2">
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Per-SDR Breakdown */}
      {data.bySdr && data.bySdr.length > 0 && (
        <div style={{ borderTop: '1px solid #e5e7eb', padding: '16px 20px' }}>
          <h4 style={{ fontSize: '13px', fontWeight: '600', color: '#6b7280', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            By SDR
          </h4>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {data.bySdr.slice(0, 6).map((sdr) => (
              <div
                key={sdr.name}
                style={{
                  padding: '8px 12px',
                  backgroundColor: '#f9fafb',
                  borderRadius: '8px',
                  fontSize: '13px',
                }}
              >
                <span style={{ fontWeight: '500', color: '#374151' }}>{sdr.name}</span>
                <span style={{ color: '#9ca3af', margin: '0 8px' }}>:</span>
                <span style={{ color: FUNNEL_COLORS[0] }}>{sdr.booked}</span>
                <span style={{ color: '#d1d5db' }}> → </span>
                <span style={{ color: FUNNEL_COLORS[1] }}>{sdr.completed}</span>
                <span style={{ color: '#d1d5db' }}> → </span>
                <span style={{ color: FUNNEL_COLORS[2] }}>{sdr.salesAccepted}</span>
                <span style={{ color: '#d1d5db' }}> → </span>
                <span style={{ color: FUNNEL_COLORS[3], fontWeight: '600' }}>{sdr.dealsOpen}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer */}
      {data.lastUpdated && (
        <div
          style={{
            padding: '12px 20px',
            borderTop: '1px solid #e5e7eb',
            backgroundColor: '#f9fafb',
          }}
        >
          <p style={{ fontSize: '11px', color: '#9ca3af', textAlign: 'right', margin: 0 }}>
            Updated: {new Date(data.lastUpdated).toLocaleString()}
          </p>
        </div>
      )}

      {/* Drill-Down Modal */}
      <MeetingsDrillDownModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={selectedStage?.stage || ''}
        meetings={selectedStage?.meetings || []}
        stageColor={selectedStage?.color || FUNNEL_COLORS[0]}
      />
    </div>
  );
}
