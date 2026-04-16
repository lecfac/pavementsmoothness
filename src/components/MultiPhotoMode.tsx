import React, { useState, useRef } from 'react';
import { reconstructFromMultiplePhotos } from '../services/photogrammetryService';
import ResultDisplay, { type Point3D } from './ResultDisplay';
import './MultiPhotoMode.css';

interface Props {
  onBack: () => void;
}

interface MultiPhotoResult {
  mtd: number;
  confidence: number;
  timestamp: string;
  photoUrl: string;
  pointCount: number;
  coverage: number;
  pointCloud: Point3D[];
}

function MultiPhotoMode({ onBack }: Props) {
  const [phase, setPhase] = useState<'capture' | 'review' | 'processing' | 'results'>('capture');
  const [photos, setPhotos] = useState<string[]>([]);
  const [result, setResult] = useState<MultiPhotoResult | null>(null);
  const [error, setError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cameraReady, setCameraReady] = useState(false);

  React.useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 960 } }
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setCameraReady(true);
        }
      } catch (err) {
        console.error('Camera error:', err);
      }
    };

    startCamera();
    return () => {
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    canvasRef.current.width = videoRef.current.videoWidth;
    canvasRef.current.height = videoRef.current.videoHeight;
    ctx.drawImage(videoRef.current, 0, 0);
    const photoData = canvasRef.current.toDataURL('image/jpeg', 0.95);

    setPhotos([...photos, photoData]);
    setError('');
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const photoData = e.target?.result as string;
        setPhotos(prev => [...prev, photoData]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const handleReview = () => {
    if (photos.length < 2) {
      setError('Please capture at least 2 photos for 3D reconstruction');
      return;
    }
    if (photos.length > 5) {
      setError('Maximum 5 photos allowed. Using first 5 photos.');
      setPhotos(photos.slice(0, 5));
    }
    setPhase('review');
  };

  const handleProcess = async () => {
    setPhase('processing');
    setError('');

    try {
      const canvases: HTMLCanvasElement[] = [];

      for (const photoData of photos) {
        const img = new Image();
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = photoData;
        });

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Cannot create canvas context');

        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        canvases.push(canvas);
      }

      const reconstruction = await reconstructFromMultiplePhotos(canvases);

      const multiResult: MultiPhotoResult = {
        mtd: reconstruction.mtd,
        confidence: reconstruction.coverage,
        timestamp: new Date().toLocaleString(),
        photoUrl: photos[0],
        pointCount: reconstruction.pointCloud.length,
        coverage: reconstruction.coverage,
        pointCloud: reconstruction.pointCloud
      };

      setResult(multiResult);
      setPhase('results');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reconstruction failed');
      setPhase('review');
    }
  };

  const handleNewMeasurement = () => {
    setPhotos([]);
    setResult(null);
    setPhase('capture');
    setError('');
  };

  return (
    <div className="multi-photo-mode">
      <button className="btn-back" onClick={onBack}>
        ← Back
      </button>

      {phase === 'capture' && (
        <div className="card multi-capture">
          <h2>Capture Multiple Photos</h2>
          <p className="instructions">
            Capture 3-5 overlapping photos of the same pavement area from slightly different angles
          </p>

          {cameraReady && (
            <div className="camera-container">
              <video ref={videoRef} autoPlay playsInline className="camera-feed" />
              <div className="camera-overlay">
                <div className="focus-area"></div>
                <div className="photo-counter">Photo {photos.length + 1} / 5</div>
              </div>
            </div>
          )}

          <div className="button-group">
            {cameraReady && (
              <button className="btn btn-primary" onClick={capturePhoto}>
                📷 Capture Photo ({photos.length}/5)
              </button>
            )}
            <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
              📁 Upload Photos
            </button>
            <button
              className="btn btn-primary"
              onClick={handleReview}
              disabled={photos.length < 2}
            >
              → Next Step
            </button>
          </div>

          {error && <div className="error-message">{error}</div>}

          {photos.length > 0 && (
            <div className="photo-grid">
              <h3>Captured Photos ({photos.length})</h3>
              <div className="grid">
                {photos.map((photo, idx) => (
                  <div key={idx} className="photo-item">
                    <img src={photo} alt={`Photo ${idx + 1}`} />
                    <button
                      className="btn-remove"
                      onClick={() => removePhoto(idx)}
                      title="Remove this photo"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFileSelect}
          />
        </div>
      )}

      {phase === 'review' && (
        <div className="card review-card">
          <h2>Review Photos</h2>
          <p className="review-info">
            {photos.length} photos selected for 3D reconstruction
          </p>

          <div className="photo-gallery">
            {photos.map((photo, idx) => (
              <div key={idx} className="gallery-item">
                <img src={photo} alt={`Photo ${idx + 1}`} />
                <div className="photo-number">Photo {idx + 1}</div>
              </div>
            ))}
          </div>

          <div className="reconstruction-info">
            <h3>3D Reconstruction Process</h3>
            <ul>
              <li>Photos will be aligned using feature matching</li>
              <li>3D point cloud will be generated</li>
              <li>MTD calculated from surface reconstruction</li>
              <li>Processing time: ~15-30 seconds</li>
            </ul>
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="button-group">
            <button className="btn btn-secondary" onClick={() => setPhase('capture')}>
              ← Back
            </button>
            <button className="btn btn-primary" onClick={handleProcess}>
              🔄 Start Reconstruction
            </button>
          </div>
        </div>
      )}

      {phase === 'processing' && (
        <div className="card processing-card">
          <div className="processing-spinner">
            <div className="spinner"></div>
          </div>
          <h2>Processing Photos...</h2>
          <p>Performing 3D reconstruction and calculating MTD</p>
          <div className="progress-steps">
            <div className="step done">✓ Loaded {photos.length} photos</div>
            <div className="step active">⏳ Feature matching & alignment</div>
            <div className="step">⏳ 3D point cloud generation</div>
            <div className="step">⏳ MTD calculation</div>
          </div>
        </div>
      )}

      {phase === 'results' && result && (
        <ResultDisplay
          result={{
            mtd: result.mtd,
            confidence: result.confidence,
            timestamp: result.timestamp,
            photoUrl: result.photoUrl
          }}
          pointCloud={result.pointCloud}
          onNewMeasurement={handleNewMeasurement}
        />
      )}

      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  );
}

export default MultiPhotoMode;
