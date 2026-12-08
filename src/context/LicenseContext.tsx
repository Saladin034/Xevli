import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { createLicenseInfo, type LicenseInfo, type LicenseValidator, getLicenseValidator } from '../features/license';

interface LicenseContextValue {
  license: LicenseInfo;
  isLoading: boolean;
  isPro: boolean;
  activateLicense: (key: string) => Promise<boolean>;
  deactivateLicense: () => void;
}

const LicenseContext = createContext<LicenseContextValue | null>(null);

export function LicenseProvider({ children }: { children: ReactNode }) {
  const [license] = useState<LicenseInfo>(createLicenseInfo());
  const [isLoading] = useState(false);

  const activateLicense = useCallback(async () => true, []);
  const deactivateLicense = useCallback(() => {}, []);

  return (
    <LicenseContext.Provider value={{ license, isLoading, isPro: true, activateLicense, deactivateLicense }}>
      {children}
    </LicenseContext.Provider>
  );
}

export function useLicense() {
  const ctx = useContext(LicenseContext);
  if (!ctx) throw new Error('useLicense must be used within LicenseProvider');
  return ctx;
}

export function useIsPro() {
  return true;
}
