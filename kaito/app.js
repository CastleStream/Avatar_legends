import { neri as N, id, openDB, write, validate } from "./store.js";
import { mod, clamp, marked, steel, honed, gain, blocked } from "./rules.js";
const $ = (q) => document.querySelector(q),
  dlg = $("dialog"),
  clone = structuredClone;
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const sign = (x) => (x > 0 ? "+" + x : String(x)),
  names = ["Luovuus", "Keskittyminen", "Harmonia", "Intohimo"],
  tabs = ["Peli", "Liikkeet", "Taistelu", "Päiväkirja"];
const sides = N ? ["Hallinta", "Yhteys"] : ["Uskollisuus", "Itseluottamus"];
const approaches = {
  defend: "Puolusta ja liiku",
  attack: "Etene ja hyökkää",
  evade: "Väistä ja tarkkaile",
};
const levels = {
  learned: "Opittu",
  practiced: "Harjoiteltu",
  mastered: "Hallittu",
};
let rec,
  s,
  t,
  d,
  tab = 0,
  scrolls = [0, 0, 0, 0],
  panel = null,
  offline = false,
  waiting,
  busy = false,
  error = "",
  timer,
  stack = [],
  handlers = new Map(),
  seq = 0;
const stats = () => Object.values(s.stats),
  session = () => s.sessions.at(-1),
  closed = () => session()?.closed;
function bind(fn) {
  handlers.set(++seq, fn);
  return seq;
}
const b = (label, fn, cls = "", disabled = false, aria = "") =>
  '<button class="' +
  cls +
  '" data-b="' +
  bind(fn) +
  '" ' +
  (disabled ? "disabled" : "") +
  (aria ? ' aria-label="' + esc(aria) + '"' : "") +
  ">" +
  label +
  "</button>";
const row = (...a) => '<div class="row">' + a.join("") + "</div>",
  box = (x) => "<section>" + x + "</section>",
  h = (x) => "<h2>" + x + "</h2>",
  p = (x) => "<p>" + x + "</p>";
// Group typing in one field into one undo step, while saving every input.
function checkpoint() {
  rec.past.push(clone(s));
  if (rec.past.length > 30) rec.past.shift();
}
function input(label, obj, k, type = "text", cb, placeholder = "") {
  const val = esc(obj[k]);
  const attr =
    ' data-i="' +
    bind((e) => {
      if (!e.dataset.edited && (obj !== d || /^j[0-4]$/.test(k))) {
        checkpoint();
        e.dataset.edited = "yes";
        $("aside").innerHTML = "";
      }
      if (type === "number") {
        if (e.value === "" && obj !== d) return;
        const v = Number(e.value);
        if (
          !Number.isInteger(v) ||
          Math.abs(v) > 9999 ||
          (["age", "waterStepsRecord", "against"].includes(k) &&
            (v < 0 || v > 999))
        ) {
          e.setCustomValidity("Tarkista kokonaisluku");
          e.reportValidity();
          return;
        }
        e.setCustomValidity("");
        if (e.value === "") delete obj[k];
        else obj[k] = v;
      } else obj[k] = e.value;
      save();
      cb?.(e);
    }) +
    '" placeholder="' +
    esc(placeholder) +
    '"';
  return (
    "<label>" +
    esc(label) +
    (type === "area"
      ? "<textarea" + attr + ">" + val + "</textarea>"
      : '<input type="' + type + '" value="' + val + '"' + attr + ">") +
    "</label>"
  );
}
const field = (label, key, type, cb) => input(label, d, key, type, cb);
function choice(labels, key, def = 0, disabled = () => false) {
  return (
    '<div class="wrap">' +
    labels
      .map((v, i) =>
        b(
          v,
          () => {
            d[key] = i;
            save();
            refresh();
          },
          (d[key] ?? def) === i ? "on" : "",
          disabled(i),
        ),
      )
      .join("") +
    "</div>"
  );
}
function check(label, key, def = false) {
  return b(
    ((d[key] ?? def) ? "☑ " : "☐ ") + esc(label),
    () => {
      d[key] = !(d[key] ?? def);
      save();
      refresh();
    },
    "wide " + ((d[key] ?? def) ? "selected" : ""),
  );
}
function sync() {
  s = rec.s;
  t = s.track;
  d = s.draft;
}
function pruneHandlers() {
  const retained = new Set(
    [...document.querySelectorAll("[data-b],[data-i]")].map((el) =>
      Number(el.dataset.b || el.dataset.i),
    ),
  );
  for (const key of handlers.keys())
    if (!retained.has(key)) handlers.delete(key);
}
const icons = {
  Peli: "M2 7q5-4 10 0t10 0M2 12q5-4 10 0t10 0M2 17q5-4 10 0t10 0",
  Liikkeet: "M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2",
  Taistelu:
    "M3 3l4 1 13 14-2 2L4 7zM14 20l6-6M19 19l3 3M3 21l6-6M4 14l6 6M15 9l5-5 1-1-1 4-4 4",
  Päiväkirja: "M5 20V5q0-2 2-2h12v15H7a2 2 0 0 0 0 4h12M9 3v15M13 8h3",
  Ohje: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M12 16v-5h-1M12 7h.01",
  Valikko: "M3 6h18M3 12h18M3 18h18",
  Roolipeli:
    "M4 4h16q2 0 2 2v10q0 2-2 2H10l-6 4v-4q-2 0-2-2V6q0-2 2-2M7 10h3l-2 4M14 10h3l-2 4",
  Muokkaa: "M4 16L17 3l4 4-13 13-5 1zM14 6l4 4",
};
function icon(key) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    icons[key] +
    '"/></svg>'
  );
}
const note = (text) => '<p class="note">' + text + "</p>";
const fold = (label, content, open = false) =>
  '<details class="fold"' +
  (open ? " open" : "") +
  "><summary>" +
  label +
  "</summary>" +
  content +
  "</details>";
const info = (name, fn) => b(icon("Ohje"), fn, "plain info", false, name);
const titleRow = (title, action = "") =>
  row('<h1 class="page-title">' + title + "</h1>", action);
function contextualHelp() {
  const steps = [
    [
      [
        "Heitto vai muokkaus?",
        "Napauta ominaisuutta nähdäksesi siihen liittyvät liikkeet ja heiton. Kynällä muokkaat kaikkia neljää arvoa.",
      ],
      [
        "Kirjaa muutos",
        "Plus, miinus, tasapainon nuolet ja tunnetilat muuttavat peliä heti. Laskurin nimi avaa vain ohjeen. Peru virhe valitsemalla Kumoa.",
      ],
      [
        "Hahmon omat keinot",
        N
          ? "Teräsmieli kertoo, milloin voit käyttää Keskittymistä. Hyvityksen käyttökerta kuluu vasta, kun vahvistat heiton."
          : "Nuki auttaa vaihtaa heiton ominaisuuden yhdellä rasituksella. Suunnitelma säilyttää pisteet, kunnes päätät sen.",
      ],
      [
        "Eläydy",
        "Roolipeli avaa hahmon repliikit ja eleet. Napauta lausetta merkitäksesi sen sanotuksi.",
      ],
    ],
    [
      [
        "Etsi tekemisellä",
        "Kokeile hakusanoja ”auta”, ”huijaa” tai ”otan riskin”. Voit käyttää myös sääntökirjan englanninkielistä nimeä.",
      ],
      [
        "Avaa kortti",
        "Kortin lukeminen ei maksa mitään. Valitse heitto vasta kun päätät toimia. Tilannekohtaisen bonuksen tai haitan voi lisätä ennen heittoa.",
      ],
      [
        "Kiinnitä suosikki",
        "Tähti siirtää liikkeen listan alkuun. Toinen napautus palauttaa sen omaan ryhmäänsä.",
      ],
      [
        "Käytä tekniikkaa",
        "Aloita Taistelu-välilehdeltä. Siellä heität lähestymistavalle kerran ja valitset sen jälkeen tekniikan.",
      ],
    ],
    [
      [
        "1. Kerro, mitä aiot tehdä",
        "Valitse lähestymistavan alta ominaisuus. Se avaa heittoikkunan. Vastustajan nimi on vapaaehtoinen.",
      ],
      [
        "2. Heitä kerran",
        "Heitä sovelluksessa tai syötä kahden oman nopan summa ilman bonuksia. Sovellus lisää valitun ominaisuuden. Väistö palauttaa yhden rasituksen.",
      ],
      [
        "3. Valitse tekniikat",
        "6 tai alle · Siirry keskipisteestä ulospäin saadaksesi yhden perustekniikan.\n7–9 · Yksi perus- tai hallittu tekniikka.\n10+ · Kaksi eri perus- tai hallittua, yksi harjoiteltu tai yksi opittu. Opittu maksaa yhden ylimääräisen rasituksen.",
      ],
      [
        "4. Päätä vaihto",
        "Vahvista tekniikka ilman uutta heittoa. Kirjaa muiden hahmojen seuraukset pöydässä. Kun kaikki ovat toimineet, tarkista tilat ja vahvista vaihdon loppu.",
      ],
    ],
    [
      [
        "Aloita kirjoittamalla",
        "Ensimmäinen pelikirjaus aloittaa istunnon. Teksti tallentuu kirjoittaessa. Voit sulkea sovelluksen kesken pelin.",
      ],
      [
        "Päätä vasta pelin lopuksi",
        "Päätä istunto avaa yhteenvedon. Jokainen kyllä-vastaus antaa yhden kasvun vasta vahvistuksessa. Älä lisää kasvua käsin uudelleen.",
      ],
      [
        "Säilytä peli",
        "Vie varmuuskopio istunnon jälkeen. Avaa seuraavalla kerralla sama selain tai sama kuvake. Uusi istunto säilyttää rasituksen ja keskeneräisen vaihdon.",
      ],
    ],
  ][tab];
  show(
    () =>
      h(tabs[tab] + " · ohje") +
      steps
        .map(([heading, body]) => "<h3>" + heading + "</h3>" + p(body))
        .join("") +
      fold("Tallennus ja offline-peli", storageHelp()),
  );
}
function storageHelp() {
  return (
    p(
      offline
        ? "✓ Valmis offline-peliin"
        : "Offline-sisältöä ei ole vielä vahvistettu.",
    ) +
    p(
      "Lisää sivu selaimesta aloitusnäyttöön ja avaa kuvake kerran verkossa. Tiedot ovat paikallisia. Toinen selain, kuvake tai laite voi käyttää eri tallennusta.",
    ) +
    p(
      "Tietojen tyhjennys voi poistaa pelin. Vie JSON-varmuuskopio valikosta ennen laitevaihtoa. Aloituslinkki ei sisällä tallennetta.",
    )
  );
}
function balanceHelp() {
  show(
    () =>
      h("Tasapaino") +
      box(
        "Nyt · " +
          sides[0] +
          " " +
          sign(-t.position) +
          " / " +
          sides[1] +
          " " +
          sign(t.position),
      ) +
      p(
        "Rengas näyttää nykyisen sijaintisi. Nuoli siirtää sinua heti yhden askeleen kohti sen puolen periaatetta. Toinen arvo pienenee samalla.",
      ) +
      p(
        "Kaksi viivaa merkitsee keskipistettä, johon palaat toipuessasi. Napauta Keskipiste-kohtaa vain, kun sääntö siirtää itse keskipistettä.",
      ) +
      p(
        "Jos siirryt asteikon ulkopuolelle" +
          (N ? " tai lukittuun kohtaan" : "") +
          ", menetät tasapainosi. Ratkaise seuraukset taistelussa vaihdon lopussa.",
      ) +
      (N
        ? p(
            "Voit avata seuraavan lukon Hyvityksen tuloksella 10+. Avaaminen ei siirrä sinua.",
          )
        : ""),
  );
}

function status() {
  if (handlers.size > 400) queueMicrotask(pruneHandlers);
  const header = $("header");
  if (!header.children.length)
    header.innerHTML =
      '<span class="save" role="status"></span>' +
      b(
        icon("Roolipeli") + "Roolipeli",
        roleplay,
        "plain tool",
        false,
        "Roolipeli ja lausahdukset",
      ) +
      b(icon("Ohje") + "Ohje", contextualHelp, "plain tool", false, "Ohje") +
      b(icon("Valikko") + "Valikko", menu, "plain tool");
  header.firstElementChild.innerHTML = error
    ? b("Tallennus epäonnistui", failure, "plain")
    : busy
      ? "Tallennetaan…"
      : "✓ Tallennettu laitteelle";
}
async function save() {
  s.revision++;
  s.savedAt = new Date().toISOString();
  if (busy) return;
  busy = true;
  error = "";
  status();
  try {
    let rev;
    do {
      rev = s.revision;
      await write(clone(rec));
    } while (rev !== s.revision);
  } catch (e) {
    error = String(e);
    failure();
  }
  busy = false;
  status();
  const notice = $(".update");
  if (notice) notice.disabled = !!error;
}
function failure() {
  show(
    () =>
      h("Tallennus epäonnistui") +
      p(esc(error)) +
      b("Yritä uudelleen", () => {
        hide();
        save();
      }) +
      b("Vie kopio", download),
  );
}
function toast(text) {
  clearTimeout(timer);
  $("aside").innerHTML =
    esc(text) + " " + b("Kumoa", undo, "plain", !rec.past.length);
  timer = setTimeout(() => ($("aside").innerHTML = ""), 4000);
}
function start() {
  s.sessions.push({
    id: s.sessions.length + 1,
    date: new Date().toLocaleDateString("fi"),
    answers: [],
    earned: 0,
  });
}
function change(msg, fn, play = true, next) {
  if (play && closed()) {
    show(summary);
    return;
  }
  checkpoint();
  if (play && !session()) start();
  const before = s.growth + 4 * s.pending;
  fn();
  if (play)
    session().earned = Math.max(
      0,
      session().earned + s.growth + 4 * s.pending - before,
    );

  s.log.unshift(new Date().toLocaleString("fi") + " · " + msg);
  if (msg === "Istunto päätetty") {
    rec.ends.unshift(clone(s));
    rec.ends.length = Math.min(5, rec.ends.length);
  }
  save();
  if (!next && !s.gift && !s.restore && !(s.loss && !s.fight)) hide();
  draw();
  if (!s.fight || msg !== s.fight.roll.line) toast(msg);
  if (s.loss && !s.fight) show(loss);
  else if (s.gift) show(gift);
  else if (s.restore) show(restore);
  else if (next) show(next);
}
function undo() {
  if (!rec.past.length) return;
  const rev = s.revision;
  rec.s = rec.past.pop();
  sync();
  s.revision = rev;
  save();
  hide();
  draw();
  $("aside").innerHTML = "";
}
function show(fn) {
  $("aside").innerHTML = "";
  if (!dlg.open) {
    history.pushState({ sheet: true }, "");
    dlg.showModal();
  }
  panel = fn;
  refresh();
  dlg.scrollTop = 0;
}
function refresh() {
  if (!panel) {
    draw();
    return;
  }
  dlg.innerHTML =
    row(
      stack.length ? b("‹ Takaisin", back, "plain") : icon(tabs[tab]),
      "<b>" + esc(s.name) + "</b>",
      b("Sulje ×", hide, "plain", false, "Sulje"),
    ) + panel();
}
function hide() {
  if (dlg.open) {
    dlg.close();
    dlg.replaceChildren();
    if (history.state?.sheet) history.back();
  }
  panel = null;
  stack = [];
  draw();
}
function back() {
  if (stack.length) show(stack.pop());
  else hide();
}
function detail(fn) {
  stack.push(panel);
  show(fn);
}
onpopstate = () => {
  if (dlg.open) {
    dlg.close();
    dlg.replaceChildren();
    panel = null;
    stack = [];
    draw();
  }
};
dlg.oncancel = (e) => {
  e.preventDefault();
  back();
};
document.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (
    !btn ||
    btn.disabled ||
    !btn.isConnected ||
    dlg.open !== dlg.contains(btn)
  )
    return;
  handlers.get(+btn.dataset.b)?.();
});
document.oninput = (e) => handlers.get(+e.target.dataset.i)?.(e.target);
function go(i) {
  if (dlg.open) hide();
  if (tab === i) {
    scrollTo(0, 0);
    return;
  }
  scrolls[tab] = scrollY;
  tab = i;
  draw();
  scrollTo(0, scrolls[i]);
}
function draw() {
  if (!dlg.open) {
    pruneHandlers();
    $("aside").innerHTML = "";
  }
  status();
  $("nav").innerHTML = tabs
    .map((x, i) =>
      b(icon(x) + x, () => go(i), tab === i ? "active" : "", false, x),
    )
    .join("");
  $("nav").children[tab].setAttribute("aria-current", "page");
  $("main").innerHTML =
    (waiting
      ? b("Uusi versio saatavilla", update, "wide update", busy || !!error)
      : "") +
    (closed() ? summary() : "") +
    [game, moves, battle, journal][tab]();
}
const url = location.origin + location.pathname.replace(/index[.]html$/, "");
function download() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file());
  a.download = file().name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function file() {
  return new File(
    [JSON.stringify(s, null, 2)],
    id + "-" + new Date().toISOString().slice(0, 10) + ".json",
    { type: "application/json" },
  );
}
const backup = () =>
  b("Vie varmuuskopio", download, "primary") +
  (navigator.canShare?.({ files: [file()] })
    ? b("Jaa tiedosto", () =>
        navigator.share({ files: [file()] }).catch(() => {}),
      )
    : "");
function menu() {
  show(
    () =>
      h("Valikko") +
      (rec.past.length
        ? b("Kumoa viimeisin muutos", undo, "wide selected")
        : "") +
      "<h3>Hahmolomake</h3>" +
      b("Muokkaa arvoja", edit, "linkrow") +
      b("Tausta ja varusteet", profile, "linkrow") +
      settingsButton() +
      "<h3>Jakaminen</h3>" +
      note("Linkki avaa hahmon alkutiedoilla uudella laitteella.") +
      b("Jaa aloituslinkki", () => {
        show(
          () =>
            h("Jaa aloituslinkki") +
            p("Vain julkiset alkutiedot. Ei tallennetta.") +
            '<p role="status" id="copyStatus"></p><input aria-label="Aloituslinkki" readonly value="' +
            esc(url) +
            '">' +
            b("Kopioi linkki", async () => {
              dlg.querySelector("input").select();
              try {
                await navigator.clipboard.writeText(url);
                $("#copyStatus").textContent = "Linkki kopioitu.";
              } catch {
                $("#copyStatus").textContent =
                  "Kopioi valittu osoite selaimen valikosta.";
              }
            }),
        );
        navigator.share?.({ url }).catch(() => {});
      }) +
      "<h3>Varmuuskopiot</h3>" +
      note(
        "Vie koko pelisi tiedostoon. Tuonnissa voit tarkistaa tiedot ennen korvaamista.",
      ) +
      backup() +
      '<label class="filepick">Tuo varmuuskopio<input type=file accept=".json" data-i="' +
      bind(async (e) => {
        try {
          preview(validate(JSON.parse(await e.files[0].text())));
        } catch {
          show(
            () =>
              h("Tiedosto ei kelpaa") + p("Tarkista hahmo, tiedot ja versio."),
          );
        }
      }) +
      '"></label>' +
      (rec.ends.length || rec.restore
        ? fold(
            "Palauta aiempi tallenne",
            rec.ends
              .map((x) =>
                b("Palauta istunto " + x.sessions.length, () => preview(x)),
              )
              .join("") +
              (rec.restore
                ? b("Palauta tuontia edeltävä tila", () => preview(rec.restore))
                : "") +
              "",
          )
        : "") +
      fold("Tallennus ja offline-peli", storageHelp()),
  );
}
function settingsButton() {
  return b(
    "Tunnetilat · " + (s.book ? "Peruskirja" : "Hahmolomake"),
    () =>
      show(
        () =>
          h("Vaihda tunnetilaprofiili") +
          p(
            "Hölmö ↔ Epävarma, Epävarma ↔ Huolestunut. Haitat ja merkinnät säilyvät.",
          ) +
          b("Vahvista · " + (s.book ? "Hahmolomake" : "Peruskirja"), () =>
            change("Profiili vaihdettu", () => (s.book = !s.book), false),
          ),
      ),
    "linkrow",
  );
}
function preview(x) {
  show(
    () =>
      h("Palauta " + esc(x.name)) +
      p(
        esc(x.savedAt) +
          " · Istunto " +
          x.sessions.length +
          " · Rasitus " +
          s.fatigue +
          " → " +
          x.fatigue +
          " · Kasvu " +
          s.growth +
          " → " +
          x.growth,
      ) +
      b(
        "Korvaa nykyinen tallenne",
        () => {
          rec.restore = clone(s);
          rec.past.push(clone(s));
          rec.s = clone(x);
          rec.s.revision = s.revision;
          sync();
          save();
          hide();
          draw();
        },
        "primary",
      ),
  );
}
function profile() {
  show(
    () =>
      h("Tausta ja sidokset") +
      Object.entries({
        name: "Nimi",
        title: "Kutsumanimi",
        age: "Ikä",
        home: "Koti",
        training: "Koulutus",
        style: "Tyyli",
        story: "Tausta",
        ...(!N
          ? {
              teacher: "Opettaja",
              companion: "Kumppani",
              motto: "Motto",
              waterStepsRecord: "Vesiaskelennätys",
              background: "Lähtökohdat",
            }
          : {}),
      })
        .map(([k, v]) =>
          input(v, s, k, typeof s[k] === "number" ? "number" : "area"),
        )
        .join("") +
      s.prompts
        .slice(0, 2)
        .map((q, i) => input(q, s.notes, "bond" + i, "area"))
        .join("") +
      input("Varusteet", s.notes, "gear", "area"),
  );
}
function edit() {
  const temp = { ...s.stats };
  function form() {
    return (
      h("Muokkaa arvoja") +
      Object.keys(temp)
        .map((k, i) =>
          row(
            "<b>" + names[i] + "</b>",
            b("−", () => {
              temp[k]--;
              refresh();
            }),
            '<input aria-label="' +
              names[i] +
              '" type=number value="' +
              temp[k] +
              '" data-i="' +
              bind((e) => {
                temp[k] = Number(e.value);
                $("#preview").innerHTML = diff();
              }) +
              '">',
            b("+", () => {
              temp[k]++;
              refresh();
            }),
          ),
        )
        .join("") +
      "<section id=preview>" +
      diff() +
      "</section>" +
      b(
        "Tallenna",
        () => {
          if (
            Object.values(temp).every(
              (x) => Number.isInteger(x) && Math.abs(x) <= 99,
            )
          )
            change("Arvot päivitetty", () => (s.stats = temp), false);
          else $("#preview").textContent = "Anna kokonaisluvut −99…99";
        },
        "primary",
      ) +
      b("Peruuta", hide)
    );
  }
  function diff() {
    return Object.keys(temp)
      .map((k, i) => names[i] + " " + sign(s.stats[k]) + " → " + sign(temp[k]))
      .join("<br>");
  }
  show(form);
}
const cond = () => [
  "Pelokas",
  "Vihainen",
  "Syyllinen",
  ...(s.book ? ["Epävarma", "Huolestunut"] : ["Hölmö", "Epävarma"]),
];
const pair = [
  [4, 9],
  [0, 6],
  [3, 10],
  [1, 11],
  [5, 2],
];
const markedAt = (i) => s.conditions[i] === "marked";
const hint = (i) => "−2 · " + pair[i].map((j) => basic[j][0]).join(", ");
function conditions() {
  show(
    () =>
      h("Tunnetilat") +
      p(
        "Napauta tunnetilaa pelinäkymässä merkitäksesi sen. Toinen napautus poistaa merkinnän. Haitta lasketaan automaattisesti alla mainittuihin liikkeisiin.",
      ) +
      cond()
        .map((c, i) =>
          box(
            "<b>" +
              c +
              "</b> " +
              hint(i) +
              p(
                [
                  "Pakene vaaraa.",
                  "Riko jotain tärkeää tai pura kiukku ystävään.",
                  "Tee henkilökohtainen uhraus.",
                  "Toimi uhkarohkeasti kysymättä muilta.",
                  s.book
                    ? "Kysy opettajalta neuvoa."
                    : "Tarjoa apua osaavalle.",
                ][i],
              ),
          ),
        )
        .join("") +
      b("Valitse pakotettu tunnetila", forced),
  );
}
function forcePanel() {
  return (
    h("Pakotettu tunnetila") +
    (s.conditions.includes("clear")
      ? cond()
          .map((v, i) =>
            b(
              v,
              () => change(v, () => (s.conditions[i] = "marked")),
              "",
              s.conditions[i] !== "clear",
            ),
          )
          .join("")
      : p("Menetät toimintakykysi. Sovi seurauksesta pelinjohtajan kanssa."))
  );
}
function forced() {
  show(forcePanel);
}
function meter(f) {
  const v = f ? s.fatigue : s.growth,
    max = f ? 5 : 4,
    label = f ? "Rasitus" : "Kasvu";
  function step(n) {
    if (v + n > max) return forced();
    change(label + " " + sign(n) + " · käsin", () =>
      f ? (s.fatigue += n) : gain(s, n),
    );
  }
  return row(
    b(
      label + " ⓘ",
      () => guide(f),
      "plain",
      false,
      "Mitä " + label.toLowerCase() + " tarkoittaa?",
    ),
    "<small>" + v + "/" + max + "</small>",
    b("−", () => step(-1), "circle", !v, label + " −"),
    bars(v, max),
    b("+", () => step(1), "circle", false, label + " +"),
  );
}
function bars(v, n) {
  return (
    '<div class="bars">' +
    Array.from(
      { length: n },
      (_, i) => '<i class="' + (i < v ? "filled" : "") + '"></i>',
    ).join("") +
    "</div>"
  );
}
function guide(f) {
  show(() =>
    f
      ? h("Rasitus (Fatigue) · " + s.fatigue + "/5") +
        bars(s.fatigue, 5) +
        p(
          s.fatigue ? "Rasitus kertoo, kuinka väsynyt olet." : "Olet levännyt.",
        ) +
        box(
          "<b>Vielä " +
            (5 - s.fatigue) +
            " ruutua vapaana</b>" +
            (N
              ? h("Jääpuikkojen heitto") +
                costs
                  .map((x, i) =>
                    p(
                      x +
                        " · " +
                        (i + 1) +
                        " → " +
                        (s.fatigue + i >= 5
                          ? "Ei tilaa"
                          : s.fatigue + i + 1 + "/5"),
                    ),
                  )
                  .join("")
              : ""),
        ) +
        p(
          "Täydelläkin mittarilla voit toimia maksutta. Pakotettu ylitys vaatii tunnetilan.",
        ) +
        p(
          "Lepo ja toverin apu palauttavat. Väistä ja tarkkaile poistaa yhden rasituksen.",
        ) +
        b("Pakotettu rasitus +1", () =>
          s.fatigue === 5
            ? forced()
            : change("Pakotettu rasitus", () => s.fatigue++),
        )
      : h("Kasvu (Growth) · " + s.growth + "/4") +
        bars(s.growth, 4) +
        box(
          "Vielä " + (4 - s.growth) + " kasvupistettä seuraavaan valintaan.",
        ) +
        p(
          "Saat yhden kasvun jokaisesta istunnon lopun kyllä-vastauksesta" +
            (N ? " ja voit saada kasvua Hyvityksestä." : "."),
        ) +
        p(
          "Neljällä voit oppia liikkeen, siirtää keskipistettä tai nostaa ominaisuutta, esimerkiksi Intohimo " +
            sign(stats()[3]) +
            " → " +
            sign(stats()[3] + 1) +
            ". Valitset itse. Ylijäämä säilyy.",
        ),
  );
}
function shift(n) {
  if (t.position + n > t.maxRight || t.position + n < -3) s.loss = n;
  else t.position += n;
}
function center(n) {
  const prior = t.center;
  t.center = clamp(t.center + n, -3, t.maxRight);
  if (N && t.center > prior) {
    if (s.conditions.includes("crossed")) s.restore = true;
    if (t.center > 0 && !s.connectionGifts.some((x) => x.level === t.center))
      s.gift = t.center;
  }
}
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
function loss() {
  return (
    h("Menetät tasapainosi") +
    p(
      "Raja tai lukko · " +
        sides[+(s.loss > 0)] +
        ". Ratkaise vaihdon jälkeen.",
    ) +
    choice(
      [
        "Antaudun",
        "Menetän malttini tuhoisasti",
        "Teen äärimmäisen teon ja pakenen",
      ],
      "loss",
    ) +
    (Math.abs(t.center + s.loss) > 3
      ? p(
          "Keskipiste ylittäisi rajan. Sovi hahmon jatkosta pelinjohtajan kanssa.",
        )
      : "") +
    b(
      "Vahvista toipuminen",
      () =>
        change(
          "Toipuminen · " +
            ["Antautuminen", "Maltin menetys", "Pako"][d.loss || 0],
          () => {
            center(s.loss);
            t.position = t.center;
            s.conditions = s.conditions.map((x) =>
              x === "marked" ? "clear" : x,
            );
            s.fatigue = 0;
            delete s.loss;
          },
        ),
      "primary",
      !!s.fight,
    )
  );
}
function centerButtons(dev = false) {
  return row(
    ...sides.map((v, i) => {
      const n = i ? 1 : -1;
      return b(
        v + " " + sign(t.center + n),
        () =>
          Math.abs(t.center + n) > 3
            ? show(() => p("Sovi hahmon jatkosta pelinjohtajan kanssa."))
            : change(
                "Keskipiste · " + v,
                () => {
                  center(n);
                  if (dev) s.pending--;
                },
                false,
              ),
        "",
        !!s.gift || (N && t.center + n > t.maxRight && t.maxRight < 3),
      );
    }),
  );
}
function direction(fn, away = false) {
  return row(
    ...sides.map((x, i) =>
      b(
        x +
          (i
            ? t.position === t.maxRight
              ? " ⚠"
              : ""
            : t.position === -3
              ? " ⚠"
              : ""),
        () => fn(i ? 1 : -1),
        "",
        !!s.loss ||
          (away && (i ? t.position < t.center : t.position > t.center)),
      ),
    ),
  );
}
function balance() {
  const pos = t.position;
  return (
    "<article>" +
    row(
      '<div class="with-info"><h2>Tasapaino</h2>' +
        info("Tasapainon ohje", balanceHelp) +
        "</div>",
      b(
        "Keskipiste " + sign(t.center) + " " + icon("Muokkaa"),
        () =>
          show(
            () =>
              h("Siirrä keskipistettä") +
              p(
                "Nykyinen keskipiste " +
                  sign(t.center) +
                  ". Valitse uusi keskipiste vain säännön niin ohjatessa. Tavalliseen siirtoon käytä janan nuolia.",
              ) +
              centerButtons(),
          ),
        "plain",
      ),
    ) +
    row(
      ...sides.map(
        (x, i) => "<strong>" + x + " " + sign(i ? pos : -pos) + "</strong>",
      ),
    ) +
    '<div class="track">' +
    [-1, 1]
      .map((n, i) =>
        b(
          i ? "›" : "‹",
          () => change("Tasapaino · " + sides[i], () => shift(n)),
          "circle",
          !!s.loss,
          sides[i] + " kohti",
        ),
      )
      .join(
        [-3, -2, -1, 0, 1, 2, 3]
          .map(
            (x) =>
              '<span aria-label="' +
              sign(x) +
              (x > t.maxRight ? " lukittu" : x === pos ? " nykyinen" : "") +
              '" class="' +
              (x === t.center ? "center" : "") +
              '">' +
              (x > t.maxRight ? "🔒" : pos === x ? "◉" : "○") +
              "</span>",
          )
          .join(""),
      ) +
    "</div></article>"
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
function game() {
  return (
    '<div class="hero"><div><h1>' +
    esc(s.name) +
    b(icon("Muokkaa"), edit, "plain", false, "Muokkaa arvoja") +
    "</h1><em>" +
    esc(s.title) +
    "<br>" +
    (N ? esc(s.style) : "") +
    '</em></div><img src="art.png" alt="' +
    (N ? "Neri heittää jääpuikon usvasta" : "Kaito ja Nuki") +
    '"></div><div class="stats">' +
    names
      .map((v, i) =>
        b("<b>" + sign(stats()[i]) + "</b>" + v, () =>
          show(
            () =>
              h(v + " " + sign(stats()[i])) +
              p(
                [
                  "Keksi uusi ratkaisu.",
                  "Toimi harjoitellusti.",
                  "Ymmärrä ja tue toista.",
                  "Uskalla ottaa riski.",
                ][i],
              ) +
              basic
                .map(([x, , j], k) => (j === i ? b(x, () => move(k)) : ""))
                .join("") +
              dice(v, stats()[i], 0, undefined, "", null, v),
          ),
        ),
      )
      .join("") +
    "</div>" +
    meter(true) +
    meter(false) +
    (s.pending
      ? b("Kehitysvalintoja · " + s.pending, development, "wide")
      : "") +
    balance() +
    row("<h2>Tunnetilat</h2>", info("Tunnetilojen ohje", conditions)) +
    '<div class="wrap conditions">' +
    [0, 1, 3, 2, 4]
      .map((i) =>
        b(
          (markedAt(i) ? "✓ " : "○ ") + cond()[i],
          () => {
            const on = markedAt(i);
            change(
              on ? "Purettu · " + cond()[i] : hint(i),
              () => (s.conditions[i] = on ? "clear" : "marked"),
            );
          },
          markedAt(i)
            ? "selected"
            : s.conditions[i] === "crossed"
              ? "cross"
              : "",
          s.conditions[i] === "crossed",
        ),
      )
      .join("") +
    '</div><div class="quick">' +
    (N
      ? b(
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
        )
      : b("Nuki auttaa<small>Luovuus " + sign(stats()[0]) + "</small>", nuki) +
        b("Suunnitelma<small>" + s.plan.hold + " jäljellä</small>", plan)) +
    "</div>" +
    firstTip() +
    alerts() +
    statusList() +
    (!N && !s.initial && s.sessions.length <= 1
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
      : "") +
    (N ? "" : b("Suuria tekoja", goals, "wide")) +
    p(offline ? "✓ Valmis offline-peliin" : "Valmistellaan offline-peliä…")
  );
}
function alerts() {
  return (
    (s.fight && tab === 0
      ? b(
          "Jatka vaihtoa " + s.round + " · " + approaches[s.fight.a],
          () => go(2),
          "wide selected",
        )
      : "") +
    (s.loss ? b("Menetät tasapainosi", () => show(loss)) : "") +
    (s.gift ? b("Kirjaa lahjaliike", () => show(gift)) : "") +
    (s.restore ? b("Palauta yliviivaukset", () => show(restore)) : "") +
    (s.last && tab === 0
      ? b(
          "Viimeisin heitto · " + esc(s.last),
          () => show(() => p(esc(s.last)) + p(esc(s.result))),
          "wide",
        )
      : "")
  );
}
function firstTip() {
  return s.tip
    ? ""
    : box(
        (/FBAN|Instagram|wv;|FBAV|Line\//i.test(navigator.userAgent)
          ? "Avaa ensin puhelimen tavallisessa selaimessa. "
          : "") +
          "Voit lisätä " +
          (N ? "Nerin" : "Kaiton") +
          " aloitusnäyttöön. Tee se ennen ensimmäistä peliä ja avaa jatkossa sama kuvake. Avaa kuvake kerran verkossa." +
          b("Selvä", () => {
            s.tip = true;
            save();
            draw();
          }),
      );
}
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
const basic = [
  [
    "Arvioi tilanne",
    "Assess a Situation",
    0,
    "Kysy uhasta, reitistä, avusta tai vaarassa olevista. 7–9 yksi kysymys, 10+ kaksi. Vastauksen hyödyntäminen antaa +1 tilanteen ajan.",
    "Tutkin pakoreittejä.",
  ],
  [
    "Harhauta",
    "Trick",
    0,
    "Huijaa vastustajaa. Osumalla saat edun, tilaisuuden tai lisää aikaa. 10+ valitse kaksi.",
    "Lavastan jäljet rantaan.",
  ],
  [
    "Luota taitoihisi",
    "Rely on Your Skills & Training",
    1,
    "Tee harjoiteltu asia. 7–9 hyväksy seuraus tai maksa 1 rasitus. 10+ onnistut.",
    "Ylitän virran.",
  ],
  [
    "Koettele onneasi",
    "Push Your Luck",
    3,
    "Otan riskin. Osumalla onnistut pelinjohtajan kertomalla hinnalla. 10+ avaa myös mahdollisuuden.",
    "Hyppään veneeseen.",
  ],
  [
    "Pelottele",
    "Intimidate",
    3,
    "Kohde pakenee, vetäytyy, asettaa ehtoja tai hyökkää tunnetilassa. 10+ rajaa yksi pois.",
    "Uhkaan jäädyttää oven.",
  ],
  [
    "Vetoa",
    "Plead",
    2,
    "Pyydä apua. 7–9 tarvitaan vielä jotain, 10+ apu tulee heti.",
    "Pyydän suojaa.",
  ],
  [
    "Ohjaa ja lohduta",
    "Guide and Comfort",
    2,
    "Toinen voi purkaa tunnetilan tai 2 rasitusta ja vastata kysymykseen. 10+ voi siirtää tasapainoa. Torjunta tuo sinulle tunnetilan ja voit siirtää hänen tasapainoaan.",
    "Kuuntelen ystävää.",
  ],
  [
    "Auta",
    "Help",
    -1,
    "Vaihdon ulkopuolella anna +1 toverin heiton jälkeen. Hinta 1 rasitus.",
    "Pidän köydestä kiinni.",
  ],
  [
    "Toimi periaatteesi mukaan",
    "Live Up to Your Principle",
    -1,
    "Korvaa ominaisuus periaatteella. Hinta 1 rasitus.",
    "Pysyn uskollisena lupaukselle.",
  ],
  [
    "Haasta toinen",
    "Call Someone Out",
    -1,
    "Siirry keskeltä ulospäin. Osuma velvoittaa toimimaan tai ottamaan tunnetilan. 7–9 vastahaaste maksaa 1 rasituksen tai kohde siirtää sinua. Hudilla voit joutua toimimaan itse tai ottamaan tunnetilan.",
    "Vaadin rehellisyyttä.",
  ],
  [
    "Torju haaste",
    "Deny a Callout",
    -1,
    "Hudilla pura tunnetila tai rasitus tai siirry. Osumalla tottele tai ota 1 rasitus. 10+ siirry lisäksi periaatetta kohti.",
    "Kieltäydyn käskystä.",
  ],
  [
    "Vastusta tasapainon siirtoa",
    "Resist Shifting Your Balance",
    -1,
    "7–9 valitse yksi, 10+ kaksi. Pysy paikallasi ja osoita toinen vääräksi (kasvu tai tunnetilan purku), siirry vastakkaiseen suuntaan tai selvitä periaate (tunnetusta +1 seuraavaan tekoon häntä vastaan). Huti tuo tunnetilan ja kaksi pelinjohtajan siirtoa.",
    "En anna uhkailun vaikuttaa.",
  ],
];
const penalty = (i) =>
  pair.some((x, j) => x.includes(i) && markedAt(j)) ? -2 : 0;
function dice(
  name,
  value = 0,
  cost = 0,
  apply = () => {},
  text = "",
  next,
  reason = "",
  pen = 0,
  approach = false,
) {
  // A cancelled or unfinished roll must never override a different move.
  const owner = JSON.stringify([name, reason, text]);
  if (d.rollOwner !== owner) {
    if (d.rollOwner) {
      for (const field of ["raw", "situation", "override"]) {
        if (d[field] !== undefined) d[d.rollOwner + field] = d[field];
      }
    }
    for (const field of ["raw", "situation", "override"]) {
      delete d[field];
      if (Number.isInteger(d[owner + field])) d[field] = d[owner + field];
      delete d[owner + field];
    }
    d.rollOwner = owner;
  }
  const calc = () =>
    mod(typeof value === "function" ? value() : value, d.situation || 0, pen);
  const explain = () =>
    (reason
      ? reason + " " + sign(typeof value === "function" ? value() : value)
      : "Ilman ominaisuutta") +
    (pen ? " · tunnetila −2" : "") +
    (d.situation ? " · tilanne " + sign(d.situation) : "") +
    " → 2n6" +
    (calc() ? " " + sign(calc()) : "");
  function roll(mode) {
    const a = 1 + Math.floor(Math.random() * 6),
      z = 1 + Math.floor(Math.random() * 6);
    const raw = mode === 0 ? a + z : d.raw;
    if (mode === 1 && (!Number.isInteger(raw) || raw < 2 || raw > 12)) {
      $("#warn").textContent = "Syötä kokonaisluku 2–12";
      return;
    }
    if (
      mode === 2 &&
      !Number.isInteger(d.override) &&
      (next || approach || name === "Suunnitelma")
    ) {
      $("#warn").textContent = "Anna pöydän lopputulos";
      return;
    }
    if (name === "Suunnitelma" && !d.plan?.trim()) {
      $("#warn").textContent = "Nimeä suunnitelmasi ennen heittoa.";
      return;
    }
    if (!Number.isInteger(calc())) return;
    const total = Number.isInteger(d.override)
      ? d.override
      : mode === 2
        ? null
        : raw + calc();
    const line =
      name +
      " · " +
      (mode === 2
        ? "Pöydän päätös"
        : (mode === 0 ? a + " + " + z : raw) +
          (calc() ? " " + sign(calc()) : "")) +
      (total === null ? "" : " = " + total) +
      (d.override != null ? " (korjattu)" : "");
    const result =
      (total === null
        ? ""
        : total >= 10
          ? "10+"
          : total >= 7
            ? "7–9"
            : "6 tai alle · sovi seuraukset pelinjohtajan kanssa") +
      " · " +
      text +
      " " +
      explain();
    change(
      line,
      () => {
        s.last = line;
        s.result = result;
        s.rolls ??= [];
        s.rolls.push({ line, result, total, session: session().id });
        s.fatigue += cost;
        apply(total, { total, line, result });
        delete d.raw;
        delete d.override;
        delete d.situation;
      },
      true,
      approach ? null : next || (() => h(esc(line)) + p(esc(result))),
    );
    if (approach) scrollTo(0, 0);
  }
  const cannotPay = s.fatigue + cost > 5;
  const refreshDice = () => {
    $("#calc").textContent = explain();
    $("#warn").textContent = cannotPay
      ? "Rasitustilaa ei ole"
      : d.override != null
        ? "Pöydän tulos " + d.override + " korvaa heiton."
        : "";
  };
  return (
    box(
      '<div id="calc">' +
        esc(explain()) +
        "</div>" +
        (cost
          ? p(
              "Vahvistus maksaa " +
                cost +
                " rasituksen · " +
                s.fatigue +
                "/5 → " +
                (s.fatigue + cost) +
                "/5",
            )
          : ""),
    ) +
    fold(
      "Tilannemuunnin ja pöydän päätös",
      note(
        "Lisää vain erikseen sovittu bonus tai haitta. Esimerkiksi +1 toverin avusta.",
      ) +
        field("Tilannemuunnin", "situation", "number", refreshDice) +
        field(
          "Pöydän lopputulos (valinnainen)",
          "override",
          "number",
          refreshDice,
        ) +
        note(
          next || approach || name === "Suunnitelma"
            ? "Kirjoita lopullinen tulos yllä, jos heitto on jo ratkaistu."
            : "Jos et tarvitse heittoa, voit kirjata käytön suoraan.",
        ) +
        b("Kirjaa vain vaikutus", () => roll(2), "wide", cannotPay),
      d.situation != null || d.override != null,
    ) +
    '<div role="alert" id="warn">' +
    (cannotPay
      ? "Rasitustilaa ei ole"
      : d.override != null
        ? "Pöydän tulos " + d.override + " korvaa heiton."
        : "") +
    "</div>" +
    b("Heitä 2n6", () => roll(0), "primary", cannotPay) +
    '<div class="divider">tai käytä omia noppia</div>' +
    note("Laske vain noppien silmäluvut yhteen. Sovellus lisää muuntimet.") +
    '<div class="manual">' +
    input("Syötä noppien summa", d, "raw", "number", null, "2–12") +
    b("Vahvista summa", () => roll(1), "selected", cannotPay) +
    "</div>"
  );
}
function move(i) {
  if (!N && i === 3) return nuki(false);
  show(() => {
    const [title, en, j, text, example] = basic[i],
      side = d.side || 0,
      n = side ? 1 : -1;
    if (i === 9 && (t.position > t.center || t.position < t.center))
      d.away = +(t.position > t.center);
    const alt = i === 8,
      free = alt && s.commit === n,
      trade = alt && !free && N && !side && d.trade;
    return (
      h(title) +
      "<small>" +
      en +
      "</small>" +
      p(text) +
      box(example) +
      (i === 7
        ? b(
            "Auta · 1 rasitus",
            () => change("Auta +1", () => s.fatigue++),
            "primary",
            s.fatigue === 5 || !!s.fight,
          )
        : (i === 9
            ? field("Kohteen periaate", "target", "number") +
              choice(sides, "away", +(t.position > t.center), (k) =>
                k ? t.position < t.center : t.position > t.center,
              )
            : "") +
          (alt || i === 10
            ? choice(
                sides.map((x, k) => x + " " + sign((k ? 1 : -1) * t.position)),
                "side",
              )
            : "") +
          (alt
            ? choice(
                basic.slice(0, 7).map((x) => x[0]),
                "baseMove",
              ) +
              (N && !side && !free
                ? check(
                    "Siirry Hallintaan hinnan sijaan" +
                      (t.position === -3 ? " · menetät tasapainosi" : ""),
                    "trade",
                  )
                : "")
            : "") +
          dice(
            alt ? basic[d.baseMove || 0][0] : title,
            j >= 0
              ? stats()[j]
              : i === 9
                ? () => d.target || 0
                : i === 11
                  ? 0
                  : n * t.position,
            alt && !free && !trade ? 1 : 0,
            (total) => {
              if (free) delete s.commit;
              if (trade) shift(-1);
              if (i === 9) shift((d.away ?? +(t.position > t.center)) ? 1 : -1);
              if (i === 10 && total >= 10) shift(n);
            },
            alt ? basic[d.baseMove || 0][3] : text,
            null,
            names[j] || "Periaate",
            penalty(alt ? d.baseMove || 0 : i),
          ))
    );
  });
}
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
            .map((x) => b(x, () => change(x, () => a.hold--), "wide", !a.hold))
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
              s.archive.push(...s.drives.map((v, i) => v + " · " + s.done[i]));
              s.done = [];
              s.drives = Array(4).fill("");
            }),
          )
        : "") +
      s.archive.map((x) => p(esc(x))).join(""),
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
          .map((q, i) => check(q, "a" + i, i === 1 && t.position === t.center))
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
              input("Kohtaamiset ja yritykset", s.notes, "mistake" + i, "area"),
          ),
        )
        .join(""),
      !!session()?.amends,
    )
  );
}
const costs = ["Haitattu", "Tavallinen", "Ryhmä"];
const techs = () => [
  [
    "Valmistaudu",
    "Ready",
    "defend",
    "Lisää tai poista tilanteeseen sopiva tila.",
    1,
  ],
  [
    "Vastaisku",
    "Retaliate",
    "defend",
    "Aiheuta 1 rasitus aina kun vihollinen tuottaa rasitusta, tunnetilan tai siirron.",
  ],
  [
    "Vaihda asemaa",
    "Seize a Position",
    "defend",
    "Muuta sijaintia, uhkaa tai vastustajaa. Esto maksaa vastustajalle 1 rasituksen.",
  ],
  [
    "Isku",
    "Strike",
    "attack",
    "Kohde valitsee 2 rasitusta, tunnetilan tai siirron ulospäin. Maksamalla voit määrätä jommankumman ensimmäisistä.",
  ],
  [
    "Painosta",
    "Pressure",
    "attack",
    "Estä yksi lähestymistapa seuraavassa vaihdossa.",
  ],
  ["Murskaa", "Smash", "attack", "Muokkaa ympäristöä.", 1],
  [
    "Koettele tasapainoa",
    "Test Balance",
    "evade",
    "Paljasta periaate tai horjuta tunnettua tasapainoa.",
    1,
  ],
  [
    "Tue tai haittaa",
    "Bolster or Hinder",
    "evade",
    "Anna tilanteeseen sopiva tila.",
  ],
  [
    "Sitoudu",
    "Commit",
    "evade",
    "Siirry kohti periaatetta. Seuraava vetoaminen siihen on ilmainen.",
  ],
  ...s.techniques.map((x) => [
    {
      "Tag Team": "Yhteispeli",
      "Slip Over Ice": "Jääliuku",
      Lure: "Houkuttelu",
    }[x.name] || x.name,
    x.originalName || x.name,
    x.approach,
    {
      "Ice Spear":
        "Pysäytä vihollinen sitomalla hänet jäähän. Ryhmä maksaa vapautumisesta 6 rasitusta.",
      "Tag Team":
        "Liittolaisen tähän viholliseen aiheuttamat rasitus, tunnetilat ja siirrot kaksinkertaistuvat vaihdossa (2 → 4). Tilat eivät kahdennu.",
      "Slip Over Ice":
        "Palauta vielä 1 rasitus. Järjestä kamppailuparit uudelleen. Paikalleen jäävä saa 1 rasituksen ja Haitattu-tilan.",
      Lure: "Houkuttele vihollinen myös oman kamppailun ulkopuolelta. Tarkista yritys vaihdon lopussa.",
    }[x.originalName || x.name] || x.text,
    0,
    x,
  ]),
];
function moves() {
  return (
    titleRow(
      "Liikkeet",
      b("＋ Lisää", () => add(), "plain", false, "Lisää liike tai tekniikka"),
    ) +
    '<input aria-label="Hae liikettä tai tekniikkaa" type=search placeholder="Hae nimellä tai teolla, esim. auta" data-i="' +
    bind((e) => {
      d.search = e.value;
      $("#cards").innerHTML = cards();
    }) +
    '" value="' +
    esc(d.search) +
    '">' +
    note("Avaa kortti napauttamalla. Tähti kiinnittää suosikin alkuun.") +
    "<div id=cards>" +
    cards() +
    "</div>" +
    [...s.techniques, ...s.custom]
      .filter((x) => x.archived)
      .map((x) =>
        b("Palauta · " + esc(x.name), () =>
          change("Palautettu", () => (x.archived = false), false),
        ),
      )
      .join("")
  );
}
function cards() {
  const list = [];
  function card(group, name, en, text, fn) {
    const fav = s.favorites.includes(name);
    if (
      [name, en, text]
        .join(" ")
        .toLowerCase()
        .includes((d.search || "").toLowerCase())
    )
      list.push({
        group: fav ? "Suosikit" : group,
        html: row(
          b(
            "<b>" + esc(name) + "</b><small>" + esc(text) + "</small>",
            fn,
            "card",
          ),
          b(
            fav ? "★" : "☆",
            () => {
              s.favorites = fav
                ? s.favorites.filter((x) => x !== name)
                : [...s.favorites, name];
              save();
              draw();
            },
            "plain star",
            false,
            (fav ? "Poista suosikeista " : "Lisää suosikkeihin ") + name,
          ),
        ),
      });
  }
  const own = (...args) => card("Omat", ...args);
  if (N) {
    own("Teräsmieli", "Mind of Steel", steelText(), mind);
    own("Hyvitys", "Making Amends", "Kerran istunnossa", amends);
    own(
      "Karaistu",
      "Honed Disconnected Air-Cutting Edge Hiottu terä",
      "Pura enintään " + honed(s),
      mind,
    );
  } else {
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
  }
  basic.forEach(([x, en, j, text], i) =>
    card(
      i < 8 ? "Perusliikkeet" : "Tasapaino",
      x,
      en,
      (j >= 0
        ? names[j] + " " + sign(mod(stats()[j], penalty(i))) + " · "
        : "") + text,
      () => move(i),
    ),
  );
  techs().forEach(([x, en, a, text, c, obj], i) => {
    if (!obj?.archived)
      card(
        "Tekniikat",
        x,
        en,
        approaches[a] +
          " · " +
          (obj ? levels[obj.level] : "Perus") +
          " · " +
          (i === 9 && N ? "1–3 rasitusta · " : c ? "1 rasitus · " : "") +
          text,
        () => tech(i),
      );
  });
  s.custom.forEach((x) => {
    if (!x.archived)
      own(x.name, "", x.text, () =>
        show(() => h(esc(x.name)) + customEdit(x) + dice(x.name)),
      );
  });
  if (!list.length)
    return box(
      "Ei osumia. Kokeile toista hakusanaa." +
        b(
          "Tyhjennä haku",
          () => {
            d.search = "";
            draw();
          },
          "wide",
        ),
    );
  return ["Suosikit", "Omat", "Perusliikkeet", "Tasapaino", "Tekniikat"]
    .map((g) => {
      const items = list.filter((x) => x.group === g);
      return items.length ? h(g) + items.map((x) => x.html).join("") : "";
    })
    .join("");
}
function customEdit(x) {
  return (
    input("Nimi", x, "name") +
    input("Vaikutus", x, "text", "area") +
    b("Arkistoi", () => change("Arkistoitu", () => (x.archived = true), false))
  );
}
function add(dev = false) {
  show(
    () =>
      h("Uusi liike") +
      field("Nimi", "newName") +
      field("Vaikutus", "newText", "area") +
      (dev ? "" : choice(["Liike", ...Object.values(approaches)], "type")) +
      b(
        "Lisää",
        () => {
          if (
            N &&
            ["Ice Spear", "Jääpuikkojen heitto"].includes(d.newName?.trim())
          ) {
            tech(9);
            return;
          }
          if (d.newName?.trim())
            change(
              "Uusi · " + d.newName,
              () => {
                const x = { name: d.newName, text: d.newText || "" };
                if (!dev && d.type)
                  s.techniques.push({
                    ...x,
                    level: "learned",
                    approach: Object.keys(approaches)[d.type - 1],
                  });
                else s.custom.push(x);
                if (dev) s.pending--;
                delete d.newName;
                delete d.newText;
              },
              false,
            );
        },
        "primary",
      ),
  );
}
const statuses = [
  "Haitattu",
  "Sidottu",
  "Pökertynyt",
  "Hengenvaarassa",
  "Vahvistunut",
  "Etulyöntiasema",
  "Innostunut",
  "Valmistautunut",
];
const descriptions = [
  "Impaired · Fyysinen toiminta maksaa 1 rasituksen tai −2.",
  "Trapped · Et voi toimia. Vapautuminen maksaa tavallisesti kolme rasitusta tai tunnetilaa yhdistellen.",
  "Stunned · Et voi reagoida hetkeen.",
  "Doomed · Ota toistuvasti rasitusta.",
  "Empowered · Palauta 1 rasitus vaihdon lopussa.",
  "Favored · Ylimääräinen perus- tai hallittu tekniikka myös hudilla.",
  "Inspired · Kuluta tasapainosiirtoon.",
  "Prepared · Kuluta heiton jälkeen +1:een tai tunnetilalta välttymiseen.",
];
const active = (i) => s.status[i]?.from <= s.round;
function statusList() {
  return b(
    "Taistelutilat" +
      (Object.keys(s.status).length
        ? " · " +
          statuses
            .map((x, i) =>
              s.status[i] ? x + (active(i) ? "" : " (seuraava)") : "",
            )
            .filter(Boolean)
            .join(", ")
        : "") +
      " ›",
    () => show(statusPanel),
    tab === 2 ? "plain statuslink" : "wide linkrow",
  );
}
function statusPanel() {
  return (
    h("Taistelutilat") +
    (active(6)
      ? p("Kuluta Innostunut") +
        direction((n) =>
          change("Innostunut", () => {
            shift(n);
            delete s.status[6];
          }),
        )
      : "") +
    (active(7) && s.fight && !s.fight.used.length
      ? b("Valmistautunut · +1 vaihtoon", () =>
          change("Valmistautunut", () => {
            s.fight.roll.total++;
            s.fight.roll.line += " · +1 = " + s.fight.roll.total;
            s.last = s.fight.roll.line;
            delete s.status[7];
          }),
        )
      : "") +
    note(
      "Valitse ensin uuden tilan alkaminen ja kesto. Napauta sitten haluamasi tilan Lisää-painiketta.",
    ) +
    h("Milloin tila alkaa?") +
    choice(["Heti", "Seuraava vaihto"], "from") +
    h("Kesto") +
    choice(["Kunnes poistetaan", "Yksi vaihto"], "duration") +
    statuses
      .map((x, i) =>
        box(
          "<b>" +
            x +
            "</b>" +
            p(descriptions[i]) +
            (s.status[i]
              ? p(
                  "Vaihdosta " +
                    s.status[i].from +
                    (s.status[i].end ? " · yksi vaihto" : " · toistaiseksi"),
                )
              : "") +
            b(s.status[i] ? "Poista tai kuluta" : "Lisää", () =>
              change(x, () => {
                if (s.status[i]) delete s.status[i];
                else {
                  const from = s.round + (d.from || 0);
                  s.status[i] = { from, end: d.duration ? from : null };
                }
              }),
            ),
        ),
      )
      .join("")
  );
}
function battle() {
  const f = s.fight;
  return (
    titleRow(
      "Taistelu",
      b(
        "Rasitus " + s.fatigue + "/5 " + icon("Ohje"),
        () => guide(true),
        "plain",
        false,
        "Mitä rasitus tarkoittaa?",
      ),
    ) +
    row("<strong>Vaihto " + s.round + "</strong>", statusList()) +
    alerts() +
    (f
      ? fight(f)
      : "<h2>Mitä aiot tehdä?</h2>" +
        note("Valitse ominaisuus. Heität vasta seuraavassa ikkunassa.") +
        (N
          ? '<div class="steel"><b>Teräsmieli</b> · ' +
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
            "</div>"
          : "") +
        Object.entries(approaches)
          .map(([a, x], i) => {
            const options = [[1], [3], [0, 2]][i];
            if (i && N && steel(s)) options.push(1);
            const examples = techs()
              .filter((y) => y[2] === a && !y[5]?.archived)
              .map((y) => esc(y[0]));
            return (
              '<section class="approach"><h2><span>' +
              (i + 1) +
              "</span>" +
              x +
              "</h2>" +
              note(
                (i === 2 ? "Palauta 1 rasitus. " : "") + examples.join(" · "),
              ) +
              '<div class="wrap">' +
              options
                .map((j) =>
                  b(
                    names[j] + " " + sign(stats()[j]),
                    () =>
                      show(
                        () =>
                          h(x) +
                          field("Vastustaja (valinnainen)", "enemy") +
                          dice(
                            x,
                            stats()[j],
                            0,
                            (_, roll) => {
                              if (i === 2)
                                s.fatigue = Math.max(0, s.fatigue - 1);
                              s.fight = {
                                a,
                                roll,
                                used: [],
                                extra: active(5),
                                enemy: d.enemy || "",
                                effects: [],
                              };
                            },
                            "",
                            null,
                            names[j],
                            0,
                            true,
                          ),
                      ),
                    "stat-choice",
                    false,
                    names[j] + " " + sign(stats()[j]) + " · " + x,
                  ),
                )
                .join("") +
              "</div></section>"
            );
          })
          .join(""))
  );
}
function techReason(f, a, i, x) {
  return (
    blocked(f, a, i, x?.level) ||
    (active(1) ? "Sidottu estää toiminnan" : "") ||
    (f.roll.total < 7 && (!f.extra || f.specialUsed) && x
      ? "Huti sallii vain perustekniikan"
      : "")
  );
}
function fight(f) {
  const total = f.roll.total,
    miss = total < 7 && !f.shift;
  const left = Math.max(
    0,
    (f.exclusive ? 1 : total >= 10 ? 2 : miss ? 0 : 1) +
      Number(f.extra) -
      f.used.length,
  );
  const message = active(1)
    ? "Sidottu estää toiminnan. Sovi vapautumisesta ja poista tila Taistelutilat-kohdasta."
    : left === 0
      ? miss
        ? "Voit saada yhden perustekniikan siirtymällä keskipisteestä ulospäin."
        : "Valinnat käytetty. Päätä vaihto, kun kaikki ovat toimineet."
      : total >= 10 && !f.used.length
        ? "Valitse kaksi eri perus- tai hallittua tekniikkaa. Voit myös valita niiden sijaan yhden harjoitellun tai opitun (+1 rasitus)."
        : total < 7 && (!f.extra || f.specialUsed)
          ? "Valitse yksi perustekniikka."
          : "Valitse perus- tai hallittu tekniikka.";
  const available = [],
    other = [],
    different = [];
  techs().forEach(([name, en, a, text, c, x], i) => {
    if (x?.archived) return;
    if (a !== f.a) {
      different.push(
        b(
          esc(name) + "<small>" + approaches[a] + "</small>",
          () => tech(i),
          "wide technique",
        ),
      );
      return;
    }
    const why = techReason(f, a, i, x);
    const minCost =
      (en === "Ice Spear" ? 1 : c || 0) + Number(x?.level === "learned");
    const warning =
      minCost + s.fatigue > 5
        ? "Rasitustilaa puuttuu " + (minCost + s.fatigue - 5)
        : "";
    const price =
      en === "Ice Spear"
        ? "1–3 rasitusta"
        : i === 3
          ? "0–1 rasitusta"
          : c
            ? c + " rasitus"
            : "";
    const label = [
      x ? levels[x.level] : "",
      price,
      x?.level === "learned" ? "+1 rasitus tasosta" : "",
    ]
      .filter(Boolean)
      .join(" · ");
    const card = b(
      "<b>" +
        esc(name) +
        "</b>" +
        (label ? '<small class="meta">' + label + "</small>" : "") +
        "<small>" +
        esc(why || warning || text) +
        "</small>",
      () => tech(i),
      "wide technique" + (why ? " unavailable" : ""),
    );
    (why || warning ? other : available).push(card);
  });
  const buttons =
    b("Päätä vaihto", () => show(endRound), "primary") +
    b("Kumoa edellinen muutos", undo, "wide plain", !rec.past.length);
  return (
    '<section class="outcome">' +
    '<div class="row"><b>' +
    approaches[f.a] +
    "</b><strong>Tulos " +
    total +
    "</strong></div>" +
    (f.enemy ? p(esc(f.enemy)) : "") +
    note(
      esc(f.roll.line.replace(approaches[f.a] + " · ", "")) +
        " · " +
        (f.a === "evade" ? "Väistö käsitelty · " : "") +
        "Valintoja jäljellä " +
        left,
    ) +
    p(message) +
    (f.extra && !f.used.length
      ? p("Etulyöntiaseman lisävalinta sisältyy jäljellä olevaan määrään.")
      : "") +
    f.effects.map((x) => p("✓ " + esc(x))).join("") +
    "</section>" +
    (miss
      ? note(
          "Valitse suunta siirtyäksesi heti. Varoitusmerkki tarkoittaa tasapainon menetystä.",
        ) +
        direction(
          (n) =>
            change("Siirto", () => {
              shift(n);
              f.shift = true;
            }),
          true,
        )
      : "") +
    (available.length
      ? h("Valitse tekniikka") +
        note("Avaa kortti tarkistaaksesi hinnan. Uutta heittoa ei tarvita.") +
        available.join("")
      : "") +
    buttons +
    (other.length
      ? fold(
          "Miksi muita tekniikoita ei voi käyttää?",
          other.join(""),
          left > 0,
        )
      : "") +
    fold(
      "Muiden lähestymistapojen tekniikat",
      note("Voit lukea kortit. Käyttö vaatii toisen lähestymistavan.") +
        different.join(""),
    ) +
    fold(
      "Kirjaa poikkeus",
      note(
        "Lisää pelinjohtajan päätös vaihdon muistiin. Tämä ei muuta tulosta tai laskureita.",
      ) +
        field("Poikkeus tai korjaus", "exception") +
        b(
          "Lisää vaihdon muistiin",
          () => {
            if (d.exception?.trim())
              change("Poikkeus", () => {
                f.effects.push(d.exception);
                delete d.exception;
              });
          },
          "wide",
        ),
      !!d.exception,
    )
  );
}
function tech(i) {
  show(() => techPanel(i));
}
function techPanel(i) {
  const [name, en, a, text, c = 0, x] = techs()[i],
    f = s.fight,
    ice = en === "Ice Spear",
    lure = en === "Lure",
    team = en === "Tag Team",
    slip = en === "Slip Over Ice",
    extra = +(x?.level === "learned"),
    cost = extra + (ice ? (d.ice ?? 1) + 1 : i === 3 ? d.strike || 0 : c);
  const reason = techReason(f, a, i, x);
  const missing = s.fatigue + cost - 5;
  function use() {
    if (!f || f !== s.fight || techReason(f, a, i, x) || s.fatigue + cost > 5)
      return;
    if (((lure || team) && !d.foe) || (team && !d.ally)) {
      $("#need").textContent = "Täytä nimet";
      return;
    }
    change(
      name + " · " + cost + " rasitusta",
      () => {
        f.used.push(i);
        s.fatigue += cost;
        if (extra || x?.level === "practiced") f.exclusive = true;
        if (x) f.specialUsed = true;
        if (slip) s.fatigue = Math.max(0, s.fatigue - 1);
        if (lure) f.lure = d.foe;
        if (i === 8) {
          s.commit = d.principle ? 1 : -1;
          shift(s.commit);
        }
        f.effects.push(
          name +
            " · " +
            (team
              ? d.ally + " → " + d.foe + " · "
              : ice
                ? costs[d.ice ?? 1] + " · Sidottu · "
                : "") +
            text,
        );
      },
      true,
      extra
        ? () =>
            h("Harjoiteltu?") +
            b("Merkitse harjoitelluksi", () =>
              change(name, () => (x.level = "practiced"), false),
            )
        : null,
    );
  }
  return (
    "<small>" +
    approaches[a] +
    "</small>" +
    h(esc(name)) +
    p("Sääntökirjassa " + esc(en)) +
    p(esc(text)) +
    (f ? note(esc(f.roll.line) + " · Ei uutta heittoa.") : "") +
    (i < 9
      ? p(
          "<em>" +
            [
              "Kerään vettä suojaksi.",
              "Käännän hyökkäyksen takaisin.",
              "Siirryn sillalle.",
              "Isken vesiryöpyllä.",
              "Estän väistön.",
              "Rikon jääseinän.",
              "Kysyn ketä suojelet.",
              "Liukastan sillan.",
              "Lupaan pysyä rinnallasi.",
            ][i] +
            "</em>",
        )
      : "") +
    (ice
      ? b(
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
        p("<em>Jääpuikko kiinnittää vartijan takin helman puusiltaan.</em>")
      : team || lure
        ? (team ? field("Liittolainen", "ally") : "") +
          field("Vihollinen", "foe") +
          "<strong id=need></strong>"
        : i === 3
          ? choice(["Kohde valitsee", "Määrään itse · 1"], "strike")
          : i === 8
            ? choice(sides, "principle")
            : "") +
    box(
      (missing > 0
        ? "Hinta " + cost + " · tilaa " + (5 - s.fatigue)
        : "Rasitus " + s.fatigue + "/5 → " + (s.fatigue + cost) + "/5") +
        (extra ? " · sisältää opitun lisähinnan 1" : "") +
        (slip ? " · sitten −1 väistön lisäksi" : "") +
        (missing > 0 ? p("Puuttuu " + missing + " rasitustilaa.") : "") +
        p(reason),
    ) +
    (!f
      ? b("Siirry taisteluun", () => go(2), "primary")
      : b(
          "Käytä tekniikkaa · " +
            (cost
              ? cost + (cost === 1 ? " rasitus" : " rasitusta")
              : "maksuton"),
          use,
          "primary",
          !!reason || missing > 0,
        )) +
    (missing > 0 ? b("Muut tekniikat", () => go(2)) : "") +
    (x
      ? fold(
          "Muokkaa tekniikkaa · " + levels[x.level],
          note("Tason korjaus tallentuu heti eikä kuluta kehitysvalintaa.") +
            Object.entries(levels)
              .map(([k, v]) =>
                b(
                  v,
                  () =>
                    change(
                      name + " · " + v,
                      () => (x.level = k),
                      false,
                      () => techPanel(i),
                    ),
                  x.level === k ? "on" : "",
                ),
              )
              .join("") +
            input("Opettaja ja hallinnan ehto", x, "teacher", "area") +
            (i > 10
              ? customEdit(x)
              : b("Arkistoi tekniikka", () =>
                  change("Arkistoitu", () => (x.archived = true), false),
                )),
          reason.startsWith("Vaatii"),
        )
      : "")
  );
}
function endRound() {
  const f = s.fight;
  return (
    h("Vaihdon loppu") +
    note(
      "Vahvista vasta, kun kaikki ovat toimineet. Sen jälkeen alkaa vaihto " +
        (s.round + 1) +
        ".",
    ) +
    (s.loss
      ? box("Menetät tasapainosi. Ratkaise seuraukset vahvistuksen jälkeen.")
      : "") +
    statuses
      .map((name, i) =>
        s.status[i]
          ? p(
              name +
                " · " +
                (s.status[i].end === s.round || (i === 5 && active(i))
                  ? "päättyy"
                  : active(i)
                    ? "jatkuu"
                    : "alkaa"),
            )
          : "",
      )
      .join("") +
    f.effects.map((x) => p(esc(x))).join("") +
    (f.lure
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
      : "") +
    p(
      "Määräaikaiset tilat päättyvät. " +
        (active(4) ? "Vahvistunut palauttaa 1 rasituksen." : ""),
    ) +
    b(
      "Vahvista vaihto ja jatka",
      () =>
        change(
          "Vaihto " +
            s.round +
            (f.lure && d.lured ? " · " + f.lure + " saa 2 rasitusta" : ""),
          () => {
            if (active(4)) s.fatigue = Math.max(0, s.fatigue - 1);
            statuses.forEach((v, i) => {
              if (s.status[i]?.end === s.round || (i === 5 && active(i)))
                delete s.status[i];
            });
            s.round++;
            if (f.lure && !d.lured)
              s.status[5] = { from: s.round, end: s.round };
            delete d.lured;
            delete s.fight;
          },
        ),
      "primary",
      !!f.lure && d.lured == null,
    )
  );
}
const questions = () => [
  "Opitko maailmasta jotain haastavaa, jännittävää tai monimutkaista?",
  "Torjuitko vaaran tai ratkaisitko yhteisön ongelman?",
  "Autoitko toveria kohti tasapainoa tai päätitkö istunnon keskipisteessäsi?",
  s.growthQuestion,
];
function journal() {
  const x = session();
  return (
    titleRow("Päiväkirja") +
    note(
      "Teksti tallentuu kirjoittaessa. Voit palata kesken jääneeseen peliin milloin tahansa.",
    ) +
    (closed()
      ? ""
      : h("Istunto " + (x?.id || 1)) +
        (x ? esc(x.date) : "") +
        [
          "Otsikko",
          "Viimeisin paikka",
          "Henkilöt",
          "Muistiinpanot",
          "Mihin jäimme?",
        ]
          .map((v, i) =>
            input(v, x || d, "j" + i, i > 1 ? "area" : "text", (e) => {
              if (!x) {
                if (!session()) start();
                session()["j" + i] = e.value;
                delete d["j" + i];
                save();
              }
            }),
          )
          .join("") +
        b("Päätä istunto", () => show(endSession), "primary")) +
    h("Hahmo") +
    b(
      "Kehitys" +
        (s.pending
          ? " · " +
            s.pending +
            (s.pending === 1 ? " valinta odottaa" : " valintaa odottaa")
          : ""),
      development,
      "linkrow",
    ) +
    b("Tausta ja sidokset", profile, "linkrow") +
    b(
      N ? "Aiemmat teot ja hyvitykset" : "Tavoitteet ja palkinnot",
      N ? amends : goals,
      "linkrow",
    ) +
    fold(
      "Kampanjan lähtötilanne",
      p(
        "Tiegu, 85 AG. Metalli käy vähiin ja rintama lähestyy kaivoskaupunkia.",
      ),
    ) +
    (s.sessions.some((x) => x.closed) ? h("Aiemmat istunnot") : "") +
    s.sessions
      .filter((x) => x.closed)
      .reverse()
      .map(
        (x) =>
          "<details><summary>Istunto " +
          x.id +
          " · " +
          esc(x.j0) +
          " " +
          esc(x.date) +
          "</summary>" +
          [x.j1, x.j2, x.j3, x.j4].map((y) => p(esc(y))).join("") +
          questions()
            .map((q, i) => p((x.answers[i] ? "✓ " : "○ ") + esc(q)))
            .join("") +
          "</details>",
      )
      .join("") +
    (s.rolls?.length
      ? "<details><summary>Heittoloki</summary>" +
        (s.rolls || [])
          .slice()
          .reverse()
          .map((x) => box(esc(x.line) + p(esc(x.result))))
          .join("") +
        "</details>"
      : "") +
    (s.log.length
      ? fold("Tapahtumat", s.log.map((x) => p(esc(x))).join(""))
      : "")
  );
}
function endSession() {
  const answers = questions().map((_, i) => !!d["end" + i]),
    n = answers.filter(Boolean).length,
    x = session() || d;
  return (
    h("Päätä istunto") +
    note(
      "Valitse kaikki kysymykset, joihin vastaat kyllä. Kukin antaa yhden kasvun. Tyhjä ruutu tarkoittaa ei.",
    ) +
    p("Jo kirjattu kasvu · " + (x.earned || 0)) +
    questions()
      .map((q, i) => check(q, "end" + i))
      .join("") +
    box(
      "Kasvu " +
        s.growth +
        "/4 + " +
        n +
        " → " +
        ((s.growth + n) % 4) +
        "/4 · uusia valintoja " +
        Math.floor((s.growth + n) / 4),
    ) +
    input("Mihin jäimme?", x, "j4", "area") +
    b(
      "Kirjaa kasvu ja päätä istunto",
      () => {
        if (!closed())
          change(
            "Istunto päätetty",
            () => {
              gain(s, n);
              Object.assign(session(), {
                answers,
                closed: true,
                j4: x.j4 || "",
              });
              answers.forEach((_, i) => delete d["end" + i]);
            },
            true,
            summary,
          );
      },
      "primary",
    )
  );
}
function summary() {
  const x = session();
  return box(
    h("Istunto " + x.id + " päättyi") +
      p(esc(x.j4)) +
      p("Kasvu yhteensä " + x.earned + " · Kehitysvalintoja " + s.pending) +
      backup() +
      b(
        "Aloita seuraava istunto",
        () =>
          change(
            "Uusi istunto",
            () => {
              start();
              for (let i = 0; i < 5; i++) delete d["j" + i];
            },
            false,
          ),
        "wide",
      ),
  );
}
function development() {
  show(
    () =>
      h("Kehitys · " + s.pending) +
      (s.pending
        ? b("Opi liike", () => add(true)) +
          Object.keys(s.stats)
            .map((k, i) =>
              b(
                names[i] +
                  " " +
                  sign(s.stats[k]) +
                  " → " +
                  sign(s.stats[k] + 1),
                () =>
                  change(
                    "Kehitys · " + names[i],
                    () => {
                      s.stats[k]++;
                      s.pending--;
                    },
                    false,
                  ),
                "wide",
                s.stats[k] >= 2,
              ),
            )
            .join("") +
          h("Siirrä keskipistettä") +
          centerButtons(true) +
          b(
            "Avaa tasapainon hetki",
            () =>
              change(
                "Hetki avattu",
                () => {
                  s.moment = true;
                  s.pending--;
                },
                false,
              ),
            "",
            s.moment,
          )
        : p("Seuraavaan valintaan " + (4 - s.growth) + " kasvua.")) +
      (s.moment
        ? box(
            esc(s.prompts[2]) +
              b("Käytä hetki", () =>
                change("Tasapainon hetki", () => (s.moment = false)),
              ),
          )
        : "") +
      b("Päätä myöhemmin", hide),
  );
}
function update() {
  if (busy || error) return;
  navigator.serviceWorker.addEventListener(
    "controllerchange",
    () => location.reload(),
    { once: true },
  );
  waiting.postMessage("update");
}
async function install() {
  if (!navigator.serviceWorker) return;
  const reg = await navigator.serviceWorker.register("./sw.js");
  function check() {
    if (reg.waiting && navigator.serviceWorker.controller) {
      waiting = reg.waiting;
      if (!dlg.open && !$("input:focus,textarea:focus")) draw();
    }
  }
  check();
  reg.onupdatefound = () => {
    reg.installing.onstatechange = check;
  };
  await navigator.serviceWorker.ready;
  offline = true;
  if (!dlg.open && !$("input:focus,textarea:focus")) draw();
}
try {
  rec = await openDB();
  sync();
  if (!s.revision || rec.migrated) {
    delete rec.migrated;
    save();
  }
  draw();
  install().catch(console.warn);
  navigator.storage?.persist?.().catch(() => {});
} catch (e) {
  console.error(e);
  $("nav").children[tab].setAttribute("aria-current", "page");
  $("main").innerHTML =
    h("Tallenteen avaaminen epäonnistui") +
    p("Tietoja ei korvattu.") +
    b("Yritä uudelleen", () => location.reload());
}

// A small, deliberately text-only Markdown subset. The checkmark travels with
// its source line through edits, reordering and JSON backup/restore.
const phrasePattern = /^\s*[-*+]\s+(?:\[([ xX])\]\s+)?(.+)$/;
function roleInline(source) {
  return esc(source)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}
function roleSource() {
  return (
    s.notes.roleplay ??
    (N
      ? "# Kun on kiire\n- Katso jalkoihisi. Jää kertoo, mistä he tulivat.\n- Ovi on vartioitu. Ikkuna ei.\n- Odota. Tällä kertaa minä kysyn ensin.\n\n# Kun joku auttaa\n- En ole tottunut tähän. Voisitko silti jäädä?\n- Nuki, mitä sinulle maksetaan? Minulla on kalaa.\n\n# Eleet ja ääni\n**Puhu hiljaa.** Katso ensin uloskäyntiä, sitten puhujaa.\n> Kun haluat luottaa, jätä viimeinen sana toiselle."
      : "# Kun suunnitelma horjuu\n- Kuule, tämä on vasta suunnitelman märkä osa.\n- Nuki, näytä heille mitä eilen harjoiteltiin. Ei sitä toista.\n- Seitsemän askelta riittää. Kuinka leveä se joki olikaan?\n\n# Kun ystävä epäröi\n- Syvimmälläkin merellä on pinta.\n- Minä menen ensin. Pidä sinä varasukat kuivina.\n\n# Eleet ja ääni\n**Oikaise ryhti.** Kysy Nukin mielipidettä vakavana.\n> Kun joku epäilee, vastaa *opettajan äänellä*.")
  );
}
function roleplay() {
  show(rolePage);
}
function rolePage() {
  const lines = roleSource().split(/\r?\n/);
  const phrases = lines
    .map((line) => line.match(phrasePattern))
    .filter(Boolean);
  const said = phrases.filter((m) => m[1]?.toLowerCase() === "x").length;
  function replaceLines(updated) {
    checkpoint();
    s.notes.roleplay = updated.join("\n");
    save();
    const top = dlg.scrollTop;
    panel = rolePage;
    refresh();
    dlg.scrollTop = top;
  }
  return (
    '<div class="role">' +
    h("Roolipeli") +
    row(
      '<strong aria-live="polite">Sanottu ' +
        said +
        " / " +
        phrases.length +
        "</strong>",
      b("Muokkaa", () => show(roleEditor), "selected"),
    ) +
    (lines
      .map((line, i) => {
        const item = line.match(phrasePattern);
        if (item) {
          const used = item[1]?.toLowerCase() === "x";
          return b(
            '<span aria-hidden="true">' +
              (used ? "✓" : "○") +
              "</span><span>" +
              roleInline(item[2]) +
              "</span>",
            () => {
              lines[i] = "- [" + (used ? " " : "x") + "] " + item[2];
              replaceLines(lines);
              dlg
                .querySelectorAll(".phrase")
                [
                  lines.slice(0, i).filter((x) => phrasePattern.test(x)).length
                ]?.focus({ preventScroll: true });
            },
            "phrase " + (used ? "said" : ""),
            false,
            (used ? "Sanottu, peru merkintä" : "Merkitse sanotuksi") +
              " · " +
              item[2],
          );
        }
        if (/^#{1,6}\s/.test(line))
          return "<h3>" + roleInline(line.replace(/^#+\s+/, "")) + "</h3>";
        if (line.startsWith("> "))
          return "<blockquote>" + roleInline(line.slice(2)) + "</blockquote>";
        return line.trim() ? p(roleInline(line)) : "";
      })
      .join("") || p("Lisää ensimmäinen lausahdus Muokkaa-painikkeesta.")) +
    (said
      ? b(
          "Tyhjennä sanottu-merkinnät",
          () =>
            show(
              () =>
                h("Aloita lista alusta?") +
                p("Kaikki tekstit säilyvät.") +
                b(
                  "Tyhjennä merkinnät",
                  () =>
                    replaceLines(
                      lines.map((line) =>
                        line.replace(/^(\s*[-*+]\s+)\[[xX]\]\s+/, "$1[ ] "),
                      ),
                    ),
                  "primary",
                ) +
                b("Peruuta", roleplay),
            ),
          "wide",
        )
      : "") +
    p(
      "Napauta lausahdusta, kun olet sanonut sen. Toinen napautus peruu merkinnän. Merkinnät säilyvät istuntojen välillä.",
    ) +
    "</div>"
  );
}
function roleEditor() {
  const text = roleSource();
  return (
    h("Muokkaa roolipeliä") +
    b("Näytä lausahdukset", roleplay, "primary") +
    '<label>Roolipelimuistio (Markdown)<textarea class="role-editor" data-i="' +
    bind((e) => {
      if (!e.dataset.edited) {
        checkpoint();
        e.dataset.edited = "yes";
      }
      s.notes.roleplay = e.value;
      save();
    }) +
    '">\n' +
    esc(text) +
    "</textarea></label>" +
    box(
      "Aloita lausahdus viivalla ja välilyönnillä. Muut rivit ovat muistiinpanoja." +
        p(
          "# Otsikko\n- Uusi lausahdus\n- [x] Jo sanottu\n**Lihavointi** ja *kursiivi*\n> Vinkki eläytymiseen",
        ),
    ) +
    p("Tallentuu automaattisesti. Myös tyhjä muistio säilyy.")
  );
}
