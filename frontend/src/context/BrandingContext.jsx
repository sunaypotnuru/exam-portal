import React, { useEffect, useState, useCallback, useRef } from 'react';
import { publicApi } from '../services/api';
import { BrandingContext, DEFAULT_BRANDING } from './brandingConstants';

export function BrandingProvider({ children }) {
  const [branding, setBranding] = useState(() => {
    try {
      const cached = localStorage.getItem('uai_branding');
      if (cached) return { ...DEFAULT_BRANDING, ...JSON.parse(cached) };
    } catch {
      /* ignore */
    }
    return DEFAULT_BRANDING;
  });
  const genRef = useRef(0);

  const reloadBranding = useCallback(async () => {
    const myGen = ++genRef.current;
    try {
      const data = await publicApi.branding();
      if (myGen === genRef.current && data && typeof data === 'object') {
        setBranding((prev) => {
          const next = { ...prev, ...data };
          try {
            localStorage.setItem('uai_branding', JSON.stringify(next));
          } catch {
            /* ignore */
          }
          return next;
        });
      }
    } catch {
      // offline or server starting up; cached / default values persist
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    const myGen = genRef.current;
    publicApi.branding().then((data) => {
      if (!ignore && myGen === genRef.current && data && typeof data === 'object') {
        setBranding((prev) => {
          const next = { ...prev, ...data };
          try {
            localStorage.setItem('uai_branding', JSON.stringify(next));
          } catch {
            /* ignore */
          }
          return next;
        });
      }
    }).catch(() => {
      /* ignore */
    });
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    document.title = branding?.portal_title || DEFAULT_BRANDING.portal_title;
  }, [branding?.portal_title]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const iconEl = document.querySelector('link[rel="icon"]');
    if (!iconEl) return;
    const logo = (branding?.logo_url || '').trim();
    if (logo) {
      iconEl.setAttribute('href', logo);
      iconEl.removeAttribute('type');
    } else {
      iconEl.setAttribute('href', '/favicon.svg');
      iconEl.setAttribute('type', 'image/svg+xml');
    }
  }, [branding?.logo_url]);

  const setBrandingState = useCallback((newValues) => {
    genRef.current += 1;
    setBranding((prev) => {
      const updated = { ...prev, ...newValues };
      try {
        localStorage.setItem('uai_branding', JSON.stringify(updated));
      } catch {
        /* ignore */
      }
      return updated;
    });
  }, []);

  return (
    <BrandingContext.Provider value={{ branding, reloadBranding, setBrandingState }}>
      {children}
    </BrandingContext.Provider>
  );
}
