import { useState, useEffect, useCallback } from 'react';
import { Widget } from './Widget';
import { fetchFilteredGongInsights, fetchGongInsightCalls } from '../../services/api';
import { DrillDownModal } from '../DrillDownModal';
import { GongCallLink } from '../GongCallLink';

/**
 * Common Objections Widget
 * Shows objection patterns from Gong call transcripts with drill-through to calls
 * @param {Object} props
 * @param {Array} props.customerData - Array of customer objects to filter insights by
 */
export function CommonObjectionsWidget({ customerData = [] }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Drill-through state
  const [selectedObjection, setSelectedObjection] = useState(null);
  const [companiesModalOpen, setCompaniesModalOpen] = useState(false);
  const [callsModalOpen, setCallsModalOpen] = useState(false);
  const [selectedCompanyForCalls, setSelectedCompanyForCalls] = useState(null);
  const [callsData, setCallsData] = useState([]);
  const [callsLoading, setCallsLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const companyNames = customerData
        .map(c => c['Company name'])
        .filter(Boolean);
      const report = await fetchFilteredGongInsights(companyNames);
      setData(report);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [customerData]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle objection row click - open companies modal
  const handleObjectionClick = (objection) => {
    setSelectedObjection(objection);
    setCompaniesModalOpen(true);
  };

  // Handle company row click - load calls for that company with objection filter
  const handleCompanyClick = async (companyRow) => {
    setSelectedCompanyForCalls(companyRow);
    setCallsLoading(true);
    setCallsModalOpen(true);

    try {
      const result = await fetchGongInsightCalls({
        companyNames: [companyRow['Company name']],
        insightType: 'objections',
        filter: selectedObjection.name,
      });
      setCallsData(result.calls || []);
    } catch (err) {
      console.error('Failed to load calls:', err);
      setCallsData([]);
    } finally {
      setCallsLoading(false);
    }
  };

  // Close modals
  const closeCompaniesModal = () => {
    setCompaniesModalOpen(false);
    setSelectedObjection(null);
  };

  const closeCallsModal = () => {
    setCallsModalOpen(false);
    setSelectedCompanyForCalls(null);
    setCallsData([]);
  };

  if (loading && !data) {
    return (
      <Widget title="Common Objections" subtitle="From Gong call transcripts" onRefresh={loadData} loading={loading}>
        <div style={{ padding: '40px', textAlign: 'center', color: '#111827' }}>
          Loading...
        </div>
      </Widget>
    );
  }

  if (error || !data) {
    return (
      <Widget title="Common Objections" subtitle="From Gong call transcripts" onRefresh={loadData} loading={loading}>
        <div style={{ padding: '40px', textAlign: 'center', color: '#111827' }}>
          <p style={{ marginBottom: '8px' }}>No Gong insights available yet.</p>
          <p style={{ fontSize: '12px' }}>Run the monthly batch job to generate insights.</p>
        </div>
      </Widget>
    );
  }

  const objections = data.objections || [];
  const topObjections = objections.slice(0, 10);
  const totalMentions = objections.reduce((sum, o) => sum + o.count, 0);

  // Categorize objections
  const categories = {
    security: ['soc2', 'soc 2', 'security', 'compliance', 'gdpr', 'infosec', 'ciso', 'security review', 'security_concern'],
    budget: ['budget', 'pricing', 'too expensive', 'cost', 'expensive', 'billing'],
    process: ['approval', 'legal', 'procurement', 'vendor review', 'it approval'],
    timing: ['not ready', 'next quarter', 'next year', 'hold off', 'other priorities', 'not a priority', 'timeline'],
  };

  const categorizedCounts = {
    security: 0,
    budget: 0,
    process: 0,
    timing: 0,
  };

  objections.forEach(obj => {
    const name = obj.name.toLowerCase();
    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some(kw => name.includes(kw))) {
        categorizedCounts[category] += obj.count;
        break;
      }
    }
  });

  // Build companies data for modal
  const getCompaniesForObjection = () => {
    if (!selectedObjection) return [];

    return (selectedObjection.companies || []).map(companyName => {
      const customerInfo = customerData.find(c => c['Company name'] === companyName);
      return {
        'Company name': companyName,
        'Total Amount': customerInfo?.['Total Amount'] || 0,
        'Number of Employees': customerInfo?.['Number of Employees'] || 0,
        'Clay Enriched Industry': customerInfo?.['Clay Enriched Industry'] || 'Unknown',
      };
    }).sort((a, b) => b['Total Amount'] - a['Total Amount']);
  };

  const companiesColumns = [
    { header: 'Company', field: 'Company name' },
    { header: 'Industry', field: 'Clay Enriched Industry' },
    { header: 'Employees', field: 'Number of Employees', format: 'number', align: 'right' },
    { header: 'Revenue', field: 'Total Amount', format: 'currency', align: 'right' },
  ];

  return (
    <>
      <Widget
        title="Common Objections"
        subtitle={`${totalMentions} objections identified across ${data.companiesWithInsights || 0} companies`}
        onRefresh={loadData}
        loading={loading}
      >
        {objections.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: '#111827' }}>
            No objection patterns found in transcripts.
          </div>
        ) : (
          <>
            {/* Category Summary */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '8px',
              marginBottom: '16px',
            }}>
              <CategoryCard label="Security/Compliance" count={categorizedCounts.security} color="#ef4444" />
              <CategoryCard label="Budget/Pricing" count={categorizedCounts.budget} color="#f97316" />
              <CategoryCard label="Process/Approval" count={categorizedCounts.process} color="#3b82f6" />
              <CategoryCard label="Timing" count={categorizedCounts.timing} color="#8b5cf6" />
            </div>

            {/* Top Objections List */}
            <div style={{
              borderTop: '1px solid #f3f4f6',
              paddingTop: '12px',
            }}>
              <h4 style={{
                fontSize: '11px',
                fontWeight: '600',
                color: '#111827',
                textTransform: 'uppercase',
                marginBottom: '8px',
              }}>
                Top Objections (click for details)
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {topObjections.map((objection, index) => (
                  <div
                    key={index}
                    onClick={() => handleObjectionClick(objection)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '6px 8px',
                      backgroundColor: index % 2 === 0 ? '#f9fafb' : 'transparent',
                      borderRadius: '4px',
                      fontSize: '13px',
                      cursor: 'pointer',
                      transition: 'background-color 0.15s',
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.backgroundColor = '#e0f2fe';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.backgroundColor = index % 2 === 0 ? '#f9fafb' : 'transparent';
                    }}
                  >
                    <span style={{ color: '#111827', textTransform: 'capitalize' }}>
                      {objection.name.replace(/_/g, ' ')}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{
                        color: '#111827',
                        fontSize: '12px',
                      }}>
                        {objection.count}
                      </span>
                      <span style={{
                        fontSize: '10px',
                        padding: '2px 6px',
                        backgroundColor: '#fef3c7',
                        color: '#92400e',
                        borderRadius: '10px',
                      }}>
                        {objection.companies?.length || 0} co.
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{
              marginTop: '16px',
              paddingTop: '12px',
              borderTop: '1px solid #f3f4f6',
              fontSize: '11px',
              color: '#111827',
            }}>
              Last updated: {data.generatedAt ? new Date(data.generatedAt).toLocaleDateString() : 'N/A'}
            </div>
          </>
        )}
      </Widget>

      {/* Companies Modal - Level 2 */}
      <DrillDownModal
        isOpen={companiesModalOpen}
        onClose={closeCompaniesModal}
        title={`Companies with "${selectedObjection?.name?.replace(/_/g, ' ') || 'Objection'}"`}
        subtitle={`${selectedObjection?.count || 0} total mentions`}
        data={getCompaniesForObjection()}
        columns={companiesColumns}
        onRowClick={handleCompanyClick}
      />

      {/* Calls Modal - Level 3 */}
      {callsModalOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            onClick={closeCallsModal}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.8)',
              backdropFilter: 'blur(4px)',
            }}
          />
          <div
            style={{
              position: 'relative',
              backgroundColor: '#1e293b',
              borderRadius: '12px',
              border: '1px solid #475569',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
              width: '100%',
              maxWidth: '800px',
              maxHeight: '80vh',
              margin: '16px',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '20px 24px',
                borderBottom: '1px solid #334155',
              }}
            >
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#ffffff', margin: 0 }}>
                  Gong Calls - {selectedCompanyForCalls?.['Company name']}
                </h2>
                <p style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>
                  Objection: {selectedObjection?.name?.replace(/_/g, ' ')} • {callsData.length} call{callsData.length !== 1 ? 's' : ''}
                </p>
              </div>
              <button
                onClick={closeCallsModal}
                style={{
                  padding: '8px',
                  backgroundColor: 'transparent',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  color: '#94a3b8',
                }}
              >
                <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div style={{ overflow: 'auto', flex: 1, padding: '16px 24px' }}>
              {callsLoading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                  Loading calls...
                </div>
              ) : callsData.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                  No calls found for this company and objection combination.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {callsData.map((call, index) => (
                    <div
                      key={index}
                      style={{
                        backgroundColor: '#334155',
                        borderRadius: '8px',
                        padding: '16px',
                        border: '1px solid #475569',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                        <div>
                          <span style={{
                            display: 'inline-block',
                            padding: '2px 8px',
                            backgroundColor: '#f97316',
                            color: '#ffffff',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: '500',
                            marginBottom: '8px',
                          }}>
                            {call.category?.replace(/_/g, ' ') || 'Objection'}
                          </span>
                          {call.matchedText && (
                            <p style={{ color: '#fbbf24', fontSize: '13px', fontWeight: '500', margin: 0 }}>
                              "{call.matchedText}"
                            </p>
                          )}
                        </div>
                        <GongCallLink callId={call.callId} />
                      </div>
                      {call.context && (
                        <p style={{
                          color: '#cbd5e1',
                          fontSize: '13px',
                          lineHeight: '1.5',
                          margin: 0,
                          backgroundColor: '#1e293b',
                          padding: '12px',
                          borderRadius: '6px',
                          maxHeight: '120px',
                          overflow: 'auto',
                        }}>
                          ...{call.context}...
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function CategoryCard({ label, count, color }) {
  return (
    <div style={{
      padding: '10px',
      backgroundColor: '#f9fafb',
      borderRadius: '6px',
      borderLeft: `3px solid ${color}`,
    }}>
      <div style={{ fontSize: '11px', color: '#111827', marginBottom: '2px' }}>
        {label}
      </div>
      <div style={{ fontSize: '18px', fontWeight: '600', color: '#111827' }}>
        {count}
      </div>
    </div>
  );
}
