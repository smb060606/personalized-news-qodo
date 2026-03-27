import { useState } from 'react';
import { Widget } from './Widget';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];

// Columns for country breakdown view
const countryBreakdownColumns = [
  { header: 'Country', field: 'Country' },
  { header: 'Companies', field: 'Companies', align: 'right' },
  { header: 'Deals', field: 'Deals', align: 'right' },
  { header: 'Employees', field: 'Employees', format: 'number', align: 'right' },
  { header: 'Total Revenue', field: 'Total Amount', format: 'currency', align: 'right' },
];

// Columns for US state breakdown view
const stateBreakdownColumns = [
  { header: 'State', field: 'State' },
  { header: 'Companies', field: 'Companies', align: 'right' },
  { header: 'Deals', field: 'Deals', align: 'right' },
  { header: 'Employees', field: 'Employees', format: 'number', align: 'right' },
  { header: 'Total Revenue', field: 'Total Amount', format: 'currency', align: 'right' },
];

export function RegionDistributionWidget({ data, onUpdateCustomer }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [modalData, setModalData] = useState([]);
  const [modalColumns, setModalColumns] = useState(defaultCustomerColumns);
  const [modalTitle, setModalTitle] = useState('');
  const [drillLevel, setDrillLevel] = useState('customers'); // 'customers' | 'countries' | 'states'

  const countryRevenue = {};
  const countryCustomers = {};
  // Also track by state for US customers
  const stateCustomers = {};
  data.forEach(c => {
    const country = c['Country/Region'] || 'Unknown';
    countryRevenue[country] = (countryRevenue[country] || 0) + (c['Total Amount'] || 0);
    if (!countryCustomers[country]) countryCustomers[country] = [];
    countryCustomers[country].push(c);

    // Track US customers by state
    if (country === 'United States') {
      const state = c['State/Region'] || 'Unknown';
      if (!stateCustomers[state]) stateCustomers[state] = [];
      stateCustomers[state].push(c);
    }
  });

  const sorted = Object.entries(countryRevenue).sort((a, b) => b[1] - a[1]);

  // Show all countries with >$100k revenue, group rest as "Other"
  const REVENUE_THRESHOLD = 100000;
  const aboveThreshold = sorted.filter(([, val]) => val >= REVENUE_THRESHOLD);
  const belowThreshold = sorted.filter(([, val]) => val < REVENUE_THRESHOLD);
  const otherTotal = belowThreshold.reduce((sum, [, val]) => sum + val, 0);

  const chartData = aboveThreshold.map(([name, value]) => {
    const customers = countryCustomers[name] || [];
    const deals = customers.reduce((sum, c) => sum + (c['Deal Count'] || 0), 0);
    return { name, value, deals };
  });
  if (otherTotal > 0) {
    const otherDeals = belowThreshold.reduce((sum, [country]) => {
      const customers = countryCustomers[country] || [];
      return sum + customers.reduce((s, c) => s + (c['Deal Count'] || 0), 0);
    }, 0);
    chartData.push({ name: 'Other', value: otherTotal, deals: otherDeals });
  }

  // Store belowThreshold for modal use
  const otherCountriesData = belowThreshold;

  const total = chartData.reduce((sum, d) => sum + d.value, 0);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleClick = (countryName) => {
    setSelectedCountry(countryName);
    if (countryName === 'Other') {
      // Show country breakdown for Other
      const countryData = otherCountriesData.map(([country, revenue]) => {
        const companies = countryCustomers[country] || [];
        return {
          'Country': country,
          'Companies': companies.length,
          'Deals': companies.reduce((sum, c) => sum + (c['Deal Count'] || 0), 0),
          'Employees': companies.reduce((sum, c) => sum + (c['Number of Employees'] || 0), 0),
          'Total Amount': revenue,
        };
      }).sort((a, b) => b['Total Amount'] - a['Total Amount']);
      setModalData(countryData);
      setModalColumns(countryBreakdownColumns);
      setModalTitle('Other Countries Breakdown');
      setDrillLevel('countries');
    } else if (countryName === 'United States') {
      // Show state breakdown for United States
      const stateData = Object.entries(stateCustomers).map(([state, companies]) => ({
        'State': state,
        'Companies': companies.length,
        'Deals': companies.reduce((sum, c) => sum + (c['Deal Count'] || 0), 0),
        'Employees': companies.reduce((sum, c) => sum + (c['Number of Employees'] || 0), 0),
        'Total Amount': companies.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0),
      })).sort((a, b) => b['Total Amount'] - a['Total Amount']);
      setModalData(stateData);
      setModalColumns(stateBreakdownColumns);
      setModalTitle('United States - Revenue by State');
      setDrillLevel('states');
    } else {
      const customers = countryCustomers[countryName] || [];
      setModalData(customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
      setModalColumns(defaultCustomerColumns);
      setModalTitle(`Customers in ${countryName}`);
      setDrillLevel('customers');
    }
    setModalOpen(true);
  };

  // Handle drill-down from breakdown view to customer list
  const handleRowClick = (row) => {
    if (drillLevel === 'countries') {
      // Drilling from country breakdown to customers
      const countryName = row['Country'];
      const customers = countryCustomers[countryName] || [];
      setModalData(customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
      setModalColumns(defaultCustomerColumns);
      setModalTitle(`Customers in ${countryName}`);
      setDrillLevel('customers');
    } else if (drillLevel === 'states') {
      // Drilling from US state breakdown to customers in that state
      const stateName = row['State'];
      const customers = stateCustomers[stateName] || [];
      setModalData(customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
      setModalColumns(defaultCustomerColumns);
      setModalTitle(`Customers in ${stateName}, United States`);
      setDrillLevel('customers');
    }
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const pct = ((payload[0].value / total) * 100).toFixed(1);
      return (
        <div style={{ backgroundColor: '#1f2937', border: '1px solid #374151', padding: '12px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
          <p style={{ fontWeight: '600', color: '#ffffff', margin: 0 }}>{payload[0].name}</p>
          <p style={{ color: '#10b981', fontWeight: '500', margin: '4px 0 0 0' }}>{formatCurrency(payload[0].value)}</p>
          <p style={{ color: '#111827', fontSize: '12px', margin: '4px 0 0 0' }}>{pct}% of total</p>
          <p style={{ color: '#60a5fa', fontSize: '12px', margin: '4px 0 0 0' }}>Click to see details →</p>
        </div>
      );
    }
    return null;
  };

  return (
    <Widget title="Revenue by Country">
      <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
        <div style={{ width: '192px', height: '192px', flexShrink: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={70}
                paddingAngle={2}
                dataKey="value"
                stroke="none"
                onClick={(data) => handleClick(data.name)}
                style={{ cursor: 'pointer' }}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {chartData.map((entry, index) => {
            const pct = total > 0 ? ((entry.value / total) * 100).toFixed(0) : 0;
            return (
              <div
                key={entry.name}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '14px', cursor: 'pointer', padding: '4px 8px', borderRadius: '6px', margin: '0 -8px' }}
                onClick={() => handleClick(entry.name)}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: COLORS[index % COLORS.length] }} />
                  <span style={{ color: '#111827', maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.name}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#3b82f6', fontSize: '12px', minWidth: '40px' }}>{entry.deals} deals</span>
                  <span style={{ color: '#059669', fontWeight: '500' }}>{formatCurrency(entry.value)}</span>
                  <span style={{ color: '#111827', fontSize: '12px', minWidth: '32px', textAlign: 'right' }}>{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <DrillDownModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        data={modalData}
        columns={modalColumns}
        onRowClick={drillLevel !== 'customers' ? handleRowClick : undefined}
        onUpdateCustomer={drillLevel === 'customers' ? onUpdateCustomer : undefined}
      />
    </Widget>
  );
}
