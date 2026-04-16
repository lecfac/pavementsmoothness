import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import './CameraCapture.css';
function CameraCapture({ onCapture }) {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [cameraReady, setCameraReady] = useState(false);
    const [error, setError] = useState('');
    const fileInputRef = useRef(null);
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
            }
            catch (err) {
                setError('Camera access denied. Please allow camera permission or use file upload.');
                console.error('Camera error:', err);
            }
        };
        startCamera();
        return () => {
            if (videoRef.current && videoRef.current.srcObject) {
                const stream = videoRef.current.srcObject;
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, []);
    const handleCapture = () => {
        if (!videoRef.current || !canvasRef.current)
            return;
        const ctx = canvasRef.current.getContext('2d');
        if (!ctx)
            return;
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        ctx.drawImage(videoRef.current, 0, 0);
        const photoData = canvasRef.current.toDataURL('image/jpeg', 0.95);
        onCapture(photoData);
    };
    const handleFileSelect = (event) => {
        const file = event.target.files?.[0];
        if (!file)
            return;
        const reader = new FileReader();
        reader.onload = (e) => {
            const photoData = e.target?.result;
            onCapture(photoData);
        };
        reader.readAsDataURL(file);
    };
    return (_jsxs("div", { className: "card camera-capture", children: [_jsx("h2", { children: "Capture Pavement Photo" }), error && (_jsx("div", { className: "error-banner", children: _jsx("p", { children: error }) })), _jsx("div", { className: "camera-container", children: cameraReady ? (_jsxs(_Fragment, { children: [_jsx("video", { ref: videoRef, autoPlay: true, playsInline: true, className: "camera-feed" }), _jsxs("div", { className: "camera-overlay", children: [_jsx("div", { className: "focus-area" }), _jsx("p", { className: "camera-hint", children: "Position the pavement surface in the frame" })] })] })) : (_jsxs("div", { className: "camera-placeholder", children: [_jsx("div", { className: "placeholder-icon", children: "\uD83D\uDCF8" }), _jsx("p", { children: "Camera initializing or not available" }), _jsx("p", { className: "placeholder-subtext", children: "Use file upload instead" })] })) }), _jsxs("div", { className: "button-group", children: [cameraReady && (_jsx("button", { className: "btn btn-primary", onClick: handleCapture, children: "\uD83D\uDCF7 Capture Photo" })), _jsx("button", { className: "btn btn-secondary", onClick: () => fileInputRef.current?.click(), children: "\uD83D\uDCC1 Upload Photo" })] }), _jsx("input", { ref: fileInputRef, type: "file", accept: "image/*", style: { display: 'none' }, onChange: handleFileSelect }), _jsxs("div", { className: "guidelines", children: [_jsx("h3", { children: "Photo Guidelines" }), _jsxs("ul", { children: [_jsx("li", { children: "Ensure good lighting (natural light preferred)" }), _jsx("li", { children: "Hold camera perpendicular to the surface" }), _jsx("li", { children: "Capture an unobstructed pavement area (20-30cm)" }), _jsx("li", { children: "Avoid shadows, puddles, or loose materials" }), _jsx("li", { children: "Keep the camera stable during capture" })] })] }), _jsx("canvas", { ref: canvasRef, style: { display: 'none' } })] }));
}
export default CameraCapture;
