// src/components/landing/glossyDropletRenderer.js

/**
 * Creates an offscreen canvas containing a glossy water droplet matching the
 * highlight, curved rim reflection, and blue gradient in the reference image.
 */
export function createGlossyDropletCanvas(size = 160) {
    if (typeof document === 'undefined') return null;

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, size, size);

    const cx = size * 0.5;
    const topY = size * 0.14;
    const bottomY = size * 0.86;
    const radiusX = size * 0.27;
    const centerY = size * 0.61;

    // Teardrop path
    const traceDroplet = () => {
        ctx.beginPath();
        ctx.moveTo(cx, topY);
        ctx.bezierCurveTo(
            cx + radiusX * 0.25,
            size * 0.31,
            cx + radiusX * 1.05,
            size * 0.45,
            cx + radiusX,
            centerY
        );
        ctx.arc(cx, centerY, radiusX, 0, Math.PI, false);
        ctx.bezierCurveTo(
            cx - radiusX * 1.05,
            size * 0.45,
            cx - radiusX * 0.25,
            size * 0.31,
            cx,
            topY
        );
        ctx.closePath();
    };

    // Soft outer aqua glow
    ctx.save();
    ctx.shadowColor = 'rgba(56, 189, 248, 0.35)';
    ctx.shadowBlur = size * 0.08;
    traceDroplet();
    ctx.fillStyle = '#0ea5e9';
    ctx.fill();
    ctx.restore();

    // Rich blue radial + vertical body gradient
    ctx.save();
    traceDroplet();
    ctx.clip();

    const bodyGrad = ctx.createRadialGradient(
        cx - radiusX * 0.2,
        centerY - radiusX * 0.15,
        size * 0.03,
        cx,
        centerY + radiusX * 0.1,
        radiusX * 1.35
    );
    bodyGrad.addColorStop(0, '#7dd3fc');
    bodyGrad.addColorStop(0.38, '#2589bd');
    bodyGrad.addColorStop(0.78, '#0c5a8a');
    bodyGrad.addColorStop(1, '#083b5e');

    ctx.fillStyle = bodyGrad;
    ctx.fillRect(0, 0, size, size);

    // Top-left bright specular highlight arc + lower dot
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.88)';
    ctx.lineWidth = Math.max(2.5, size * 0.026);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(
        cx,
        centerY,
        radiusX * 0.78,
        Math.PI * 1.06,
        Math.PI * 1.36,
        false
    );
    ctx.stroke();

    ctx.fillStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.beginPath();
    ctx.ellipse(
        cx - radiusX * 0.76,
        centerY - radiusX * 0.14,
        size * 0.024,
        size * 0.034,
        -0.2,
        0,
        Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    // Bottom curved internal bounce highlight
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
    ctx.lineWidth = Math.max(2, size * 0.022);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(
        cx,
        centerY,
        radiusX * 0.74,
        Math.PI * 0.24,
        Math.PI * 0.66,
        false
    );
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // Crisp outer rim definition
    ctx.save();
    traceDroplet();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.lineWidth = Math.max(1, size * 0.008);
    ctx.stroke();
    ctx.restore();

    void bottomY;
    return canvas;
}