import React from 'react';

/**
 * Modular Vehicle Switcher HUD component.
 * Automatically renders when more than one vehicle is registered in src/vehicles/registry.js.
 */
export default function VehicleSelector({ vehicles, activeId, onSelect }) {
  if (!Array.isArray(vehicles) || vehicles.length <= 1) {
    return null;
  }

  return (
    <div className="vehicle-selector" role="tablist" aria-label="Select vehicle">
      {vehicles.map((v) => {
        const isActive = v.id === activeId;
        return (
          <button
            key={v.id}
            role="tab"
            aria-selected={isActive}
            className={`vehicle-pill ${isActive ? 'active' : ''}`}
            onClick={() => onSelect(v.id)}
            title={`${v.name}${v.subtitle ? ` — ${v.subtitle}` : ''}`}
          >
            <span className="vehicle-pill-name">{v.shortName || v.name}</span>
            {v.category && <span className="vehicle-pill-cat">{v.category}</span>}
          </button>
        );
      })}
    </div>
  );
}
