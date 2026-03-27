import { useState } from 'react';
import { Widget } from './Widget';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';

export function MultiDealCustomersWidget({ data, onUpdateCustomer }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalData, setModalData] = useState([]);

  // Categorize customers by deal count
  const singleDeal = data.filter(c => (c['Deal Count'] || 0) === 1);
  const multiDeal = data.filter(c => (c['Deal Count'] || 0) > 1);

  const singleDealRevenue = singleDeal.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0);
  const multiDealRevenue = multiDeal.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0);
  const totalRevenue = singleDealRevenue + multiDealRevenue;

  // Customers with 3+ deals (super expanders)
  const superExpanders = multiDeal.filter(c => (c['Deal Count'] || 0) >= 3);

  // Top expanders (multi-deal customers sorted by revenue)
  const topExpanders = [...multiDeal]
    .sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0))
    .slice(0, 4);

  // "Others" with 3+ deals not in top 4
  const topExpanderNames = new Set(topExpanders.map(c => c['Company name']));
  const otherSuperExpanders = superExpanders.filter(c => !topExpanderNames.has(c['Company name']));
  const othersRevenue = otherSuperExpanders.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleCategoryClick = (category) => {
    if (category === 'multi') {
      setModalTitle('Multi-Deal Customers (Expanders)');
      setModalData(multiDeal.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
    } else if (category === 'others') {
      setModalTitle('Other Customers with 3+ Deals');
      setModalData(otherSuperExpanders.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
    } else {
      setModalTitle('Single-Deal Customers');
      setModalData(singleDeal.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
    }
    setModalOpen(true);
  };

  const multiPct = totalRevenue > 0 ? ((multiDealRevenue / totalRevenue) * 100).toFixed(0) : 0;
  const singlePct = totalRevenue > 0 ? ((singleDealRevenue / totalRevenue) * 100).toFixed(0) : 0;

  return (
    <Widget title="Expansion Analysis">
      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
        {/* Multi-deal card */}
        <div
          onClick={() => handleCategoryClick('multi')}
          style={{
            flex: 1,
            padding: '12px',
            backgroundColor: '#ecfdf5',
            borderRadius: '8px',
            cursor: 'pointer',
            borderLeft: '4px solid #10b981',
          }}
          onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#d1fae5'}
          onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#ecfdf5'}
        >
          <div style={{ fontSize: '20px', fontWeight: '700', color: '#059669' }}>{multiDeal.length}</div>
          <div style={{ fontSize: '12px', color: '#111827', marginBottom: '4px' }}>Multi-Deal</div>
          <div style={{ fontSize: '13px', fontWeight: '600', color: '#059669' }}>{formatCurrency(multiDealRevenue)}</div>
          <div style={{ fontSize: '11px', color: '#111827' }}>{multiPct}% of revenue</div>
        </div>

        {/* Single-deal card */}
        <div
          onClick={() => handleCategoryClick('single')}
          style={{
            flex: 1,
            padding: '12px',
            backgroundColor: '#f9fafb',
            borderRadius: '8px',
            cursor: 'pointer',
            borderLeft: '4px solid #9ca3af',
          }}
          onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
          onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
        >
          <div style={{ fontSize: '20px', fontWeight: '700', color: '#111827' }}>{singleDeal.length}</div>
          <div style={{ fontSize: '12px', color: '#111827', marginBottom: '4px' }}>Single-Deal</div>
          <div style={{ fontSize: '13px', fontWeight: '600', color: '#111827' }}>{formatCurrency(singleDealRevenue)}</div>
          <div style={{ fontSize: '11px', color: '#111827' }}>{singlePct}% of revenue</div>
        </div>
      </div>

      {/* Top expanders list */}
      <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '12px' }}>
        <div style={{ fontSize: '12px', color: '#111827', marginBottom: '8px', fontWeight: '500' }}>Top Expanders</div>
        {topExpanders.map((customer, index) => (
          <div
            key={index}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '4px 0',
              fontSize: '12px',
            }}
          >
            <span style={{ color: '#111827', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {customer['Company name']}
            </span>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span style={{ color: '#111827' }}>{customer['Deal Count']} deals</span>
              <span style={{ color: '#059669', fontWeight: '500' }}>{formatCurrency(customer['Total Amount'] || 0)}</span>
            </div>
          </div>
        ))}
        {/* Others row - clickable */}
        {otherSuperExpanders.length > 0 && (
          <div
            onClick={() => handleCategoryClick('others')}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '6px 8px',
              fontSize: '12px',
              marginTop: '4px',
              backgroundColor: '#f3f4f6',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#e5e7eb'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
          >
            <span style={{ color: '#111827', fontWeight: '500' }}>
              Others (3+ deals)
            </span>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span style={{ color: '#111827' }}>{otherSuperExpanders.length} customers</span>
              <span style={{ color: '#059669', fontWeight: '500' }}>{formatCurrency(othersRevenue)}</span>
            </div>
          </div>
        )}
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
