import React, { useState } from 'react';
import SinglePhotoMode from './components/SinglePhotoMode';
import MultiPhotoMode from './components/MultiPhotoMode';
import './App.css';

type Mode = 'menu' | 'single' | 'multi';

function App() {
  const [mode, setMode] = useState<Mode>('menu');

  return (
    <div className="app">
      <header className="header">
        <div className="container">
          <h1>Pavement MTD Estimator</h1>
          <p className="subtitle">Estimate pavement surface smoothness from photos</p>
        </div>
      </header>

      <main className="main-content">
        <div className="container">
          {mode === 'menu' && (
            <div className="menu-screen">
              <div className="card">
                <h2>Select Measurement Mode</h2>
                <div className="mode-description">
                  <p>Choose how you want to measure pavement surface smoothness (Mean Texture Depth)</p>
                </div>

                <div className="button-group">
                  <button
                    className="btn btn-primary"
                    onClick={() => setMode('single')}
                  >
                    📷 Single Photo Mode
                    <span className="btn-subtitle">Fast and simple</span>
                  </button>

                  <button
                    className="btn btn-secondary"
                    onClick={() => setMode('multi')}
                  >
                    📸 Multi-Photo Mode
                    <span className="btn-subtitle">More accurate (3-5 photos)</span>
                  </button>
                </div>

                <div className="info-box">
                  <h3>About MTD</h3>
                  <p>
                    Mean Texture Depth (MTD) measures the microscopic surface roughness of pavement,
                    critical for skid resistance and surface grip. Values typically range from 0.3-2.0 mm.
                  </p>
                </div>
              </div>
            </div>
          )}

          {mode === 'single' && (
            <SinglePhotoMode onBack={() => setMode('menu')} />
          )}

          {mode === 'multi' && (
            <MultiPhotoMode onBack={() => setMode('menu')} />
          )}
        </div>
      </main>

      <footer className="footer">
        <div className="container">
          <p>Pavement Smoothness MTD Estimator v1.0</p>
          <p className="accuracy-info">Accuracy: ±0.15mm vs profilometer</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
