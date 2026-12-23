// Saving to Hevy when routine slots are limited. Pure functions.
// Hevy's help page says the free plan holds 4 routines and Pro has no limit:
// https://help.hevyapp.com/hc/en-us/articles/35119778922263
export const FREE_ROUTINES = 4;

// Hevy doesn't tell us which plan someone is on. More than 4 saved means they have Pro, or had it, so start from there and let them correct it.
export function slots({ have, need, pro = null }) {
  const isPro = pro ?? have > FREE_ROUTINES, room = Math.max(0, FREE_ROUTINES - have);
  return { have, need, pro: isPro, room: isPro ? Infinity : room, tight: have + need > FREE_ROUTINES, short: !isPro && need > room };
}

// Copies start ticked. New routines built from hand logged days start unticked, since they use a slot nobody asked to fill.
export const wanted = (x, picks = new Map()) => picks.get(x.r.id) ?? !x.hand;

// Which ones to save. `picks` holds what the person ticked or unticked. Without a choice, the biggest changes go first.
export function chooseCopies(routines, room, picks = new Map()) {
  const size = x => x.changes.reduce((s, c) => s + (c.type === 'cut' ? 0 : c.sets), 0);
  const order = [...routines].sort((a, b) => (picks.get(b.r.id) === true) - (picks.get(a.r.id) === true) || size(b) - size(a));
  const keep = new Set(order.filter(x => wanted(x, picks)).slice(0, room).map(x => x.r.id));
  return routines.filter(x => keep.has(x.r.id));
}

// Plain text steps for making the same changes by hand, which needs no free slot.
export function handSteps(routines) {
  const n = c => `${c.sets} set${c.sets === 1 ? '' : 's'}`;
  return routines.map(x => `${x.r.title ?? 'Routine'}\n` + x.changes.map(c => '- ' + (c.type === 'swap' ? `Swap ${c.from.title} for ${c.template.title}, same sets`
    : c.type === 'cut' ? `Take ${n(c)} off ${c.template.title}` : c.existing ? `Add ${n(c)} to ${c.template.title}` : `Add ${c.template.title}, ${n(c)} of 10 to 15 reps`)).join('\n')).join('\n\n');
}
