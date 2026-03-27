import { useState } from 'react';
import { Widget } from './Widget';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';

export function RevenueWidget({ data, hideTop20Metric = false }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalData, setModalData] = useState([]);

  const totalRevenue = data.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0);
  const totalDeals = data.reduce((sum, c) => sum + (c['Deal Count'] || 0), 0);
  const avgDealSize = totalDeals > 0 ? totalRevenue / totalDeals : 0;

  // Calculate average revenue of top 20% customers
  const sortedByRevenue = [...data].map(c => c['Total Amount'] || 0).sort((a, b) => b - a);
  const top20Count = Math.max(1, Math.ceil(sortedByRevenue.length * 0.20));
  const top20Revenues = sortedByRevenue.slice(0, top20Count);
  const avgTop20Revenue = top20Revenues.length > 0
    ? top20Revenues.reduce((sum, r) => sum + r, 0) / top20Revenues.length
    : 0;

  const formatCurrency = (value) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(2)}M`;
    } else if (value >= 1000) {
      return `$${(value / 1000).toFixed(1)}K`;
    }
    return `$${value.toFixed(0)}`;
  };

  const handleRevenueClick = () => {
    setModalTitle('All Companies by Revenue');
    setModalData([...data].sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
    setModalOpen(true);
  };

  const handleDealsClick = () => {
    setModalTitle('All Companies by Deal Count');
    setModalData([...data].sort((a, b) => (b['Deal Count'] || 0) - (a['Deal Count'] || 0)));
    setModalOpen(true);
  };

  const handleAvgClick = () => {
    const companiesWithDeals = data.filter(c => (c['Deal Count'] || 0) > 0);
    const withAvg = companiesWithDeals.map(c => ({
      ...c,
      avgDealSize: (c['Total Amount'] || 0) / (c['Deal Count'] || 1),
    })).sort((a, b) => b.avgDealSize - a.avgDealSize);
    setModalTitle('Companies by Avg Deal Size');
    setModalData(withAvg);
    setModalOpen(true);
  };

  const handleTop20Click = () => {
    // Show top 20% companies by revenue
    const sorted = [...data].sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0));
    const top20Count = Math.max(1, Math.ceil(sorted.length * 0.20));
    setModalTitle(`Top 20% Companies by Revenue (${top20Count} companies)`);
    setModalData(sorted.slice(0, top20Count));
    setModalOpen(true);
  };

  return (
    <Widget title="Revenue">
      <div style={{ textAlign: 'center' }}>
        <div
          style={{ fontSize: '48px', fontWeight: '700', color: '#059669', marginBottom: '8px', cursor: 'pointer' }}
          onClick={handleRevenueClick}
          onMouseOver={(e) => e.currentTarget.style.color = '#10b981'}
          onMouseOut={(e) => e.currentTarget.style.color = '#059669'}
        >
          {formatCurrency(totalRevenue)}
        </div>
        <div style={{ color: '#111827', fontSize: '14px' }}>Total Revenue</div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #e5e7eb' }}>
          <div
            style={{ cursor: 'pointer', padding: '4px 8px', borderRadius: '6px' }}
            onClick={handleDealsClick}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          >
            <div style={{ fontSize: '18px', fontWeight: '600', color: '#3b82f6' }}>{totalDeals.toLocaleString()}</div>
            <div style={{ fontSize: '11px', color: '#111827' }}>Deals</div>
          </div>
          <div
            style={{ cursor: 'pointer', padding: '4px 8px', borderRadius: '6px' }}
            onClick={handleAvgClick}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          >
            <div style={{ fontSize: '18px', fontWeight: '600', color: '#f59e0b' }}>
              {formatCurrency(avgDealSize)}
            </div>
            <div style={{ fontSize: '11px', color: '#111827' }}>Avg Rev</div>
          </div>
          {!hideTop20Metric && (
            <div
              style={{ cursor: 'pointer', padding: '4px 8px', borderRadius: '6px' }}
              onClick={handleTop20Click}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <div style={{ fontSize: '18px', fontWeight: '600', color: '#8b5cf6' }}>
                {formatCurrency(avgTop20Revenue)}
              </div>
              <div style={{ fontSize: '11px', color: '#111827' }}>Avg Top 20%</div>
            </div>
          )}
        </div>
      </div>

      <DrillDownModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        data={modalData}
        columns={defaultCustomerColumns}
      />
    </Widget>
  );
}
