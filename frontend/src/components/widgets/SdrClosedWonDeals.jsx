/**
 * SDR Closed Won Deals Widget
 * Shows SDR-sourced deals that have closed won (Enterprise + Velocity pipelines)
 * Updated styling to match Booked Revenue Analysis dashboard
 */

import { useState, useEffect, useCallback } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || '';

export function SdrClosedWonDeals({ forceRefresh = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async (refresh = false) => {
    try {
      setLoading(true);
      setError(null);
      const refreshParam = refresh ? '?refresh=true' : '';
      const response = await fetch(`${API_BASE}/api/sdr/closed-won${refreshParam}`);
      if (!response.ok) throw new Error('Failed to fetch');
      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(forceRefresh);
  }, [fetchData, forceRefresh]);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(1)}K`;
    return `$${value.toLocaleString()}`;
  };

  const formatDate = (isoString) => {
    if (!isoString) return 'N/A';
    return new Date(isoString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Loading state
  if (loading) {
    return (
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        border: '1px solid #e5e7eb',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px' }}>
          <div style={{ color: '#111827' }}>Loading closed won deals...</div>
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
        <p style={{ color: '#ef4444', textAlign: 'center' }}>Error: {error}</p>
      </div>
    );
  }

  // Empty state
  if (!data || data.deals.length === 0) {
    return (
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        border: '1px solid #e5e7eb',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      }}>
        <h3 style={{
          fontSize: '12px',
          fontWeight: '600',
          color: '#111827',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          margin: 0,
        }}>
          SDR-Sourced Closed Won
        </h3>
        <p style={{ color: '#111827', marginTop: '12px', fontSize: '14px' }}>
          No SDR-sourced closed won deals yet.
        </p>
      </div>
    );
  }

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
            SDR-Sourced Closed Won
          </h3>
          <p style={{ fontSize: '12px', color: '#111827', marginTop: '4px' }}>
            {data.total} deals from SDR pipeline
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <p style={{ fontSize: '24px', fontWeight: '700', color: '#059669', margin: 0 }}>
            {formatCurrency(data.totalRevenue)}
          </p>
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

      {/* Table */}
      <div style={{ overflow: 'auto', maxHeight: '400px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
          <thead>
            <tr style={{ backgroundColor: '#f9fafb' }}>
              <th style={{
                padding: '12px 16px',
                textAlign: 'left',
                color: '#111827',
                fontWeight: '500',
                fontSize: '12px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                borderBottom: '1px solid #e5e7eb',
                position: 'sticky',
                top: 0,
                backgroundColor: '#f9fafb',
              }}>
                Deal
              </th>
              <th style={{
                padding: '12px 16px',
                textAlign: 'right',
                color: '#111827',
                fontWeight: '500',
                fontSize: '12px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                borderBottom: '1px solid #e5e7eb',
                position: 'sticky',
                top: 0,
                backgroundColor: '#f9fafb',
              }}>
                Amount
              </th>
              <th style={{
                padding: '12px 16px',
                textAlign: 'center',
                color: '#111827',
                fontWeight: '500',
                fontSize: '12px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                borderBottom: '1px solid #e5e7eb',
                position: 'sticky',
                top: 0,
                backgroundColor: '#f9fafb',
              }}>
                Pipeline
              </th>
              <th style={{
                padding: '12px 16px',
                textAlign: 'right',
                color: '#111827',
                fontWeight: '500',
                fontSize: '12px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                borderBottom: '1px solid #e5e7eb',
                position: 'sticky',
                top: 0,
                backgroundColor: '#f9fafb',
              }}>
                Closed
              </th>
              <th style={{
                padding: '12px 16px',
                textAlign: 'right',
                color: '#111827',
                fontWeight: '500',
                fontSize: '12px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                borderBottom: '1px solid #e5e7eb',
                position: 'sticky',
                top: 0,
                backgroundColor: '#f9fafb',
              }}>
                Cycle
              </th>
            </tr>
          </thead>
          <tbody>
            {data.deals.map((deal, index) => (
              <tr
                key={deal.dealId}
                style={{
                  borderBottom: index < data.deals.length - 1 ? '1px solid #f3f4f6' : 'none',
                  transition: 'background-color 0.15s',
                }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <td style={{ padding: '12px 16px' }}>
                  <p style={{ color: '#111827', fontWeight: '500', margin: 0 }}>{deal.dealName}</p>
                  {deal.sdrSource && (
                    <p style={{ color: '#111827', fontSize: '12px', marginTop: '2px' }}>
                      SDR: {deal.sdrSource}
                    </p>
                  )}
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', color: '#059669', fontWeight: '500' }}>
                  {formatCurrency(deal.amount)}
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                  <span style={{
                    padding: '4px 8px',
                    fontSize: '12px',
                    borderRadius: '9999px',
                    backgroundColor: deal.pipeline === 'Enterprise' ? '#f3e8ff' : '#dbeafe',
                    color: deal.pipeline === 'Enterprise' ? '#7c3aed' : '#2563eb',
                  }}>
                    {deal.pipeline}
                  </span>
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', color: '#111827' }}>
                  {formatDate(deal.closeDate)}
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', color: '#6b7280', fontSize: '13px' }}>
                  {deal.closeCycleDays ? `${deal.closeCycleDays}d` : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      {data.lastUpdated && (
        <div style={{
          padding: '12px 20px',
          borderTop: '1px solid #e5e7eb',
          backgroundColor: '#f9fafb',
        }}>
          <p style={{ fontSize: '11px', color: '#111827', textAlign: 'right', margin: 0 }}>
            Updated: {new Date(data.lastUpdated).toLocaleString()}
          </p>
        </div>
      )}
    </div>
  );
}
