# Utleie MVP 1.0 – behovsbeskrivelse og plan for første versjon

*Versjon 1, 3. desember 2026. **Utkast til godkjenning. Ingenting er bygget.***
*Grunnlag: `origin/main` = `642ef53`. Kartleggingen av andres løsninger står i kapittel 2.*

Slik leses planen. Hver opplysning hører til ett av fire slag:

| Merke | Betyr |
|:---|:---|
| **Finnes** | Lest i koden eller dokumentasjonen |
| **Krav** | Bestilt av produkteier |
| **Forslag** | Forslag i denne planen |
| **Uavklart** | Må avgjøres (samlet i kapittel 9) |

## Avgjort (produkteier, 3. desember 2026)

| Spørsmål | Beslutning |
|:---|:---|
| Opptar menighetens egne arrangementer huset? | **Ja.** Kalenderen og overlappkontrollen regner dem med (kapittel 6.3) |
| Vises modulen i demoen? | **Ja**, med eksempeldata, slik Givertjeneste gjør |
| Mva | **En innstilling per menighet.** Satsen er 25 % når mva er på (kapittel 5.7). Innstillingen står **av** som utgangspunkt, fordi utleie er unntatt mva med mindre menigheten har registrert seg frivillig |

---

## 1. Hva modulen er for

**Krav.** En menighet som leier ut huset sitt, skal få oversikt over utleien: hvem som har leid, når huset er utleid og ledig, hva det koster, og om det er betalt. Første versjon har **ett utleieobjekt** (huset). Flere rom kan legges til senere uten at noe må bygges om.

**Forslag.** Modulen er for utleieren, ikke for leietakeren. Den som leier, bestiller ikke selv i første versjon: utleieren legger inn bookingen. Det gjør modulen liten, og den kan likevel brukes fra første dag.

**Hva som ikke er med i første versjon** (**Forslag**, med behovsnummer fra kartleggingen):

| Ikke med | Hvorfor venter det |
|:---|:---|
| Prisregler per leietakertype, tillegg og depositum (8, 10) | Pris legges inn per booking først, med prissatser som hjelp |
| Gjentakende booking (11) | Eget stykke arbeid: mønster, enkeltdatoer som avlyses, årlig bekreftelse |
| Avbestillingsregler og frister (12) | Avhenger av prisregler |
| Bekreftelse på e-post (13) | Kan bygges på e-postfunksjonen som finnes |
| Oversikt per kvartal og år (14) | Kommer som leveranse 5, rett etter første versjon |
| Faktura som PDF (15), bestilling fra nettsiden (16), leieavtale (17), flere rom (18), regnskapseksport (19), beleggsrapport (20) | Senere |

---

## 2. Hva andre gjør (kartlagt 3. desember 2026)

Kildene er stort sett leverandørers egne sider, så det er ikke uavhengig bekreftet hva systemene kan.

| Funn | Betydning for oss |
|:---|:---|
| Kirkesystemer har én kalender per rom med pris og kapasitet, forespørsel med godkjenning, faktura med nummerserie, depositum og inntektsrapport (Check Cherry, Hallmaster, LemonBooking) | Samme kjerne som listen i kapittel 4 |
| Planning Center bruker godkjenningsgrupper, og et godkjent arrangement som flyttes, går tilbake til «venter» | Statusen «forespurt» før «bekreftet» er vanlig |
| Norske kommuner (BookUp, Asker) har ulike satser for frivillige lag og næringsliv, og full pris ved sen avbestilling | Leietakertype hører til på leietakerkortet fra start, selv om prisreglene kommer senere |
| Gibbs: time, dag eller eget tidsrom | Prissatsen har en enhet (per time, per dag, fast) |
| Faste leietakere er mesteparten av bookingene, men gir mindre per booking | Leietakerlisten og forslag ved ny booking er viktigere enn pris |
| Utleie av lokaler er unntatt mva, men utleier kan frivillig registrere seg (Skatteetaten, mval. § 2-3) | Mva er en innstilling hos menigheten, ikke noe vi bestemmer. Se kapittel 9 |

---

## 3. Hva som finnes i dag

| Finnes | Betydning |
|:---|:---|
| **Moduler:** tillegg navngis i `src/utils/addons.ts`, beskrives i `src/pages/admin/addons.ts`, og får faner som andre faner. Menyen, siden Moduler og sperren foran fanen følger listen. «Utleie» står i modullisten som et navn uten innhold | Utleie blir et tillegg, som Givertjeneste. Av til noen slår det på |
| **Samlinger** navngis bare i `src/data/collections.ts`, og en ny samling trenger en regel i `firestore.rules`. Reglene i drift er eldre enn filen og avviser nye samlinger til de publiseres | Nye samlinger krever at reglene limes inn hos hver menighet |
| `emailLists` er en samling bare en administrator leser og skriver. Givertjenesten har egne samlinger som ikke er med i `ALL_COLLECTIONS` eller datasett | Mønster for en samling som ikke er innhold |
| Et arrangement har bare et fritekstfelt for sted (`location`). Det finnes ikke noe «rom» eller «lokale» som arrangementer kan knyttes til | Se kapittel 6.3: dobbeltbooking mot menighetens egne arrangementer |
| Det finnes en admin-kalender over arrangementene, og en månedsrutenett-funksjon (`src/utils/calendarMonth.ts`) | Kalenderen i Utleie bør gjenbruke det som er mulig |
| `combineDateAndTimeToIso` lager eksakte tidspunkt fra dato og klokkeslett | Brukes for start og slutt på en booking |
| Demoen har åpne regler og viser Givertjeneste med eksempeldata. Planlagte moduler er ikke med i demoen | Avgjøres i kapittel 9 |
| En side «Utleie» i eksempelmenighetens nettside er bare demoinnhold | Ingen kobling i første versjon |

**Krav fra CLAUDE.md som gjelder:** ingenting om en bestemt menighet i koden; ingen utviklerord i skjermbildene; en skriving som feiler skal meldes; navn på samlinger bare i `collections.ts`; hver endring i reglene prøves i `rules-tests/`; nye tall legges i rene funksjoner i `src/utils/` med test.

---

## 4. Brukere og tilgang

| Hvem | Gjør |
|:---|:---|
| **Administrator** | Alt i modulen |
| Andre | Ingenting. Modulen vises ikke for dem |

**Forslag.** Tilgangen følger administratorrollen i første versjon, som `emailLists`. Leietakerne er ofte privatpersoner med navn, telefon og adresse, og lagres i en egen samling, aldri i personregisteret: en leietaker er ikke medlem og skal ikke dukke opp som person i menigheten. Ingen personnummer lagres.

**Uavklart:** trengs en egen utleieansvarlig som ikke er administrator? Givertjenesten løste det med egne rettigheter. Jeg foreslår å vente til en menighet ber om det.

---

## 5. Behov, ett for ett (1–7)

### 5.1 Utleieobjektet

*Behov 1.* Huset opprettes én gang. Ingenting annet kan bookes før det finnes.

| Felt | Merknad |
|:---|:---|
| Navn | Påkrevd. F.eks. «Kirkehuset» |
| Beskrivelse | Fritekst |
| Kapasitet | Antall personer, valgfritt |
| Stedsnavn | De navnene menighetens egne arrangementer bruker som sted for dette huset. Brukes til å oppdage dobbeltbooking (kapittel 6.3) |
| Vilkår | Fritekst som følger bekreftelsen: husregler, rengjøring, nøkkel |
| Prissatser | En liste, se 5.5 |
| Aktiv | Et objekt kan skrus av uten å slettes |

**Aksept:** den som slår på modulen, ser en tom liste og én knapp for å opprette huset. Slettes ikke et objekt som har bookinger; det skrus av.

**Forslag:** datamodellen har «utleieobjekter» i flertall fra start, men skjermen viser dem som ett så lenge det bare er ett. Flere rom senere blir da en ny knapp, ikke en ny modell.

### 5.2 Booking

*Behov 2.* En booking er en leietaker, et objekt, en start og en slutt.

| Felt | Merknad |
|:---|:---|
| Leietaker | Velges fra listen eller opprettes på stedet (5.4) |
| Formål | Kort tekst: «Konfirmasjon», «Kurs» |
| Start og slutt | Dato og klokkeslett. Slutt må være etter start |
| Antall personer | Valgfritt |
| Status | **Forespurt, bekreftet, avslått, avlyst, gjennomført** |
| Notat | Fritekst, bare for utleieren |

Statusen **gjennomført** settes ikke for hånd: en bekreftet booking er gjennomført når slutten er passert. Det gjør at ingen må huske å ajourføre.

**Aksept:**
- Slutt før eller lik start avvises med en forklaring.
- En avlyst eller avslått booking opptar ikke huset.
- Tidspunkt lagres som eksakte øyeblikk, og vises i norsk tid.

### 5.3 Kalender

*Behov 3.* Enkel først.

- **Måned** som standard, med **uke** som valg. En dag viser bookingene som farget stolpe med leietakerens navn.
- Bekreftede bookinger er hele, forespurte er stiplet. Status vises alltid også som tekst, ikke bare med farge (WCAG AA, som ellers i appen).
- Menighetens egne arrangementer vises i en dempet farge når de gjelder huset (6.3), slik at utleieren ser hele bildet.
- Et trykk på en booking åpner den.

**Aksept:** utleieren ser på ett blikk hvilke dager som er ledige i en måned.

### 5.4 Leietakerkort og forslag

*Behov 4 og 5.*

| Felt | Merknad |
|:---|:---|
| Navn | Person eller organisasjon. Påkrevd |
| Type | Privatperson, lag eller forening, bedrift |
| Kontaktperson | Når leietakeren er en organisasjon |
| E-post, telefon | Valgfritt |
| Adresse | Valgfritt. Trengs for faktura |
| Organisasjonsnummer | Valgfritt, for lag og bedrifter |
| Notat | Fritekst |

- **Liste:** alle leietakere, med antall bookinger og siste leiedato. Søk på navn.
- **Kort:** viser bookingene til leietakeren, framover og tilbake, og hva som står ubetalt.
- **Forslag:** i en ny booking skriver utleieren et par bokstaver, og leietakere som passer kommer opp. Treffer på navnet *og* på kontaktpersonen. Finnes ingen, kan en ny opprettes uten å forlate skjemaet.
- **Dubletter:** to leietakere med samme navn og e-post advares mot.

**Aksept:** en kjent leietaker legges inn i en booking med to tastetrykk og ett valg.

**Slett:** en leietaker med bookinger slettes ikke, men kan skjules. En leietaker uten bookinger kan slettes. Sletting krever alltid bekreftelse.

### 5.5 Pris

*Behov 6.*

**Forslag.** Objektet har en kort liste **prissatser**: navn, beløp og enhet.

| Enhet | Eksempel | Regnes slik |
|:---|:---|:---|
| Per time | «Timepris 300 kr» | Beløp × antall påbegynte timer |
| Per dag | «Dagspris 3 000 kr» | Beløp × antall påbegynte døgn |
| Fast | «Konfirmasjonspakke 4 500 kr» | Beløpet, uansett varighet |

I en booking velges en prissats, og beløpet regnes ut og foreslås. **Utleieren kan alltid skrive over beløpet**, og et overskrevet beløp er merket som det. Utregningen er en ren funksjon med test, og forklarer hva den har regnet («5 timer × 300 kr»).

**Aksept:** timepris og fast pris gir riktig forslag. Et beløp skrevet for hånd blir ikke overskrevet når bookingen endres, bortsett fra at utleieren får spørsmål om det skal regnes på nytt.

**Uavklart:** hva «påbegynt time» betyr, og om rigging og opprydding teller med (behov 9, utsatt). Første versjon regner fra start til slutt som lagt inn.

### 5.6 Betalingsstatus

*Behov 7.* Appen *holder styr på* betalingen, den lager ikke fakturaen.

| Felt | Merknad |
|:---|:---|
| Status | **Ikke fakturert, fakturert, betalt** |
| Fakturert dato og fakturanummer | Nummeret skrives inn fra menighetens regnskapsprogram. Appen lager ikke nummer |
| Betalt dato | |
| Forfallsdato | Valgfritt |

**Aksept:** en liste over bookinger som er gjennomført men ikke fakturert, og over fakturaer som er forfalt og ikke betalt. De to listene er det utleieren trenger for å følge opp.

### 5.7 Mva

*Avgjort: en innstilling per menighet. Satsen er 25 %.*

**Hva jeg vet:** Utleie av lokaler er i utgangspunktet unntatt mva. En menighet som ikke har registrert seg, skal ikke ha mva på utleien. Registrerer den seg frivillig (merverdiavgiftsloven § 2-3), blir utleien avgiftspliktig, og da er 25 % den vanlige satsen. Kilde: [Skatteetaten](https://www.skatteetaten.no/rettskilder/type/handboker/merverdiavgiftshandboken/2020/M-2/M-2-3/M-2-3.2/). Jeg har ikke undersøkt unntak, og en regnskapsfører bør bekrefte hos hver menighet.

**Forslag:**
- Innstillingen heter «Mva på utleie» og har to valg: **Ikke mva** (standard) og **Mva 25 %**. Satsen kan skrives om hvis den endres.
- Prisen skrives inn **uten mva**. Når mva er på, vises beløp uten mva, mva og totalt å betale, i prissatsen, i bookingen og i oppfølgingslistene.
- Satsen som gjaldt da bookingen ble gjort, **lagres på bookingen**. Endres innstillingen senere, flyttes ikke tallene på gamle bookinger.
- Mva-innstillingen er *ikke* en erklæring om at menigheten er registrert: appen regner bare ut det den er bedt om.
- Oversikten per kvartal og år (leveranse 5) skiller beløp og mva.

**Aksept:** med mva av er totalen lik beløpet. Med mva på er totalen beløp pluss 25 %, avrundet til hele kroner, og en booking som er gjort før en endring av satsen, beholder sin sats.

---

## 6. Regler

### 6.1 Hvem som kan hva
Se kapittel 4. En kjent begrensning: reglene i en menighets database må publiseres for at modulen skal virke der.

### 6.2 Hva som alltid gjelder
- En booking slettes aldri når den har vært bekreftet. Den avlyses, og blir stående.
- Beløp lagres i hele kroner. Valuta er norske kroner.
- Alle tider vises i norsk tid.
- Skjermen viser det som er lagret. Intet oppdiktet innhold, og ingen standardpriser.

### 6.3 Dobbeltbooking mot menighetens egne arrangementer

Dette er den eneste delen som ikke har en ren løsning i dag.

**Avgjort:** egne arrangementer opptar huset. Det som gjenstår, er hvordan de kobles.

**Finnes:** et arrangement har bare et fritekstfelt for sted. Det finnes ikke noe rom å knytte det til.

| Alternativ | Fordel | Ulempe |
|:---|:---|:---|
| **A. Stedsnavn på objektet** (**anbefalt**). Utleieobjektet har en liste stedsnavn. Et arrangement som er satt til et av dem, regnes som å oppta huset | Ingen endring i arrangementskjemaet. Fungerer med det menigheten allerede har skrevet | Skrivefeil i sted gir ingen treff. Må forklares |
| B. Nytt valgfelt «Rom» på arrangementet | Rent og sikkert | Endrer skjemaet for alle, og berører alt som viser arrangementer |
| C. Ingen kontroll mot arrangementer | Enklest | Utleieren kan love bort et hus som er brukt |

**Forslag:** A, med en tydelig melding når bookingen overlapper et arrangement: «Dette overlapper Gudstjeneste søndag kl. 11:00». Utleieren kan bekrefte likevel. Gjør det for lite, kan B tas senere, og stedsnavnene kan da brukes til å fylle ut feltet.

---

## 7. Plan: fire leveranser

Som for Givertjenesten planlegges, prøves og godkjennes hver leveranse før neste. Hver sendes til `main`, prøves i demoen, og slippes til `stabil` av produkteier.

| # | Leveranse | Hva produkteier kan se og prøve |
|:---:|:---|:---|
| 1 | **Grunnmur.** Tillegget «Utleie» under Moduler, menypunkt, tom side som forklarer hva som kommer, samlinger og databaseregler, regeltester | Modulen kan slås på og av. Når den er av, finnes ingenting av den |
| 2 | **Utleieobjekt og leietakere.** Opprett huset, leietakerliste og -kort, søk, dublettsjekk | Huset opprettes. Leietakere legges inn og finnes igjen |
| 3 | **Bookinger og kalender.** Ny booking med forslag, statuser, månedskalender og ukevisning, overlapp mot egne arrangementer | Utleieren legger inn en booking og ser den i kalenderen. Overlapp varsles |
| 4 | **Pris og betaling.** Prissatser, utregning med overstyring, betalingsstatus, de to oppfølgingslistene | En booking får pris, markeres fakturert og betalt, og de to listene stemmer |
| 5 | *Etter første versjon:* **oversikt per kvartal og år** (behov 14): fakturert, innbetalt og utestående, per kvartal og år | Utleier ser inntektene |

### 7.1 Hva hver leveranse berører (**Forslag**)

| Område | Gjelder | Merknad |
|:---|:---|:---|
| `src/utils/addons.ts`, `src/pages/admin/addons.ts`, fanene i admin | 1 | Slik Givertjeneste ble lagt inn |
| `src/data/collections.ts`, `firestore.rules`, `rules-tests/` | 1, 2, 3, 4 | Egne samlinger (objekt, leietaker, booking). Ikke med i `ALL_COLLECTIONS` eller i datasett, som Givertjeneste, siden det er persondata |
| Rene funksjoner i `src/utils/rental/` | 3, 4 | Overlapp, pris, status, listene. Testes uten database |
| Skjermer under `src/pages/admin/tabs/` | 2, 3, 4 | Én fil per fane eller dialog |
| Kalender | 3 | Gjenbruker månedsrutenettet der det går |
| Demoen | 1 | **Avgjort:** vises, med eksempeldata som nullstillingen legger inn på nytt. Datoene følger kalenderen, og eksemplene er oppdiktede |

### 7.2 Risiko

| Risiko | Hva som gjøres |
|:---|:---|
| **Regler må publiseres hos hver menighet.** Reglene i drift avviser nye samlinger | Publiseres straks etter slipp, og produkteier får beskjed når en regelendring er klar (som ellers) |
| **Regeltestene krever Java 21**, som er et kjent problem på utviklingsmaskinen | Kjøres på GitHub, som for Givertjenesten |
| **Persondata om privatpersoner** | Bare administrator, ingen personnummer, ikke med i datasett eller eksport, og en kort forklaring i modulen |
| **Faktura og regnskapsregler** | Første versjon lager ingen faktura og nummerserie. Det er et eget stort arbeid, og de norske kravene er ikke undersøkt her |
| **Mva** | Innstilling per menighet, av som standard. Satsen lagres på bookingen. En regnskapsfører bør bekrefte hos hver menighet |
| **Dobbeltbooking mot fritekststed** | Alternativ A over, med tydelig melding |

---

## 8. Hvordan det prøves

- Hver regel i kapittel 5 og 6 har en test i `tests/` mot den ekte koden, uten egen kopi av logikken: overlapp, utregning av pris, status (også «gjennomført» ut fra tid), og de to oppfølgingslistene.
- Reglene prøves i `rules-tests/` for hver samling: en administrator kan lese og skrive, ingen andre kan.
- Før en leveranse regnes som ferdig: `npm run lint`, `npm test`, og en gjennomgang i nettleseren på telefonbredde og skrivebord.

---

## 9. Uavklart (til produkteier)

| # | Spørsmål | Mitt forslag |
|:---:|:---|:---|
| 1 | Hvordan kobles egne arrangementer til huset (de opptar det, avgjort)? | Stedsnavn på objektet (alternativ A, kapittel 6.3) |
| 2 | Skal bare administrator ha tilgang, eller trengs en egen utleieansvarlig? | Bare administrator først |
| 3 | Skal modulen finnes på begge nivåer (Menighetsplattform og Menighetsplan)? | Ja. Den trenger ikke planleggeren |
| 4 | Skal en leietaker kunne kobles til en person i registeret (en som både er medlem og leier)? | Nei først. Egen liste |
| 5 | Skal en bekreftet booking sende e-post til leietakeren? | Senere (behov 13) |

Etter svarene oppdateres planen, og leveranse 1 kan bygges.
