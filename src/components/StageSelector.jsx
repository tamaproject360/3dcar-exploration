import React from 'react';

/**
 * Compact live stage switcher pills rendered in the top-left HUD during Drive Mode.
 */
export function StageSelectorPills({ stages, activeId, onSelect }) {
  if (!Array.isArray(stages) || stages.length <= 1) return null;

  return (
    <div className="stage-selector" role="tablist" aria-label="Select drive stage">
      {stages.map((s) => {
        const isActive = s.id === activeId;
        return (
          <button
            key={s.id}
            role="tab"
            aria-selected={isActive}
            className={`stage-pill ${isActive ? 'active' : ''}`}
            onClick={() => onSelect(s.id)}
            title={`${s.name} — ${s.description || ''}`}
          >
            <span className="stage-pill-dot" style={{ backgroundColor: s.accent || '#ff3828' }} />
            <span>{s.shortName || s.name}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Glassmorphic Drive Stage Picker popover opened from the bottom HUD toolbar (Shortcut: G).
 * Works in both Studio Mode (pre-select arena or jump straight into Drive) and Drive Mode.
 */
export function StagePickerPopover({
  open,
  stages,
  activeId,
  driveMode,
  onSelect,
  onDriveWithStage,
  onClose,
}) {
  if (!open) return null;

  return (
    <div className="stage-popover" role="dialog" aria-label="Drive stage selector">
      <div className="paint-popover-header">
        <span>Drive Stage Arena</span>
        <button className="paint-close-btn" onClick={onClose} aria-label="Close stage picker">
          &times;
        </button>
      </div>

      <div className="stage-card-list">
        {stages.map((s) => {
          const isActive = s.id === activeId;
          const surfaceLabel = s.surface?.label || 'Tarmac';
          return (
            <button
              key={s.id}
              type="button"
              className={`stage-card ${isActive ? 'active' : ''}`}
              onClick={() => {
                if (driveMode) {
                  onSelect(s.id);
                } else {
                  onDriveWithStage(s.id);
                }
                onClose();
              }}
            >
              <div className="stage-card-top">
                <span className="stage-card-title-wrap">
                  <span
                    className="stage-pill-dot"
                    style={{
                      backgroundColor: s.accent || '#ff3828',
                      boxShadow: `0 0 8px ${s.accent || '#ff3828'}`,
                    }}
                  />
                  <span className="stage-card-title">{s.name}</span>
                </span>
                <span className="stage-card-badge">{s.category || 'Arena'}</span>
              </div>
              {s.description && <div className="stage-card-desc">{s.description}</div>}
              <div className="stage-card-meta">
                <span>Surface: {surfaceLabel}</span>
                <span>
                  {s.boundary?.type === 'infinite'
                    ? 'Infinite 360°'
                    : s.boundary?.loopZ
                      ? 'Endless Straight'
                      : 'Open Arena'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="stage-popover-hint">
        {driveMode
          ? 'Click any stage to switch live · Shortcuts: , / .'
          : 'Click any stage to launch directly into Drive Mode'}
      </div>
    </div>
  );
}
