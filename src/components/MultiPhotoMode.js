import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React, { useState, useRef } from 'react';
import { reconstructFromMultiplePhotos } from '../services/photogrammetryService';
import ResultDisplay from './ResultDisplay';
import './MultiPhotoMode.css';
function MultiPhotoMode({ onBack }) {
    const [phase, setPhase] = useState('capture');
    const [photos, setPhotos] = useState([]);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const fileInputRef = useRef(null);
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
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
            }
            catch (err) {
                console.error('Camera error:', err);
            }
        };
        startCamera();
        return () => {
            if (videoRef.current?.srcObject) {
                const stream = videoRef.current.srcObject;
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, []);
    const capturePhoto = () => {
        if (!videoRef.current || !canvasRef.current)
            return;
        const ctx = canvasRef.current.getContext('2d');
        if (!ctx)
            return;
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        ctx.drawImage(videoRef.current, 0, 0);
        const photoData = canvasRef.current.toDataURL('image/jpeg', 0.95);
        setPhotos([...photos, photoData]);
        setError('');
    };
    const handleFileSelect = (event) => {
        const files = event.target.files;
        if (!files)
            return;
        Array.from(files).forEach(file => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const photoData = e.target?.result;
                setPhotos(prev => [...prev, photoData]);
            };
            reader.readAsDataURL(file);
        });
    };
    const removePhoto = (index) => {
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
            const canvases = [];
            for (const photoData of photos) {
                const img = new Image();
                await new Promise((resolve, reject) => {
                    img.onload = resolve;
                    img.onerror = reject;
                    img.src = photoData;
                });
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                if (!ctx)
                    throw new Error('Cannot create canvas context');
                canvas.width = img.width;
                canvas.height = img.height;
                ctx.drawImage(img, 0, 0);
                canvases.push(canvas);
            }
            const reconstruction = await reconstructFromMultiplePhotos(canvases);
            const multiResult = {
                mtd: reconstruction.mtd,
                confidence: reconstruction.coverage,
                timestamp: new Date().toLocaleString(),
                photoUrl: photos[0],
                pointCount: reconstruction.pointCloud.length,
                coverage: reconstruction.coverage
            };
            setResult(multiResult);
            setPhase('results');
        }
        catch (err) {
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
    return (_jsxs("div", { className: "multi-photo-mode", children: [_jsx("button", { className: "btn-back", onClick: onBack, children: "\u2190 Back" }), phase === 'capture' && (_jsxs("div", { className: "card multi-capture", children: [_jsx("h2", { children: "Capture Multiple Photos" }), _jsx("p", { className: "instructions", children: "Capture 3-5 overlapping photos of the same pavement area from slightly different angles" }), cameraReady && (_jsxs("div", { className: "camera-container", children: [_jsx("video", { ref: videoRef, autoPlay: true, playsInline: true, className: "camera-feed" }), _jsxs("div", { className: "camera-overlay", children: [_jsx("div", { className: "focus-area" }), _jsxs("div", { className: "photo-counter", children: ["Photo ", photos.length + 1, " / 5"] })] })] })), _jsxs("div", { className: "button-group", children: [cameraReady && (_jsxs("button", { className: "btn btn-primary", onClick: capturePhoto, children: ["\uD83D\uDCF7 Capture Photo (", photos.length, "/5)"] })), _jsx("button", { className: "btn btn-secondary", onClick: () => fileInputRef.current?.click(), children: "\uD83D\uDCC1 Upload Photos" }), _jsx("button", { className: "btn btn-primary", onClick: handleReview, disabled: photos.length < 2, children: "\u2192 Next Step" })] }), error && _jsx("div", { className: "error-message", children: error }), photos.length > 0 && (_jsxs("div", { className: "photo-grid", children: [_jsxs("h3", { children: ["Captured Photos (", photos.length, ")"] }), _jsx("div", { className: "grid", children: photos.map((photo, idx) => (_jsxs("div", { className: "photo-item", children: [_jsx("img", { src: photo, alt: `Photo ${idx + 1}` }), _jsx("button", { className: "btn-remove", onClick: () => removePhoto(idx), title: "Remove this photo", children: "\u2715" })] }, idx))) })] })), _jsx("input", { ref: fileInputRef, type: "file", multiple: true, accept: "image/*", style: { display: 'none' }, onChange: handleFileSelect })] })), phase === 'review' && (_jsxs("div", { className: "card review-card", children: [_jsx("h2", { children: "Review Photos" }), _jsxs("p", { className: "review-info", children: [photos.length, " photos selected for 3D reconstruction"] }), _jsx("div", { className: "photo-gallery", children: photos.map((photo, idx) => (_jsxs("div", { className: "gallery-item", children: [_jsx("img", { src: photo, alt: `Photo ${idx + 1}` }), _jsxs("div", { className: "photo-number", children: ["Photo ", idx + 1] })] }, idx))) }), _jsxs("div", { className: "reconstruction-info", children: [_jsx("h3", { children: "3D Reconstruction Process" }), _jsxs("ul", { children: [_jsx("li", { children: "Photos will be aligned using feature matching" }), _jsx("li", { children: "3D point cloud will be generated" }), _jsx("li", { children: "MTD calculated from surface reconstruction" }), _jsx("li", { children: "Processing time: ~15-30 seconds" })] })] }), error && _jsx("div", { className: "error-message", children: error }), _jsxs("div", { className: "button-group", children: [_jsx("button", { className: "btn btn-secondary", onClick: () => setPhase('capture'), children: "\u2190 Back" }), _jsx("button", { className: "btn btn-primary", onClick: handleProcess, children: "\uD83D\uDD04 Start Reconstruction" })] })] })), phase === 'processing' && (_jsxs("div", { className: "card processing-card", children: [_jsx("div", { className: "processing-spinner", children: _jsx("div", { className: "spinner" }) }), _jsx("h2", { children: "Processing Photos..." }), _jsx("p", { children: "Performing 3D reconstruction and calculating MTD" }), _jsxs("div", { className: "progress-steps", children: [_jsxs("div", { className: "step done", children: ["\u2713 Loaded ", photos.length, " photos"] }), _jsx("div", { className: "step active", children: "\u23F3 Feature matching & alignment" }), _jsx("div", { className: "step", children: "\u23F3 3D point cloud generation" }), _jsx("div", { className: "step", children: "\u23F3 MTD calculation" })] })] })), phase === 'results' && result && (_jsx(ResultDisplay, { result: {
                    mtd: result.mtd,
                    confidence: result.confidence,
                    timestamp: result.timestamp,
                    photoUrl: result.photoUrl
                }, onNewMeasurement: handleNewMeasurement })), _jsx("canvas", { ref: canvasRef, style: { display: 'none' } })] }));
}
export default MultiPhotoMode;
