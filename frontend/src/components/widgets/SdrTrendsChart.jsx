/**
 * SDR Trends Chart Widget
 * Shows monthly meeting trends with optional SDR breakdown
 * Includes drill-down to see meetings for a specific month
 */

import { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Color palette for SDRs
const SDR_COLORS = [
  '#10B981', // emerald
  '#3B82F6', // blue
  '#8B5CF6', // purple
  '#F59E0B', // amber
  '#EC4899', // pink
  '#14B8A6', // teal
  '#EF4444', // red
  '#6366F1', // indigo
];

// Meetings Modal Component for drill-down
function MeetingsModal({ isOpen, onClose, title, meetings }) {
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
          maxWidth: '800px',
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
              {meetings.length} meetings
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
                <th style={{ padding: '12px 16px', textAlign: 'left', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  SDR
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Status
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Sales Accepted
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'right', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Date
                </th>
              </tr>
            </thead>
            <tbody>
              {meetings.map((meeting, index) => (
                <tr
                  key={index}
                  style={{ borderBottom: '1px solid #f3f4f6' }}
                >
                  <td style={{ padding: '12px 16px', color: '#111827' }}>
                    {meeting.companyName}
                  </td>
                  <td style={{ padding: '12px 16px', color: '#111827' }}>
                    {meeting.sdrName}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                    <span style={{
                      padding: '4px 8px',
                      fontSize: '12px',
                      borderRadius: '9999px',
                      backgroundColor: meeting.status === 'Completed' ? '#d1fae5' : meeting.status === 'Scheduled' ? '#dbeafe' : '#fef3c7',
                      color: meeting.status === 'Completed' ? '#059669' : meeting.status === 'Scheduled' ? '#2563eb' : '#d97706',
                    }}>
                      {meeting.status}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                    {meeting.salesAccepted ? (
                      <span style={{ color: '#059669' }}>✓</span>
                    ) : (
                      <span style={{ color: '#111827' }}>-</span>
                    )}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', color: '#111827' }}>
                    {formatDate(meeting.meetingDate)}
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

export function SdrTrendsChart({ trends }) {
  const [viewMode, setViewMode] = useState('combined'); // 'combined' or 'stacked'
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalMeetings, setModalMeetings] = useState([]);
  const [loadingMeetings, setLoadingMeetings] = useState(false);

  const chartData = useMemo(() => {
    if (!trends?.trends) return [];

    return trends.trends.map((month) => {
      const displayMonth = new Date(month.month + '-01').toLocaleDateString('en-US', {
        month: 'short',
        year: '2-digit',
      });

      const result = {
        month: month.month,
        displayMonth,
        totalMeetings: month.totalMeetings,
        completed: month.completed,
        salesAccepted: month.salesAccepted,
      };

      // Add per-SDR data for stacked view
      if (month.bySdr) {
        Object.entries(month.bySdr).forEach(([sdrName, data]) => {
          result[sdrName] = data.meetings;
        });
      }

      return result;
    });
  }, [trends]);

  const sdrNames = useMemo(() => {
    if (!trends?.trends) return [];
    const names = new Set();
    trends.trends.forEach((month) => {
      if (month.bySdr) {
        Object.keys(month.bySdr).forEach((name) => names.add(name));
      }
    });
    return Array.from(names);
  }, [trends]);

  // Handle bar click to show meetings for that month
  const handleBarClick = async (data) => {
    if (!data || !data.activePayload) return;
    const month = data.activePayload[0]?.payload?.month;
    if (!month) return;

    const displayMonth = new Date(month + '-01').toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });

    setLoadingMeetings(true);
    setModalTitle(`Meetings in ${displayMonth}`);
    setModalOpen(true);

    try {
      const response = await fetch(`${API_BASE}/api/sdr/meetings-by-month/${month}`);
      if (!response.ok) throw new Error('Failed to fetch meetings');
      const result = await response.json();
      setModalMeetings(result.meetings || []);
    } catch (err) {
      console.error('Error fetching month meetings:', err);
      setModalMeetings([]);
    } finally {
      setLoadingMeetings(false);
    }
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-800 border border-slate-600 rounded-lg p-3 shadow-lg">
          <p className="text-white font-medium mb-2">{data.displayMonth}</p>
          {viewMode === 'combined' ? (
            <>
              <p className="text-blue-400 text-sm">Total Meetings: {data.totalMeetings}</p>
              <p className="text-emerald-400 text-sm">Completed: {data.completed}</p>
              <p className="text-purple-400 text-sm">Sales Accepted: {data.salesAccepted}</p>
            </>
          ) : (
            payload.map((entry, index) => (
              <p key={index} style={{ color: entry.color }} className="text-sm">
                {entry.name}: {entry.value}
              </p>
            ))
          )}
          <p className="text-slate-500 text-xs mt-2">Click to view meetings →</p>
        </div>
      );
    }
    return null;
  };

  if (!chartData.length) {
    return (
      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-8 text-center">
        <p className="text-slate-400">No trend data available</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Monthly Meetings Trend</h3>
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('combined')}
            className={`px-3 py-1 text-sm rounded-lg transition-colors ${
              viewMode === 'combined'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50'
                : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
            }`}
          >
            Combined
          </button>
          <button
            onClick={() => setViewMode('stacked')}
            className={`px-3 py-1 text-sm rounded-lg transition-colors ${
              viewMode === 'stacked'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50'
                : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
            }`}
          >
            By SDR
          </button>
        </div>
      </div>

      <div style={{ height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} onClick={handleBarClick} style={{ cursor: 'pointer' }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis
              dataKey="displayMonth"
              tick={{ fill: '#9CA3AF', fontSize: 11 }}
              axisLine={{ stroke: '#4B5563' }}
            />
            <YAxis
              tick={{ fill: '#9CA3AF', fontSize: 11 }}
              axisLine={{ stroke: '#4B5563' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ paddingTop: 10 }}
              formatter={(value) => <span style={{ color: '#9CA3AF', fontSize: 12 }}>{value}</span>}
            />

            {viewMode === 'combined' ? (
              <Bar
                dataKey="totalMeetings"
                name="Total Meetings"
                fill="#3B82F6"
                radius={[4, 4, 0, 0]}
              />
            ) : (
              sdrNames.map((sdrName, index) => (
                <Bar
                  key={sdrName}
                  dataKey={sdrName}
                  name={sdrName}
                  stackId="sdr"
                  fill={SDR_COLORS[index % SDR_COLORS.length]}
                />
              ))
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Drill-down Modal */}
      <MeetingsModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        meetings={loadingMeetings ? [] : modalMeetings}
      />
    </div>
  );
}
