import { CATS, Cat } from "./types";
// SIMULATED AI (server-side): deterministic hash of file name/size/description. NOT machine learning.
// Replace this function with a real model call later; the API route does not need to change.
export function mockAI(selected: Cat, hint: string): { predicted: Cat; confidence: number } {
  const lower = hint.toLowerCase();
  const found = CATS.find(c => lower.includes(c.toLowerCase()));
  let h = 0; for (const ch of hint) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  if (found) return { predicted: found, confidence: 0.88 + (h % 10) / 100 };
  if (h % 4 !== 0) return { predicted: selected, confidence: 0.8 + (h % 15) / 100 };
  return { predicted: CATS[(CATS.indexOf(selected) + 1 + (h % 5)) % CATS.length], confidence: 0.55 + (h % 25) / 100 };
}
