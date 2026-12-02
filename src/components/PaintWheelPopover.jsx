import React, { useEffect, useRef, useState } from 'react';

const PRESET_PAINTS = [
  { name: 'Original Silver', hex: '#c8ccd0' },
  { name: 'Rosso Corsa',     hex: '#c81d25' },
  { name: 'Bayside Blue',    hex: '#1e5ce6' },
  { name: 'Solar Orange',    hex: '#ea5b14' },
  { name: 'Acid Lime',       hex: '#6ed424' },
  { name: 'Royal Violet',    hex: '#6d28d9' },
  { name: 'Stealth Gunmetal',hex: '#3c434d' },
];

function hsvToRgb(h, s, v) {
  const c = v * s;
  const hp = ((h % 360) + 360) % 360 / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r1 = 0, g1 = 0, b1 = 0;
  if (hp < 1)      { r1 = c; g1 = x; }
  else if (hp < 2) { r1 = x; g1 = c; }
  else if (hp < 3) { g1 = c; b1 = x; }
  else if (hp < 4) { g1 = x; b1 = c; }
  else if (hp < 5) { r1 = x; b1 = c; }
  else             { r1 = c; b1 = x; }
  const m = v - c;
  return [
    Math.round((r1 + m) * 255),
    Math.round((g1 + m) * 255),
    Math.round((b1 + m) * 255),
  ];
}

function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0'))
      .join('')
  );
}

function hexToHsv(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  if (h < 0) h += 360;
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

export default function PaintWheelPopover({
  open,
  colorHex,
  defaultColor = '#c8ccd0',
  presets = PRESET_PAINTS,
  onChange,
  onClose,
}) {
  const canvasRef = useRef(null);
  const draggingRef = useRef(false);
  const [hsv, setHsv] = useState(() => hexToHsv(colorHex));

  // Sync internal HSV state when preset / external hex changes
  useEffect(() => {
    setHsv(hexToHsv(colorHex));
  }, [colorHex]);

  // Draw crisp circular HSV color wheel on canvas whenever brightness (v) changes
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const size = 164;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(canvas.width, canvas.height);
    const data = img.data;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const radius = canvas.width / 2 - 2 * dpr;

    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.hypot(dx, dy);
        const idx = (y * canvas.width + x) * 4;
        if (dist <= radius) {
          const sat = dist / radius;
          let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
          if (deg < 0) deg += 360;
          const [r, g, b] = hsvToRgb(deg, sat, hsv.v);
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          // Smooth anti-aliased outer perimeter
          data[idx + 3] = dist > radius - 1.5 ? Math.round(((radius - dist) / 1.5) * 255) : 255;
        } else {
          data[idx + 3] = 0;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [open, hsv.v]);

  if (!open) return null;

  const pickFromPointer = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const radius = rect.width / 2 - 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.min(radius, Math.hypot(dx, dy));
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    const sat = dist / radius;

    const nextHsv = { h: deg, s: sat, v: hsv.v };
    setHsv(nextHsv);
    const [r, g, b] = hsvToRgb(nextHsv.h, nextHsv.s, nextHsv.v);
    onChange(rgbToHex(r, g, b));
  };

  const handlePointerDown = (e) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    pickFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current) return;
    pickFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const handleBrightness = (e) => {
    const nextV = parseFloat(e.target.value);
    const nextHsv = { ...hsv, v: nextV };
    setHsv(nextHsv);
    const [r, g, b] = hsvToRgb(nextHsv.h, nextHsv.s, nextHsv.v);
    onChange(rgbToHex(r, g, b));
  };

  // Reticle coordinates on the 164px wheel
  const rad = (hsv.h * Math.PI) / 180;
  const wheelR = 80;
  const markerX = 82 + Math.cos(rad) * hsv.s * wheelR;
  const markerY = 82 + Math.sin(rad) * hsv.s * wheelR;

  return (
    <div className="paint-popover" role="dialog" aria-label="Car metallic paint color wheel">
      <div className="paint-popover-header">
        <span>Metallic Body Paint</span>
        <button className="paint-close-btn" onClick={onClose} aria-label="Close paint picker">
          &times;
        </button>
      </div>

      {/* Interactive Circular Color Wheel */}
      <div className="paint-wheel-wrap">
        <canvas
          ref={canvasRef}
          className="paint-wheel-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
        <div
          className="paint-reticle"
          style={{
            left: `${markerX}px`,
            top: `${markerY}px`,
            backgroundColor: colorHex,
          }}
        />
      </div>

      {/* Brightness / Metallic Luminance Slider */}
      <div className="paint-slider-row">
        <span className="paint-slider-label">Brightness</span>
        <input
          type="range"
          min="0.14"
          max="1.0"
          step="0.01"
          value={hsv.v}
          onChange={handleBrightness}
          className="paint-slider"
          aria-label="Paint brightness"
        />
      </div>

      {/* Live Color Swatch + Hex Code */}
      <div className="paint-hex-row">
        <span className="paint-preview-chip" style={{ backgroundColor: colorHex }} />
        <span className="paint-hex-code">{colorHex.toUpperCase()}</span>
        <button
          className="paint-reset-btn"
          onClick={() => onChange(defaultColor)}
          title="Reset to vehicle default paint"
        >
          Reset
        </button>
      </div>

      {/* Quick Motorsport Paint Presets */}
      <div className="paint-presets">
        {(presets && presets.length > 0 ? presets : PRESET_PAINTS).map((p) => (
          <button
            key={p.hex}
            className={`paint-swatch-btn ${colorHex.toLowerCase() === p.hex ? 'active' : ''}`}
            style={{ backgroundColor: p.hex }}
            title={p.name}
            onClick={() => onChange(p.hex)}
            aria-label={p.name}
          />
        ))}
      </div>
    </div>
  );
}
