const habits = [
  "Taskuvarkaudet",
  "Uhkarohkeat temput",
  "Uhkapeli",
  "Vaarallisten ihmisten solvaaminen",
];
const insults = [
  "Upea kypärä. Peittää juuri oikeat kohdat.",
  "Lyöt kuin mies, jolla on hyvä eläke.",
  "Kuka sinut on opettanut? Haluan valittaa hänelle.",
  "En minä sinua pilkkaa. Lattia pilkkaa. Minä vain tulkkaan.",
  "Teillä on johtajan ääni. Harmi, että se tulee teistä.",
  "Yritä kaatua nätisti, täällä on lapsia.",
];

export function validateSave(s, { require, int }) {
  const x = s.habit;
  if (x)
    require(
      int(x.index, 0, 3) &&
        typeof x.together === "boolean" &&
        int(x.value, -3, 3) &&
        (x.total === undefined || Number.isInteger(x.total)) &&
        int(x.left, 0, 3),
    );
  if (s.draft.sweep != null) require(int(s.draft.sweep, 0, 1));
  if (s.draft.vice != null) require(int(s.draft.vice, 0, 3));
}

export default function character({
  s,
  t,
  d,
  b,
  h,
  p,
  box,
  esc,
  choice,
  change,
  show,
  field,
  sign,
  stats,
  cond,
  markedAt,
  dice,
  gain,
  marked,
  note,
  shift,
  basic,
  penalty,
  fold,
}) {
  const openHabit = () => show(habit);
  function pick(together) {
    const dir = together ? -1 : 1;
    const value = (t.position + dir) * dir;
    const label =
      (together ? "Ystävän kanssa · Ystävyys " : "Yksin · Selviytyminen ") +
      sign(value);
    return b(
      value > 3
        ? "Menetät tasapainosi · " + (together ? "Ystävyys" : "Selviytyminen")
        : label,
      () => {
        change(
          "Pahe · " + habits[d.vice ?? 0] + " · " + label,
          () => {
            shift(dir);
            if (!s.loss)
              s.habit = { index: d.vice ?? 0, together, value, left: 0 };
          },
          true,
          habit,
        );
      },
      "wide",
      !!s.fight || !!s.loss,
    );
  }
  function habit() {
    const x = s.habit;
    if (!x)
      return (
        h("Pahe") +
        note("Bad Habits · Paheisiin liittyvät taidot kuuluvat taustaasi.") +
        '<div class="habits">' +
        choice(habits, "vice") +
        "</div>" +
        p(
          s.fight
            ? "Päätä vaihto ennen pahetta."
            : "Valinta siirtää tasapainoa heti. Heität seuraavaksi uudella arvolla.",
        ) +
        pick(false) +
        pick(true) +
        fold(
          "Miten pahe toimii?",
          p(
            "Yksin saat onnistumisella purkaa merkintöjä Selviytymisen verran. Jos purettavaa ei ole, saat kasvua. Ystävän kanssa kumpikin innostuu.",
          ),
        )
      );
    const title = "Pahe · " + habits[x.index];
    const stat = x.together ? "Ystävyys" : "Selviytyminen";
    if (x.total === undefined)
      return (
        h(title) +
        note("Tasapaino siirretty · " + stat + " " + sign(x.value)) +
        dice(
          title,
          x.value,
          0,
          (total) => {
            x.total = total;
            if (total < 7) return;
            if (x.together) {
              s.status[6] = { from: s.round };
              if (total >= 10) s.status[7] = { from: s.round };
            } else {
              const count = marked(s) + s.fatigue;
              if (!count) {
                gain(s, 1);
                x.grew = true;
              }
              x.left = Math.max(0, Math.min(count, x.value));
            }
          },
          x.together ? "Ystävän kanssa" : "Yksin",
          habit,
          stat,
        )
      );
    const finish = (label = "Valmis", fn = () => {}) =>
      b(
        label,
        () =>
          change(label, () => {
            fn();
            delete s.habit;
          }),
        "wide selected",
      );
    const result = h(title + " · " + x.total);
    if (x.total < 7)
      return (
        result +
        (x.together
          ? p("Jokin meni pahasti pieleen. Kumpi kantaa vastuun?") +
            finish("Otan syyt niskoilleni") +
            finish("Jätän ystävän pulaan · 2 kohti Selviytymistä", () => {
              shift(1);
              if (!s.loss) shift(1);
            })
          : p(
              "Joku vaarallinen tai vaikutusvaltainen saa sinut kiinni ja hankaloittaa elämääsi.",
            ) + finish())
      );
    if (x.together)
      return (
        result +
        box("Kumpikin on Innostunut (Inspired). Muistuta myös ystävääsi.") +
        (x.total >= 10
          ? p(
              "Olet myös Valmistautunut (Prepared). Saat hyödyllisen resurssin tai tiedon.",
            )
          : "") +
        finish()
      );
    const spend = (label, fn) =>
      b(
        label,
        () =>
          change(
            label,
            () => {
              fn();
              x.left--;
            },
            true,
            habit,
          ),
        "wide",
      );
    return (
      result +
      (x.total >= 10 ? box("Lisäksi saat onnenpotkun tai tilaisuuden.") : "") +
      (x.grew
        ? p("Ei purettavaa. Sait yhden kasvun.")
        : x.left
          ? h("Purettavia jäljellä " + x.left) +
            (s.fatigue
              ? spend("Poista rasitus · " + s.fatigue + "/5", () => s.fatigue--)
              : "") +
            cond()
              .map((c, i) =>
                markedAt(i)
                  ? spend("Pura " + c, () => (s.conditions[i] = "clear"))
                  : "",
              )
              .join("")
          : p(
              x.value <= 0
                ? "Selviytyminen ei anna purettavia merkintöjä."
                : "Merkinnät purettu.",
            )) +
      finish(x.left ? "Jätä loput käyttämättä" : "Valmis")
    );
  }

  const questions = () =>
    box(
      "<b>Casing the Joint · ylimääräinen kysymys myös hudilla</b>" +
        p("Mikä täällä on minulle arvokkainta tai kiinnostavinta?") +
        p("Kuka tai mikä on minulle haavoittuvin?") +
        p("Kuka täällä on johdossa, rikkain tai vaikutusvaltaisin?"),
    );
  function assess() {
    show(
      () =>
        h(basic[0][0]) +
        p(basic[0][3]) +
        questions() +
        dice(
          basic[0][0],
          stats()[0],
          0,
          undefined,
          "Kysy lisäksi yksi Casing the Joint -kysymys myös hudilla.",
          () =>
            h(esc(s.last)) +
            p(
              "Tavallisia kysymyksiä " +
                (s.rolls.at(-1).total >= 10
                  ? 2
                  : s.rolls.at(-1).total >= 7
                    ? 1
                    : 0),
            ) +
            questions(),
          "Luovuus",
          penalty(0),
        ),
    );
  }
  function taunt() {
    show(
      () =>
        h("Ärsytä vastustajaa") +
        note("Is That the Best You Got? · Yleisön suosikki") +
        field("Mihin tyhmänrohkeaan tekoon yllytät hahmoa?", "dare", "area") +
        dice(
          "Ärsytä vastustajaa",
          stats()[3],
          0,
          undefined,
          "Is That the Best You Got?",
          () => {
            const n = s.rolls.at(-1).total;
            return (
              h(esc(s.last)) +
              p(esc(d.dare)) +
              (n >= 10
                ? box("Kohde tekee mitä halusit.")
                : n < 7
                  ? box(
                      "Kohde käy suoraan kimppuusi kovin ottein tavalla, johon et ole varautunut.",
                    )
                  : p("Kohde tekee sen tai valitsee yhden vaihtoehdon.") +
                    box("Toimii rajummin ja yllättää sinut.") +
                    box("Toimii varovaisemmin ja saa edun sinuun.") +
                    box("Kieltäytyy, nolaa itsensä ja merkitsee tunnetilan.") +
                    box(
                      "Hillitseekin itsensä, kompuroi ja antaa sinulle tilaisuuden.",
                    ))
            );
          },
          "Intohimo",
        ),
    );
  }
  let previous = -1;
  function insult() {
    const index =
      (previous +
        1 +
        Math.floor(
          Math.random() * (insults.length - (previous >= 0 ? 1 : 0)),
        )) %
      insults.length;
    previous = index;
    show(
      () =>
        h("”" + insults[index] + "”") +
        b("Arvo toinen", insult, "wide") +
        b(
          "Käytä paheena",
          () => {
            d.vice = 3;
            openHabit();
          },
          "wide",
          !!s.habit,
        ),
    );
  }
  return {
    quick: () =>
      b(
        "Pahe<small>" + (s.habit ? "Jatka" : "Bad Habits") + "</small>",
        openHabit,
      ) + b("Arvo loukkaus<small>Sanavalmis Lattia</small>", insult),
    alerts: () =>
      s.habit
        ? b(
            "Jatka pahetta · " + habits[s.habit.index],
            openHabit,
            "wide selected",
          )
        : "",
    game: () =>
      b("Ärsytä vastustajaa · Intohimo " + sign(stats()[3]), taunt, "wide"),
    moves: { 0: assess },
    moveAdjustment: (i) => (i === 0 ? { fields: questions() } : null),
    cards(own) {
      own("Pahe", "Bad Habits", "Yksin tai ystävän kanssa", openHabit);
      own(
        "Casing the Joint",
        "Arvioi tilanne",
        "Yksi ylimääräinen kysymys myös hudilla",
        assess,
      );
      own(
        "Ärsytä vastustajaa",
        "Is That the Best You Got?",
        "Yllytä tyhmänrohkeaan tekoon · Intohimo " + sign(stats()[3]),
        taunt,
      );
    },
    journal: () => b("Pahe · Bad Habits", openHabit, "linkrow"),
    endRound: () => ({
      apply() {
        delete d.sweep;
      },
    }),
    techniques: {
      "Sweep the Leg": {
        price: "0–1 rasitusta",
        fields: () =>
          h("Kohteen rasitus ja tunnetilat yhteensä ennen iskua") +
          choice(["Alle 3 · maksa 1", "Vähintään 3 · maksuton"], "sweep", -1),
        cost: () => (d.sweep === 0 ? 1 : 0),
        warning: () =>
          d.sweep == null ? "Valitse kohteen merkintöjen määrä." : "",
        apply: () => {
          delete d.sweep;
        },
      },
    },
  };
}
