import { useState, useEffect } from 'react';
import { Widget } from './Widget';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';
import { getConsolidatedIndustry } from '../../utils/industryMapping';
import { DATASET_TYPES, isEnterpriseView } from '../../services/api';

const API_BASE = import.meta.env.VITE_API_URL || '';
const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];

// Columns for industry breakdown view
const industryBreakdownColumns = [
  { header: 'Industry', field: 'Industry' },
  { header: 'Companies', field: 'Companies', align: 'right' },
  { header: 'Employees', field: 'Employees', format: 'number', align: 'right' },
  { header: 'Total Revenue', field: 'Total Amount', format: 'currency', align: 'right' },
];

// Map dataset type to close cycle segment parameter
const getCloseCycleSegment = (activeTab) => {
  if (isEnterpriseView(activeTab)) return 'enterprise';
  if (activeTab === DATASET_TYPES.SALES_ASSISTED) return 'all';
  if (activeTab === DATASET_TYPES.SELF_SERVE) return 'all';
  return 'all';
};

export function GrowthTrendWidget({ data, onUpdateCustomer, activeTab, closeCycleData: externalCloseCycleData }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedIndustry, setSelectedIndustry] = useState(null);
  const [modalData, setModalData] = useState([]);
  const [modalColumns, setModalColumns] = useState(defaultCustomerColumns);
  const [modalTitle, setModalTitle] = useState('');
  const [isBreakdownView, setIsBreakdownView] = useState(false);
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

  // Group by consolidated industry and calculate revenue + track customers
  const industryRevenue = {};
  const industryCustomers = {};
  data.forEach(c => {
    const industry = getConsolidatedIndustry(c['Clay Enriched Industry']);
    industryRevenue[industry] = (industryRevenue[industry] || 0) + (c['Total Amount'] || 0);
    if (!industryCustomers[industry]) industryCustomers[industry] = [];
    industryCustomers[industry].push(c);
  });

  // Unmapped industries are those that map to 'Unmapped' (truly unmapped from the mapping)
  const unmappedTotal = industryRevenue['Unmapped'] || 0;
  const unmappedCustomers = industryCustomers['Unmapped'] || [];

  // Get all mapped industries sorted by revenue (excludes 'Unmapped' which are truly unmapped)
  const mappedIndustriesSorted = Object.entries(industryRevenue)
    .filter(([name]) => name !== 'Unmapped')
    .sort((a, b) => b[1] - a[1]);

  // Build display data: ALL mapped industries + Unmapped (only truly unmapped industries)
  // No more rolling up industries 8+ into Other - they all show as their own rows
  const displayData = [...mappedIndustriesSorted];
  if (unmappedTotal > 0) {
    displayData.push(['Unmapped', unmappedTotal]);
  }

  const maxValue = displayData.length > 0 ? displayData[0][1] : 0;
  const totalRevenue = displayData.reduce((sum, [, val]) => sum + val, 0);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleClick = (industryName) => {
    setSelectedIndustry(industryName);
    if (industryName === 'Unmapped') {
      // Show customer list for truly unmapped industries
      const customers = unmappedCustomers;
      setModalData(customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
      setModalColumns(defaultCustomerColumns);
      setModalTitle('Unmapped Industries Customers');
      setIsBreakdownView(false);
    } else {
      const customers = industryCustomers[industryName] || [];
      setModalData(customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
      setModalColumns(defaultCustomerColumns);
      setModalTitle(`${industryName} Customers`);
      setIsBreakdownView(false);
    }
    setModalOpen(true);
  };

  // Handle drill-down from breakdown view to customer list (no longer used but kept for safety)
  const handleRowClick = (row) => {
    const industryName = row['Industry'];
    const customers = industryCustomers[industryName] || [];
    setModalData(customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
    setModalColumns(defaultCustomerColumns);
    setModalTitle(`${industryName} Customers`);
    setIsBreakdownView(false);
  };

  return (
    <Widget title="Revenue by Industry" className="col-span-1 lg:col-span-2">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {/* Column Headers */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '0 12px 8px', borderBottom: '1px solid #e5e7eb' }}>
          <div style={{ width: '160px', flexShrink: 0 }}>
            <span style={{ fontSize: '11px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Industry</span>
          </div>
          <div style={{ flex: 1 }}>
            <span style={{ fontSize: '11px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}></span>
          </div>
          <div style={{ width: '80px', textAlign: 'right', flexShrink: 0 }}>
            <span style={{ fontSize: '11px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Revenue</span>
          </div>
          <div style={{ width: '35px', textAlign: 'right', flexShrink: 0 }}>
            <span style={{ fontSize: '11px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>%</span>
          </div>
          <div style={{ width: '30px', textAlign: 'right', flexShrink: 0 }}>
            <span style={{ fontSize: '11px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>#</span>
          </div>
          <div style={{ width: '50px', textAlign: 'right', flexShrink: 0 }}>
            <span style={{ fontSize: '11px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Cycle</span>
          </div>
        </div>
        {displayData.map(([industry, revenue], index) => {
          const barPercentage = maxValue > 0 ? (revenue / maxValue) * 100 : 0;
          const revPct = totalRevenue > 0 ? ((revenue / totalRevenue) * 100).toFixed(0) : 0;
          const displayName = industry.length > 30 ? industry.substring(0, 28) + '...' : industry;
          const companyCount = industry === 'Unmapped' ? unmappedCustomers.length : (industryCustomers[industry]?.length || 0);
          // Find close cycle data for this industry
          const cycleInfo = closeCycleData?.byIndustry?.find(i => i.industry === industry);
          const avgCycle = cycleInfo?.avgCloseCycleDays;
          return (
            <div
              key={industry}
              onClick={() => handleClick(industry)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '8px 12px',
                borderRadius: '8px',
                cursor: 'pointer',
                transition: 'background-color 0.15s',
              }}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <div style={{ width: '160px', flexShrink: 0 }}>
                <span style={{ fontSize: '13px', color: '#1f2937', fontWeight: '500' }} title={industry}>
                  {displayName}
                </span>
              </div>
              <div style={{ flex: 1, height: '24px', backgroundColor: '#e5e7eb', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${barPercentage}%`,
                    height: '100%',
                    backgroundColor: COLORS[index % COLORS.length],
                    borderRadius: '4px',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
              <div style={{ width: '80px', textAlign: 'right', flexShrink: 0 }}>
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#059669' }}>
                  {formatCurrency(revenue)}
                </span>
              </div>
              <div style={{ width: '35px', textAlign: 'right', flexShrink: 0 }}>
                <span style={{ fontSize: '12px', color: '#111827' }}>
                  {revPct}%
                </span>
              </div>
              <div style={{ width: '30px', textAlign: 'right', flexShrink: 0 }}>
                <span style={{ fontSize: '11px', color: '#111827' }}>
                  {companyCount}
                </span>
              </div>
              <div style={{ width: '50px', textAlign: 'right', flexShrink: 0 }}>
                <span style={{ fontSize: '11px', color: '#374151' }} title="Avg close cycle (days)">
                  {avgCycle ? `${avgCycle}d` : '-'}
                </span>
              </div>
            </div>
          );
        })}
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
