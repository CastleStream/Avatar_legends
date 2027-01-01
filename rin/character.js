const goals = [
  "Syökse vallasta · Depose",
  "Vangitse · Capture",
  "Paljasta · Expose",
  "Vie uskottavuus · Discredit",
  "Pidättele · Restrain",
  "Karkota · Exile",
];
export function validateSave(s, { require, int }) {
  require(
    int(s.adversary.goal, 0, goals.length - 1) &&
      ["green", "black"].includes(s.tea),
  );
  if (s.draft.newGoal != null)
    require(int(s.draft.newGoal, 0, goals.length - 1));
  for (const k of ["firstShift", "secondShift"])
    if (s.draft[k] != null) require(int(s.draft[k], 0, 1));
  if (s.fight?.bonus) require(s.fight.a === "attack" && s.fight.bonus === true);
}
export default function character({
  s,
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
  markedAt,
  marked,
  note,
  shift,
  check,
  sides,
  move,
}) {
  const enemy = () => s.adversary;
  const openEnemy = () => show(adversary);
  const title = () =>
    esc(enemy().name) +
    "<small>" +
    goals[enemy().goal].split(" · ")[0] +
    "</small>";
  function adversary() {
    return (
      h("Vihollinen · " + esc(enemy().name)) +
      note("Bringing Them Down") +
      box(esc(enemy().injustice) + p("<b>" + goals[enemy().goal] + "</b>")) +
      p(
        "Vetoa, Harhauta ja Ohjaa ja lohduta saavat −1 vihollista vastaan. Valitse liikkeessä kohteeksi vihollinen.",
      ) +
      p(
        "Taistelu-sivun kytkin tyhjentää rasituksen taistelun alussa, antaa Innostunut-tilan ja avaa heiton tunnetiloilla.",
      ) +
      (s.fight || s.duel
        ? note("Päätä vaihto ja taistelu ennen vihollisen vaihtoa.")
        : "") +
      b(
        "Tavoite täyttyi ja vihollinen voitettu",
        () => show(() => replace(true)),
        "wide selected",
        !!s.fight || !!s.duel,
      ) +
      b(
        "Vaihda vihollinen",
        () => show(() => replace(false)),
        "wide",
        !!s.fight || !!s.duel || !s.canSwitch,
      ) +
      note(
        "Voit vaihtaa vihollista merkittyäsi tunnetilan tai istunnon lopussa. Pelinjohtaja määrää silloin kaksi tasapainosiirtoa.",
      )
    );
  }
  function replace(won) {
    return (
      h(won ? "Voitto · yksi kehitysvalinta" : "Vaihda vihollinen") +
      p(
        "Nykyinen vihollinen on " +
          esc(enemy().name) +
          ". Kirjaa seuraava vastustaja ja valitse tavoite.",
      ) +
      field("Uusi vihollinen", "newEnemy") +
      field("Mitä vääryyttä hän edustaa?", "injustice") +
      choice(goals, "newGoal", -1) +
      (won
        ? ""
        : h("Pelinjohtajan siirrot") +
          p("Ensimmäinen") +
          choice(sides, "firstShift", -1) +
          p("Toinen") +
          choice(sides, "secondShift", -1)) +
      '<p role="alert" id="adversary-warning"></p>' +
      b(
        "Vahvista uusi vihollinen",
        () => {
          const name = d.newEnemy?.trim();
          if (
            !name ||
            name.toLowerCase() === enemy().name.toLowerCase() ||
            !d.injustice?.trim() ||
            d.newGoal == null ||
            (!won && (d.firstShift == null || d.secondShift == null))
          ) {
            document.getElementById("adversary-warning").textContent =
              "Anna eri nimi ja vääryys sekä tee kaikki valinnat.";
            return;
          }
          change(
            (won ? "Voitto · kehitysvalinta" : "Vihollisen vaihto") +
              " · " +
              enemy().name +
              " → " +
              name,
            () => {
              s.adversary = {
                name,
                injustice: d.injustice.trim(),
                goal: d.newGoal,
              };
              if (won) s.pending++;
              else {
                shift(d.firstShift ? 1 : -1);
                if (!s.loss) shift(d.secondShift ? 1 : -1);
              }
              s.canSwitch = false;
              for (const k of [
                "firstShift",
                "secondShift",
                "newEnemy",
                "injustice",
                "newGoal",
                "enemy",
              ])
                delete d[k];
              for (const i of [1, 5, 6]) delete d["rival" + i];
            },
            false,
          );
        },
        "primary",
      )
    );
  }
  function tea() {
    show(
      () =>
        h("Tee kertoo tilanteen") +
        p("Valinta muuttaa sivun sävyä. Pelin arvot säilyvät.") +
        [
          "Vihreä tee · pysy läsnä ja kuuntele",
          "Musta tee · keskity vain taisteluun",
        ]
          .map((label, i) => {
            const key = i ? "black" : "green";
            return b(
              label,
              () => change(label, () => (s.tea = key), false),
              "wide " + (s.tea === key ? "selected" : ""),
              s.tea === key,
            );
          })
          .join("") +
        note(
          "Jokaisella teellä on oma lämpönsä. Niin on jokaisella taistelullakin.",
        ),
    );
  }
  function duel() {
    if (s.duel)
      return box(
        "<b>Taistelen vihollistani vastaan · " +
          esc(enemy().name) +
          "</b>" +
          note(
            "Alkurasitus poistettu ja Innostunut annettu. Pidä valinta päällä vaihtojen välillä.",
          ) +
          b(
            "Päätä taistelu vihollista vastaan",
            () =>
              change("Taistelu päättyi", () => {
                s.duel = false;
                delete d.enemy;
              }),
            "wide",
          ),
      );
    return b(
      "Taistelen vihollistani vastaan<small>" +
        esc(enemy().name) +
        " · aloita taistelu</small>",
      () => {
        show(
          () =>
            h("Taistelu · " + esc(enemy().name)) +
            p(
              "Poista kaikki rasitus ja merkitse Innostunut. Tee tämä kerran taistelun alussa.",
            ) +
            b(
              "Aloita taistelu · rasitus " + s.fatigue + " → 0",
              () =>
                change("Taistelu · " + enemy().name, () => {
                  s.duel = true;
                  s.fatigue = 0;
                  s.status[6] = { from: s.round };
                  d.enemy = enemy().name;
                }),
              "primary",
            ),
        );
      },
      "wide",
    );
  }
  const bonus = (i) => (i === 4 && markedAt(1) ? 1 : 0);
  function adjustment(i, alt) {
    if (i === 2 && !alt)
      return {
        stat: d.wall ? 3 : 1,
        apply: () => {
          delete d.wall;
        },
        fields:
          check(
            "Walls Can’t Hold Me · murtaudun esteen läpi Intohimolla",
            "wall",
          ) +
          (d.wall
            ? note(
                "Käytä vaaralliseen läpimurtoon Intohimoa Keskittymisen sijaan.",
              )
            : ""),
      };
    if ([1, 5, 6].includes(i)) {
      const key = "rival" + i;
      return {
        bonus: d[key] ? -1 : 0,
        apply: () => {
          delete d[key];
        },
        fields: check("Kohde on " + enemy().name + " · −1", key),
      };
    }
    if (i === 4 && bonus(i))
      return {
        bonus: 1,
        fields: box("Fueled by Anger · Vihainen antaa Pelotteluun +1."),
      };
  }
  function anger(f) {
    if (f.a !== "attack") return "";
    if (f.bonus)
      return box(
        "Fueled by Anger · Lisävalinta sisältyy jäljellä olevaan määrään.",
      );
    if (s.conditions[1] !== "clear")
      return note(
        "Vihainen on jo merkitty. Et voi merkitä sitä uudelleen lisätekniikkaa varten.",
      );
    return b(
      "Merkitse Vihainen · +1 tekniikka<small>Fueled by Anger · perus- tai hallittu myös hudilla</small>",
      () => {
        change("Fueled by Anger", () => {
          s.conditions[1] = "marked";
          f.bonus = true;
        });
      },
      "wide selected",
    );
  }
  return {
    theme: () => s.tea,
    quick: () =>
      b(title(), openEnemy) +
      b(
        (s.tea === "green" ? "Vihreä" : "Musta") +
          " tee<small>Vaihda teetä</small>",
        tea,
      ),
    game: () =>
      b("Murtaudu esteen läpi · Intohimo " + sign(stats()[3]), wall, "wide"),
    journal: () =>
      b("Vihollinen ja tavoite · " + esc(enemy().name), openEnemy, "linkrow"),
    alerts: () =>
      s.canSwitch && !s.duel && !s.fight
        ? b("Voit vaihtaa vihollista", openEnemy, "wide")
        : "",
    afterChange(before) {
      if (
        s.conditions.some(
          (v, i) => v === "marked" && before.conditions[i] !== "marked",
        ) ||
        (s.sessions.at(-1)?.closed && !before.sessions.at(-1)?.closed)
      )
        s.canSwitch = true;
      if (
        s.sessions.length > before.sessions.length &&
        before.sessions.at(-1)?.closed
      )
        s.canSwitch = false;
    },
    cards(own) {
      own(
        "Murtaudu esteen läpi",
        "Walls Can’t Hold Me",
        "Luota taitoihisi · Intohimo " + sign(stats()[3]),
        wall,
      );
      own(
        "Vihan voimalla",
        "Fueled by Anger",
        "Etene ja hyökkää · ylimääräinen tekniikka",
        () =>
          show(
            () =>
              h("Fueled by Anger") +
              p(
                "Merkitse hyökkäysheiton jälkeen Vihainen, niin saat ylimääräisen perus- tai hallitun tekniikan myös hudilla. Vihainen antaa Pelotteluun +1.",
              ),
          ),
      );
      own(
        "Vihollinen",
        "Bringing Them Down",
        enemy().name + " · " + goals[enemy().goal],
        openEnemy,
      );
    },
    moveBonus: bonus,
    moveAdjustment: adjustment,
    battle: () =>
      duel() +
      note(
        (s.fatigue <= 2
          ? "Overpoweriin on tilaa."
          : "Overpoweriin puuttuu " + (s.fatigue - 2) + " rasitustilaa.") +
          " Hyökätessä voit merkitä Vihaisen lisätekniikkaan myös hudilla.",
      ),
    approachChoices: () =>
      s.duel ? [{ label: "Tunnetilat", value: marked(s), cost: 1 }] : [],
    fightActions: anger,
    techniques: {
      Charge: {
        apply(f) {
          f.charge = true;
        },
      },
      Overpower: { hint: " · vain lähitaistelussa" },
    },
    endRound(f) {
      if (f.charge)
        return {
          fields: box("Charge · saat Etulyöntiaseman seuraavaan vaihtoon."),
          apply() {
            s.status[5] = { from: s.round, end: s.round };
          },
        };
    },
  };
  function wall() {
    d.wall = true;
    move(2);
  }
}
