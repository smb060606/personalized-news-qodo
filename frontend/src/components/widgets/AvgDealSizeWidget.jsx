import { useState } from 'react';
import { Widget } from './Widget';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';
import { getSegmentLabels, getSegmentKey, SEGMENT_COLORS, ENTERPRISE_THRESHOLDS } from '../../services/api';

const COLORS = [
  SEGMENT_COLORS.startup,
  SEGMENT_COLORS.midMarket,
  SEGMENT_COLORS.midEnterprise,
  SEGMENT_COLORS.enterprise,
];

export function AvgDealSizeWidget({ data, onUpdateCustomer, enterpriseThreshold = ENTERPRISE_THRESHOLDS.THRESHOLD_5000 }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalData, setModalData] = useState([]);

  // Get standard segment labels based on threshold
  const labels = getSegmentLabels(enterpriseThreshold);

  // Segment by employee count using centralized classification
  const segments = {
    [labels.startup]: { customers: [], totalRevenue: 0, totalDeals: 0 },
    [labels.midMarket]: { customers: [], totalRevenue: 0, totalDeals: 0 },
    [labels.midEnterprise]: { customers: [], totalRevenue: 0, totalDeals: 0 },
    [labels.enterprise]: { customers: [], totalRevenue: 0, totalDeals: 0 },
  };

  data.forEach(c => {
    const employees = c['Number of Employees'] || 0;
    const revenue = c['Total Amount'] || 0;
    const deals = c['Deal Count'] || 0;

    const segmentKey = getSegmentKey(employees, enterpriseThreshold);
    const segmentLabel = labels[segmentKey];

    segments[segmentLabel].customers.push(c);
    segments[segmentLabel].totalRevenue += revenue;
    segments[segmentLabel].totalDeals += deals;
  });

  const segmentData = Object.entries(segments).map(([name, data]) => ({
    name: name.split(' ')[0], // Extract just "Startup", "Mid-Market", etc.
    fullName: name,
    avgDealSize: data.totalDeals > 0 ? data.totalRevenue / data.totalDeals : 0,
    totalRevenue: data.totalRevenue,
    totalDeals: data.totalDeals,
    customerCount: data.customers.length,
    customers: data.customers,
  }));

  const maxAvg = Math.max(...segmentData.map(s => s.avgDealSize));

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(1)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleClick = (segment) => {
    setModalTitle(`${segment.fullName} Customers`);
    setModalData(segment.customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
    setModalOpen(true);
  };

  return (
    <Widget title="Avg Deal Size by Segment">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {segmentData.map((segment, index) => {
          const pct = maxAvg > 0 ? (segment.avgDealSize / maxAvg) * 100 : 0;
          return (
            <div
              key={segment.name}
              onClick={() => handleClick(segment)}
              style={{ cursor: 'pointer', padding: '8px', borderRadius: '8px', backgroundColor: '#f9fafb' }}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '13px', fontWeight: '500', color: '#111827' }}>{segment.name}</span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#059669' }}>{formatCurrency(segment.avgDealSize)}</span>
              </div>
              <div style={{ height: '8px', backgroundColor: '#e5e7eb', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', backgroundColor: COLORS[index], borderRadius: '4px', transition: 'width 0.3s' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px', fontSize: '11px', color: '#111827' }}>
                <span>{segment.customerCount} companies</span>
                <span>{segment.totalDeals} deals</span>
              </div>
            </div>
          );
        })}
      </div>

      <DrillDownModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        data={modalData}
        columns={defaultCustomerColumns}
        onUpdateCustomer={onUpdateCustomer}
      />
    </Widget>
  );
}
