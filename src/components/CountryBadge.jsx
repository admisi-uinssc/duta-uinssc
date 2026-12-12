import React from 'react';

function FlagSvg({ country = 'Indonesia', width = 16, height = 11 }) {
  const clean = String(country || 'Indonesia').trim().toLowerCase();

  if (clean.includes('filipina') || clean.includes('philippine')) {
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 24 16"
        aria-hidden="true"
        style={{ borderRadius: '2px', flexShrink: 0, display: 'block', boxShadow: '0 0 0 1px rgba(255,255,255,0.28)' }}
      >
        <rect x="0" y="0" width="24" height="8" fill="#0038a8" />
        <rect x="0" y="8" width="24" height="8" fill="#ce1126" />
        <polygon points="0,0 11,8 0,16" fill="#ffffff" />
        <circle cx="4.2" cy="8" r="2.1" fill="#fcd116" />
        <circle cx="1.6" cy="3.1" r="0.85" fill="#fcd116" />
        <circle cx="1.6" cy="12.9" r="0.85" fill="#fcd116" />
        <circle cx="8.3" cy="8" r="0.85" fill="#fcd116" />
      </svg>
    );
  }

  if (clean.includes('malaysia')) {
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 24 16"
        aria-hidden="true"
        style={{ borderRadius: '2px', flexShrink: 0, display: 'block', boxShadow: '0 0 0 1px rgba(255,255,255,0.28)' }}
      >
        <rect width="24" height="16" fill="#ffffff" />
        <rect y="0" width="24" height="2.3" fill="#cc0001" />
        <rect y="4.6" width="24" height="2.3" fill="#cc0001" />
        <rect y="9.2" width="24" height="2.3" fill="#cc0001" />
        <rect y="13.8" width="24" height="2.2" fill="#cc0001" />
        <rect width="12" height="9.2" fill="#010066" />
        <circle cx="5.2" cy="4.6" r="2.3" fill="#ffcc00" />
        <circle cx="6.1" cy="4.6" r="1.9" fill="#010066" />
      </svg>
    );
  }

  if (clean.includes('singapura') || clean.includes('singapore')) {
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 24 16"
        aria-hidden="true"
        style={{ borderRadius: '2px', flexShrink: 0, display: 'block', boxShadow: '0 0 0 1px rgba(255,255,255,0.28)' }}
      >
        <rect y="0" width="24" height="8" fill="#ef3340" />
        <rect y="8" width="24" height="8" fill="#ffffff" />
        <circle cx="5.2" cy="4" r="2.2" fill="#ffffff" />
        <circle cx="6.2" cy="4" r="1.9" fill="#ef3340" />
      </svg>
    );
  }

  if (clean.includes('thailand')) {
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 24 16"
        aria-hidden="true"
        style={{ borderRadius: '2px', flexShrink: 0, display: 'block', boxShadow: '0 0 0 1px rgba(255,255,255,0.28)' }}
      >
        <rect y="0" width="24" height="2.6" fill="#a51931" />
        <rect y="2.6" width="24" height="2.6" fill="#ffffff" />
        <rect y="5.2" width="24" height="5.6" fill="#2d2a4a" />
        <rect y="10.8" width="24" height="2.6" fill="#ffffff" />
        <rect y="13.4" width="24" height="2.6" fill="#a51931" />
      </svg>
    );
  }

  if (clean.includes('brunei')) {
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 24 16"
        aria-hidden="true"
        style={{ borderRadius: '2px', flexShrink: 0, display: 'block', boxShadow: '0 0 0 1px rgba(255,255,255,0.28)' }}
      >
        <rect width="24" height="16" fill="#f7e017" />
        <polygon points="0,2 24,10 24,13 0,5" fill="#ffffff" />
        <polygon points="0,5 24,13 24,16 0,8" fill="#111111" />
      </svg>
    );
  }

  if (clean.includes('indonesia') || clean === 'id' || !clean) {
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 24 16"
        aria-hidden="true"
        style={{ borderRadius: '2px', flexShrink: 0, display: 'block', boxShadow: '0 0 0 1px rgba(255,255,255,0.28)' }}
      >
        <rect x="0" y="0" width="24" height="8" fill="#dc2626" />
        <rect x="0" y="8" width="24" height="8" fill="#ffffff" />
      </svg>
    );
  }

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 24 16"
      aria-hidden="true"
      style={{ borderRadius: '2px', flexShrink: 0, display: 'block', boxShadow: '0 0 0 1px rgba(255,255,255,0.28)' }}
    >
      <rect width="24" height="16" fill="#0f172a" />
      <circle cx="12" cy="8" r="5" fill="none" stroke="#38bdf8" strokeWidth="1.4" />
      <line x1="7" y1="8" x2="17" y2="8" stroke="#38bdf8" strokeWidth="1.1" />
      <line x1="12" y1="3" x2="12" y2="13" stroke="#38bdf8" strokeWidth="1.1" />
    </svg>
  );
}

export default function CountryBadge({ country = 'Indonesia', variant = 'overlay' }) {
  const label = (country && String(country).trim()) || 'Indonesia';
  const isFilipina = label.toLowerCase().includes('filipina') || label.toLowerCase().includes('philippine');

  if (variant === 'inline') {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          padding: '2px 7px',
          borderRadius: '6px',
          background: isFilipina ? '#eff6ff' : '#f8fafc',
          border: isFilipina ? '1px solid #93c5fd' : '1px solid #cbd5e1',
          color: '#0f172a',
          fontSize: '0.7rem',
          fontWeight: 700,
          lineHeight: 1.2
        }}
      >
        <FlagSvg country={label} width={15} height={10} />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: '12px',
        left: '12px',
        zIndex: 3,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: '4px 8px',
        borderRadius: '6px',
        background: 'rgba(2, 12, 27, 0.84)',
        border: isFilipina ? '1px solid rgba(96, 165, 250, 0.55)' : '1px solid rgba(255, 255, 255, 0.22)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.45)',
        color: '#ffffff',
        fontSize: '0.64rem',
        fontWeight: 700,
        letterSpacing: '0.35px',
        textTransform: 'uppercase',
        lineHeight: 1,
        pointerEvents: 'none'
      }}
      title={`Negara Asal: ${label}`}
    >
      <FlagSvg country={label} width={15} height={10} />
      <span>{label}</span>
    </div>
  );
}
