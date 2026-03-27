import { useState } from 'react';
import { Widget } from './Widget';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';
import { countryToTheater, THEATER_COLORS } from '../../utils/theaterMapping';
import { getConsolidatedIndustry } from '../../utils/industryMapping';

export function IndustryTheaterWidget({ data, onUpdateCustomer }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalData, setModalData] = useState([]);
  const [sortBy, setSortBy] = useState('total'); // 'total', 'AMER', 'EMEA', 'APAC'

  // Build cross-tab: industry x theater
  const crossTab = {};
  const theaterTotals = { AMER: 0, EMEA: 0, APAC: 0 };

  data.forEach(c => {
    const industry = getConsolidatedIndustry(c['Clay Enriched Industry']);
    const theater = countryToTheater(c['Country/Region']);
    const revenue = c['Total Amount'] || 0;

    if (!crossTab[industry]) {
      crossTab[industry] = { AMER: { revenue: 0, customers: [] }, EMEA: { revenue: 0, customers: [] }, APAC: { revenue: 0, customers: [] }, total: 0 };
    }
    crossTab[industry][theater].revenue += revenue;
    crossTab[industry][theater].customers.push(c);
    crossTab[industry].total += revenue;
    theaterTotals[theater] += revenue;
  });

  // Sort by selected column and take top 6
  const sortedIndustries = Object.entries(crossTab)
    .sort((a, b) => {
      if (sortBy === 'total') {
        return b[1].total - a[1].total;
      }
      return b[1][sortBy].revenue - a[1][sortBy].revenue;
    })
    .slice(0, 6);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleClick = (industry, theater) => {
    const customers = crossTab[industry][theater].customers;
    setModalTitle(`${industry} - ${theater}`);
    setModalData(customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
    setModalOpen(true);
  };

  const handleSort = (column) => {
    setSortBy(column);
  };

  const SortIcon = ({ column }) => (
    <span style={{ marginLeft: '2px', opacity: sortBy === column ? 1 : 0.3 }}>
      {sortBy === column ? '▼' : '▽'}
    </span>
  );

  return (
    <Widget title="Industry × Theater">
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th
                onClick={() => handleSort('total')}
                style={{
                  textAlign: 'left',
                  padding: '8px 4px',
                  color: '#111827',
                  fontWeight: '500',
                  borderBottom: '1px solid #e5e7eb',
                  cursor: 'pointer',
                }}
              >
                Industry<SortIcon column="total" />
              </th>
              {['AMER', 'EMEA', 'APAC'].map(t => (
                <th
                  key={t}
                  onClick={() => handleSort(t)}
                  style={{
                    textAlign: 'right',
                    padding: '8px 4px',
                    color: THEATER_COLORS[t],
                    fontWeight: '600',
                    borderBottom: '1px solid #e5e7eb',
                    cursor: 'pointer',
                  }}
                >
                  {t}<SortIcon column={t} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedIndustries.map(([industry, rowData]) => {
              const displayName = industry.length > 20 ? industry.substring(0, 18) + '...' : industry;
              return (
                <tr key={industry} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '6px 4px', color: '#111827', fontWeight: '500' }} title={industry}>{displayName}</td>
                  {['AMER', 'EMEA', 'APAC'].map(theater => {
                    const rev = rowData[theater].revenue;
                    const count = rowData[theater].customers.length;
                    return (
                      <td
                        key={theater}
                        onClick={() => count > 0 && handleClick(industry, theater)}
                        style={{
                          textAlign: 'right',
                          padding: '6px 4px',
                          cursor: count > 0 ? 'pointer' : 'default',
                          color: rev > 0 ? '#059669' : '#d1d5db',
                          fontWeight: rev > 0 ? '500' : '400',
                          backgroundColor: sortBy === theater && rev > 0 ? '#f0fdf4' : 'transparent',
                        }}
                        onMouseOver={(e) => count > 0 && (e.currentTarget.style.backgroundColor = '#f3f4f6')}
                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = sortBy === theater && rev > 0 ? '#f0fdf4' : 'transparent'}
                        title={count > 0 ? `${count} customers` : ''}
                      >
                        {rev > 0 ? formatCurrency(rev) : '-'}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr style={{ borderTop: '2px solid #e5e7eb' }}>
              <td style={{ padding: '8px 4px', color: '#111827', fontWeight: '600' }}>Total</td>
              {['AMER', 'EMEA', 'APAC'].map(theater => (
                <td key={theater} style={{ textAlign: 'right', padding: '8px 4px', color: THEATER_COLORS[theater], fontWeight: '600' }}>
                  {formatCurrency(theaterTotals[theater])}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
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
