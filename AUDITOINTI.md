# Tiegu – toiminta ja käyttö pelipöydässä

## Johtopäätös

Hahmolomake tukee yhden pelaajan paikallista peliä. Alkuperäisestä julkaisusta f54e146 löytyi tilanteita, joissa pelaajan merkintä saattoi kadota tai väärä arvo vaikuttaa heittoon. Korjausten jälkeenkin pelinjohtajan harkintaa, laitteiden eroja ja kaikkia sääntöyhdistelmiä ei voi päätellä pelkistä läpäistyistä testeistä.

## Toistettavat havainnot

| Tärkeys | Tilanne ennen korjausta | Muutos |
|---|---|---|
| Korkea | Lisää rasitus, kirjoita päiväkirjaan ja kumoa. Myös rasitus ja ensimmäinen istunto saattoivat kadota. | Tekstin muokkaus saa oman palautuskohdan. Kirjoittaminen tallentuu edelleen jatkuvasti. |
| Korkea | Syötä Hyvityksen lopputulokseksi 11, sulje vahvistamatta ja syötä hyökkäyksen summaksi 7. Tulokseksi tuli 11 myös Intohimolla 0. | Keskeneräisten heittojen arvot erotellaan liikkeen, heittoperusteen ja sääntötekstin perusteella. |
| Keskitaso | Merkitse kasvu ja vähennä se. Istunto näytti edelleen yhtä ansaittua pistettä. | Myös kasvun vähennys vaikuttaa kuluvan istunnon yhteenvetoon. Aiemmin päättyneitä istuntoja ei lasketa jälkikäteen uudestaan. |
| Keskitaso | Lukkoon päättyvä toipuminen saattoi tarjota yliviivausten palautusta, vaikka keskipiste ei päässyt siirtymään. | Palautusta tarjotaan vain keskipisteen todella kasvaessa. Tämä rajatapaus tarkistettiin koodista. |

## Pelaajan tarpeet

Arvio perustuu simuloituihin pelitilanteisiin ja käyttöliittymän tarkastukseen. Pelaajia ei haastateltu.

- **Oma vuoro on lyhyt.** Taistelussa näkee rasituksen ja valitun lähestymistavan tekniikat ensimmäisinä. Peli-näkymästä voi palata suoraan keskeneräiseen vaihtoon. Tekniikan oma hinta ja opitun lisähinta kannattaa edelleen tarkistaa kortilta.
- **Hahmon ääni pitää löytää heti.** Lainausmerkkipainike avaa roolipelisivun kesken minkä tahansa välilehden. Kummallekin on omat esimerkkirepliikit ja eleet. Käytetty repliikki pysyy paikallaan, jotta muu lista ei siirry kesken lukemisen. Merkinnän voi perua ja kaikki merkinnät voi tyhjentää erikseen.
- **Istunto keskeytyy.** Päiväkirjaan kannattaa kirjoittaa seuraava konkreettinen teko kohtaan ”Mihin jäimme?”. Tallenteet ovat selainkohtaisia. Toinen pelaaja ei näe muistiinpanoja linkistä. Saman laitteen samaa selainprofiilia käyttävillä on pääsy tallenteeseen.
- **Pelinjohtaja ratkaisee poikkeukset.** Kaikkia tiloja ei sovelleta automaattisesti. Esimerkiksi Haitatun fyysisen toiminnan hinta tai haitta on kirjattava tilanteen mukaan. Muiden pelaajien vaikutukset jäävät pöydässä sovittaviksi. Taistelun poikkeuskenttä kirjaa muistiinpanon, eikä muuta tekniikkarajoja. Väärä valinta kannattaa kumota heti.
- **Laitevaihto ja yhteyskatkot.** Varmuuskopio kannattaa ottaa ennen päivitystä ja istunnon lopussa. Avaa oma kuvake verkossa kerran ja tarkista offline-ilmoitus. Selaindatan poistamista ei pidä käyttää päivityskeinona.

## Testauksen rajat

GitHubin Pages-rajapinta vahvisti alkuperäisen julkaisun tunnisteen. Sen sisältö verrattiin paikalliseen tuotantohakemistoon. Verkkovälityspalvelin esti suoran yhteyden castlestream.github.io-osoitteeseen jo ennen sivun latausta. Testit ajettiin samassa hakemistopolussa paikallisella palvelimella. Julkisen verkkotunnuksen toimivuutta puhelimesta, iOS:n kotinäyttöasennusta, jakovalikkoa, säilytystilan poistumista käyttöjärjestelmän toimesta ja pitkää oikeaa pelisessiota ei ole todennettu. Testit eivät kata kaikkia mahdollisia korttien, tilojen ja sääntöpoikkeusten yhdistelmiä.

Seuraavassa oikeassa pelissä kannattaa kokeilla erityisesti yhden käden käyttöä näppäimistön ollessa auki, hahmon vuorosanan löytämistä kesken vaihdon ja paluuta suoraan aloitusnäyttökuvakkeesta lentotilassa.
