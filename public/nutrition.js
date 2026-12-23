// General food info. No calorie targets, no deficit numbers, nothing leaves the browser.
export const protein = kg => ({ low: Math.round(kg * 1.6), high: Math.round(kg * 2.2) });

export const FOOD = {
  gain: { name: 'Gain', evidence: 'surplus', sure: 'Weak', text: 'Eat a little more than you burn. A small surplus is probably plenty. In a small study of trained lifters, gaining weight faster mostly added fat, with little sign of extra muscle.' },
  maintain: { name: 'Maintain', evidence: 'recomp', sure: 'Weak', text: 'You can still build some muscle without trying to gain weight, as long as you lift and get enough protein. It works best if you\'re newer to lifting or carry more body fat. If you\'re trained and lean, expect small changes.' },
  lose: { name: 'Lose', evidence: 'deficit', sure: 'Decent', text: 'Keep lifting and keep protein up. Bigger deficits make it harder to build muscle, so slower is easier on your gains. Strength went up about the same either way in the studies.' },
};
export const guide = goal => { const { text, evidence, sure } = FOOD[goal] ?? FOOD.maintain; return { text, evidence, sure }; };
