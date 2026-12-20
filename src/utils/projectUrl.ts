// Empty is optional. null marks an invalid address.
export function projectUrl(input = ""): string | null {
  const raw = input.trim();
  if (!raw) return "";
  if (/[\s\\]/.test(raw) || !/^(?:https?:\/\/)?[^/:?#]/i.test(raw)) return null;
  const absolute = /^https?:\/\//i.test(raw);
  if (!absolute && raw.includes("://")) return null;
  if (absolute && /^https?:\/\/[/?#]/i.test(raw)) return null;
  try {
    const url = new URL(absolute ? raw : "https://" + raw);
    if (url.username || url.password) return null;
    const labels = url.hostname.split(".");
    if (labels.length < 2 || labels.some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) return null;
    return url.href;
  } catch {
    return null;
  }
}
