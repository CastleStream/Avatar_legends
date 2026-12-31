# Tiegu · 85 AG

Kaksi suomenkielistä Avatar Legends -hahmolomaketta. Hahmot avautuvat omilta poluiltaan. Etusivulla ei ole pelaajaluetteloa. Käyttö ei vaadi tiliä.

## Peliosoitteet

- [Kaito](https://castlestream.github.io/Avatar_legends/kaito/)
- [Neri](https://castlestream.github.io/Avatar_legends/neri/)

GitHub Pages julkaisee gh-pages-haaran juuren. Lähdekoodi ja testit ovat tiegu-sovellus-haarassa.

Sivut sisältävät julkiset alkutiedot ja fiktiivisen taustan. Hakukoneille annettu noindex-ohje ei rajoita pääsyä. Tallenteet jäävät paikallisiksi. Älä julkaise omia varmuuskopioita.

## Pikaohje

Avaa oma osoite puhelimen tavallisessa selaimessa. Lisää sivu aloitusnäyttöön selaimen valikosta tai iPhonella Safarin jakovalikosta. Avaa kuvake ensimmäisen kerran verkossa. Tarkista **Valmis offline-peliin**. Pysy samassa kuvakkeessa.

- **Peli** näyttää laskurit ja omat toiminnot. Napauta nimeä laskurin ohjeeseen. Kynä muuttaa ominaisuuksia. Korjaa virhe valitsemalla **Kumoa**. Automaattista maksua ei kirjata toista kertaa.
- **Liikkeet** sisältää haun ja tähdellä kiinnitettävät suosikit. Kirjaa fyysisten noppien summa ennen muuntimia tai käytä sovelluksen noppia.
- **Taistelu** alkaa lähestymistavasta. Ratkaise se kerran ja valitse tekniikat. Kirjaa ulkopuoliset vaikutukset pöydässä. Vahvista vaihdon loppu.
- **Päiväkirja** tallentaa muistiinpanot kirjoittaessa. Istunnon päättäminen kokoaa kasvun. Aloita seuraava istunto yhteenvedosta.
- **•••** avaa jakamisen, varmuuskopiot ja asetukset. Linkki vie alkutietoihin uudessa selaimessa. Tallenna JSON-tiedosto istunnon lopussa puhelimen ulkopuolelle. Tuo se laitetta, selainta tai osoitetta vaihtaessa. Tietojen tyhjennys voi poistaa paikallisen pelin. Pilvisynkronointia ei ole.

## Roolipeli ja lausahdukset

Napauta yläreunan lainausmerkkiä tai valitse Päiväkirjasta **Roolipeli ja lausahdukset**. Molemmilla hahmoilla on oma muokattava esimerkkilista. Napauta lausetta merkitäksesi sen sanotuksi. Napauta uudelleen peruuttaaksesi. Merkinnät säilyvät istuntojen välillä, kunnes poistat ne. Myös tyhjäksi muokattu muistio tallentuu.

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

Käytössä ovat Python 3.12, Pillow, Playwright, Node 24 ja Chromium. Selaimessa ei ole ulkoisia ajonaikaisia riippuvuuksia. Kuvitukset kopioidaan sellaisinaan. Hahmopohjat ovat erillisiä JSON-tiedostoja. Säännöt ovat tiedostossa rules.js, käyttöliittymä tiedostossa app.js ja IndexedDB-käsittely tiedostossa store.js.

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
python smoke.py
python resilience.py
python combat_test.py
python audit_test.py
python role_test.py
python update_test.py
```

WebKit-testausta varten asenna Playwrightin WebKit ja käytä selaintestien edessä ympäristömuuttujaa WEBKIT=1. Rakenna GitHubiin komennolla `python build.py`. Vie vain dist-kansion sisältö gh-pages-haaran juureen. Säilytä myös .nojekyll. Julkaise päivitykset samaan paikkaan.

Cloudflare Pagesin vaihtoehtoinen juurijulkaisu syntyy komennolla `BASE='' python build.py`. Lataa Tiegu-julkaisu.zip Cloudflaren Workers & Pages -kohdassa Pages-projektin Direct Upload -valinnalla ja lisää tuotantotunnukseen /kaito/ tai /neri/. Palauta GitHubin polkuasetukset ajamalla tavallinen rakennuskomento uudestaan.
