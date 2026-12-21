import BaseModal from '@/app/components/baseModal';
import React, { useRef, useState, useEffect, useCallback } from 'react';

/**
 * Type definitions for the Signature Pad
 */
interface Point {
  x: number;
  y: number;
}

interface Stroke {
  color: string;
  width: number;
  points: Point[];
}

/**
 * Custom Signature Pad Component (TypeScript)
 * Built with pure HTML5 Canvas API (zero external dependencies).
 * Features:
 * - Mouse, Touch & Stylus (Pointer Events) support
 * - Smooth drawing with customizable color & stroke width
 * - High-DPI (Retina) display scaling
 * - Undo / Clear history stack
 * - Export to PNG (transparent or white background) & SVG
 * - Copy Data URL to clipboard with toast feedback
 */
export default function SignaturePad({onImage,onClose}:{onImage:(base64:string)=>void;onClose:()=>void}): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Drawing state
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [hasSignature, setHasSignature] = useState<boolean>(false);
  const [strokeColor, _setStrokeColor] = useState<string>('#3b5697');
  const [strokeWidth, _setStrokeWidth] = useState<number>(3);
  const [transparentBg, _setTransparentBg] = useState<boolean>(true);

  // History for Undo (stores canvas data URLs)
  const [_history, setHistory] = useState<string[]>([]);

  // Store vector strokes so we can also export clean SVGs
  const strokesRef = useRef<Stroke[]>([]);
  const currentStrokeRef = useRef<Stroke | null>(null);

  
  const resizeCanvas = useCallback((): void => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    // Save current image before resizing clears it
    const tempImage: string | null = canvas.width > 0 && canvas.height > 0 ? canvas.toDataURL() : null;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Restore previous drawing if one existed
    if (tempImage && hasSignature) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
      };
      img.src = tempImage;
    }
  }, [hasSignature]);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [resizeCanvas]);

  /**
   * Gets pointer coordinates relative to the canvas element.
   */
  const getCoordinates = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  /**
   * Starts a new drawing stroke.
   */
  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Capture pointer so drawing continues smoothly even if pointer leaves briefly
    const target = e.target as HTMLCanvasElement;
    if (target.setPointerCapture) {
      target.setPointerCapture(e.pointerId);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);

    // Save snapshot for Undo before starting a new stroke
    setHistory((prev) => [...prev, canvas.toDataURL()]);

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Draw a single dot in case the user just clicks/taps
    ctx.lineTo(x + 0.01, y + 0.01);
    ctx.stroke();

    currentStrokeRef.current = {
      color: strokeColor,
      width: strokeWidth,
      points: [{ x, y }],
    };

    setIsDrawing(true);
    setHasSignature(true);
  };

  /**
   * Continues the active drawing stroke.
   */
  const draw = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    if (!isDrawing) return;
    e.preventDefault();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);

    const stroke = currentStrokeRef.current;
    if (stroke && stroke.points.length > 0) {
      const lastPoint = stroke.points[stroke.points.length - 1];
      const midX = (lastPoint.x + x) / 2;
      const midY = (lastPoint.y + y) / 2;

      // Quadratic curve for silky-smooth lines
      ctx.quadraticCurveTo(lastPoint.x, lastPoint.y, midX, midY);
      ctx.stroke();
      stroke.points.push({ x, y });
    }
  };

  /**
   * Ends the current drawing stroke.
   */
  const stopDrawing = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    if (!isDrawing) return;
    e.preventDefault();

    const target = e.target as HTMLCanvasElement;
    if (target.releasePointerCapture) {
      try {
        target.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture was already released
      }
    }

    if (currentStrokeRef.current) {
      strokesRef.current.push(currentStrokeRef.current);
      currentStrokeRef.current = null;
    }

    setIsDrawing(false);
  };

  const getPngDataUrl = (): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    if (transparentBg) {
      return canvas.toDataURL('image/png');
    }

    // Composite onto a temporary white canvas
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tCtx = tempCanvas.getContext('2d');
    if (!tCtx) return null;

    tCtx.fillStyle = '#ffffff';
    tCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
    tCtx.drawImage(canvas, 0, 0);
    return tempCanvas.toDataURL('image/png');
  };

  
  const handleDownloadPng = (): void => {
    if (!hasSignature) return;
    const dataUrl = getPngDataUrl();
    if (!dataUrl) return;
    onImage(dataUrl);
    // const link = document.createElement('a');
    // link.download = `signature-${Date.now()}.png`;
    // link.href = dataUrl;
    // link.click();
  };

//   const handleDownloadSvg = (): void => {
//     if (!hasSignature || !containerRef.current) return;
//     const { width, height } = containerRef.current.getBoundingClientRect();

//     const paths = strokesRef.current
//       .map((stroke) => {
//         if (stroke.points.length < 2) {
//           const p = stroke.points[0];
//           return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${stroke.width / 2}" fill="${stroke.color}" />`;
//         }
//         const d = stroke.points
//           .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
//           .join(' ');
//         return `<path d="${d}" stroke="${stroke.color}" stroke-width="${stroke.width}" stroke-linecap="round" stroke-linejoin="round" fill="none" />`;
//       })
//       .join('\n  ');

//     const bgRect = transparentBg
//       ? ''
//       : `\n  <rect width="100%" height="100%" fill="#ffffff" />`;

//     const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width)}" height="${Math.round(height)}" viewBox="0 0 ${Math.round(width)} ${Math.round(height)}">${bgRect}\n  ${paths}\n</svg>`;

//     const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
//     const url = URL.createObjectURL(blob);
//     const link = document.createElement('a');
//     link.download = `signature-${Date.now()}.svg`;
//     link.href = url;
//     link.click();
//     URL.revokeObjectURL(url);
//   };

  
  return (<BaseModal
  title={<div className='text-[12px] font-normal'>Sign your signature in the box and click save</div>}
  onClose={onClose}
  >
    <div className="w-full grid grid-cols-1 gap-3">
        {/* Canvas Area */}
        <div >
          <div
            ref={containerRef}
            className="relative w-full h-64 sm:h-72 bg-white rounded-xl border-2 border-dashed border-slate-300 shadow-inner overflow-hidden touch-none cursor-crosshair"
            style={
              transparentBg
                ? {
                    backgroundImage:
                      'radial-gradient(#e2e8f0 1px, transparent 1px)',
                    backgroundSize: '16px 16px',
                  }
                : {}
            }
          >
            {!hasSignature && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
                <span className="text-slate-300 text-lg font-medium tracking-wide">
                  Sign here
                </span>
                <div className="w-48 h-px bg-slate-200 mt-8" />
              </div>
            )}
            <canvas
              ref={canvasRef}
              onPointerDown={startDrawing}
              onPointerMove={draw}
              onPointerUp={stopDrawing}
              onPointerCancel={stopDrawing}
              onPointerLeave={stopDrawing}
              className="block w-full h-full touch-none"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!hasSignature}
              className="w-full cursor-pointer px-4 py-3 text-sm font-semibold rounded-lg bg-green-600 text-white hover:bg-green-8300 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm transition"
            >
             Save
            </button>
        </div>
      </div>
    </BaseModal>
  );
}