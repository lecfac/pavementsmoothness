import React, { useEffect, useRef, useState } from 'react';
import './CameraCapture.css';

interface Props {
  onCapture: (photoData: string) => void;
}

function CameraCapture({ onCapture }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [error, setError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 960 }
          }
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setCameraReady(true);
        }
      } catch (err) {
        setError('Camera access denied. Please allow camera permission or use file upload.');
        console.error('Camera error:', err);
      }
    };

    startCamera();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    canvasRef.current.width = videoRef.current.videoWidth;
    canvasRef.current.height = videoRef.current.videoHeight;
    ctx.drawImage(videoRef.current, 0, 0);

    const photoData = canvasRef.current.toDataURL('image/jpeg', 0.95);
    onCapture(photoData);
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const photoData = e.target?.result as string;
      onCapture(photoData);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="card camera-capture">
      <h2>Capture Pavement Photo</h2>

      {error && (
        <div className="error-banner">
          <p>{error}</p>
        </div>
      )}

      <div className="camera-container">
        {cameraReady ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="camera-feed"
            />
            <div className="camera-overlay">
              <div className="focus-area"></div>
              <p className="camera-hint">Position the pavement surface in the frame</p>
            </div>
          </>
        ) : (
          <div className="camera-placeholder">
            <div className="placeholder-icon">📸</div>
            <p>Camera initializing or not available</p>
            <p className="placeholder-subtext">Use file upload instead</p>
          </div>
        )}
      </div>

      <div className="button-group">
        {cameraReady && (
          <button className="btn btn-primary" onClick={handleCapture}>
            📷 Capture Photo
          </button>
        )}

        <button
          className="btn btn-secondary"
          onClick={() => fileInputRef.current?.click()}
        >
          📁 Upload Photo
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileSelect}
      />

      <div className="guidelines">
        <h3>Photo Guidelines</h3>
        <ul>
          <li>Ensure good lighting (natural light preferred)</li>
          <li>Hold camera perpendicular to the surface</li>
          <li>Capture an unobstructed pavement area (20-30cm)</li>
          <li>Avoid shadows, puddles, or loose materials</li>
          <li>Keep the camera stable during capture</li>
        </ul>
      </div>

      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  );
}

export default CameraCapture;
