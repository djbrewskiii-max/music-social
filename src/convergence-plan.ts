/**
 * Convergence v0: deterministic, permission-gated composition planning.
 * This is a render plan, not an image renderer or emotion classifier.
 * Only first-party, commissioned or separately licensed assets may be blended.
 * Provider catalogue URLs are never accepted as blend sources.
 */
export type BlendAsset = {
  id: string;
  source: 'first-party' | 'commissioned' | 'licensed' | 'catalog';
  permission: 'blend-approved' | 'display-only' | 'unknown';
  provenanceRef: string;
  plays: number;
  lastPlayedAt: number;
  pinned?: boolean;
};
export type CompositionLayer = {
  assetId: string; provenanceRef: string; weight: number;
  x: number; y: number; scale: number; feather: number;
};
export type CompositionPlan = { version: 1; layers: CompositionLayer[]; excludedIds: string[] };
const DAY = 86400000;
export function planConvergence(assets: readonly BlendAsset[], now: number): CompositionPlan {
  if (!Number.isFinite(now)) throw new Error('Invalid planning time');
  const excludedIds: string[] = [];
  const seen = new Set<string>();
  const eligible = assets.filter(a => {
    if (seen.has(a.id)) return false;
    seen.add(a.id);
    const allowed = a.source !== 'catalog' && a.permission === 'blend-approved' &&
      Boolean(a.id.trim()) && Boolean(a.provenanceRef.trim()) &&
      Number.isFinite(a.plays) && a.plays >= 0 && Number.isFinite(a.lastPlayedAt);
    if (!allowed) excludedIds.push(a.id);
    return allowed;
  }).map(a => ({
    a, score: Math.log1p(a.plays) * Math.exp(-Math.max(0, now - a.lastPlayedAt) / (14 * DAY)) + (a.pinned ? 1 : 0),
  })).sort((a,b) => b.score - a.score || (a.a.id < b.a.id ? -1 : a.a.id > b.a.id ? 1 : 0)).slice(0,6);
  const total = eligible.reduce((s, item) => s + item.score, 0);
  const positions = [[.46,.42],[.78,.25],[.22,.7],[.76,.72],[.15,.22],[.5,.85]];
  return { version: 1, excludedIds, layers: eligible.map(({a,score},i) => {
    const weight = total > 0 ? score / total : 1 / eligible.length;
    return { assetId:a.id, provenanceRef:a.provenanceRef, weight,
      x:positions[i][0], y:positions[i][1], scale: .65 + weight * 1.5,
      feather: .22 + .18 * (1-weight) };
  }) };
}
