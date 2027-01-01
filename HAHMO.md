# Lisää oma hahmosivu

Saat oman osoitteen, aloitusnäytön kuvakkeen ja paikallisen tallennuksen. Hahmon luomiseen riittää yksi komento. Noppia, taistelua tai tallennusta ei tarvitse kopioida.

## Anna tämä tehtävä agentillesi

Vaihda esimerkin tunnus ja nimi sekä liitä hahmon tiedot. Mallin Aava ei ole julkaistu hahmo.

> Lue CastleStream/Avatar_legends-repon main-haaran AGENTS.md ja HAHMO.md. Luo uudessa haarassa hahmo komennolla `python new_character.py aava "Aava"`. Täytä hahmon oma kansio antamieni tietojen mukaan. Käytä alkuperäistä PNG-kuvaa sellaisenaan, jos toimitan kuvan. Kerro, mitkä tiedot jätit oletuksiksi. Toteuta hahmon erikoissäännöt omassa character.js-tiedostossa. Käytä yhteisiä pelitoimintoja. Pidä yhteiset parannukset erillisessä muutosehdotuksessa. Testaa oma hahmo myös puhelinleveydellä ja offline-tilassa. Anna testitulokset, paikallinen osoite ja julkaisun jälkeinen osoite. Valmistele pull request main-haaraan. Älä julkaise sivustoa.

Hyödyllisiä lähtötietoja ovat nimi, kutsumanimi, hahmokirja, tausta, ominaisuudet, periaatteet, keskipiste, liikkeet, tekniikat tasoineen, kasvukysymys, ulkoasu ja repliikit. Kaikki repoon päätyvä on julkista. Älä anna agentille pelitallennetta julkaistavaksi.

## Tee itse

1. Avaa [repo](https://github.com/CastleStream/Avatar_legends). Jos sinulla ei ole kirjoitusoikeutta, paina GitHubissa **Fork**. Kloonaa oma kopiosi. Jos olet yhteistyökumppani, voit kloonata alkuperäisen repon. Aloita ajantasaisesta `main`-haarasta.
2. Aja repon juuressa seuraavat komennot. Esimerkki on Linuxille ja macOS:lle. Windowsin PowerShellissä aktivointi on `.venv\Scripts\Activate.ps1`. Python 3.12 riittää sivun rakentamiseen riippuvuuksineen.

```sh
git switch -c hahmo/aava
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python new_character.py aava "Aava"
```

3. Muokkaa vain kansiota `characters/aava/`. Käytä pysyvänä tunnuksena 1–48 pientä kirjainta a–z, numeroa tai väliviivaa. Aloita kirjaimella. Nimi saa sisältää ääkkösiä ja välilyöntejä. Komento ei korvaa olemassa olevaa hahmoa.
4. Rakenna ja käynnistä. Avaa [paikallinen Aava](http://127.0.0.1:4173/Avatar_legends/aava/) omalla tunnuksellasi.

```sh
python build.py
python serve.py
```

5. Aja muokkauksen jälkeen `python build.py` uudelleen toisessa päätteessä. Lataa sivu uudelleen ja hyväksy **Uusi versio saatavilla**. Alkutietojen kokeiluun käytä uutta selainprofiilia. Tallentunut peli voittaa alkutiedot. Älä poista oikean pelin tietoja testausta varten.
6. Aja [testit](README.md#kehitys) ja tarkista oma hahmosi. Tallenna muutos omaan haaraasi.

```sh
git add characters/aava
git diff --cached --stat
git commit -m "Lisää Aavan hahmosivu"
git push -u origin hahmo/aava
```

7. Valitse GitHubissa **Compare & pull request**. Kohde on **CastleStream/Avatar_legends → main**. Kerro muutokset ja mitä testasit. Kun ylläpitäjä on yhdistänyt ja julkaissut muutoksen, osoite on `https://castlestream.github.io/Avatar_legends/aava/`. Pelkkä fork tai pull request ei julkaise sivua tähän osoitteeseen.

## Mitä muokkaan?

| Tiedosto hahmon kansiossa | Sisältö |
|---|---|
| `character.json` | Uuden pelin tiedot, neljä ominaisuutta, periaatteet, kasvukysymys ja tekniikat. `prompts` sisältää kaksi sidoskysymystä ja kehityskysymyksen. |
| `profile.json` | `color` on tumma pääväri ja kuvakkeen väri, `alt` kuvan kuvaus, `help` Peli-välilehden oma ohje ja `moves` omat liikekortit. `sides` voi antaa periaatteille kaksi suomenkielistä näyttönimeä. |
| `art.png` | Valinnainen hahmokuva. Lisää oma PNG sellaisenaan. Ilman kuvaa näkyy aaltoikoni. |
| `roleplay.md` | Roolipelin lähtöteksti. Aloita merkittävä lause merkkijonolla `- `. Pelaajan oma muokattu versio säilyy päivityksissä. |
| `theme.css` | Vain tämän hahmon tyylit yhteisten jälkeen. Esimerkiksi `body { --ink: #75391c; --dark: #492310; --light: #fff0dc; }`. |
| `character.js` | Valinnainen oma toiminnallisuus. Jätä pohjan tiedosto paikalleen, vaikka et tarvitsisi lisätoimintoja. |

### Liikkeet ilman ohjelmointia

Vaihda `profile.json`-tiedoston `moves`-arvoksi esimerkiksi seuraava lista. Kaksi ensimmäistä liikettä näkyvät pikanappeina, kaikki löytyvät Liikkeistä. Ilman `stat`-arvoa kortti on ohje. Heittokortin `cost` veloitetaan vasta vahvistuksessa. Valitse ominaisuus joukosta `creativity`, `focus`, `harmony` ja `passion`.

```json
[
  {"name": "Tuulen kutsu", "text": "Tarkkaile tuulta.", "stat": "focus", "cost": 1},
  {"name": "Reittimuisti", "text": "Muista aiemmin kulkemasi reitti."}
]
```

### Tekniikat

Vaihda `character.json`-tiedoston `techniques`-arvoksi lista. Lähestymistavat ovat `defend`, `attack` ja `evade`. Tasot ovat `learned`, `practiced` ja `mastered`. Käytä kentässä `cost` vain perushintaa. Sovellus lisää opitun tekniikan lisärasituksen itse. Esimerkit ovat keksittyjä.

```json
[
  {"name": "Pyörre", "text": "Siirrä kohdetta askel sivuun.", "approach": "attack", "level": "mastered", "cost": 1}
]
```

### Oma pelitoiminto

Tämä esimerkki lisää Peli-sivulle laskurin. Se käyttää yhteistä automaattitallennusta, lokia, kumoamista ja varmuuskopioita. Korvaa oman kansion `character.js` tällä, jos tarvitset vastaavan toiminnon.

```js
export default function character({ s, b, change }) {
  return {
    game: () => b("Lisää onnistuminen · " + (s.notes.wins ?? 0), () =>
      change("Onnistuminen", () => {
        s.notes.wins = (s.notes.wins ?? 0) + 1;
      })
    ),
  };
}
```

Pidä julkaisun jälkeen tunnus, tallennuksen kenttätyypit ja alkutekniikoiden järjestys vakaina. Lisää kesken kampanjan opitut tekniikat pelin **Liikkeet → Lisää** -toiminnolla. Jos vanhoja tallenteita pitää muuttaa, katso [agenttiohje](AGENTS.md). Ota varmuuskopio ennen muutosta.
