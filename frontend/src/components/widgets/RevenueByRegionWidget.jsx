import { useState, useEffect } from 'react';
import { Widget } from './Widget';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';
import { DATASET_TYPES, isEnterpriseView } from '../../services/api';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Map dataset type to close cycle segment parameter
const getCloseCycleSegment = (activeTab) => {
  if (isEnterpriseView(activeTab)) return 'enterprise';
  if (activeTab === DATASET_TYPES.SALES_ASSISTED) return 'all';
  if (activeTab === DATASET_TYPES.SELF_SERVE) return 'all';
  return 'all';
};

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

// LATAM countries (from Mexico to Argentina)
const LATAM_COUNTRIES = [
  'Mexico', 'Brazil', 'Argentina', 'Chile', 'Colombia', 'Peru', 'Venezuela',
  'Ecuador', 'Bolivia', 'Paraguay', 'Uruguay', 'Costa Rica', 'Panama',
  'Guatemala', 'Honduras', 'El Salvador', 'Nicaragua', 'Dominican Republic',
  'Puerto Rico', 'Jamaica', 'Trinidad and Tobago', 'Bahamas', 'Barbados',
  'Cuba', 'Haiti', 'Belize', 'Guyana', 'Suriname'
];

// APAC countries (Thailand to New Zealand, excluding India which is shown separately)
const APAC_COUNTRIES = [
  'Thailand', 'Vietnam', 'Malaysia', 'Singapore', 'Indonesia', 'Philippines',
  'China', 'Japan', 'South Korea', 'Taiwan', 'Hong Kong',
  'Australia', 'New Zealand',
  'Pakistan', 'Bangladesh', 'Sri Lanka', 'Nepal',
  'Myanmar', 'Cambodia', 'Laos', 'Brunei', 'Mongolia',
  'Fiji', 'Papua New Guinea', 'Maldives'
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

// Columns for US state breakdown view
const stateBreakdownColumns = [
  { header: 'State', field: 'State' },
  { header: 'Companies', field: 'Companies', align: 'right' },
  { header: 'Deals', field: 'Deals', align: 'right' },
  { header: 'Employees', field: 'Employees', format: 'number', align: 'right' },
  { header: 'Total Revenue', field: 'Total Amount', format: 'currency', align: 'right' },
];

// Classify a country into a region
const classifyCountry = (country) => {
  if (!country) return 'Other';
  const countryUpper = country.toUpperCase();

  if (country === 'United States') return 'United States';
  if (country === 'Canada') return 'Canada';
  if (country === 'India') return 'India';
  if (LATAM_COUNTRIES.some(c => countryUpper.includes(c.toUpperCase()))) return 'LATAM';
  if (WESTERN_EUROPE.some(w => countryUpper.includes(w.toUpperCase()))) return 'Western Europe';
  if (EASTERN_EUROPE.some(e => countryUpper.includes(e.toUpperCase()))) return 'Eastern Europe';
  if (APAC_COUNTRIES.some(a => countryUpper.includes(a.toUpperCase()))) return 'APAC';
  return 'Other';
};

export function RevenueByRegionWidget({ data, onUpdateCustomer, activeTab, closeCycleData: externalCloseCycleData }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState([]);
  const [modalColumns, setModalColumns] = useState(defaultCustomerColumns);
  const [modalTitle, setModalTitle] = useState('');
  const [drillLevel, setDrillLevel] = useState('customers'); // 'customers' | 'countries' | 'states'
  const [internalCloseCycleData, setInternalCloseCycleData] = useState(null);

  // Use external data if provided, otherwise fetch internally (backwards compatibility)
  const closeCycleData = externalCloseCycleData || internalCloseCycleData;

  // Fetch close cycle analytics only if not provided externally
  useEffect(() => {
    if (externalCloseCycleData) return; // Skip if parent provides data
    const fetchCloseCycleData = async () => {
      try {
        const segment = getCloseCycleSegment(activeTab);
        const response = await fetch(`${API_BASE}/api/enterprise/close-cycle-analytics?segment=${segment}`);
        if (response.ok) {
          const result = await response.json();
          setInternalCloseCycleData(result);
        }
      } catch (err) {
        console.error('Failed to fetch close cycle data:', err);
      }
    };
    fetchCloseCycleData();
  }, [activeTab, externalCloseCycleData]);

  // Map widget region names to API theater names
  const regionToTheater = (regionName) => {
    if (regionName === 'United States' || regionName === 'LATAM' || regionName === 'Canada') return 'AMER';
    if (regionName === 'Western Europe' || regionName === 'Eastern Europe') return 'EMEA';
    if (regionName === 'APAC' || regionName === 'India') return 'APAC';
    return null;
  };

  // Classify customers into regions
  const regionCustomers = {
    'United States': [],
    'LATAM': [],
    'Western Europe': [],
    'Eastern Europe': [],
    'APAC': [],
    'India': [],
    'Canada': [],
    'Other': [],
  };

  // Track US customers by state
  const stateCustomers = {};

  // Track country breakdown within each region
  const regionCountries = {
    'LATAM': {},
    'Western Europe': {},
    'Eastern Europe': {},
    'APAC': {},
    'Other': {},
  };

  data.forEach(c => {
    const country = c['Country/Region'] || 'Unknown';
    const region = classifyCountry(country);

    regionCustomers[region].push(c);

    // Track US customers by state
    if (region === 'United States') {
      const state = c['State/Region'] || 'Unknown';
      if (!stateCustomers[state]) stateCustomers[state] = [];
      stateCustomers[state].push(c);
    }

    // Track country breakdown for drillable regions
    if (region === 'LATAM' || region === 'Western Europe' || region === 'Eastern Europe' || region === 'APAC' || region === 'Other') {
      if (!regionCountries[region][country]) regionCountries[region][country] = [];
      regionCountries[region][country].push(c);
    }
  });

  // Build chart data
  const chartData = Object.entries(regionCustomers)
    .map(([name, customers]) => ({
      name,
      value: customers.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0),
      deals: customers.reduce((sum, c) => sum + (c['Deal Count'] || 0), 0),
      customers,
      isDrillable: ['United States', 'LATAM', 'Western Europe', 'Eastern Europe', 'APAC'].includes(name),
    }))
    .filter(d => d.value > 0)
    .sort((a, b) => b.value - a.value);

  const total = chartData.reduce((sum, d) => sum + d.value, 0);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleClick = (entry) => {
    if (entry.name === 'United States') {
      // Show state breakdown for United States
      const stateData = Object.entries(stateCustomers).map(([state, companies]) => ({
        'State': state,
        'Companies': companies.length,
        'Deals': companies.reduce((sum, c) => sum + (c['Deal Count'] || 0), 0),
        'Employees': companies.reduce((sum, c) => sum + (c['Number of Employees'] || 0), 0),
        'Total Amount': companies.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0),
        '_customers': companies,
      })).sort((a, b) => b['Total Amount'] - a['Total Amount']);

      setModalData(stateData);
      setModalColumns(stateBreakdownColumns);
      setModalTitle('United States - Revenue by State');
      setDrillLevel('states');
    } else if (entry.name === 'LATAM' || entry.name === 'Western Europe' || entry.name === 'Eastern Europe' || entry.name === 'APAC') {
      // Show country breakdown for these regions
      const countries = regionCountries[entry.name];
      const countryData = Object.entries(countries).map(([country, companies]) => ({
        'Country': country,
        'Companies': companies.length,
        'Deals': companies.reduce((sum, c) => sum + (c['Deal Count'] || 0), 0),
        'Employees': companies.reduce((sum, c) => sum + (c['Number of Employees'] || 0), 0),
        'Total Amount': companies.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0),
        '_customers': companies,
      })).sort((a, b) => b['Total Amount'] - a['Total Amount']);

      setModalData(countryData);
      setModalColumns(countryBreakdownColumns);
      setModalTitle(`${entry.name} - Revenue by Country`);
      setDrillLevel('countries');
    } else if (entry.name === 'Other') {
      // Show country breakdown for "Other"
      const countries = regionCountries['Other'];
      const countryData = Object.entries(countries).map(([country, companies]) => ({
        'Country': country,
        'Companies': companies.length,
        'Deals': companies.reduce((sum, c) => sum + (c['Deal Count'] || 0), 0),
        'Employees': companies.reduce((sum, c) => sum + (c['Number of Employees'] || 0), 0),
        'Total Amount': companies.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0),
        '_customers': companies,
      })).sort((a, b) => b['Total Amount'] - a['Total Amount']);

      setModalData(countryData);
      setModalColumns(countryBreakdownColumns);
      setModalTitle('Other Regions - Revenue by Country');
      setDrillLevel('countries');
    } else {
      // Show customers directly (e.g., Canada)
      setModalData(entry.customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
      setModalColumns(defaultCustomerColumns);
      setModalTitle(`Customers in ${entry.name}`);
      setDrillLevel('customers');
    }
    setModalOpen(true);
  };

  // Handle drill-down from breakdown view to customer list
  const handleRowClick = (row) => {
    if (drillLevel === 'countries') {
      // Drilling from country breakdown to customers
      const customers = row._customers || [];
      setModalData(customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
      setModalColumns(defaultCustomerColumns);
      setModalTitle(`Customers in ${row.Country}`);
      setDrillLevel('customers');
    } else if (drillLevel === 'states') {
      // Drilling from US state breakdown to customers in that state
      const customers = row._customers || [];
      setModalData(customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
      setModalColumns(defaultCustomerColumns);
      setModalTitle(`Customers in ${row.State}, United States`);
      setDrillLevel('customers');
    }
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const pct = ((payload[0].value / total) * 100).toFixed(1);
      const entry = payload[0].payload;
      return (
        <div style={{ backgroundColor: '#1f2937', border: '1px solid #374151', padding: '12px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
          <p style={{ fontWeight: '600', color: '#ffffff', margin: 0 }}>{payload[0].name}</p>
          <p style={{ color: '#10b981', fontWeight: '500', margin: '4px 0 0 0' }}>{formatCurrency(payload[0].value)}</p>
          <p style={{ color: '#111827', fontSize: '12px', margin: '4px 0 0 0' }}>{pct}% of total • {entry.customers.length} companies</p>
          {entry.isDrillable && (
            <p style={{ color: '#60a5fa', fontSize: '12px', margin: '4px 0 0 0' }}>Click to drill down →</p>
          )}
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
          {/* Column Headers */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', padding: '0 8px 8px', margin: '0 -8px', borderBottom: '1px solid #e5e7eb' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '12px' }} />
              <span style={{ fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', minWidth: '120px' }}>Region</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', minWidth: '60px' }}>#</span>
              <span style={{ fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', minWidth: '50px' }}>Deals</span>
              <span style={{ fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', minWidth: '60px', textAlign: 'right' }}>Revenue</span>
              <span style={{ fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', minWidth: '32px', textAlign: 'right' }}>%</span>
              <span style={{ fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', minWidth: '35px', textAlign: 'right' }}>Cycle</span>
            </div>
          </div>
          {chartData.map((entry, index) => {
            const pct = total > 0 ? ((entry.value / total) * 100).toFixed(0) : 0;
            // Find close cycle data for this region's theater
            const theater = regionToTheater(entry.name);
            const cycleInfo = theater ? closeCycleData?.byRegion?.find(r => r.region === theater) : null;
            const avgCycle = cycleInfo?.avgCloseCycleDays;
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
                  <span style={{ color: '#111827', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {entry.name}
                    {entry.isDrillable && <span style={{ color: '#111827', marginLeft: '4px' }}>▸</span>}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#111827', fontSize: '12px', minWidth: '60px' }}>{entry.customers.length} cos</span>
                  <span style={{ color: '#3b82f6', fontSize: '12px', minWidth: '50px' }}>{entry.deals} deals</span>
                  <span style={{ color: '#059669', fontWeight: '500', minWidth: '60px', textAlign: 'right' }}>{formatCurrency(entry.value)}</span>
                  <span style={{ color: '#111827', fontSize: '12px', minWidth: '32px', textAlign: 'right' }}>{pct}%</span>
                  <span style={{ color: '#374151', fontSize: '11px', minWidth: '35px', textAlign: 'right' }} title="Avg close cycle (days)">
                    {avgCycle ? `${avgCycle}d` : '-'}
                  </span>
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
