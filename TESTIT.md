# Tiegun testiraportti

Testikohteena oli rakennettu GitHub Pages -versio paikallisessa palvelimessa hakemistopolulla /Avatar_legends/. Chromium ja Playwright ajoivat testit eristetyissä selainprofiileissa kosketustuki käytössä. Puhelinkoot olivat simulaatioita. WebKitin lataus estyi verkkokäytännön vuoksi. Fyysistä puhelinta, iOS:n kotinäyttöasennusta, käyttöjärjestelmän jakovalikkoa tai julkista sivustoa ei testattu.

Neljä Node-sääntötestiä sekä smoke.py, combat_test.py, resilience.py, update_test.py, audit_test.py, role_test.py ja ui_test.py läpäisivät tarkistukset. Taulukossa eritellään toteutunut kattavuus.

| Hyväksymistapaus | Havainto |
|---|---|
| Laskurit ja nimi | 2/5 ja 2/4 näyttivät kolme vapaata ja kaksi puuttuvaa. Arvot säilyivät. Ice Spear palautti yhden Jääpuikkojen heitto -kortin. |
| Puhdas puhelin | Uusi selainprofiili aloitti omasta nollatilanteesta. Jakokentässä oli pelkkä hahmo-osoite. |
| Molemmat samalla puhelimella | Luovuus, Intohimo ja muistiinpanot säilyivät erillään samassa selainkontekstissa. Manifestien polut ja kuvat tarkistettiin tiedostoista. Kuvakkeiden käynnistys oikeassa puhelimessa jäi testaamatta. |
| Lentotila | Välilehti suljettiin ja avattiin ilman verkkoa. Koko tallenne vastasi aiempaa, myös tekniikka, tasapaino, tunnetila, muistiinpanot ja keskeneräinen vaihto. Uusi muutos säilyi uudelleenlatauksessa. |
| Nuki ja suunnitelma | Summalla 6 saatiin 5, 8 ja syyllisenä 6. Nuki maksoi yhden. Suunnitelma tuotti kaksi pistettä, käytön jälkeen yksi. |
| Teräsmieli | Sääntötesti tarkisti nollan, yhden, kaksi, yliviivauksen ja neutraalin tasapainon. |
| Tekniikkatasot | Tuloksella 8 Yhteispeli ja Jääpuikkojen heitto olivat käytettävissä. Houkuttelu vaati tason vaihdon hallituksi. Vastaamaton kysymys säilyi ja myönsi Etulyöntiaseman. |
| Hinta ja kaksoisnapautus | Rasituksella 4 tavalliseen kohteeseen puuttui yksi. Haitatun kohteen käyttö kahdella peräkkäisellä ohjelmallisella painalluksella veloitti kerran. Kumoa palautti hinnan ja valinnan. |
| Hyvitys ja lukot | Yksi lukko avautui, käyttö pysyi kulutettuna. Lahja myönnettiin vasta keskipisteestä ja vain kerran. |
| Istunnon lopetus kahdesti | Kahden kutsun jälkeen 3 + 2 antoi yhden kehitysvalinnan ja 1/4 kasvua. Seuraava istunto palautti Hyvityksen ja säilytti rasituksen sekä vaihdon. |
| Palautus ja virheet | JSON siirtyi uuteen profiiliin. Pelitietoja verrattiin ilman uuden tallennuksen aikaa ja revisionumeroa. Väärä hahmo, liian uusi versio ja mahdoton rasitus hylättiin. Vanha välilehti ei voinut ylikirjoittaa. Simuloidusta kirjoitusvirheestä palauduttiin uudelleenyrityksellä. Päivitys odotti käyttäjää ja säilytti tallenteen. |
| Pienet näytöt | 320, 360, 390 ja 430 × 844. Molempien hahmojen neljän välilehden sekä arvomuokkauksen, valikon, laskuriohjeiden ja yhden erikoistoiminnon leveys tarkistettiin. Kaikkia mahdollisia tekstisuurennuksia, näppäimistöjä tai paneeliyhdistelmiä ei käyty läpi. |

Kuvituksia verrattiin alkuperäisiin tiedostoihin tavutasolla. Molemmille ZIP-paketeille tehtiin eheystarkistus. Käyttöliittymäpäivityksen julkaisuhaaran tunniste on 7c4d144. Katso [auditointi](AUDITOINTI.md) ja sen rajaukset.

## Käyttöliittymäpäivityksen tarkistukset

- ui_test.py avasi kummankin hahmon kaikkien neljän välilehden ohjeet, tarkisti niiden mahtumisen ruudulle ja vertasi tallennetta ennen ja jälkeen. Lisäksi testattiin puhelimen paluutoiminto, tyhjän hakutuloksen käsittely, huti, tasapainosiirto, tekniikan käyttö ja vaihdon päättäminen.
- smoke.py tarkisti, että kaksi peräkkäistä tekniikan vahvistusta kuluttavat rasituksen vain kerran ja kumoaminen palauttaa tilanteen. Aiemmassa kehitysversiossa jälkimmäinen vahvistus pääsi läpi. Korjatussa versiossa suljetun ikkunan tapahtumat ohitetaan ja tekniikan ehdot tarkistetaan vielä ennen käyttöä.
- update_test.py ajettiin myös käyttäen lähtöversiona julkaisua 57f5541. Muistiinpanot, rasitus ja keskeneräinen taistelu säilyivät. Päivitys testattiin myös offline-tilassa uudelleenlatauksen jälkeen.

## Laajennettu auditointi

- Vanhan version kolme virhettä toistettiin Chromiumissa. Uudessa versiossa audit_test.py tarkisti tekstin kumoamisen, kasvun yhteenvedon, keskeytetyn Hyvityksen vaikutuksen hyökkäykseen ja lukon ylityksen.
- role_test.py tarkisti Markdownin tekstimuotoilun, HTML:n käsittelyn tekstinä, kaksi samannimistä riviä, merkintöjen poistamisen, tyhjän muistion, hahmojen erillisyyden, varmuuskopion palautuksen, offline-muutokset ja taistelun jatkumisen.
- update_test.py ajettiin myös ympäristömuuttujalla PREVIOUS_DIST, jonka arvona oli julkaisuhaaran f54e146 purettu hakemisto. Päivitys säilytti koko pelitilan muistiinpanoineen. Roolipelisivu avautui päivityksen jälkeen myös ilman verkkoa.
- Neljän selaimen samanaikainen ensimmäinen ajo ylitti 2,5 sekunnin käynnistysajan. Tarkistukset ajettiin uudelleen pienemmällä rinnakkaisuudella ja 12 sekunnin odotusrajalla. Lopullisissa ajoissa ei havaittu JavaScript-virheitä.

## Toteutusvalinnat

- Käytössä ovat selaimen omat JavaScript-moduulit, IndexedDB ja Service Worker. Erillistä sovelluspalvelinta tai pakettiriippuvuuksia puhelimessa ei tarvita.
- Pelinjohtajan harkintaa edellyttävät vaikutukset ja toisiin hahmoihin kohdistuvat seuraukset ratkaistaan pöydässä. Tilojen tilannekohtaisia vaikutuksia voi kirjata heittomuuntimilla, tilapainikkeilla ja poikkeuskentällä.
- Tyhjässä lähtöprojektissa ei ollut vanhaa tallennemuotoa. Tuonti tukee sovelluksen omaa versiota 1 ja tunnistaa Ice Spear -nimen. Muista aiemmista sovelluksista siirtämistä ei ole todennettu.
- Päähakemisto ei listaa hahmoja. Hahmokohtainen pelitila ei siirry linkissä. Varmuuskopiot ovat selväkielisiä ja ne on syytä säilyttää yksityisesti.

## Yhteinen sovellus ja uudet hahmot

- `character_test.py` luo erillisessä tilapäishakemistossa kaksi hahmoa. Se tarkistaa tunnusvirheet, ylikirjoituksen eston, virheellisen liikkeen hylkäyksen, vanhojen tiedostojen poistumisen, paketin, manifestit ja hahmokohtaisen välimuistiversion. Uuden hahmon lisäys jätti vanhat paketit muuttumatta. Yhden hahmon teema muutti yhtä versiota ja yhteinen tyylimuutos kaikkia.
- Chromiumissa testattiin oma liikekortti, erityistoiminto, nolla ja kolme lähtötekniikkaa, toisen hahmon kanssa samanniminen tekniikka, maksut, uuden tekniikan lisäys, väärän hahmon varmuuskopio sekä molempien uusien hahmojen käyttö ilman verkkoa. Testihahmot eivät päädy julkaisuun.
- Aiemmat neljä sääntötestiä ja seitsemän selaintestisarjaa ajettiin uudelleen. Päivitystestin lähtöversio oli julkaisu `7c4d144`. Nerin tallenne säilyi myös kesken taistelun. Vanhojen hahmojen alkuperäiset kuvat ja JSON-alkutiedot siirrettiin sellaisinaan.
