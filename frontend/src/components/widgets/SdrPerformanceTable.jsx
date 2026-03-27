/**
 * SDR Performance Table Widget
 * Shows per-SDR breakdown with sortable columns
 * Includes drill-down to see individual SDR meetings
 */

import { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';

const API_BASE = import.meta.env.VITE_API_URL || '';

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

export function SdrPerformanceTable({ stats, showLast30Days = false }) {
  const [sortField, setSortField] = useState('activePipeline');
  const [sortDirection, setSortDirection] = useState('desc');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalMeetings, setModalMeetings] = useState([]);
  const [loadingMeetings, setLoadingMeetings] = useState(false);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const sortedSdrs = useMemo(() => {
    if (!stats?.sdrs) return [];

    return [...stats.sdrs].sort((a, b) => {
      let aVal, bVal;

      if (showLast30Days) {
        aVal = a.last30Days?.[sortField] ?? a[sortField];
        bVal = b.last30Days?.[sortField] ?? b[sortField];
      } else {
        aVal = a[sortField];
        bVal = b[sortField];
      }

      // Handle string vs number
      if (typeof aVal === 'string') {
        aVal = parseFloat(aVal) || 0;
      }
      if (typeof bVal === 'string') {
        bVal = parseFloat(bVal) || 0;
      }

      return sortDirection === 'desc' ? bVal - aVal : aVal - bVal;
    });
  }, [stats?.sdrs, sortField, sortDirection, showLast30Days]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'desc' ? 'asc' : 'desc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  // Handle SDR row click to show meetings
  const handleSdrClick = async (sdrName) => {
    setLoadingMeetings(true);
    setModalTitle(`${sdrName} Meetings`);
    setModalOpen(true);

    try {
      const response = await fetch(`${API_BASE}/api/sdr/meetings/${encodeURIComponent(sdrName)}`);
      if (!response.ok) throw new Error('Failed to fetch meetings');
      const data = await response.json();
      setModalMeetings(data.meetings || []);
    } catch (err) {
      console.error('Error fetching SDR meetings:', err);
      setModalMeetings([]);
    } finally {
      setLoadingMeetings(false);
    }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <span className="text-slate-600 ml-1">&#8597;</span>;
    return sortDirection === 'desc'
      ? <span className="text-emerald-400 ml-1">&#9660;</span>
      : <span className="text-emerald-400 ml-1">&#9650;</span>;
  };

  if (!stats?.sdrs?.length) {
    return (
      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-8 text-center">
        <p className="text-slate-400">No SDR data available</p>
      </div>
    );
  }

  const columns = [
    { key: 'name', label: 'SDR', align: 'left', sortable: true },
    { key: 'totalMeetings', label: 'Meetings', align: 'center', sortable: true },
    { key: 'completed', label: 'Completed', align: 'center', sortable: true },
    { key: 'salesAccepted', label: 'Sales Accepted', align: 'center', sortable: true },
    { key: 'activePipeline', label: 'Pipeline', align: 'right', sortable: true },
    { key: 'closedWonRevenue', label: 'Closed Won', align: 'right', sortable: true },
  ];

  // Calculate totals
  const totals = sortedSdrs.reduce((acc, sdr) => {
    const data = showLast30Days ? sdr.last30Days : sdr;
    return {
      totalMeetings: acc.totalMeetings + (data?.totalMeetings || sdr.totalMeetings || 0),
      completed: acc.completed + (data?.completed || sdr.completed || 0),
      salesAccepted: acc.salesAccepted + (data?.salesAccepted || sdr.salesAccepted || 0),
      activePipeline: acc.activePipeline + (sdr.activePipeline || 0),
      closedWonRevenue: acc.closedWonRevenue + (sdr.closedWonRevenue || 0),
    };
  }, { totalMeetings: 0, completed: 0, salesAccepted: 0, activePipeline: 0, closedWonRevenue: 0 });

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-slate-700/50">
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.sortable && handleSort(col.key)}
                  className={`px-4 py-3 text-xs font-semibold text-slate-300 uppercase tracking-wider ${
                    col.align === 'left' ? 'text-left' : col.align === 'right' ? 'text-right' : 'text-center'
                  } ${col.sortable ? 'cursor-pointer hover:bg-slate-600/50' : ''}`}
                >
                  {col.label}
                  {col.sortable && <SortIcon field={col.key} />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {sortedSdrs.map((sdr, index) => {
              const data = showLast30Days ? sdr.last30Days : sdr;
              return (
                <tr
                  key={sdr.name}
                  onClick={() => handleSdrClick(sdr.name)}
                  className="hover:bg-slate-700/30 transition-colors cursor-pointer"
                  title="Click to view meetings"
                >
                  <td className="px-4 py-3 text-white font-medium">{sdr.name}</td>
                  <td className="px-4 py-3 text-center text-slate-300">
                    {(data?.totalMeetings || sdr.totalMeetings || 0).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-center text-emerald-400">
                    {(data?.completed || sdr.completed || 0).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-center text-purple-400">
                    {(data?.salesAccepted || sdr.salesAccepted || 0).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right text-cyan-400 font-medium">
                    {formatCurrency(sdr.activePipeline || 0)}
                  </td>
                  <td className="px-4 py-3 text-right text-emerald-400 font-medium">
                    {formatCurrency(sdr.closedWonRevenue || 0)}
                  </td>
                </tr>
              );
            })}
            {/* Totals row */}
            <tr className="bg-slate-700/50 font-semibold">
              <td className="px-4 py-3 text-white">TOTAL</td>
              <td className="px-4 py-3 text-center text-white">{totals.totalMeetings.toLocaleString()}</td>
              <td className="px-4 py-3 text-center text-emerald-400">{totals.completed.toLocaleString()}</td>
              <td className="px-4 py-3 text-center text-purple-400">{totals.salesAccepted.toLocaleString()}</td>
              <td className="px-4 py-3 text-right text-cyan-400">{formatCurrency(totals.activePipeline)}</td>
              <td className="px-4 py-3 text-right text-emerald-400">{formatCurrency(totals.closedWonRevenue)}</td>
            </tr>
          </tbody>
        </table>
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
