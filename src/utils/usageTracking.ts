export async function getFingerprint(): Promise<string> {
  return 'free';
}

export async function checkUsage(): Promise<{
  allowed: boolean;
  remaining: number;
  limit: number;
  resetAt?: string;
  message?: string;
}> {
  return { allowed: true, remaining: Infinity, limit: Infinity };
}
