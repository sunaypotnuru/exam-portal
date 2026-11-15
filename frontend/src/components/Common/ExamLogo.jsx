import React from 'react';
import examLogoImg from '../../assets/exam_logo.png';
import examBannerImg from '../../assets/exam_banner.webp';
import { useBranding } from '../../hooks/useBranding';

export default function ExamLogo({ size = 32, showText = true, isLight = false, banner = false, customBranding = null }) {
  const { branding: contextBranding } = useBranding();
  const branding = customBranding || contextBranding || {};
  const logoSrc = branding.logo_url || (banner ? examBannerImg : examLogoImg);
  const portalTitle = branding.portal_title || 'Online Lab Examinations';
  const shortName = branding.short_name || 'EXAM';
  const institutionName = branding.institution_name || 'Examination Portal';

  if (banner) {
    return (
      <img
        src={logoSrc}
        alt={institutionName}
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
          alt={`${institutionName} Logo`}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block'
          }}
        />
      </div>

      {showText && (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{
              fontWeight: 900,
              fontSize: size > 32 ? '1.25rem' : '1.05rem',
              letterSpacing: '-0.02em',
              color: isLight ? '#0f172a' : '#f8fafc'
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
          <span style={{
            fontSize: '0.72rem',
            fontWeight: 600,
            color: isLight ? '#64748b' : '#94a3b8',
            letterSpacing: '0.01em'
          }}>
            {institutionName}
          </span>
        </div>
      )}
    </div>
  );
}

