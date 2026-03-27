import { useState, useEffect, useCallback } from 'react';
import { Widget } from './Widget';
import { fetchFilteredGongInsights, fetchGongInsightCalls } from '../../services/api';
import { DrillDownModal } from '../DrillDownModal';
import { GongCallLink } from '../GongCallLink';

/**
 * Feature Interest Widget
 * Shows which CodeRabbit features are mentioned most in Gong calls with drill-through
 * @param {Object} props
 * @param {Array} props.customerData - Array of customer objects to filter insights by
 */
export function FeatureInterestWidget({ customerData = [] }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Drill-through state
  const [selectedFeature, setSelectedFeature] = useState(null);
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

  // Handle feature click - open companies modal
  const handleFeatureClick = (feature) => {
    setSelectedFeature(feature);
    setCompaniesModalOpen(true);
  };

  // Handle company row click - load calls for that company with feature filter
  const handleCompanyClick = async (companyRow) => {
    setSelectedCompanyForCalls(companyRow);
    setCallsLoading(true);
    setCallsModalOpen(true);

    try {
      const result = await fetchGongInsightCalls({
        companyNames: [companyRow['Company name']],
        insightType: 'features',
        filter: selectedFeature.name,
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
    setSelectedFeature(null);
  };

  const closeCallsModal = () => {
    setCallsModalOpen(false);
    setSelectedCompanyForCalls(null);
    setCallsData([]);
  };

  if (loading && !data) {
    return (
      <Widget title="Feature Interest" subtitle="From Gong call transcripts" onRefresh={loadData} loading={loading}>
        <div style={{ padding: '40px', textAlign: 'center', color: '#111827' }}>
          Loading...
        </div>
      </Widget>
    );
  }

  if (error || !data) {
    return (
      <Widget title="Feature Interest" subtitle="From Gong call transcripts" onRefresh={loadData} loading={loading}>
        <div style={{ padding: '40px', textAlign: 'center', color: '#111827' }}>
          <p style={{ marginBottom: '8px' }}>No Gong insights available yet.</p>
          <p style={{ fontSize: '12px' }}>Run the monthly batch job to generate insights.</p>
        </div>
      </Widget>
    );
  }

  // featureRequests is what's returned from the API
  const features = data.featureRequests || data.features || [];
  const topFeatures = features.slice(0, 8);
  const totalFeatureMentions = features.reduce((sum, f) => sum + f.count, 0);

  // Build companies data for modal
  const getCompaniesForFeature = () => {
    if (!selectedFeature) return [];

    return (selectedFeature.companies || []).map(companyName => {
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
        title="Feature Interest"
        subtitle={`${totalFeatureMentions} feature mentions across ${data.companiesWithInsights || 0} companies`}
        onRefresh={loadData}
        loading={loading}
      >
        {features.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: '#111827' }}>
            No feature mentions found in transcripts.
          </div>
        ) : (
          <>
            {/* Top Features */}
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{
                fontSize: '11px',
                fontWeight: '600',
                color: '#111827',
                textTransform: 'uppercase',
                marginBottom: '10px',
              }}>
                Most Discussed Features (click for details)
              </h4>
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px',
              }}>
                {topFeatures.map((feature, index) => (
                  <FeatureTag
                    key={index}
                    name={feature.name}
                    count={feature.count}
                    companyCount={feature.companies?.length || 0}
                    rank={index}
                    onClick={() => handleFeatureClick(feature)}
                  />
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
        title={`Companies mentioning "${selectedFeature?.name?.replace(/_/g, ' ') || 'Feature'}"`}
        subtitle={`${selectedFeature?.count || 0} total mentions`}
        data={getCompaniesForFeature()}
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
                  Feature: {selectedFeature?.name?.replace(/_/g, ' ')} • {callsData.length} call{callsData.length !== 1 ? 's' : ''}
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
                  No calls found for this company and feature combination.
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
                            backgroundColor: '#22c55e',
                            color: '#ffffff',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: '500',
                            marginBottom: '8px',
                          }}>
                            {call.category?.replace(/_/g, ' ') || 'Feature Request'}
                          </span>
                          {call.matchedText && (
                            <p style={{ color: '#4ade80', fontSize: '13px', fontWeight: '500', margin: 0 }}>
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

function FeatureTag({ name, count, companyCount, rank, onClick }) {
  // Larger font/style for top features
  const isTop = rank < 3;
  const backgroundColor = isTop ? '#dcfce7' : '#f3f4f6';
  const textColor = isTop ? '#166534' : '#111827';
  const fontSize = isTop ? '13px' : '12px';
  const fontWeight = isTop ? '500' : '400';

  return (
    <div
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '4px 10px',
        backgroundColor,
        borderRadius: '16px',
        fontSize,
        fontWeight,
        cursor: 'pointer',
        transition: 'transform 0.15s, box-shadow 0.15s',
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.transform = 'scale(1.05)';
        e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.transform = 'scale(1)';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      <span style={{ color: textColor, textTransform: 'capitalize' }}>
        {name.replace(/_/g, ' ')}
      </span>
      <span style={{
        color: isTop ? '#15803d' : '#111827',
        fontSize: '11px',
      }}>
        ({count})
      </span>
    </div>
  );
}
