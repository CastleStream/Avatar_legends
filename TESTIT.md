# Tiegun testiraportti

Testikohteena oli rakennettu GitHub Pages -versio paikallisessa palvelimessa hakemistopolulla /Avatar_legends/. Chromium ja Playwright ajoivat testit eristetyissä selainprofiileissa kosketustuki käytössä. Puhelinkoot olivat simulaatioita. WebKitin lataus estyi verkkokäytännön vuoksi. Fyysistä puhelinta, iOS:n kotinäyttöasennusta, käyttöjärjestelmän jakovalikkoa tai julkista sivustoa ei testattu.

Neljä Node-sääntötestiä sekä smoke.py, combat_test.py, resilience.py ja update_test.py läpäisivät tarkistukset. Taulukossa eritellään toteutunut kattavuus.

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

Kuvituksia verrattiin alkuperäisiin tiedostoihin tavutasolla. Molemmille ZIP-paketeille tehtiin eheystarkistus. Pages-haaran tunniste on f54e146. GitHubin rajapinta ilmoitti julkaisun olevan poissa käytöstä ja palautti aktivointiin HTTP 403. Julkisia osoitteita ei voitu varmistaa.

## Toteutusvalinnat

- Käytössä ovat selaimen omat JavaScript-moduulit, IndexedDB ja Service Worker. Erillistä sovelluspalvelinta tai pakettiriippuvuuksia puhelimessa ei tarvita.
- Pelinjohtajan harkintaa edellyttävät vaikutukset ja toisiin hahmoihin kohdistuvat seuraukset ratkaistaan pöydässä. Tilojen tilannekohtaisia vaikutuksia voi kirjata heittomuuntimilla, tilapainikkeilla ja poikkeuskentällä.
- Tyhjässä lähtöprojektissa ei ollut vanhaa tallennemuotoa. Tuonti tukee sovelluksen omaa versiota 1 ja tunnistaa Ice Spear -nimen. Muista aiemmista sovelluksista siirtämistä ei ole todennettu.
- Päähakemisto ei listaa hahmoja. Hahmokohtainen pelitila ei siirry linkissä. Varmuuskopiot ovat selväkielisiä ja ne on syytä säilyttää yksityisesti.
