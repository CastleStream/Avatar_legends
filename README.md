# Tiegu · 85 AG

Suomenkielinen Avatar Legends -hahmolomakesovellus. Jokaisella hahmolla on oma osoite, oma ulkoasu ja omat pelitiedot. Käyttö ei vaadi tiliä.

**[Luo oma hahmosivu](HAHMO.md)** · **[Anna työ agentille](HAHMO.md#anna-tämä-tehtävä-agentillesi)** · **[Agentin työohje](AGENTS.md)**

Luo hahmo repon juuressa esimerkiksi komennolla `python new_character.py aava "Aava"`. Täytä `characters/aava/`, rakenna `python build.py` ja käynnistä `python serve.py`. Tunnus on esimerkki. [Ohje](HAHMO.md) kattaa asennuksen, oman hahmon erikoissäännöt ja muutosehdotuksen GitHubissa.

- `core/` sisältää kaikkien yhteiset toiminnot. Yksi korjaus päivittyy jokaiseen hahmosivuun seuraavassa julkaisussa.
- `characters/<tunnus>/` sisältää vain kyseisen hahmon tiedot, kuvan, värit, repliikit ja tarvittavat erikoissäännöt.
- `template/` toimii uusien hahmojen pohjana. Uuden hahmon vuoksi ei tarvitse muokata yhteistä hahmoluetteloa.

## Peliosoitteet

- [Kaito](https://castlestream.github.io/Avatar_legends/kaito/)
- [Neri](https://castlestream.github.io/Avatar_legends/neri/)
- [Shen eli Lattia](https://castlestream.github.io/Avatar_legends/shen/)
- [Rin](https://castlestream.github.io/Avatar_legends/rin/)

Lähdekoodi, ohjeet ja testit ovat `main`-haarassa. Aiempi `tiegu-sovellus` jää vanhoja viittauksia varten. Tee uudet muutokset ja pull requestit `main`-haaraan. GitHub Pages julkaisee `gh-pages`-haaran juuren.

Sivut sisältävät julkiset alkutiedot ja fiktiivisen taustan. Hakukoneille annettu noindex-ohje ei rajoita pääsyä. Tallenteet jäävät paikallisiksi. Älä julkaise omia varmuuskopioita.

## Pikaohje

Avaa oma osoite puhelimen tavallisessa selaimessa. Lisää sivu aloitusnäyttöön selaimen valikosta tai iPhonella Safarin jakovalikosta. Avaa kuvake ensimmäisen kerran verkossa. Tarkista **Valmis offline-peliin**. Pysy samassa kuvakkeessa.

- **Ohje** avaa juuri sen välilehden ohjeet, jolla olet. Ohjeen lukeminen ei muuta pelitilannetta.
- **Peli** näyttää laskurit ja omat toiminnot. Napauta laskurin nimeä lukeaksesi ohjeen. Plus ja miinus muuttavat arvoa heti. Kynä muuttaa ominaisuuksia. Korjaa virhe valitsemalla **Kumoa**. Automaattista maksua ei kirjata toista kertaa.
- **Liikkeet** sisältää haun ja tähdellä kiinnitettävät suosikit. Kirjaa fyysisten noppien summa ennen muuntimia tai käytä sovelluksen noppia.
- **Taistelu** alkaa lähestymistavasta. Napauta lähestymistavan ominaisuutta avataksesi heittoikkunan. Heitä kerran tai syötä kahden oman nopan summa. Lisämuuntimet löytyvät kohdasta **Tilannemuunnin ja pöydän päätös**. Tuloksen jälkeen näet suoraan tekniikat ja jäljellä olevat valinnat. Kortin avaaminen ei maksa mitään. Vahvista käyttö tekniikan kortista. Kirjaa ulkopuoliset vaikutukset pöydässä. Vahvista vaihdon loppu.
- **Päiväkirja** tallentaa muistiinpanot kirjoittaessa. Istunnon päättäminen kokoaa kasvun. Aloita seuraava istunto yhteenvedosta.
- **Valikko** avaa jakamisen, varmuuskopiot ja asetukset. Linkki vie alkutietoihin uudessa selaimessa. Tallenna JSON-tiedosto istunnon lopussa puhelimen ulkopuolelle. Tuo se laitetta, selainta tai osoitetta vaihtaessa. Tietojen tyhjennys voi poistaa paikallisen pelin. Pilvisynkronointia ei ole.

## Shenin ja Rinin omat toiminnot

**Shen** · Valitse **Pahe** ja päätä, toimitko yksin vai ystävän kanssa. Sovellus siirtää tasapainoa jo ennen heittoa. Kesken jäänyttä pahetta voi jatkaa Peli-sivulta. **Arvo loukkaus** antaa yhden repliikin. Kun käytät Sweep the Legiä, valitse vastustajan rasituksen ja merkittyjen tunnetilojen yhteismäärä ennen iskua.

**Rin** · Avaa vihollinen ja tavoite napauttamalla **Woong**. Kun taistelet omaa vihollistasi vastaan, valitse Taistelu-sivulta **Taistelen vihollistani vastaan** kerran taistelun alussa. Jätä valinta päälle vaihtojen välillä. Hyökkäysheiton jälkeen voit merkitä Vihaisen ja käyttää lisätekniikan myös hudilla. Tee vaihtaa näkymän väriä.

Molemmilla **Päiväkirja → Omat muistiinpanot** tallentuu paikallisesti ja sisältyy varmuuskopioon. Opittu tekniikka nousee ensimmäisen käytön jälkeen automaattisesti harjoitelluksi. Merkitse tekniikka hallituksi, kun opettajan ehto täyttyy.

## Roolipeli ja lausahdukset

Napauta yläreunan **Roolipeli**-painiketta millä tahansa välilehdellä. Jokaisella hahmolla on oma muokattava esimerkkilista. Napauta lausetta merkitäksesi sen sanotuksi. Napauta uudelleen peruuttaaksesi. Merkinnät säilyvät istuntojen välillä, kunnes poistat ne. Myös tyhjäksi muokattu muistio tallentuu.

Kun muistiossa on vähintään viisi otsikkoa, **Siirry kohtaan** vie suoraan valitsemaasi tilanteeseen. Jos haluat lausahdukselle oman esitysohjeen, kirjoita lainaus lihavoituna ja jatka ohjeella samalla rivillä. Esimerkiksi `- **”Anna mennä.”** Nyökkää oppilaalle.` näyttää ohjeen repliikin alla. Sanotuksi merkitseminen yliviivaa vain repliikin.

Valitse **Muokkaa**, liitä teksti ja valitse **Näytä lausahdukset**. Tuettu Markdown-osajoukko näkyy tässä esimerkissä.

```md
# Kun neuvottelu pysähtyy
- Anna minun kokeilla.
- [x] Tuuli kääntyi jo.
> Hengitä hitaasti ennen vastausta.
**Ele** ja *äänenpaino*
```

Jokainen listan rivi on erikseen merkittävä lausahdus. Tavalliset tekstirivit sopivat eleisiin ja muihin muistiinpanoihin. HTML näytetään tekstinä. Muistio sisältyy omaan JSON-varmuuskopioon.

## Viestipohjat

**Kaito**

Tässä on Kaiton hahmolomake! Avaa https://castlestream.github.io/Avatar_legends/kaito/ puhelimesi selaimessa, lisää sivu aloitusnäyttöön ja avaa se kerran kuvakkeesta verkossa. Käytä samaa kuvaketta jatkossakin. Tiedot tallentuvat puhelimeesi. Ota istunnon lopuksi varmuuskopio valikosta.

**Neri**

Tässä on Nerin valmis hahmolomake! Avaa https://castlestream.github.io/Avatar_legends/neri/ puhelimesi selaimessa, lisää sivu aloitusnäyttöön ja avaa se kerran kuvakkeesta verkossa. Käytä jatkossa samaa kuvaketta. Muutokset tallentuvat omaan puhelimeesi. Ota istunnon lopussa varmuuskopio valikosta.

## Kehitys

Käytössä ovat Python 3.12, Pillow, Playwright, Node 24 ja Chromium. Selaimessa ei ole ulkoisia ajonaikaisia riippuvuuksia. Kuvitukset kopioidaan sellaisinaan. Selaintestit käyttävät järjestelmän Chromiumia, jos se on saatavilla.

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python -m playwright install chromium
python build.py
python serve.py
```

Avaa kehityksessä polku /Avatar_legends/neri/ tai /Avatar_legends/kaito/ paikallisen palvelimen portissa 4173. Testaa toisessa päätteessä samassa virtuaaliympäristössä.

```sh
node --test rules.test.mjs
python character_test.py
python pair_test.py
python smoke.py
python resilience.py
python combat_test.py
python audit_test.py
python ui_test.py
python role_test.py
python update_test.py
```

WebKit-testausta varten asenna Playwrightin WebKit ja käytä selaintestien edessä ympäristömuuttujaa WEBKIT=1.

## Julkaisu ylläpitäjälle

Tarkista myös hahmokohtainen JavaScript ennen yhdistämistä. Sivut toimivat samassa selainalkuperässä. Erilliset tallennusavaimet estävät pelitietojen tahattoman sekoittumisen, mutta ne eivät estä haitallista koodia lukemasta muita tallenteita.

Yhdistä hyväksytty muutosehdotus `main`-haaraan. Julkaisu vaatii ylläpitäjän komennon. Käytä alkuperäistä repoa, jossa `origin` on CastleStream/Avatar_legends. Aja testit yhdistetyllä versiolla. Tarkista julkaisun tiedostolista ennen viimeistä komentoa.

```sh
git switch main
git pull --ff-only origin main
python publish.py
python publish.py --push
```

Julkaisukomento tarkistaa puhtaan työpuun ja sen, että käytössä on GitHubin `main`-haaran uusin versio. Se rakentaa kaikki hahmot, estää vanhan sivun tahattoman poistamisen ja päivittää `gh-pages`-haaran historiaa ylikirjoittamatta. Asetus GitHubissa on **Settings → Pages → Deploy from a branch → gh-pages → / (root)**. Tarkista GitHubin Pages-julkaisun valmistuminen ennen linkin jakamista. Avaa vanha hahmosivu verkossa ja valitse **Uusi versio saatavilla**, kun sovellus tarjoaa päivitystä. Osoite säilyy.

## Vaihtoehtoinen julkaisu

Cloudflare Pagesin vaihtoehtoinen juurijulkaisu syntyy komennolla `BASE='' python build.py`. Lataa Tiegu-julkaisu.zip Cloudflaren Workers & Pages -kohdassa Pages-projektin Direct Upload -valinnalla ja lisää tuotantotunnukseen /kaito/ tai /neri/. Palauta GitHubin polkuasetukset ajamalla tavallinen rakennuskomento uudestaan.
