/**
 * Vehicle Module Definition: Mini Car (Silver Metallic Two-Tone Micro EV)
 * Modeled via Blender Python (bpy 5.3.0) -> public/models/vehicles/mini-car/mini_car.glb
 * CC0 PBR textures sourced via Firecrawl MCP from Poly Haven:
 * - metal_plate (1k diff, nor_gl, rough, metal) -> public/textures/vehicles/mini-car/metal_plate/
 * - rubberized_track (1k nor_gl, rough)         -> public/textures/vehicles/mini-car/rubber/
 */
export const MINI_CAR_SPEC = {
  length: 2.974,
  width: 1.505,
  height: 1.580,
  wheelbase: 2.010,
  frontAxleZ: 0.930,
  rearAxleZ: -1.080,
  frontWheelR: 0.300,
  rearWheelR: 0.300,
  frontTireW: 0.175,
  rearTireW: 0.175,
  frontTrackX: 0.665,
  rearTrackX: 0.665,
  frontArchR: 0.316,
  rearArchR: 0.316,
  colors: {
    bodySilver: 0xc8ccd0,
    cabGlossBlack: 0x080a0d,
    obsidianGlass: 0x050608,
    matteTrim: 0x16191e,
    alloySilver: 0xd0d6df,
    chromeSilver: 0xe6ebf2,
    headlightLed: 0xf4f8ff,
    taillightLed: 0xff1e16,
    signalAmberLed: 0xe87a1e,
  },
};

export const miniCarVehicle = {
  id: 'mini-car',
  name: 'Mini Car',
  shortName: 'Mini Car',
  category: 'Micro EV',
  subtitle: '2.97 m × 1.51 m × 1.58 m · Blender bpy GLB',
  defaultPaint: '#c8ccd0',
  paintPresets: [
    { name: 'Pristine Silver', hex: '#c8ccd0' },
    { name: 'Pearl White',     hex: '#eceff4' },
    { name: 'Galaxy Blue',     hex: '#6da9d2' },
    { name: 'Avocado Green',   hex: '#8fb996' },
    { name: 'Peach Cream',     hex: '#ecc8b4' },
    { name: 'Lemon Yellow',    hex: '#d4a724' },
    { name: 'Obsidian Grey',   hex: '#3e4550' },
  ],
  capabilities: {
    explodedView: true,
    thrusters: false,
    paintable: true,
    fanRotors: false,
    viewModes: true,
  },
  spec: MINI_CAR_SPEC,
  physics: {
    maxFwdSpeed: 32.0,
    maxRevSpeed: -9.5,
    accelForce: 4.1,
    brakeForce: 15.0,
    handbrakeForce: 19.0,
    reverseForce: 3.1,
    aeroDragCoeff: 0.00085,
    rollingResist: 0.68,
    maxSteerLowSpeed: 0.54,
    maxSteerHighSpeed: 0.16,
    suspensionStiffness: 56.0,
    suspensionDamping: 9.8,
    maxDroop: 0.08,
    maxCompress: 0.14,
    chaseCam: {
      baseDist: 5.15,
      speedDistBoost: 0.85,
      height: 1.98,
      lookAhead: 2.1,
      lookHeight: 0.72,
    },
    colliders: [
      { args: [0.74, 0.38, 1.44], position: [0, 0.54, 0.0] },
      { args: [0.64, 0.32, 1.04], position: [0, 1.24, -0.32] },
    ],
  },
  camera: {
    initialPreset: 'Hero 3/4',
    orbitTarget: [0, 0.72, -0.04],
    minDistance: 2.2,
    maxDistance: 12.5,
    presets: {
      'Hero 3/4':  { pos: [-3.75, 1.85, 3.65],  target: [0, 0.72, -0.02] },
      'Front 3/4': { pos: [3.25, 1.15, 3.65],   target: [0, 0.70, 0.06] },
      'Side':      { pos: [-5.35, 0.96, -0.05], target: [0, 0.72, -0.05] },
      'Rear':      { pos: [0.0, 1.02, -4.95],   target: [0, 0.72, -0.06] },
      'Rear 3/4':  { pos: [3.25, 1.58, -3.55],  target: [0, 0.72, -0.06] },
      'Top':       { pos: [0.01, 7.45, 0.25],   target: [0, 0.62, -0.05] },
    },
    explodedPreset: {
      pos: [-5.35, 2.95, 5.15],
      target: [-0.15, 1.35, -0.10],
    },
  },
  lights: {
    rearBounce:  { offsetZ: -1.78, targetOffsetZ: -2.30, y: 0.42, color: '#ff1e16', intensity: 14, distance: 4.5 },
    frontBounce: { offsetZ: 1.78,  targetOffsetZ: 2.30,  y: 0.38, color: '#f4f8ff', intensity: 8.5, distance: 4.2 },
  },
  thrusters: {
    offsets: [],
  },
  exploded: {
    duration: 2.0,
    offsets: {
      cab:        { start: 0.00, end: 0.90, pos: [0, 1.55, -0.06] },
      body:       { start: 0.05, end: 0.95, pos: [0, 0.92, 0] },
      frame:      { start: 0.08, end: 0.96, pos: [0, 0.38, 0] },
      battery:    { start: 0.10, end: 0.94, pos: [0, -0.08, 0.02] },
      engine:     { start: 0.06, end: 0.98, pos: [0, 0.32, -0.95] },
      frontAxle:  { start: 0.08, end: 0.96, pos: [0, 0.14, 0.62] },
      rearAxle:   { start: 0.08, end: 0.96, pos: [0, 0.14, -0.56] },
      suspension: { start: 0.10, end: 1.00, lateral: 0.42, y: 0.22, longitudinal: 0.12 },
      wheels:     { start: 0.04, end: 0.98, lateral: 0.85, y: 0.14, longitudinal: 0.14 },
    },
    callouts: [
      { id: 'cab',        name: 'Cab',        anchor: [0.28, 3.08, -0.35],  elbow: [0.68, 3.36, -0.35],  tip: [1.22, 3.36, -0.35] },
      { id: 'body',       name: 'Body',       anchor: [-0.75, 1.56, 0.15],  elbow: [-1.42, 2.12, 0.05],  tip: [-2.02, 2.12, -0.05] },
      { id: 'engine',     name: 'e-Motor',    anchor: [-0.18, 0.72, -1.96], elbow: [-0.88, 1.24, -2.52], tip: [-1.46, 1.24, -2.72] },
      { id: 'frame',      name: 'Frame',      anchor: [-0.45, 0.62, -0.25], elbow: [-1.18, 1.02, -0.62], tip: [-1.75, 1.02, -0.82] },
      { id: 'suspension', name: 'Suspension', anchor: [-0.95, 0.65, -1.20], elbow: [-1.52, 0.78, -1.62], tip: [-2.08, 0.78, -1.84] },
      { id: 'battery',    name: 'LFP Pack',   anchor: [0.32, 0.18, 0.15],   elbow: [0.98, 0.34, 0.52],   tip: [1.55, 0.34, 0.72] },
      { id: 'axles',      name: 'Axles',      anchor: [0.24, 0.43, 1.55],   elbow: [0.84, 0.74, 2.02],   tip: [1.38, 0.74, 2.22] },
      { id: 'wheels',     name: 'Wheels',     anchor: [-1.52, 0.44, 1.07],  elbow: [-2.18, 0.64, 1.12],  tip: [-2.72, 0.64, 1.12] },
    ],
  },
  legends: {
    showcase: {
      title: 'Showcase Legend',
      items: [
        { color: '#c8ccd0', label: 'Silver Metallic Body Paint', dynamicPaint: true },
        { color: '#080a0d', label: 'Two-Tone Gloss Black Greenhouse' },
        { color: '#d0d6df', label: '12-Spoke Deep-Dish Alloy Wheels' },
        { color: '#ff1e16', label: 'Full-Width DRL & Rear LED Bar' },
      ],
    },
    wireframe: {
      title: 'Wireframe Legend',
      items: [
        { color: '#45b8ff', glow: '#45b8ff', label: 'Exterior Body, Cab & 12-Spoke Wheels' },
        { color: '#256fe8', glow: '#256fe8', label: 'Unibody Frame, LFP Battery & e-Motor' },
      ],
    },
    xray: {
      title: 'X-Ray Legend',
      items: [
        { color: '#ff7a1a', glow: '#ff6a00', label: 'RWD e-Motor, HV Cables & Coilovers' },
        { color: '#3b82f6', glow: '#2563eb', label: 'Unibody Frame, LFP Pack & Axles' },
        { color: '#7cc4ff', translucent: true, label: 'See-Through Body, Cab & Wheels' },
      ],
    },
  },
  audio: {
    engineProfile: 'ev-compact',
    tailLightIdleEmissive: 1.65,
    tailLightBrakeEmissive: 4.5,
  },
  async loadBuilder() {
    const mod = await import('./buildExterior.js');
    return mod.buildMiniCar;
  },
};
