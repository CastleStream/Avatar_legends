# Ohje tässä repossa työskentelevälle agentille

Lue [HAHMO.md](HAHMO.md) ja [README.md](README.md) ennen muutoksia. Käyttöliittymä ja ohjeet ovat suomeksi. Repon päähaara on `main`. Säilytä työpuussa olevat käyttäjän muutokset. Tee työ omassa haarassa ajantasaisen päähaaran pohjalta.

## Valitse oikea paikka

- Lisää hahmo komennolla `python new_character.py tunnus "Nimi"`. Muokkaa vain `characters/tunnus/`-kansiota ja sen tarvitsemia testejä. Tarkista ettei esimerkkitekstiä jää vahingossa. Älä kopioi toisen pelaajan tietoja, kuvia tai erikoissääntöjä.
- Kaikille kuuluva parannus tehdään kerran `core/`-kansiossa. Pidä se erillään hahmolisäyksestä omana muutoksena. Käyttöliittymä on `app.js`, yhteiset laskentasäännöt `rules.js`, tallennus `store.js`, tyylit `style.css` ja offline-välimuisti `sw.js`. Älä haaraudu hahmon tunnuksen, näyttönimen tai tekniikan nimen perusteella yhteisessä koodissa.
- `template/` on uusien hahmojen pohja. Sen muuttaminen vaikuttaa myöhemmin luotaviin hahmoihin. `build.py` löytää kaikki hahmokansiot ja tekee niistä erilliset paketit. Älä pidä testihahmoja varsinaisessa `characters/`-kansiossa. Älä muokkaa `dist/`-hakemistoa tai `gh-pages`-haaraa käsin.
- Julkaisu on julkinen. Älä lisää salaisuuksia, yksityisiä tallenteita, tarpeettomia ulkoisia kutsuja, seurantaa tai hahmoluetteloa sovellukseen. Sivut jakavat saman selainalkuperän. Omat osoitteet eivät ole käyttöoikeusraja. Käsittele kaikkea JavaScriptiä luotettuna sovelluskoodina ja tarkista riippuvuudet. Käytä kuvituksia sellaisinaan ja vain luvalla.

## Laajennusrajapinta

`core/app.js` kutsuu `sync()`-funktiosta hahmon moduulin oletusfunktiota aina kun tallenne vaihtuu. Palauta objekti. Kaikki sen toiminnot ovat valinnaisia. Rakennus kopioi moduulin nimellä `./character.js` yhteisten moduulien viereen. Käytä ensisijaisesti dataa ja nykyisiä toimintoja. Älä tuo toista hahmoa tai lisää verkkoriippuvuutta.

- `s` on tallenne, `t` tasapaino ja `d` keskeneräiset kentät. `change(viesti, muutos)` kirjaa pelitapahtuman ja tallentaa sen. Kolmas argumentti `false` sopii hallinnolliseen korjaukseen. Älä muuta tilaa renderöinnissä. Älä säilytä viitteitä moduulin globaalissa tilassa. Käytä `esc`-funktiota tekstille HTML:ssä. Ota käyttöön vain tarvittavat apufunktiot. Katso `sync()` ja HAHMO.md:n esimerkki.
- `quick()`, `game()`, `alerts()`, `battle()` ja `journal()` palauttavat HTML-merkkijonoja. `cards(own)` rekisteröi haettavan kortin kutsulla `own(nimi, hakusanat, kuvaus, avaa)`. `profileFields` nimeää ylimääräiset taustakentät. Hahmon omat tekstit voi yleensä toteuttaa `profile.json`-tiedostossa.
- `techniques` käyttää avaimena lähtötekniikan `originalName`- tai `name`-arvoa. Katso Kaiton `fields`, `warning` ja `apply` sekä Nerin `cost`, `endRound` ja `approachStats`. Yhteinen moottori tarkistaa valinnat ja veloittaa hinnan. Testaa myös peruutus ja nopea kaksoisnapautus.
- Valinnaiset asetukset `profile.json`-tiedostossa ovat `profileFields` (taustakenttien otsikot), `personalNotes` (oma muistio) ja `autoPractice` (ensimmäinen käyttö nostaa opitun tekniikan harjoitelluksi). Katso Riniltä `theme()` (sivun data-theme), `afterChange(before)` (muutoksen jälkikäsittely ennen tallennusta), `moveBonus(i)` (kortin lisäarvo), `moveAdjustment(i, alt)` (heiton kentät, ominaisuus, lisäarvo ja vaikutus), `approachChoices(a)` (lisäheitot hintoineen) ja `fightActions(f)` (toiminnot vaihdon aikana). Avaa perusliike kutsulla `move(i)`. Aja näitä muokatessasi myös `python pair_test.py`.
- Jos tarvitaan uusi laajennuskohta, tee yleiskäyttöinen valinnainen toiminto, dokumentoi se ja testaa myös hahmo ilman toteutusta. Yhteisiä ominaisuuksia ei kopioida hahmokohtaisiin moduuleihin.

## Säilytä tallenteet ja offline-peli

- Kansion nimi on pysyvä osoite, manifestin tunnuksen osa ja IndexedDB-avaimen `tiegu-<tunnus>` loppuosa. Älä vaihda vanhoja polkuja, `schemaVersion`-arvoa, tietokannan nimeä tai tekniikoiden indeksejä ilman hallittua siirtoa. Pidä sovelluskohtainen välimuisti ja palvelutyöntekijän rajaus. Sivun pitää sisältää vain oman hahmon aineisto.
- `character.json` määrittää myös tallenteen rakenteen. Oletusarvojen muokkaus ei päivitä olemassa olevaa peliä. Lisää uusi valinnainen arvo tarvittaessa `s.notes`-objektiin omalla nimellä ja anna puuttuvalle arvolle oletus. Pidä `notes.roleplay` tekstinä. Älä korvaa muokattua sisältöä.
- Rakennemuutoksessa toteuta idempotentti nimetty vienti `migrate(s, base)` ja tarvittaessa `validateSave(s, helpers)` hahmomoduuliin. Katso Nerin esimerkki. Tarkista vanhat JSON-varmuuskopiot, kumoaminen, istuntokopiot ja palautus. Yhteinen siirto kuuluu `core/store.js`-tiedostoon. Älä nollaa epäkelpoa tallennetta.

## Ennen luovutusta

1. Rakenna `python build.py`. Aja `node --test rules.test.mjs` ja `python character_test.py`. Jälkimmäinen käyttää kahta tilapäistä hahmoa. Tarkista lisäksi muokkaamasi oikea hahmo. Avaa kaikki välilehdet 320 ja 390 pikselin leveyksillä, tee kirjaus, lataa uudelleen ilman verkkoa ja tarkista varmuuskopion palautus erillisessä selainprofiilissa.
2. Aja yhteisen muutoksen jälkeen kaikki README:n testit. Tarkista vanhasta julkaisusta päivitys asettamalla `PREVIOUS_DIST` osoittamaan aiemman `gh-pages`-haaran purettuun juureen ennen `python update_test.py`-komentoa. Tarkista, että Nerin ja Kaiton kuvat ja erikoissäännöt säilyvät. Lisää muuttuneelle käyttäytymiselle toistettava testi.
3. Tarkista `git status --short` ja `git diff --check`. Älä lisää generoituja tiedostoja, omia varmuuskopioita tai ylimääräisiä hahmoja. Kerro testit, rajaukset, oletukset ja mahdolliset siirrot. Kohdista muutosehdotus alkuperäisen repon `main`-haaraan. Fork riittää ilman kirjoitusoikeutta. Julkaise vain erillisellä valtuutuksella README:n mukaisesti.
