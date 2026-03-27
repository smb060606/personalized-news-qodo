/**
 * SDR Full Funnel Widget
 * Shows complete SDR progression: Meetings Booked → Completed → Sales Accepted → SDR Deals → Open Deals → Closed Won
 * All time data with visual funnel representation
 * Click on any stage to see detailed records
 */

import { useState, useEffect, useCallback } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Format currency
const formatCurrency = (value) => {
  if (value === null || value === undefined) return '';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

// Format date
const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

// Map stage names to API stage keys
const stageKeyMap = {
  'Meetings Booked': 'meetings_booked',
  'Meetings Completed': 'meetings_completed',
  'Sales Accepted': 'sales_accepted',
  'SDR Sourced Deals (Total)': 'sdr_deals',
  'Open Deals': 'open_deals',
  'Trial Started': 'trial_started',
  'Closed Won': 'closed_won',
  'Closed Lost': 'closed_lost',
};

// Detail Modal Component
function StageDetailModal({ stage, onClose, timeFilter }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        setError(null);
        const stageKey = stageKeyMap[stage.stage] || stage.stage.toLowerCase().replace(/\s+/g, '_');
        const response = await fetch(`${API_BASE}/api/sdr/funnel-stage/${stageKey}?timeFilter=${timeFilter}`);
        if (!response.ok) throw new Error('Failed to fetch stage details');
        const result = await response.json();
        setData(result);
      } catch (err) {
        console.error('Error fetching stage details:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [stage, timeFilter]);

  const isContactStage = ['meetings_booked', 'meetings_completed', 'sales_accepted'].includes(stageKeyMap[stage.stage]);
  const isDealStage = !isContactStage;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '20px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          maxWidth: '1000px',
          width: '100%',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #e5e7eb',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: stage.color,
          }}
        >
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#ffffff', margin: 0 }}>
              {stage.stage}
            </h3>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.8)', marginTop: '4px' }}>
              {data?.count || stage.count} records
              {stage.value !== null && stage.value !== undefined && ` • ${formatCurrency(stage.value)}`}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.2)',
              border: 'none',
              borderRadius: '6px',
              padding: '8px',
              cursor: 'pointer',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Modal Content */}
        <div style={{ flex: 1, overflow: 'auto', padding: '0' }}>
          {loading && (
            <div style={{ padding: '40px', textAlign: 'center', color: '#6b7280' }}>
              Loading details...
            </div>
          )}

          {error && (
            <div style={{ padding: '40px', textAlign: 'center', color: '#ef4444' }}>
              {error}
            </div>
          )}

          {!loading && !error && data && (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                  {isContactStage ? (
                    <>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Name</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Email</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Company</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Meeting Status</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Sales Accepted</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Booked Date</th>
                    </>
                  ) : (
                    <>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Deal Name</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Segment</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Deal Source</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Amount</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Stage</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Created</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Close Date</th>
                      {stageKeyMap[stage.stage] === 'trial_started' && (
                        <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Company</th>
                      )}
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {data.records.map((record, idx) => (
                  <tr
                    key={record.id || idx}
                    style={{
                      borderBottom: '1px solid #e5e7eb',
                      backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f9fafb',
                    }}
                  >
                    {isContactStage ? (
                      <>
                        <td style={{ padding: '12px 16px', fontSize: '14px', color: '#111827', fontWeight: '500' }}>
                          <a
                            href={`https://app.hubspot.com/contacts/44505816/record/0-1/${record.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#3b82f6', textDecoration: 'none' }}
                          >
                            {record.name}
                          </a>
                        </td>
                        <td style={{ padding: '12px 16px', fontSize: '13px', color: '#6b7280' }}>{record.email}</td>
                        <td style={{ padding: '12px 16px', fontSize: '13px', color: '#374151' }}>{record.company}</td>
                        <td style={{ padding: '12px 16px', fontSize: '13px' }}>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '9999px',
                              fontSize: '12px',
                              fontWeight: '500',
                              backgroundColor: record.meetingStatus?.toLowerCase() === 'completed' ? '#d1fae5' : '#fef3c7',
                              color: record.meetingStatus?.toLowerCase() === 'completed' ? '#065f46' : '#92400e',
                            }}
                          >
                            {record.meetingStatus || '-'}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px', fontSize: '13px' }}>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '9999px',
                              fontSize: '12px',
                              fontWeight: '500',
                              backgroundColor: record.salesAccepted === 'true' ? '#dbeafe' : '#f3f4f6',
                              color: record.salesAccepted === 'true' ? '#1e40af' : '#6b7280',
                            }}
                          >
                            {record.salesAccepted === 'true' ? 'Yes' : record.salesAccepted || '-'}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px', fontSize: '13px', color: '#6b7280' }}>{formatDate(record.bookedDate)}</td>
                      </>
                    ) : (
                      <>
                        <td style={{ padding: '12px 16px', fontSize: '14px', color: '#111827', fontWeight: '500' }}>
                          <a
                            href={`https://app.hubspot.com/contacts/44505816/record/0-3/${record.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#3b82f6', textDecoration: 'none' }}
                          >
                            {record.name}
                          </a>
                        </td>
                        <td style={{ padding: '12px 16px', fontSize: '13px' }}>
                          <span style={{
                            display: 'inline-block',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            fontSize: '12px',
                            fontWeight: '500',
                            backgroundColor: record.segment === 'Enterprise' ? '#DBEAFE' : record.segment === 'Velocity' ? '#F3E8FF' : '#F3F4F6',
                            color: record.segment === 'Enterprise' ? '#1E40AF' : record.segment === 'Velocity' ? '#7C3AED' : '#6B7280',
                          }}>
                            {record.segment || 'Blank'}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px', fontSize: '13px', color: '#374151' }}>{record.source || '-'}</td>
                        <td style={{ padding: '12px 16px', fontSize: '14px', color: '#059669', fontWeight: '600', textAlign: 'right' }}>
                          {formatCurrency(record.amount)}
                        </td>
                        <td style={{ padding: '12px 16px', fontSize: '13px', color: '#374151' }}>{record.stage}</td>
                        <td style={{ padding: '12px 16px', fontSize: '13px', color: '#6b7280' }}>{formatDate(record.createDate)}</td>
                        <td style={{ padding: '12px 16px', fontSize: '13px', color: '#6b7280' }}>{formatDate(record.closeDate)}</td>
                        {stageKeyMap[stage.stage] === 'trial_started' && (
                          <td style={{ padding: '12px 16px', fontSize: '13px', color: '#374151' }}>{record.companyName || '-'}</td>
                        )}
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {!loading && !error && data && data.records.length === 0 && (
            <div style={{ padding: '40px', textAlign: 'center', color: '#6b7280' }}>
              No records found for this stage
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function SdrFullFunnelWidget() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedStage, setSelectedStage] = useState(null);
  const [timeFilter, setTimeFilter] = useState('all'); // 'all' or 'currentFY'

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${API_BASE}/api/sdr/full-funnel?timeFilter=${timeFilter}`);
      if (!response.ok) throw new Error('Failed to fetch funnel data');
      const result = await response.json();
      setData(result);
    } catch (err) {
      console.error('Error fetching full funnel:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [timeFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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

  const { funnel, closedLost, summary } = data;
  const maxCount = funnel[0]?.count || 1;

  return (
    <>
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
              SDR Full Funnel
            </h3>
            <p style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>
              Meetings to Closed Won conversion: <span style={{ fontWeight: '600', color: '#059669' }}>{summary?.overallConversion}</span>
              <span style={{ marginLeft: '8px', fontSize: '11px', color: '#9ca3af' }}>• Click any stage to see details</span>
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Time Filter Toggle */}
            <div
              style={{
                display: 'flex',
                backgroundColor: '#f3f4f6',
                borderRadius: '6px',
                padding: '2px',
                border: '1px solid #e5e7eb',
              }}
            >
              <button
                onClick={() => setTimeFilter('all')}
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: '500',
                  backgroundColor: timeFilter === 'all' ? '#ffffff' : 'transparent',
                  color: timeFilter === 'all' ? '#111827' : '#6b7280',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  boxShadow: timeFilter === 'all' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                All Time
              </button>
              <button
                onClick={() => setTimeFilter('currentFY')}
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: '500',
                  backgroundColor: timeFilter === 'currentFY' ? '#ffffff' : 'transparent',
                  color: timeFilter === 'currentFY' ? '#111827' : '#6b7280',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  boxShadow: timeFilter === 'currentFY' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                Current FY
              </button>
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
          {funnel.map((stage, index) => {
            const barWidth = maxCount > 0 ? (stage.count / maxCount) * 100 : 0;
            const prevStage = index > 0 ? funnel[index - 1] : null;
            const conversionFromPrev = prevStage && prevStage.count > 0
              ? ((stage.count / prevStage.count) * 100).toFixed(0)
              : null;

            return (
              <div key={stage.stage} style={{ marginBottom: index < funnel.length - 1 ? '4px' : 0 }}>
                {/* Conversion arrow (between stages) */}
                {conversionFromPrev && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                      marginBottom: '4px',
                      paddingLeft: '200px',
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2">
                      <path d="M12 5v14M19 12l-7 7-7-7" />
                    </svg>
                    <span style={{ fontSize: '11px', color: '#6b7280', marginLeft: '6px' }}>
                      {conversionFromPrev}%
                    </span>
                  </div>
                )}

                {/* Funnel bar row - Clickable */}
                <div
                  onClick={() => setSelectedStage(stage)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  {/* Stage label */}
                  <div style={{ width: '180px', flexShrink: 0 }}>
                    <span style={{ fontSize: '13px', fontWeight: '500', color: '#374151' }}>
                      {stage.stage}
                    </span>
                  </div>

                  {/* Bar */}
                  <div
                    style={{
                      flex: 1,
                      height: '28px',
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
                        backgroundColor: stage.color,
                        borderRadius: '6px',
                        transition: 'width 0.3s ease',
                        minWidth: stage.count > 0 ? '8px' : '0',
                      }}
                    />
                  </div>

                  {/* Count */}
                  <div style={{ width: '50px', textAlign: 'right', flexShrink: 0 }}>
                    <span style={{ fontSize: '15px', fontWeight: '600', color: stage.color }}>
                      {stage.count}
                    </span>
                  </div>

                  {/* Value (for deal stages) */}
                  <div style={{ width: '90px', textAlign: 'right', flexShrink: 0 }}>
                    <span style={{ fontSize: '13px', color: '#6b7280' }}>
                      {stage.value !== null ? formatCurrency(stage.value) : ''}
                    </span>
                  </div>

                  {/* Rate */}
                  <div style={{ width: '50px', textAlign: 'right', flexShrink: 0 }}>
                    <span style={{ fontSize: '12px', color: '#9ca3af' }}>
                      {stage.rate}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Closed Lost (separate, muted) - Also clickable */}
          {closedLost && (
            <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px dashed #e5e7eb' }}>
              <div
                onClick={() => setSelectedStage(closedLost)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '6px 12px',
                  opacity: 0.7,
                  cursor: 'pointer',
                  borderRadius: '8px',
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f3f4f6'; e.currentTarget.style.opacity = '1'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.opacity = '0.7'; }}
              >
                <div style={{ width: '180px', flexShrink: 0 }}>
                  <span style={{ fontSize: '13px', fontWeight: '500', color: '#6b7280' }}>
                    {closedLost.stage}
                  </span>
                </div>
                <div
                  style={{
                    flex: 1,
                    height: '28px',
                    backgroundColor: '#f3f4f6',
                    borderRadius: '6px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${maxCount > 0 ? (closedLost.count / maxCount) * 100 : 0}%`,
                      height: '100%',
                      backgroundColor: closedLost.color,
                      borderRadius: '6px',
                      minWidth: closedLost.count > 0 ? '8px' : '0',
                    }}
                  />
                </div>
                <div style={{ width: '50px', textAlign: 'right', flexShrink: 0 }}>
                  <span style={{ fontSize: '15px', fontWeight: '600', color: closedLost.color }}>
                    {closedLost.count}
                  </span>
                </div>
                <div style={{ width: '90px', textAlign: 'right', flexShrink: 0 }}>
                  <span style={{ fontSize: '13px', color: '#6b7280' }}>
                    {formatCurrency(closedLost.value)}
                  </span>
                </div>
                <div style={{ width: '50px', textAlign: 'right', flexShrink: 0 }}>
                  <span style={{ fontSize: '12px', color: '#9ca3af' }}>
                    {closedLost.rate}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Summary Stats */}
        <div
          style={{
            padding: '16px 20px',
            borderTop: '1px solid #e5e7eb',
            backgroundColor: '#f9fafb',
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '16px',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px', textTransform: 'uppercase' }}>
              Total SDR Deals
            </p>
            <p style={{ fontSize: '18px', fontWeight: '600', color: '#F59E0B' }}>
              {summary?.totalDeals}
            </p>
            <p style={{ fontSize: '12px', color: '#6b7280' }}>
              {formatCurrency(summary?.totalDealsValue)}
            </p>
          </div>
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px', textTransform: 'uppercase' }}>
              Open Pipeline
            </p>
            <p style={{ fontSize: '18px', fontWeight: '600', color: '#6366F1' }}>
              {summary?.openDeals}
            </p>
            <p style={{ fontSize: '12px', color: '#6b7280' }}>
              {formatCurrency(summary?.openDealsValue)}
            </p>
          </div>
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px', textTransform: 'uppercase' }}>
              Closed Won
            </p>
            <p style={{ fontSize: '18px', fontWeight: '600', color: '#059669' }}>
              {summary?.closedWon}
            </p>
            <p style={{ fontSize: '12px', color: '#6b7280' }}>
              {formatCurrency(summary?.closedWonValue)}
            </p>
          </div>
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px', textTransform: 'uppercase' }}>
              Closed Lost
            </p>
            <p style={{ fontSize: '18px', fontWeight: '600', color: '#EF4444' }}>
              {summary?.closedLost}
            </p>
            <p style={{ fontSize: '12px', color: '#6b7280' }}>
              {formatCurrency(summary?.closedLostValue)}
            </p>
          </div>
        </div>

        {/* Footer */}
        {data.lastUpdated && (
          <div
            style={{
              padding: '8px 20px',
              borderTop: '1px solid #e5e7eb',
            }}
          >
            <p style={{ fontSize: '11px', color: '#9ca3af', textAlign: 'right', margin: 0 }}>
              Updated: {new Date(data.lastUpdated).toLocaleString()}
            </p>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedStage && (
        <StageDetailModal
          stage={selectedStage}
          onClose={() => setSelectedStage(null)}
          timeFilter={timeFilter}
        />
      )}
    </>
  );
}
