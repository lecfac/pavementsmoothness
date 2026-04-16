import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useRef } from 'react';
import { predictMTDFromPhoto } from '../services/mlService';
import CameraCapture from './CameraCapture';
import ResultDisplay from './ResultDisplay';
import './SinglePhotoMode.css';
function SinglePhotoMode({ onBack }) {
    const [phase, setPhase] = useState('capture');
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const canvasRef = useRef(null);
    const photoRef = useRef('');
    const handleCapture = async (photoData) => {
        photoRef.current = photoData;
        setPhase('preview');
    };
    const handleConfirm = async () => {
        if (!photoRef.current)
            return;
        setLoading(true);
        setError('');
        try {
            const img = new Image();
            img.onload = async () => {
                if (!canvasRef.current)
                    return;
                const ctx = canvasRef.current.getContext('2d');
                if (!ctx)
                    throw new Error('Cannot get canvas context');
                canvasRef.current.width = img.width;
                canvasRef.current.height = img.height;
                ctx.drawImage(img, 0, 0);
                const prediction = await predictMTDFromPhoto(canvasRef.current);
                const newResult = {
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
        }
        catch (err) {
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
    return (_jsxs("div", { className: "single-photo-mode", children: [_jsx("button", { className: "btn-back", onClick: onBack, children: "\u2190 Back" }), phase === 'capture' && (_jsx(CameraCapture, { onCapture: handleCapture })), phase === 'preview' && (_jsxs("div", { className: "card preview-card", children: [_jsx("h2", { children: "Review Photo" }), _jsx("div", { className: "preview-container", children: _jsx("img", { src: photoRef.current, alt: "Preview", className: "preview-image" }) }), _jsx("p", { className: "preview-instructions", children: "Make sure the pavement surface is clear and well-lit. The photo should show a smooth, representative area without shadows or water." }), _jsxs("div", { className: "button-group preview-buttons", children: [_jsx("button", { className: "btn btn-secondary", onClick: handleRetake, children: "\u21BB Retake Photo" }), _jsx("button", { className: "btn btn-primary", onClick: handleConfirm, disabled: loading, children: loading ? 'Analyzing...' : '✓ Analyze MTD' })] }), error && _jsx("div", { className: "error-message", children: error })] })), phase === 'results' && result && (_jsx(ResultDisplay, { result: result, onNewMeasurement: handleNewMeasurement })), _jsx("canvas", { ref: canvasRef, style: { display: 'none' } })] }));
}
export default SinglePhotoMode;
