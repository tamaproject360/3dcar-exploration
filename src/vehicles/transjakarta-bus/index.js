/**
 * Vehicle Module Definition: TransJakarta 12m BRT City Bus
 * CC0 PBR textures sourced via Firecrawl MCP from Poly Haven:
 * - metal_plate (1k diff, nor_gl, rough, metal) -> public/textures/vehicles/transjakarta-bus/metal_plate/
 * - rubberized_track (1k nor_gl, rough)         -> public/textures/vehicles/transjakarta-bus/rubber/
 */
export const TRANSJAKARTA_BUS_SPEC = {
  length: 11.80,
  width: 2.50,
  height: 3.42,
  bodyHeight: 3.15,
  floorY: 0.78,
  skirtY: 0.36,
  wheelbase: 6.00,
  frontAxleZ: 3.30,
  rearAxleZ: -2.70,
  frontWheelR: 0.52,
  rearWheelR: 0.52,
  frontTireW: 0.30,
  rearTireW: 0.36,
  frontTrackX: 1.06,
  rearTrackX: 1.035,
  frontArchR: 0.585,
  rearArchR: 0.585,
  colors: {
    bodyBlue: 0x1e54c7,
    accentCyan: 0x29b6f6,
    liveryWhite: 0xf4f6fa,
    matteBlack: 0x1a1e24,
    windowGlass: 0x0e151f,
    safetyYellow: 0xf2c91e,
    seatBlue: 0x2352b5,
    plateYellow: 0xf5c71a,
    rimSilver: 0xd8dde6,
    headlightLed: 0xebf4ff,
    taillightLed: 0xff2424,
    amberLed: 0xf59e0b,
  },
};

export const transjakartaBusVehicle = {
  id: 'transjakarta-bus',
  name: 'TransJakarta BRT 12m Bus',
  shortName: 'TransJakarta',
  category: 'Transit Bus',
  subtitle: '11.80 m × 2.50 m × 3.42 m · Procedural CSG City Bus',
  defaultPaint: '#1e54c7',
  paintPresets: [
    { name: 'TransJakarta Blue', hex: '#1e54c7' },
    { name: 'Royal Metro',       hex: '#1c3b7a' },
    { name: 'Sky BRT Cyan',      hex: '#0284c7' },
    { name: 'Jakarta Red',       hex: '#b91c1c' },
    { name: 'Emerald EV',        hex: '#0f766e' },
    { name: 'Amber Express',     hex: '#d97706' },
    { name: 'Stealth Graphite',  hex: '#334155' },
  ],
  capabilities: {
    explodedView: true,
    thrusters: false,
    paintable: true,
    fanRotors: false,
    viewModes: true,
  },
  spec: TRANSJAKARTA_BUS_SPEC,
  physics: {
    maxFwdSpeed: 29.0,
    maxRevSpeed: -7.5,
    accelForce: 2.85,
    brakeForce: 11.5,
    handbrakeForce: 15.0,
    reverseForce: 2.1,
    aeroDragCoeff: 0.00145,
    rollingResist: 0.85,
    maxSteerLowSpeed: 0.52,
    maxSteerHighSpeed: 0.16,
    suspensionStiffness: 44.0,
    suspensionDamping: 8.8,
    maxDroop: 0.12,
    maxCompress: 0.18,
    chaseCam: {
      baseDist: 14.2,
      speedDistBoost: 2.2,
      height: 4.35,
      lookAhead: 4.5,
      lookHeight: 1.55,
    },
    colliders: [
      { args: [1.24, 1.38, 5.86], position: [0, 1.74, 0.0] },
      { args: [0.88, 0.15, 2.75], position: [0, 3.28, -0.55] },
    ],
  },
  camera: {
    initialPreset: 'Hero 3/4',
    orbitTarget: [0, 1.55, 0.0],
    minDistance: 5.5,
    maxDistance: 36.0,
    presets: {
      'Hero 3/4':  { pos: [-12.2, 4.15, 11.4],  target: [0, 1.55, 0.0] },
      'Front 3/4': { pos: [11.2, 2.75, 11.2],   target: [0, 1.50, 0.3] },
      'Side':      { pos: [-16.2, 2.15, 0.0],   target: [0, 1.55, 0.0] },
      'Rear':      { pos: [0.0, 2.20, -14.8],   target: [0, 1.55, -0.4] },
      'Rear 3/4':  { pos: [11.4, 3.65, -11.4],  target: [0, 1.55, -0.2] },
      'Top':       { pos: [0.02, 18.2, 0.5],    target: [0, 1.40, 0.0] },
    },
    explodedPreset: {
      pos: [-15.8, 6.2, 13.5],
      target: [0.0, 2.35, 0.0],
    },
  },
  lights: {
    rearBounce:  { offsetZ: -6.25, targetOffsetZ: -7.1, y: 0.85, color: '#ff2424', intensity: 14, distance: 7.5 },
    frontBounce: { offsetZ: 6.25,  targetOffsetZ: 7.2,  y: 0.72, color: '#ebf4ff', intensity: 11, distance: 6.5 },
  },
  exploded: {
    duration: 2.0,
    offsets: {
      cab:        { start: 0.00, end: 0.90, pos: [0, 2.55, 0.0] },
      body:       { start: 0.05, end: 0.95, pos: [0, 1.55, 0.0] },
      frame:      { start: 0.08, end: 0.96, pos: [0, 0.48, 0.0] },
      battery:    { start: 0.10, end: 0.94, pos: [0, 0.06, 0.25] },
      engine:     { start: 0.06, end: 0.98, pos: [0, 0.45, -1.85] },
      frontAxle:  { start: 0.08, end: 0.96, pos: [0, 0.18, 1.15] },
      rearAxle:   { start: 0.08, end: 0.96, pos: [0, 0.18, -0.95] },
      suspension: { start: 0.10, end: 1.00, lateral: 0.75, y: 0.30, longitudinal: 0.22 },
      wheels:     { start: 0.04, end: 0.98, lateral: 1.45, y: 0.20, longitudinal: 0.28 },
    },
    callouts: [
      { id: 'cab',        name: 'HVAC & Roof',  anchor: [0.45, 5.75, -0.55], elbow: [1.35, 6.25, -0.55], tip: [2.45, 6.25, -0.55] },
      { id: 'body',       name: 'Body Shell',   anchor: [-1.25, 3.65, 1.10], elbow: [-2.45, 4.35, 1.10], tip: [-3.55, 4.35, 1.10] },
      { id: 'engine',     name: 'Rear Drive',   anchor: [-0.55, 1.35, -6.20], elbow: [-1.85, 2.15, -6.85], tip: [-2.85, 2.15, -7.10] },
      { id: 'frame',      name: 'Ladder Frame', anchor: [-0.72, 1.10, -0.40], elbow: [-2.05, 1.65, -0.85], tip: [-3.15, 1.65, -1.05] },
      { id: 'suspension', name: 'Air Susp.',    anchor: [-1.65, 1.05, -2.95], elbow: [-2.65, 1.25, -3.55], tip: [-3.65, 1.25, -3.85] },
      { id: 'battery',    name: 'Energy Pack',  anchor: [0.55, 0.65, 0.40],   elbow: [1.85, 0.85, 1.10],   tip: [2.95, 0.85, 1.45] },
      { id: 'axles',      name: 'Heavy Axles',  anchor: [0.42, 0.78, 4.45],   elbow: [1.45, 1.25, 5.25],   tip: [2.45, 1.25, 5.55] },
      { id: 'wheels',     name: '22.5" Wheels', anchor: [-2.52, 0.72, 3.58],  elbow: [-3.65, 1.05, 3.75],  tip: [-4.65, 1.05, 3.75] },
    ],
  },
  legends: {
    showcase: {
      title: 'Showcase Legend',
      items: [
        { color: '#1e54c7', label: 'TransJakarta Royal Blue', dynamicPaint: true },
        { color: '#f4f6fa', label: 'White Livery & Roof HVAC' },
        { color: '#29b6f6', label: 'BRT Cyan V-Chevron Accent' },
        { color: '#1a1e24', label: 'Tinted Glass, Mask & BRT Doors' },
      ],
    },
    wireframe: {
      title: 'Wireframe Legend',
      items: [
        { color: '#45b8ff', glow: '#45b8ff', label: 'Bus Body, HVAC, Doors & Wheels' },
        { color: '#256fe8', glow: '#256fe8', label: 'Ladder Chassis, Drive & Axles' },
      ],
    },
    xray: {
      title: 'X-Ray Legend',
      items: [
        { color: '#ff7a1a', glow: '#ff6a00', label: 'Rear Drive, HV Cables & Air Susp.' },
        { color: '#3b82f6', glow: '#2563eb', label: 'Ladder Frame, Energy Pack & Axles' },
        { color: '#7cc4ff', translucent: true, label: 'See-Through Body, Interior & Wheels' },
      ],
    },
  },
  audio: {
    engineProfile: 'transit-bus',
    tailLightIdleEmissive: 3.6,
    tailLightBrakeEmissive: 7.8,
  },
  async loadBuilder() {
    const mod = await import('./buildExterior.js');
    return mod.buildTransjakartaBus;
  },
};
