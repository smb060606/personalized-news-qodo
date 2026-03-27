import { useState, useEffect } from 'react';
import { Widget } from './Widget';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';
import { getSegmentName, SEGMENT_COLORS, ENTERPRISE_THRESHOLDS, DATASET_TYPES, isEnterpriseView } from '../../services/api';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Map dataset type or HubSpot segment to close cycle segment parameter
const getCloseCycleSegment = (activeTab) => {
  // Handle HubSpot segment values (from Booked Revenue dashboard)
  if (['all', 'enterprise', 'velocity', 'blank'].includes(activeTab)) {
    return activeTab;
  }
  // Handle DATASET_TYPES values (from CSV-based dashboards)
  if (isEnterpriseView(activeTab)) return 'enterprise';
  if (activeTab === DATASET_TYPES.SALES_ASSISTED) return 'all';
  if (activeTab === DATASET_TYPES.SELF_SERVE) return 'all';
  return 'all';
};

const THEATER_COLORS = {
  'AMER': '#3B82F6',
  'EMEA': '#10B981',
  'APAC': '#F59E0B',
};

// Use centralized segment colors with readable keys for this component
const SEGMENT_DISPLAY_COLORS = {
  'Startup': SEGMENT_COLORS.startup,
  'Mid-Market': SEGMENT_COLORS.midMarket,
  'Mid-Enterprise': SEGMENT_COLORS.midEnterprise,
  'Enterprise': SEGMENT_COLORS.enterprise,
};

// Map countries to theaters
const countryToTheater = (country) => {
  if (!country) return 'AMER';

  const amerCountries = [
    'United States', 'Canada', 'Mexico', 'Brazil', 'Argentina', 'Chile',
    'Colombia', 'Peru', 'Venezuela', 'Ecuador', 'Bolivia', 'Paraguay',
    'Uruguay', 'Costa Rica', 'Panama', 'Guatemala', 'Honduras', 'El Salvador',
    'Nicaragua', 'Dominican Republic', 'Puerto Rico', 'Jamaica', 'Trinidad and Tobago',
    'Bahamas', 'Barbados', 'Cuba', 'Haiti'
  ];

  const apacCountries = [
    'China', 'Japan', 'South Korea', 'India', 'Australia', 'New Zealand',
    'Singapore', 'Hong Kong', 'Taiwan', 'Thailand', 'Vietnam', 'Malaysia',
    'Indonesia', 'Philippines', 'Pakistan', 'Bangladesh', 'Sri Lanka',
    'Myanmar', 'Cambodia', 'Laos', 'Nepal', 'Mongolia', 'Brunei',
    'Fiji', 'Papua New Guinea', 'Maldives'
  ];

  if (amerCountries.some(c => country.toLowerCase().includes(c.toLowerCase()))) {
    return 'AMER';
  }
  if (apacCountries.some(c => country.toLowerCase().includes(c.toLowerCase()))) {
    return 'APAC';
  }
  return 'EMEA';
};

// Columns for country breakdown view
const countryBreakdownColumns = [
  { header: 'Country', field: 'Country' },
  { header: 'Companies', field: 'Companies', align: 'right' },
  { header: 'Revenue', field: 'Total Amount', format: 'currency', align: 'right' },
  { header: 'Deals', field: 'Deals', align: 'right' },
];

// Columns for US state breakdown view
const stateBreakdownColumns = [
  { header: 'State', field: 'State' },
  { header: 'Companies', field: 'Companies', align: 'right' },
  { header: 'Revenue', field: 'Total Amount', format: 'currency', align: 'right' },
  { header: 'Deals', field: 'Deals', align: 'right' },
];

export function TheaterWidget({ data, onUpdateCustomer, enterpriseThreshold = ENTERPRISE_THRESHOLDS.THRESHOLD_5000, activeTab, closeCycleData: externalCloseCycleData }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalData, setModalData] = useState([]);
  const [modalColumns, setModalColumns] = useState(defaultCustomerColumns);
  const [drillLevel, setDrillLevel] = useState('customers'); // 'customers' | 'countries' | 'states'
  const [currentTheater, setCurrentTheater] = useState(null);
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

  // Group data by theater
  const theaters = { AMER: [], EMEA: [], APAC: [] };
  const theaterCountries = { AMER: {}, EMEA: {}, APAC: {} };
  const theaterSegments = {
    AMER: { 'Startup': [], 'Mid-Market': [], 'Mid-Enterprise': [], 'Enterprise': [] },
    EMEA: { 'Startup': [], 'Mid-Market': [], 'Mid-Enterprise': [], 'Enterprise': [] },
    APAC: { 'Startup': [], 'Mid-Market': [], 'Mid-Enterprise': [], 'Enterprise': [] },
  };

  data.forEach(c => {
    const country = c['Country/Region'] || 'Unknown';
    const theater = countryToTheater(country);
    const segment = getSegmentName(c['Number of Employees'], enterpriseThreshold);
    theaters[theater].push(c);
    theaterSegments[theater][segment].push(c);

    if (!theaterCountries[theater][country]) {
      theaterCountries[theater][country] = [];
    }
    theaterCountries[theater][country].push(c);
  });

  const theaterStats = Object.entries(theaters).map(([name, customers]) => {
    const segments = theaterSegments[name];
    const segmentStats = Object.entries(segments).map(([segName, segCustomers]) => ({
      name: segName,
      count: segCustomers.length,
      revenue: segCustomers.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0),
      customers: segCustomers,
    }));
    return {
      name,
      customers: customers.length,
      revenue: customers.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0),
      deals: customers.reduce((sum, c) => sum + (c['Deal Count'] || 0), 0),
      rawCustomers: customers,
      segmentStats,
      // Flat segment revenues for stacked bar chart
      startupRevenue: segments['Startup'].reduce((sum, c) => sum + (c['Total Amount'] || 0), 0),
      midMarketRevenue: segments['Mid-Market'].reduce((sum, c) => sum + (c['Total Amount'] || 0), 0),
      midEnterpriseRevenue: segments['Mid-Enterprise'].reduce((sum, c) => sum + (c['Total Amount'] || 0), 0),
      enterpriseRevenue: segments['Enterprise'].reduce((sum, c) => sum + (c['Total Amount'] || 0), 0),
    };
  });

  const totalRevenue = theaterStats.reduce((sum, t) => sum + t.revenue, 0);
  const totalCustomers = theaterStats.reduce((sum, t) => sum + t.customers, 0);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleTheaterClick = (theater) => {
    setCurrentTheater(theater);
    const countries = theaterCountries[theater];
    const countryData = Object.entries(countries).map(([country, customers]) => ({
      'Country': country,
      'Companies': customers.length,
      'Total Amount': customers.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0),
      'Deals': customers.reduce((sum, c) => sum + (c['Deal Count'] || 0), 0),
      '_customers': customers,
    })).sort((a, b) => b['Total Amount'] - a['Total Amount']);

    setModalTitle(`${theater} - Countries`);
    setModalData(countryData);
    setModalColumns(countryBreakdownColumns);
    setDrillLevel('countries');
    setModalOpen(true);
  };

  const handleRowClick = (row) => {
    if (drillLevel === 'countries') {
      const customers = row._customers || [];
      // If United States, show state breakdown first
      if (row.Country === 'United States') {
        const stateGroups = {};
        customers.forEach(c => {
          const state = c['State/Region'] || 'Unknown';
          if (!stateGroups[state]) stateGroups[state] = [];
          stateGroups[state].push(c);
        });
        const stateData = Object.entries(stateGroups).map(([state, stateCustomers]) => ({
          'State': state,
          'Companies': stateCustomers.length,
          'Total Amount': stateCustomers.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0),
          'Deals': stateCustomers.reduce((sum, c) => sum + (c['Deal Count'] || 0), 0),
          '_customers': stateCustomers,
        })).sort((a, b) => b['Total Amount'] - a['Total Amount']);
        setModalTitle('United States - States');
        setModalData(stateData);
        setModalColumns(stateBreakdownColumns);
        setDrillLevel('states');
      } else {
        setModalTitle(`${row.Country} - Customers`);
        setModalData(customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
        setModalColumns(defaultCustomerColumns);
        setDrillLevel('customers');
      }
    } else if (drillLevel === 'states') {
      // Drilling from US state to customers
      const customers = row._customers || [];
      setModalTitle(`${row.State}, United States - Customers`);
      setModalData(customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
      setModalColumns(defaultCustomerColumns);
      setDrillLevel('customers');
    }
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const d = payload[0].payload;
      const revPct = totalRevenue > 0 ? ((d.revenue / totalRevenue) * 100).toFixed(0) : 0;
      const custPct = totalCustomers > 0 ? ((d.customers / totalCustomers) * 100).toFixed(0) : 0;
      return (
        <div style={{ backgroundColor: '#1f2937', border: '1px solid #374151', padding: '12px', borderRadius: '8px' }}>
          <p style={{ fontWeight: '600', color: '#ffffff', margin: 0 }}>{d.name} - {formatCurrency(d.revenue)} ({revPct}%)</p>
          <p style={{ color: '#111827', margin: '4px 0 0 0', fontSize: '12px' }}>{d.customers} companies, {d.deals} deals</p>
          <div style={{ marginTop: '8px', borderTop: '1px solid #374151', paddingTop: '8px' }}>
            <p style={{ color: SEGMENT_DISPLAY_COLORS['Startup'], margin: '2px 0', fontSize: '12px' }}>
              Startup: {formatCurrency(d.startupRevenue)} ({d.revenue > 0 ? ((d.startupRevenue / d.revenue) * 100).toFixed(0) : 0}%)
            </p>
            <p style={{ color: SEGMENT_DISPLAY_COLORS['Mid-Market'], margin: '2px 0', fontSize: '12px' }}>
              Mid-Market: {formatCurrency(d.midMarketRevenue)} ({d.revenue > 0 ? ((d.midMarketRevenue / d.revenue) * 100).toFixed(0) : 0}%)
            </p>
            <p style={{ color: SEGMENT_DISPLAY_COLORS['Mid-Enterprise'], margin: '2px 0', fontSize: '12px' }}>
              Mid-Enterprise: {formatCurrency(d.midEnterpriseRevenue)} ({d.revenue > 0 ? ((d.midEnterpriseRevenue / d.revenue) * 100).toFixed(0) : 0}%)
            </p>
            <p style={{ color: SEGMENT_DISPLAY_COLORS['Enterprise'], margin: '2px 0', fontSize: '12px' }}>
              Enterprise: {formatCurrency(d.enterpriseRevenue)} ({d.revenue > 0 ? ((d.enterpriseRevenue / d.revenue) * 100).toFixed(0) : 0}%)
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <Widget title="Theater Split">
      <div style={{ display: 'flex', gap: '16px' }}>
        {/* Left side - Stacked Bar chart by segment */}
        <div style={{ flex: 1, height: '200px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={theaterStats} layout="vertical">
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="name" width={50} tick={{ fill: '#111827', fontSize: 13 }} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
              <Bar
                dataKey="startupRevenue"
                stackId="revenue"
                fill={SEGMENT_DISPLAY_COLORS['Startup']}
                style={{ cursor: 'pointer' }}
                onClick={(data) => {
                  const theater = theaterStats.find(t => t.name === data.name);
                  const seg = theater?.segmentStats.find(s => s.name === 'Startup');
                  if (seg && seg.customers.length > 0) {
                    setModalTitle(`${data.name} - Startup Companies`);
                    setModalData(seg.customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
                    setModalColumns(defaultCustomerColumns);
                    setDrillLevel('customers');
                    setModalOpen(true);
                  }
                }}
              />
              <Bar
                dataKey="midMarketRevenue"
                stackId="revenue"
                fill={SEGMENT_DISPLAY_COLORS['Mid-Market']}
                style={{ cursor: 'pointer' }}
                onClick={(data) => {
                  const theater = theaterStats.find(t => t.name === data.name);
                  const seg = theater?.segmentStats.find(s => s.name === 'Mid-Market');
                  if (seg && seg.customers.length > 0) {
                    setModalTitle(`${data.name} - Mid-Market Companies`);
                    setModalData(seg.customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
                    setModalColumns(defaultCustomerColumns);
                    setDrillLevel('customers');
                    setModalOpen(true);
                  }
                }}
              />
              <Bar
                dataKey="midEnterpriseRevenue"
                stackId="revenue"
                fill={SEGMENT_DISPLAY_COLORS['Mid-Enterprise']}
                style={{ cursor: 'pointer' }}
                onClick={(data) => {
                  const theater = theaterStats.find(t => t.name === data.name);
                  const seg = theater?.segmentStats.find(s => s.name === 'Mid-Enterprise');
                  if (seg && seg.customers.length > 0) {
                    setModalTitle(`${data.name} - Mid-Enterprise Companies`);
                    setModalData(seg.customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
                    setModalColumns(defaultCustomerColumns);
                    setDrillLevel('customers');
                    setModalOpen(true);
                  }
                }}
              />
              <Bar
                dataKey="enterpriseRevenue"
                stackId="revenue"
                fill={SEGMENT_DISPLAY_COLORS['Enterprise']}
                radius={[0, 4, 4, 0]}
                style={{ cursor: 'pointer' }}
                onClick={(data) => {
                  const theater = theaterStats.find(t => t.name === data.name);
                  const seg = theater?.segmentStats.find(s => s.name === 'Enterprise');
                  if (seg && seg.customers.length > 0) {
                    setModalTitle(`${data.name} - Enterprise Companies`);
                    setModalData(seg.customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
                    setModalColumns(defaultCustomerColumns);
                    setDrillLevel('customers');
                    setModalOpen(true);
                  }
                }}
              />
            </BarChart>
          </ResponsiveContainer>
          {/* Legend */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '8px', fontSize: '10px', flexWrap: 'wrap' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '10px', height: '10px', backgroundColor: SEGMENT_DISPLAY_COLORS['Startup'], borderRadius: '2px' }}></span>
              Startup
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '10px', height: '10px', backgroundColor: SEGMENT_DISPLAY_COLORS['Mid-Market'], borderRadius: '2px' }}></span>
              Mid-Market
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '10px', height: '10px', backgroundColor: SEGMENT_DISPLAY_COLORS['Mid-Enterprise'], borderRadius: '2px' }}></span>
              Mid-Ent
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '10px', height: '10px', backgroundColor: SEGMENT_DISPLAY_COLORS['Enterprise'], borderRadius: '2px' }}></span>
              Enterprise
            </span>
          </div>
        </div>

        {/* Right side - Stats cards */}
        <div style={{ width: '200px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {theaterStats.map((theater) => {
            const revPct = totalRevenue > 0 ? ((theater.revenue / totalRevenue) * 100).toFixed(0) : 0;
            // Find close cycle data for this theater
            const cycleInfo = closeCycleData?.byRegion?.find(r => r.region === theater.name);
            const avgCycle = cycleInfo?.avgCloseCycleDays;
            return (
              <div
                key={theater.name}
                onClick={() => handleTheaterClick(theater.name)}
                style={{
                  padding: '12px',
                  backgroundColor: '#f9fafb',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  borderLeft: `4px solid ${THEATER_COLORS[theater.name]}`,
                  transition: 'background-color 0.2s',
                }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontWeight: '600', color: '#111827', fontSize: '14px' }}>{theater.name}</span>
                  <span style={{ color: '#059669', fontWeight: '600', fontSize: '14px' }}>{formatCurrency(theater.revenue)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#111827' }}>
                  <span>{theater.customers} companies</span>
                  <span>{revPct}%</span>
                </div>
                {avgCycle && (
                  <div style={{ marginTop: '4px', fontSize: '11px', color: '#6b7280' }}>
                    Avg close: {avgCycle} days
                  </div>
                )}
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
