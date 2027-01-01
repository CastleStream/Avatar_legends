export function migrate(s, base) {
  if (s.title === "Kuun jääpuikko") s.title = base.title;
  if (Array.isArray(s.techniques)) {
    const ice = s.techniques.find(
      (x) => x.originalName === "Ice Spear" || x.name === "Ice Spear",
    );
    if (ice) {
      ice.originalName = "Ice Spear";
      if (ice.name === "Ice Spear") ice.name = base.techniques[0].name;
      s.techniques = s.techniques.filter(
        (x) =>
          x === ice ||
          (x.originalName !== "Ice Spear" && x.name !== "Ice Spear"),
      );
    }
  }
}
export function validateSave(s, { require, int, unique, text }) {
  require(
    !s.reward || (int(s.reward.left, 1, 2) && Number.isInteger(s.reward.total)),
  );
  for (const key of ["ice", "lured", "cross"]) {
    if (key in s.draft) require(int(s.draft[key], 0, 6));
  }
  require(!s.gift || int(s.gift, 1, s.track.maxRight));
  require(
    unique(s.connectionGifts.map((x) => x.level)) &&
      s.connectionGifts.every(
        (x) =>
          int(x.level, 1, s.track.maxRight) && text(x.name) && text(x.friend),
      ),
  );
  require(
    s.techniques.filter((x) => x.originalName === "Ice Spear").length === 1,
  );
}
export const steel = (s) =>
  s.conditions.filter((x) => x === "marked").length <
  Math.abs(s.track.position);
export const honed = (s) =>
  Math.max(
    0,
    Math.min(
      1 - s.track.position,
      s.conditions.filter((x) => x === "marked").length,
    ),
  );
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
  check,
  choice,
  change,
  show,
  field,
  input,
  sign,
  stats,
  cond,
  markedAt,
  dice,
  gain,
  marked,
  note,
  sides,
  session,
  fold,
  info,
  direction,
  shift,
  detail,
  descriptions,
}) {
  function gift() {
    return (
      h("Yhteys +" + s.gift) +
      field("Kumppani", "friend") +
      field("Lahjaliike", "gift") +
      b(
        "Kirjaa liike",
        () => {
          if (d.gift && d.friend)
            change(
              "Lahjaliike",
              () => {
                s.connectionGifts.push({
                  level: s.gift,
                  name: d.gift,
                  friend: d.friend,
                });
                s.custom.push({ name: d.gift, text: d.friend });
                delete s.gift;
                d.gift = d.friend = "";
              },
              false,
            );
        },
        "primary",
      )
    );
  }
  function restore() {
    return (
      h("Keskipiste lähestyi Yhteyttä") +
      ["Palauta yliviivatut tyhjiksi", "Pidä ennallaan"]
        .map((v, i) =>
          b(v, () =>
            change(
              v,
              () => {
                if (!i)
                  s.conditions = s.conditions.map((x) =>
                    x === "crossed" ? "clear" : x,
                  );
                delete s.restore;
              },
              false,
            ),
          ),
        )
        .join("")
    );
  }
  const steelText = () =>
    marked(s) +
    (marked(s) === 1 ? " tunnetila · " : " tunnetilaa · ") +
    sides[+(t.position > 0)] +
    " +" +
    Math.abs(t.position) +
    ". " +
    (steel(s)
      ? "Voit hyökätä ja väistää Keskittymisellä " + sign(stats()[1])
      : "Hyökkäys Intohimolla " + sign(stats()[3]));
  function mind() {
    show(
      () =>
        h("Teräsmieli") +
        p("Mind of Steel · " + steelText()) +
        note(
          "Käytössä, kun merkittyjä tunnetiloja on vähemmän kuin korkeampi periaatearvosi. Valitse Keskittyminen Taistelu-välilehdellä.",
        ) +
        fold(
          "Hiottu terä ja Etäisyys",
          h("Hiottu terä") +
            p(
              "Air-Cutting Edge · Keskittymisen lähtöarvossa +3 on jo koulutuksen bonus.",
            ) +
            h("Etäisyys · Disconnected") +
            p(
              "Lukon ylitys vie tasapainon. Keskipisteen uusi Yhteys-taso antaa kumppanin liikkeen kerran.",
            ) +
            "",
        ) +
        h("Karaistu · Honed") +
        p(
          "Poista enintään " +
            honed(s) +
            " merkittyä tunnetilaa. Valitse sitten yksi tyhjä tila yliviivattavaksi. Sitä ei voi merkitä ennen palautusta.",
        ) +
        cond()
          .map((v, i) => (markedAt(i) ? check("Poista " + v, "clear" + i) : ""))
          .join("") +
        h("Yliviivaa") +
        choice(
          cond(),
          "cross",
          -1,
          (i) =>
            s.conditions[i] === "crossed" || (markedAt(i) && !d["clear" + i]),
        ) +
        honedConfirm(),
    );
  }
  function honedConfirm() {
    const clear = cond()
      .map((_, i) => i)
      .filter((i) => markedAt(i) && d["clear" + i]);
    return (
      p(
        (clear.length
          ? "Poista · " + clear.map((i) => cond()[i]).join(", ") + ". "
          : "") +
          (d.cross != null
            ? "Yliviivaa · " + cond()[d.cross]
            : "Valitse yliviivattava tila."),
      ) +
      b(
        "Vahvista yliviivaus",
        () =>
          change("Karaistu", () => {
            clear.forEach((i) => {
              s.conditions[i] = "clear";
              delete d["clear" + i];
            });
            s.conditions[d.cross] = "crossed";
            delete d.cross;
          }),
        "primary",
        clear.length > honed(s) ||
          d.cross == null ||
          s.conditions[d.cross] === "crossed" ||
          (markedAt(d.cross) && !clear.includes(d.cross)),
      )
    );
  }
  const amends = () => show(rewards);
  function rewards() {
    const r = s.reward;
    function spend(name, fn) {
      change(
        name,
        () => {
          fn();
          if (!--r.left) delete s.reward;
        },
        true,
        r.left > 1 ? rewards : null,
      );
    }
    if (r)
      return (
        h("Hyvitys · " + r.total) +
        p("Valintoja jäljellä " + r.left) +
        (r.left === 2 && r.total >= 10 && t.maxRight < 3
          ? note(
              "Valitse kaksi palkintoa tai käytä molemmat valinnat yhden Yhteyden lukon avaamiseen.",
            )
          : "") +
        (r.total < 7
          ? field("Keneltä pyydät neuvoa?", "advisor") +
            p("Pelinjohtaja valitsee kaksi siirtoa.") +
            direction((n) => {
              if (d.advisor) spend("Neuvo · " + d.advisor, () => shift(n));
            })
          : b("Merkitse kasvu", () => spend("Kasvu", () => gain(s, 1))) +
            b("Siirry Yhteyttä kohti", () => spend("Yhteys", () => shift(1))) +
            cond()
              .map((x, i) =>
                markedAt(i)
                  ? b("Pura " + x, () =>
                      spend(x, () => (s.conditions[i] = "clear")),
                    )
                  : "",
              )
              .join("") +
            (r.left === 2 && t.maxRight < 3
              ? b(
                  "Avaa Yhteys +" +
                    (t.maxRight + 1) +
                    " · käytä molemmat valinnat",
                  () =>
                    change("Lukko avattu", () => {
                      t.maxRight++;
                      delete s.reward;
                    }),
                  "primary",
                )
              : ""))
      );
    const qs = [
      "Hyvititkö tekosi suoraan kärsineelle?",
      "Oletko keskipisteessäsi?",
      "Kiittikö joku sinua vilpittömästi tai antoiko anteeksi?",
    ];
    return (
      h("Hyvitys") +
      "Making Amends · kerran istunnossa" +
      (session()?.amends
        ? p("Käytetty tässä istunnossa")
        : p(
            "Rastita kyllä-vastaukset. Jokainen antaa +1 heittoon. Vahvistettu heitto käyttää tämän istunnon Hyvityksen myös hudilla.",
          ) +
          qs
            .map((q, i) =>
              check(q, "a" + i, i === 1 && t.position === t.center),
            )
            .join("") +
          dice(
            "Hyvitys",
            qs.filter(
              (q, i) => d["a" + i] ?? (i === 1 && t.position === t.center),
            ).length,
            0,
            (total) => {
              session().amends = true;
              s.reward = { total, left: total >= 7 && total < 10 ? 1 : 2 };
              qs.forEach((_, i) => delete d["a" + i]);
            },
            "",
            rewards,
            "Kyllä",
          )) +
      fold(
        "Aiemmat teot ja hyvitysyritykset",
        s.mistakes
          .map((v, i) =>
            box(
              input("Aiempi teko", s.mistakes, i, "area") +
                input(
                  "Kohtaamiset ja yritykset",
                  s.notes,
                  "mistake" + i,
                  "area",
                ),
            ),
          )
          .join(""),
        !!session()?.amends,
      )
    );
  }
  const costs = ["Haitattu", "Tavallinen", "Ryhmä"];
  return {
    quick: () =>
      b(
        "Teräsmieli<small>" +
          (steel(s) ? "Käytössä " + sign(stats()[1]) : "Ei käytössä") +
          "</small>",
        mind,
      ) +
      b(
        "Hyvitys<small>" +
          (s.reward
            ? "Kesken"
            : session()?.amends
              ? "Käytetty"
              : "Käytettävissä") +
          "</small>",
        amends,
      ),
    alerts: () =>
      (s.gift ? b("Kirjaa lahjaliike", () => show(gift)) : "") +
      (s.restore ? b("Palauta yliviivaukset", () => show(restore)) : ""),
    cards(own) {
      own("Teräsmieli", "Mind of Steel", steelText(), mind);
      own("Hyvitys", "Making Amends", "Kerran istunnossa", amends);
      own(
        "Karaistu",
        "Honed Disconnected Air-Cutting Edge Hiottu terä",
        "Pura enintään " + honed(s),
        mind,
      );
    },
    journal: () => b("Aiemmat teot ja hyvitykset", amends, "linkrow"),
    battle: () =>
      '<div class="with-info steel"><b>Teräsmieli</b> · ' +
      (steel(s) ? "käytössä" : "ei käytössä") +
      info("Teräsmielen ohje", () =>
        show(
          () =>
            h("Teräsmieli") +
            box(steelText()) +
            p(
              "Jos merkittyjä tunnetiloja on vähemmän kuin korkeampi periaatearvosi, voit valita Keskittymisen myös hyökkäykseen ja väistöön. Yliviivattuja tiloja ei lasketa.",
            ),
        ),
      ) +
      "</div>",
    approachStats(a) {
      return a !== "defend" && steel(s) ? [1] : [];
    },
    centerChanged(prior) {
      if (t.center > prior) {
        if (s.conditions.includes("crossed")) s.restore = true;
        if (
          t.center > 0 &&
          !s.connectionGifts.some((x) => x.level === t.center)
        )
          s.gift = t.center;
      }
    },
    centerBlocked: () => !!s.gift,
    followUp: () => (s.gift ? gift : s.restore ? restore : null),
    balanceHelp: () =>
      p(
        "Voit avata seuraavan lukon Hyvityksen tuloksella 10+. Avaaminen ei siirrä sinua.",
      ),
    growthHelp: " ja voit saada kasvua Hyvityksestä.",
    fatigueHelp: () =>
      h("Jääpuikkojen heitto") +
      costs
        .map((x, i) =>
          p(
            x +
              " · " +
              (i + 1) +
              " → " +
              (s.fatigue + i >= 5 ? "Ei tilaa" : s.fatigue + i + 1 + "/5"),
          ),
        )
        .join(""),
    trade: () =>
      check(
        "Siirry Hallintaan hinnan sijaan" +
          (t.position === -3 ? " · menetät tasapainosi" : ""),
        "trade",
      ),
    techniques: {
      "Ice Spear": {
        text: "Pysäytä vihollinen sitomalla hänet jäähän. Ryhmä maksaa vapautumisesta 6 rasitusta.",
        minCost: 1,
        price: "1–3 rasitusta",
        cost: () => (d.ice ?? 1) + 1,
        effect: () => costs[d.ice ?? 1] + " · Sidottu · ",
        fields: (extra) =>
          b(
            "<u>Sidottu (Trapped)</u>",
            () => detail(() => p(descriptions[1])),
            "plain",
          ) +
          h("Valitse kohde") +
          choice(
            costs.map((v, j) => v + " · " + (j + 1)),
            "ice",
            1,
            (j) => s.fatigue + extra + j + 1 > 5,
          ) +
          p("<em>Jääpuikko kiinnittää vartijan takin helman puusiltaan.</em>"),
      },
      Lure: {
        name: "Houkuttelu",
        text: "Houkuttele vihollinen myös oman kamppailun ulkopuolelta. Tarkista yritys vaihdon lopussa.",
        fields: () => field("Vihollinen", "foe"),
        warning: () => (!d.foe ? "Täytä nimet" : ""),
        apply(f) {
          f.lure = d.foe;
        },
      },
    },
    endRound(f) {
      return {
        fields: f.lure
          ? p(
              "Yrittikö " +
                esc(f.lure) +
                " aiheuttaa rasitusta, tunnetilan, siirron tai kielteisen tilan?",
            ) +
            choice(
              ["Kyllä · Etulyöntiasema", "Ei · viholliselle 2 rasitusta"],
              "lured",
              -1,
            )
          : "",
        message: f.lure && d.lured ? " · " + f.lure + " saa 2 rasitusta" : "",
        apply() {
          if (f.lure && !d.lured) s.status[5] = { from: s.round, end: s.round };
          delete d.lured;
        },
        blocked: !!f.lure && d.lured == null,
      };
    },
  };
}
