export type LicenseTier = 'free';

export interface LicenseFeatures {
  maxFilesPerBatch: number;
  maxFileSizeMB: number;
  advancedQualityControls: boolean;
  batchProcessing: boolean;
  prioritySupport: boolean;
  premiumInterface: boolean;
  pdfTools: 'all';
  imageConversion: boolean;
}

export const FREE_FEATURES: LicenseFeatures = {
  maxFilesPerBatch: 10000,
  maxFileSizeMB: 10000,
  advancedQualityControls: true,
  batchProcessing: true,
  prioritySupport: true,
  premiumInterface: true,
  pdfTools: 'all',
  imageConversion: true,
};

export interface LicenseInfo {
  tier: LicenseTier;
  isValid: boolean;
  features: LicenseFeatures;
}

export function getFeaturesForTier(): LicenseFeatures {
  return FREE_FEATURES;
}

export function createLicenseInfo(): LicenseInfo {
  return {
    tier: 'free',
    isValid: true,
    features: FREE_FEATURES,
  };
}

export const DEFAULT_LICENSE: LicenseInfo = createLicenseInfo();

export interface LicenseValidator {
  validate(licenseKey: string): Promise<LicenseInfo>;
  refresh(licenseInfo: LicenseInfo): Promise<LicenseInfo>;
}

export class LocalLicenseValidator implements LicenseValidator {
  async validate(): Promise<LicenseInfo> {
    return createLicenseInfo();
  }

  async refresh(): Promise<LicenseInfo> {
    return createLicenseInfo();
  }
}

export function getLicenseValidator(): LicenseValidator {
  return new LocalLicenseValidator();
}

export function getMaxFilesPerBatch(): number {
  return Infinity;
}

export function getMaxFileSizeMB(): number {
  return Infinity;
}

export function getMaxFileSizeBytes(): number {
  return Infinity;
}

export function getFileSizeLimitError(): string | null {
  return null;
}

export function getBatchLimitError(): string | null {
  return null;
}

export const LICENSE_STORAGE_KEY = 'fileswift-license';

export function saveLicenseToStorage(): void { /* no-op */ }
export function loadLicenseFromStorage(): LicenseInfo | null { return createLicenseInfo(); }
export function clearLicenseFromStorage(): void { /* no-op */ }
