import { useState } from 'react';
import { Widget } from './Widget';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';

export function CustomMetricWidget({ data }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedOwner, setSelectedOwner] = useState(null);
  const [selectedCustomers, setSelectedCustomers] = useState([]);

  const ownerStats = {};
  const ownerCustomers = {};
  data.forEach(c => {
    const owner = c['Deal owner'] || 'Unknown';
    if (!ownerStats[owner]) {
      ownerStats[owner] = { revenue: 0, dealCount: 0 };
    }
    ownerStats[owner].revenue += (c['Total Amount'] || 0);
    ownerStats[owner].dealCount += (c['Deal Count'] || 0);
    if (!ownerCustomers[owner]) ownerCustomers[owner] = [];
    ownerCustomers[owner].push(c);
  });

  const topOwners = Object.entries(ownerStats)
    .map(([owner, stats]) => ({
      owner,
      revenue: stats.revenue,
      dealCount: stats.dealCount,
      avgDealSize: stats.dealCount > 0 ? stats.revenue / stats.dealCount : 0,
      customerCount: ownerCustomers[owner]?.length || 0
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleClick = (ownerName) => {
    setSelectedOwner(ownerName);
    const customers = ownerCustomers[ownerName] || [];
    setSelectedCustomers(customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
    setModalOpen(true);
  };

  return (
    <Widget title="Top Deal Owners">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {/* Header row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 8px', borderBottom: '1px solid #e5e7eb', margin: '0 -8px' }}>
          <span style={{ fontSize: '11px', color: '#111827', fontWeight: '500' }}>REP</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <span style={{ fontSize: '11px', color: '#111827', fontWeight: '500', width: '50px', textAlign: 'right' }}>DEALS</span>
            <span style={{ fontSize: '11px', color: '#111827', fontWeight: '500', width: '55px', textAlign: 'right' }}>AVG SIZE</span>
            <span style={{ fontSize: '11px', color: '#111827', fontWeight: '500', width: '60px', textAlign: 'right' }}>REVENUE</span>
          </div>
        </div>
        {topOwners.map((ownerData, index) => (
          <div
            key={index}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 8px', borderBottom: index < topOwners.length - 1 ? '1px solid #f3f4f6' : 'none', cursor: 'pointer', borderRadius: '6px', margin: '0 -8px' }}
            onClick={() => handleClick(ownerData.owner)}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ width: '20px', height: '20px', borderRadius: '50%', backgroundColor: '#dbeafe', color: '#3b82f6', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '500' }}>
                {index + 1}
              </span>
              <span style={{ fontSize: '14px', color: '#111827', maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ownerData.owner}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <span style={{ fontSize: '12px', color: '#111827', width: '50px', textAlign: 'right' }}>{ownerData.dealCount}</span>
              <span style={{ fontSize: '12px', color: '#8b5cf6', fontWeight: '500', width: '55px', textAlign: 'right' }}>{formatCurrency(ownerData.avgDealSize)}</span>
              <span style={{ fontSize: '14px', fontWeight: '600', color: '#059669', width: '60px', textAlign: 'right' }}>{formatCurrency(ownerData.revenue)}</span>
            </div>
          </div>
        ))}
      </div>

      <DrillDownModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`${selectedOwner}'s Deals`}
        data={selectedCustomers}
        columns={defaultCustomerColumns}
      />
    </Widget>
  );
}
