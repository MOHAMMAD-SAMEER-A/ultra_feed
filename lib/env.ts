/**
 * Shared environment variable validation helper.
 * Treats blank values and `.env.example` placeholder strings as unconfigured.
 */
export function isConfiguredEnv(value?: string | null): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (
    lower.includes('your_') ||
    lower.includes('your-') ||
    lower.endsWith('_here') ||
    lower === 'changeme'
  ) {
    return false;
  }
  return true;
}
