import { useState } from 'react';
import { Widget } from './Widget';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';

// Western European countries
const WESTERN_EUROPE = [
  'Ireland', 'United Kingdom', 'UK', 'Great Britain', 'England', 'Scotland', 'Wales',
  'France', 'Germany', 'Netherlands', 'Belgium', 'Luxembourg', 'Austria', 'Switzerland',
  'Norway', 'Sweden', 'Denmark', 'Finland', 'Iceland',
  'Spain', 'Portugal', 'Italy', 'Monaco', 'Andorra', 'San Marino', 'Vatican City',
  'Liechtenstein', 'Malta', 'Cyprus'
];

// Eastern European countries
const EASTERN_EUROPE = [
  'Poland', 'Romania', 'Greece', 'Czech Republic', 'Czechia', 'Hungary', 'Bulgaria',
  'Slovakia', 'Ukraine', 'Belarus', 'Moldova', 'Lithuania', 'Latvia', 'Estonia',
  'Slovenia', 'Croatia', 'Serbia', 'Bosnia and Herzegovina', 'Montenegro', 'North Macedonia',
  'Albania', 'Kosovo', 'Russia', 'Turkey'
];

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];

// Columns for country breakdown view
const countryBreakdownColumns = [
  { header: 'Country', field: 'Country' },
  { header: 'Companies', field: 'Companies', align: 'right' },
  { header: 'Deals', field: 'Deals', align: 'right' },
  { header: 'Employees', field: 'Employees', format: 'number', align: 'right' },
  { header: 'Total Revenue', field: 'Total Amount', format: 'currency', align: 'right' },
];

export function EuropeRegionWidget({ data, onUpdateCustomer }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState([]);
  const [modalColumns, setModalColumns] = useState(defaultCustomerColumns);
  const [modalTitle, setModalTitle] = useState('');
  const [isBreakdownView, setIsBreakdownView] = useState(false);

  // Classify customers into regions
  const regionCustomers = {
    'Western Europe': [],
    'Eastern Europe': [],
  };
  const countryCustomers = {}; // For non-European countries
  const countryRevenue = {}; // For non-European countries

  data.forEach(c => {
    const country = c['Country/Region'] || 'Unknown';
    const countryUpper = country.toUpperCase();
    const isWestern = WESTERN_EUROPE.some(w => countryUpper.includes(w.toUpperCase()));
    const isEastern = EASTERN_EUROPE.some(e => countryUpper.includes(e.toUpperCase()));

    if (isWestern) {
      regionCustomers['Western Europe'].push(c);
    } else if (isEastern) {
      regionCustomers['Eastern Europe'].push(c);
    } else {
      // Non-European country - track separately
      if (!countryCustomers[country]) countryCustomers[country] = [];
      countryCustomers[country].push(c);
      countryRevenue[country] = (countryRevenue[country] || 0) + (c['Total Amount'] || 0);
    }
  });

  // Build chart data: Europe regions + individual non-European countries
  const europeData = [
    {
      name: 'Western Europe',
      value: regionCustomers['Western Europe'].reduce((sum, c) => sum + (c['Total Amount'] || 0), 0),
      deals: regionCustomers['Western Europe'].reduce((sum, c) => sum + (c['Deal Count'] || 0), 0),
      customers: regionCustomers['Western Europe'],
      isEuropeRegion: true,
    },
    {
      name: 'Eastern Europe',
      value: regionCustomers['Eastern Europe'].reduce((sum, c) => sum + (c['Total Amount'] || 0), 0),
      deals: regionCustomers['Eastern Europe'].reduce((sum, c) => sum + (c['Deal Count'] || 0), 0),
      customers: regionCustomers['Eastern Europe'],
      isEuropeRegion: true,
    },
  ].filter(d => d.value > 0);

  // Sort non-European countries by revenue
  const sortedCountries = Object.entries(countryRevenue).sort((a, b) => b[1] - a[1]);

  // Combine Europe regions with top non-European countries
  const allData = [
    ...europeData,
    ...sortedCountries.map(([name, value]) => ({
      name,
      value,
      deals: (countryCustomers[name] || []).reduce((sum, c) => sum + (c['Deal Count'] || 0), 0),
      customers: countryCustomers[name],
      isEuropeRegion: false,
    })),
  ].sort((a, b) => b.value - a.value);

  // Show all entries with >$100k revenue, group rest as "Other"
  const REVENUE_THRESHOLD = 100000;
  const aboveThreshold = allData.filter(d => d.value >= REVENUE_THRESHOLD);
  const belowThreshold = allData.filter(d => d.value < REVENUE_THRESHOLD);
  const otherTotal = belowThreshold.reduce((sum, d) => sum + d.value, 0);

  const chartData = [...aboveThreshold];
  if (otherTotal > 0) {
    chartData.push({
      name: 'Other',
      value: otherTotal,
      deals: belowThreshold.reduce((sum, d) => sum + (d.deals || 0), 0),
      customers: belowThreshold.flatMap(d => d.customers),
      isOther: true,
      otherData: belowThreshold,
    });
  }

  const total = chartData.reduce((sum, d) => sum + d.value, 0);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleClick = (entry) => {
    if (entry.isEuropeRegion) {
      // Show country breakdown for Europe region
      const countryBreakdown = {};
      entry.customers.forEach(c => {
        const country = c['Country/Region'] || 'Unknown';
        if (!countryBreakdown[country]) {
          countryBreakdown[country] = { companies: 0, deals: 0, employees: 0, revenue: 0 };
        }
        countryBreakdown[country].companies += 1;
        countryBreakdown[country].deals += (c['Deal Count'] || 0);
        countryBreakdown[country].employees += (c['Number of Employees'] || 0);
        countryBreakdown[country].revenue += (c['Total Amount'] || 0);
      });

      const breakdownData = Object.entries(countryBreakdown)
        .map(([country, stats]) => ({
          'Country': country,
          'Companies': stats.companies,
          'Deals': stats.deals,
          'Employees': stats.employees,
          'Total Amount': stats.revenue,
        }))
        .sort((a, b) => b['Total Amount'] - a['Total Amount']);

      setModalData(breakdownData);
      setModalColumns(countryBreakdownColumns);
      setModalTitle(`${entry.name} Countries (${entry.customers.length} companies)`);
      setIsBreakdownView(true);
    } else if (entry.isOther) {
      // Show breakdown of "Other" regions/countries
      const breakdownData = entry.otherData.map(d => ({
        'Country': d.name,
        'Companies': d.customers.length,
        'Deals': d.customers.reduce((sum, c) => sum + (c['Deal Count'] || 0), 0),
        'Employees': d.customers.reduce((sum, c) => sum + (c['Number of Employees'] || 0), 0),
        'Total Amount': d.value,
      })).sort((a, b) => b['Total Amount'] - a['Total Amount']);

      setModalData(breakdownData);
      setModalColumns(countryBreakdownColumns);
      setModalTitle('Other Regions/Countries Breakdown');
      setIsBreakdownView(true);
    } else {
      // Show customers for a specific non-European country
      setModalData(entry.customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
      setModalColumns(defaultCustomerColumns);
      setModalTitle(`Customers in ${entry.name}`);
      setIsBreakdownView(false);
    }
    setModalOpen(true);
  };

  // Handle drill-down from breakdown view to customer list
  const handleRowClick = (row) => {
    const regionOrCountry = row['Country'];
    let customers = [];

    // Check if it's a Europe region
    if (regionCustomers[regionOrCountry]) {
      customers = regionCustomers[regionOrCountry];
    } else if (countryCustomers[regionOrCountry]) {
      customers = countryCustomers[regionOrCountry];
    } else {
      // Find in the original data by matching country
      customers = data.filter(c => (c['Country/Region'] || 'Unknown') === regionOrCountry);
    }

    setModalData(customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
    setModalColumns(defaultCustomerColumns);
    setModalTitle(`Customers in ${regionOrCountry}`);
    setIsBreakdownView(false);
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const pct = ((payload[0].value / total) * 100).toFixed(1);
      const entry = payload[0].payload;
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

  if (total === 0) {
    return (
      <Widget title="Revenue by Region">
        <div style={{ textAlign: 'center', padding: '40px 0', color: '#111827' }}>
          No customer data found
        </div>
      </Widget>
    );
  }

  return (
    <Widget title="Revenue by Region">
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
                onClick={(data) => handleClick(data)}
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
                onClick={() => handleClick(entry)}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: COLORS[index % COLORS.length] }} />
                  <span style={{ color: '#111827', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.name}</span>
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
        onRowClick={isBreakdownView ? handleRowClick : undefined}
        onUpdateCustomer={!isBreakdownView ? onUpdateCustomer : undefined}
      />
    </Widget>
  );
}
