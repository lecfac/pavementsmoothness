import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import './ResultDisplay.css';
function ResultDisplay({ result, onNewMeasurement }) {
    const mtdValue = result.mtd.toFixed(2);
    const confidencePercent = (result.confidence * 100).toFixed(1);
    const getMTDCategory = (mtd) => {
        if (mtd < 0.5)
            return { category: 'Very Smooth', color: '#ff6b6b', risk: 'High' };
        if (mtd < 0.8)
            return { category: 'Smooth', color: '#ffa500', risk: 'Moderate' };
        if (mtd < 1.2)
            return { category: 'Normal', color: '#4ecdc4', risk: 'Low' };
        if (mtd < 1.6)
            return { category: 'Rough', color: '#45b7d1', risk: 'Very Low' };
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
    return (_jsxs("div", { className: "result-display card", children: [_jsx("h2", { children: "Measurement Complete" }), _jsxs("div", { className: "result-main", children: [_jsxs("div", { className: "result-image-section", children: [_jsx("img", { src: result.photoUrl, alt: "Measured pavement", className: "result-image" }), _jsx("p", { className: "timestamp", children: result.timestamp })] }), _jsxs("div", { className: "result-metrics", children: [_jsxs("div", { className: "metric-primary", children: [_jsxs("div", { className: "metric-value", style: { color: categoryInfo.color }, children: [mtdValue, " mm"] }), _jsx("div", { className: "metric-label", children: "Mean Texture Depth" })] }), _jsxs("div", { className: "metric-card", children: [_jsx("div", { className: "metric-icon", children: "\uD83D\uDCCA" }), _jsxs("div", { children: [_jsx("div", { className: "metric-label", children: "Category" }), _jsx("div", { className: "metric-detail", style: { color: categoryInfo.color }, children: categoryInfo.category })] })] }), _jsxs("div", { className: "metric-card", children: [_jsx("div", { className: "metric-icon", children: "\u26A0\uFE0F" }), _jsxs("div", { children: [_jsx("div", { className: "metric-label", children: "Skid Risk" }), _jsx("div", { className: "metric-detail", children: categoryInfo.risk })] })] }), _jsxs("div", { className: "metric-card", children: [_jsx("div", { className: "metric-icon", children: "\u2713" }), _jsxs("div", { children: [_jsx("div", { className: "metric-label", children: "Confidence" }), _jsxs("div", { className: "metric-detail", children: [confidencePercent, "%"] })] })] })] })] }), _jsxs("div", { className: "interpretation", children: [_jsx("h3", { children: "Interpretation" }), _jsxs("div", { className: "interpretation-content", children: [result.mtd < 0.5 && (_jsxs("p", { children: [_jsx("strong", { children: "Very Smooth Surface:" }), " This pavement has minimal texture depth, which may pose a slipping hazard, especially in wet conditions. Consider texture treatment such as grinding or seal coating."] })), result.mtd >= 0.5 && result.mtd < 0.8 && (_jsxs("p", { children: [_jsx("strong", { children: "Smooth Surface:" }), " While functional, this surface is on the lower end of acceptable texture. Monitor for wear and consider friction improvement treatments if wet weather incidents increase."] })), result.mtd >= 0.8 && result.mtd < 1.2 && (_jsxs("p", { children: [_jsx("strong", { children: "Normal Texture:" }), " Good pavement surface condition with adequate skid resistance. Normal maintenance and monitoring recommended."] })), result.mtd >= 1.2 && result.mtd < 1.6 && (_jsxs("p", { children: [_jsx("strong", { children: "Rough Surface:" }), " Higher texture depth provides good friction characteristics. Verify this is typical for the pavement type and design."] })), result.mtd >= 1.6 && (_jsxs("p", { children: [_jsx("strong", { children: "Very Rough Surface:" }), " Excellent friction characteristics, but verify surface condition for premature wear or durability concerns."] }))] })] }), _jsxs("div", { className: "button-group result-actions", children: [_jsx("button", { className: "btn btn-secondary", onClick: downloadResult, children: "\u2B07\uFE0F Download Results" }), _jsx("button", { className: "btn btn-primary", onClick: onNewMeasurement, children: "\uD83D\uDCF7 New Measurement" })] }), _jsx("div", { className: "accuracy-note", children: _jsxs("p", { children: [_jsx("strong", { children: "Note:" }), " This estimation has an accuracy of \u00B10.15mm compared to standard profilometer measurements. For official evaluations, professional equipment calibration is recommended."] }) })] }));
}
export default ResultDisplay;
