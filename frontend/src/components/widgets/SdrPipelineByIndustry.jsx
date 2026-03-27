/**
 * SDR Pipeline by Industry Widget
 * Shows SDR-sourced pipeline broken down by consolidated industry
 * Uses same industry mapping as booked revenue dashboard for comparison
 * Toggle between Active Pipeline and Total Pipeline (including Closed Won/Lost)
 * Includes drill-down to see individual deals
 */

import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Colors for industries (same palette as GrowthTrendWidget)
const INDUSTRY_COLORS = {
  'Software & Technology': '#3B82F6',
  'Financial Services': '#10B981',
  'Healthcare & Life Sciences': '#EC4899',
  'Retail & Consumer': '#F59E0B',
  'Media & Entertainment': '#8B5CF6',
  'Education & Training': '#06B6D4',
  'Telecommunications': '#EF4444',
  'Manufacturing and Logistics': '#6366F1',
  'Travel & Hospitality': '#14B8A6',
  'Real Estate & Construction': '#F97316',
  'Energy & Utilities': '#84CC16',
  'Business Services': '#A855F7',
  'Government & Non-Profit': '#64748B',
  'Aerospace & Defense': '#0EA5E9',
  'Unmapped': '#9CA3AF',
};

// Fallback colors
const DEFAULT_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];

// Drill-down Modal Component
function DealsModal({ isOpen, onClose, title, deals, formatCurrency }) {
  if (!isOpen) return null;

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const totalAmount = deals.reduce((sum, d) => sum + d.amount, 0);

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
            <p style={{ fontSize: '14px', color: '#111827', marginTop: '4px' }}>
              {deals.length} deals | Total: {formatCurrency(totalAmount)}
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
                <th style={{ padding: '12px 16px', textAlign: 'left', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Company
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'right', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Amount
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'left', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  SDR
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'left', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Stage
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'left', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Pipeline
                </th>
              </tr>
            </thead>
            <tbody>
              {deals.map((deal, index) => (
                <tr
                  key={deal.dealId || index}
                  style={{ borderBottom: '1px solid #f3f4f6' }}
                >
                  <td style={{ padding: '12px 16px', color: '#111827' }}>
                    {deal.dealName}
                  </td>
                  <td style={{ padding: '12px 16px', color: '#111827' }}>
                    {deal.companyName}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', color: '#059669', fontWeight: '500' }}>
                    {formatCurrency(deal.amount)}
                  </td>
                  <td style={{ padding: '12px 16px', color: '#111827' }}>
                    {deal.sdrSource}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{
                      padding: '4px 8px',
                      fontSize: '12px',
                      borderRadius: '9999px',
                      backgroundColor: deal.stage === 'Closed Won' ? '#d1fae5' : deal.stage === 'Closed Lost' ? '#fee2e2' : '#fef3c7',
                      color: deal.stage === 'Closed Won' ? '#059669' : deal.stage === 'Closed Lost' ? '#dc2626' : '#d97706',
                    }}>
                      {deal.stage}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', color: '#111827' }}>
                    {deal.pipeline}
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

export function SdrPipelineByIndustry({ forceRefresh = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeFilter, setTimeFilter] = useState('all'); // 'all', 'currentMonth', or 'currentQuarter'
  const [viewMode, setViewMode] = useState('activePipe'); // 'totalPipe' or 'activePipe'
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalDeals, setModalDeals] = useState([]);

  const fetchData = useCallback(async (refresh = false) => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (timeFilter === 'currentMonth') params.set('fiscalMonth', 'true');
      if (timeFilter === 'currentQuarter') params.set('fiscalQuarter', 'true');
      if (viewMode === 'totalPipe') params.set('includeClosedStages', 'true');
      if (refresh) params.set('refresh', 'true');
      const queryString = params.toString();
      const url = queryString
        ? `${API_BASE}/api/sdr/pipeline-by-industry?${queryString}`
        : `${API_BASE}/api/sdr/pipeline-by-industry`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch');
      const result = await response.json();
      setData(result);
    } catch (err) {
      setError('Failed to load industry data');
      console.error('Error fetching pipeline by industry:', err);
    } finally {
      setLoading(false);
    }
  }, [timeFilter, viewMode]);

  useEffect(() => {
    fetchData(forceRefresh);
  }, [fetchData, forceRefresh]);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  // Handle click on industry bar
  const handleIndustryClick = (industry) => {
    const industryData = data.industries.find(i => i.industry === industry);
    if (industryData && industryData.deals) {
      setModalTitle(`${industry} - SDR Pipeline`);
      setModalDeals(industryData.deals);
      setModalOpen(true);
    }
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
          <div style={{ color: '#111827' }}>Loading industry data...</div>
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

  // Empty state
  if (!data || data.industries.length === 0) {
    return (
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        border: '1px solid #e5e7eb',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      }}>
        <p style={{ color: '#111827', textAlign: 'center' }}>No industry data available</p>
      </div>
    );
  }

  // Sort industries with Unmapped always at the bottom
  const sortedIndustries = [...data.industries].sort((a, b) => {
    if (a.industry === 'Unmapped') return 1;
    if (b.industry === 'Unmapped') return -1;
    return b.totalAmount - a.totalAmount;
  });

  const maxValue = sortedIndustries.length > 0 && sortedIndustries[0].industry !== 'Unmapped'
    ? sortedIndustries[0].totalAmount
    : sortedIndustries.find(i => i.industry !== 'Unmapped')?.totalAmount || 0;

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
        flexWrap: 'wrap',
        gap: '12px',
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
            SDR Pipeline by Industry
          </h3>
          <p style={{ fontSize: '12px', color: '#111827', marginTop: '4px' }}>
            {data.total} deals | {formatCurrency(data.totalPipeline)} | Click to drill down
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          {/* View Mode Toggle */}
          <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #d1d5db' }}>
            <button
              onClick={() => setViewMode('totalPipe')}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: '500',
                border: 'none',
                cursor: 'pointer',
                backgroundColor: viewMode === 'totalPipe' ? '#3b82f6' : '#ffffff',
                color: viewMode === 'totalPipe' ? '#ffffff' : '#374151',
                transition: 'all 0.2s',
              }}
            >
              Total Pipe
            </button>
            <button
              onClick={() => setViewMode('activePipe')}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: '500',
                border: 'none',
                cursor: 'pointer',
                backgroundColor: viewMode === 'activePipe' ? '#3b82f6' : '#ffffff',
                color: viewMode === 'activePipe' ? '#ffffff' : '#374151',
                transition: 'all 0.2s',
              }}
            >
              Active Pipe
            </button>
          </div>
          {/* Time Filter Toggle */}
          <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #d1d5db' }}>
            <button
              onClick={() => setTimeFilter('all')}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: '500',
                border: 'none',
                cursor: 'pointer',
                backgroundColor: timeFilter === 'all' ? '#059669' : '#ffffff',
                color: timeFilter === 'all' ? '#ffffff' : '#374151',
                transition: 'all 0.2s',
              }}
            >
              All Time
            </button>
            <button
              onClick={() => setTimeFilter('currentMonth')}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: '500',
                border: 'none',
                cursor: 'pointer',
                backgroundColor: timeFilter === 'currentMonth' ? '#059669' : '#ffffff',
                color: timeFilter === 'currentMonth' ? '#ffffff' : '#374151',
                transition: 'all 0.2s',
              }}
            >
              This Month
            </button>
            <button
              onClick={() => setTimeFilter('currentQuarter')}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: '500',
                border: 'none',
                cursor: 'pointer',
                backgroundColor: timeFilter === 'currentQuarter' ? '#059669' : '#ffffff',
                color: timeFilter === 'currentQuarter' ? '#ffffff' : '#374151',
                transition: 'all 0.2s',
              }}
            >
              This Qtr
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

      {/* Industry Bars */}
      <div style={{ padding: '16px 20px' }}>
        {/* Column Headers */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '0 0 12px', borderBottom: '1px solid #e5e7eb', marginBottom: '8px' }}>
          <div style={{ width: '160px', flexShrink: 0 }}>
            <span style={{ fontSize: '11px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Industry</span>
          </div>
          <div style={{ flex: 1 }}>
            <span style={{ fontSize: '11px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}></span>
          </div>
          <div style={{ width: '80px', textAlign: 'right', flexShrink: 0 }}>
            <span style={{ fontSize: '11px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Pipeline</span>
          </div>
          <div style={{ width: '35px', textAlign: 'right', flexShrink: 0 }}>
            <span style={{ fontSize: '11px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>%</span>
          </div>
          <div style={{ width: '30px', textAlign: 'right', flexShrink: 0 }}>
            <span style={{ fontSize: '11px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>#</span>
          </div>
          <div style={{ width: '60px', textAlign: 'right', flexShrink: 0 }}>
            <span style={{ fontSize: '11px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Avg Size</span>
          </div>
        </div>

        {/* Industry Rows */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {sortedIndustries.map((industry, index) => {
            const barPercentage = maxValue > 0 ? (industry.totalAmount / maxValue) * 100 : 0;
            const displayName = industry.industry.length > 24 ? industry.industry.substring(0, 22) + '...' : industry.industry;
            const color = INDUSTRY_COLORS[industry.industry] || DEFAULT_COLORS[index % DEFAULT_COLORS.length];

            return (
              <div
                key={industry.industry}
                onClick={() => handleIndustryClick(industry.industry)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '8px 0',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  transition: 'background-color 0.15s',
                }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <div style={{ width: '160px', flexShrink: 0 }}>
                  <span style={{ fontSize: '13px', color: '#1f2937', fontWeight: '500' }} title={industry.industry}>
                    {displayName}
                  </span>
                </div>
                <div style={{ flex: 1, height: '20px', backgroundColor: '#e5e7eb', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${barPercentage}%`,
                      height: '100%',
                      backgroundColor: color,
                      borderRadius: '4px',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
                <div style={{ width: '80px', textAlign: 'right', flexShrink: 0 }}>
                  <span style={{ fontSize: '13px', fontWeight: '600', color: '#059669' }}>
                    {formatCurrency(industry.totalAmount)}
                  </span>
                </div>
                <div style={{ width: '35px', textAlign: 'right', flexShrink: 0 }}>
                  <span style={{ fontSize: '12px', color: '#111827' }}>
                    {industry.percentage}%
                  </span>
                </div>
                <div style={{ width: '30px', textAlign: 'right', flexShrink: 0 }}>
                  <span style={{ fontSize: '11px', color: '#111827' }}>
                    {industry.dealCount}
                  </span>
                </div>
                <div style={{ width: '60px', textAlign: 'right', flexShrink: 0 }}>
                  <span style={{ fontSize: '11px', color: '#374151' }}>
                    {formatCurrency(industry.avgDealSize)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer */}
      {data.lastUpdated && (
        <div style={{
          padding: '12px 20px',
          borderTop: '1px solid #e5e7eb',
          backgroundColor: '#f9fafb',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          {data.unmappedCount > 0 && (
            <p style={{ fontSize: '11px', color: '#9ca3af', margin: 0 }}>
              {data.unmappedCount} deals in Unmapped (no company industry)
            </p>
          )}
          <p style={{ fontSize: '11px', color: '#111827', textAlign: 'right', margin: 0, marginLeft: 'auto' }}>
            Updated: {new Date(data.lastUpdated).toLocaleString()}
          </p>
        </div>
      )}

      {/* Drill-down Modal */}
      <DealsModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        deals={modalDeals}
        formatCurrency={formatCurrency}
      />
    </div>
  );
}
