import { provingGroundStage } from './proving-ground/index.js';
import { circuitStraightStage } from './circuit-straight/index.js';
import { snowTundraStage } from './snow-tundra/index.js';
import { forestPassStage } from './forest-pass/index.js';

/**
 * Central Drive Stage Registry.
 * To add a new Drive Mode stage/environment:
 * 1. Create a folder under src/stages/<stage-id>/ with:
 *    - index.js exporting a StageDefinition (id, name, boundary, atmosphere, surface, getGroundHeight, loadComponent)
 *    - <StageName>Stage.jsx implementing the lazy-loaded Three.js / R3F environment
 * 2. Import and append it to STAGE_REGISTRY below.
 * The HUD Stage Picker, Drive Mode quick pills, DriveController physics, TireParticles,
 * and studio/drive atmosphere automatically adapt to every registered stage.
 */
export const STAGE_REGISTRY = [
  provingGroundStage,
  circuitStraightStage,
  snowTundraStage,
  forestPassStage,
];

export const DEFAULT_STAGE_ID = STAGE_REGISTRY[0].id;

export function getStageById(id) {
  return STAGE_REGISTRY.find((s) => s.id === id) || STAGE_REGISTRY[0];
}

export function listStages() {
  return STAGE_REGISTRY;
}
