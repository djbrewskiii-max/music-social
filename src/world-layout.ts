export const MODULES = ['core', 'rotation', 'collections', 'posts'] as const;
export type ModuleId = typeof MODULES[number];
export type WorldLayout = { order: ModuleId[]; hidden: ModuleId[] };
export const MODULE_LABELS: Record<ModuleId, string> = {core:'Core Four', rotation:'In Rotation', collections:'Collections', posts:'Recent posts'};
const isModule = (value: unknown): value is ModuleId => MODULES.some(id => id === value);
export function normalizeLayout(order: unknown, hidden: unknown): WorldLayout {
  const ids = Array.isArray(order) ? order.filter(isModule) : [];
  const unique = [...new Set(ids)];
  const normalizedOrder = [...unique, ...MODULES.filter(id => !unique.includes(id))];
  const normalizedHidden = Array.isArray(hidden) ? [...new Set(hidden.filter(isModule))].slice(0, MODULES.length - 1) : [];
  return {order: normalizedOrder, hidden: normalizedHidden};
}
export const defaultLayout = () => normalizeLayout([], []);
export function moveModule(layout: WorldLayout, id: ModuleId, delta: -1 | 1): WorldLayout {
  const order = [...layout.order];
  const from = order.indexOf(id), to = from + delta;
  if (from < 0 || to < 0 || to >= order.length) return layout;
  [order[from], order[to]] = [order[to], order[from]];
  return {...layout, order};
}
export function toggleModule(layout: WorldLayout, id: ModuleId): WorldLayout {
  if (layout.hidden.includes(id)) return {...layout, hidden: layout.hidden.filter(value => value !== id)};
  if (layout.hidden.length >= MODULES.length - 1) return layout;
  return {...layout, hidden: [...layout.hidden, id]};
}
export function visibleModules(layout: WorldLayout): ModuleId[] {
  return layout.order.filter(id => !layout.hidden.includes(id));
}
