/**
 * Deals By Stage Chart Widget
 * Shows separate horizontal bar charts for Enterprise and Velocity segments
 * Each segment shows only its specific deal stages
 * Includes drill-down to see deal details and summary stats
 * Segment is auto-populated by HubSpot workflow based on employee count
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

// Color palette for deal stages - progression from early to closed
const STAGE_COLORS = {
  'Discovery': '#60A5FA',                    // blue-400
  'Technical & Compliance Scoping': '#38BDF8', // sky-400
  'Proving Value': '#34D399',                // emerald-400
  'Proof of Value': '#2DD4BF',               // teal-400
  'Negotiation / Paperwork': '#FBBF24',      // amber-400
  'Negotiation & Legal': '#F59E0B',          // amber-500
  'Approvals & Signatures': '#FB923C',       // orange-400
  'Closed Won': '#22C55E',                   // green-500
  'Closed Lost': '#EF4444',                  // red-500
};

const DEFAULT_COLOR = '#64748B';

// Enterprise-specific stages (in order)
const ENTERPRISE_STAGES = [
  'Discovery',
  'Technical & Compliance Scoping',
  'Proof of Value',
  'Negotiation & Legal',
  'Approvals & Signatures',
  'Closed Won',
  'Closed Lost',
];

// Velocity-specific stages (in order)
const VELOCITY_STAGES = [
  'Discovery',
  'Proving Value',
  'Negotiation / Paperwork',
  'Closed Won',
  'Closed Lost',
];

// Segment filter options
const SEGMENT_FILTERS = [
  { value: 'enterprise', label: 'Enterprise' },
  { value: 'velocity', label: 'Velocity' },
  { value: 'blank', label: 'Blank' },
  { value: 'all', label: 'All' },
];

const STAGE_FILTERS = [
  { value: 'all', label: 'All Stages' },
  { value: 'closedWon', label: 'Closed Won' },
  { value: 'closedLost', label: 'Closed Lost' },
  { value: 'active', label: 'Active Pipeline' },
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

// Deal Details Modal for drill-down
function DealsModal({ isOpen, onClose, title, deals, totalValue, showLossReason }) {
  const [expandedDeal, setExpandedDeal] = useState(null);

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
          maxWidth: showLossReason ? '1100px' : '900px',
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
            backgroundColor: showLossReason ? '#fef2f2' : '#f0fdf4',
          }}
        >
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: '600', color: showLossReason ? '#991b1b' : '#166534', margin: 0 }}>
              {title}
            </h2>
            <p style={{ fontSize: '14px', color: showLossReason ? '#dc2626' : '#22c55e', marginTop: '4px' }}>
              {deals.length} deals totaling {formatCurrency(totalValue)}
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
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Segment
                </th>
                {showLossReason && (
                  <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                    Loss Reason
                  </th>
                )}
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Source
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'right', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Amount
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb' }}>
                  Close Date
                </th>
                {showLossReason && (
                  <th style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontWeight: '500', borderBottom: '1px solid #e5e7eb', width: '60px' }}>
                    Details
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {deals.map((deal) => (
                <>
                  <tr
                    key={deal.dealId}
                    style={{
                      borderBottom: expandedDeal === deal.dealId ? 'none' : '1px solid #f3f4f6',
                      backgroundColor: expandedDeal === deal.dealId ? '#fef2f2' : 'transparent'
                    }}
                  >
                    <td style={{ padding: '12px 16px', color: '#111827', fontWeight: '500' }}>
                      {deal.dealName}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <span style={{
                        padding: '4px 8px',
                        fontSize: '12px',
                        borderRadius: '9999px',
                        backgroundColor: deal.segment === 'Enterprise' ? '#dbeafe' : deal.segment === 'Velocity' ? '#fae8ff' : '#f1f5f9',
                        color: deal.segment === 'Enterprise' ? '#1d4ed8' : deal.segment === 'Velocity' ? '#a21caf' : '#64748b',
                      }}>
                        {deal.segment || 'Blank'}
                      </span>
                    </td>
                    {showLossReason && (
                      <td style={{ padding: '12px 16px', textAlign: 'left', maxWidth: '200px' }}>
                        <span style={{
                          padding: '4px 8px',
                          fontSize: '12px',
                          borderRadius: '6px',
                          backgroundColor: '#fee2e2',
                          color: '#991b1b',
                        }}>
                          {deal.lossReason || 'Not Specified'}
                        </span>
                      </td>
                    )}
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: '#111827', fontSize: '12px' }}>
                      {deal.source || 'Not Specified'}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: showLossReason ? '#dc2626' : '#059669', fontWeight: '600' }}>
                      {formatCurrency(deal.amount)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: '#111827' }}>
                      {formatDate(deal.closeDate)}
                    </td>
                    {showLossReason && (
                      <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                        {deal.lossDetails ? (
                          <button
                            onClick={() => setExpandedDeal(expandedDeal === deal.dealId ? null : deal.dealId)}
                            style={{
                              padding: '4px 8px',
                              backgroundColor: expandedDeal === deal.dealId ? '#dc2626' : '#f3f4f6',
                              color: expandedDeal === deal.dealId ? '#ffffff' : '#111827',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '12px',
                            }}
                          >
                            {expandedDeal === deal.dealId ? 'Hide' : 'View'}
                          </button>
                        ) : (
                          <span style={{ color: '#9ca3af', fontSize: '12px' }}>—</span>
                        )}
                      </td>
                    )}
                  </tr>
                  {expandedDeal === deal.dealId && deal.lossDetails && (
                    <tr key={`${deal.dealId}-details`}>
                      <td colSpan={showLossReason ? 7 : 5} style={{
                        padding: '0 16px 16px 16px',
                        backgroundColor: '#fef2f2',
                        borderBottom: '1px solid #fecaca'
                      }}>
                        <div style={{
                          backgroundColor: '#ffffff',
                          border: '1px solid #fecaca',
                          borderRadius: '8px',
                          padding: '12px 16px',
                        }}>
                          <p style={{ fontSize: '12px', color: '#991b1b', fontWeight: '600', marginBottom: '8px' }}>
                            Loss Details:
                          </p>
                          <p style={{ fontSize: '14px', color: '#111827', lineHeight: '1.5', whiteSpace: 'pre-wrap' }}>
                            {deal.lossDetails}
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

// Single segment chart component
function SegmentChart({ title, data, stageFilter, onBarClick, segmentColor, segmentBg }) {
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
          <p style={{ color: '#ffffff', fontWeight: '500', marginBottom: '4px' }}>{d.name}</p>
          <p style={{ color: '#34d399', fontSize: '14px' }}>{formatCurrency(d.value)} ({d.valuePercentage}% of value)</p>
          <p style={{ color: '#e2e8f0', fontSize: '14px' }}>{d.count} deals ({d.percentage}% of deals)</p>
          <p style={{ color: '#cbd5e1', fontSize: '12px', marginTop: '4px' }}>Click to view deals</p>
        </div>
      );
    }
    return null;
  };

  if (!data || data.length === 0) {
    return (
      <div style={{
        backgroundColor: segmentBg,
        borderRadius: '8px',
        padding: '16px',
        border: `1px solid ${segmentColor}20`,
      }}>
        <h4 style={{ fontSize: '14px', fontWeight: '600', color: segmentColor, margin: '0 0 8px 0' }}>
          {title}
        </h4>
        <p style={{ color: '#6b7280', fontSize: '13px' }}>No deals in this segment</p>
      </div>
    );
  }

  const totalValue = data.reduce((sum, s) => sum + s.value, 0);
  const totalCount = data.reduce((sum, s) => sum + s.count, 0);

  return (
    <div style={{
      backgroundColor: segmentBg,
      borderRadius: '8px',
      padding: '16px',
      border: `1px solid ${segmentColor}20`,
    }}>
      <div style={{ marginBottom: '12px' }}>
        <h4 style={{ fontSize: '14px', fontWeight: '600', color: segmentColor, margin: '0 0 4px 0' }}>
          {title}
        </h4>
        <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>
          {totalCount} deals | {formatCurrency(totalValue)}
        </p>
      </div>
      <div style={{ height: Math.max(150, data.length * 40) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: '#111827', fontSize: 10 }}
              axisLine={{ stroke: '#d1d5db' }}
              tickFormatter={(value) => formatCurrency(value)}
            />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fill: '#111827', fontSize: 10 }}
              axisLine={{ stroke: '#d1d5db' }}
              width={140}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar
              dataKey="value"
              radius={[0, 4, 4, 0]}
              onClick={(data) => onBarClick(data)}
              style={{ cursor: 'pointer' }}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} style={{ cursor: 'pointer' }} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function DealsByStageChart({ forceRefresh = false }) {
  const [enterpriseData, setEnterpriseData] = useState(null);
  const [velocityData, setVelocityData] = useState(null);
  const [blankData, setBlankData] = useState(null);
  const [allData, setAllData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalDeals, setModalDeals] = useState([]);
  const [modalTotalValue, setModalTotalValue] = useState(0);
  const [showLossReason, setShowLossReason] = useState(false);
  const [segmentFilter, setSegmentFilter] = useState('enterprise');
  const [stageFilter, setStageFilter] = useState('all');

  // Fetch all segment data
  const fetchData = useCallback(async (refresh = false) => {
    try {
      setLoading(true);
      setError(null);

      const refreshParam = refresh ? '&refresh=true' : '';

      // Fetch all segments in parallel
      const [enterpriseRes, velocityRes, blankRes, allRes] = await Promise.all([
        fetch(`${API_BASE}/api/enterprise/deals-by-stage?segment=enterprise${refreshParam}`),
        fetch(`${API_BASE}/api/enterprise/deals-by-stage?segment=velocity${refreshParam}`),
        fetch(`${API_BASE}/api/enterprise/deals-by-stage?segment=blank${refreshParam}`),
        fetch(`${API_BASE}/api/enterprise/deals-by-stage?segment=all${refreshParam}`),
      ]);

      if (!enterpriseRes.ok || !velocityRes.ok || !blankRes.ok || !allRes.ok) {
        throw new Error('Failed to fetch data');
      }

      const [enterprise, velocity, blank, all] = await Promise.all([
        enterpriseRes.json(),
        velocityRes.json(),
        blankRes.json(),
        allRes.json(),
      ]);

      setEnterpriseData(enterprise);
      setVelocityData(velocity);
      setBlankData(blank);
      setAllData(all);
    } catch (err) {
      console.error('Error fetching deals by stage:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(forceRefresh);
  }, [fetchData, forceRefresh]);

  // Process Enterprise chart data - filter to Enterprise-specific stages only
  const enterpriseChartData = useMemo(() => {
    if (!enterpriseData?.stages) return [];

    // Filter to only Enterprise-specific stages
    let filteredStages = enterpriseData.stages.filter(s => ENTERPRISE_STAGES.includes(s.stage));

    // Apply stage filter
    if (stageFilter === 'closedWon') {
      filteredStages = filteredStages.filter(s => s.stage === 'Closed Won');
    } else if (stageFilter === 'closedLost') {
      filteredStages = filteredStages.filter(s => s.stage === 'Closed Lost');
    } else if (stageFilter === 'active') {
      filteredStages = filteredStages.filter(s => s.stage !== 'Closed Won' && s.stage !== 'Closed Lost');
    }

    // Recalculate percentages based on filtered data
    const totalValue = filteredStages.reduce((sum, s) => sum + s.amount, 0);
    const totalCount = filteredStages.reduce((sum, s) => sum + s.count, 0);

    return filteredStages.map((s) => ({
      name: s.stage,
      value: s.amount,
      count: s.count,
      percentage: totalCount > 0 ? ((s.count / totalCount) * 100).toFixed(1) : '0.0',
      valuePercentage: totalValue > 0 ? ((s.amount / totalValue) * 100).toFixed(1) : '0.0',
      deals: s.deals.map(d => ({ ...d, segment: 'Enterprise' })),
      color: STAGE_COLORS[s.stage] || DEFAULT_COLOR,
    }));
  }, [enterpriseData, stageFilter]);

  // Process Velocity chart data - filter to Velocity-specific stages only
  const velocityChartData = useMemo(() => {
    if (!velocityData?.stages) return [];

    // Filter to only Velocity-specific stages
    let filteredStages = velocityData.stages.filter(s => VELOCITY_STAGES.includes(s.stage));

    // Apply stage filter
    if (stageFilter === 'closedWon') {
      filteredStages = filteredStages.filter(s => s.stage === 'Closed Won');
    } else if (stageFilter === 'closedLost') {
      filteredStages = filteredStages.filter(s => s.stage === 'Closed Lost');
    } else if (stageFilter === 'active') {
      filteredStages = filteredStages.filter(s => s.stage !== 'Closed Won' && s.stage !== 'Closed Lost');
    }

    // Recalculate percentages based on filtered data
    const totalValue = filteredStages.reduce((sum, s) => sum + s.amount, 0);
    const totalCount = filteredStages.reduce((sum, s) => sum + s.count, 0);

    return filteredStages.map((s) => ({
      name: s.stage,
      value: s.amount,
      count: s.count,
      percentage: totalCount > 0 ? ((s.count / totalCount) * 100).toFixed(1) : '0.0',
      valuePercentage: totalValue > 0 ? ((s.amount / totalValue) * 100).toFixed(1) : '0.0',
      deals: s.deals.map(d => ({ ...d, segment: 'Velocity' })),
      color: STAGE_COLORS[s.stage] || DEFAULT_COLOR,
    }));
  }, [velocityData, stageFilter]);

  // Process Blank segment chart data - show all stages
  const blankChartData = useMemo(() => {
    if (!blankData?.stages) return [];

    let filteredStages = [...blankData.stages];

    // Apply stage filter
    if (stageFilter === 'closedWon') {
      filteredStages = filteredStages.filter(s => s.stage === 'Closed Won');
    } else if (stageFilter === 'closedLost') {
      filteredStages = filteredStages.filter(s => s.stage === 'Closed Lost');
    } else if (stageFilter === 'active') {
      filteredStages = filteredStages.filter(s => s.stage !== 'Closed Won' && s.stage !== 'Closed Lost');
    }

    const totalValue = filteredStages.reduce((sum, s) => sum + s.amount, 0);
    const totalCount = filteredStages.reduce((sum, s) => sum + s.count, 0);

    return filteredStages.map((s) => ({
      name: s.stage,
      value: s.amount,
      count: s.count,
      percentage: totalCount > 0 ? ((s.count / totalCount) * 100).toFixed(1) : '0.0',
      valuePercentage: totalValue > 0 ? ((s.amount / totalValue) * 100).toFixed(1) : '0.0',
      deals: s.deals.map(d => ({ ...d, segment: 'Blank' })),
      color: STAGE_COLORS[s.stage] || DEFAULT_COLOR,
    }));
  }, [blankData, stageFilter]);

  // Process All segments chart data - show all stages
  const allChartData = useMemo(() => {
    if (!allData?.stages) return [];

    let filteredStages = [...allData.stages];

    // Apply stage filter
    if (stageFilter === 'closedWon') {
      filteredStages = filteredStages.filter(s => s.stage === 'Closed Won');
    } else if (stageFilter === 'closedLost') {
      filteredStages = filteredStages.filter(s => s.stage === 'Closed Lost');
    } else if (stageFilter === 'active') {
      filteredStages = filteredStages.filter(s => s.stage !== 'Closed Won' && s.stage !== 'Closed Lost');
    }

    const totalValue = filteredStages.reduce((sum, s) => sum + s.amount, 0);
    const totalCount = filteredStages.reduce((sum, s) => sum + s.count, 0);

    return filteredStages.map((s) => ({
      name: s.stage,
      value: s.amount,
      count: s.count,
      percentage: totalCount > 0 ? ((s.count / totalCount) * 100).toFixed(1) : '0.0',
      valuePercentage: totalValue > 0 ? ((s.amount / totalValue) * 100).toFixed(1) : '0.0',
      deals: s.deals,
      color: STAGE_COLORS[s.stage] || DEFAULT_COLOR,
    }));
  }, [allData, stageFilter]);

  // Summary stats based on selected segment filter
  const combinedSummary = useMemo(() => {
    const emptySummary = { closedWon: { count: 0, value: 0 }, closedLost: { count: 0, value: 0 }, active: { count: 0, value: 0 } };

    if (segmentFilter === 'enterprise') {
      return enterpriseData?.summary || emptySummary;
    } else if (segmentFilter === 'velocity') {
      return velocityData?.summary || emptySummary;
    } else if (segmentFilter === 'blank') {
      return blankData?.summary || emptySummary;
    } else {
      // 'all' - use the allData summary which includes everything
      return allData?.summary || emptySummary;
    }
  }, [enterpriseData, velocityData, blankData, allData, segmentFilter]);

  // Totals based on selected segment filter
  const combinedTotals = useMemo(() => {
    if (segmentFilter === 'enterprise') {
      return { total: enterpriseData?.total || 0, totalValue: enterpriseData?.totalValue || 0 };
    } else if (segmentFilter === 'velocity') {
      return { total: velocityData?.total || 0, totalValue: velocityData?.totalValue || 0 };
    } else if (segmentFilter === 'blank') {
      return { total: blankData?.total || 0, totalValue: blankData?.totalValue || 0 };
    } else {
      // 'all' - use the allData totals which include everything
      return { total: allData?.total || 0, totalValue: allData?.totalValue || 0 };
    }
  }, [enterpriseData, velocityData, blankData, allData, segmentFilter]);

  const handleBarClick = (entry, segment) => {
    if (!entry || !entry.deals) return;
    const isClosedLost = entry.name === 'Closed Lost';
    setModalTitle(`${segment} - ${entry.name} Deals`);
    setModalDeals(entry.deals);
    setModalTotalValue(entry.value);
    setShowLossReason(isClosedLost);
    setModalOpen(true);
  };

  const handleSummaryCardClick = (filterType) => {
    setStageFilter(stageFilter === filterType ? 'all' : filterType);
  };

  if (loading) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500 mx-auto"></div>
        <p style={{ marginTop: '16px', color: '#6b7280' }}>Loading deals by stage...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
        <p style={{ color: '#dc2626' }}>Error: {error}</p>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', margin: 0 }}>Deals by Stage</h3>
          <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px' }}>
            {combinedTotals.total} deals | {formatCurrency(combinedTotals.totalValue)} total value
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #d1d5db' }}>
            {SEGMENT_FILTERS.map((filter) => (
              <button
                key={filter.value}
                onClick={() => setSegmentFilter(filter.value)}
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

      {/* Summary Cards - Clickable to filter chart */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '16px' }}>
        <div
          style={{
            borderRadius: '8px',
            padding: '12px',
            cursor: 'pointer',
            transition: 'all 0.2s',
            backgroundColor: stageFilter === 'closedWon' ? '#d1fae5' : '#f0fdf4',
            border: stageFilter === 'closedWon' ? '2px solid #10b981' : '1px solid #a7f3d0',
          }}
          onClick={() => handleSummaryCardClick('closedWon')}
        >
          <p style={{ color: '#059669', fontSize: '12px', fontWeight: '500' }}>
            Closed Won {stageFilter === 'closedWon' && '(filtered)'}
          </p>
          <p style={{ color: '#111827', fontSize: '18px', fontWeight: '600' }}>{formatCurrency(combinedSummary?.closedWon?.value || 0)}</p>
          <p style={{ color: '#10b981', fontSize: '12px' }}>{combinedSummary?.closedWon?.count || 0} deals</p>
        </div>
        <div
          style={{
            borderRadius: '8px',
            padding: '12px',
            cursor: 'pointer',
            transition: 'all 0.2s',
            backgroundColor: stageFilter === 'closedLost' ? '#fee2e2' : '#fef2f2',
            border: stageFilter === 'closedLost' ? '2px solid #ef4444' : '1px solid #fecaca',
          }}
          onClick={() => handleSummaryCardClick('closedLost')}
        >
          <p style={{ color: '#dc2626', fontSize: '12px', fontWeight: '500' }}>
            Closed Lost {stageFilter === 'closedLost' && '(filtered)'}
          </p>
          <p style={{ color: '#111827', fontSize: '18px', fontWeight: '600' }}>{formatCurrency(combinedSummary?.closedLost?.value || 0)}</p>
          <p style={{ color: '#ef4444', fontSize: '12px' }}>{combinedSummary?.closedLost?.count || 0} deals</p>
        </div>
        <div
          style={{
            borderRadius: '8px',
            padding: '12px',
            cursor: 'pointer',
            transition: 'all 0.2s',
            backgroundColor: stageFilter === 'active' ? '#dbeafe' : '#eff6ff',
            border: stageFilter === 'active' ? '2px solid #3b82f6' : '1px solid #bfdbfe',
          }}
          onClick={() => handleSummaryCardClick('active')}
        >
          <p style={{ color: '#2563eb', fontSize: '12px', fontWeight: '500' }}>
            Active Pipeline {stageFilter === 'active' && '(filtered)'}
          </p>
          <p style={{ color: '#111827', fontSize: '18px', fontWeight: '600' }}>{formatCurrency(combinedSummary?.active?.value || 0)}</p>
          <p style={{ color: '#3b82f6', fontSize: '12px' }}>{combinedSummary?.active?.count || 0} deals</p>
        </div>
      </div>

      {/* Clear filter button when filtered */}
      {stageFilter !== 'all' && (
        <div style={{ marginBottom: '12px' }}>
          <button
            onClick={() => setStageFilter('all')}
            style={{
              padding: '4px 10px',
              fontSize: '11px',
              backgroundColor: '#f3f4f6',
              color: '#374151',
              border: '1px solid #d1d5db',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            Clear filter - Show all stages
          </button>
        </div>
      )}

      {/* Charts based on segment filter */}
      {segmentFilter === 'all' ? (
        <SegmentChart
          title="All Segments - Stages"
          data={allChartData}
          stageFilter={stageFilter}
          onBarClick={(entry) => handleBarClick(entry, 'All')}
          segmentColor="#059669"
          segmentBg="#ecfdf5"
        />
      ) : segmentFilter === 'enterprise' ? (
        <SegmentChart
          title="Enterprise Stages"
          data={enterpriseChartData}
          stageFilter={stageFilter}
          onBarClick={(entry) => handleBarClick(entry, 'Enterprise')}
          segmentColor="#1d4ed8"
          segmentBg="#eff6ff"
        />
      ) : segmentFilter === 'velocity' ? (
        <SegmentChart
          title="Velocity Stages"
          data={velocityChartData}
          stageFilter={stageFilter}
          onBarClick={(entry) => handleBarClick(entry, 'Velocity')}
          segmentColor="#a21caf"
          segmentBg="#fdf4ff"
        />
      ) : (
        <SegmentChart
          title="Blank Segment - Stages"
          data={blankChartData}
          stageFilter={stageFilter}
          onBarClick={(entry) => handleBarClick(entry, 'Blank')}
          segmentColor="#64748b"
          segmentBg="#f8fafc"
        />
      )}

      {/* Drill-down Modal */}
      <DealsModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        deals={modalDeals}
        totalValue={modalTotalValue}
        showLossReason={showLossReason}
      />
    </div>
  );
}
