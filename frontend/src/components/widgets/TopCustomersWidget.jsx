import { useState } from 'react';
import { Widget } from './Widget';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';
import { getConsolidatedIndustry } from '../../utils/industryMapping';

export function TopCustomersWidget({ data, onUpdateCustomer, topN = 10 }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [showAllCustomers, setShowAllCustomers] = useState(false);
  const [sortBy, setSortBy] = useState('revenue'); // 'revenue' or 'deals'

  const topCustomers = [...data]
    .sort((a, b) => {
      if (sortBy === 'deals') {
        return (b['Deal Count'] || 0) - (a['Deal Count'] || 0);
      }
      return (b['Total Amount'] || 0) - (a['Total Amount'] || 0);
    })
    .slice(0, topN);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(1)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleViewAll = () => {
    setShowAllCustomers(true);
    setModalOpen(true);
  };

  const handleSort = (column) => {
    setSortBy(column);
  };

  const SortIcon = ({ column }) => (
    <span style={{ marginLeft: '4px', opacity: sortBy === column ? 1 : 0.3 }}>
      {sortBy === column ? '▼' : '▽'}
    </span>
  );

  const title = sortBy === 'deals' ? `Top ${topN} Customers by Deals` : `Top ${topN} Customers by Revenue`;

  return (
    <Widget title={title} className="col-span-1 lg:col-span-2">
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', fontSize: '14px', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
              <th style={{ textAlign: 'left', padding: '8px', color: '#111827', fontWeight: '500' }}>#</th>
              <th style={{ textAlign: 'left', padding: '8px', color: '#111827', fontWeight: '500' }}>Company</th>
              <th style={{ textAlign: 'left', padding: '8px', color: '#111827', fontWeight: '500' }}>Industry</th>
              <th
                onClick={() => handleSort('revenue')}
                style={{
                  textAlign: 'right',
                  padding: '8px',
                  color: '#111827',
                  fontWeight: '500',
                  cursor: 'pointer',
                }}
              >
                Revenue<SortIcon column="revenue" />
              </th>
              <th
                onClick={() => handleSort('deals')}
                style={{
                  textAlign: 'right',
                  padding: '8px',
                  color: '#111827',
                  fontWeight: '500',
                  cursor: 'pointer',
                }}
              >
                Deals<SortIcon column="deals" />
              </th>
            </tr>
          </thead>
          <tbody>
            {topCustomers.map((customer, index) => (
              <tr
                key={index}
                style={{ borderBottom: '1px solid #f3f4f6' }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <td style={{ padding: '10px 8px', color: '#111827' }}>{index + 1}</td>
                <td style={{ padding: '10px 8px', fontWeight: '500', color: '#1f2937', maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {customer['Company name']}
                </td>
                <td style={{ padding: '10px 8px', color: '#111827', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {getConsolidatedIndustry(customer['Clay Enriched Industry'])}
                </td>
                <td style={{
                  padding: '10px 8px',
                  textAlign: 'right',
                  color: '#059669',
                  fontWeight: '600',
                  backgroundColor: sortBy === 'revenue' ? '#f0fdf4' : 'transparent',
                }}>
                  {formatCurrency(customer['Total Amount'] || 0)}
                </td>
                <td style={{
                  padding: '10px 8px',
                  textAlign: 'right',
                  color: '#111827',
                  fontWeight: sortBy === 'deals' ? '600' : '400',
                  backgroundColor: sortBy === 'deals' ? '#f0fdf4' : 'transparent',
                }}>
                  {customer['Deal Count'] || 0}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ marginTop: '12px', textAlign: 'center' }}>
        <button
          onClick={handleViewAll}
          style={{
            padding: '8px 16px',
            backgroundColor: 'transparent',
            border: '1px solid #d1d5db',
            borderRadius: '6px',
            color: '#111827',
            cursor: 'pointer',
            fontSize: '13px',
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.backgroundColor = '#f3f4f6';
            e.currentTarget.style.borderColor = '#9ca3af';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.borderColor = '#d1d5db';
          }}
        >
          View All Customers
        </button>
      </div>

      <DrillDownModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setShowAllCustomers(false);
        }}
        title={`All Customers by ${sortBy === 'deals' ? 'Deals' : 'Revenue'}`}
        data={[...data].sort((a, b) => {
          if (sortBy === 'deals') {
            return (b['Deal Count'] || 0) - (a['Deal Count'] || 0);
          }
          return (b['Total Amount'] || 0) - (a['Total Amount'] || 0);
        })}
        columns={defaultCustomerColumns}
        onUpdateCustomer={onUpdateCustomer}
      />
    </Widget>
  );
}
