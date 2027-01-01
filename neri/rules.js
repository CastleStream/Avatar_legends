export const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
export const mod = (...values) =>
  clamp(
    values.reduce((a, b) => a + b, 0),
    -3,
    4,
  );
export const marked = (s) => s.conditions.filter((x) => x === "marked").length;
export function gain(s, n) {
  const total = s.growth + n;
  s.pending += Math.floor(total / 4);
  s.growth = total % 4;
}
export const extraChoices = (f) => Number(f.extra) + Number(!!f.bonus);

export function blocked(f, a, id, level) {
  if (!f?.roll) return "Ratkaise ensin lähestymistapa";
  if (a !== f.a) return "Eri lähestymistapa";
  if (f.used.includes(id)) return "Jo käytetty";
  if (f.exclusive)
    return f.used.length <= extraChoices(f) && (!level || level === "mastered")
      ? ""
      : "Vaihdon valinta käytetty";
  if (["learned", "practiced"].includes(level))
    return f.roll.total < 10 || f.used.length
      ? "Vaatii 10+ ja koko valinnan"
      : "";
  return f.used.length >=
    (f.roll.total >= 10 ? 2 : f.roll.total >= 7 || f.shift ? 1 : 0) +
      extraChoices(f)
    ? "Ei valintoja jäljellä"
    : "";
}
