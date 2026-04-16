import React, { useState, useRef } from 'react';
import { predictMTDFromPhoto } from '../services/mlService';
import CameraCapture from './CameraCapture';
import ResultDisplay from './ResultDisplay';
import './SinglePhotoMode.css';

interface Props {
  onBack: () => void;
}

export interface MTDResult {
  mtd: number;
  confidence: number;
  timestamp: string;
  photoUrl: string;
}

function SinglePhotoMode({ onBack }: Props) {
  const [phase, setPhase] = useState<'capture' | 'preview' | 'results'>('capture');
  const [result, setResult] = useState<MTDResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const photoRef = useRef<string>('');

  const handleCapture = async (photoData: string) => {
    photoRef.current = photoData;
    setPhase('preview');
  };

  const handleConfirm = async () => {
    if (!photoRef.current) return;

    setLoading(true);
    setError('');

    try {
      const img = new Image();
      img.onload = async () => {
        if (!canvasRef.current) return;

        const ctx = canvasRef.current.getContext('2d');
        if (!ctx) throw new Error('Cannot get canvas context');

        canvasRef.current.width = img.width;
        canvasRef.current.height = img.height;
        ctx.drawImage(img, 0, 0);

        const prediction = await predictMTDFromPhoto(canvasRef.current);

        const newResult: MTDResult = {
          mtd: prediction.mtd,
          confidence: prediction.confidence,
          timestamp: new Date().toLocaleString(),
          photoUrl: photoRef.current
        };

        setResult(newResult);
        setPhase('results');
        setLoading(false);
      };

      img.onerror = () => {
        setError('Failed to load image');
        setLoading(false);
      };

      img.src = photoRef.current;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prediction failed');
      setLoading(false);
    }
  };

  const handleRetake = () => {
    setPhase('capture');
    setResult(null);
    photoRef.current = '';
  };

  const handleNewMeasurement = () => {
    setPhase('capture');
    setResult(null);
    photoRef.current = '';
  };

  return (
    <div className="single-photo-mode">
      <button className="btn-back" onClick={onBack}>
        ← Back
      </button>

      {phase === 'capture' && (
        <CameraCapture onCapture={handleCapture} />
      )}

      {phase === 'preview' && (
        <div className="card preview-card">
          <h2>Review Photo</h2>
          <div className="preview-container">
            <img src={photoRef.current} alt="Preview" className="preview-image" />
          </div>
          <p className="preview-instructions">
            Make sure the pavement surface is clear and well-lit. The photo should show a smooth,
            representative area without shadows or water.
          </p>
          <div className="button-group preview-buttons">
            <button className="btn btn-secondary" onClick={handleRetake}>
              ↻ Retake Photo
            </button>
            <button className="btn btn-primary" onClick={handleConfirm} disabled={loading}>
              {loading ? 'Analyzing...' : '✓ Analyze MTD'}
            </button>
          </div>
          {error && <div className="error-message">{error}</div>}
        </div>
      )}

      {phase === 'results' && result && (
        <ResultDisplay result={result} onNewMeasurement={handleNewMeasurement} />
      )}

      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  );
}

export default SinglePhotoMode;
