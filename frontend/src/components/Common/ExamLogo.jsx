import React from 'react';
import { useBranding } from '../../hooks/useBranding';
import { DEFAULT_BRANDING } from '../../context/brandingConstants';

export default function ExamLogo({ size = 32, showText = true, isLight = null, banner = false, customBranding = null }) {
  const { branding: contextBranding } = useBranding();
  const branding = customBranding || contextBranding || {};
  const logoSrc = (branding.logo_url || '').trim();
  const portalTitle = branding.portal_title || DEFAULT_BRANDING.portal_title;
  const shortName = (branding.short_name || DEFAULT_BRANDING.short_name || 'EXAM').trim().toUpperCase();
  const institutionName = (branding.institution_name ?? DEFAULT_BRANDING.institution_name) || '';

  // Automatically adapt to dark mode if isLight is not explicitly set
  const isDarkMode = isLight !== null ? !isLight : (
    typeof document !== 'undefined' && (
      document.body?.classList.contains('theme-dark') || 
      document.documentElement?.classList.contains('dark')
    )
  );
  const effectiveLight = !isDarkMode;

  if (banner) {
    if (!logoSrc) return null;
    return (
      <img
        src={logoSrc}
        alt={institutionName || portalTitle}
        style={{
          height: `${size}px`,
          width: 'auto',
          objectFit: 'contain',
          display: 'block'
        }}
      />
    );
  }

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', userSelect: 'none' }}>
      {logoSrc && (
        <div
          style={{
            width: `${size}px`,
            height: `${size}px`,
            borderRadius: size > 40 ? '12px' : '8px',
            overflow: 'hidden',
            backgroundColor: '#ffffff',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            border: '1.5px solid rgba(226, 232, 240, 0.9)',
            padding: '2px'
          }}
        >
          <img
            src={logoSrc}
            alt={`${institutionName || portalTitle} Logo`}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block'
            }}
          />
        </div>
      )}

      {showText && (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{
              fontWeight: 900,
              fontSize: size > 32 ? '1.25rem' : '1.05rem',
              letterSpacing: '-0.02em',
              color: effectiveLight ? '#0f172a' : '#ffffff'
            }}>
              {portalTitle}
            </span>
            <span style={{
              fontSize: '0.68rem',
              fontWeight: 800,
              background: '#059669',
              color: '#ffffff',
              padding: '1px 6px',
              borderRadius: '4px',
              letterSpacing: '0.04em'
            }}>
              {shortName}
            </span>
          </div>
          {institutionName && (
            <span style={{
              fontSize: size > 32 ? '0.84rem' : '0.78rem',
              fontWeight: 800,
              color: effectiveLight ? '#0284c7' : '#7dd3fc',
              letterSpacing: '0.015em',
              textTransform: 'uppercase'
            }}>
              {institutionName}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

