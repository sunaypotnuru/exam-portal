import { createContext } from 'react';

export const DEFAULT_BRANDING = {
  institution_name: 'Universal AI University',
  portal_title: 'UAI Lab Examinations',
  short_name: 'UAi',
  logo_url: '',
};

export const BrandingContext = createContext({
  branding: DEFAULT_BRANDING,
  reloadBranding: async () => {},
  setBrandingState: () => {},
});
