/**
 * Vehicle Module Definition: Electric Wedge Hypercar
 * First modular vehicle registered in src/vehicles/registry.js.
 */
export const ELECTRIC_HYPERCAR_SPEC = {
  length: 4.57,
  width: 2.04,
  height: 1.22,
  wheelbase: 2.72,
  frontAxleZ: 1.35,
  rearAxleZ: -1.37,
  frontWheelR: 0.355,
  rearWheelR: 0.368,
  frontTireW: 0.30,
  rearTireW: 0.39,
  frontTrackX: 0.84,
  rearTrackX: 0.82,
  frontArchR: 0.382,
  rearArchR: 0.396,
  colors: {
    bodySilver: 0xc8ccd0,
    bodyHighlight: 0xe6e9ec,
    matteTrim: 0x14161a,
    obsidianGlass: 0x050608,
    titaniumBronze: 0x8f7b62,
    coolWhiteLed: 0xf4f7ff,
    laserRedLed: 0xff1e16,
    signalAmberLed: 0xe87a1e,
  },
};

export const electricHypercarVehicle = {
  id: 'electric-hypercar',
  name: 'Electric Wedge Hypercar',
  shortName: 'Hypercar',
  category: 'Hypercar',
  subtitle: '4.57 m × 2.04 m × 1.22 m · Procedural CSG EV',
  defaultPaint: '#c8ccd0',
  paintPresets: [
    { name: 'Original Silver',  hex: '#c8ccd0' },
    { name: 'Rosso Corsa',      hex: '#c81d25' },
    { name: 'Bayside Blue',     hex: '#1e5ce6' },
    { name: 'Solar Orange',     hex: '#ea5b14' },
    { name: 'Acid Lime',        hex: '#6ed424' },
    { name: 'Royal Violet',     hex: '#6d28d9' },
    { name: 'Stealth Gunmetal', hex: '#3c434d' },
  ],
  capabilities: {
    explodedView: true,
    thrusters: true,
    paintable: true,
    fanRotors: true,
    viewModes: true,
  },
  spec: ELECTRIC_HYPERCAR_SPEC,
  physics: {
    maxFwdSpeed: 65.0,
    maxRevSpeed: -12.5,
    accelForce: 5.6,
    brakeForce: 16.5,
    handbrakeForce: 21.0,
    reverseForce: 3.6,
    aeroDragCoeff: 0.00058,
    rollingResist: 0.72,
    maxSteerLowSpeed: 0.48,
    maxSteerHighSpeed: 0.14,
    suspensionStiffness: 62.0,
    suspensionDamping: 10.5,
    maxDroop: 0.08,
    maxCompress: 0.16,
    chaseCam: {
      baseDist: 6.45,
      speedDistBoost: 1.05,
      height: 2.02,
      lookAhead: 2.6,
      lookHeight: 0.58,
    },
    colliders: [
      { args: [0.96, 0.30, 2.12], position: [0, 0.44, 0.02] },
      { args: [0.72, 0.23, 1.24], position: [0, 0.96, -0.26] },
      { args: [0.98, 0.04, 0.18], position: [0, 1.02, -2.10] },
    ],
  },
  camera: {
    initialPreset: 'Hero 3/4',
    orbitTarget: [0, 0.48, -0.04],
    minDistance: 2.5,
    maxDistance: 15.0,
    presets: {
      'Hero 3/4':  { pos: [-4.15, 2.25, 3.95], target: [0, 0.46, -0.04] },
      'Front 3/4': { pos: [3.45, 0.96, 3.85],  target: [0, 0.46, 0.12] },
      'Side':      { pos: [-5.85, 0.88, -0.02], target: [0, 0.48, -0.04] },
      'Rear':      { pos: [0.0, 0.74, -5.45],  target: [0, 0.46, -0.15] },
      'Rear 3/4':  { pos: [3.45, 1.50, -3.75], target: [0, 0.48, -0.15] },
      'Top':       { pos: [0.01, 6.85, 0.25],  target: [0, 0.42, -0.04] },
    },
    explodedPreset: {
      pos: [-6.55, 3.35, 6.25],
      target: [-0.25, 1.28, -0.15],
    },
  },
  lights: {
    rearBounce:  { offsetZ: -2.42, targetOffsetZ: -2.95, y: 0.34, color: '#ff1a12', intensity: 16, distance: 5.5 },
    frontBounce: { offsetZ: 2.45,  targetOffsetZ: 2.85,  y: 0.32, color: '#f2f6ff', intensity: 7.5, distance: 4.5 },
  },
  thrusters: {
    offsets: [
      [-0.40, 0.478, -2.12],
      [-0.133, 0.478, -2.12],
      [0.133, 0.478, -2.12],
      [0.40, 0.478, -2.12],
    ],
  },
  exploded: {
    duration: 2.0,
    offsets: {
      cab:        { start: 0.00, end: 0.90, pos: [0, 1.85, -0.05] },
      body:       { start: 0.05, end: 0.95, pos: [0, 1.08, 0] },
      frame:      { start: 0.08, end: 0.96, pos: [0, 0.44, 0] },
      battery:    { start: 0.10, end: 0.94, pos: [0, 0.04, 0.04] },
      engine:     { start: 0.06, end: 0.98, pos: [0, 0.42, -1.32] },
      frontAxle:  { start: 0.08, end: 0.96, pos: [0, 0.20, 0.74] },
      rearAxle:   { start: 0.08, end: 0.96, pos: [0, 0.20, -0.52] },
      suspension: { start: 0.10, end: 1.00, lateral: 0.54, y: 0.28, longitudinal: 0.15 },
      wheels:     { start: 0.04, end: 0.98, lateral: 1.15, y: 0.18, longitudinal: 0.17 },
    },
    callouts: [
      { id: 'cab',        name: 'Cab',        anchor: [0.22, 3.00, -0.18],  elbow: [0.58, 3.36, -0.18],  tip: [1.12, 3.36, -0.18] },
      { id: 'body',       name: 'Body',       anchor: [-0.92, 1.88, 0.05],  elbow: [-1.58, 2.48, -0.15], tip: [-2.18, 2.48, -0.25] },
      { id: 'engine',     name: 'Engine',     anchor: [-0.35, 0.96, -2.95], elbow: [-0.95, 1.56, -3.45], tip: [-1.48, 1.56, -3.65] },
      { id: 'frame',      name: 'Frame',      anchor: [-0.54, 0.78, -0.35], elbow: [-1.28, 1.15, -0.78], tip: [-1.85, 1.15, -1.02] },
      { id: 'suspension', name: 'Suspension', anchor: [-1.14, 0.74, -1.52], elbow: [-1.78, 0.80, -2.05], tip: [-2.35, 0.80, -2.35] },
      { id: 'battery',    name: 'Battery',    anchor: [0.28, 0.30, 0.15],   elbow: [1.02, 0.42, 0.65],   tip: [1.62, 0.42, 0.88] },
      { id: 'axles',      name: 'Axles',      anchor: [0.16, 0.56, 2.09],   elbow: [0.72, 0.86, 2.62],   tip: [1.26, 0.86, 2.84] },
      { id: 'wheels',     name: 'Wheels',     anchor: [-1.98, 0.54, 1.53],  elbow: [-2.68, 0.72, 1.55],  tip: [-3.22, 0.72, 1.55] },
    ],
  },
  legends: {
    showcase: {
      title: 'Showcase Legend',
      items: [
        { color: '#c8ccd0', label: 'Metallic Body Paint', dynamicPaint: true },
        { color: '#14161a', label: 'Obsidian Canopy & Skirts' },
        { color: '#8f7b62', label: 'Titanium Thruster Nozzles' },
        { color: '#ff221a', label: 'Rear LED Bar & Markers' },
      ],
    },
    wireframe: {
      title: 'Wireframe Legend',
      items: [
        { color: '#45b8ff', glow: '#45b8ff', label: 'Exterior Body, Cab & Wheels' },
        { color: '#256fe8', glow: '#256fe8', label: 'Internal Frame, Engine & Axles' },
      ],
    },
    xray: {
      title: 'X-Ray Legend',
      items: [
        { color: '#ff7a1a', glow: '#ff6a00', label: 'Engine, HV Cables & Suspension' },
        { color: '#3b82f6', glow: '#2563eb', label: 'Frame, Battery Pack & Axles' },
        { color: '#7cc4ff', translucent: true, label: 'See-Through Body, Cab & Wheels' },
      ],
    },
  },
  audio: {
    engineProfile: 'v8-sport',
    tailLightIdleEmissive: 4.8,
    tailLightBrakeEmissive: 8.5,
  },
  async loadBuilder() {
    const mod = await import('./buildExterior.js');
    return mod.buildHypercar;
  },
};
