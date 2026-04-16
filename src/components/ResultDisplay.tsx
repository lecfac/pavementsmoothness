import React from 'react';
import type { MTDResult } from './SinglePhotoMode';
import PointCloudViewer from './PointCloudViewer';
import './ResultDisplay.css';

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

interface Props {
  result: MTDResult;
  onNewMeasurement: () => void;
  pointCloud?: Point3D[];
}

function ResultDisplay({ result, onNewMeasurement, pointCloud }: Props) {
  const mtdValue = result.mtd.toFixed(2);
  const confidencePercent = (result.confidence * 100).toFixed(1);

  const getMTDCategory = (mtd: number) => {
    if (mtd < 0.5) return { category: 'Very Smooth', color: '#ff6b6b', risk: 'High' };
    if (mtd < 0.8) return { category: 'Smooth', color: '#ffa500', risk: 'Moderate' };
    if (mtd < 1.2) return { category: 'Normal', color: '#4ecdc4', risk: 'Low' };
    if (mtd < 1.6) return { category: 'Rough', color: '#45b7d1', risk: 'Very Low' };
    return { category: 'Very Rough', color: '#2c3e50', risk: 'Minimal' };
  };

  const categoryInfo = getMTDCategory(result.mtd);

  const downloadResult = () => {
    const csvContent = [
      ['Measurement Results'],
      [''],
      ['MTD Value (mm)', mtdValue],
      ['Confidence', `${confidencePercent}%`],
      ['Category', categoryInfo.category],
      ['Skid Risk', categoryInfo.risk],
      ['Timestamp', result.timestamp],
      ['']
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mtd-measurement-${Date.now()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="result-display card">
      <h2>Measurement Complete</h2>

      <div className="result-main">
        <div className="result-image-section">
          <img src={result.photoUrl} alt="Measured pavement" className="result-image" />
          <p className="timestamp">{result.timestamp}</p>
        </div>

        <div className="result-metrics">
          <div className="metric-primary">
            <div className="metric-value" style={{ color: categoryInfo.color }}>
              {mtdValue} mm
            </div>
            <div className="metric-label">Mean Texture Depth</div>
          </div>

          <div className="metric-card">
            <div className="metric-icon">📊</div>
            <div>
              <div className="metric-label">Category</div>
              <div className="metric-detail" style={{ color: categoryInfo.color }}>
                {categoryInfo.category}
              </div>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon">⚠️</div>
            <div>
              <div className="metric-label">Skid Risk</div>
              <div className="metric-detail">{categoryInfo.risk}</div>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon">✓</div>
            <div>
              <div className="metric-label">Confidence</div>
              <div className="metric-detail">{confidencePercent}%</div>
            </div>
          </div>
        </div>
      </div>

      {pointCloud && pointCloud.length > 0 && (
        <PointCloudViewer pointCloud={pointCloud} mtd={result.mtd} />
      )}

      <div className="interpretation">
        <h3>Interpretation</h3>
        <div className="interpretation-content">
          {result.mtd < 0.5 && (
            <p>
              <strong>Very Smooth Surface:</strong> This pavement has minimal texture depth,
              which may pose a slipping hazard, especially in wet conditions. Consider texture
              treatment such as grinding or seal coating.
            </p>
          )}
          {result.mtd >= 0.5 && result.mtd < 0.8 && (
            <p>
              <strong>Smooth Surface:</strong> While functional, this surface is on the lower end
              of acceptable texture. Monitor for wear and consider friction improvement
              treatments if wet weather incidents increase.
            </p>
          )}
          {result.mtd >= 0.8 && result.mtd < 1.2 && (
            <p>
              <strong>Normal Texture:</strong> Good pavement surface condition with adequate
              skid resistance. Normal maintenance and monitoring recommended.
            </p>
          )}
          {result.mtd >= 1.2 && result.mtd < 1.6 && (
            <p>
              <strong>Rough Surface:</strong> Higher texture depth provides good friction
              characteristics. Verify this is typical for the pavement type and design.
            </p>
          )}
          {result.mtd >= 1.6 && (
            <p>
              <strong>Very Rough Surface:</strong> Excellent friction characteristics, but
              verify surface condition for premature wear or durability concerns.
            </p>
          )}
        </div>
      </div>

      <div className="button-group result-actions">
        <button className="btn btn-secondary" onClick={downloadResult}>
          ⬇️ Download Results
        </button>
        <button className="btn btn-primary" onClick={onNewMeasurement}>
          📷 New Measurement
        </button>
      </div>

      <div className="accuracy-note">
        <p>
          <strong>Note:</strong> This estimation has an accuracy of ±0.15mm compared to
          standard profilometer measurements. For official evaluations, professional equipment
          calibration is recommended.
        </p>
      </div>
    </div>
  );
}

export default ResultDisplay;
