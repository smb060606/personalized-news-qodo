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

export function CustomerSegmentationWidget({ data, onUpdateCustomer, enterpriseThreshold = ENTERPRISE_THRESHOLDS.THRESHOLD_5000 }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSegment, setSelectedSegment] = useState(null);
  const [selectedCustomers, setSelectedCustomers] = useState([]);

  // Get standard segment labels based on threshold
  const labels = getSegmentLabels(enterpriseThreshold);

  const segments = {
    [labels.startup]: { count: 0, revenue: 0, customers: [] },
    [labels.midMarket]: { count: 0, revenue: 0, customers: [] },
    [labels.midEnterprise]: { count: 0, revenue: 0, customers: [] },
    [labels.enterprise]: { count: 0, revenue: 0, customers: [] },
  };

  data.forEach(c => {
    const employees = c['Number of Employees'] || 0;
    const revenue = c['Total Amount'] || 0;
    const segmentKey = getSegmentKey(employees, enterpriseThreshold);
    const segmentLabel = labels[segmentKey];

    segments[segmentLabel].count++;
    segments[segmentLabel].revenue += revenue;
    segments[segmentLabel].customers.push(c);
  });

  const chartData = Object.entries(segments).map(([name, { count, revenue, customers }]) => ({
    name: name.split(' ')[0],
    fullName: name,
    count,
    revenue,
    customers,
  }));

  const maxCount = Math.max(...chartData.map(d => d.count));

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleClick = (segmentData) => {
    setSelectedSegment(segmentData.fullName);
    setSelectedCustomers(segmentData.customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
    setModalOpen(true);
  };

  return (
    <Widget title="Customers by Company Size">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {chartData.map((segment, index) => {
          const pct = maxCount > 0 ? (segment.count / maxCount) * 100 : 0;
          return (
            <div
              key={segment.name}
              onClick={() => handleClick(segment)}
              style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '6px 8px', borderRadius: '6px', cursor: 'pointer' }}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <div style={{ width: '70px', flexShrink: 0 }}>
                <span style={{ fontSize: '13px', color: '#111827', fontWeight: '500' }}>{segment.name}</span>
              </div>
              <div style={{ flex: 1, height: '20px', backgroundColor: '#e5e7eb', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', backgroundColor: COLORS[index % COLORS.length], borderRadius: '4px', transition: 'width 0.3s' }} />
              </div>
              <div style={{ width: '40px', textAlign: 'right', flexShrink: 0 }}>
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#111827' }}>{segment.count}</span>
              </div>
            </div>
          );
        })}
      </div>

      <DrillDownModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`${selectedSegment} Companies`}
        data={selectedCustomers}
        columns={defaultCustomerColumns}
        onUpdateCustomer={onUpdateCustomer}
      />
    </Widget>
  );
}
