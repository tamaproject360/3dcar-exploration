import React from 'react';

/**
 * Modular Vehicle Carousel Arrows (Left & Right viewport edges).
 * Automatically renders when 2+ vehicles are registered in src/vehicles/registry.js,
 * keeping the top-left HUD clean and uncluttered no matter how many vehicles exist.
 */
export default function VehicleSelector({ vehicles, activeId, onCycle }) {
  if (!Array.isArray(vehicles) || vehicles.length <= 1) {
    return null;
  }

  const curIdx = Math.max(0, vehicles.findIndex((v) => v.id === activeId));
  const prevVehicle = vehicles[(curIdx - 1 + vehicles.length) % vehicles.length];
  const nextVehicle = vehicles[(curIdx + 1) % vehicles.length];

  return (
    <>
      <button
        type="button"
        className="vehicle-carousel-arrow prev"
        onClick={() => onCycle(-1)}
        aria-label={`Previous vehicle: ${prevVehicle.name}`}
        title={`Previous: ${prevVehicle.name} (Shortcut: [)`}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
        <span className="vehicle-arrow-tooltip">{prevVehicle.shortName || prevVehicle.name}</span>
      </button>

      <button
        type="button"
        className="vehicle-carousel-arrow next"
        onClick={() => onCycle(1)}
        aria-label={`Next vehicle: ${nextVehicle.name}`}
        title={`Next: ${nextVehicle.name} (Shortcut: ])`}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
        <span className="vehicle-arrow-tooltip">{nextVehicle.shortName || nextVehicle.name}</span>
      </button>
    </>
  );
}
