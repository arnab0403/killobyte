import "server-only";

// Reads a setting that the dashboard cannot work without.
export function readRequiredSetting(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} must be set. See .env.example.`);
  return value;
}

// Reads a setting that protects access, and refuses one that is short enough to guess.
export function readSecretSetting(name: string, minimumLength: number) {
  const value = readRequiredSetting(name);
  if (value.length < minimumLength) throw new Error(`${name} must have at least ${minimumLength} characters.`);
  return value;
}
