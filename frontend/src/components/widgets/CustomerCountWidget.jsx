import { useState } from 'react';
import { Widget } from './Widget';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';
import { getConsolidatedIndustry } from '../../utils/industryMapping';

export function CustomerCountWidget({ data, onUpdateCustomer }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalData, setModalData] = useState([]);
  const [modalColumns, setModalColumns] = useState(defaultCustomerColumns);
  const [isBreakdownView, setIsBreakdownView] = useState(false);
  const [breakdownType, setBreakdownType] = useState(null); // 'country' or 'industry'

  const uniqueCountries = [...new Set(data.map(c => c['Country/Region']).filter(Boolean))];
  // Use consolidated industries for the count
  const uniqueIndustries = [...new Set(data.map(c => getConsolidatedIndustry(c['Clay Enriched Industry'])).filter(i => i !== 'Unmapped' || data.some(c => getConsolidatedIndustry(c['Clay Enriched Industry']) === 'Unmapped')))];

  const handleCompaniesClick = () => {
    setModalTitle('All Companies');
    setModalData([...data].sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
    setModalColumns(defaultCustomerColumns);
    setIsBreakdownView(false);
    setBreakdownType(null);
    setModalOpen(true);
  };

  const handleCountriesClick = () => {
    setModalTitle('Companies by Country');
    const countryData = uniqueCountries.map(country => {
      const companies = data.filter(c => c['Country/Region'] === country);
      const totalRevenue = companies.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0);
      return {
        'Country': country,
        'Companies': companies.length,
        'Number of Employees': companies.reduce((sum, c) => sum + (c['Number of Employees'] || 0), 0),
        'Total Amount': totalRevenue,
      };
    }).sort((a, b) => b['Total Amount'] - a['Total Amount']);
    setModalData(countryData);
    setModalColumns(countryColumns);
    setIsBreakdownView(true);
    setBreakdownType('country');
    setModalOpen(true);
  };

  const handleIndustriesClick = () => {
    setModalTitle('Companies by Industry');
    const industryData = uniqueIndustries.map(industry => {
      const companies = data.filter(c => getConsolidatedIndustry(c['Clay Enriched Industry']) === industry);
      const totalRevenue = companies.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0);
      return {
        'Industry': industry,
        'Companies': companies.length,
        'Number of Employees': companies.reduce((sum, c) => sum + (c['Number of Employees'] || 0), 0),
        'Total Amount': totalRevenue,
      };
    }).sort((a, b) => b['Total Amount'] - a['Total Amount']);
    setModalData(industryData);
    setModalColumns(industryColumns);
    setIsBreakdownView(true);
    setBreakdownType('industry');
    setModalOpen(true);
  };

  // Handle drill-down from breakdown view to customer list
  const handleRowClick = (row) => {
    if (breakdownType === 'country') {
      const countryName = row['Country'];
      const customers = data.filter(c => c['Country/Region'] === countryName);
      setModalData(customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
      setModalColumns(defaultCustomerColumns);
      setModalTitle(`Customers in ${countryName}`);
      setIsBreakdownView(false);
    } else if (breakdownType === 'industry') {
      const industryName = row['Industry'];
      const customers = data.filter(c => getConsolidatedIndustry(c['Clay Enriched Industry']) === industryName);
      setModalData(customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
      setModalColumns(defaultCustomerColumns);
      setModalTitle(`${industryName} Customers`);
      setIsBreakdownView(false);
    }
  };

  const countryColumns = [
    { header: 'Country', field: 'Country' },
    { header: 'Companies', field: 'Companies', align: 'right' },
    { header: 'Total Employees', field: 'Number of Employees', format: 'number', align: 'right' },
    { header: 'Total Revenue', field: 'Total Amount', format: 'currency', align: 'right' },
  ];

  const industryColumns = [
    { header: 'Industry', field: 'Industry' },
    { header: 'Companies', field: 'Companies', align: 'right' },
    { header: 'Total Employees', field: 'Number of Employees', format: 'number', align: 'right' },
    { header: 'Total Revenue', field: 'Total Amount', format: 'currency', align: 'right' },
  ];

  return (
    <Widget title="Companies">
      <div style={{ textAlign: 'center' }}>
        <div
          style={{ fontSize: '48px', fontWeight: '700', color: '#1f2937', marginBottom: '8px', cursor: 'pointer' }}
          onClick={handleCompaniesClick}
          onMouseOver={(e) => e.currentTarget.style.color = '#3b82f6'}
          onMouseOut={(e) => e.currentTarget.style.color = '#1f2937'}
        >
          {data.length.toLocaleString()}
        </div>
        <div style={{ color: '#111827', fontSize: '14px' }}>Total Companies</div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #e5e7eb' }}>
          <div
            style={{ cursor: 'pointer', padding: '4px 12px', borderRadius: '6px' }}
            onClick={handleCountriesClick}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          >
            <div style={{ fontSize: '20px', fontWeight: '600', color: '#0891b2' }}>{uniqueCountries.length}</div>
            <div style={{ fontSize: '12px', color: '#111827' }}>Countries</div>
          </div>
          <div
            style={{ cursor: 'pointer', padding: '4px 12px', borderRadius: '6px' }}
            onClick={handleIndustriesClick}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          >
            <div style={{ fontSize: '20px', fontWeight: '600', color: '#7c3aed' }}>{uniqueIndustries.length}</div>
            <div style={{ fontSize: '12px', color: '#111827' }}>Industries</div>
          </div>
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
