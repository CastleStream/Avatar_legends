import { roleplayText } from "./data.js";

// Only add the new sections to a saved notebook. Its old examples may have
// been edited or removed. Move the original motto's checkmark with the line.
export function migrate(s, base) {
  if (s.roleplayVersion !== undefined) return;
  s.roleplayVersion = base.roleplayVersion;
  const saved = s.notes?.roleplay;
  if (typeof saved !== "string" || saved.includes("## Kolme hokemaa")) return;

  let [additions] = roleplayText.split("\n\n# Kun suunnitelma horjuu");
  const motto = /^- (?:\[([ xX])\] )?Syvimmälläkin merellä on pinta\.\r?$/m;
  const match = saved.match(motto);
  if (match?.[1]?.toLowerCase() === "x") {
    additions = additions.replace(
      "- **”Syvimmälläkin",
      "- [x] **”Syvimmälläkin",
    );
  }
  const previous = saved.replace(motto, "");
  s.notes.roleplay = previous ? additions + "\n\n" + previous : additions;
}

export function validateSave(s, { require, int }) {
  if ("nuki" in s.draft) require(int(s.draft.nuki, 0, 6));
  if ("against" in s.draft) require(Number.isInteger(s.draft.against));
  require(int(s.plan.hold, 0, 2) && !s.reward);
}
export default function character({
  s,
  t,
  d,
  b,
  row,
  box,
  h,
  p,
  esc,
  choice,
  change,
  show,
  field,
  input,
  sign,
  stats,
  names,
  cond,
  markedAt,
  forced,
  penalty,
  dice,
  basic,
  gain,
  note,
}) {
  function nuki(use = true) {
    d.nuki = +!use;
    show(() => {
      const solo = d.nuki;
      return (
        h("Nuki auttaa") +
        "Best Friend · Koettele onneasi" +
        box(
          "Kun Nuki voi auttaa, käytä Luovuutta. Nuki heilauttaa köyden ulottuvillesi.",
        ) +
        choice(
          [
            "Nukin kanssa · Luovuus " + sign(stats()[0]) + " · 1 rasitus",
            "Yksin · Intohimo " + sign(stats()[3]),
          ],
          "nuki",
        ) +
        dice(
          solo ? "Koettele onneasi" : "Nuki auttaa",
          stats()[solo ? 3 : 0],
          solo ? 0 : 1,
          undefined,
          basic[3][3],
          null,
          names[solo ? 3 : 0],
          penalty(3),
        ) +
        b("Nuki loukkaantui · tunnetila", forced)
      );
    });
  }
  function plan() {
    show(() => {
      const a = s.plan;
      return (
        h("Suunnitelma · " + a.hold) +
        "Here’s the Plan" +
        box("Sovimme jo satamassa, että vene odottaa sillan alla.") +
        (a.active
          ? p(esc(a.text)) +
            note(
              a.hold
                ? "Valitse pisteen käyttötapa. Jokainen painallus kuluttaa yhden pisteen."
                : "Kaikki pisteet on käytetty. Päätä suunnitelma, kun se on valmis.",
            ) +
            (a.hold ? ["Kierrä este", "Luo etu", "Torju vaara"] : [])
              .map((x) =>
                b(x, () => change(x, () => a.hold--), "wide", !a.hold),
              )
              .join("") +
            b("Toveri vetäytyi · tunnetila", forced) +
            b("Päätä suunnitelma", () =>
              change(
                "Suunnitelma päätetty",
                () => (s.plan = { active: false, text: "", hold: 0 }),
              ),
            )
          : field("Mihin sitoudut?", "plan") +
            field("Vastustavien toverien määrä", "against", "number", () =>
              refreshCalc(),
            ) +
            p("10+ kaksi pistettä. Muuten yksi, hudilla myös vastarintaa.") +
            dice(
              "Suunnitelma",
              () => stats()[0] - Math.max(0, d.against || 0),
              0,
              (total) => {
                s.plan = {
                  active: true,
                  text: d.plan || "Suunnitelma",
                  hold: total >= 10 ? 2 : 1,
                };
                delete d.plan;
                delete d.against;
              },
              "Hudilla kohtaat vastarintaa.",
              null,
              "Luovuus − vastustajat",
              0,
              false,
              () =>
                d.plan?.trim() ? "" : "Nimeä suunnitelmasi ennen heittoa.",
            ))
      );
    });
  }
  function refreshCalc() {
    document.querySelectorAll("dialog input").forEach((e) => {
      if (e.parentElement.textContent === "Tilannemuunnin")
        e.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  function goals() {
    show(
      () =>
        h("Suuria tekoja") +
        "Legacy of Excellence" +
        s.drives
          .map((v, i) =>
            box(
              input("Tavoite " + (i + 1), s.drives, i, "area") +
                (s.done[i]
                  ? esc(s.done[i])
                  : ["+1 kasvu", ...cond()]
                      .map((x, j) =>
                        !j || markedAt(j - 1)
                          ? b(j ? "Pura " + x : x, () =>
                              change(v + " · " + x, () => {
                                s.done[i] = x;
                                if (j) s.conditions[j - 1] = "clear";
                                else gain(s, 1);
                              }),
                            )
                          : "",
                      )
                      .join("")),
            ),
          )
          .join("") +
        (s.done.filter(Boolean).length === 4
          ? b("Arkistoi ja aloita uudet", () =>
              change("Tavoitteet arkistoitu", () => {
                s.archive.push(
                  ...s.drives.map((v, i) => v + " · " + s.done[i]),
                );
                s.done = [];
                s.drives = Array(4).fill("");
              }),
            )
          : "") +
        s.archive.map((x) => p(esc(x))).join(""),
    );
  }
  return {
    counters: ["waterStepsRecord", "against"],
    profileFields: {
      teacher: "Opettaja",
      companion: "Kumppani",
      motto: "Motto",
      waterStepsRecord: "Vesiaskelennätys",
      background: "Lähtökohdat",
    },
    quick: () =>
      b("Nuki auttaa<small>Luovuus " + sign(stats()[0]) + "</small>", nuki) +
      b("Suunnitelma<small>" + s.plan.hold + " jäljellä</small>", plan),
    game: () =>
      (!s.initial && s.sessions.length <= 1
        ? box(
            "Ensimmäinen istunto · Itseluottamus +1?" +
              row(
                ...["Hyväksy", "Jätä ennalleen"].map((v, i) =>
                  b(v, () =>
                    change(v, () => {
                      s.initial = true;
                      if (!i) t.position = 1;
                    }),
                  ),
                ),
              ),
          )
        : "") + b("Suuria tekoja", goals, "wide"),
    cards(own) {
      own(
        "Nuki auttaa",
        "Best Friend",
        "Luovuus " + sign(stats()[0]) + " · 1 rasitus",
        nuki,
      );
      own("Suunnitelma", "Here’s the Plan", "Pisteitä " + s.plan.hold, plan);
      own(
        "Suuria tekoja",
        "Legacy of Excellence",
        "Tavoitteet ja palkinnot",
        goals,
      );
    },
    moves: { 3: () => nuki(false) },
    journal: () => b("Tavoitteet ja palkinnot", goals, "linkrow"),
    techniques: {
      "Tag Team": {
        name: "Yhteispeli",
        text: "Liittolaisen tähän viholliseen aiheuttamat rasitus, tunnetilat ja siirrot kaksinkertaistuvat vaihdossa (2 → 4). Tilat eivät kahdennu.",
        fields: () =>
          field("Liittolainen", "ally") + field("Vihollinen", "foe"),
        warning: () => (!d.foe || !d.ally ? "Täytä nimet" : ""),
        effect: () => d.ally + " → " + d.foe + " · ",
      },
      "Slip Over Ice": {
        name: "Jääliuku",
        text: "Palauta vielä 1 rasitus. Järjestä kamppailuparit uudelleen. Paikalleen jäävä saa 1 rasituksen ja Haitattu-tilan.",
        hint: " · sitten −1 väistön lisäksi",
        apply() {
          s.fatigue = Math.max(0, s.fatigue - 1);
        },
      },
    },
  };
}
