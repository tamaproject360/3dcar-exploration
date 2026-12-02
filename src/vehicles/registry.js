import { electricHypercarVehicle } from './electric-hypercar/index.js';
import { transjakartaBusVehicle } from './transjakarta-bus/index.js';
import { miniCarVehicle } from './mini-car/index.js';

/**
 * Central Vehicle Registry.
 * To add a new vehicle to the studio:
 * 1. Create a folder under src/vehicles/<vehicle-id>/ following the VehicleDefinition contract.
 * 2. Import and append the vehicle definition to VEHICLE_REGISTRY below.
 * The HUD selector, camera presets, drive physics, exploded view, view modes, and GPU disposal
 * automatically adapt to every registered vehicle.
 */
export const VEHICLE_REGISTRY = [
  electricHypercarVehicle,
  transjakartaBusVehicle,
  miniCarVehicle,
];

export const DEFAULT_VEHICLE_ID = VEHICLE_REGISTRY[0].id;

export function getVehicleById(id) {
  return VEHICLE_REGISTRY.find((v) => v.id === id) || VEHICLE_REGISTRY[0];
}

export function listVehicles() {
  return VEHICLE_REGISTRY;
}
