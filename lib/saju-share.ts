import type { SajuInput } from './saju-calculator';
import { isGender, parseBirth, type Gender } from './birth';

export interface SajuSharePayload extends SajuInput {
  gender: Gender;
  name?: string;
}

export function encodeSajuShare(payload: SajuSharePayload): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = '';
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

export function decodeSajuShare(encoded: string): SajuSharePayload | null {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return parseSajuSharePayload(parsed);
  } catch {
    return null;
  }
}

function parseSajuSharePayload(v: unknown): SajuSharePayload | null {
  const birth = parseBirth(v);
  if (!birth) return null;
  const { gender, name } = v as Record<string, unknown>;
  if (!isGender(gender)) return null;
  if (name === undefined) return { ...birth, gender };
  if (typeof name !== 'string' || name.length > 50 || /[<>]/.test(name)) return null;
  return { ...birth, gender, name };
}
