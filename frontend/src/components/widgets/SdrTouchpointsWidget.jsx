/**
 * SDR Touchpoints Widget
 * Shows cumulative touchpoints (emails + calls) across the SDR team with:
 * - Line chart for cumulative total (Y-axis 1)
 * - Stacked bar charts per SDR member for emails and calls (Y-axis 2)
 * - Quarterly/Monthly/Weekly granularity toggle
 * - Drill-down capability on data points
 */

import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Scatter,
} from 'recharts';

const API_BASE = import.meta.env.VITE_API_URL || '';

// SDR Colors
const SDR_COLORS = {
  'Abdullah Rahman': '#3B82F6', // blue
  'Kripa Lamichanne': '#10B981', // emerald
  'Kush Mahajan': '#F59E0B', // amber
  'Kai Chao': '#EF4444', // red
  'Andre Jordan': '#8B5CF6', // purple
  'Cindy Lei Avalos': '#EC4899', // pink
  'Kevin Suimanjaya': '#06B6D4', // cyan
  'Meredithe Hartzer': '#84cc16', // lime
};

const DEFAULT_COLOR = '#94a3b8';

// Drill-down Modal - supports both team-wide and individual SDR views
function DrillDownModal({ isOpen, onClose, title, data, formatNumber, sdrFilter }) {
  if (!isOpen) return null;

  // If sdrFilter is set, only show that SDR's data
  const sdrEntries = sdrFilter
    ? [[sdrFilter, data?.bySdr?.[sdrFilter] || { emails: 0, calls: 0 }]]
    : Object.entries(data?.bySdr || {}).sort((a, b) => (b[1].emails + b[1].calls) - (a[1].emails + a[1].calls));

  // Calculate totals based on filter
  const totalEmails = sdrFilter
    ? (data?.bySdr?.[sdrFilter]?.emails || 0)
    : (data?.emails || 0);
  const totalCalls = sdrFilter
    ? (data?.bySdr?.[sdrFilter]?.calls || 0)
    : (data?.calls || 0);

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
          maxWidth: '700px',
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
              {sdrFilter ? `Individual SDR Details` : 'Team Breakdown'}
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
                  SDR
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'right', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Emails
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'right', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Calls
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'right', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {sdrEntries.map(([sdr, values]) => (
                  <tr key={sdr} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '12px 16px', color: '#111827' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{
                          width: '12px',
                          height: '12px',
                          borderRadius: '50%',
                          backgroundColor: SDR_COLORS[sdr] || DEFAULT_COLOR,
                        }} />
                        {sdr}
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: '#3B82F6', fontWeight: '500' }}>
                      {formatNumber(values.emails)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: '#10B981', fontWeight: '500' }}>
                      {formatNumber(values.calls)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: '#111827', fontWeight: '600' }}>
                      {formatNumber(values.emails + values.calls)}
                    </td>
                  </tr>
                ))}
            </tbody>
            <tfoot>
              <tr style={{ backgroundColor: '#f9fafb', fontWeight: '600' }}>
                <td style={{ padding: '12px 16px', color: '#111827' }}>Total</td>
                <td style={{ padding: '12px 16px', textAlign: 'right', color: '#3B82F6' }}>
                  {formatNumber(totalEmails)}
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', color: '#10B981' }}>
                  {formatNumber(totalCalls)}
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', color: '#111827' }}>
                  {formatNumber(totalEmails + totalCalls)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

export function SdrTouchpointsWidget() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [granularity, setGranularity] = useState('quarterly'); // quarterly, monthly, weekly
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState(null);
  const [modalTitle, setModalTitle] = useState('');
  const [modalSdrFilter, setModalSdrFilter] = useState(null); // null = team-wide, string = specific SDR

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${API_BASE}/api/sdr/touchpoints`);
      if (!response.ok) throw new Error('Failed to fetch touchpoints data');
      const result = await response.json();
      setData(result);
    } catch (err) {
      setError('Failed to load touchpoints data');
      console.error('Error fetching touchpoints:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const formatNumber = (value) => {
    if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
    return value.toLocaleString();
  };

  // Get the appropriate data based on granularity
  const getChartData = () => {
    if (!data) return [];

    let sourceData;
    let limit;

    switch (granularity) {
      case 'monthly':
        sourceData = data.byMonth || {};
        limit = 6; // Last 6 months
        break;
      case 'weekly':
        sourceData = data.byWeek || {};
        limit = 6; // Last 6 weeks
        break;
      case 'quarterly':
      default:
        sourceData = data.byQuarter || {};
        limit = 4; // Full fiscal year (4 quarters)
        break;
    }

    // Get all SDRs
    const allSdrs = new Set();
    Object.values(sourceData).forEach(period => {
      Object.keys(period.bySdr || {}).forEach(sdr => allSdrs.add(sdr));
    });

    // Sort and limit periods
    const sortedPeriods = Object.keys(sourceData).sort();
    const limitedPeriods = sortedPeriods.slice(-limit);

    // Transform data for chart
    let cumulativeTotal = 0;
    return limitedPeriods.map(period => {
      const periodData = sourceData[period];
      cumulativeTotal += periodData.total || 0;

      const entry = {
        period,
        displayPeriod: formatPeriodLabel(period, granularity),
        cumulative: cumulativeTotal,
        total: periodData.total || 0,
        emails: periodData.emails || 0,
        calls: periodData.calls || 0,
        rawData: periodData,
      };

      // Add per-SDR data for stacked bars
      allSdrs.forEach(sdr => {
        const sdrData = periodData.bySdr?.[sdr] || { emails: 0, calls: 0 };
        entry[`${sdr}_emails`] = sdrData.emails;
        entry[`${sdr}_calls`] = sdrData.calls;
      });

      return entry;
    });
  };

  const formatPeriodLabel = (period, granularity) => {
    switch (granularity) {
      case 'monthly':
        // Convert YYYY-MM to Mon 'YY
        const [year, month] = period.split('-');
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${monthNames[parseInt(month) - 1]} '${year.slice(2)}`;
      case 'weekly':
        // Convert YYYY-Www to Www
        return period.split('-')[1];
      case 'quarterly':
      default:
        // FY2026 Q1 -> Q1 FY26
        const match = period.match(/FY(\d+)\s+Q(\d)/);
        if (match) return `Q${match[2]} FY${match[1].slice(2)}`;
        return period;
    }
  };

  const handleChartClick = (data) => {
    if (data && data.activePayload && data.activePayload[0]) {
      const entry = data.activePayload[0].payload;
      setModalTitle(`Team Touchpoints - ${entry.displayPeriod}`);
      setModalData(entry.rawData);
      setModalSdrFilter(null); // Team-wide view
      setModalOpen(true);
    }
  };

  // Handler for clicking on the cumulative line/scatter dots (team-wide drill-down)
  const handleLineClick = (data, index, event) => {
    // Stop propagation to prevent chart-level click from also firing
    if (event) {
      event.stopPropagation();
    }
    // Scatter component passes data directly as the entry
    const entry = data?.payload || data;
    if (entry && entry.displayPeriod) {
      setModalTitle(`Team Touchpoints - ${entry.displayPeriod}`);
      setModalData(entry.rawData);
      setModalSdrFilter(null); // Team-wide view
      setModalOpen(true);
    }
  };

  // Handler for clicking on individual SDR bars
  const handleBarClick = (sdrName) => (data, index) => {
    if (data && data.payload) {
      const entry = data.payload;
      setModalTitle(`${sdrName} - ${entry.displayPeriod}`);
      setModalData(entry.rawData);
      setModalSdrFilter(sdrName); // Individual SDR view
      setModalOpen(true);
    }
  };

  // Get unique SDRs for legend
  const getUniqueSdrs = () => {
    if (!data) return [];
    const sdrs = new Set();
    const sourceData = granularity === 'monthly' ? data.byMonth :
                       granularity === 'weekly' ? data.byWeek : data.byQuarter;
    Object.values(sourceData || {}).forEach(period => {
      Object.keys(period.bySdr || {}).forEach(sdr => sdrs.add(sdr));
    });
    return Array.from(sdrs).sort();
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
          <div style={{ color: '#6b7280' }}>Loading touchpoints data...</div>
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

  const chartData = getChartData();
  const sdrs = getUniqueSdrs();

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const entry = payload[0].payload;
      return (
        <div style={{
          backgroundColor: '#1f2937',
          border: '1px solid #374151',
          borderRadius: '8px',
          padding: '12px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
          pointerEvents: 'none',
        }}>
          <p style={{ color: '#ffffff', fontWeight: '600', margin: 0 }}>{entry.displayPeriod}</p>
          <div style={{ marginTop: '8px' }}>
            <p style={{ color: '#10b981', fontSize: '13px', margin: '2px 0' }}>
              This Period: {formatNumber(entry.total)} unique contacts
            </p>
            <p style={{ color: '#9ca3af', fontSize: '12px', margin: '4px 0 0 0' }}>
              ({formatNumber(entry.emails)} emailed + {formatNumber(entry.calls)} called only)
            </p>
            <p style={{ color: '#60a5fa', fontSize: '12px', margin: '4px 0 0 0' }}>
              Running Total: {formatNumber(entry.cumulative)}
            </p>
          </div>
          <p style={{ color: '#60a5fa', fontSize: '11px', margin: '8px 0 0 0' }}>Click to drill down →</p>
        </div>
      );
    }
    return null;
  };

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
            SDR Touchpoints
            {data?.totalUnique && (
              <span style={{
                marginLeft: '12px',
                fontSize: '14px',
                fontWeight: '700',
                color: '#3b82f6',
                textTransform: 'none',
                letterSpacing: 'normal',
              }}>
                {formatNumber(data.totalUnique.total)} unique contacts (FY)
              </span>
            )}
          </h3>
          <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
            Emails + Calls by SDR • Click data points to drill down
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Granularity Toggle */}
          <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #d1d5db' }}>
            {['quarterly', 'monthly', 'weekly'].map(g => (
              <button
                key={g}
                onClick={() => setGranularity(g)}
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: '500',
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: granularity === g ? '#3b82f6' : '#ffffff',
                  color: granularity === g ? '#ffffff' : '#374151',
                  transition: 'all 0.2s',
                  textTransform: 'capitalize',
                }}
              >
                {g}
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

      {/* Chart */}
      <div style={{ padding: '20px', height: 400 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            onClick={handleChartClick}
            style={{ cursor: 'pointer' }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="displayPeriod"
              tick={{ fill: '#6b7280', fontSize: 12 }}
              axisLine={{ stroke: '#d1d5db' }}
            />
            <YAxis
              yAxisId="left"
              orientation="left"
              tick={{ fill: '#6b7280', fontSize: 11 }}
              axisLine={{ stroke: '#d1d5db' }}
              tickFormatter={formatNumber}
              label={{ value: 'Cumulative', angle: -90, position: 'insideLeft', fill: '#6b7280', fontSize: 11 }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fill: '#6b7280', fontSize: 11 }}
              axisLine={{ stroke: '#d1d5db' }}
              tickFormatter={formatNumber}
              label={{ value: 'Per Period', angle: 90, position: 'insideRight', fill: '#6b7280', fontSize: 11 }}
            />
            <Tooltip content={<CustomTooltip />} />

            {/* Separate stacked bar for each SDR - emails at bottom, calls on top */}
            {sdrs.map((sdr) => (
              <Bar
                key={`${sdr}_emails`}
                yAxisId="right"
                dataKey={`${sdr}_emails`}
                stackId={sdr}
                fill={SDR_COLORS[sdr] || DEFAULT_COLOR}
                opacity={0.9}
                name={`${sdr} (Emails)`}
                onClick={handleBarClick(sdr)}
                style={{ cursor: 'pointer' }}
              />
            ))}
            {sdrs.map((sdr) => (
              <Bar
                key={`${sdr}_calls`}
                yAxisId="right"
                dataKey={`${sdr}_calls`}
                stackId={sdr}
                fill={SDR_COLORS[sdr] || DEFAULT_COLOR}
                opacity={0.5}
                name={`${sdr} (Calls)`}
                onClick={handleBarClick(sdr)}
                style={{ cursor: 'pointer' }}
              />
            ))}

            {/* Cumulative line - the line itself (no dots, dots handled by Scatter) */}
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="cumulative"
              stroke="#3B82F6"
              strokeWidth={3}
              dot={false}
              activeDot={false}
              name="Cumulative Total"
            />

            {/* Clickable dots for team-wide drill-down - Scatter renders on top of bars */}
            <Scatter
              yAxisId="left"
              dataKey="cumulative"
              fill="#3B82F6"
              stroke="#ffffff"
              strokeWidth={2}
              onClick={handleLineClick}
              cursor="pointer"
              shape={(props) => {
                const { cx, cy, payload } = props;
                return (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={8}
                    fill="#3B82F6"
                    stroke="#ffffff"
                    strokeWidth={2}
                    style={{ cursor: 'pointer' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleLineClick(payload);
                    }}
                  />
                );
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div style={{
        padding: '12px 20px',
        borderTop: '1px solid #e5e7eb',
        backgroundColor: '#f9fafb',
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{ width: '20px', height: '3px', backgroundColor: '#3B82F6', borderRadius: '2px' }} />
            <span style={{ fontSize: '12px', color: '#6b7280' }}>Cumulative Total</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', borderLeft: '1px solid #d1d5db', paddingLeft: '16px' }}>
            <span style={{ fontSize: '11px', color: '#9ca3af' }}>Per SDR:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
              <div style={{ width: '8px', height: '8px', backgroundColor: '#6b7280', opacity: 0.9, borderRadius: '1px' }} />
              <span style={{ fontSize: '10px', color: '#9ca3af' }}>Emails</span>
            </div>
            <span style={{ fontSize: '10px', color: '#9ca3af' }}>+</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
              <div style={{ width: '8px', height: '8px', backgroundColor: '#6b7280', opacity: 0.5, borderRadius: '1px' }} />
              <span style={{ fontSize: '10px', color: '#9ca3af' }}>Calls</span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', marginTop: '8px' }}>
          {sdrs.map(sdr => (
            <div key={sdr} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{
                width: '12px',
                height: '12px',
                backgroundColor: SDR_COLORS[sdr] || DEFAULT_COLOR,
                borderRadius: '2px',
              }} />
              <span style={{ fontSize: '12px', color: '#6b7280' }}>{sdr}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Data Source Note */}
      <div style={{
        padding: '12px 20px',
        borderTop: '1px solid #e5e7eb',
        backgroundColor: '#f0fdf4',
      }}>
        <p style={{ fontSize: '11px', color: '#166534', margin: 0 }}>
          <strong>Note:</strong> Each bar shows unique contacts touched in that period. The header total ({data?.totalUnique ? formatNumber(data.totalUnique.total) : '...'}) is deduplicated across the entire FY. Calls = contacts called but not emailed.
        </p>
      </div>

      {/* Drill-down Modal */}
      <DrillDownModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        data={modalData}
        formatNumber={formatNumber}
        sdrFilter={modalSdrFilter}
      />
    </div>
  );
}
