import React, { useEffect, useState, useCallback } from 'react';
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

  const reloadBranding = useCallback(async () => {
    try {
      const data = await publicApi.branding();
      if (data && typeof data === 'object') {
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
    publicApi.branding().then((data) => {
      if (!ignore && data && typeof data === 'object') {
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
    if (branding?.portal_title) {
      document.title = branding.portal_title;
    }
  }, [branding?.portal_title]);

  const setBrandingState = useCallback((newValues) => {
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
