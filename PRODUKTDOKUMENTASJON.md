# Produktdokumentasjon: Menighetsplan

> **Dokumentversjon:** 4.54 · **Sist oppdatert:** 2026-10-20
> **Status:** Single Source of Truth (SSOT) for produktet. Dokumentet lever i kildekoden og oppdateres sammen med funksjonaliteten.
> **Plattform:** React 19, TypeScript, Tailwind CSS 4, Cloud Firestore (`europe-west3`, Frankfurt), Express, PWA.
> **Søsterdokumenter:** `ARKITEKTUR.md` (hvordan koden er bygget), `CLAUDE.md` (regler for kodeendringer), `INTEGRASJON-MENIGHETSPLAN.md` (kontrakten for det offentlige API-et).

Dokumentet skiller mellom tre ting, og sier alltid hvilken det er snakk om:

| Merke | Betyr |
|---|---|
| **Levert** | Finnes i løsningen og virker i dag |
| **Delvis** | Finnes, men med en begrensning som er beskrevet |
| **Planlagt** | Besluttet retning, ikke bygget ennå (se kapittel 14) |

---

## 1. Produktet i korte trekk

Menighetsplan er **ett adminpanel som styrer to ting i samme format**:

1. **Webappen** – interaktiv, dynamisk og responsiv. Her ser frivillige og gruppeledere oppgavene sine, svarer på forespørsler, melder forfall og følger gruppene og husfellesskapet sitt. Planleggingsdelen av adminpanelet styrer den.
2. **Nettsiden** – menighetens ansikt utad. Et moderne CMS i adminpanelet styrer den: sider og meny, nyheter, taler, stab, design og innstillinger.

«Samme format» betyr at webappen og nettsiden er én løsning: samme kodebase, samme database, samme designspråk og samme responsive oppførsel på mobil og PC. En samling som opprettes i planleggeren og settes til offentlig, står i kalenderen på nettsiden i samme øyeblikk. Ingenting kopieres mellom systemer.

**Flater.** Min side og nettsiden kan slås av under Database uten å slette innhold. Når nettsiden er av, peker forsiden til menighetens egen adresse, og planleggeren kan hente arrangementer fra kirkens iCal inn i en godkjenningskø på Kalender-fanen.

```
              ┌───────────────────────────────────────────────┐
              │             ADMINPANELET   /admin             │
              │                                               │
              │   Planlegging              Nettside           │
              │   · Arrangementer          · Sider og meny    │
              │   · Trenger oppfølging     · Nyheter          │
              │   · Grupper                · Taler            │
              │   · Personer               · Stab             │
              │                            · Design           │
              │                            · Innstillinger    │
              └───────────┬───────────────────────┬───────────┘
                          │ styrer                │ styrer
                          ▼                       ▼
              ┌──────────────────────┐ ┌──────────────────────┐
              │ WEBAPPEN   /minside  │ │ NETTSIDEN   /        │
              │ frivillige og ledere │ │ besøkende            │
              └───────────┬──────────┘ └──────────┬───────────┘
                          └── én database (Firestore) ──┘
                                        │
                      offentlig JSON-API for eksterne nettsider
```

### 1.1 Hvem bruker hva

| Rolle | Flate | Gjør |
|---|---|---|
| Besøkende | Nettsiden | Finner neste gudstjeneste, kalender, grupper, taler og kontaktinformasjon |
| Frivillig | Webappen, Min side | Ser egne oppgaver, tar ledige oppgaver, svarer på forespørsler, melder forfall, skriver i gruppene sine, svarer på innkalling til husfellesskap |
| Gruppeleder | Webappen, Gruppeleder | Bemanner oppgavene i sine grupper, holder listen over deltakere og møteplanen, sender beskjed til gruppen |
| Administrator | Adminpanelet | Alt det over, og i tillegg samlinger, personregister med samtykke, og hele nettsiden |

En gruppeleder er den som står som leder eller nestleder i en gruppe. Administrator er en rolle på personen.

### 1.2 Kjernebeslutninger

* **Én kilde for sannhet.** Ingen parallelle lister. En samling, en gruppe og en person finnes ett sted, og både webappen, nettsiden og API-et leser derfra.
* **Skjermen viser det som er lagret.** Løsningen dikter ikke opp innhold når noe mangler, har ingen skjema som ikke lagrer, og sier fra når en lagring feiler.
* **Reglene ligger ett sted.** Bemanning, synlighet og samtykke er rene funksjoner med tester, og alle skjermbilder bruker de samme.
* **Personvern først.** Ingen person vises offentlig uten registrert samtykke, og persondata går aldri ut i det offentlige API-et.
* **Mobil først, og lesbart for alle.** Status formidles alltid med ikon og tekst, aldri med farge alene (WCAG AA).
* **Bemanning hører hjemme i samlingen**, supplert med oversikten «Trenger oppfølging» over akutte forfall og ubesatte oppgaver.

### 1.3 To nivåer

Produktet selges på to nivåer. Det høyeste inneholder det laveste.

| Nivå | Inneholder |
|---|---|
| **Menighetsplattform** | Nettsiden med CMS-et, kalenderen med arrangementene, personregisteret og en enkel Min side |
| **Menighetsplan** | Alt i Menighetsplattform, og planleggeren: grupper, oppgaver, tjenesteroller, bemanning og hele Min side |

* **Personregisteret er med på begge nivå.** Innloggingen bygger på det (kapittel 10.1), så også en menighet som bare har nettsiden, må kunne si hvem som er administratorer og hvem som kan logge inn.
* **Tilleggsmodulene er noe annet** (kapittel 2.6). De slås på én og én, oppå et nivå.
* **Hvem bestemmer nivået.** Hos en menighet er det leverandøren. *Planlagt (trinn 4):* til det er bygget, har en menighets installasjon alt. I demoen velger den besøkende selv (kapittel 1.4).

| Det nivået styrer | Status |
|---|---|
| Menyen i admin. «Trenger oppfølging», «Grupper & Husfellesskap» og «Roller» står bare på Menighetsplan. Åpnes en slik fane, eller et gruppe- eller oppgavekort, på Menighetsplattform, sier siden at det hører til Menighetsplan | **Levert 8. oktober** |
| Min side, arrangementssiden, oversikten i admin og gruppene på nettsiden | **Planlagt** (trinn 3c) |

### 1.4 Demoen

Demoen er appen installert én gang til, med egen database og egen adresse, og med en innstilling som sier at den er demoen. Den er ikke egen kode og har ikke eget repo. Det samme gjelder hver menighet: samme kode, egen database, egen adresse.

* **Stripen øverst** *(levert 8. oktober)* står på alle skjermer i demoen, og blir stående når man ruller. Den sier at dette er en demo, har menighetsvelgeren, viser veien inn til den som ikke er inne, og lenker til påmeldingen og tilbake til nettsiden som presenterer produktet. En lenke ut av demoen vises bare når adressen er lagt inn i demoens innstillinger.
* **Veien inn** *(levert 9. oktober)*. Ingen logger inn i demoen. «Gå inn» i stripen, og «Min Side» på nettsiden, fører til en side med tre valg, ett for hver rolle:

  | Valg | Fører til |
  |---|---|
  | **Administrator** | Oversikten i admin |
  | **Gruppeleder** | Gruppeledersiden |
  | **Frivillig** | Min side |

  Den besøkende går inn som en person fra demoens register som har rollen, og siden sier hvem. Valget bestemmer hvor man kommer, også for den som trykket «Min Side» først. Den som kom fra en lenke til en fane i admin og går inn som administrator, kommer til den fanen.
* **CMS-et står under «Administrator»**, og er nevnt først i teksten på valget: «Redigerer nettsiden (CMS), planlegger arrangementer og holder personregisteret». Det hadde sin egen vei inn 9. oktober, og den ble tatt ut samme dag: den førte til samme administrator i samme admin, bare med en annen startside.
* **Bytte rolle.** Den som er inne, har «Bytt rolle» i stripen, som fører til de samme valgene. «Logg ut» gjør det samme.
* **Hvem man går inn som**, følger av registeret: av dem som har rollen, den som er med i flest grupper. Innholdet i demoen kan dermed byttes uten at noe annet må endres.
* **Det demoen er uten** *(levert 9. oktober)*. «Database og Testdata» og «Moduler» står ikke i menyen, og tilleggsmodulene vises ikke, heller ikke om en skulle være slått på i databasen. Skrives adressen til en slik fane inn, sier siden at den ikke er med i demoen. Alt som tømmer databasen, nekter i demoen, uansett hvor det kalles fra. **Unntaket er Givertjeneste** *(26. november 2026, produkteier)*: Gaver, med underfanene, vises for alle i demoen, med oppdiktede eksempler som nattens nullstilling legger inn på nytt.
* **Nivåvelgeren** *(levert 8. oktober, tatt ut av stripen 14. oktober)* hadde to valg, Menighetsplattform og Menighetsplan. Produkteier tok den bort inntil videre: nivåene skiller seg foreløpig bare i deler av admin, så velgeren så ut som en knapp som ikke virket. Demoen viser hele produktet (Menighetsplan), og et nivå en besøkende valgte før, glemmes. Nivåene er fortsatt i koden og settes tilbake når trinn 3c bygges, den dagen en menighet vil ha bare nettside.
* **Bare i demoen.** En menighets installasjon tegner aldri stripen, og spør aldri nettleseren om nivået.
* **Forhåndsvisningen i admin** viser nettsiden uten stripe.
* **Eksempelmenigheten** *(levert 9. oktober)*. Demoen viser Fjordvik menighet. Den er oppdiktet: navnet, adressen, personene og innholdet. E-postadressene ender på `.example`, som ingen kan eie. Innholdet nevner ingen årstid, høytid eller måned, for det vises hele året. Eksempelmenigheten har også en åpen semesterplan, «2027», som dekker gudstjenestene fra om lag to til sju måneder fram. Den flyttes med resten av datoene, så den er alltid åpen.
* **Datoene regnes fra i dag** *(levert 9. oktober)*. Innholdet er skrevet for én uke, og flyttes hele uker fram når det legges i databasen. En gudstjeneste søndag kl. 11:00 står da alltid på en søndag kl. 11:00, også over skiftet mellom sommertid og vintertid. Det er alltid en gudstjeneste innen en uke, og det som er gjort (meldinger, svar, taler, nyheter og oppmøtetall), ligger alltid bak. Uka skifter natt til mandag. Det samme gjelder når demodataene legges inn fra Database hos en menighet.
* **Velg menighet** *(levert 9. oktober)*. I stripen står en liste, «Se din menighet», der den besøkende kan velge å se løsningen med nettsiden til en ekte menighet i stedet for eksempelmenigheten. Det er laget sett av fire menigheter (`public/demosett/`): Flekkerøy misjonskirke, Kristiansand Misjonskirke Salem, Lillesand Misjonskirke og Søgne Misjonskirke. I lista står de eieren av demoen har slått på. Fra 12. oktober står alle fire i lista fra starten.
  * **Valget er den besøkendes eget.** Det ligger i nettleseren, som nivået. Én besøkendes valg endrer ikke hva en annen ser. «Velg menighet» under Database hos en menighet bytter derimot nettsiden i selve databasen, og brukes ikke i demoen.
  * **Hver menighet har sin egen kopi** i demoens database: menighetens nettside (sider, nyheter, taler, stab, innstillinger og kalenderen åpen for alle) og eksempelmenighetens planlegger (personer, grupper og tjenesteroller). Det en besøkende endrer, ser de andre som ser på samme menighet, til neste nullstilling.
  * **En lenke kan føre rett til en menighet:** `demo.menighetsplan.no/?menighet=sogne`. Navnet er settets (`floy`, `lmk`, `salem`, `sogne`), og `eksempel` gir eksempelmenigheten. Salgssiden kan bruke det i «se hvordan det ser ut for din menighet».
  * **Eieren bestemmer hvem som står i lista** *(bygget 9. oktober)*. En menighet slås på når den har sagt ja til å vises. En menighet som er av, står ikke i lista, men kan åpnes med lenken sin. Slik viser eieren en menighet dens egen versjon uten at alle andre tilbys den.
  * **Bare det som ligger klart, tilbys.** En menighet kan vises når nullstillingen har lagt den i databasen. Den som har valgt en menighet demoen ikke har, tas til eksempelmenigheten.
  * **Stripen sier hvor nettsiden er hentet fra** når en ekte menighet vises. Datoene i settet flyttes hele uker fra uka det ble hentet, så kalenderen ikke blir liggende i fortiden.
  * **Uten bilder av de ansatte** *(bestemt 9. oktober, produkteier)*. Demoen presenterer produktet for andre, og et bilde av en person brukes ikke til det uten at personen har sagt ja. Ingen i stab-registeret har bilde, portrettene på menighetens egen side om de ansatte er tatt ut, og et bilde som står ved siden av navnet til en ansatt, er tatt ut. Navn og tittel står, som på menighetens egen nettside. Andre bilder på nettsiden vises.
  * **En menighet som har sagt ja, vises slik nettsiden dens er** *(12. oktober, produkteier)*. Lillesand Misjonskirke er produkteiers egen menighet, og vises i demoen som på lillesandmisjonskirke.no: med bildene av de ansatte og lederskapet, telefonnumre og e-postadresser, alle talebildene og toppbildet på hver side. Settet er merket for det (`asPublished`), og da tas ingenting ut. De tre andre menighetene vises som før, uten bilder av de ansatte og uten kontaktopplysninger.
  * **Talebildene er med når det er bestemt for settet** *(12. oktober, produkteier)*. Noen talebilder viser den som talte, og ingenting i et sett sier hvilke. Et sett til demoen har derfor talebilder bare når det er bestemt, og så mange som er bestemt. Lillesand Misjonskirke har alle talebildene sine. Søgne Misjonskirke har bildet til de ti nyeste talene. Der er talebildene portretter av den som talte. Flekkerøy og Salem har ingen talebilder på nettsidene sine.
  * **Begrensning:** bemanningen i eksempelet hører til eksempelmenighetens gudstjenester, og er derfor ikke med hos en ekte menighet. Der viser planleggeren personene, gruppene og rollene, men nesten ingen oppgaver.
* **Demo-oppsett** *(bygget 9. oktober)* er en fane i admin som bare eieren av demoen kommer inn i: `/admin?tab=demo-oppsett`. Der står hver menighet med en bryter («i lista for alle»), lenken rett til den, og en knapp som viser den.
  * **Eierkoden.** Ingen logger inn i demoen, så eieren kjennes på en kode, som skrives én gang og huskes i nettleseren. Demoens innstillinger har et fingeravtrykk av koden (`VITE_DEMO_OWNER_CODE_HASH`), aldri koden selv. Før den er satt opp, lager fanen linja som skal inn i innstillingene. Uten koden vises ingen menigheter og ingen brytere, og fanen står ikke i menyen. Eieren kan bytte kode fra fanen («Bytt eierkode»): den lager den nye linja, og den gamle koden slutter å virke når linja er byttet i innstillingene og demoen er bygget på nytt.
  * **Valgene overlever nullstillingen.** De ligger i demoens database, som det eneste der som verken er innhold eller en besøkendes.
  * **Begrensning:** koden holder skjermen unna besøkende, men beskytter ikke databasen. Demoens database har åpne regler, så den som kan nok, kan endre valgene utenom skjermen.
* **Nullstilling hver natt** *(levert 9. oktober; første kjøring av seg selv er natt til 10. oktober)*. Hver natt, rundt kl. 03, fylles demoens database med eksempelmenigheten og med hver av de andre menighetene på nytt, og alt en besøkende har endret eller lagt inn, fjernes. Innholdet skrives først og det overflødige fjernes etterpå, så demoen er aldri tom. Nullstillingen gjelder bare demoen: den nekter uten demo-innstillingen, uten at navnet på databasen er skrevet, og når databasen står i produksjon. Den kan også startes for hånd: `npm run reset-demo -- <navnet på prosjektet>`.
* **Hvor den ligger** *(levert 9. oktober)*. Demoen er lagt ut på demo.menighetsplan.no, som salgssidens «Se demo» fører til. Den bygges på nytt av seg selv hver gang noe sendes inn til `main`. Demoen har sin egen database, i Firebase-prosjektet `menighetsplan-demo`, med åpne regler (`firestore.demo.rules`). Databasen ble fylt første gang 9. oktober, og den publiserte demoen leser den fra samme dag: innstillingene i Vercel peker på demoens eget prosjekt, uten navn på databasen.
* *Planlagt (trinn 3c):* nivåskillet i resten av appen.

---

## 2. Adminpanelet (Admin Studio)

Adminpanelet ligger på `/admin` og heter **Admin**. Øverst i menyen velges **Planlegging** eller **Nettside**, og menyen til venstre og Oversikt viser bare den delen. Oversikt, Hjelp og Moduler står i begge. Valget er ikke nivået: nivået (Menighetsplattform eller Menighetsplan) sier hva menigheten har, valget sier hva man jobber med nå. Hver fane har sin egen adresse (`/admin?tab=…`), og et påbegynt utkast overlever et fanebytte. Deler av panelet som ikke alle menigheter skal ha, er **moduler**: de slås på under **Moduler** og står først da i menyen (kapittel 2.6).

**Admin på mobil (28. oktober 2026).** Under `md` (768 px) er Oversikt startsiden i admin, og den viser, ovenfra og ned: neste gudstjeneste (den første gudstjenesten framover, ellers det første arrangementet), valget mellom Planlegging og Nettside, og menyen som rader. Radene er de samme som i menyen til venstre, med samme tall og varsler, og lager én liste (`studioMenu.ts`). Under menyen står de kommende arrangementene (i Nettside: sjekken av nettsiden). Hjelp, Min Side og den offentlige nettsiden står nederst i menyen. Knappene «Se nettsiden live» og «Min Side» øverst, tallkortene og hurtighandlingene vises bare fra `md` og opp. ☰ finnes fortsatt øverst i alle faner.

### 2.1 Planlegging – admin for webappen

| Fane | Hva administratoren gjør | Status |
|---|---|---|
| **Oversikt** | Ser de tre neste arrangementene med bemanningen (forfall, ubesatt, venter), og hva som må ordnes de nærmeste fire ukene. Ett trykk åpner Bemanning på arrangementet | Levert. De neste arrangementene øverst 20. oktober |
| **Arrangementer** | Oppretter, endrer og avlyser samlinger. «+» øverst åpner skjemaet for et nytt arrangement *(fra 20. oktober; det raske skjemaet over listen er tatt bort, for nye arrangementer legges mest inn ved semesterstart)*. Et trykk på et arrangement åpner Bemanning, «Kjøreplan» åpner Program. Skjemaet gjør ingen gruppe ansvarlig før en velges, og brukes også ved redigering: slutt (også en annen dag), sted, bibeltekst, ansvarlig gruppe (kalenderen til en annen velges), gudstjeneste og synlighet. «Lag neste arrangement» kopierer oppgavene til en ny dato. Husgruppemøter står her under filteret «Husgrupper» og kan endres og slettes (de telles ikke i tallene på dashbordet og menyen, se kapittel 14). På mobil står bare Måned og Kort, og kortene viser tema og taler hver på sin linje (kapittel 12, «Kalender på mobil») | Levert. Mal og serie i det store skjemaet er prøveutgaver (kapittel 14) |
| **Maler** | Holder malene for arrangementer som gjentas: tid, sted, bilde og tekst, program med roller, og oppgavene som skal bemannes. Legger inn standardmalen for gudstjeneste, og planlegger en serie fra en mal | Levert 12. oktober |
| **Trenger oppfølging** | Ser forfall og ubesatte oppgaver per arrangement, det nærmeste først, de nærmeste fire ukene eller alt som kommer. Tildeler og forespør | Levert. Purr tatt bort 20. oktober (kapittel 11.3) |
| **Grupper & husfellesskap** | Oppretter grupper, setter leder og nestleder, kategori, møteplan og om gruppen vises på nettsiden | Levert |
| **Personer & roller** | Holder personregisteret: kontaktinfo, rolle, politiattest, perioder personen er borte, og offentlig profil med samtykke | Levert |
| Detaljsider | Samling med kjøreplan, oppgave, gruppe og person har hver sin side | Levert |
| **Database & innstillinger** | Fyller databasen med demodata, simulerer et halvår med menighetsliv (vises når Analysebord er slått på), sletter alt, tester API-et | Levert |
| **Analysebord** (del av modulen Analyse, kapittel 2.6) | Ser menighetens liv i tall for en periode, sammenlignet med perioden før: oppmøte, frivillighet og bemanning, grupper, personregisteret og nettsiden. Registrerer oppmøtetall og laster dem ned som regneark | Levert 5. oktober (kapittel 2.4) |

### 2.2 Nettside – admin for nettsiden

| Fane | Hva administratoren gjør | Status |
|---|---|---|
| **Sider & innhold** | Bygger sidetreet i to nivåer med dra og slipp. Skriver innhold med ferdige innholdsblokker, laster opp hovedbilde, setter kladd, publisert eller planlagt, fyller ut søk og deling, og forhåndsviser | Levert, med begrensningene i kapittel 8.7 |
| **Aktuelt & nyheter** | Skriver og publiserer artikler. En artikkel kan høre til et arrangement eller ha en siste dag, og går da ut av forsiden av seg selv (kapittel 5.8) | Levert |
| **Taler & prekener** | Legger inn taler med lyd, Spotify, video og et bilde til talen | Levert |
| **Lederskap & stab** | Holder listen over stab som vises på «Om oss» | Delvis: en egen liste ved siden av personregisteret, uten samtykke (kapittel 13) |
| **Tema & designsystem** | Velger ferdig tema eller egne farger, bakgrunn, skrift og avrunding. Forhåndsvisningen er tegnet med de samme fargene nettsiden får | Levert |
| **Nettside-innstillinger** | Menighetens navn, slagord, velkomsttekst, kontaktinfo, Vipps, konto og sosiale medier | Levert |
| **Arrangementer på nettsiden** | Ser hvert arrangement med bildet sitt og hva det mangler på nettsiden. Åpner arrangementets skjema for å legge inn bilde, ingress, tekst og lenke. Fremhever en samling på forsiden eller skjuler den fra kalenderen | Levert. Het «Forside-overstyring» til 12. oktober |

### 2.3 Felles for hele panelet

* Panelet er responsivt: fast meny på PC, uttrekksmeny på mobil.
* **Planlegging eller Nettside.** Åpnes en fane fra den andre delen (fra en lenke, eller en detaljside, som hører til Planlegging), følger menyen etter. Ved et bytte åpnes fanen man sist var på i den delen, ellers Oversikt. Admin husker valget i nettleseren. Første gang åpnes Planlegging med Menighetsplan og Nettside med Menighetsplattform. Hjelp åpner på artiklene for delen som er valgt. Et arrangement i planleggingen har «Vis på nettsiden», og Arrangementer på nettsiden har «Åpne i planleggingen».
* En handling bekreftes med en melding som forsvinner av seg selv. En lagring som feiler, vises i et rødt banner og blir ikke stående som om den var lagret.
* **Moduler** (under System & Database) viser hvilke moduler produktet har, og slår delene av dem av og på for hele menigheten (kapittel 2.6).
* **Flater i løsningen** (under Database) slår Min side av og på, og styrer **Menighetens hjemmeside**: enten **Nettsiden her** (nettsiden lages og redigeres i admin), eller **En annen nettside**, da lagres adressen til hjemmesiden (https) og lenkene «Til nettsiden» går dit. Her lagres også valgfri iCal-adresse, og valget styrer omdirigering av forsiden og importkøen på Kalender.
* **Innlogging.** `/admin` er bare for administratorer. Den som ikke er logget inn, sendes til innloggingssiden, og en frivillig får beskjed om at det kreves administrator (kapittel 10.1). Nederst i menyen står hvem som er logget inn, og «Logg ut».
* **Menyen kan foldes.** Fra `md` har menyen en knapp, ‹‹ / ››, på alle faner og detaljsider. Foldet står menyen som en smal rad med ikoner, med tooltip og skjermleserens navn på hvert punkt; tellere og lister skjules, og en uløst «må ordnes» eller en ulagret endring vises som en prikk på ikonet. Standard er foldet under 1280 px og åpen fra 1280 px, og følger vinduet når det endres størrelse. Mens en side redigeres, er menyen foldet, med mindre brukeren har åpnet den. Et trykk på knappen huskes i nettleseren (`menighetsplan:admin-meny`, «open» eller «folded») og vinner over bredden. Under `md` er det uendret: menyen glir inn fra ☰.

### 2.4 Analysebord

Analysebordet er en del av modulen **Analyse**. Det står i menyen under **Analyse** når det er slått på (kapittel 2.6). Det samler det løsningen allerede vet om menighetens liv, slik at ledelsen kan se utviklingen og handle på den: hvem som trenger avlastning, hvilke roller som er vanskelige å bemanne, hvilke grupper som har stilnet, og hvor mange som kommer.

**Prinsipper**

* **Bare det som er lagret.** Hvert tall telles fra databasen. Mangler grunnlaget, vises en strek, aldri null eller et anslag. Feltet **Datagrunnlag** nederst sier hva tallene bygger på og hva som ikke måles.
* **Perioden styrer alt.** Siste 4 uker, 3 måneder (standard) eller 12 måneder (52 hele uker). Hvert tall sammenlignes med like lang periode rett før. Det som er et øyeblikksbilde (tilhørighet, personregisteret), sammenlignes ikke. Unntaket er **Oppgaver tatt** øverst, som alltid regnes fra nå.
* **Svar er ikke oppmøte.** «Kommer» sier hvem som planla å komme. Oppmøtetallet sier hvem som kom. De vises hver for seg.
* **Personer navngis bare der administratoren skal handle:** avlastning, ubrukte frivillige, personer uten gruppe og politiattester. Alt annet er tall.
* **Ingen sporing av besøkende.** Besøk på nettsiden telles anonymt, på et eget bord (kapittel 2.5). Hvem de besøkende er, måles ikke.

**Hva bordet viser**

| Del | Innhold | Definisjon |
|:---|:---|:---|
| Oppgaver tatt | Oppgaver noen har sagt ja til siste døgn, siste 7 dager og siste 30 dager, og ledige plasser de neste 4 ukene, med lenke til Trenger oppfølging | Regnes alltid fra nå, ikke fra perioden. Tatt: en bekreftet tildeling på en oppgave som ikke er strøket, talt fra det seneste av når den ble satt opp og når personen svarte. Det telles likt om personen tok oppgaven selv, svarte ja på en forespørsel eller ble satt opp av en leder: appen lagrer ikke hvilken måte det var. Forfall etterpå telles ikke. Oppgaver som ble lagt inn på én gang fra et ark, telles den dagen de ble lagt inn. Ledige plasser: samme tall som Bemanning per arrangement med «Neste 4 uker» |
| Nøkkeltall | Snitt på gudstjeneste, aktive frivillige, bemanningsgrad, andel med i en gruppe | Snittet regnes bare av gudstjenestene som er talt. Aktiv frivillig: har sagt ja til minst én oppgave på en samling som er holdt i perioden. Bemanningsgrad: bekreftede plasser delt på behovet, på holdte samlinger |
| Oppmøte | Søyle per samling (voksne og barn), snittlinje, liste over samlinger som mangler tall, tabellvisning, CSV | En samling uten tall vises som en lav grå strek, aldri som lavt oppmøte. Gruppesamlinger telles ikke her; de følges med svarene |
| Bemanning per arrangement | Hvor mange holdte samlinger med oppgaver som var fullt bemannet, for alle og for gudstjenestene, sammenlignet med perioden før, og listen over dem som ikke var det | Fullt bemannet: alle plasser i alle oppgavene var bekreftet. En samling uten oppgaver telles ikke |
| Flere oppgaver på samme samling | Hvor mange ganger noen har hatt to eller flere oppgaver på samme samling (for eksempel bilde og møteleder), hvem, de vanligste kombinasjonene og de siste gangene | Andel av tjenestene: av gangene noen tjenestegjorde på en samling, hvor ofte de hadde flere oppgaver. «Samme klokkeslett» vises bare der kjøreplanen har klokkeslett for begge oppgavene |
| Oppgaver og aktiviteter per måned | Hvor stor del av personregisteret som har 0, 1, 2 … 8 eller flere oppgaver i en vanlig måned, med omtrent hvor mange personer det er. Kan byttes til aktiviteter. Antall uten oppgave, antall uten både oppgave og gruppe, og andelen med fire eller flere i måneden | En måned er 30 dager. Perioden deles i måneder, og hver person telles i hver måned. Aktiviteter er oppgaver og gruppesamlinger personen har svart «Kommer» på |
| Hver enkelt | Tabell per person: oppgaver, gudstjenester med oppgave (antall og andel av alle gudstjenestene), ganger med flere oppgaver på samme samling, tjenestegrupper, andre grupper, aktiviteter per måned. Kan sorteres | En leder eller nestleder regnes som med i gruppen |
| Frivillighet og bemanning | Forfall (akutte under 48 timer), avslag, svartid (median), de neste fire ukene, hvor ofte hver har stått på, roller som er vanskeligst å bemanne, «Kan trenge avlastning», «Ikke brukt i perioden» | Avlastning: har stått på minst like mange samlinger som halvparten av ukene i perioden, og minst tre. Ikke brukt: deltaker i en tjenestegruppe uten oppgave i perioden |
| Grupper og fellesskap | Antall grupper per kategori, nye deltakere, meldinger, samlinger og svar per gruppe, sist aktiv, personer uten gruppe | Stille gruppe: verken samling eller melding de siste 30 dagene |
| Personregisteret | Personer, administratorer, stab, offentlige profiler med samtykke, borte i dag, politiattester som er utløpt eller går ut innen 60 dager | Øyeblikksbilde |
| Nettsiden | Nyheter publisert, taler lagt ut (med opptak), sider publisert, kladder og planlagte | Besøk telles på bordet «Besøk på nettsiden» (kapittel 2.5) |

**Tilpass bordet.** Bordet er delt i moduler: nøkkeltall, oppmøte, bemanning per arrangement, flere oppgaver på samme samling, oppgaver og aktiviteter per måned, hver enkelt, frivillighet, grupper, personregisteret, nettsiden og datagrunnlag. Hver administrator kan skjule moduler med øyet på modulen eller under **Tilpass bordet**, og ta dem tilbake med **Vis alle**. Valget lagres på den aktive brukeren (`analyticsHiddenModules`). Til innlogging er på plass, deler alle som bruker samme bruker i testbryteren, samme valg. Det som lagres er hva som er skjult, så en ny modul vises for alle til de selv skjuler den.

**Oppmøtetall.** Administratoren trykker på en søyle eller **Registrer** og skriver inn voksne, barn og en valgfri merknad. Ett tall per samling: en ny telling erstatter den gamle, og den kan fjernes. Bare samlinger som er holdt, ikke er avlyst og ikke er gruppesamlinger, kan telles. **Last ned CSV** gir dato, samling, type, voksne, barn, totalt og merknad, klar for årsmeldingen.

**Simulert menighetsliv.** Under **Database og Testdata** kan administratoren fylle databasen med 12, 26 eller 52 uker tenkt historikk, bygget av personene, gruppene og rollene som finnes: gudstjenester med oppmøtetall, oppgaver med ja, nei og forfall, husfellesskap med svar, og meldinger. Alt er merket og fjernes med **Fjern simulert historikk** uten at noe annet berøres. En søndag som allerede har en gudstjeneste, får ikke en til.

### 2.5 Besøk på nettsiden
**Besøk på nettsiden** er den andre delen av modulen **Analyse**. Den står i menyen under **Analyse**, etter Analysebord, når den er slått på (kapittel 2.6). Den viser hvor mye nettsiden brukes, hva som leses, når besøkene kommer og om de fører til noe, sammenlignet med like lang periode rett før. Perioden er siste 7 dager, 4 uker (standard), 3 måneder eller 12 måneder.

**Prinsipper**

* **Nettsiden teller selv, anonymt.** Den vet hvilken side som vises, når, hvor lenge, og hvilke av dens egne knapper som trykkes. Bare summer per dag lagres.
* **Ingenting lagres hos den besøkende.** Tellingen bruker ikke informasjonskapsler og lagrer ingenting i nettleseren. Den lagrer ingenting om den besøkende eller utstyret: ikke hvor de kom fra, ikke skjermstørrelse, ikke nettleser. Nettleserens navn ses bare på for å kjenne igjen søkeroboter, og lagres ikke.
* **Besøk, ikke personer.** Et besøk er én åpning av nettsiden. Kommer samme person tilbake senere, er det et nytt besøk. Nye og faste besøkende kan derfor ikke skilles. Det ville krevd at nettleseren huskes, og etter ekomloven § 3-15 (i kraft 1. januar 2025) krever det samtykke fra hver besøkende. Statistikk er ikke unntatt.
* **Tid er et anslag.** Tid telles bare mens siden er synlig på skjermen, og høyst 30 minutter per visning. Det som er sett, sendes underveis (etter 5, 15, 30 og 60 sekunder, deretter hvert minutt), så en fane som lukkes, mister lite. Tid per visning er sekundene siden var synlig, delt på alle visningene av den.
* **Bare ekte besøk.** Forhåndsvisninger i admin, sider vist i en ramme, søkeroboter, en kopi av nettsiden på utviklerens egen maskin og nettlesere som har bedt om å holdes utenfor, telles ikke. Min side og admin telles aldri.
* **Menigheten bestemmer.** Nettsiden teller bare mens «Besøk på nettsiden» er slått på under Moduler (kapittel 2.6). Mens den er på, kan tellingen settes på vent på bordet. Da telles ingenting før den slås på igjen.

**Hva bordet viser**

| Del | Innhold | Definisjon |
|:---|:---|:---|
| Nøkkeltall | Besøk, sidevisninger, sider per besøk, tid per besøk, andel besøk med bare én side | Hvert tall sammenlignes med perioden før, når noe ble telt da. Sider per besøk: sidevisninger delt på besøk. Tid per besøk: alle sekunder i visning delt på besøk |
| Besøk over tid | Én søyle per dag (opptil 4 uker), per uke (3 måneder) eller per fire uker (12 måneder) | En dag uten besøk har ingen søyle |
| Mest besøkte sider | Tittel, visninger, andel, tid per visning og hvor mange besøk som startet der | Én side har én adresse: `/Om-oss/`, `/side/om-oss` og `/nettside/om-oss` telles sammen. En side som er fjernet, står med adressen og «Finnes ikke lenger» |
| Sider som aldri åpnes | Publiserte sider uten én visning i perioden | Kladder, planlagte sider og menypunkter som bare leder videre, er ikke med. To sider med samme adresse står én gang |
| Hvor besøkene starter | Siden et besøk begynner på | Den første siden som vises etter at nettsiden er åpnet |
| Adresser som ikke finnes | Adresser noen har prøvd å åpne, uten at det finnes en side | Samme regel som for titler og søkemotorer (`seoForPath`). Viser døde lenker, særlig etter flytting fra en gammel nettside |
| Når kommer besøkene? | Sidevisninger per ukedag og time, og den travleste timen | Norsk tid, uansett hvor den besøkendes klokke står |
| Fører besøket til noe? | Trykk på telefonnummer og e-postadresse, abonnement på kalenderen, avspilte taler, mest leste nyheter og mest avspilte taler | En lydfil telles når den spilles, én gang per avspilling. En tale i Spotify eller video telles der den åpnes |
| Slik telles besøkene | Hva tallene bygger på og hva som ikke måles, og de to bryterne **Tell besøk på nettsiden** og **Ikke tell besøk fra denne nettleseren** | Den første gjelder alle besøkende og lagres i innstillingene (`countVisits`): menigheten kan slå tellingen av, og tallene som er telt, blir stående. Den andre huskes i nettleseren til den som redigerer nettsiden |

**Måles ikke:** hvem de besøkende er, nye og faste besøkende, hvor de kommer fra (søk, Facebook), og hva slags utstyr de bruker. Alt dette krever at noe om den besøkende lagres, hos den besøkende eller hos menigheten.

**Eksempeltall.** Mens appen står i demo, kan bordet fylles med 26 uker eksempeltall, laget for sidene som finnes. De legges bare på dager der ingenting er telt, er merket, og fjernes med **Fjern eksempeltallene** uten at en telt dag røres. Bordet sier fra så lenge perioden inneholder eksempeltall.

**Nullstilling.** **Nullstill besøkstallene** sletter alle tall, og er sperret i produksjon. Besøkstallene er ikke innhold: de følger ikke med i et datasett og tømmes ikke sammen med databasen. Når nettsiden byttes under **Velg menighet**, nullstilles de, siden de gjelder nettsiden som byttes ut.

### 2.6 Moduler

En **modul** er en del av produktet som en menighet enten har eller ikke har. Fanen **Moduler** (under System & Database) viser modulene og slår delene av dem av og på. Den er alltid i menyen.

**Produktets tilleggsmoduler** (produkteiers liste 7. oktober 2026):

| Modul | Status |
|:---|:---|
| **Analyse** | **Levert** som to deler med hver sin bryter: **Analysebord** (kapittel 2.4) og **Besøk på nettsiden** (kapittel 2.5) |
| **Givertjeneste** | **Under arbeid.** Bryteren, gaveformål, tilgang, givere og faste avtaler er bygget (kapittel 2.7) |
| Utleie | **Under bygging** (kapittel 14): grunnmuren er bygget, resten kommer leveranse for leveranse |
| Arrangement, Kommunikasjon, Skjemaer, AI-assistent | **Planlagt.** Står bare som navn på siden. Ingenting er bygget, og ingenting bygges før produkteier ber om det |

Regnskap er ikke en egen modul. Givertjeneste og Utleie skal registrere inntekter og transaksjoner slik at de senere kan rapporteres og eksporteres til regnskap.

**Slik virker det**

* **Menyen i admin** *(30. november 2026)*. Nederst på siden Moduler velger administrator hvilke punkter menyen viser, gruppert i Planlegging og Nettside. Alt vises til noen skjuler det. Valget gjelder alle som bruker admin, i menyen til venstre og på startsiden på mobil. Det er ikke tilgangsstyring: siden kan åpnes fra en snarvei eller adressen. Oversikt, Moduler, Database og Hjelp kan ikke skjules, og tilleggsmodulene styres av sin egen bryter. I demoen gjør eieren valget under Demo-oppsett; det gjelder alle besøkende og overlever nattens nullstilling. Databasereglene er ikke endret.
* **Av til den er valgt.** En del er av til noen slår den på. En database der ingen har valgt, har alt av.
* **Valget gjelder hele menigheten.** Det lagres i databasen, ikke i nettleseren, og alle som bruker admin, ser det samme.
* **Av betyr borte, ikke slettet.** En del som er av, står ikke i menyen, og fanen tegnes ikke: den verken leser eller teller. Åpnes adressen likevel, sier siden at delen ikke er slått på, og viser veien til Moduler. Det som er registrert, blir stående, og er der når delen slås på igjen.
* **Hver del for seg.** Å slå én del av eller på rører ikke de andre.
* **Det som følger med.** Er «Besøk på nettsiden» av, teller ikke nettsiden besøk. Er «Analysebord» av, kan ikke oppmøtetall føres, og «Simulert historikk» under Database vises ikke.
* **Ikke innhold.** Valget følger ikke med i et datasett, og verken «Velg menighet» eller tømming av nettsiden eller planleggeren endrer det. Bare «Slett alt i databasen» under Database fjerner det, sammen med alt annet, og da er alt av igjen.

**Under arbeid.** Kalender og Meldinger er to brytere fra før modulene. De står nederst på siden, merket som uferdige: valget huskes bare i nettleseren, og de styrer foreløpig ikke noe innhold.

**Ikke bygget ennå**

* **Tilgang.** Siden skiller ikke mellom hva en menighet *har fått* og hva den *har slått på*: alle delene som finnes, kan slås på av den som er i admin. Tildeling av moduler og nivå per menighet er trinn 4 (kapittel 14), og krever publiserte databaseregler. Nivåene selv står i kapittel 1.3.
* **Flatene.** Moduler styrer i dag faner i admin og tellingen på nettsiden. Min side og den offentlige nettsiden har ingen deler som styres av en modul.

### 2.7 Givertjeneste *(leveranse 1 og 2a, 26. november 2026)*

Et verktøy for økonomiansvarlig. Menighetsplan erstatter ikke regnskapet. Grunnmuren, giverne og de faste avtalene er bygget. Gaver kan ikke registreres ennå.

| Del | Slik virker den |
|:---|:---|
| **Bryteren** | **Moduler → Givertjeneste**. Av til den er valgt |
| **Gaveformål** (administrator) | Navn, og «Ordinær drift» eller «Øremerket». Typen velges én gang. Et formål slettes ikke, men tas ut av bruk |
| **Menyen** *(1. desember)* | Ett punkt, **Gaver**, med underfanene **Givere** (den med «Givere»), **Gaveformål** (administrator) og **Innstillinger** (administrator og alle med en gavetilgang). Punktet vises bare for den som kan åpne minst én |
| **Innstillinger** | Din tilgang, hvem som har tilgang, og betalingsinformasjonen fra nettside-innstillingene |
| **Givere** (bare med «Givere») | Liste med søk og «Avtalt per måned». Ny giver fra personregisteret eller ekstern; samme person blir ikke giver to ganger. En giver slettes ikke, men settes til ikke aktiv |
| **Giverkortet** | Opplysninger om giveren, og faste avtaler: ny, rett opplysninger, nytt beløp (den gamle avsluttes dagen før), pause, start igjen og avslutt. Skjermen sier alltid at avtalen ikke er bekreftet hos Vipps eller banken. En ekstern giver kan kobles til en person |
| **Avtalt per måned** | Avtalene som gjelder i dag. Kvartal deles på 3 og år på 12 |
| **Logg** | At et giverkort åpnes, skrives i loggen: hvem, hvilken giver og når |
| **Fire tilganger** | Oversikt, Budsjett, Givere og Tilganger, gitt til én og én person. Ingen rolle gir dem, heller ikke administrator. Ingen kan endre sine egne |
| **Google** | Tilgangen tas i bruk med Google, og virker bare med den Google-kontoen. Innloggingslenker på e-post åpner den ikke |
| **Sporbarhet** | Hver tildeling og endring skrives i en logg som ikke kan endres |
| **Demoen** | Alle ser sidene, med oppdiktede eksempler. Der er ingenting stengt |

Første tilgang legges inn for hånd i Firebase Console (`docs/givertjeneste-oppsett.md`). Den som eier Firebase- og Vercel-prosjektet, kan teknisk se alle data.

---

## 3. Webappen (Min side)

| Skjerm | Adresse | Innhold | Status |
|---|---|---|---|
| **Min side** | `/minside` | Tre faner: «Mine oppgaver» (knappen «Ta oppgave» og oppgavene en har sagt ja til), «Mine grupper» og «Kalender». En leder eller nestleder får i tillegg forfall i egne grupper («Må fylles»), gruppene sine øverst med bemanningen, og en rød eller gul prikk i kalenderen der gruppen mangler folk. Fanene er moduler (kapittel 14) | Levert |
| **Oppgave** | `/oppgave/:id` | Tid, sted, instruks og hvem andre som står på. Ta oppgaven, svar på forespørsel, meld forfall | Levert. En grunn for forfallet lagres ikke: den kan være privat, og tas muntlig |
| ~~Gruppeleder~~ | `/leder` | Tatt bort 9. november 2026: innholdet står på Min side. Adressen går til «Mine grupper» | Tatt bort |
| **Gruppe** | `/gruppe/:id` | Arbeidsliste med kommende aktiviteter og oppgaver (åpner på «Mangler»), deltakere og beskjeder til gruppen, med bilde. Møteplanen ligger under blyanten | Levert |
| **Samling** | `/samling/:id` | Kjøreplan: programmet og oppgavene på én tidslinje, med hvem som har sagt ja. Åpnes fra kalenderen på Min side, og er lik for alle. Ledere og administrator går videre med «Åpne planlegging» | Delvis: programmet kan ikke redigeres i løsningen ennå |
| **Husfellesskap** | `/husfellesskap` | Neste møte med vert, tema og bibeltekst. «Kommer» / «Kommer ikke». Deltakerliste. Lederen trykker «Vis for gruppa» for å gjøre et møte synlig på Min side; det sendes ingen e-post eller SMS | Levert |
| Meldinger | `/meldinger` | Går til Min side. Meldingene står i gruppene (modulen Gruppechat) | Plassholderen er tatt bort |
| Kalender | – | Fanen «Kalender» på Min side, en modul som kan slås av | Levert |
| **Kalender** | `/minside?view=kalender` | Fanen «Kalender» på Min side: det som kommer i menigheten og i egne grupper | Levert |

Min side ligger bak innlogging (kapittel 10.1). Øverst til høyre står et rundt merke med initialene til den som er logget inn. Et trykk viser navnet, rollen og «Logg ut». En frivillig ser bare det som gjelder egne grupper. Løsningen kan installeres på mobilen som app (PWA).

### Min side, slik den er

Min side viser så lite som mulig. Overskriften er navnet på fanen som er åpen. På mobil står de tre fanene fast nederst på skjermen, på bredere skjerm rett under overskriften. Siden åpner i «Mine oppgaver».

| Fane | Hva som står der |
|---|---|
| **Mine oppgaver** | Knappen «Ta oppgave (68)» når tre eller flere saker venter (forespørsler, innkallinger og ledige oppgaver i egne grupper). Den åpner listen, som kan snevres inn med tagger. Venter én eller to saker, står kortene rett på siden. Under står oppgavene personen har sagt ja til, den nærmeste først |
| **Mine grupper** | Gruppekortene, med neste samling, siste beskjed og vei inn til gruppa |
| **Kalender** | Filtrene Alle / Gudstjenester / Mine grupper, og hendelsene under. «Mine grupper» vises bare for den som er med i en gruppe. Viser offentlige arrangementer i menigheten og kommende samlinger i gruppene personen er med i. En leder ser en rød eller gul prikk der gruppen mangler folk. Under kalenderen står «Få menighetens kalender i din egen kalender» med «Legg til i Google Kalender», «Legg til på iPhone» og «Kopier abonnementslenke» |

Veiledningen «Slik bruker du Min side» ligger bak et «?» ved overskriften, og åpnes i et vindu.

Ikke bygget i kalenderen:

* Å slå hver kilde (menigheten og hver gruppe) av og på for seg.
* Personlig kalenderabonnement (iCal): tjenesten som lager filen, kjører ikke der løsningen er satt i drift (se kapittel 13). Abonnement på menighetens offentlige kalender står under kalenderen her og på nettsiden.

---

## 4. Nettsiden

| Side | Adresse | Innholdet kommer fra | Status |
|---|---|---|---|
| **Forside** | `/` | Velkomsttekst fra innstillingene. Fremhevet samling eller neste gudstjeneste, og de fire neste samlingene, fra planleggeren. Tre siste nyheter og siste tale fra CMS-et | Delvis: tre infobokser, fellesskapsteksten og gaveteksten står fast i koden |
| **Arrangement** | `/arrangement/<id>` | Arrangementets egen side: bilde, tid, sted, tema, ingress, tekst, knapp og «Legg i kalenderen min». Sier fra når arrangementet er avlyst eller holdt. Bare arrangementer åpne for alle har en side | Levert 12. oktober |
| **Hva skjer** | `/hva-skjer` | Kommende offentlige samlinger fra planleggeren | Levert |
| **Taler** | `/taler` | Talearkivet fra CMS-et, med avspilling og bildet til hver tale | Levert |
| **Fellesskap** | `/fellesskap` | Gruppene som er satt til å vises, med møtetid og hvem man kan kontakte | Levert |
| **Lederskap** | `/lederskap` | Personer med offentlig profil og registrert samtykke | Levert |
| **Faste sider** | `/:slug` | Sidene som er skrevet i CMS-et, for eksempel «Om oss» og «Kontakt» | Levert |
| **Artikkel** | `/artikkel/:id` | En nyhetsartikkel fra CMS-et | Delvis: det finnes ikke noe arkiv med alle artiklene |
| **Meny og bunntekst** | alle sider | Menyen bygges av sidetreet. Bunnteksten henter kontaktinfo fra innstillingene | Levert |

---

## 5. Innholdstyper og felt

Tabellene beskriver dataene slik de faktisk lagres. Felt merket *planlagt* finnes i målbildet, men lagres ikke fra noe skjema i dag.

### 5.1 Arrangement (`Gathering`)
Felles begrep for enhver samling: gudstjeneste, ungdomsmøte, bønnemøte, dugnad, møte i husfellesskap.

| Felt | Type | Påkrevd | Beskrivelse |
|:---|:---|:---:|:---|
| `id` | `string` | Ja | Unik identifikator |
| `title` | `string` | Ja | Tittel, f.eks. «Høsttakkefest & gudstjeneste» |
| `startsAt` | ISO 8601 | Ja | Start, lagret som et eksakt øyeblikk |
| `endsAt` | ISO 8601 | Nei | Slutt |
| `location` | `string` | Nei | Sted. Mangler det, vises «Misjonskirken» overalt |
| `groupId` | `string` | Ja | Ansvarlig gruppe |
| `type` | `"arrangement" \| "gruppesamling"` | Nei | En gruppesamling er aldri med i kontrakt v1 av API-et, selv om den er satt til offentlig |
| `isGudstjeneste` | `boolean` | Nei | Om samlingen er en gudstjeneste. Mangler feltet, leses det av tittelen |
| `theme`, `bibleText` | `string` | Nei | Tema og bibeltekst |
| `hostPersonId` | `string` | Nei | Vert, brukt av husfellesskap |
| `invitationSent`, `invitationSentAt` | `boolean`, ISO 8601 | Nei | Om møtet i husfellesskapet er synlig for gruppa på Min side. Ingen e-post sendes |
| `visibility` | `"intern" \| "offentlig" \| "fremhevet"` | Ja | Den ene bryteren for synlighet (kapittel 7) |
| `isPublic` | `boolean` | Nei | Speil av `visibility` for eldre dokumenter. Leses aldri alene |
| `cancelled` | `boolean` | Nei | Avlyst |
| `programSchedule` | `ProgramItem[]` | Nei | Program: klokkeslett, tittel, beskrivelse og eventuell kobling til en oppgave |
| `imageUrl`, `imageAlt` | `string` | Nei | Bilde på nettsiden: en adresse eller et bilde fra mediebiblioteket, og bildeteksten for den som ikke ser bildet |
| `summary` | `string` | Nei | Ingress: en setning eller to, vist på kortet på forsiden. Uten ingress vises temaet |
| `content` | `string` | Nei | Lengre tekst om arrangementet, skrevet som teksten på en side. Vises på arrangementets egen side |
| `linkUrl`, `linkLabel` | `string` | Nei | Lenke, for eksempel til påmelding, og teksten på knappen («Les mer» når ingen er skrevet). Vises på arrangementets egen side, i ny fane når den går ut av nettsiden |
| `updatedBy`, `updatedAt` | `string`, ISO 8601 | Nei | Hvem som endret sist, og når |

### 5.2 Oppgave (`Task`)

| Felt | Type | Påkrevd | Beskrivelse |
|:---|:---|:---:|:---|
| `id`, `gatheringId`, `groupId` | `string` | Ja | Oppgaven, samlingen den hører til, og gruppen den sorterer under |
| `title` | `string` | Ja | F.eks. «Lydtekniker», «Møteleder», «Kirkekaffe» |
| `neededCount` | `number` | Nei | Hvor mange som trengs. Mangler tallet, regnes det som 1 |
| `description`, `instruction` | `string` | Nei | Kort beskrivelse, og instruks for den frivillige. Åpner instruksen med «Møt opp kl. 09:30», brukes det som oppmøtetid |
| `status` | `"open" \| "assigned" \| "confirmed" \| "vacant" \| "cancelled"` | Ja | **Regnes ut av tildelingene** (kapittel 6). Settes aldri for hånd |
| `lastReminded` | ISO 8601 | Nei | Når noen sist ble purret |
| `updatedBy`, `updatedAt` | `string`, ISO 8601 | Nei | Siste endring |

### 5.3 Tildeling (`Assignment`)

| Felt | Type | Påkrevd | Beskrivelse |
|:---|:---|:---:|:---|
| `id`, `taskId`, `personId` | `string` | Ja | Hvem som står på hvilken oppgave |
| `response` | `"pending" \| "confirmed" \| "declined" \| "withdrawn"` | Ja | Forespurt, akseptert, avslått eller forfall |
| `assignedAt` | ISO 8601 | Nei | Når personen ble tildelt eller forespurt |
| `respondedAt` | ISO 8601 | Nei | Når personen svarte eller meldte forfall |

### 5.4 Person (`Person`)

| Felt | Type | Påkrevd | Beskrivelse |
|:---|:---|:---:|:---|
| `id` | `string` | Ja | Unik identifikator. *Planlagt:* lik brukerens ID ved innlogging |
| `name` | `string` | Ja | Fullt navn |
| `email`, `phone` | `string` | Nei | Privat kontaktinfo. Vises aldri på nettsiden |
| `globalRole` | `"member" \| "admin"` | Ja | Frivillig eller administrator |
| `policeCertificateValidUntil` | `YYYY-MM-DD` | Nei | Utløpsdato for politiattest |
| `unavailablePeriods` | `{ from, to, reason? }[]` | Nei | Perioder personen er borte. Vises som advarsel ved tildeling |
| `isPublicProfile` | `boolean` | Nei | Om personen skal vises på nettsiden |
| `publicTitle`, `publicPhone`, `publicEmail` | `string` | Nei | Tittel og kontaktinfo utad |
| `avatarUrl` | `string` | Nei | Profilbilde |
| `consentToPublishGivenAt`, `consentGivenBy` | ISO 8601, `string` | Nei | **Samtykkelogg:** når samtykket ble registrert, og av hvem |
| `analyticsHiddenModules` | `string[]` | Nei | Modulene personen har skjult på Analysebord. Endres med `arrayUnion` / `arrayRemove` |
| `updatedBy`, `updatedAt` | `string`, ISO 8601 | Nei | Siste endring |

### 5.5 Gruppe (`Group`)

| Felt | Type | Påkrevd | Beskrivelse |
|:---|:---|:---:|:---|
| `id`, `name` | `string` | Ja | Gruppen og navnet |
| `description` | `string` | Nei | Kort omtale, vises på «Fellesskap» |
| `category` | `"tjenestegruppe" \| "husgruppe" \| "strategigruppe" \| "ledergruppe" \| "interessegruppe"` | Nei | Kategori |
| `tags` | `string[]` | Nei | Stikkord |
| `isPublic` | `boolean` | Nei | `false` skjuler gruppen på nettsiden og i API-et. Mangler feltet, vises gruppen |
| `memberIds`, `leaderIds`, `deputyLeaderIds` | `string[]` | Ja, Ja, Nei | Deltakere, ledere og nestledere |
| `meetingSchedule` | `{ weekday, time, frequency }` | Nei | Fast møtetid: hver uke, annenhver uke eller hver måned |
| `memberJoinedAt` | `{ personId: dato }` | Nei | Når hver deltaker ble med |
| `notificationPreferences` | `{ personId: boolean }` | Nei | Om deltakeren vil ha varsler fra gruppen |

### 5.6 Gruppemelding og oppmøte

| Type | Felt | Beskrivelse |
|:---|:---|:---|
| `GroupMessage` | `id`, `groupId`, `senderPersonId`, `senderName`, `content`, `imageUrl?`, `createdAt` | En beskjed i en gruppe, med valgfritt bilde |
| `GatheringAttendance` | `id`, `gatheringId`, `personId`, `status` (`attending` / `declined`), `updatedAt?` | Svaret «Kommer» eller «Kommer ikke» på en samling |
| `GatheringHeadcount` | `id` (`headcount-<samling>`), `gatheringId`, `adults`, `children`, `note?`, `registeredAt`, `registeredBy?` | Hvor mange som var til stede, talt på dagen. Ett per samling. Internt: lastes aldri av nettsiden. Lagres i dag i `cms_settings`, merket `recordType: "gatheringHeadcount"`, fordi reglene i drift ikke slipper inn nye samlinger (kapittel 13) |

### 5.7 Side (`CmsPage`)

| Felt | Type | Påkrevd | Beskrivelse |
|:---|:---|:---:|:---|
| `id`, `title` | `string` | Ja | Siden og overskriften |
| `slug` | `string` | Ja | Adressen, f.eks. `om-oss` |
| `summary` | `string` | Ja | Ingress under tittelen |
| `content` | `string` | Ja | Innholdet, skrevet med innholdsblokker (kapittel 8.3) |
| `isPublished` | `boolean` | Ja | Kladd eller publisert |
| `publishAt` | ISO 8601 | Nei | Tidspunkt for planlagt publisering |
| `status` | `"draft" \| "published" \| "scheduled"` | Nei | Regnes ut av de to feltene over når siden lagres |
| `parentPageId` | `string \| null` | Nei | Hovedfanen siden ligger under. `null` er en hovedfane |
| `menuOrder` | `number` | Nei | Rekkefølge i menyen |
| `inNavMenu` | `boolean` | Nei | Om siden står i menyen |
| `linkUrl` | `string` | Nei | Peker menyvalget til en innebygd side som `/hva-skjer`, eller en ekstern adresse |
| `heroImage` | `string` | Nei | Hovedbilde |
| `metaDescription`, `ogImage` | `string` | Nei | Tekst og bilde for søk og deling |
| `updatedAt` | ISO 8601 | Ja | Sist endret |
| `updatedBy` | `string` | Nei | *Planlagt:* settes når innlogging finnes |

`parentId`, `navOrder` og `publishedAt` lagres som speil av `parentPageId`, `menuOrder` og `publishAt` for eldre dokumenter. `heroCtaText` og `heroCtaLink` lagres tomme og brukes ikke.

### 5.8 Nyhetsartikkel (`CmsNewsArticle`)

| Felt | Type | Påkrevd | Beskrivelse |
|:---|:---|:---:|:---|
| `id`, `title`, `slug` | `string` | Ja | Artikkelen, overskriften og adressen |
| `category` | `"aktuelt" \| "gudstjeneste" \| "ungdom" \| "misjon" \| "familie"` | Ja | Kategori |
| `summary`, `content` | `string` | Ja | Ingress og fulltekst |
| `author` | `string` | Ja | Forfatter, som fritekst |
| `publishedAt` | ISO 8601 | Ja | Publiseringstidspunkt. Nyeste vises først |
| `isPublished` | `boolean` | Ja | Kladd eller publisert |
| `imageUrl` | `string` | Nei | Bilde |
| `imageAlt` | `string` | Nei | Beskrivelse av bildet for skjermleser. Tom når bildet er dekor |
| `expiresAt` | `YYYY-MM-DD` | Nei | «Vises til og med»: siste dag artikkelen står i listene på nettsiden |
| `gatheringRefId` | `string` | Nei | Arrangementet artikkelen hører til. Uten dato vises artikkelen til og med dagen arrangementet holdes |

En nyhet kan få et bilde med beskrivelse for skjermleser, og bildet vises på nyhetskortet og øverst i artikkelen.

**Hvor lenge en nyhet vises** *(levert 12. oktober 2026)*. En artikkel står til den tas ut, med to unntak:

* **Den hører til et arrangement.** Da vises den til og med dagen arrangementet holdes, og går ut av forsiden dagen etter. Flyttes arrangementet, følger artikkelen med. Varer arrangementet over flere dager, gjelder siste dag. Er arrangementet slettet, står artikkelen.
* **Den har en dato i «Vises til og med».** Datoen går foran arrangementet, begge veier.

Dagen er den norske, og skiftet skjer ved midnatt norsk tid. En artikkel som er utløpt, er ute av forsiden og nyhetslistene. Den kan fortsatt leses av den som har adressen, så en lenke som er delt, ikke blir død. I admin står den i listen, merket «Utløpt» med ikon og tekst, og kan gis en ny dato. Løsningen setter aldri en dato av seg selv.

### 5.9 Tale (`CmsSermon`)

| Felt | Type | Påkrevd | Beskrivelse |
|:---|:---|:---:|:---|
| `id`, `title` | `string` | Ja | Talen og tittelen |
| `speaker` | `string` | Ja | Taler, som fritekst |
| `date` | dato | Ja | Når talen ble holdt. Nyeste vises først |
| `bibleText`, `series`, `summary` | `string` | Nei | Bibeltekst, serie og sammendrag |
| `audioUrl`, `spotifyUrl` | `string` | Nei | Lydfil og Spotify-lenke |
| `videoUrl` | `string` | Nei | Video. YouTube-lenker gjøres om til `youtube-nocookie.com` |
| `imageUrl` | `string` | Nei | Bildet til talen: en adresse, eller et bilde fra mediebiblioteket. Vises ved talen i talearkivet, og på forsiden når talen er den nyeste. En tale uten bilde vises uten |
| `speakerPersonId`, `guestSpeakerName`, `gatheringId` | `string` | Nei | *Planlagt:* kobling til person og samling |

### 5.10 Stab, innstillinger og design

| Type | Felt |
|:---|:---|
| `CmsStaffMember` | `id`, `name`, `role`, `email`, `phone`, `category` (`pastor`, `stab`, `lederskap`, `barneleder`), `imageUrl?`, `bio?` |
| `CmsSettings` (ett dokument) | `churchName`, `appName`, `tagline`, `welcomeHeadline`, `welcomeSubtext`, `address`, `phone`, `email`, `officeHours`, `vippsNumber`, `vippsDescription`, `bankAccount`, `orgNumber`, lenker til Facebook, Instagram, YouTube og podkast, og `theme` |
| `CmsDesignTheme` | `primaryColor`, `accentColor`, `backgroundTone` (`stone`, `slate`, `warm`, `pure-white`), `headingFont` (`sans`, `serif`), `bodyFont` (`sans`, `serif`), `borderRadius` (`sharp`, `medium`, `smooth`). `spacingDensity` lagres med de ferdige temaene, men brukes ikke, og kan ikke velges |

---

## 6. Bemanningsmotoren

Én ligning gjelder overalt:

$$\text{Ledige plasser} = \text{Behov (neededCount)} - \text{Bekreftet (confirmed)} - \text{Venter (pending)}$$

Den som har avslått eller meldt forfall, holder ingen plass.

### 6.1 Tre måter å komme på en oppgave

| Handling | Hvem | Resultat |
|:---|:---|:---|
| **Tildel** | Leder eller administrator, når vakten alt er avtalt | Bekreftet med en gang |
| **Forespør** | Leder eller administrator | Venter på svar til deltakeren svarer ja eller nei på Min side eller oppgavesiden |
| **Ta oppgaven** | Den frivillige selv, når en plass er ledig i en av den frivilliges grupper | Bekreftet med en gang |

### 6.2 Forfall

* En bekreftet frivillig som melder forfall, lagres som **forfall**. Et nei på en forespørsel lagres som **avslått**.
* En grunn for forfallet lagres ikke. Det er et valg, ikke en mangel: opplysningen kan være privat, og tas muntlig.
* Kommer forfallet eller avslaget **mindre enn 48 timer før samlingen starter**, er det **akutt**: oppgaven merkes og løftes fram i «Trenger oppfølging» til plassen er fylt igjen.
* Hver tildeling får tidspunkt for når den ble opprettet og når den ble besvart.
* **Unntak: semesterplanen** *(27. oktober, produkteier)*. Den som legger fra seg en oppgave i semesterplanen, lagres som **avslått**, ikke forfall, og ingen varsles. I planlegging langt fram er det å ta og legge fra seg oppgaver ikke et forfall, og forfall der ville bare vært støy. Alle andre steder er det forfall, så de andre blir orientert. Er arrangementet mindre enn 48 timer unna, regnes det likevel som akutt (se over). Se 11.5.

### 6.3 Oppgavens status følger av tildelingene

| Status | Når |
|:---|:---|
| `confirmed` | Alle plasser er fylt av noen som har sagt ja |
| `assigned` | Alle plasser er opptatt, men noen har ikke svart |
| `open` | Minst én plass er ledig |
| `vacant` | En plass ble ledig ved et akutt forfall, og er ikke fylt igjen |
| `cancelled` | Oppgaven er avlyst |

Statusen lagres i samme skriving som endringen i tildelingene eller behovet. Den kan derfor ikke si noe annet enn tildelingene.

### 6.4 Slik vises bemanningen (WCAG AA)
Alltid ikon og tekst, aldri farge alene:

* 🟢 **Dekket:** hele behovet er bekreftet, f.eks. `Dekket (2/2)`
* 🟡 **Venter på svar:** ingen har bekreftet, men noen er forespurt
* 🔴 **Mangler X:** det mangler folk. Én bekreftet av to er rødt, også når den andre er forespurt. Et forfall holder oppgaven rød til plassen faktisk er dekket

En samling er rød så lenge én oppgave er rød, gul når ingen er røde og minst én er gul, og ellers grønn.

I Bemanning (11.2) vises de samme tilstandene slik: hvert team har et kort, og headeren teller bekreftet (hake), venter (klokke) og ledig (stiplet ring) med tall og ord for skjermlesere. Ledig plass står som «Ledig plass» med knappen «Fyll plassen». Oppsummeringslinja over fanene er hvit, og farge er bare en ekstra markering.

---

## 7. Synlighet og personvern

Tre regler avgjør hva en besøkende ser. Hver av dem ligger ett sted i koden og brukes av både nettsiden og API-et.

### 7.1 Samlinger: én bryter
Feltet `visibility` er den eneste bryteren:

* **`intern`** – bare for deltakere, ledere og stab. Skjult i kalenderen og i API-et.
* **`offentlig`** – vises i kalenderen på nettsiden.
* **`fremhevet`** – offentlig, og løftet fram øverst på forsiden.

### 7.2 Hva forsiden løfter fram
1. En fremhevet samling som ikke er avlyst og ikke er passert.
2. Ellers neste gudstjeneste.
3. Ellers den neste offentlige samlingen.

En avlyst samling løftes aldri fram. Kalenderen viser bare kommende samlinger.

### 7.3 Grupper
En gruppe vises på «Fellesskap», «Lederskap» og i API-et til en administrator fjerner krysset «Vis gruppen på nettsiden». En skjult gruppe gir verken fra seg navnet eller møtetiden sin.

### 7.4 Personer
En person vises bare når «Vis offentlig» er satt **og** et samtykke er registrert, med tidspunkt og hvem som registrerte det. Da vises navn, tittel utad og kontaktinfo utad. Privat telefon og e-post er aldri med. Tas krysset bort, fjernes samtykket.

---

## 8. CMS-et i detalj

### 8.1 Sider og meny
* Menyen har to nivåer: hovedfaner og underfaner. Rekkefølgen endres med dra og slipp.
* Den offentlige menyen og sidelisten i admin bygges av samme sidetre.
* Slettes en hovedfane, flyttes underfanene opp til toppnivå i samme lagring, slik at ingen side blir uten vei inn.
* En hovedfane med undersider har en linje «Oversikt» først i undermenyen. Den slås av og på med bryteren «Vis i menyen» på linjen i Sidestruktur. Av gjør siden til bare en overskrift i menyen (`menuOnly`), og siden selv vises ikke.
* Et menyvalg kan peke på en innebygd side (`/hva-skjer`, `/taler`, `/fellesskap`) i stedet for en egen tekstside.

### 8.2 Kladd, publisert og planlagt
* **Kladd:** vises ikke i menyen, og adressen svarer «Siden ble ikke funnet».
* **Publisert:** vises med en gang.
* **Planlagt:** publisert med et tidspunkt fram i tid. Siden blir synlig av seg selv når tidspunktet er passert. Til da sier adressen når siden kommer.

### 8.3 Innholdsblokker
Innholdet skrives som tekst med ferdige blokker. Blokkvelgeren setter dem inn, og redaktøren fyller ut teksten. Innholdet vises aldri som rå HTML.

| Blokk | Skrives slik |
|:---|:---|
| Overskrift | `# Stor`, `## Mellom`, `### Liten` |
| Liste | `- punkt` eller `1. punkt` |
| Uthevet og kursiv | `**fet**`, `*kursiv*` |
| Lenke | `[tekst](/intern-side)` eller `[tekst](https://…)` |
| Infoboks | `:::callout[info] Tittel` … `:::` (også `warning`, `success`, `primary`) |
| Bilde med tekst | `:::media-left[bildeadresse]` eller `:::media-right[bildeadresse]` … `:::` |
| Kort side ved side | `:::grid`, deretter `:::card Tittel` for hvert kort, avsluttet med `:::` |
| Sitat | `:::quote[Kilde]` … `:::` |
| Handlingsknapp | `[Knapp: Tekst](/lenke)` |

### 8.4 Bilder
Et hovedbilde lastes opp fra maskinen, limes inn som adresse eller velges blant ferdige bilder. Et opplastet bilde skaleres ned til maks 1400 piksler og komprimeres i nettleseren.

Et bilde som lastes opp i bildevelgeren, går via Mediebiblioteket til bildelageret (Firebase Storage), og siden får bare en henvisning til det. Fra 21. oktober 2026 går også logoen og toppbildet i nyhetsbrevet dit. Bilder som er lagret som tekst fra før, flyttes med «Flytt til bildelageret» under Mediebibliotek.

### 8.5 Design
Fanen «Tema & designsystem» har fem ferdige temaer (Klassisk menighetsblå, Nordisk salvie, Varm terracotta, Dyp vinrød, Moderne indigo) og egne valg. Det som lagres, gjelder hele nettsiden med en gang:

| Valg | Virkning på nettsiden |
|:---|:---|
| **Primærfarge** | Knapper, lenker, menyen, fremhevede bokser og de mørke flatene |
| **Aksentfarge** | Handlingsknapper, merker og ikoner på mørk bakgrunn |
| **Bakgrunnstone** | Bakgrunnen på alle sider |
| **Skrift** | Overskrifter og brødtekst, hver for seg: sans eller serif |
| **Hjørneavrunding** | Kort, bokser, bilder og knapper: skarp, balansert eller myk |

Administratoren velger én farge. Løsningen lager elleve toner av den, fra nesten hvit til nesten svart, slik at hver flate får en tone som passer. Tonene har fast lyshet uansett hvilken farge som velges. Derfor er hvit tekst lesbar på en primærknapp og mørk tekst lesbar på en aksentknapp også når noen velger gult eller lyseblått (WCAG AA, dekket av tester).

Fargene som har en fast betydning, følger ikke temaet: rødt for avlyst, gult for varsel, grønt for bekreftet, og fargen som skiller gruppekategoriene fra hverandre. Adminpanelet og Min side har sitt eget, faste utseende.

### 8.6 Søk og deling
Hver adresse på nettsiden har sin egen tittel, beskrivelse og sitt eget delingskort. De står i siden slik serveren sender den, så både søkemotorer og tjenester som viser en lenke (Facebook, Messenger, Slack) ser dem.

| Adresse | Tittel | Beskrivelse | Bilde |
|:---|:---|:---|:---|
| Forsiden | Menighetens navn og slagord | Velkomstteksten | Forsidens delebilde |
| En CMS-side | Sidens tittel og menighetens navn | Feltet «Beskrivelse i søkeresultater», ellers ingressen | Delebildet, ellers hovedbildet |
| En nyhetsartikkel | Artikkelens tittel og menighetens navn | Ingressen | Artikkelens bilde |
| Kalender, taler, fellesskap, lederskap | Sidens navn og menighetens navn | En fast setning, eller CMS-siden som peker dit | – |

* Mangler et bilde, vises menighetens ikon.
* Et bilde må ha en nettadresse for å kunne deles. Et hovedbilde som er lastet opp fra maskinen, brukes derfor ikke som delebilde.
* En adresse uten publisert side svarer «ikke funnet» (404) og holdes utenfor søkeresultatene. Det gjelder også kladder og sider som er planlagt publisert senere.
* Min side og adminpanelet holdes utenfor søkeresultatene.
* Redaktøren ser en forhåndsvisning av søkeresultatet og delingskortet, bygget av de samme reglene.

Nettstedets adresse leses av forespørselen. Den kan settes fast med miljøvariabelen `SITE_URL` (for eksempel `https://lillesandmisjonskirke.no`).

### 8.7 Kjente begrensninger i CMS-et

| Område | I dag | Konsekvens |
|:---|:---|:---|
| Bilder | Personbilder og bilder i gruppechatten lagres fortsatt som tekst i dokumentet | Personbildene ligger i personregisteret, som er lukket; i bildelageret ville de kunne leses av alle som har lenken. Gruppechatten hører til webappen |
| Design | Skriftvalget står mellom skriftene maskinen alt har | Menigheten kan ikke velge en egen skrift eller laste opp logo |
| Kladder | Skjules i visningen, men leveres til nettleseren | En kladd er ikke hemmelig. Løses sammen med innlogging |
| Forside | Tre infobokser, fellesskaps- og gaveteksten står i koden | Kan ikke endres uten en utvikler |
| Stab | «Lederskap & stab» er en egen liste | To kilder for de samme menneskene, og listen har ingen samtykkelogg |
| Nyheter | Ingen arkivside, ingen utløpsdato, ingen kobling til samling | Eldre artikler er bare tilgjengelige via direkte lenke |

---

## 9. Offentlig API

Serveren leverer et åpent JSON-API som eksterne nettsider kan lese. Bare hvitelistede felt slipper ut. Personer, oppgaver, tildelinger og meldinger er aldri med.

| Endepunkt | Innhold |
|:---|:---|
| `GET /api/offentlig/arrangementer?fra=…&til=…` | Kontrakt v1: offentlige samlinger, tider med norsk tidssone |
| `GET /api/public/gatherings` | v1.1: samlinger, med feltet `fremhevet` |
| `GET /api/public/groups` | v1.1: grupper som vises utad |
| `GET /api/public/recurring` | v1.1: faste møtetider |
| `GET /api/public/all` | v1.1: alt samlet |

**Der løsningen er satt i drift (Vercel), kjører ikke denne serveren.** Der svarer bare kalenderabonnementet, `GET /api/offentlig/kalender.ics`, som er en egen liten funksjon (se «Kalenderabonnementet der løsningen er i drift» i kapittel 12). Andre adresser under `/api` svarer «finnes ikke». JSON-endepunktene over finnes bare der `server.ts` kjøres.

Kontrakten står i `INTEGRASJON-MENIGHETSPLAN.md`. Det eksterne CMS-et (`menighetsplan_ClaudeCMS`) er en egen løsning som leser dette API-et. Koden for det hører ikke hjemme i dette repoet.

---

## 10. Sikkerhet og tilgang

| Område | Mål | I dag |
|:---|:---|:---|
| Innlogging | Frivillige logger inn med Google-konto eller en lenke på e-post. Rollen styrer hva man ser og kan gjøre | **Levert 7. oktober** for skjermene: Min side krever at man står i personregisteret, og admin krever administrator (kapittel 10.1) |
| Regler i databasen | Besøkende leser bare offentlige data. En frivillig endrer bare sitt eget. Bare administrator endrer offentlige profilfelt og samtykke | **Skrevet og prøvd lokalt 12. oktober** (kapittel 12, «Lukket database»). Ikke publisert i noen database ennå. Demoen har sine egne, åpne regler |
| Sporbarhet | `updatedBy` er alltid den innloggede brukeren | **Delvis.** Regelen finnes, men gjelder først når noen er logget inn |
| Personregisteret | Lastes bare for innloggede | **Levert 12. oktober** for en menighets egen installasjon: en besøkende får bare de offentlige kopiene av personer med samtykke. Demoen og utviklermaskinen laster fortsatt hele registeret, for der går hvem som helst inn som en person |
| Samtykke | Ingen person vises uten registrert samtykke | **Levert** |
| API | Ingen persondata ut | **Levert** |

**Databasen inneholder bare demodata.** Ekte persondata skal ikke legges inn før reglene i `firestore.rules` er prøvd og publisert i menighetens egen database. Reglene i `firestore.demo.rules` er åpne, og skal aldri publiseres i en database med ekte personer.

### 10.1 Innlogging og roller

**To veier inn, ingen passord.** På `/logg-inn` velger man «Fortsett med Google» eller skriver e-postadressen sin og får en lenke som logger inn. Lenken virker én gang. Åpnes den på en annen enhet enn den ble bestilt fra, må adressen skrives inn på nytt, så en lenke på avveie ikke er nok.

**Kontoen er ikke personen.** En konto er det man logger inn med. En person er en rad i menighetens personregister. De kobles med e-postadressen: kontoens bekreftede adresse må stå på nøyaktig én person i registeret. Store og små bokstaver spiller ingen rolle.

| Den som logger inn | Får |
|:---|:---|
| Står i registeret med adressen | Min side, som den personen |
| Står der som administrator | Min side og admin |
| Står ikke i registeret | Beskjed om å kontakte menigheten, og «Logg ut og prøv en annen konto». Ingenting annet |
| Har en adresse flere personer deler | Beskjed om at adressen ikke sier hvem man er, og at menigheten må rette det |

**Tre roller, og de følger av personen.** *Administrator* står på personen i registeret. *Gruppeleder* er den som leder minst én gruppe, som leder eller stedfortreder. *Frivillig* er alle andre i registeret. Rollen lagres ikke på kontoen, så den endres i det personen endres i registeret.

**Bak innlogging.** Min side med undersidene krever at man står i registeret. Admin krever administrator. Den offentlige nettsiden er åpen. Planleggingsdataene (oppgaver, tildelinger, meldinger, oppmøte) hentes bare for den som er inne, og fjernes fra nettleseren ved utlogging.

**Første administrator** legges inn utenfra, én gang, av den som setter opp installasjonen: `npm run first-admin -- e-postadresse "Navn"`. Deretter legger administratoren inn de andre i admin. Uten en administrator i registeret kommer ingen inn i admin.

**Testbryteren er borte.** Det går ikke an å velge hvem man er uten å logge inn. Testverktøyet på husfellesskapssiden er fjernet. På en utviklers egen maskin, og bare der, kan man gå inn som en person fra registeret; den muligheten finnes ikke i en menighets publiserte løsning. Demoen er eneste unntak: der går alle inn uten innlogging (kapittel 1.4), og den har bare eksempeldata.

**Må slås på per installasjon.** I Firebase-prosjektet må innloggingsmåtene «Google» og «E-postlenke» være slått på, og adressen installasjonen ligger på, må stå blant de godkjente domenene. Uten det sier innloggingssiden at innloggingsmåten ikke er slått på.

---

## 11. Planleggingsrutiner

### 11.1 «Lag neste arrangement»
Oppretter en ny samling på valgt dato med samme klokkeslett, og kopierer oppgavene og behovet. Personlisten er tom, slik at nye kan tildeles eller forespørres.

### 11.2 Kjøreplan, Program og Bemanning
Kjøreplanen alle ser (`/samling/:id`) viser programmet og oppgavene på én tidslinje. Et programpunkt som er koblet til en oppgave, viser hvem som står på den. Et programpunkt uten oppgave har ingen ansvarlig, og en samling uten program viser bare oppgavene sine. Løsningen viser aldri et program eller et navn som ikke er registrert.

Kjøreplanen alle ser, fra kalenderen på Min side, viser bare dem som har akseptert. Planleggingen (`/leder/samling/:id` og `/admin/samling/:id`) har to visninger *(levert 20. oktober)*:

- **Program** (`?vis=program`): programpostene med klokkeslett, tema, rolle, team og hvem som er satt opp. Bemanningen endres ikke her. Administrator flytter programposter med dra og slipp.
- **Bemanning** (`?vis=bemanning`, åpnes først): hver rolle én gang, også når programmet bruker den i flere programposter. Hvert team har et kort, med tellerne bekreftet, venter og ledig i headeren. Under `md` er kortet foldet til headeren når visningen åpnes; fra `md` og opp står alle åpne. Et trykk på headeren folder eller åpner teamet på alle skjermer, og kortene står i så mange kolonner som får plass (minst 20 rem hver, med 16 px mellom), der hvert nytt kort går i den korteste kolonnen, så det ikke er hull under korte kort; første rad står fra venstre i teamrekkefølgen. Et team med en gruppe har et lite gruppeikon (på PC vises det når pekeren er over kortet), som åpner teamets gruppekort i en popup over Bemanning, med aktiviteter, gruppechat og deltakere; lukkes popupen, står man der man var. Fra `xl` (1280 px) står programmet til venstre, som en smal panel som kan foldes til en stripe (valget huskes i nettleseren). Hver post viser tid, tittel, og under den rollen med navnene på dem som har sagt ja. Er noen ledige eller har meldt forfall, står det etter navnene i rødt med ikon, som «2 ledige» eller «forfall, 1 ledig». En leder ser bare navnene på poster i andre grupper. Et trykk på en post som har en rolle du kan se, åpner teamet om det er foldet, slår av filteret «Vis bare det som må ordnes» om nødvendig, merker rollen og ruller til den. «Fold ut alle» og «Fold sammen alle» åpner og folder alle teamene. En rolle uten programtid står med «Utenfor programmet» i det grå båndet. Under hver rolle står klokkeslettene den brukes, og personene, én per linje. Ledig plass får knappen «Fyll plassen», som åpner «Tildel» (avtalt) og «Forespør» (forespørsel). De som har sagt nei, står bak en knapp «N sa nei». Et trykk på en person gir Bekreftet, Forespurt, Forfall og Slett, og et trykk på navnet ringer når registeret har nummeret. Et trykk på rollenavnet viser instruksen. «Vis bare det som må ordnes» skjuler alt som er dekket, og en rolle som endres mens visningen er åpen, blir stående.

En gruppeleder ser hele programmet, med status på egne grupper og bare navn på dem som har akseptert i andre. Under Bemanning ser hun bare egne grupper, og kan gjøre det samme som administrator der.

**Forrige og neste:** Pilene ved datoen i headeren går til forrige og neste samling i den rekken samlingen hører til: samme serie, alle gudstjenester på tvers av grupper, eller samlinger av samme slag i samme gruppe. Avlyste er med. Trykk på datoen for en liste med tre før og ti etter, og fanen (Program eller Bemanning) beholdes. En leder ser bare de samlingene hun kan åpne.

**Møteleder og taler øverst:** Under tittel, dato, sted og temaet står en linje: «Møteleder: …» og «Taler: …», med navnene på dem som har sagt ja til oppgaven med rollen Møteleder (også under navnene Gudstjenesteleder og Leder) og Taler. Har arrangementet en slik oppgave uten at noen har sagt ja, står «ledig» med varselikon. Har arrangementet ingen slik oppgave, står linja ikke der (`roleHolderNamesOf` i `src/utils/gatherings.ts`).

**Notater:** En rad under linja med Møteleder og Taler, som er lukket til den åpnes. Står det tekst, har ordet en liten indigo prikk. Notatet lagres ikke på arrangementet, fordi arrangementet kan leses av alle på nettsiden, men som ett dokument per arrangement i `cms_settings` (`gathering-note-<id>`). Bare administrator skriver det, med «Lagre» eller Ctrl+S. En leder ser teksten, men ikke et felt å skrive i. Nullstillingen av demoen lar notatene stå, og de er med i datasettet som annet innhold under nettsiden.

**Utskrift:** «Skriv ut» gir et ark med tittel, tid, sted, tema, linja med Møteleder og Taler, notatet (uten å folde det ut, bare når det står tekst) og fanen som vises, Program eller Bemanning. Sidepanelet med programmet, pilene og datovelgeren, fanene, verktøyknappene, «Fyll plassen», filter- og foldeknappene og teamikonet står ikke på papiret.

**E-post til alle som er med:** Konvolutt-ikonet i øverste rad, bare for administrator, åpner en dialog. Mottakerne er alle med en åpen tildeling på arrangementet, bekreftet eller spurt, én gang hver. De uten brukbar e-postadresse nevnes ved navn. Emnet fylles inn med tittel og dato, og teksten er tom. Utsendingen går gjennom den samme utsendingen som «Send e-post», til en egen mottakerliste som ikke er et nyhetsbrev, så den har ingen avmeldingslenke. Den føres i loggen med tittel og dato. Uten lagret svaradresse, og i demoen, sier dialogen det med en lenke til «Send e-post».

**Melding til teamene:** Snakkebobla-ikonet i øverste rad, bare for administrator, åpner en dialog med teamene på arrangementet. Hvert team står én gang, og alle er valgt fra start. Teksten sendes som den står til hvert valgt team i teamets gruppechat, uten noe skrevet foran. Etter sendingen kommer en melding om hvor mange team den gikk til.

**Planlagt:** skjermbilde for å redigere programmet.

### 11.3 Purring
«Purr» er tatt bort *(20. oktober, produkteier)*: svarer ikke en person på forespørselen i appen, er det bedre å ringe. Under Bemanning ringer et trykk på navnet øverst i personmenyen. Feltet `lastReminded` blir liggende på eldre oppgaver, men skrives og leses ikke.

### 11.4 YouTube uten sporing
YouTube-lenker på taler gjøres om til `youtube-nocookie.com`, slik at en besøkende ikke får sporingskapsler før videoen spilles av.

### 11.5 Semesterplan
Administrator frigir planleggingen av et semester. Alle som er med i et team med oppgaver i perioden, går gjennom arrangementene ett om gangen på Min side og tar oppgaver, sier fra at de ikke kan, eller går videre (`src/utils/semesterPlan.ts`, `SemesterPlanPage.tsx`, `SemesterPlanFormCard.tsx`).

**Admin** (Planlegging › Semesterplan):

| Del | Slik er det |
|:---|:---|
| **Ny semesterplan** | Navn, første og siste dag, svarfrist, og når planen åpner (dato og klokkeslett). Mens skjemaet fylles ut, står det hvor mange arrangementer med oppgaver for team planen har, og hvor mange som får flagget. Planer kan ikke overlappe |
| **Datoer** | Skrives og vises som `dd.mm.åååå`, klokkeslett som `tt:mm`, uansett hvilket språk nettleseren har. `1.1.2027` og `2100` rettes til `01.01.2027` og `21:00` når feltet forlates (`src/utils/norwegianDateInput.ts`) |
| **Status** | **Planlagt** før den åpner, **Åpen** til og med svarfristen, **Lukket** etter. Ingen ser planen før den åpner |
| **Under hver plan** | Antall arrangementer, hvor mange som får flagget, og hvor mange som har gått gjennom. **Endre**, **Kopier lenke** (lenken de frivillige går gjennom planen på) og **Slett** |
| **Åpne på nytt** | En lukket plan kan åpnes igjen med ny åpning og ny svarfrist. Da får alle flagget igjen og begynner fra første kort. Det de har sagt at de ikke kan, huskes |
| **Hvilke arrangementer** | De som ligger mellom første og siste dag, ikke er avlyst og har minst én oppgave for et team. Det regnes ut når planen vises: et arrangement som legges inn senere i perioden, kommer med av seg selv |

**Den frivillige** (Min side):

| Del | Slik er det |
|:---|:---|
| **Flagget** | «Semesterplanen for {navn} er klar», med antall arrangementer og svarfristen, og **Start**. Står til man er ferdig, eller planen lukkes |
| **Kortene** | Ett arrangement per kort, med oppgavene for alle teamene man er med i. **Ta oppgave** på en rolle med ledig plass, **Kan ikke** for hele dagen, eller **Neste**. Alt lagres med en gang, så man kan gå fra og fortsette der man slapp |
| **Legge fra seg en oppgave** *(27. oktober, produkteier)* | Et trykk på den grønne linjen «Du står på …» gjør oppgaven ledig igjen. Ingen ny knapp og ingen tekst. Det lagres som avslått og ikke forfall, så lederne får ingen varsler (se 6.2). Gjelder bare oppgaver man har tatt selv: «Du er spurt om …» svares på fra Min side |
| **Slutten** | «Takk! Du er ferdig med semesterplanen», med oppgavene man har tatt, og **Gå gjennom igjen** |

**Møteleder** *(27. oktober)*: Møteleder og Taler hører til et team (i demoen «Møteledere og talere»), så de kommer med i semesterplanen. Den som har sagt ja til Møteleder på en gudstjeneste, kan endre kjøreplanen for den gudstjenesten fra oppgaven sin (**Se og endre programmet**): flytte, endre og legge til programposter. Databasen tillater det bare for den som har sagt ja til nettopp den rollen på nettopp det arrangementet, og bare programmet.

---

## 12. Hva som er levert

### Grunnlaget (Google AI Studio, til 28. september 2026)
De tre flatene, Firestore-databasen, bemanningsmotoren, husfellesskap, gruppemeldinger, det offentlige API-et (v1 og v1.1) og første utgave av CMS-et.

### Kvalitet og oppretting (1.–3. oktober 2026)

| Område | Levert |
|:---|:---|
| **Fundament** | Streng typesjekk. Testløp med Vitest: over 430 tester som kjører den ekte koden. Nye dokumenter bygges ett sted. En lagring som feiler, vises for brukeren |
| **Datalaget** | Skjermen viser bare det databasen har. Det som hører sammen, lagres i én operasjon. To samtidige endringer kan ikke overskrive hverandre. Testene kjører mot den ekte Firestore-klienten uten nett |
| **Bemanning** | Oppgavens status regnes ut av tildelingene. En frivillig kan ta en ledig oppgave og svare på en forespørsel. Forfall med 48-timersregel og tidsstempler |
| **Min side** | Bruker dagens dato i stedet for en fast demodato. «Trenger svar» er sortert etter hva som haster |
| **Nettsiden** | Forsiden følger «fremhevet», ellers neste gudstjeneste. Kalenderen viser kommende samlinger. Grupper kan skjules. Et interesseskjema som ikke lagret noe, er erstattet med hvem man kan kontakte. Personer vises bare med samtykke |
| **Kjøreplan** | Viser bare det som er registrert. Et oppdiktet standardprogram og oppdiktede navn er fjernet |
| **CMS** (AI Studio, 2. oktober) | Sidetre med dra og slipp, innholdsblokker, hovedbilde, design-fane, søk og deling, planlagt publisering, forhåndsvisning |
| **Design** (3. oktober) | Temaet som velges i admin, styrer hele nettsiden: farger, bakgrunn, skrift og avrunding. Lesbarheten er sikret for alle fargevalg |
| **Søk og deling** (3. oktober) | Hver adresse har egen tittel, beskrivelse og delingskort i siden slik serveren sender den. Ukjente adresser og kladder svarer «ikke funnet» |
| **Opprydding** | De største filene er delt i én fil per fane og dialog. Hardkodede demo-ID-er, datoer og steder er ute av logikken. Utviklerord er ute av skjermbildene |
| **Ytelse** (5. oktober) | Code splitting: offentlige ruter lastes uten admin, Min side og CMS-panel. Admin-faner hentes ved behov, med forhåndshent ved peker over menyvalg. Firebase og React er egne Vite-biter. Ved utdatert chunk etter deploy: automatisk én gangs reload på ruter, manuell «Last på nytt» i admin-faner |

### Analysebord (5. oktober 2026)

| Område | Levert |
|:---|:---|
| **Analysebord** | Ny fane nederst i menyen (kapittel 2.4), fra 7. oktober en del av modulen Analyse. Utregningene er rene funksjoner med tester (`src/utils/churchAnalytics.ts`) |
| **Oppmøtetall** | Ny datatype `GatheringHeadcount`, registreres og rettes fra bordet. Prøvd mot databasen i drift: lagres, leses tilbake og fjernes |
| **Simulert menighetsliv** | Historikk for å prøve bordet, under Database og Testdata. Prøvd mot databasen i drift: 862 dokumenter skrevet, ingen dobling ved ny kjøring, alt fjernet igjen |
| **Trenger oppfølging** | En oppgave på en samling som er over, telles ikke lenger som ubesatt i menyen og vises ikke under «Trenger oppfølging» eller «Venter på svar». «Alle oppgaver» viser fortsatt alt |
| **Menighetens helse** | Fire nye moduler: bemanning per arrangement, flere oppgaver på samme samling, oppgaver og aktiviteter per måned (0–8 eller flere), og hver enkelt. Simuleringen bemanner nå også møteleder og taler, slik at doble oppgaver forekommer |
| **Tilpass bordet** | Hver administrator velger hvilke moduler som vises. Valget lagres på personen. Prøvd mot databasen i drift |

---
### Besøk på nettsiden (7. oktober 2026)

| Område | Levert |
|:---|:---|
| **Anonym telling** | Nettsiden teller sidevisninger, besøk, tid i visning, adresser uten side og handlinger, som summer per dag. Ingenting lagres hos den besøkende (kapittel 2.5). Reglene er rene funksjoner med tester (`src/utils/siteTraffic.ts`, `src/utils/visitTracker.ts`) |
| **Bordet** | Ny fane **Besøk på nettsiden**, fra samme dag en del av modulen Analyse: nøkkeltall, besøk over tid, mest besøkte sider, sider som aldri åpnes, hvor besøkene starter, adresser som ikke finnes, når besøkene kommer, og handlinger |
| **Eksempeltall og nullstilling** | Eksempeltall for demonstrasjon, merket og fjernbare. Nullstilling er sperret i produksjon |
| **Menighetens valg** | Tellingen kan slås av og på fra bordet. Den som redigerer nettsiden, kan holde sin egen nettleser utenfor |
| **Analysebord** | «Besøk på nettsiden måles ikke» er erstattet av en lenke til det nye bordet |

### Moduler (7. oktober 2026)

| Område | Levert |
|:---|:---|
| **Styringen** | Én liste over produktets moduler og delene som kan slås på (`src/pages/admin/addons.ts`). Menyen, siden Moduler og sperren foran en fane tegnes fra den (kapittel 2.6) |
| **Siden Moduler** | Kort med bryter for hver del av Analyse, de planlagte modulene som navn, og Kalender og Meldinger merket som uferdige |
| **Analyse som modul** | Analysebord og Besøk på nettsiden er av til de slås på. Menyseksjonen heter Analyse (før: Innsikt) og vises bare når noe under den er på. Nettsiden teller besøk bare mens delen er på |
| **Lagring** | Valget lagres for hele menigheten, ett felt per del, og er ikke en del av et datasett |

### Nøytral og flyttbar app (7. oktober 2026)

Trinn 1 av «Klar for flere menigheter» (kapittel 14).

| Område | Levert |
|:---|:---|
| **Databasen** | Appen, serveren og skriptene leser hvilken database de hører til, fra installasjonens innstillinger (`VITE_FIREBASE_*`, se `.env.example`). Fila med én fast database er fjernet |
| **Ikke satt opp** | En installasjon uten innstillinger viser én melding om hva som mangler, og leser ingen database. Den kobler seg aldri til en annen menighets |
| **Ingen menighets opplysninger** | Før en menighet har lagt inn sine egne innstillinger, vises navnet «Menigheten» og ingenting annet. De oppdiktede opplysningene (adresse, telefon, Vipps, konto, organisasjonsnummer) vises bare når demodataene er lagt inn |
| **Tomme felt** | Bunnen av nettsiden, gaveblokken og kontaktsiden viser bare det som er fylt inn. En tom rad eller en lenke til ingenting tegnes ikke |
| **Faste tekster** | Setningen om tilknytning til Misjonskirken Norge, mottoet som sto fast i menyen og på Min side, og «Sprell Levende» i standardtekstene er tatt ut. Standardstedet for et arrangement uten sted er «Kirken» (før: «Misjonskirken» i appen og «Lillesand Misjonskirke» i API-et) |
| **Vakt** | En test går gjennom koden og feiler hvis en fil utenom demodataene nevner én menighet, ett kirkesamfunn eller én database |

### Innlogging og roller (7. oktober 2026)

Trinn 2 av «Klar for flere menigheter» (kapittel 14).

| Område | Levert |
|:---|:---|
| **Innlogging** | Google-konto eller lenke på e-post, på `/logg-inn`. Ingen passord. Feil sies på norsk, uten koder |
| **Konto og person** | Kontoens bekreftede e-postadresse peker ut personen i registeret. Den som ikke står der, eller deler adresse med en annen, kommer ikke inn og får vite hvorfor |
| **Roller** | Administrator står på personen. Gruppeleder følger av gruppene. Frivillig er alle andre i registeret |
| **Sperren** | Min side krever at man står i registeret, og admin krever administrator. Planleggingsdataene hentes bare for den som er inne, og fjernes ved utlogging |
| **Testbryteren** | Fjernet fra menyen på nettsiden, Min side og alle undersidene. Testverktøyet på husfellesskapssiden og den gamle innstillingssiden er fjernet |
| **Første administrator** | Legges inn med `npm run first-admin` av den som setter opp installasjonen |
| **Ikke levert her** | Reglene i databasen er fortsatt åpne (trinn 4). Selve innloggingen mot Google og e-post er ikke prøvd i drift: innloggingsmåtene må først slås på i Firebase-prosjektet |

### Nivåene og stripen i demoen (8. oktober 2026)

Trinn 3a av «Klar for flere menigheter» (kapittel 14).

| Område | Levert |
|:---|:---|
| **Demo-innstillingen** | En installasjon er demoen når `VITE_DEMO` er `true`. Adressen til påmeldingen og til nettsiden som presenterer produktet legges inn samme sted (`.env.example`). Uten innstillingen er alt som før |
| **Stripen** | Står øverst på nettsiden, Min side, admin og innloggingssiden i demoen, også når man ruller, på mobil og PC. Menyene som var festet øverst, står under den |
| **Nivåvelgeren** | To valg, Menighetsplattform og Menighetsplan. Valget ligger i nettleseren til den som ser på, og følges mellom faner |
| **Admin følger nivået** | På Menighetsplattform er «Trenger oppfølging», «Grupper & Husfellesskap» og «Roller» ute av menyen, og overskriften heter «Arrangementer & Personer». Fanene og gruppe- og oppgavekortene tegnes ikke, og siden sier hvor de hører til |
| **Ikke levert her** | Min side, arrangementssiden, oversikten og gruppene på nettsiden er like på begge nivå (3c). Ingen kommer inn i demoen uten innlogging (3b). Demoen er ikke lagt ut (3e) |

### Veien inn i demoen (9. oktober 2026)

Trinn 3b av «Klar for flere menigheter» (kapittel 14).

| Område | Levert |
|:---|:---|
| **Veien inn** | I demoen er innloggingssiden byttet ut med tre valg: administrator, gruppeleder og frivillig. Stripen har «Gå inn» for den som ikke er inne, og «Bytt rolle» for den som er det. «Bytt rolle» kom til samme dag, etter at produkteier gikk inn som frivillig og ikke fant CMS-et. Et eget valg for CMS-et kom også til, og ble tatt ut igjen samme dag: det var ikke en egen rolle, bare en annen startside for administratoren. CMS-et er i stedet nevnt først i teksten under «Administrator» |
| **Hvem man er** | En person fra demoens register med rollen, valgt av registeret selv. Min side og admin viser navnet som for en innlogget |
| **Uten databaseverktøy og moduler** | «Database og Testdata», «Moduler» og tilleggsmodulene er ute av menyen i demoen, og fanene tegnes ikke |
| **Sperre mot tømming** | Alt som tømmer databasen, nekter i demoen. Demoens database fylles og nullstilles utenfra |
| **Prøvd som publisert** | Appen er bygget både som demo og som en menighets installasjon og åpnet i nettleseren: demoen har stripen og veien inn, menighetens har bare innlogging |
| **Ikke levert her** | Min side og de andre skjermene er like på begge nivå (3c). Demodataene har faste datoer (3d). Demoen er ikke lagt ut, og nullstilles ikke (3e) |

### Demodata som lever, og nullstillingen (9. oktober 2026)

Trinn 3d, og nullstillingen i trinn 3e, av «Klar for flere menigheter» (kapittel 14).

| Område | Levert |
|:---|:---|
| **Eksempelmenigheten** | Heter Fjordvik menighet og er oppdiktet. Før het den som en ekte menighet, med e-postadresser på den menighetens ekte domene. Nå nevner ingen fil i koden en ekte menighet eller et kirkesamfunn, heller ikke demodataene |
| **Uten årstid** | Samlinger, oppgaver, meldinger og nyheter nevner ingen årstid, høytid, måned eller dato. Gudstjenesten som sto på julaften kl. 14:30, er en høytidsgudstjeneste en søndag kl. 11:00 |
| **Datoene regnes fra i dag** | Alle datoer flyttes hele uker når innholdet legges i en database, med klokka som i Norge. Innholdet er skrevet for uka fra mandag 31. august 2026: det som er gjort, er datert før den. Fire oppmøtetall som gjaldt samlinger fram i tid, er tatt ut |
| **Tatt ut** | Lenken til en YouTube-video i en gruppemelding og i en tale. Den førte til en musikkvideo ingen har valgt. Produkteier velger en video som skal vises |
| **Nullstillingen** | `npm run reset-demo` fyller demoens database og fjerner alt annet i den, og leser den til slutt på nytt for å se at den er som den skal. GitHub starter den hver natt kl. 01:30 UTC |
| **Sperrer** | Nullstillingen nekter uten demo-innstillingen, uten navnet på databasen, når navnet ikke stemmer med innstillingene, og når databasen står i produksjon |
| **Prøvd** | Reglene, datoene og hele nullstillingen mot en etterligning av databasen: 58 nye sjekker. Skriptets avslag er prøvd på maskinen |
| **Ikke levert her** | Da dette ble sendt inn, var nullstillingen ikke kjørt mot demoens database. Det ble gjort senere samme dag (se «Velg menighet i demoen» under). Demoen på demo.menighetsplan.no er ikke byttet over til den (resten av 3e). Nivåskillet i resten av appen (3c) |

### Velg menighet i demoen (9. oktober 2026)

Bestilt av produkteier samme dag: besøkende skal kunne se løsningen med nettsiden til en ekte menighet, og valget skal stå synlig øverst.

| Område | Levert |
|:---|:---|
| **Lista i stripen** | «Se din menighet»: eksempelmenigheten og menighetene som ligger klare i demoens database. Finnes ingen, vises ikke lista |
| **Den besøkendes eget valg** | Valget ligger i nettleseren. Hver menighet har sine egne samlinger i demoens database, og appen leser samlingene til den som er valgt. Ingen besøkende endrer hva en annen ser |
| **Lenke rett til en menighet** | `…/?menighet=sogne` åpner demoen med den menigheten, og valget huskes |
| **Nullstillingen** | Fyller eksempelmenigheten og én kopi per sett: settets nettside og eksempelmenighetens planlegger. I alt 1181 dokumenter med de fire settene som følger med |
| **Sikring** | En menighet som ikke ligger i databasen, tilbys ikke. Et valg som ikke finnes, fører til eksempelmenigheten. Sperren mot tømming i demoen står som før: byttet sletter ingenting |
| **Prøvd** | 45 nye sjekker, blant dem alle de fire settene gjennom hele nullstillingen mot en etterligning av databasen. Appen er åpnet lokalt mot en database uten menighetene: lista vises ikke, og en lenke til en menighet som mangler, fører til eksempelmenigheten |
| **Uten bilder av de ansatte** | Lagt til samme dag, etter at produkteier pekte på at bilder av personer ikke kan brukes i markedsføring uten samtykke. Gjelder demoen, ikke «Velg menighet» under Database. 16 sjekker, blant dem at ingen av de fire settene viser et bilde fra stab-registeret eller et bilde ved siden av navnet til en ansatt |
| **Bryter per menighet** | Lagt til samme dag: eieren av demoen bestemmer i «Demo-oppsett» hvilke menigheter som står i lista for alle. Fanen åpnes med en eierkode. Fra starten står bare Lillesand Misjonskirke i lista. 50 sjekker. Prøvd lokalt med en prøvekode: feil kode åpner ikke, riktig kode viser de fire menighetene med brytere og lenker, og fanen kommer i menyen. Ingen bryter er trykket på lokalt, for den lokale appen bruker databasen i drift |
| **Prøvd mot demoens database** | Produkteier kjørte nullstillingen 9. oktober: 1181 dokumenter skrevet og kontrollert, fordelt på eksempelmenigheten og de fire menighetene. Appen er så åpnet lokalt mot databasen: eksempelmenigheten vises med lista i stripen (Lillesand), Søgne åpnes med lenken sin og står da i lista for den besøkende, stripen sier hvor nettsiden er hentet fra, og Søgnes side «Ansatte» viser tolv navn uten bilder. På mobilbredde får lista og nivåvelgeren plass på samme linje |
| **Byttet over** | Produkteier byttet innstillingene i Vercel 9. oktober, og demoen ble bygget på nytt. demo.menighetsplan.no viser nå eksempelmenigheten fra sin egen database, med gudstjenesten førstkommende søndag, lista i stripen med Lillesand, og Lillesand fra lenken sin |
| **Eierkoden** | Produkteier valgte en eierkode og la fingeravtrykket inn i Vercel 9. oktober. Den publiserte demoen ber nå om koden i «Demo-oppsett». Kopieringsknappene der prøver en eldre måte når nettleseren sperrer utklippstavlen, og ett klikk merker hele teksten |
| **Ikke levert her** | Nullstillingen har ikke gått av seg selv ennå (første gang natt til 10. oktober). Bemanning på en ekte menighets gudstjenester |

### Bilde til talene (12. oktober 2026)

Bestilt av produkteier samme dag: talene på lillesandmisjonskirke.no har et bilde hver, og de var ikke med i demoen.

| Område | Levert |
|:---|:---|
| **Feltet** | En tale kan ha et bilde (kapittel 5.9). Det velges i admin under «Taler & prekener», fra mediebiblioteket, bildene som følger med, eller en adresse |
| **Nettsiden** | Bildet vises ved talen i talearkivet, og ved den nyeste talen på forsiden. En tale uten bilde vises som før |
| **Mediebiblioteket** | Et bilde som er i bruk på en tale, regnes som i bruk og kan ikke slettes derfra |
| **Lillesand i demoen** | Alle talene i settet har bildet sitt. Nettsiden ble hentet på nytt 12. oktober, så talen fra 11. oktober er med: 118 taler. Bildene lenkes fra menighetens egen nettside, som de andre bildene i settet |
| **Søgne i demoen** | De ti nyeste talene har bildet sitt, bestemt av produkteier 12. oktober. Bildene er portretter av den som talte |
| **Lillesand slik nettsiden er** | Bestemt av produkteier 12. oktober, for egen menighet: bildene av de seks i stab og lederskap, telefonnumre og e-postadresser, og toppbildet på 18 av sidene er med. Alle bildene på lillesandmisjonskirke.no er sammenlignet med settet. Det som ikke er med, har ingen plass i appen ennå: logoen, bildestripen nederst på sidene og de tre bildeknappene på forsiden (Misjonskirken Norge, Facebook og gave) |
| **Alle fire i lista** | Bestemt av produkteier 12. oktober: Flekkerøy, Lillesand, Salem og Søgne står i «Se din menighet» for alle fra starten. Eieren kan fortsatt slå en menighet av i «Demo-oppsett», og det valget går foran |
| **Bilder av personer** | Åtte av bildene viser den som talte. Produkteier, som er pastor i menigheten, bestemte at alle skal med. Et sett har ellers ingen talebilder før det er bestemt for settet. Et talebilde som er et bilde fra stab-registeret, tas ut i demoen som andre bilder derfra |
| **Prøvd** | 8 nye sjekker: bildet på talesiden og på forsiden, en tale uten bilde, et bilde fra biblioteket, et bilde som er slettet, og bildet til en tale i mediebiblioteket og i demoen |

### Nyheter som går ut av seg selv (12. oktober 2026)

Bestilt av produkteier samme dag: en nyhet om noe som er over, skal ikke bli stående på forsiden til noen husker å ta den ut. Modulene som heter dynamiske, skal følge aktivitetsplanen.

| Område | Levert |
|:---|:---|
| **Hører til arrangement** | En nyhet kan knyttes til et arrangement i admin. Den vises til og med dagen arrangementet holdes, og følger med når arrangementet flyttes |
| **Vises til og med** | En nyhet kan ha en siste dag, som går foran arrangementet |
| **Nettsiden** | Forsiden og nyhetslistene viser ikke en utløpt nyhet, og den tar ikke en av de tre plassene. Adressen til nyheten virker fortsatt |
| **Admin** | Skjemaet sier i klartekst hvor lenge nyheten vises. Listen merker en utløpt nyhet med ikon og tekst, og den kan forlenges eller slettes |
| **Eksempelmenigheten** | Nyheten om ungdomsmiljøet hører til ungdomsmøtet uka etter, så koblingen kan vises fram i demoen |
| **Prøvd** | 25 nye sjekker: midnatt norsk tid sommer og vinter, arrangement som flyttes, slettes og varer flere dager, forsiden før arrangementene har kommet, skjemaet og listen i admin, og at en dato som tømmes, også tas bort i databasen |
| **Ikke levert her** | En nyhet hentet fra et gammelt nettsted har ingen dato, og står til den gis en. Arkivside for gamle nyheter |

**De dynamiske modulene og aktivitetsplanen**, slik de er etter dette:

| Modul | Følger aktivitetsplanen |
|:---|:---|
| Neste gudstjeneste | Ja. Henter neste gudstjeneste fra arrangementene, og bytter av seg selv når den er holdt |
| Hva skjer, og Kalender | Ja. Viser kommende arrangementer åpne for alle |
| Nyheter og artikler | Ja, fra 12. oktober, for nyheter som er knyttet til et arrangement eller har en dato |
| Siste tale fra søndagen | Nei. Viser den nyeste talen i talearkivet. En tale er ikke knyttet til gudstjenesten den ble holdt i *(planlagt, fase 2)* |
| Husfellesskap & grupper | Nei. Er et banner med fast tekst og lenke til gruppesiden, og leser ikke gruppene |
| Givertjeneste & Vipps | Nei, og skal ikke. Viser Vipps-nummer og konto fra innstillingene |

### Ett skjema for arrangementer (12. oktober 2026)

Del A1 av «Arrangement, maler og serier» (kapittel 14).

| Område | Levert |
|:---|:---|
| **Det raske skjemaet** | Står som før, med knappen «Flere valg». «Legg til i planleggeren» lagrer med en gang |
| **Det store skjemaet** | Åpnes over hele skjermen med det som er skrevet i det raske. Tittel, dato, start, slutt (også en annen dag), sted, tema, bibeltekst, ansvarlig gruppe, gudstjeneste og synlighet i tre trinn |
| **Redigering** | «Rediger» på arrangementet åpner det samme skjemaet, der arrangementet også kan avlyses. Den lille dialogen er tatt ut. Tema og bibeltekst kan nå endres etterpå, og sted og slutt settes når arrangementet opprettes |
| **Feil som er rettet** | Avkrysningen het «Er gudstjeneste (isGudstjeneste)». En slutt før starten ble lagret uten spørsmål |
| **Menighetsplattform** | Ingen av skjemaene spør etter ansvarlig gruppe. Arrangementet går til gruppen som holder kalenderen |
| **Prøveutgaver** | «Start fra en mal» og «Gjenta som serie», merket som det (kapittel 14) |
| **Prøvd** | 37 nye sjekker: dagene i en serie over sommertid, nyttår og måneder uten femte ukedag, hva skjemaet lagrer og tar bort, og skjemaet selv fra «Flere valg» til lagret arrangement |

### Bilde og tekst på arrangementer (12. oktober 2026)

Del A2 av «Arrangement, maler og serier» (kapittel 14), og første del av A3.

| Område | Levert |
|:---|:---|
| **Feltene** | Et arrangement kan ha bilde med bildetekst, ingress, lengre tekst og lenke med knappetekst (kapittel 5.1). Alt er valgfritt |
| **I skjemaet** | Delen «På nettsiden» i arrangementets skjema. Den står sammenfoldet når den er tom, og hentes først når den åpnes |
| **I CMS-et** | «Arrangementer på nettsiden» viser bildet til hvert arrangement, og sier med ikon og ord om det mangler bilde, tekst eller begge. «Bilde og tekst» åpner skjemaet på riktig del. Et internt arrangement blir ikke spurt om noe |
| **På forsiden** | Kortene i «Hva skjer» viser bildet øverst, i formatet plakater lages i (16:9), og ingressen under tittelen. «Neste gudstjeneste» viser bildet og ingressen. Et arrangement uten bilde vises som før |
| **Eksempelmenigheten** | Gudstjenesten og ungdomsmøtet har bilde og ingress, så det kan ses i demoen |
| **Demoen** | Et arrangement hos en ekte menighet som har et bilde fra stab-registeret, vises uten bildet, som nyheter og taler |
| **Lagres, men vises ikke ennå** | Den lengre teksten og lenken. De får plass på arrangementets egen side, som er neste del, og skjemaet sier det |
| **Prøvd** | 22 nye sjekker: hva som lagres og tas bort, lenken, hva et arrangement mangler, skjemaet fra CMS-et til lagret arrangement, og kortene på forsiden |

### Egen side for arrangementet (12. oktober 2026)

Resten av del A3 i «Arrangement, maler og serier» (kapittel 14).

| Område | Levert |
|:---|:---|
| **Siden** | `/arrangement/<id>`: bilde, tittel, dato, tid (med slutt, også over flere dager), sted, tema og bibeltekst, ingress, den lengre teksten, knapp med lenken, og nyhetene som hører til arrangementet |
| **Avlyst og holdt** | Et avlyst arrangement sier det øverst, med ikon og ord. Et arrangement som er holdt, beholder siden sin, så en delt lenke virker, og sier at det er holdt |
| **Bare åpne arrangementer** | Et internt arrangement og et møte i en gruppe har ingen side, heller ikke for den som har adressen |
| **Veiene dit** | Kortene i «Hva skjer», lenken i «Neste gudstjeneste», radene i kalenderlisten og arrangementene i månedsvisningen åpner siden. Kalenderlisten viser også bildet og ingressen |
| **Legg i kalenderen min** | En kalenderfil med det ene arrangementet, med adressen til siden i |
| **Nyheter** | En nyhet som hører til et arrangement, har en faktaboks med tid og sted, og lenke til arrangementets side |
| **Deling og søk** | Tittel, ingress og bilde følger adressen, i nettleseren og fra serveren. Besøk på siden telles som besøk på en side |
| **Kalenderabonnementet** | Ingressen står i beskrivelsen, og hvert arrangement har adressen til siden sin |
| **Det offentlige API-et** | `beskrivelse` har ingressen. Ingen andre nye felt er gitt ut |
| **Min side** | «Neste i menigheten» lenker til arrangementets side |
| **Rettet** | Et arrangement uten program sa «Ingen programpunkter matcher filteret». Nå sier det at arrangementet ikke har noe program ennå |
| **Prøvd** | 23 nye sjekker for siden, veiene dit, kalenderfilen, delingskortet, tellingen av besøk og API-et |
| **Ikke levert her** | Merking av tid og sted for søkemotorer utover tittel og beskrivelse |

### Maler og serier (12. oktober 2026)

Del B og C av «Arrangement, maler og serier» (kapittel 14). Bestilt av produkteier: standard program på en gudstjeneste skal kunne fylles inn enkelt, og gjentakende arrangementer legges ut året og fram til sommeren.

| Område | Levert |
|:---|:---|
| **Siden «Maler»** | Ny side i admin, på begge nivå. Hver mal står med tid, antall programpunkter og oppgavene den gir. «Ny mal», «Rediger», «Slett» og «Planlegg serie» |
| **Standardmalen for gudstjeneste** | Legges inn med ett trykk: 18 programpunkter fra velkomsten ved inngangen kl. 10:45 til kirkekaffen, med rollene møtevert, lovsang, møteleder, barnekirke, taler og forbønn. Hvert punkt knyttes til rollen med samme navn i menighetens egne roller. Malen kan endres fritt etterpå |
| **Skjemaet for en mal** | Navn, tittel, klokkeslett og varighet, sted, gruppe, synlighet, bilde og tekst. Programmet redigeres punkt for punkt: klokkeslett, minutter, tittel og rolle, med flytt opp og ned. Oppgavene følger rollene i programmet, og ekstra vakter legges til med antall |
| **Lag mal av et arrangement** | «Lag mal» på et arrangement som alt er satt opp, gir en mal med programmet, oppgavene, bildet og teksten |
| **Arrangement fra mal** | «Start fra en mal» i det store skjemaet fyller ut skjemaet. Arrangementet får malens program, på klokkeslettene som følger av dets egen starttid, og én oppgave per rolle |
| **Serie** | «Gjenta som serie»: hver uke, hver 2., 3. eller 4. uke, eller én gang i måneden. Siste dato er foreslått til 30. juni. Dagene vises med hake, og en dag kan tas ut. En dag der det alt ligger et arrangement, er merket |
| **Etter at serien er laget** | Hvert arrangement er merket «Del av serie» i listen. Resten av en serie kan flyttes (se «Flytt resten av en serie»). Den kan ikke slettes i ett trykk: «Slett resten av serien» ble tatt ut 13. oktober 2026, og arrangementer slettes ett om gangen (se «Slett ett arrangement, også når det står folk på det») |
| **Menighetsplattform** | Maler og serier virker også uten planleggeren. Arrangementene får da ikke program og oppgaver |
| **Demoen** | Standardmalen ligger klar hos eksempelmenigheten og hos hver av menighetene, og legges inn på nytt ved nullstillingen |
| **Lagring** | Malene ligger sammen med innstillingene, merket som maler, slik tjenesterollene gjør. Det krever ingen endring i databasens regler |
| **Prøvd** | 66 nye sjekker: klokka i et program, standardmalen, oppgavene en mal gir, arrangement og serie fra mal, mal av et arrangement, skjemaene og siden «Maler» |
| **Ikke levert her** | Fast person i en mal. Dra og slipp i programmet, og redigering av programmet på et arrangement som alt er opprettet (fase 3). En endring i en mal oppdaterer ikke arrangementer som alt er laget |

### Lukket database (12. oktober 2026)

Første del av trinn 4 (kapittel 14). Bestilt av produkteier for at planene fram til sommeren kan legges inn hos første menighet, og frivillige kan melde seg på oppgaver: da står ekte personer i databasen.

| Område | Levert |
|:---|:---|
| **Tre slags besøkende** | Hvem som helst leser nettsiden slik den er publisert. Den som står i personregisteret og har logget inn, leser planleggingen og registeret, og svarer for seg selv. Administrator endrer alt |
| **Innlogginger** | Databasen kan ikke lete i registeret etter en e-postadresse. For hver adresse som står på nøyaktig én person, ligger det derfor et eget dokument som sier hvem personen er, og om personen er administrator. Det er dette reglene slår opp i |
| **Offentlige kopier** | For hver person som har samtykket til offentlig profil, ligger det en kopi med bare de offentlige feltene: navn, tittel, offentlig telefon og e-post, bilde og stabsopplysninger. Nettsiden leser kopiene. Privat telefon og e-post er ikke med |
| **Følger registeret av seg selv** | Innloggingene og kopiene skrives fra registeret, i nettleseren til en administrator som har appen åpen. Den som legger inn en frivillig med e-postadresse, gir dermed personen adgang i samme øyeblikk. En administrator kan ikke miste sin egen innlogging på denne måten |
| **Nettsiden** | En besøkende får bare gruppene og arrangementene som er merket offentlige, og ingenting av oppgaver, tildelinger, meldinger og oppmøte |
| **Gruppeledere** | En leder eller nestleder endrer sin egen gruppe, arrangementene til gruppen og oppgavene på dem |
| **Frivillige** | Svarer på forespørsler, melder seg på og av oppgaver, svarer på om de kommer, skriver meldinger i eget navn, og slår egne varsler av og på |
| **Besøkstall** | En besøkende kan legge til i dagens summer, og ikke noe annet |
| **Bilder og filer** | Alle kan se dem. Bare administrator kan laste opp og slette |
| **Første administrator** | Legges inn utenfra før reglene publiseres (`npm run first-admin`), og får da også sin innlogging |
| **Demoen** | Uendret. Den har sin egen database og sine egne, åpne regler, og ingen logger inn der |
| **Prøvd** | 34 nye sjekker: innloggingene et register gir, delte adresser, de offentlige kopiene, hvem en konto er, hva en besøkende og en innlogget får fra databasen, og at skrivingen fra registeret stopper når den blir avvist |
| **Reglene er kjørt** | Mot Firebase sin lokale prøvedatabase, med 27 sjekker (`npm run test:rules`): hva en besøkende, en innlogget utenfor registeret, en frivillig, en gruppeleder og en administrator får lese og skrive, spurt slik appen spør. Også 400 dokumenter i én sending, og opplasting til bildelageret. Sjekkene slår ut når en regel bevisst ødelegges |
| **Ikke prøvd** | Reglene er ikke publisert i en ekte database, og innloggingen mot Google og e-post er ikke prøvd i drift |
| **Ikke levert her** | Tilgang per menighet (nivå og moduler). En advarsel i admin når to personer deler e-postadresse: ingen av dem kan logge inn. Finere regler for hvem som kan endre tildelinger |

### Menighetens logo (12. oktober 2026)

Bestilt av produkteier under oppsettet av første menighet.

| Område | Levert |
|:---|:---|
| **Innstillingene** | Under «Menighet & Merkevare» velges en logo fra fil: PNG, SVG, JPG eller WebP, opptil 200 kB. Den vises før den lagres, og kan byttes og fjernes |
| **Nettsiden** | Logoen står øverst i stedet for symbolet, navnet og slagordet, og fører til forsiden. Over et bilde står den på en lys plate, så den kan leses |
| **Innloggingssiden** | Logoen står over «Logg inn», i stedet for navnet |
| **Lagring** | Logoen ligger som tekst i innstillingene, så den følger med i et datasett og trenger ikke bildelageret |
| **Prøvd** | 9 sjekker: hva som kan være logo, visningen med og uten logo, og valg, feil fil og fjerning i innstillingene |
| **Ikke levert her** | En egen hvit utgave for mørk bakgrunn, og logo i bunnen av nettsiden og i admin |

### Fødselsdato i personregisteret (12. oktober 2026)

Bestilt av produkteier under oppsettet av første menighet.

| Område | Levert |
|:---|:---|
| **Personsiden i admin** | Feltet «Fødselsdato» under e-postadressen. Det er valgfritt, og viser datoen skrevet ut og alderen når den er fylt inn |
| **Kontroll** | En dato som ikke finnes, en dato fram i tid og et årstall før 1900 avvises med en forklaring |
| **Nettsiden** | Fødselsdatoen er aldri med i det nettsiden viser av en person |
| **Prøvd** | 6 sjekker av dato, alder og tekst, og én av at den offentlige kopien av en person ikke har fødselsdatoen |
| **Ikke levert her** | Fødselsdato i skjemaet for ny person og i personlisten. Fødselsdagsliste og aldersgrupper |

**Hvem som kan lese den.** Bare en administrator ser og endrer feltet. I koden leser en frivillig bare sitt eget personkort (kapittel 14). Det gjelder i databasen først når `firestore.rules` er publisert på nytt hos menigheten.

### Leder og nestleder regnes som deltakere (12. oktober 2026)

Funnet av produkteier hos første menighet: Min side viste to i en husgruppe, mens admin viste «0 medlemmer» (nå «0 deltakere») og «Ingen medlemmer i gruppen» (nå «Ingen deltakere i gruppen») i feltet for leder.

| Område | Rettet |
|:---|:---|
| **Årsaken** | Gruppene var hentet inn fra et datasett der lederen og nestlederen sto som leder og nestleder, men ikke i listen over deltakere. Min side regnet alle tre rollene som deltakere, admin bare den listen |
| **Admin** | Gruppesiden, gruppekortene og personsiden regner nå leder og nestleder som deltakere. Feltene «Leder» og «Nestleder» viser den som har rollen, også når personen ikke står i listen over deltakere |
| **Gruppelederens side** | Samme regel: listen over deltakere har med leder og nestleder, og bare de som ikke er i gruppen i det hele tatt, kan legges til |
| **Min side** | Antallet deltakere på gruppekortet teller hver person én gang, uansett rolle |
| **Når en gruppe lagres i admin** | Den som er valgt som leder eller nestleder, skrives inn i listen over deltakere. En gruppe som mangler lederen der, rettes dermed første gang den lagres |
| **Databasen rettes av seg selv** | Når en administrator har appen åpen i en menighets egen installasjon, skrives ledere og nestledere som mangler i listen over deltakere til gruppen sin, inn i den. Ingenting annet i gruppen røres |
| **Ubesatte oppgaver** | En oppgave som er satt til «trengs ikke» på et arrangement, telles ikke lenger som ubesatt i admin |
| **Prøvd** | 9 sjekker, med en gruppe slik datasettet hadde den |

### Gruppelederen planlegger semesteret (13. oktober 2026)

Bestilt av produkteier: en husgruppe møtes gjerne i fast rytme, og det skal være like enkelt å sette opp her som i en kalender.

| Område | Levert |
|:---|:---|
| **Skjemaet «Planlegg samling»** | Det samme skjemaet som før, med valget «Gjenta»: bare denne gangen, hver uke, annenhver uke eller én gang i måneden |
| **Forslag fra gruppen** | Har gruppen fast møtetid, er ukedag, klokkeslett og hyppighet fylt ut. Første dato er neste gang ukedagen kommer |
| **Til og med** | Foreslås til slutten av semesteret: 30. juni om våren, 20. desember om høsten. Kan flyttes |
| **Dagene vises først** | Listen over dagene står i skjemaet før noe opprettes. En dag som ikke passer, tas ut med haken. En dag der gruppen alt har en samling, er merket og opprettes ikke en gang til |
| **Vert** | Kan stå åpen («Avtales senere»), som er utgangspunktet i en plan. Én vert kan settes for alle, en annen på enkeltdager, og «Bytt på» lar deltakerne ha hver sin gang |
| **Sted, tema og bibeltekst** | Uten adresse er samlingen hos verten. Tema og bibeltekst gjelder den første samlingen. Resten legges inn på hver samling når det nærmer seg |
| **Innkalling** | Deltakerne spørres bare om de kommer til gruppens neste samling. De senere står i kalenderen til det er deres tur. En samling planlagt for seg selv spør med en gang, som før |
| **Etterpå** | Hver samling er en vanlig samling, og kan flyttes, endres og slettes for seg. «Slett denne og alle senere» fjerner resten av planen. Samlinger noen har svart på, blir stående |
| **Regler** | Uendret. En leder oppretter samlinger i sin egen gruppe, som før |
| **Prøvd** | 28 sjekker av dagene, verter på omgang, hvem som spørres, og skjemaet. Prøvd i demoen: to samlinger opprettet og slettet igjen |
| **Ikke levert her** | En egen semesterliste på gruppesiden. At en endring kan gjelde «denne og alle senere». Varsel før en samling. At samlingene kommer i hver deltakers egen kalender hos en menighet (det personlige abonnementet trenger en tjener som ikke kjører der) |

### Flytt resten av en serie (13. oktober 2026)

Bestilt av produkteier hos første menighet: gudstjenestene etter jul var lagt på feil uker, og skulle flyttes én uke.

| Område | Levert |
|:---|:---|
| **«Flytt resten av serien»** | Knapp på hvert arrangement som er del av en serie |
| **Slik brukes den** | Administrator gir arrangementet en ny dato. Det og de som kommer etter i serien, flyttes like mange dager, fram eller tilbake |
| **Det som følger med** | Klokkeslett, sluttid, program, oppgaver og de som står på dem. Arrangementene før, andre serier og enkeltarrangementer røres ikke |
| **Vises før noe flyttes** | De nye datoene står i skjemaet, og det sies fra når noen er spurt eller står på en oppgave: de blir stående, på den nye datoen |
| **Regler** | Uendret |
| **Prøvd** | 11 sjekker, også over skiftet til sommertid |

### Arrangementene som tabell (13. oktober 2026)

Bestilt av produkteier: arrangementene i admin sto i tilfeldig rekkefølge, og det var tungt å finne fram blant dem.

| Område | Levert |
|:---|:---|
| **Sortert på dato** | Arrangementene står etter dato, det første først, både som kort og som tabell. Før sto de i den rekkefølgen databasen ga dem |
| **«Kort» og «Tabell»** | En bryter over listen, slik Personer har. Siden åpner som tabell |
| **Tabellen** | Én linje per arrangement: dato, tittel med tema og merke for gudstjeneste og serie, sted og bemanning. Et trykk på overskriften sorterer på den kolonnen, og et trykk til snur rekkefølgen |
| **Handlinger på linjen** | Kjøreplan, lag neste arrangement, slett, og for et arrangement i en serie «Flytt resten av serien» |
| **Ikke i tabellen** | Ingen knapp som sletter mange arrangementer på en gang (se neste avsnitt) |
| **Prøvd** | 11 sjekker av rekkefølgen og tabellen. Sett i nettleseren: 16 arrangementer etter dato, sortering på bemanning, og bytte til kort |

### Slett ett arrangement, også når det står folk på det (13. oktober 2026)

Bestilt av produkteier: «Slett resten av serien» var for farlig, fordi et helt semesterprogram kunne gå tapt i ett trykk. Samtidig tok det lang tid å slette ett arrangement som var bemannet, fordi hver person først måtte tas av hver oppgave i kjøreplanen.

| Område | Levert |
|:---|:---|
| **«Slett resten av serien» er tatt ut** | Knappen er borte fra arrangementene i admin, både på kortene og i tabellen. Arrangementer slettes ett om gangen |
| **Uten folk på oppgavene** | «Slett» spør én gang, som før, og sletter arrangementet med program og oppgaver |
| **Med folk på oppgavene** | «Slett» åpner en advarsel i stedet for å nekte. Den sier hvor mange det gjelder, og viser oppgave for oppgave hvem som står der, og hvem som bare er spurt |
| **Ett trykk** | «Fjern alle og slett arrangementet» tar alle av oppgavene og sletter arrangementet. «Avbryt» lar alt stå |
| **Én sending** | De som står på oppgavene, oppgavene og arrangementet slettes i samme sending til databasen: enten er alt borte, eller så står alt. Det gjelder også et arrangement uten folk, og gamle svar (nei og forfall) følger med ut |
| **Ikke levert her** | Løsningen sier ikke fra til dem som tas av. Advarselen sier det, og administrator gir beskjed selv |
| **Står som før** | Gruppelederens «Slett denne og alle senere» for samlingene i en plan (se «Gruppelederen planlegger semesteret»). Produkteier har sagt at den kan stå inntil videre |
| **Regler** | Uendret. En ny regelsjekk viser at administrator kan gjøre sendingen, og at en frivillig ikke kan |
| **Prøvd** | 8 sjekker av slettingen i admin, én av sendingen i dataleverandøren og én regelsjekk i emulatoren. Sett i nettleseren mot demoens data med nettet slått av i fanen: advarselen viste oppgaven og navnet, «Avbryt» lot alt stå, og etter «Fjern alle og slett arrangementet» var arrangementet, oppgaven og tildelingen borte og resten urørt. Etter ny lasting sto alt som før i databasen |

### Kalenderabonnementet der løsningen er i drift (13. oktober 2026)

Bestilt av produkteier etter at «Legg til i Google Kalender» ga feil hos første menighet. Knappene pekte på en adresse som bare serveren i `server.ts` svarte på, og den kjører ikke på Vercel. Google fikk nettsiden tilbake i stedet for en kalender. Regelen produkteier ga: en knapp skal virke, eller tas bort.

| Område | Levert |
|:---|:---|
| **Den offentlige kalenderen** | `/api/offentlig/kalender.ics` svarer nå med en kalenderfil der løsningen er i drift. «Legg til i Google Kalender» og «Kopier abonnementslenke» på nettsidens kalender bruker den |
| **Det som er med** | Det en besøkende ser i kalenderen på nettsiden: arrangementene som er merket offentlige, fra 30 dager tilbake til ett år fram, med sted, ingress, tema og adressen til arrangementets side. Gruppenes egne samlinger er ikke med. Kalenderen har menighetens navn |
| **Slik leser den** | Uten innlogging og uten nøkler, med samme spørsmål som nettsiden stiller for en besøkende. Reglene i databasen avgjør hva som kommer tilbake. Reglene er uendret |
| **Demoen** | `?menighet=` velger menighet, som før. Hos en menighet ses det bort fra |
| **Slik er den bygget** | Kilden står i `server/vercel/kalender.ts`, `server/publicCalendarFeed.ts` og `server/firestoreRest.ts`. `npm run build:api` pakker den til `api/kalender.js`, som er filen Vercel leser. En sjekk feiler når den pakkede filen ikke er laget av kilden slik den er |
| **Tatt bort: «Åpent API»** | Lenken nederst på nettsiden pekte på `/api/offentlig/arrangementer`, som ikke svarer der løsningen er i drift |
| **Tatt bort: abonnement i «Min kalender»** | Boksen med «Legg til i Google Kalender» og «Kopier abonnementslenke» på Min side. Den personlige kalenderfilen må lages av en tjeneste som kan lese det bare personen selv får lese, og den finnes ikke i drift. Selve kalenderen i «Min kalender» står som før |
| **Tatt bort: «Test API-endepunkt nå»** | Avsnittet «Offentlig Nettside & CMS-integrasjon» i Database-fanen i admin. Knappen spurte `/api/public/gatherings`, som ikke svarer der løsningen er i drift |
| **Andre adresser under `/api`** | Svarer «finnes ikke» i stedet for å vise nettsiden |
| **Vakt** | En sjekk feiler om en skjerm igjen lenker til en adresse under `/api` |
| **Prøvd** | 14 sjekker. Den pakkede funksjonen er kjørt mot databasen til første menighet og mot demoens, uten innlogging: 30 og 13 arrangementer, med riktig navn på kalenderen |

### Hent inn personer fra Cornerstone (13. oktober 2026)

Bestilt av produkteier. Menigheter som har medlemsregisteret sitt i Cornerstone, skal kunne hente personene inn selv, uten at noen andre enn administrator ser filen. Regelen produkteier ga: bare det løsningen har felt for, hentes.

| Område | Levert |
|:---|:---|
| **«Hent inn fra Cornerstone»** | Knapp under Personer i admin. Administrator velger en CSV-fil eksportert fra Cornerstone |
| **Leses i nettleseren** | Filen leses der administrator sitter, og går ingen andre steder enn til menighetens egen database |
| **Det som hentes** | Navn (fornavn, mellomnavn, etternavn), e-post 1, telefonnummer 1, fødselsdato, og om personen er medlem i menigheten og i kirkesamfunnet (innmeldt dato fylt ut, utmeldt dato tom) |
| **Det som aldri hentes** | Alt annet i filen: adresse, kjønn, sivilstatus, yrke, kommentar, foreldre, grupper, dåp, konfirmasjon, begravelse og Cornerstone-ID. Kolonnene leses ikke |
| **Fødselsnummer** | Lagres aldri og vises aldri. Har en person ingen fødselsdato i filen, tas datoen ut av fødselsnummeret, og nummeret går ikke videre |
| **Vises før noe lagres** | Hvor mange som blir lagt inn, hvor mange som har e-post, fødselsdato og medlemskap, og hvem som hoppes over og hvorfor |
| **Hoppes over** | Den som finnes i registeret fra før (samme navn, eller samme fornavn og e-post, og ikke ulik fødselsdato), den som står to ganger i filen, den som står med dødsdato, og rader uten navn |
| **Barn** | Hentes inn som alle andre |
| **Delt e-post** | En adresse kan bare logge inn én person. Deler flere en adresse, blir den stående på den som har den i registeret fra før, eller på den eldste i filen. De andre legges inn uten e-post, og skjemaet sier hvem |
| **Ikke CSV** | En Excel-fil eller en annen fil gir beskjed om å lagre som CSV i Excel først. Det gjelder også en Excel-fil som bare har fått navnet .csv |
| **Tegnsett og skilletegn** | Æ, ø og å leses riktig både fra Cornerstones egen fil og fra en fil lagret i Excel. Semikolon, komma og tabulator godtas |
| **Demoen** | Knappen vises ikke. Demoens database er åpen for alle, og et ekte register skal aldri dit |
| **Ikke levert her** | Grupper fra filen. Oppdatering av personer som finnes fra før (for eksempel fødselsdato som mangler). Angre: personer som er hentet inn, slettes én og én |
| **Regler** | Uendret. Administrator kunne alt skrive mange personer i én sending |
| **Prøvd** | 20 sjekker med oppdiktede personer. Sett i nettleseren med en oppdiktet fil og nettet slått av: Excel-fil ble avvist, forhåndsvisningen stemte, to personer ble lagt inn uten fødselsnummer eller adresse, og demodatabasen var urørt etterpå. Ikke prøvd med en ekte fil fra Cornerstone: det gjør administrator selv |

### Arrangement uten oppgaver (13. oktober 2026)

Bestilt av produkteier: et menighetsmøte uten oppgaver sto med gul boks og «Mangler bemanning på noen oppgaver», 0/0. Et arrangement uten oppgaver mangler ingen; det ordnes på andre måter, for eksempel av vertskapet.

| Område | Levert |
|:---|:---|
| **Kjøreplanen** | Boksen om bemanning vises ikke når arrangementet ikke har noen oppgaver |
| **Listen over arrangementer** | Slike arrangementer står med «Ingen oppgaver», både på kortene og i tabellen. Før sto de som «Dekket (0/0)» i grønt |
| **Arrangementer med oppgaver** | Som før |
| **Prøvd** | Én sjekk av tabellen. Sett i nettleseren mot demoens data: tre arrangementer uten oppgaver sto med «Ingen oppgaver» i begge visninger, kjøreplanen til ett av dem hadde ingen boks, og et arrangement med oppgaver hadde boksen som før |

### Standardinstrukser på roller som mangler dem (13. oktober 2026)

Bestilt av produkteier: rollene hos første menighet var lagt inn uten instruks.

| Område | Levert |
|:---|:---|
| **«Legg inn standardinstrukser»** | Under Roller i admin, når minst én rolle står uten instruks og standardsettet har en instruks for en rolle med det navnet |
| **Hva som skjer** | Rollene som mangler instruks, får standardinstruksen. Skjermen sier hvilke roller det gjelder før noe gjøres |
| **Røres ikke** | Roller med en instruks menigheten har skrevet eller endret selv, og roller standardsettet ikke kjenner. Teksten kan endres etterpå, rolle for rolle |
| **Avstemt mot menighetens ark** | 13. oktober 2026 ble standardinstruksene sammenlignet med arket produkteier limte inn. Fem roller avvek og er rettet: Møteleder (tre punkter manglet), Barnekirke (to manglet), Kjøkken (tre manglet), Lovsang og Møtevert (ett punkt for mye i hver). De sju andre var like |
| **Eldre standardtekst byttes** | En rolle som fortsatt har den eldre standardinstruksen, urørt, tilbys den nye med samme knapp |
| **«Leder»** | En rolle som heter «Leder» eller «Gudstjenesteleder», får instruksen til Møteleder |
| **Prøvd** | 2 sjekker |

### Sted i det raske skjemaet, og ingen ansvarlig gruppe som forslag (13. oktober 2026)

Bestilt av produkteier: det er ikke alltid en gruppe som har ansvaret for et helt arrangement, og bemanningen løses oppgave for oppgave i kjøreplanen. Det raske skjemaet foreslo likevel første gruppe i listen som ansvarlig.

| Område | Levert |
|:---|:---|
| **Det raske skjemaet** | «Sted» står der «Ansvarlig gruppe» sto. Står feltet tomt, brukes menighetens faste sted |
| **Ingen gruppe gjøres ansvarlig** | Et nytt arrangement legges i gruppen som bare holder kalenderen, også på Menighetsplan. Før gikk det til første gruppe i listen |
| **Det store skjemaet** | «Ansvarlig gruppe» står der fortsatt, og viser kalenderen til en annen gruppe velges. Det samme gjelder et arrangement som planlegges fra en mal |
| **Hvilken gruppe som holder kalenderen** | Den uten deltakere, leder og nestleder. Er det flere slike (en tjenestegruppe ingen er lagt i ennå), tas den med flest arrangementer. Finnes ingen, går arrangementet til første gruppe, som før |
| **Følge** | Et arrangement i kalenderen kan bare administrator endre. Gruppeledere bemanner egne oppgaver som før |
| **Ikke levert her** | At en enkeltperson kan stå som ansvarlig for et arrangement. Løsningen har ikke felt for det |
| **Prøvd** | 4 sjekker |

### «Frivillig» betyr at personen er med i en tjenestegruppe (13. oktober 2026)

Bestilt av produkteier: alle i registeret sto som «Frivillig», også de som ikke er med på noe. Da sa merkelappen ingenting, og det var ikke mulig å se hvem man kan utfordre.

| Område | Levert |
|:---|:---|
| **Merkelappen** | «Frivillig» står bare på den som er med i minst én tjenestegruppe, som deltaker, leder eller nestleder. Den som ikke er det, har ingen merkelapp. Administrator, gruppeleder og nestleder vises som før |
| **Husgrupper** | Teller ikke. De er fellesskap, ikke tjeneste. En gruppe lagret før gruppene fikk kategori, regnes som tjenestegruppe |
| **Filter** | «Ikke i noen tjenestegruppe» over listen viser dem som kan spørres |
| **Hvor** | Tabellen og kortene under Personer, og merket øverst på personkortet |
| **Tilgangen er uendret** | Alle i registeret med e-post kan logge inn som før. På personkortet heter valget nå «Vanlig tilgang (standard)», ikke «Frivillig» |
| **Ikke levert her** | Den som bare står på en enkeltoppgave uten å være i en tjenestegruppe, regnes ikke som frivillig. Listen som lastes ned, har ikke kolonne for dette |
| **Prøvd** | 6 sjekker, med oppdiktede personer |

### Slett en gruppe (13. oktober 2026)

Bestilt av produkteier: en gruppe kunne ikke slettes fra admin, og en gruppe som var erstattet av en annen, ble stående.

| Område | Levert |
|:---|:---|
| **«Slett gruppe»** | Rød knapp nederst på gruppens side i admin. Bare administrator |
| **Advarselen** | Sier hva som skjer før noe slettes, med tall for gruppen: hvor mange som ikke lenger er med, hvor mange meldinger og forslag som slettes, og hvilke roller og maler som mister gruppen. «Det kan ikke angres» |
| **Personene** | Blir stående i registeret. De er bare ikke med i gruppen lenger |
| **Gruppe med arrangementer eller oppgaver** | Kan ikke slettes. Advarselen sier hvor mange det gjelder, og at de må flyttes eller slettes først. Gruppen som holder kalenderen, er vernet av det samme |
| **Det som følger gruppen ut** | Meldingene i gruppen og forslag om nye deltakere. Roller og maler som pekte på gruppen, står uten gruppe etterpå |
| **Rekkefølgen** | Gruppen selv slettes i siste sending. Går noe galt underveis, står det igjen en gruppe som kan slettes på nytt, ikke løse tråder uten gruppe |
| **Ikke levert her** | Å flytte arrangementer og oppgaver til en annen gruppe i samme trykk |
| **Regler** | Uendret. En ny regelsjekk viser at administrator kan gjøre sendingen, og at gruppens leder ikke kan |
| **Prøvd** | 8 sjekker og én regelsjekk i emulatoren. Sett i nettleseren mot demoens data med nettet slått av: en gruppe med arrangementer ble nektet med riktige tall, en gruppe uten ble slettet og rollen mistet teamet, og etter ny lasting sto alt som før i databasen |

### Legg en person i en gruppe fra personkortet (13. oktober 2026)

Bestilt av produkteier: en person kunne bare legges i en gruppe fra gruppens side.

| Område | Levert |
|:---|:---|
| **«Legg til i gruppe»** | Nedtrekksmeny i boksen «Gruppetilhørighet» på personkortet, med gruppene personen ikke er med i. Tjenestegruppene står først, så husgruppene og de andre, hver sort etter navn |
| **«Ta ut»** | Ved hver gruppe personen er deltaker i. Leder og nestleder byttes på gruppens side, der den neste velges |
| **Ikke i menyen** | Gruppen som bare holder kalenderen |
| **Prøvd** | 4 sjekker. Sett i nettleseren med demoens oppdiktede personer og nettet slått av: menyen viste gruppene sort for sort, en person ble lagt til og tatt ut igjen, og tallet i overskriften fulgte med |

### Logoen kan tas av toppen av nettsiden (13. oktober 2026)

Bestilt av produkteier: logoen sto på en lys plate over forsidebildet og brøt med stilen, og mange menigheter har ikke logoen øverst på forsiden.

| Område | Levert |
|:---|:---|
| **«Vis logoen øverst på nettsiden»** | Avkryssing under logoen i Nettside-innstillinger. Den står på til den tas av, så ingen menighet får noe endret uten å velge det |
| **Uten haken** | Menighetens navn står skrevet ut øverst på nettsiden, med slagordet under. Logoen står fortsatt på innloggingssiden |
| **Navnet, ikke produktet** | Når logoen er tatt av toppen, står menighetens eget navn der, ikke «Menighetsplan» |
| **Prøvd** | 2 nye sjekker. Sett i nettleseren med nettet slått av: uten haken sto «Lillesand Misjonskirke» øverst uten bilde, og innloggingssiden hadde logoen |

### Samme ord i filteret som på kortene hos gruppelederen (13. oktober 2026)

Bestilt av produkteier: filteret het «Forfall / Trenger vikar», mens kortene det viste, sto med «Mangler».

| Område | Levert |
|:---|:---|
| **Rødt valg** | «Mangler / Forfall». Det viser aktivitetene som mangler folk, enten ingen har meldt seg eller noen har meldt forfall |
| **Gult valg** | «Venter på svar». Det het «Mangler frivillig», men viser aktivitetene der alle er spurt og ikke alle har svart |
| **Statuslinjen** | Rettet samme dag, se «Tre rettelser etter første dag i bruk» |

### Feil rettet: en frivillig kunne ikke ta to oppgaver på samme arrangement (13. oktober 2026)

Funnet hos første menighet da den første frivillige prøvde: den andre oppgaven på samme gudstjeneste ga «Kunne ikke lagre tildelingen».

| Område | Forklaring |
|:---|:---|
| **Årsak** | Når noen tar en oppgave, skrives også et lesemerke som lar dem se navnene på arrangementet. Merket fantes fra før for den som alt sto på en oppgave der, eller var med i arrangementets gruppe, og reglene lar bare administrator skrive over et merke som finnes. Merket lå i samme sending som svaret, så nektelsen stoppet hele sendingen |
| **Hvem det rammet** | Frivillige som tok en oppgave nummer to på samme arrangement, og gruppeledere som spurte en person som alt hadde merket |
| **Rettet** | Merket sendes for seg, og en nektelse der er ikke en feil. Svaret og oppgavens status lagres som før |
| **Regler** | Uendret. Rettelsen virker med reglene som er publisert |
| **Hvorfor testene ikke fant den** | Regelsjekken for å ta en oppgave brukte et arrangement der personen ikke hadde merke fra før. Den er nå utvidet: oppgave på et arrangement der merket finnes, og to oppgaver etter hverandre på samme arrangement |
| **Prøvd** | Feilen ble gjenskapt i emulatoren før rettelsen, og samme sjekk går gjennom etter. 38 regelsjekker og én ny sjekk i dataleverandøren |

### Analysebordet kan se framover (13. oktober 2026)

Bestilt av produkteier: bordet viste bare det som var holdt. Før første gudstjeneste, mens folk melder seg på, sto alt i null, og det var ikke mulig å se hvor mye hver enkelt har tatt på seg.

| Område | Levert |
|:---|:---|
| **Periode framover** | Ved siden av «Siste 4 uker», «Siste 3 måneder» og «Siste 12 måneder» står «Neste 4 uker», «Neste 3 måneder» og «Neste halvår» |
| **Hver enkelt** | Oppgaver personen har sagt ja til på arrangementene som kommer, hvor mange av gudstjenestene de står på, hvor ofte de har flere oppgaver på samme arrangement, og grupper |
| **Belastning** | «Mye» står på den som har oppgaver på flere arrangementer enn grensen bordet alt bruker: oftere enn annenhver uke, aldri færre enn tre |
| **Bemanning per arrangement** | Hvor mange av arrangementene som kommer, er fullt bemannet, og hvilke som mangler folk, det nærmeste først |
| **Bare de som har svart** | Den som er spurt og ikke har svart, teller ikke, verken som oppgave eller som dekket plass. Produkteier valgte det |
| **De samme boksene begge veier** | Endret samme dag etter beskjed fra produkteier: framover vises alle boksene som vises bakover, og valgene under «Tilpass bordet» gjelder begge veier. Unntaket er Oppmøte, som telles når samlingene er holdt; der står en linje som sier det. Ordene i boksene følger retningen («står på», ikke «har stått på») |
| **«Nå» er i dag** | «De neste fire ukene», hvilke grupper som er stille, når en gruppe sist var aktiv, og hvilke sider som ligger ute, regnes fra i dag, også når perioden går framover |
| **Det som er tomt framover** | Sammenligning med perioden før finnes ikke. Meldinger og nye deltakere i gruppene telles bare bakover, og boksen sier det |
| **Bakover** | Uendret |
| **Prøvd** | 11 sjekker med oppdiktede personer. Ikke sett i nettleseren av utvikleren: analysebordet er ikke med i demoen. Produkteier har sett det hos første menighet |

### Tre rettelser etter første dag i bruk (13. oktober 2026)

Bestilt av produkteier etter at de første frivillige hadde prøvd løsningen.

| Område | Levert |
|:---|:---|
| **Personkortet: «Oppgaver»** | Boksen het «Tildelte oppgaver». Den viser nå en linje med totalen (framover, holdt siste 3 måneder, og spurt uten svar), en tabell per rolle med «Kommer» og «Holdt siste 3 mnd.», og listen under med rolle, arrangement, dato og «Bekreftet» eller «Spurt» |
| **Bare et ja teller** | Som på analysebordet. Den som er spurt og ikke har svart, står i listen og ikke i tallene. Avlyste arrangementer og strøkne oppgaver er ikke med |
| **Feil rettet i samme boks** | Navnene på oppgavene sto med lys tekst på lys bakgrunn. Det sto ikke når oppgaven var. Statusen var oppgavens, ikke personens svar, og sto delvis på engelsk («open», «Assignment») |
| **Lenken til nettsiden** | Den fantes øverst på Min side, med liten og blek tekst («Gå til offentlig nettside»), og ble ikke sett. Den heter nå «Til nettsiden», i hvit, understreket tekst. På en bred skjerm sto den helt ute ved kanten av vinduet, langt fra siden; den står nå i samme kolonne som resten |
| **Menighetens navn øverst** | Overskriften øverst på Min side er menighetens navn, og fører til nettsiden. «Menighetsplan» står ikke lenger der. Den mørke stripen over, med lenken «Til nettsiden», ble tatt ut samme dag: navnet er veien til nettsiden. Det gule merket «Min Side» ved navnet er også tatt ut: fanen under sier det samme |
| **Statuslinjen hos gruppelederen** | Den sa «Alle oppgaver er dekket for planlagte aktiviteter» så lenge ingen hadde meldt forfall, også når aktiviteter manglet folk. Den sier nå «N aktiviteter mangler folk», eller «Venter på svar på N aktiviteter», med knappen «Vis dem». Grønn er den bare når alt er dekket |
| **Prøvd** | 9 sjekker. Sett i nettleseren med demoens oppdiktede personer: oppgaveboksen med tabell og lesbar tekst, og lenken «Til nettsiden». Statuslinjen er prøvd i sjekkene, siden ingen gruppe i demoen mangler folk |

### Tagger i «Dette trenger din handling» (13. oktober 2026)

Bestilt av produkteier: en som er med i mange grupper, fikk 68 saker i én liste på Min side.

| Område | Levert |
|:---|:---|
| **Tagger øverst i listen** | Én knapp for hver rolle det finnes en oppgave for, med antall. Innkallinger til samlinger har sin egen, «Innkalling» |
| **Flere kan trykkes inn** | Det som vises, har én av rollene som er trykket inn. Uten noen trykket inn vises alt. «Vis alle» nullstiller |
| **Rolle, ikke gruppe** | Produkteier valgte det: noen er interessert i bare én rolle i en gruppe. En oppgave uten rolle står med sin egen tittel |
| **Overskriften** | Viser «N av M» når listen er snevret inn |
| **Datoer** | Oppgavene står under datoen sin. De tre første datoene vises, og «Vis flere datoer» viser resten |
| **Lukke** | Escape lukker vinduet |
| **Vises ikke** | Når listen bare har én rolle, er det ingenting å velge mellom |
| **Boksen på Min side** | Med tre saker eller flere står bare tallet oppe til høyre. Overskriften «N saker venter på deg» er tatt ut: den ble for voldsom med mange saker |
| **Prøvd** | 5 sjekker. Sett i nettleseren i telefonbredde med demoens oppdiktede personer: seks tagger, to trykket inn, og listen viste de to |

### Nullstill gruppechat (13. oktober 2026)

Bestilt av produkteier: administrator vil kunne tømme gruppenes chat, for eksempel før hvert semester.

| Område | Levert |
|:---|:---|
| **Hvor** | Admin → Database, i en egen seksjon «Nullstill gruppechat». Den er der også når appen står i produksjon |
| **Hva som kan nullstilles** | Chatten til alle gruppene, eller til én gruppe. Listen viser hvor mange meldinger hver gruppe har, og bare gruppene som har noen |
| **Bekreftelse** | Ingenting slettes før administrator har svart ja på et spørsmål som sier hvor mange meldinger det gjelder, og at det ikke kan angres |
| **Det som slettes** | Bare meldingene. Gruppene, deltakerne, samlingene og oppgavene røres ikke |
| **Ikke levert her** | Sikkerhetskopi av meldingene før de slettes. Den som vil ta vare på dem, laster ned et datasett først. At en gruppeleder kan nullstille sin egen gruppes chat |
| **Regler** | Uendret. En ny regelsjekk viser at administrator kan lese og slette alle meldingene, og at en frivillig ikke får lest dem alle |
| **Prøvd** | 5 sjekker og én regelsjekk i emulatoren. Ikke sett i nettleseren: Database-fanen er ikke med i demoen |

### Testpersoner tilbys ikke i produksjon (13. oktober 2026)

Funnet av produkteier hos første menighet: knappen «Populer testdata (32 personer)» sto øverst i personregisteret, ved siden av «Ny person».

| Område | Levert |
|:---|:---|
| **Knappen og boksen** | «Populer testdata (32 personer)» og boksen «Få et fyldig testmiljø med 32 personer» vises bare når appen står i demo under «Driftsmodus» |
| **Database-fanen** | Det samme gjelder alt som lager eller tømmer testdata der: generatoren, «Populer 32 testpersoner», simulert historikk og «Tilbakestilling & Sletting». I produksjon står det én linje som sier at de ikke vises. Datasett og «Nullstill gruppechat» står som før |
| **I produksjon** | Vises ikke. Det gjelder også når driftsmodusen ikke er kjent |
| **Prøvd** | Én sjekk |

### Slett kontakt, og blyant i personlisten (13. oktober 2026)

Bestilt av produkteier. En person kunne ikke slettes fra admin, og kolonnen «Handling» i personlisten hadde en knapp «Åpne» på hver linje.

| Område | Levert |
|:---|:---|
| **Blyanten** | Kolonnen «Handling» står tom til pekeren er over linjen. Da vises en blyant som åpner personkortet. På telefon og nettbrett, der det ikke finnes noen peker, og når lenken har tastaturet, vises den hele tiden |
| **«Slett kontakt»** | Rød knapp nederst på personkortet. Produkteier valgte at slettingen står der, ikke i listen |
| **Advarselen** | Sier hva som skjer før noe slettes, med tall for personen: hvilke grupper personen tas ut av, hvor mange oppgaver som kommer personen tas av, og at innloggingen forsvinner. «Det kan ikke angres» |
| **Det som slettes** | Personkortet med alle opplysninger, medlemskapet i gruppene, personens oppgaver på arrangementer som kommer (som blir ledige igjen), og svar på samlinger som kommer. Innloggingen og kortene i gruppenes katalog fjernes av administrators nettleser, som for alt annet som følger registeret |
| **Det som blir stående** | Oppgaver personen hadde på arrangementer som er holdt, og meldinger personen har skrevet i gruppenes chat. De står med navnet, så historikken ikke skrives om |
| **Kan ikke slettes** | Den som er leder eller nestleder i en gruppe, før gruppen har en annen. Administrator selv. Den eneste administratoren |
| **Ikke levert her** | «Slett alle spor», der også navnet på gamle oppgaver og meldinger fjernes. Det trengs når noen krever sletting etter personvernreglene, og er ikke bygget |
| **Regler** | Uendret. En ny regelsjekk viser at administrator kan gjøre sendingen, og at verken gruppens leder eller personen selv kan |
| **Prøvd** | 6 sjekker og én regelsjekk i emulatoren |

### Menighetens årshjul (13. oktober 2026)

Bestilt av produkteier: administrative frister og det som kommer igjen hvert år, samlet på én side i admin. En enkel infoside. Ingen tildeles noe herfra, og ingenting sendes ut.

| Område | Levert |
|:---|:---|
| **Hvor** | Admin → Årshjul, i menyen under Maler. På begge nivå, og i demoen |
| **Siden** | Tolv måneder i et rutenett. Hver frist står med tittel og dag. Måneden som er nå, er merket |
| **Redigering** | «Ny frist» øverst. Blyant og søppelbøtte på hver frist vises når pekeren er over den, og hele tiden på telefon og nettbrett. En frist har tittel, måned, dag og et valgfritt notat |
| **Standardårshjulet** | En menighet som ikke har endret noe, ser standardårshjulet: årshjulet til første menighet, gitt av produkteier som et bilde. Første endring lagrer hele hjulet, og fra da er det menighetens eget |
| **Titler som var kuttet i bildet** | 22 av de 36 titlene var kuttet av med «…» i bildet. Et ord som var kuttet midt i, er skrevet ferdig der det ikke var tvil («høsthalvåret», «menighetsweekend»). Det som sto etter, og som ikke kunne leses, er utelatt og ikke gjettet. Titlene rettes i admin |
| **Nøytralt** | Standardårshjulet nevner ikke et bestemt kirkesamfunn: fristen i desember heter «Rapportering til kirkesamfunnet» |
| **Lagring** | Ett dokument i `cms_settings`, merket `yearWheel`. Administrator skriver det. Den som er logget inn, kan lese det: fristene er ikke personopplysninger |
| **Ikke levert her** | En rolle som knyttes til fristene, og varsling når en frist nærmer seg. Produkteier har sagt at det kommer senere. Fristene er ikke koblet til kalenderen |
| **Regler** | Uendret |
| **Prøvd** | 8 sjekker. Sett i nettleseren mot demoens data med nettet slått av: tolv måneder med standardårshjulet, oktober merket, en frist på 31. november ble avvist, og en ny frist la seg i riktig måned. Ingenting ble lagret i demodatabasen |

### Tre faner på Min side (13. oktober 2026)

Oppgavene lå bak en knapp nederst på Min side, og kalenderen bak et lite ikon. Nå er siden delt i tre faner.

| Del | Hva som er levert |
|---|---|
| **Tre faner** | «Mine oppgaver», «Mine grupper» og «Kalender». Siden åpner i «Mine oppgaver». Adressen kan be om en fane med `?view=oppgaver`, `?view=grupper` eller `?view=kalender` |
| **Nederst på mobil, øverst på PC** | På mobil står fanene fast nederst på skjermen. På bredere skjerm står de rett under overskriften |
| **Mine oppgaver** | Oppgavene personen har sagt ja til og som ligger foran, den nærmeste først, med arrangement og tidspunkt. Et trykk åpner oppgaven. Tallet på fanen er antall oppgaver |
| **Mine grupper** | Gruppekortene som før |
| **Kalender** | «Neste i menigheten», «Neste for deg» og Min kalender, rett på siden |
| **Det som trenger handling** | Står over fanene, uansett hvilken fane som er åpen |
| **Tatt bort** | Den gamle bunnmenyen på mobil (Min side, Grupper, Oppgaver, Meldinger), kalenderikonet øverst og raden «Dine oppgaver – Vis oppgaveliste». Meldinger nås fra hvert gruppekort |

### E-post fra admin (13. oktober 2026)

Administratoren kan sende e-post til lederne og de frivillige fra siden «Send e-post» i admin, for eksempel ved semesterstart. E-posten sendes gjennom tjenesten Resend.

| Del | Hva som er levert |
|---|---|
| **Siden «Send e-post»** | Under Arrangementer & bemanning i admin. Velg en ferdig tekst eller en tom e-post, velg hvem som skal ha den, se hvordan den ser ut, og send |
| **Mottakere** | «Ledere og nestledere i tjenestegruppene», «Alle i tjenestegruppene» eller én gruppe. Siden sier hvor mange som får e-posten, og nevner dem som mangler e-postadresse |
| **Ferdige tekster** | «Semesterstart: til lederne» (knapp til gruppelederens side) og «Oppgavene er klare: til de frivillige» (knapp til Min side). Hvert ord kan endres før sending |
| **Én e-post per person** | Hver adresse får sin egen e-post med hilsen på fornavn. Ingen ser andres adresser. Deler to personer én adresse, får adressen én e-post uten navn |
| **Svaradresse** | E-posten sendes fra en adresse ingen leser (`ikke-svar@menighetsplan.no` om ikke annet er satt). Svar går til adressen menigheten har lagret på siden. Uten lagret svaradresse sendes ingenting |
| **Prøve først** | «Send prøve til meg» sender bare til adressen administratoren er logget inn med |
| **Bekreftelse** | En utsending må bekreftes med antallet. Samme emne til de samme innen et døgn gir et ekstra spørsmål først |
| **Logg** | Når noe ble sendt, emnet, hvem det gikk til og hvor mange. Loggen har ingen navn, adresser eller tekst |
| **Stoppet utsending** | Tar ikke Resend imot flere (dagsgrensen), står det hvor mange som gjenstår, og de kan få e-posten med «Send til dem som gjenstår» |
| **Demoen** | Siden vises, men demoen sender aldri e-post |

**Slik er det sikret.** Nøkkelen til Resend ligger bare der installasjonen kjører (`RESEND_API_KEY` hos Vercel), aldri i nettleseren. Nettleseren sier hvilken gruppe e-posten gjelder, ikke hvilke adresser: funksjonen `/api/epost` leser registeret selv, som den som er logget inn, og databasens regler slipper bare en administrator til. Dette er prøvd mot reglene i den lokale emulatoren: en gruppeleder, en fremmed med konto og en administrator med ubekreftet adresse får alle nei.

**Oppsett per installasjon.** Avsenderdomenet må være godkjent hos Resend, og `RESEND_API_KEY` må ligge hos Vercel. `EMAIL_FROM_ADDRESS` kan settes hvis en annen avsenderadresse skal brukes. Uten nøkkelen sier siden at e-post ikke er satt opp.

**Ikke prøvd.** En ekte e-post er ikke sendt: det krever nøkkelen og et godkjent domene. Første prøve gjøres med «Send prøve til meg».

**Ikke med.** Automatiske påminnelser før tjeneste, varsel ved forespørsel og SMS. Resend må føres som underleverandør i databehandleravtalen, siden tjenesten får navn og e-postadresser.

### Nyhetsbrev (15. oktober 2026)

Bestilt og gått gjennom trinn for trinn med produkteier 15. oktober: nyhetsbrev fra siden «Send e-post» til medlemmene, uten at medlemslisten kopieres til et annet verktøy. Valgene han tok: mottakerne velges ved hver utsending, avmelding med en lenke i hver e-post, utseendet slik det står under, og Resends gratisplan til å begynne med (100 e-poster om dagen; «Send til dem som gjenstår» tar resten dagen etter).

| Del | Hva som er levert |
|---|---|
| **Mottakere** | To nye valg under «Nyhetsbrev»: «Medlemmer av menigheten» (de som er merket «Medlem i menigheten» i personregisteret) og «Alle i registeret med e-post». En e-post til disse to er et nyhetsbrev; til ledere og grupper er den som før |
| **Ferdig tekst** | «Nyhetsbrev» med overskrifter og en punktliste å fylle inn, til medlemmene og uten knapp |
| **Toppbilde** | Lastes opp én gang på siden, og står øverst i hvert nyhetsbrev. Uten bilde står menighetens navn der. Bildet hentes av innboksen fra `/api/nyhetsbrevbilde`, siden de fleste e-postprogram ikke viser et bilde som ligger inne i e-posten |
| **Verktøylinje** | Overskrift, Fet, Lenke og Punktliste over tekstfeltet. Knappene skriver enkle merker i teksten (`## `, `**`, `[tekst](adresse)`, `- `), og e-posten tegnes av dem. Bare nettadresser og e-postadresser blir lenker, og ingenting som skrives, leses som HTML |
| **Forhåndsvisning** | E-posten vises ferdig tegnet ved siden av skjemaet, med toppbildet og avmeldingslenken når det er et nyhetsbrev |
| **Knappen** | Valgfri: «Ingen knapp» er et valg. Nyhetsbrevet har ingen hilsen eller avslutning av seg selv: dem skriver administratoren |
| **Lengde** | Teksten kan være opptil 10 000 tegn (før 3000) |
| **Avmelding** | Nederst i hvert nyhetsbrev: «Du får dette nyhetsbrevet fra … Meld deg av». Lenken fører til `/avmelding/<nøkkel>`, der mottakeren trykker «Meld meg av» (ingenting skjer før knappen trykkes, siden e-postprogram kan åpne lenker for å sjekke dem). E-posten har også feltet `List-Unsubscribe`, så Gmail og Outlook kan vise sin egen avmeldingsknapp |
| **Meldt av** | Siden «Send e-post» viser hvem som har meldt seg av, med «Meld på igjen». Antallet står også ved mottakerne. Avmeldingen gjelder bare nyhetsbrevet: beskjeder til ledere og grupper går ut som før |
| **Delt adresse** | Har én av dem som deler en adresse, meldt seg av, får adressen ikke nyhetsbrevet |
| **Prøve** | «Send prøve til meg» med nyhetsbrev som mottaker sender nyhetsbrevet slik det blir, med en avmeldingslenke som ikke melder noen av |

**Slik virker avmeldingen.** Hver person nyhetsbrevet sendes til, får en tilfeldig nøkkel på 32 tegn (`newsletterToken` på personen), skrevet av `/api/epost` første gang. Lenken bærer nøkkelen. Trykker mottakeren «Meld meg av», skrives ett dokument med nøkkelen som navn og tidspunktet som eneste innhold i `newsletterOptOuts`. Hvem som helst med lenken kan legge det til og se at det er der; bare en administrator kan liste dem, og dermed vite hvem nøkkelen hører til, eller ta et bort igjen. Ingen innlogging trengs, og ingen opplysning om personen forlater registeret.

**Databasereglene må limes inn på nytt.** `firestore.rules` har fått regelen for `newsletterOptOuts`, og toppbildet (`cms_settings/newsletter-banner`) kan leses av alle. Med reglene fra før sier siden at avmeldingene ikke kan leses, og `/api/epost` sender ikke nyhetsbrev («Databasen har ikke fått reglene for nyhetsbrev ennå»). Andre e-poster virker som før. Prøvd i den lokale emulatoren (`npm run test:rules`).

**Ikke prøvd.** En ekte e-post er ikke sendt, og toppbildet er ikke hentet av et ekte e-postprogram: det krever nøkkelen hos Resend og en menighets installasjon. Demoen sender aldri.

**Ikke med.** Bilder inne i teksten (bare toppbildet), planlagt utsending på et bestemt tidspunkt, og statistikk over hvem som har åpnet e-posten.

### Min side, forenklet (14. oktober 2026)

Bygget etter bestillingen i kapittel 14. Prinsippet er enkelhet først: det som gjentar noe, forklarer noe som kan ses, eller ikke kan trykkes på, er tatt bort.

| Del | Hva som er levert |
|---|---|
| **Toppen** | Navn, rolle og «Logg ut» ligger i en meny bak et rundt merke med initialene. Menighetens navn og de tre flatene får plass i mobilbredde uten å kuttes |
| **Overskriften** | Navnet på fanen som er åpen: «Mine oppgaver», «Mine grupper» eller «Kalender». «Oversikt for …» og «7 grupper» er tatt bort |
| **Veiledningen** | Et «?» ved overskriften. Åpner samme tekst i et vindu, som lukkes med kryss, «Lukk», Escape eller et trykk utenfor |
| **Mine oppgaver** | Handlingsboksen står bare her, og er én knapp: «Ta oppgave (68)». Tallet på fanen i menylinjen er tatt bort |
| **Mine grupper** | Overskriften «Mine grupper (7)» og merket «Deltakelse» er tatt bort: fanens navn sier det |
| **Kalender** | Filtrene og hendelsene står rett på siden, uten ramme og egen overskrift. «Neste i menigheten» og «Neste for deg» er tatt bort |
| **Kortene** | Merkelappen over tittelen vises ikke når tittelen sier det samme («Gudstjeneste & Storsamling» over «Gudstjeneste») |
| **Nederst** | Det siste kortet kan scrolles helt fram over menylinjen på mobil |
| **Innloggingen** | Den registeret ikke kjenner, får «Vi fant deg ikke. Send en e-post til … og be om hjelp til å logge inn.», med adressen fra menighetens innstillinger som lenke, og knappen «Prøv en annen e-postadresse». Uten adresse i innstillingene: «Ta kontakt med menigheten og be om hjelp til å logge inn.» |

**Tre valg som ikke sto i bestillingen:**

* Med én eller to saker som venter, står kortene fortsatt rett på siden med svarknappene, uten overskrift. Knappen «Ta oppgave (N)» kommer fra tre saker og opp.
* En konto med ubekreftet e-postadresse får samme tekst som de to andre tilfellene. Årsaken sies ikke.
* I kalenderen står «Menigheten» fortsatt over menighetens arrangementer, så de skilles fra gruppenes når filteret er «Alle».

### Kjøreplan fra kalenderen (14. oktober 2026)

Bestilt av produkteier: en frivillig som trykket på et arrangement i kalenderen på Min side, fikk «Arrangementet krever leder- eller admin-tilgang». Nå får alle en forenklet kjøreplan, også gruppeledere og administrator, så det ser likt ut for alle.

| Del | Hva som er levert |
|---|---|
| **Kjøreplanen** | Tittel, tid og sted, og én rad per programpunkt: klokkeslett, tittel, rolle og «Ansvarlig:» med navn. Ingenting kan endres her |
| **Navnene** | Bare de som har akseptert. Forespurt, forfall og avslått vises ikke. En oppgave uten noen som har akseptert, står uten navn |
| **Egne oppgaver** | Raden der en selv er forespurt eller har akseptert, er merket «Du» og har knappen «Instruks» |
| **Hvem som ser den** | Alle ser kjøreplanen for menighetens arrangementer. Et gruppearrangement ser de som er med i gruppen, de som står på en oppgave der, og de som kan planlegge det. Andre får «Arrangementet hører til en gruppe» og en knapp tilbake til kalenderen |
| **Åpne planlegging** | Gruppeleder, nestleder og administrator får en knapp til den fulle visningen. «Tilbake» der går til kjøreplanen igjen |
| **Skriv ut** | Kjøreplanen kan skrives ut eller lagres som PDF |
| **Ledersiden og admin** | Åpner fortsatt planleggingen direkte, som før |

**Slik er det sikret.** Databasen ga allerede en frivillig lov til å lese navnene på menighetens arrangementer, men bare når spørringen ber om de åpne. Appen spør nå slik for et åpent arrangement. Regelen er ikke endret.

**Ikke prøvd.** Regeltesten for spørringen er skrevet, men ikke kjørt: maskinen den ble laget på har ikke Java. Kjøreplanen er sett i nettleseren i demoen som frivillig, gruppeleder og administrator. Demoen leser hele registeret, så spørringen for en frivillig i en menighets egen installasjon er ikke prøvd mot ekte regler.

### Planleggingen for gruppeleder viser bare egne grupper (14. oktober 2026)

Bestilt av produkteier: en gruppeleder så forespurt, forfall, avslått og mangler i alle gruppene på arrangementet, som administrator gjør. Det forvirret mer enn det hjalp. Administrators visning er uendret.

| Del | Hva som er levert |
|---|---|
| **Egne grupper** | Radene til gruppene gruppelederen leder eller er nestleder i, er som før: status på hver person, tall, «Ubesatt», «Grip inn / Tildel» og «Instruks» |
| **Andre grupper** | Ser ut som i kjøreplanen for alle: bare navn på dem som har akseptert, uten status, tall, farget ramme eller instruks |
| **Boksen øverst** | Teller bare egne grupper, for eksempel «Lyd og bilde: 3 av 4 oppgaver dekket» |
| **Fanene** | «Hele programmet», «Forfall / Mangler» og «Min gruppe» (eller «Mine grupper»). De to siste viser bare egne grupper |
| **Filteret med gruppene** | Vises bare for administrator |
| **Flere grupper** | Alle gruppene en leder eller er nestleder i på arrangementet, regnes som egne. Før ble bare den første regnet med. Tildeling skjer fra gruppen oppgaven hører til |
| **Nestleder** | Kan gjøre det samme som leder i sine grupper. Før kunne en nestleder bare se |

**Prøvd.** I demoen som Andreas Lind (leder for Lyd og bilde) og som administrator. En test sjekker at en som leder én gruppe og er nestleder i en annen, får begge som egne, og ikke en tredje.

### Rød og gul prikk for gruppeleder (14. oktober 2026)

Bestilt av produkteier: en gruppeleder skal se raskt hvor skoen trykker, i kjøreplanen og i kalenderen på Min side.

| Del | Hva som er levert |
|---|---|
| **Rød prikk** | En oppgave i egen gruppe der ingen er på: ingen har sagt ja, og ingen er forespurt. Et forfall som ikke er erstattet, regnes med |
| **Gul prikk** | Noen er på, men færre enn behovet har sagt ja. Også når noen er forespurt og ikke har svart |
| **Ingen prikk** | Så mange som behovet har sagt ja |
| **Kjøreplanen** | Prikken står til høyre på hver rad i egen gruppe som mangler folk |
| **Kalenderen** | Én prikk til høyre på kortet, den verste for arrangementet: rød hvis minst én egen oppgave er rød, ellers gul. Ingen prikk på et avlyst arrangement |
| **Hvem** | Bare gruppeleder og nestleder, og bare for egne grupper. Holder man musepekeren over, står det «Mangler folk» eller «Ikke fullt bemannet» |

Planleggingen har ingen prikk: den viser det samme med røde og gule rammer. Behovet er feltet «Behov» på oppgaven; et eget minstetall finnes ikke.

**Prøvd.** I demoen som Andreas Lind: kalenderen har prikk på de samme tre arrangementene som «Dette trenger din handling», og kjøreplanen for «Gudstjeneste & dåp» har rød prikk på «Lydopptak & podcast». En frivillig ser ingen prikker.

### Admin delt i Planlegging og Nettside (14. oktober 2026)

Bestilt av produkteier, etter mønster fra Planning Center: menyen i admin var lang og blandet to jobber. Nå heter panelet «Admin», og øverst i menyen velges Planlegging eller Nettside (kapittel 2 og 2.3). Ingen fane er flyttet eller tatt bort, og adressene er de samme.

| Del | Hva som er levert |
|---|---|
| **Planlegging** | Arrangementer, Trenger oppfølging, Grupper & Husfellesskap, Personer, Maler, Årshjul, Send e-post, Roller, og Analysebord når modulen er på. Med Menighetsplattform: Arrangementer, Personer, Maler og Årshjul |
| **Nettside** | Sider & Innhold, Aktuelt & Nyheter, Taler & Prekener, Lederskap & Stab, Mediebibliotek, Tema & Designsystem, Nettside-innstillinger, Arrangementer på nettsiden, og Besøk på nettsiden når modulen er på |
| **I begge** | Oversikt, Gå til Min side, Åpne offentlig nettside, Hjelp, System & Database og Demo-oppsett |
| **Oversikt** | Viser tallene og hurtighandlingene for delen som er valgt |
| **Navnet** | «Admin & CMS Studio» heter «Admin», også i lenkene fra Min side og nettsiden |

**Prøvd.** I demoen som Kari Nordmann: Planlegging først, bytte til Nettside og tilbake (fanen man sist var på, åpnes igjen), en detaljside for et arrangement setter menyen til Planlegging, Hjelp åpner på «Arrangementer» under Planlegging, og menyen får plass i mobilbredde.

### Trykk på raden i kjøreplanen (14. oktober 2026)

Bestilt av produkteier: en gruppeleder kan trykke på en rad i egen gruppe i kjøreplanen. Planleggingen åpnes og går rett til den oppgaven. Radene kjennes på en liten pil til høyre og en tydeligere ramme når pekeren holdes over. Andre gruppers rader og programposter uten oppgave kan ikke trykkes på. Knappen «Åpne planlegging» er beholdt, nå grå, for administrator og for det som ikke har en rad. *Fra 20. oktober åpnes rollen under Bemanning.*

### Bemanning fra mobilen før neste gudstjeneste (20. oktober 2026)

Bestilt av produkteier: en pastor som får en SMS om forfall, skal kunne bytte person på førstkommende gudstjeneste fra mobilen, raskt. Før var veien fire skjermer: oversikten viste tall for hele året, «Trenger oppfølging» viste hele året uten rekkefølge, knappen som åpnet et arrangement lå utenfor skjermen på mobil, og i arrangementet sto samme rolle på flere programposter.

| Del | Hva som er levert |
|---|---|
| **Oversikten** | Planlegging åpner med de tre neste arrangementene. Hvert kort sier «Fullt bemannet», eller hvor mange forfall, ubesatte og som venter, og ett trykk åpner Bemanning. Kortet «Neste 4 uker» teller det som må ordnes, og hvor mange av dem som er forfall. «Arrangementer framover» erstatter «Gudstjenester», som talte alle arrangementer, også de som var holdt |
| **Program og Bemanning** | De to visningene i kapittel 11.2 erstatter «Hele programmet», «Forfall / Mangler» og «Min gruppe». Linja over fanene teller forfall, ubesatt og venter, og fanen Bemanning har et merke med det som må ordnes |
| **En rolle én gang** | Møteleder på åpningsord, bønn og kunngjøringer er én oppgave, og står én gang med klokkeslettene (`11:07 · 11:10 · 11:15`). Et bytte gjelder alle programpostene |
| **Korte ord** | Personmenyen: Bekreftet, Forespurt, Forfall, Slett. «Grip inn / Tildel» og «Tildel flere» er Tildel og Forespør, og står bare når en plass er ledig. «Ubesatt (Trenger frivillig)» er Ubesatt. Svaret som het «Akseptert», heter Bekreftet overalt |
| **Tildel og Forespør** | Åpner et ark nedenfra på mobil. Ett trykk på et navn setter personen på: bekreftet med Tildel, forespurt med Forespør. Teamets medlemmer står først, så resten av menigheten for administrator. Den som er borte den dagen eller står på en annen rolle samtidig, er merket og står lenger ned |
| **Et bytte** | Forfall på den som ikke kan, så Tildel på samme rolle. En rolle som nettopp er endret, blir stående der den er til arrangementet åpnes igjen, så den ikke hopper bort fra fingeren |
| **Ikon og tekst** | Ingen knapp har bare ikon med forklaring ved musepekeren: mobil har ingen musepeker. Bekreftet har hake, Forespurt klokke, Forfall varseltrekant. Instruksen åpnes fra rollenavnet, som har et dokumentikon |
| **Arrangementet på mobil** | Rediger, Ny oppgave, Hent fra mal, Vis på nettsiden, Lag mal og Skriv ut står bak «…» |
| **Arrangementer** | Listen viser Kommende først, fra det nærmeste, og Tidligere fra det siste som ble holdt. På mobil vises alltid kortene, og hele kortet åpner arrangementet på Bemanning; «Kjøreplan» åpner Program. Flytt serie, Lag neste og Slett står bak «…». Det raske skjemaet over listen er erstattet av «+», som åpner det store skjemaet |
| **Trenger oppfølging** | Per arrangement, det nærmeste først, med forfall før ubesatt. Filtrene er Må ordnes, Venter på svar og Alle, og 4 uker eller Alt som kommer. Purr er tatt bort. Menyen teller det som må ordnes de nærmeste fire ukene («3 må ordnes») i stedet for alt som er ubesatt fram til sommeren |
| **Gruppeleder** | Banneret på ledersiden sier «oppgaver med forfall må fylles» |

**Én regel.** Forfall, ubesatt og venter regnes ett sted (`staffingStateOf` i `src/utils/staffingRoster.ts`), og oversikten, arrangementet, «Trenger oppfølging» og menyen bruker den. Forfall: en ledig plass etter at noen har trukket seg. Ubesatt: en ledig plass ingen er spurt til. Venter: alle plasser er tatt, men noen har ikke svart. Er en ny spurt etter et forfall, venter oppgaven; den er ikke lenger noe å ordne.

**Prøvd.** Typesjekk, tester og bygg kjører på grenen (`.github/workflows/sjekk.yml`). Skjermbildene er tatt i mobilbredde mot demoens data, som administrator og som gruppeleder, uten å endre noe.


### Lyst innhold i admin (20. oktober 2026)

Bestilt av produkteier: i «Lyst innhold» var bakgrunnen grå, og merker og navn sto i mørke farger laget for natt-visningen (mørk rød med rosa tekst, mørk grønn med lys grønn tekst).

| Del | Hva som er levert |
|---|---|
| **Bakgrunnen** | Hvit. Kort og felt er nesten hvite, med lys grå kant |
| **Fargene** | Fanene i admin er skrevet i en mørk palett. I lyst innhold blir hver mørk bakgrunn lys i samme farge, lys tekst blir mørk, og kantene lyse. Hvit tekst i et panel som er blitt lyst, blir mørk; på en farget knapp blir den stående |
| **Unntak** | Forhåndsvisningen av nettsiden og arrangementet (Program og Bemanning), som alt er tegnet for lys bakgrunn, beholder fargene sine |
| **Natt** | Uendret |

Fargene ligger i `src/admin-light.css`, skrevet av `scripts/admin-light-css.py`. En test (`tests/admin-light-css.test.ts`) feiler hvis en klasse i en mørk farge legges til i admin uten å få en lys utgave; da kjøres skriptet på nytt. **Rettet 20. oktober 2026** (meldt av produkteier: «Lagre endringer» så avslått ut): fargene for når musen holdes over, sto på hele tiden, så en lilla knapp ble lys med hvit tekst. Skriptet leste navnet på varianten feil. Reglene gjelder nå bare under musen, og en farget knapp blir mørkere, ikke lys. Testen feiler om en slik regel mangler `:hover`.


### Ryddigere Sider-fane (20. oktober 2026)

Bestilt av produkteier: Sider-fanen hadde to knapper som gjorde det samme, knapper som finnes andre steder, og tall som ikke hjelper mens man bygger menyen.

| Del | Hva som er levert |
|---|---|
| **Ny hovedfane** | Én rund + øverst til høyre, med forklaring når musen holdes over. «Ny hovedfane» og «Legg til fane» åpnet det samme skjemaet, og er slått sammen. En underfane legges til med + på fanen den skal ligge under |
| **Tatt bort** | «Design» (har egen fane), «Åpne nettside» (står i menyen) og hele feltet «Hovedmeny (Offentlig nettsted)» |
| **Tallene** | Hovedfaner, underfaner, planlagte og kladder står på kortet Sider i oversikten for Nettside. Tallet der er nå de publiserte sidene, slik teksten under alltid har sagt (`countPages` i `src/utils/menu.ts`) |
| **Lyst eller mørkt innhold** | En sol eller en måne øverst i menyen ved siden av Admin (på mobil når menyen åpnes), i stedet for en hel linje over innholdet. Innholdet begynner helt øverst |
| **Overskriften** | Var hvit i lyst innhold og syntes ikke. Følger nå temaet som de andre fanene |

### Forhåndsvisningen viser endringer før lagring (20. oktober 2026)

Meldt av produkteier: å ta bort knappene i toppbanneret på forsiden ga ingen endring i forhåndsvisningen før siden var lagret.

| Del | Hva som er levert |
|---|---|
| **Årsaken** | Siden som redigeres, legges i nettleserens minne så forhåndsvisningen kan lese den. Den ble lagt der tre ganger, med opplastede bilder som tekst. Med tre toppbilder ble det mer enn nettleseren gir plass til (om lag 5 MB), lagringen feilet uten å si fra, og forhåndsvisningen viste siden slik den sist var lagret |
| **Nå** | Siden legges der én gang; de to andre stedene sier bare hvilken side det er. Sider som er redigert før i samme økt, fjernes først. Får siden likevel ikke plass, legges den der uten bildene (forhåndsvisningen viser dem slik de er lagret), og så uten innholdsblokkene (`writeDraftSnapshot` i `src/utils/previewBridge.ts`, med test) |
| **Sier fra** | Over forhåndsvisningen står det når et nytt bilde eller innholdsblokkene først vises etter lagring |
| **Merket over tittelen** | Merket med menighetens navn over tittelen på forsiden er tatt bort etter beskjed fra produkteier. Navnet står i logoen og i tittelen |

### Forsiden og sosiale medier (20. oktober 2026)

Bestilt av produkteier etter en sammenligning med nettsidene til andre menigheter i området: et mindre toppbilde med plass til innholdet under, roligere tekst på bildet, og lenker til sosiale medier.

| Del | Hva som er levert |
|---|---|
| **Høyde på toppbildet** | Lav (halve skjermen), Middels (som før) eller Hele skjermen. Valget står i redigeringen av forsiden (`heroHeight`, `src/utils/heroLayout.ts`) |
| **Tittelen på bildet** | Kraftig (som før) eller Rolig: tynnere og mindre skrift (`heroTitleStyle`) |
| **Undertittelen** | Kan slås av med «Vis på siden». Da hentes heller ikke teksten fra Nettside-innstillinger (`showHeroSubtext`) |
| **Sosiale medier** | Felt for Facebook, Instagram og YouTube i Nettside-innstillinger. Et felt som er fylt ut, gir et ikon nederst på nettsiden, og i menyen øverst så lenge «Vis ikonene også i menyen» er på. Noe som ikke er en lenke, gir ikke noe ikon (`src/utils/socialLinks.ts`) |
| **Logoen** | Fantes fra før: «Vis logoen øverst på nettsiden» under logoen i Nettside-innstillinger. Uten den står navnet skrevet ut |

Feltene er nye på sidene og i innstillingene. Reglene i databasen lar en administrator skrive dem som før, og en side lagret uten dem ser ut som før.

**Lagre øverst.** Linjen øverst i redigeringen av en side (tittel, Rediger/Splitt/Forhåndsvis, lukk) blir stående når siden rulles, og har fått knappen Lagre. Lagre side nederst står som før.

**Rettet samme dag:** de tre valgene for toppbildet (høyde, tittel og «Vis på siden» for undertittelen) ble vist i forhåndsvisningen, men forsvant ved Lagre. Siden som lagres, bygges av en fast liste med felt, og de nye feltene sto ikke på den. Listen ligger nå i `buildPageRecord` i `src/utils/pageRecord.ts`, og `tests/page-record.test.ts` feiler for et felt på en side som ikke blir med når den lagres.

### Menyen på nettsiden øverst i Sider (20. oktober 2026)

Bestilt av produkteier: på PC skal nettsidens meny stå øverst i Sider, så den kan brukes til å finne fram i listen.

| Del | Hva som er levert |
|---|---|
| **Linjen** | Hovedfanene i menyens rekkefølge, med undersidene i en meny som åpnes når musen holdes over (eller med Tab). Den blir stående øverst når listen rulles. Bare på store skjermer (`PageMenuBar.tsx`) |
| **Trykk** | Listen ruller til siden. En fane som er foldet sammen, åpnes, og siden lyser kort opp |
| **Hvor man er** | Hovedfanen som står øverst i listen, er markert i linjen |
| **Kladder og skjulte** | Står med, dempet og merket «Kladd», «Planlagt» eller «Ikke i menyen» (`buildMenuBar` i `src/utils/menu.ts`) |
| **Står fast øverst (rettet samme dag)** | Meldt av produkteier: linjen rullet ut av bildet. Innholdsfeltet i admin var satt opp som om det rullet for seg selv, mens det var vinduet som rullet, og da sto linjen bare fast inne i feltet. Feltet ruller ikke lenger for seg selv (`AdminStudio.tsx`), og linjen står under demo-stripen. Det samme gjelder linjen med Lagre øverst i redigeringen av en side. Sidemenyen i admin står også fast ved siden av innholdet på store skjermer, og ruller for seg selv når den er høyere enn skjermen (`StudioSidebar.tsx`); på mobil skyves den inn som før. En side man hopper til, legger seg rett under linjen (`tests/admin-stays-on-top.test.tsx`) |
| **Over redigeringen (bestilt samme kveld)** | Mens en side redigeres, står menylinjen over redigeringen, med hovedfanen til siden merket. En side i menyen åpnes i redigeringen. Kollaps og Utvid står ikke der. Bare på store skjermer, som linjen over listen |
| **Endringer som ikke er lagret** | Før redigeringen lukkes eller bytter til en annen side (fra menylinjen, fra Rediger i listen eller med + for en ny side), spørres det om endringene skal lagres: «Lagre», «Forkast endringene» eller «Bli her». Før ble endringene borte uten spørsmål ved Avbryt og lukk. Om noe er endret, avgjøres av om siden ville blitt lagret annerledes enn da den ble åpnet eller sist lagret (`pageFingerprint` i `src/utils/pageRecord.ts`, `UnsavedChangesDialog.tsx`). Å gå til en annen fane i admin eller lukke nettleseren spør ikke ennå |
| **Kollaps alle og Utvid alle** | Står i linjen på store skjermer, og over listen som før på mobil |

### Forsiden, trinn 1: rent bilde og stillere standard (20. oktober 2026)

Bestilt av produkteier: et rent bilde med menyen over, som hos andre menigheter i området, og ingen knapper eller ingress før noen slår dem på.

| Del | Hva som er levert |
|---|---|
| **Standard** | En ny side, forsiden i demoens eksempelmenighet og sidene i demoens menighetssett begynner uten knapper og undertittel på toppbildet (`withQuietHero` i `src/utils/heroLayout.ts`). Sider som alt er lagret, beholder valgene sine |
| **Menyen øverst** | Over bildet uten bakgrunn, over bildet med svak skygge (som før), eller hvit linje med bildet under. Erstatter av/på-valget; en side lagret før får det samme som den hadde (`heroMenuStyle`) |
| **Slør over bildet** | Ingen, lett eller mørkt (som før). Uten mørkt slør får teksten en myk skygge (`heroVeil`) |
| **Lys logo** | Valgfri lys utgave av logoen i Nettside-innstillinger. Over bildet står den uten den hvite platen (`logoOnDarkUrl`, `overlayLogoOf` i `src/utils/logo.ts`) |
| **Store bokstaver** | Menyord med store bokstaver, valgt i Nettside-innstillinger (`menuUppercase`) |
| **Forhåndsvisningen** | Viser menyen over bildet og valgene for den, slik nettsiden gjør. Uten logo står menighetens navn øverst, ikke produktets |

### Forsiden, trinn 2: tittel per bilde, prikker, størrelse og skrift (20. oktober 2026)

Bestilt av produkteier etter planen fra samme dag. Avgjort før bygging: hvert bilde får bare egen tittel (ingress og knapper er felles), og skriftene er listen i planen.

| Del | Hva som er levert |
|---|---|
| **Tittel per bilde** | Toppbilde 2 og 3 har hvert sitt tittelfelt, og tittelen bytter sammen med bildet og toner inn. Tomt felt gir hovedtittelen («Tittel i Hero»). Tas et bilde ut, følger tittelen bildet sitt (`heroImageTitles`, `heroExtrasOf` og `heroSlidesOf` i `src/utils/heroLayout.ts`) |
| **Prikker og piler** | Med flere bilder står prikker under bildet, og den besøkende kan bla selv; klokka starter på nytt fra bildet som er valgt. Piler på sidene er et valg, og vises ikke på mobil (`heroArrows`, `useHeroSlides` i `src/components/public/HeroBackdrop.tsx`). Den som har bedt om mindre bevegelse, får ingen automatisk bytting, men kan bla med prikkene |
| **Tekststørrelse** | Liten, middels, stor eller ekstra stor. Til den er valgt, følger størrelsen stilen som før: stor når tittelen er kraftig, middels når den er rolig (`heroTitleSize`) |
| **Skrift** | Som overskriftene, rund og vennlig (Nunito), klassisk serif (Playfair Display), store bokstaver (Oswald) eller håndskrift (Caveat). Skriftene ligger i appen (`public/skrifter`), så nettsiden henter ingenting fra Google, og bare den valgte lastes (`heroTitleFont`) |

Tekststørrelse og skrift står rett under «Tittel i Hero» når forsiden redigeres. Titlene til bilde 2 og 3 og pilene står i feltet «Toppbildet: størrelse, tittel og flere bilder». Tittelfeltet til et bilde står der alltid, men er grått til bildet er valgt. En side lagret før ser ut som før.

**Lagre lukker ikke siden lenger** (meldt av produkteier da trinn 2 ble prøvd): siden blir stående åpen etter Lagre, så man kan fortsette, og Lukk går tilbake til listen. En ny side får id-en sin før første lagring, så neste Lagre oppdaterer den samme siden (`handleSavePage` i `src/components/admin/AdminCmsPanel.tsx`, `tests/page-save-stays-open.test.tsx`). Gjelder alle sider.

**Rediger viser hele redigeringen** (meldt av produkteier samme kveld): redigeringen åpnes over listen. Trykket man Rediger på en side langt nede, kom den inn over skjermen, og bare nederste del syntes. Nå legger den seg øverst på skjermen, rett under demo-stripen, når den åpnes, men ikke ved Lagre. Når den lukkes, står siden som ble redigert, midt på skjermen igjen (`handleOpenEditPage` og `handleCloseEditor` i `AdminCmsPanel.tsx`).

**Forhåndsvisningen viser toppen av seksjonen** (meldt av produkteier samme kveld): når en seksjon velges i redigeringen, ruller forhåndsvisningen til den. Før ble den lagt helt øverst, bak nettsidens meny, så overskriften var skjult. Nå legges den rett under menyen med litt luft, på PC, nettbrett og mobil. Høyden på menyen måles når det rulles (`src/utils/previewScroll.ts`, `tests/preview-scroll.test.ts`).

Alle nye felt på en side går gjennom `buildPageRecord` i `src/utils/pageRecord.ts` (ellers forsvinner de ved Lagre), inn i `WARM_DRAFT_KEYS` i `src/utils/previewBridge.ts` (så forhåndsvisningen viser dem med en gang) og i `Required<CmsPage>`-prøven i `tests/page-record.test.ts`. Valgene for toppbildet ligger i `src/utils/heroLayout.ts`, og står i redigeringen i feltet «Toppbildet: størrelse, tittel og flere bilder» i `PageEditModal.tsx`.

### «Hva skjer»: valg, oppsett og bilder fra modulen (20. oktober 2026)

Bestilt av produkteier etter en gjennomgang av hvordan andre nettsideverktøy redigerer slike moduler. Med: trinn 1 uten trykk i forhåndsvisningen, og trinn 2 uten bildeform.

| Del | Hva som er levert |
|---|---|
| **Arrangementene som vises nå** | Under «Rediger presentasjon» står arrangementene modulen viser, med lite bilde, dato og hva de mangler («Mangler bilde», «Mangler tekst»). «Bilde og tekst» åpner arrangementets eget skjema der man står, og det lagres på arrangementet, ikke på siden (`WhatsOnEventsEditor.tsx`) |
| **Antall** | 3, 4, 6 eller 8. Uten valg 4, som før |
| **Hvilke arrangementer** | Alle offentlige (som før), bare gudstjenester, bare fremhevede, eller én gruppe. Grupper uten offentlige arrangementer framover står ikke i listen, og en gruppe som ikke er valgt, viser ingenting (`src/utils/whatsOn.ts`) |
| **Oppsett** | Rutenett (som før), liste med bildet ved siden av, karusell som kan blas (piler på PC, sveip på mobil), eller ett stort kort og resten små |
| **Vis på kortet** | Ingressen, klokkeslettet og stedet kan tas bort hver for seg |

Valgene lagres i modulen på siden, som tittel og bakgrunn, og vises i forhåndsvisningen etter «Bruk endringer». En side lagret før ser ut som før. Ikke med ennå: å trykke på et kort i forhåndsvisningen, bildeform (hele plakaten), bevegelse og standardbilde.

### Kalender i planleggingen (20. oktober 2026)

Bestilt av produkteier etter en sammenligning med EventMaster: en kalender for admin, med filterknapper, der arrangementer åpnes, men ikke flyttes.

| Del | Hva som er levert |
|---|---|
| **Navnet** | «Arrangementer» i menyen under Planlegging heter nå **Kalender**, og det gjør overskriften også (før «Gudstjenester & Møter»). Hver hendelse heter fortsatt et arrangement. «Arrangementer på nettsiden» heter som før |
| **Visninger** | Måned, Uke, Kort og Tabell på PC. På mobil står Måned og Kort (fra 28. oktober, se «Kalender på mobil» nedenfor). Valget huskes i nettleseren |
| **Måned** | På PC: mandag til søndag, piler, «I dag». Tre arrangementer per dag, så «+N til», som åpner uken. Liten skrift (10–11 px) |
| **Uke** | Hele uken på skjermen: sju kolonner på PC, uten å rulle sidelengs. Ukenummer som i norske kalendre. Uke finnes ikke på mobil |
| **Trykk** | Et arrangement åpnes (Bemanning). En ledig plass på en dag åpner skjemaet for nytt arrangement med datoen fylt inn. Arrangementer kan ikke dras til en annen dag |
| **Filterknapper** | Alle, Gudstjenester, Husgrupper, Tjenestegrupper og Andre, felles for alle visningene. Flere kan være på samtidig. Hvert arrangement står under nøyaktig én: en gudstjeneste er en gudstjeneste uansett gruppe; husgruppenes samlinger er Husgrupper; et teams egne samlinger (gruppesamling eller kun intern) er Tjenestegrupper; alt annet, som bønnemøter, ungdomsmøter og lederskapets møter, er Andre (`calendarKindOf` i `src/utils/adminCalendar.ts`). Ingen egne tagger |
| **Merker** | Fargen følger knappen. Kun interne er svakere med kant, avlyste er streket over, og en rød prikk viser at frivillige mangler |

### Backlog 21. oktober: historikk, bildelager, modulvalg med en gang, trykk i forhåndsvisningen, bilde fra malen og bevegelse

Bestilt av produkteier fra backloggen i «Menighetsplan CMS – vurdering og backlog» (punkt 1, 2, 6, 7, 11 og 16).

| Del | Hva som er levert |
|---|---|
| **Historikk** | Når en side eller en nyhet lagres med en endring, tas versjonen før vare på. De 30 siste per side står under **Historikk** i redigeringen, med dato og tittel. **Gjenopprett** legger versjonen inn i redigeringen; den lagres først ved Lagre (`src/utils/contentVersions.ts`, `services/contentVersions.ts`, `VersionHistoryDialog.tsx`). Versjonene ligger i `cms_settings`, merket `contentVersion`: reglene som er publisert, tillater det, så ingenting må limes inn. Bare administratorer skriver dem, og bare de i registeret kan lese dem |
| **Bildelager** | Logoen (også den lyse) lastes opp til bildelageret som den er, så en PNG beholder gjennomsiktig bakgrunn. Toppbildet i nyhetsbrevet gjøres mindre og lastes opp dit. **Bilder lagret inne i sidene** under Mediebibliotek finner bilder som er lagret som tekst i sider, nyheter, taler, stab og innstillingene, og **Flytt til bildelageret** laster hvert opp én gang og setter adressen inn (`src/utils/storedImages.ts`, `StoredImagesCard.tsx`). Personbilder flyttes ikke, se kjente mangler |
| **Modulvalg med en gang** | En endring i feltene til en modul vises i forhåndsvisningen et halvt sekund etter siste tastetrykk, uten «Bruk endringer». Feltene blir stående åpne |
| **Trykk i forhåndsvisningen** | I forhåndsvisningen ved siden av redigeringen har hver seksjon en stiplet ramme under musen. Et trykk åpner seksjonen i redigeringen og ruller feltene dens øverst i kolonnen; toppbildet åpner feltene for toppbildet. Et trykk på et arrangementskort i «Hva skjer» åpner også arrangementets Bilde og tekst. Lenkene i seksjonene følges ikke i forhåndsvisningen; menyen øverst leder fortsatt mellom sidene (`PreviewSelectBridge.tsx`, meldingen `preview:select`) |
| **Bilde fra malen** | Under «Arrangementer på nettsiden» kan et arrangement uten bilde, laget fra en mal med bilde, få malens bilde: **Bruk malens bilde** på raden, eller **Gi dem bildet fra malen** for alle. «Hva skjer» har et **Standardbilde** for arrangementer uten eget bilde (`templateImageFor`). Malens bilde skrives på arrangementet, fordi en besøkende ikke kan lese malene |
| **Bevegelse** | «Hva skjer» har valget **Bevegelse når kortene kommer til syne**: Ton inn (som før), Gli inn fra siden, Zoom inn eller Ingen bevegelse (`revealClassOf`). Den som har bedt om mindre bevegelse, ser kortene stille |

### Backlog 21. oktober, del 2: advarsel om ulagrede endringer og tekstfelt med knapper

Bestilt av produkteier fra samme backlog (punkt 4 og 5).

| Del | Hva som er levert |
|---|---|
| **Advarsel om ulagrede endringer** | Nyheter og Taler har nå samme spørsmål som Sider (**Lagre**, **Forkast endringene**, **Bli her**) før redigeringen lukkes eller en annen artikkel eller tale åpnes. Et redigeringsvindu med endringer som ikke er lagret, meldes til studioet (`useReportUnsaved` i `src/hooks/useUnsavedChanges.ts`): sidemenyen viser **Ikke lagret** i stedet for tallet ved fanen, **Gå til Min Side** og **Logg ut** spør først, og nettleseren spør selv før fanen lukkes eller lastes på nytt. Bytte av fane i admin mister ingenting, for fanene blir liggende i bakgrunnen |
| **Tekstfelt med knapper** | Teksten i en tekstblokk vises formatert, med knappene Overskrift, Underoverskrift, Fet, Kursiv, Punktliste, Nummerert liste og Lenke. I bilde med tekst, infoboks og kort er det bare Fet, Kursiv og Lenke, fordi nettsiden bare leser det der (`RichTextField.tsx`, Tiptap 3.31.4, lastet først når en tekst redigeres). Det som lagres, er de samme tegnene som før (`src/utils/richText.ts`), så nettsiden, eldre sider og historikken er uendret. En tekst med tegn feltet ikke har knapper for (sitat, :::-blokker), vises som vanlig tekst med en melding; **Vis som tekst** viser tegnene for den som vil skrive dem selv. En test sender alle tekstene i demosidene gjennom feltet og sjekker at nettsiden ser lik ut |

### Hjelp i admin gått gjennom, og varsel for nyheter uten siste dag (21. oktober)

| Del | Hva som er levert |
|---|---|
| **Hjelp** | Hjelp er skrevet om etter bruksanvisningen: én artikkel per oppgave, med menysti, én setning om hva den er til, høyst seks korte steg, skjermbilde, «Godt å vite» og «Pass på», og «Se også». 31 artikler i Kom i gang, Nettside (Sider & Innhold med ni artikler), Planlegging og Innsikt og moduler (`src/pages/admin/help/articles.ts`). Knapper skrives `**slik**` og vises i fet skrift. Søkefelt øverst; **Hjelp** åpner artikkelen for fanen man kom fra (`helpArticleIdForTab`), og delen man er i, står først. Artikler om tilleggsmoduler vises bare når modulen er på. 27 nye skjermbilder fra demoen i `public/help/`, uten demo-stripen og uten knapper som bare finnes i demoen. `tests/help-articles.test.ts` sjekker at hver fane har en artikkel, at bildene finnes, og at hver knapp hjelpen nevner, finnes i appen |
| **Varsel for nyheter uten siste dag** (backlog 17) | Lagres en publisert nyhet uten «Vises til og med» og uten arrangement, spør admin «Når skal nyheten gå ut?», og foreslår den siste datoen tittel, ingress eller tekst nevner (`suggestedLastDay` i `src/utils/news.ts`, `NewsEndDateDialog.tsx`). Valg: vis til og med datoen, Velg dato, eller Lagre uten siste dag. Merket for nyheter som allerede står uten siste dag, er ikke laget |
| **Rettet i redigeringen** | **Ferdig** på en blokk uten endringer lar blokken være, så siden ikke merkes «Ikke lagret». En tekstblokk som endres, beholder ankeret sitt (`<!-- cms-anchor: -->`), så lenker til seksjonen virker videre |

### Backlog etter kartlegging av proffe verktøy, og nettredaktør (21.–22. oktober)

Bestilt av produkteier. Backloggen og kartleggingen (WordPress, Squarespace, Wix, Webflow, Ghost, Planning Center) står i «CMS-forbedringer – backlog etter kartlegging». 14 av 15 punkter er bygget; gjenbrukbare blokker (14) venter på et valg.

| Del | Hva som er levert |
|---|---|
| **Små forbedringer** | Ctrl+S lagrer side, nyhet og tale, bare i fanen som er åpen (`useSaveShortcut`). Kopier en side (kladd utenfor menyen, `pageCopyOf`) og en blokk (uten anker). Tegnteller for SEO-beskrivelsen (`seoLength.ts`). Bildeform «Hele bildet (for plakater med tekst)» i Hva skjer og på nyhetskortene (`imageFit`). Tekstfeltet med knapper i nyhetsteksten. Merke på nyheter som har stått 14 dager uten siste dag (`daysStandingLong`). «Ny frist» i Årshjul har luft; delebildet på Forsiden i demodataene pekte på et Unsplash-bilde som er borte |
| **Autolagring** | Det som skrives i en side, tas vare på i nettleseren til det er lagret (`useDraftBackup`, `localStorage`). Åpnes siden igjen med et ulagret utkast, tilbys **Hent tilbake utkastet** eller **Forkast utkastet** |
| **Sjekk nettsiden** | Kort på Oversikt under Nettside: sider uten beskrivelse, bilder uten tekst for skjermleser, lenker til sider som ikke finnes, nyheter som har stått lenge, og arrangementer de neste åtte ukene uten bilde eller tekst, hver med fanen som retter det (`siteCheck.ts`) |
| **Fokuspunkt** | Trykk på det viktigste i toppbildet eller bildet til et arrangement, så blir det stående synlig når bildet beskjæres (`heroFocus`, `imageFocus`, `focusPoint.ts`, `FocusPointPicker`) |
| **Forhåndsvisning av nyhet** | **Forhåndsvis** i redigeringen av en nyhet viser artikkelen som på nettsiden, på PC eller mobil, før den lagres |
| **Historikk** | Hver versjon sier hva som er annerledes enn nå, for eksempel «tittel, teksten (12 ord flere)» (`versionChanges`) |
| **«/» i tekstfeltet** | «/» på en tom linje gir en meny for overskrift, underoverskrift og lister |
| **Tekstblokken direkte** | Et trykk på tittelen eller teksten i en blokk åpner den. Teksten vises i forhåndsvisningen av seg selv; «Bruk endringer» er borte for tekstblokker |
| **Nettredaktør** | Fjerde brukernivå, valgt under Tilgang på personkortet (`globalRole: "nettredaktor"`, i `logins` som `nettredaktor`). Ser bare Nettside-delen av admin (`webEditor.ts`): ikke Lederskap & Stab, Planlegging, e-post, moduler eller database, og Hjelp bare for Nettside. Får det et medlem får av data, aldri hele registeret. På arrangementer et eget skjema for bilde og tekst (`GatheringWebsiteDialog`). Reglene (`firestore.rules`, `storage.rules`): skriver sider, nyheter, taler, mediebiblioteket, innstillingene og historikken; på arrangementer bare bilde, tekst, lenke og synlighet. Prøvd med regeltester mot emulatoren. I demoen er Kristine Vik nettredaktør, med egen dør. **Reglene må publiseres av produkteier før rollen virker hos en menighet** |

### Denne uka, papirkurv og enklere toppbilde (23. november 2026)

Bestilt av produkteier etter fjerde runde med monday.com som målestokk.

| Del | Hva som er levert |
|---|---|
| **Oversikt «Denne uka på nettsiden»** | Øverst på Oversikt under Nettside (`weekOnWebsite.ts`, `WeekOnWebsiteCard.tsx`): «Mangler før søndag» (offentlige arrangementer resten av uka, med «Bilde og tekst»), «Publiseres» og «Går ut» (nyheter denne uka), og «Sist endret» (sider og nyheter, med hvem). De fire tallene står som en liten linje nederst. På mobil (under `md`) ligger kortet bak en bjelle øverst ved menyknappen, med antallet som mangler før søndag; den åpner «Denne uka» i et eget panel (`WeekBell.tsx`), og menyen på Oversikt står som før |
| **Papirkurv** | Sider (med undersider), nyheter og taler som slettes, tas vare på i 30 dager og kan hentes tilbake under Nettside → Papirkurv (`trash.ts`). Kopien lagres i `cms_settings` som en `contentVersion` med `deleted: true`, samme sted som historikken, så reglene trengte ingen endring. Historikken og beskjæringen av gamle versjoner tar ikke med det som ligger i papirkurven. Feiler kopien, slettes ingenting |
| **Toppbildet** | Bilder (opptil tre som små ruter), overskrift og høyde på datamaskin står først; resten (meny, slør, utsnitt, zoom, skrift, ingress, knapper, beskrivelse for skjermleser) ligger under «Flere valg». Bare skjermbildet er endret |

### Nyheter med status, søk i taler og «Endret … av …» (23. november 2026)

Bestilt av produkteier etter tredje runde med monday.com som målestokk.

| Del | Hva som er levert |
|---|---|
| **Aktuelt & Nyheter** | En tabell med miniatyrbilde, kategori, status og «Sist endret» (`newsStatus.ts`). Status: Kladd, Planlagt (publiseringsdato fram i tid), Går ut (siste dag innen 14 dager), Gått ut og Publisert. Knapper øverst: Alle, Publisert, Kladd, Planlagt og Går snart ut |
| **Taler & Prekener** | Søk i tittel, taler og bibeltekst (uten hensyn til store bokstaver og aksenter), og valg for serie, taler og år (`sermonFilter.ts`). Tabell med nyeste først |
| **«Endret … av …»** | Sider og nyheter lagrer `updatedAt` og `updatedBy` når de lagres i admin (`lastEdited.ts`). `updatedBy` er personens id i registeret, aldri navnet, fordi sider og nyheter kan leses av alle; navnet slås opp i admin. Sidestruktur viser «Endret 22. nov. kl. 14:05 av …» på hovedfaner og kort på underfaner. Det som ble lagret før, viser bare tidspunkt (sider) eller publiseringsdato (nyheter). Reglene er ikke endret |

### Nettsiden på mobil uten toppbilde (23. november 2026)

Bestilt av produkteier: på mobil tok toppbildet og bildet på det fremhevede kortet nesten hele skjermen. Under bredden for nettbrett (`sm`, 640 px) vises ikke det store toppbildet; overskriften står i en tynn hvit linje under menyen, med knappene små under. Menyen er da alltid den vanlige hvite linjen, også der den ellers ligger over bildet. Kortet «Neste gudstjeneste» får et lavere bilde, og dato, tid og sted på én linje rett under tittelen; den grå boksen med det samme skjules på mobil. Fra nettbrett og opp er nettsiden uendret (sjekket piksel for piksel på PC).

### Test av e-postutsendingen (24. november 2026)

Bestilt av produkteier: administrator må kunne se at utsendingen virker. Under knappene på «Send e-post» står boksen «Test e-postutsendingen»: én valgfri adresse (fylt ut med ens egen), og «Send testen». Prøven har teksten på siden, eller en fast prøvetekst når den er tom (`testDraftFor` i `src/utils/emailTest.ts`), og går ikke til noen andre. Svaret står i boksen: sendt, eller hvorfor ikke (`testStopMessage`). Testen føres i loggen som «Test til én adresse»; adressen lagres ikke. Serveren tar imot `to` bare ved en test og bare fra en administrator. Demoen sender ikke, så selve sendingen prøves hos en menighet. Neste trinn, et «Til»-felt med forslag fra kartoteket, er planlagt med skisse, ikke bygget.

### Semesterplan som knapp i e-posten (24. november 2026)

På «Send e-post» kan knappen i e-posten føre til en semesterplan. Velg «Semesterplan» under «Knappen fører til», og velg planen under «Hvilken plan». Knappen heter «Planlegg semesteret» og åpner planen. Den ferdige teksten «Semesterplanen er åpen: til de frivillige» velger knappen av seg selv. Bare planer som ikke er lukket, kan velges. Serveren sjekker at planen finnes før noe sendes, også ved prøven. Ingenting er sluppet til en menighet ennå.

### Innloggingslenke i e-posten (24. november 2026)

Bestilt av produkteier: den som får e-posten, skal kunne komme inn med knappen, uten Google og uten e-post med innloggingslenke. På «Send e-post» krysser administrator av **«Logg mottakerne rett inn med knappen»**, under «Knappen fører til». Hver mottaker får da sin egen knapp. Den åpner `/lenke`, logger personen inn og fører videre til siden knappen viser, for eksempel `/minside/semesterplan/<id>`. Lenken virker i 14 dager. Den står etter `#` i adressen, så den ikke havner i serverloggen.

Administratorer og nettredaktører, og de som deler e-postadresse med andre, får vanlig knapp. Nyhetsbrev og e-post uten knapp får aldri en innloggingslenke. Prøven «Send prøve til meg» følger valget. Demoen har ingen innloggingslenker.

Administrator gjør dette én gang for hver menighet:

1. I Firebase: Prosjektinnstillinger → Tjenestekontoer → «Generer ny privat nøkkel». Det lastes ned en JSON-fil.
2. Lim hele innholdet i filen inn i Vercel som `FIREBASE_SERVICE_ACCOUNT` for installasjonen, og publiser på nytt.

Byttes nøkkelen, blir alle lenker som er sendt, ugyldige. Det er med vilje: nøkkelen er det som signerer lenkene. Databasereglene er ikke endret.

### Forfall, Gudstjenester-fanen og tre prikker (24. november 2026)

Meldt av produkteier etter at en frivillig i Lillesand sto med flere forfall på samme oppgave, og prøvd av ham på localhost før innsending.

| Del | Hva som er levert |
|---|---|
| **Bare siste status teller** | En person har én tildeling per oppgave. Tar man en oppgave igjen etter forfall, oppdateres den samme tildelingen i stedet for at det lages en ny. Der det fra før ligger flere kopier, viser appen bare den nyeste (`currentAssignments` i `staffing.ts`). Fjernes personen fra oppgaven, fjernes alle kopiene. Databasereglene er ikke endret |
| **Gudstjenester-fanen** | Kortene foldes ut og sammen med ˅. Den nærmeste gudstjenesten står åpen, de andre er foldet, og «Du» står på kortet der du har en oppgave. «Kjøreplan» vises når du har en oppgave den dagen eller leder en gruppe som har det; «Planlegg» for leder, nestleder og administrator (`worshipServiceActions` i `worshipPlan.ts`). Tilbakeknappen i kjøreplanen går dit den ble åpnet fra: Gudstjenester eller Kalender (`runSheetBack.ts`) |
| **Tre vertikale prikker** | Betyr «mer» overalt: planleggingen fra kjøreplanen og knappene «Flere valg». Glidebryterne står bare der det er innstillinger |

### Infoskjerm, trinn 1 (23. november 2026)

Bestilt av produkteier: en egen skjerm i vestibylen med det som skjer i menigheten. Adressen `/skjerm` åpnes i nettleseren på en TV i fullskjerm. Den har ingen meny og ingen lenker, og følger fargene som er valgt i «Tema & Designsystem». Øverst står logoen (eller forbokstaven) og navnet, klokka og dagens dato. Under står tre kolonner: **I dag** (et stort kort med dagens gudstjeneste, ellers det første som ikke er avlyst, og resten av dagen under), **Denne uka** (de neste seks dagene, høyst fem) og **Kommende** (høyst fire, fremhevede først, med farget kant). Bare arrangementer åpne for alle vises, aldri interne eller gruppesamlinger. Et avlyst arrangement står overstreket med «AVLYST». Et arrangement som starter ved midnatt (heldags eller over flere dager), vises uten klokkeslett. Nederst står Vipps-nummeret når det er fylt inn, og adressen. Listene følger databasen med en gang, klokka oppdateres hvert halve minutt, og siden lastes på nytt hver sjette time så en skjerm som står i uker, får nye versjoner. Skjermen trenger ingen innlogging og telles ikke som besøk på nettsiden. Utvalget regnes ut i `src/utils/infoScreen.ts`. Planen videre står i kapittel 14.

### Oversikt, status og ett sted per felt (23. november 2026)

Bestilt av produkteier etter en vurdering av CMS-et med monday.com som målestokk: alle skal se hva som må gjøres, og hvor.

| Del | Hva som er levert |
|---|---|
| **Arrangementer på nettsiden** | En tabell sortert etter dato og gruppert per måned (`eventsOnWebsite.ts`). Knapper øverst med antall: Kommende (valgt), Mangler bilde og tekst, Offentlig, Kun intern, Fremhevet og Tidligere. Det som er over, står bare under Tidligere. Synligheten velges i merket under «På nettsiden»; knappene Fremhev, Offentlig og Kun intern på hver rad er tatt bort |
| **Sjekk nettsiden** | Arrangementer i samme serie som mangler bilde eller tekst, står som én linje med antall og datoer. «Bilde og tekst på alle» åpner skjemaet for den første, med valget «Bruk samme bilde og tekst på de andre kommende i serien» (bare nettsidefeltene lagres). Hver linje har «Ikke nå», som huskes i nettleseren til den som trykket (`menighetsplan:sjekk-ikke-naa`), ikke i databasen |
| **Nettside-innstillinger** | Overskriften og ingressen på forsiden er tatt ut her. De endres på selve forsiden, og knappen «Åpne Forsiden i Sider & Innhold» åpner den i redigeringen. Verdiene i innstillingene ligger igjen som reserve, og vises som forslag i feltene på forsiden når den mangler egen tekst. «Plattformnavn» heter «Navnet på appen» |

**Rettet og sluppet til Lillesand 21. oktober 2026** (`stabil` = `6c42820`, bare denne rettingen oppå `6f9bc98`): knappen «Populer testdata (32 personer)» og boksen «Fyll inn testdata nå» er fjernet fra Lederskap & Stab, der de sto også i en menighets app i drift. Henvisningen til et simulert halvår i analysebordet vises bare i demo. `tests/no-testdata-in-production.test.tsx` passer på at de ikke kommer tilbake.

**Sluppet til menighetene 21. oktober 2026** (`stabil` flyttet fram til `6f9bc98` etter beskjed fra produkteier): menylinjen i Sider, forsiden trinn 1 og 2, Lagre som holder siden åpen, menyene som står fast, advarselen om endringer som ikke er lagret, forhåndsvisningen som viser toppen av seksjonen, «Hva skjer» med valg, kalenderen i planleggingen, fargene i lys admin og navnet på tekstblokker. Databasereglene var ikke endret, så ingenting måtte limes inn hos Lillesand.

### Semesterplan, demo og standardroller (26.–27. oktober 2026)

Bestilt av produkteier. Ligger på grenen `semesterplan`, ikke på `main`, og er ikke sluppet. Hvordan semesterplanen virker, står i 11.5.

| Del | Hva som er levert |
|---|---|
| **Semesterplan** | Admin frigir et semester, og de frivillige går gjennom kortene på Min side (11.5) |
| **Norske dato- og tidsfelt** | Skjemaet for semesterplanen viser og tar imot `dd.mm.åååå` og `tt:mm`, også i en nettleser på engelsk |
| **Legge fra seg en oppgave** | Et trykk på «Du står på …» i semesterplanen gjør oppgaven ledig igjen, uten forfall (6.2) |
| **Gudstjenester i demoen** | Alle gudstjenestene i demoen fra og med «10. januar» (slik datoene står i dag) er laget fra gudstjenestemalen, annenhver søndag til juni, med hele programmet. De håndskrevne gudstjenestene med ett eller to programpunkter er tatt bort (`src/data/demoServices.ts`) |
| **Semesterplan i demoen** | Eksempelmenigheten har en åpen semesterplan, «2027», som nullstillingen legger inn (`demoSemesterPlanDocument`). Den flyttes med resten av datoene, så den er alltid åpen |
| **Standardroller** | De 12 rollene fra menighetens ark, med instruksene: Baking, Barnekirke, Bilde, Forbønn, Kjøkken, Lovsang, Lyd, Møteleder, Møtevert, Pynting, Rigging og Taler. Oppvask, Markedsføring og Koordinator mannsgruppe er tatt ut. Rollene som er igjen, beholder id-ene (`DEFAULT_VOLUNTEER_ROLE_IDS`), så ingenting som er lagret hos en menighet, peker feil |
| **Møteledere og talere** | Ny tjenestegruppe i demoen, som Møteleder og Taler hører til. Andreas Lind står som bekreftet møteleder på første gudstjeneste i semesterplanen, så kjøreplanen kan prøves som møteleder. Administrator Kari Nordmann er med i Møteledere og talere, Rigging og Bønnetjeneste & forbønn |

### Lyst admin, startside på mobil og ny Bemanning (28. oktober 2026)

Bestilt av produkteier. Ligger på grenen `semesterplan`, ikke på `main`, og er ikke sluppet.

| Del | Hva som er levert |
|---|---|
| **Lyst som standard** | Admin åpnes i lys stil, til personen selv har valgt mørk. Valget huskes i nettleseren |
| **Startside på mobil** | Oversikten under `md` viser neste gudstjeneste, valget mellom Planlegging og Nettside, menyen som rader og de kommende arrangementene under (kapittel 2) |
| **Ny Bemanning, steg 1** | Rolig utseende: ett kort per team med tellere, roller med grått band, personer som rader, «Fyll plassen» i stedet for røde «Må ordnes»-kort, «N sa nei» og filteret «Vis bare det som må ordnes». Samme regler som før (kapittel 6), og kapittel 11.2 beskriver visningen |
| **Forrige og neste gudstjeneste** | Pilene ved datoen på samlingssiden går til forrige og neste i rekken samlingen hører til (kapittel 11.2), og datoen åpner en liste over dem. Levert |
| **Teamkortet fra Bemanning** | Ikonet ved et team med en gruppe åpner gruppekortet i en popup over Bemanning, med aktiviteter, gruppechat og deltakere. Lukkes popupen, står man der man var, med teamene foldet eller åpne som før. En leder ser ikonet bare på egne team. Kapittel 11.2 beskriver visningen |
| **Program og bemanning på ett ark** | Fra `xl` står programmet til venstre for teamene i Bemanning: tid, tittel, og hvem som har sagt ja eller hvor mange som er ledige (forfall i rødt med ikon). Et trykk på en post åpner og merker rollen. Programmet og teamene kan foldes, og «Fold ut alle» og «Fold sammen alle» gjelder alle teamene. En rolle uten programtid står med «Utenfor programmet». Kapittel 11.2 beskriver visningen |
| **Møteleder og taler øverst** | Under tittel, tid, sted og tema står «Møteleder: …» og «Taler: …» med dem som har sagt ja, eller «ledig» med varselikon der ingen har sagt ja. Kapittel 11.2 |
| **Notater på samlingen** | En rad under linja med Møteleder og Taler, som kan åpnes og skrives i av administrator. Lagres per samling i `cms_settings`, ikke på samlingen. Ingen endringer i reglene. Kapittel 11.2 |
| **Utskrift** | «Skriv ut» gir tittel, tid, sted, tema, Møteleder og Taler, notatet og fanen. Verktøy, faner og sidepanel står ikke på papiret. Kapittel 11.2 |
| **E-post til alle som er med** | Administrator sender e-post til alle med en åpen tildeling på arrangementet, til en egen mottakerliste som ikke er et nyhetsbrev. Kapittel 11.2 |
| **Melding til teamene** | Administrator sender én melding til hvert team på arrangementet, i teamets gruppechat. Kapittel 11.2 |
| **Menyen kan foldes** | Fra `md` kan admins sidemeny foldes til ikoner med ‹‹ / ››, på alle faner (kapittel 2.3). Standard er foldet under `xl` (1280 px), og et trykk huskes i nettleseren |
| **Kalender på mobil** | Under 768 px står bare Måned og Kort, og Kommende og Tidligere er borte: mobil viser alltid det som kommer. Måneden er kompakt, så den får plass i 375 px uten å rulle sidelengs: sju kolonner, datoen i en trykkflate på 44 px, og opptil tre prikker i filterfarvene for dagens arrangementer, med «N arrangementer» for skjermleser. Ingen tekst om arrangementene i rutene, og ingen «+N til». Et trykk på en dag velger den (`aria-pressed`) og lister arrangementene under kalenderen med tid, tittel og sted; en rad åpner arrangementet på Bemanning. Valgt dag er i dag hvis den har arrangementer, ellers neste dag med arrangementer i måneden (`defaultMonthDay` i `src/utils/adminCalendar.ts`). Et lagret valg av Uke vises som Måned på mobil. Kortet, på mobil og PC: dato og sted på første linje, og «Tema: …» og «Taler: …» på en egen linje under, bare når det finnes noe. Taler er de som har sagt ja til oppgaven «Taler» (`speakerNamesOf` i `src/utils/gatherings.ts`). Tester i `tests/gathering-calendar-phone.test.tsx`, `tests/admin-calendar.test.tsx` og `tests/gathering-speakers.test.ts` |

---


### Hjelp for høsten: Nytt i høst, Flater og veiledningen på Min side (2. november 2026)

Bestilt av produkteier. Ikke sluppet.

| Del | Hva som er levert |
|---|---|
| **Hjelp i admin** | Artiklene er gått gjennom mot koden og dagens skjermer. **Kom i gang**: admin er lys som standard, menyen kan brettes sammen, startsiden på mobil, og Min side og Vår nettside kan slås av. **Nytt i høst** (før «Nytt i oktober») dekker Nettside og Planlegging. Ny artikkel **Flater i løsningen** under Innsikt og moduler, med bildet `hjelp-flater.png`. Det er nå 35 artikler |
| **Rettet etter koden** | Knappenavn og trinn som ikke stemte: Kirkens kalender (Opprett nye hendelser automatisk ved oppdatering, og at Start import på nytt også sletter oppgaver og tildelinger), Grupper (kategori), Oppgaver (Fullfør tildeling og Send forespørsel), Lederskap & Stab (samtykket under Offentlig profil på nettsiden), E-post (Send til), Oversikt (hurtighandlingene), Kalender (Bemanning og Program) og Roller (programmet endres for arrangementet) |
| **Veiledningen på Min side** | Åtte punkter, to nye: semesterplanen tar en oppgave tilbake uten forfall, og Møteleder og Gudstjenesteleder endrer programmet fra oppgaven sin. `VolunteerHelp.tsx` |
| **Dokumentasjonen** | `docs/BrukerveilProdDoc.md` er erstattet med en henvisning til artiklene i appen og til denne filen. Ingen lenker til den i koden eller her |

---

## 13. Kjente mangler

*Givertjeneste: gaver, import, oversikt og budsjett finnes ikke ennå (kapittel 14).*

Sortert etter hvor mye de betyr for en menighet som skal ta løsningen i bruk.

| # | Mangel | Løses i |
|:---:|:---|:---|
| 1 | Koden gir ikke lenger hele personregisteret til en frivillig. Reglene som er publisert hos første menighet, gjør det fortsatt, til `firestore.rules` limes inn og publiseres på nytt. Frivillige skal ikke inviteres før det, og før en administrator har åpnet appen én gang så katalog og navn på tildelingene er skrevet. Svar på en tildeling kan i koden bare endres av den det gjelder, av ansvarlig leder og av administrator. Det gjelder først når reglene publiseres. En besøkende kan legge til i besøkstallene med hvilke tall som helst | Kapittel 14 |
| 2 | Kladder til nyheter, taler og stab leveres til alle nettlesere. Kladder til sider leveres bare til dem som står i registeret. I demoen leveres hele registeret til alle, som før | Fase 1 |
| 3 | To personer som deler e-postadresse, kan ikke logge inn før adressen står på bare én av dem. Første administrator må legges inn med et skript | Trinn 7 for skriptet |
| 4 | Forsidens tekster og menighetens navn står delvis i koden | Fase 2 |
| 5 | Personbilder og bilder i gruppechatten lagres som tekst i dokumentet. Sidenes bilder, logoen og nyhetsbrevets toppbilde ligger i bildelageret (21. oktober 2026) | Fase 2 |
| 6 | To kilder for stab og lederskap, den ene uten samtykke | Fase 2 |
| 7 | Programmet i kjøreplanen kan ikke redigeres | Fase 3 |
| 8 | Ingen varsling: forespørsler og forfall når ingen uten at de åpner appen | Fase 3 |
| 9 | Modulvalg lagres bare i én nettleser | Fase 3 |
| 10 | En besøkende kan ikke melde interesse for en gruppe i løsningen | Fase 3 |
| 11 | En ny deltaker ser hele meldingshistorikken | Fase 3 |
| 12 | Valg, ikke en mangel: forfallsgrunn lagres ikke. Opplysningen kan være privat, og tas muntlig | — |
| 13 | Firebase-klienten lastes på første nettsidebesøk (~1,3 MB JavaScript utover CSS). Admin og Min side er skilt ut, men Firestore er felles datakilde for alle flater | Fase 4 |
| 14 | Tjenesteroller, oppmøtetall, maler og besøkstall ligger fortsatt i `cms_settings`, merket med `recordType`, slik de ble lagt da reglene i drift avviste nye samlinger. De lukkede reglene kjenner merkene | Fase 1 |
| 15 | Med de lukkede reglene kan en besøkende bare legge til i dagens besøkstall, ikke slette. Reglene kan ikke se om det som legges til, er ett besøk eller tusen | Fase 1 |
| 16 | Moduler kan slås av og på av hvem som helst med adgang til admin, og det finnes ikke noe skille mellom hva en menighet har fått tilgang til og hva den har slått på. Kalender og Meldinger husker valget bare i nettleseren | Fase 1 |
| 17 | Noen faste tekster passer ikke alle menigheter: standardtekstene i innholdsmodulene (søndagsskole, kirkekaffe, husfellesskap annenhver uke), de tre infoboksene på forsiden, og setningen om skattefradrag i bunnen av nettsiden. Demodataene (eksempelmenigheten) kan fortsatt legges inn fra Database i enhver installasjon | Fase 2, og trinn 2 for demodataene |
| 18 | På Menighetsplattform er bare menyen og fanene i admin tilpasset. Min side, arrangementssiden, oversikten og gruppene på nettsiden viser fortsatt alt | Trinn 3c |
| 19 | Hos en menighet kan nivået ikke settes: alle har Menighetsplan | Trinn 4 |
| 20 | Demoens nattlige nullstilling startes av GitHub, som slår av tidsplanen når repoet har stått urørt i 60 dager. Demoens database er på Firebase sin gratisplan, som har et tak på lesinger per døgn. Blir demoen mye besøkt, svarer den ikke før neste døgn | Trinn 8 |
| 21 | Hos en ekte menighet i demoen har planleggeren nesten ingen oppgaver: bemanningen i eksempelet hører til eksempelmenighetens gudstjenester | Ikke planlagt |
| 22 | Settene i demoen er laget av menighetenes åpne nettsider, og vises i en demo alle kan endre. Bildene av de ansatte er tatt ut, men navnene deres står, og andre bilder på nettsidene kan vise personer. Eieren slår en menighet på i lista når den har sagt ja. En menighet som er av, kan fortsatt åpnes av den som har lenken | Produkteier |
| 23 | Eierkoden til demoen beskytter skjermen, ikke databasen. Demoens database har åpne regler | Ikke planlagt |
| 24 | Der løsningen er i drift, finnes ikke det personlige kalenderabonnementet og ikke JSON-API-et i kapittel 9. Knappene og lenkene som pekte dit, er tatt bort. Det personlige abonnementet trenger en tjeneste med egen nøkkel til databasen | Ikke planlagt |

---

## 14. Veien videre

### Klar for flere menigheter *(avtalt 7. oktober 2026, rekkefølgen endret 8. oktober, pågår)*

Menighetsplan skal selges til 10–20 menigheter. Hver menighet får sin egen installasjon av denne appen: sin egen database og sin egen adresse. Salgssiden menighetsplan.no, med presentasjon, priser, påmelding og senere kundeportal, bygges for seg og hører ikke hjemme i dette repoet. Det gjør heller ikke betaling.

Avtalen mellom salgssiden og appen:

* **Tilgang.** Nivå og moduler står i dokumentet `/system/entitlements` i menighetens database. Bare leverandøren kan skrive det. Appen leser det.
* **Innstillinger.** Appen finner databasen sin fra `VITE_FIREBASE_*` og `VITE_TENANT_ID`.
* **Eierskap.** Databasereglene, oppsettet av en ny menighet og utrullingen av regler eies av appen, fordi det er appen som kjenner dataene.

Trinnene tas i rekkefølge. Et trinn er ferdig når det er prøvd, testene er grønne og det er sendt inn.

**Demoen først (bestemt 8. oktober 2026).** Den første planen hadde lukkede databaseregler som trinn 3 og demoen som trinn 7. Rekkefølgen er snudd. Demoen er det en menighet ser før den bestiller, og salgssiden skal sende «Se demo» til den ekte appen i stedet for å vise en etterligning av den. Demoen har bare eksempeldata, så den kan stå med åpne regler. Ingen menighet legger inn ekte personer før trinn 4 er levert.

| Trinn | Hva | Status |
|:---|:---|:---|
| 1 | **Nøytral og flyttbar app.** Databasen leses fra installasjonens innstillinger. Ingenting om én menighet står i koden | **Levert 7. oktober** (kapittel 12) |
| 2 | **Innlogging og roller:** administrator, gruppeleder og frivillig. Testbryteren fjernes, og admin legges bak innlogging | **Levert 7. oktober** (kapittel 10.1 og 12) |
| 3 | **Demoen** på demo.menighetsplan.no, i delene under | Pågår |
| 4 | **Lukkede databaseregler og tilgang per menighet.** Regler for appens egne data. Nettsiden slutter å laste personregisteret. Appen leser `/system/entitlements`, siden Moduler viser «ikke inkludert», «av» og «på», og reglene sperrer det menigheten ikke har | **Reglene og appens del er skrevet og prøvd lokalt 12. oktober** (kapittel 12). Ikke publisert. Tilgang per menighet er ikke bygget |
| 5 | **Første ekte menighet**, satt opp for hånd | |
| 6 | **Prøveperiode** for en menighet som vil prøve før den bestiller | |
| 7 | **Oppsett av ny menighet:** skript og sjekkliste for database, regler, tilgang, første administrator, startinnhold og adresse. Bygges bare hvis oppsett for hånd blir for tungt med 10–20 menigheter | |
| 8 | **Drift:** utrulling av regler til alle, sikkerhetskopi, eksport og sletting ved opphør | |

**Trinn 3, demoen, del for del.** Hver del prøves og sendes inn for seg.

| Del | Hva | Status |
|:---|:---|:---|
| 3a | **Demo-installasjonen og nivåvelgeren.** En installasjon kan settes opp som demo. Da står en stripe øverst med velgeren mellom Menighetsplattform og Menighetsplan, og menyen i admin følger valget | **Levert 8. oktober** (kapittel 1.3, 1.4 og 12) |
| 3b | **Vei inn uten innlogging** i demoen, som administrator, gruppeleder og frivillig. Det som tømmer databasen, er ikke med i demoen | **Levert 9. oktober** (kapittel 1.4 og 12) |
| 3c | **Nivåskillet i resten av appen:** Min side, arrangementssiden, oversikten og gruppene på nettsiden | **Utsatt 14. oktober** til en menighet vil ha bare nettside. Nivåvelgeren er tatt ut av demostripen til da |
| 3d | **Demodata som lever:** datoene regnes fra i dag, og demomenigheten får navn og innhold | **Levert 9. oktober** (kapittel 1.4 og 12) |
| 3e | **Demoen legges ut** med egen database, og nullstilles hver natt. Krever et eget Firebase-prosjekt, som produkteier oppretter | **Levert 9. oktober:** lagt ut på demo.menighetsplan.no med egen database, som er fylt, og med «Velg menighet». Eierkoden til «Demo-oppsett» er lagt inn. Gjenstår å se: den første nullstillingen som går av seg selv, natt til 10. oktober (kapittel 1.4) |

**Slik er demoen bestemt**

* **To nivåer, ikke tre valg.** Menighetsplan inneholder alt i Menighetsplattform. Tilleggsmodulene er ikke med i demoen, unntatt Givertjeneste (kapittel 2.7).
* **Velgeren finnes bare i demoen**, og valget ligger i nettleseren til den som ser på. Hos en menighet bestemmer leverandøren nivået (trinn 4), og ingen velger det i nettleseren.
* **Én felles demodatabase**, i sitt eget Firebase-prosjekt. Et nei til en oppgave på telefonen synes da på lederens skjerm med en gang. Databasen nullstilles hver natt, og det som tømmer den, er stengt.
* **Den besøkende kan se en ekte menighets nettside** (bestemt 9. oktober 2026). Demoen har eksempelmenigheten og én kopi for hver menighet det er laget sett av. Valget er den besøkendes eget, og står øverst i stripen. Alle kopiene ligger i den ene demodatabasen, under hver sine samlinger. Eieren av demoen bestemmer hvilke menigheter som står i lista, og slår en menighet på når den har sagt ja. Bilder av de ansatte vises ikke.
* **Åpne regler i demoen, lukkede hos menighetene.** De to blandes aldri: demoen har sin egen database.
* **Stripen øverst** har velgeren, en linje som sier at dette er en demo, lenke til påmelding og lenke tilbake til salgssiden.
* **Demomenigheten heter Fjordvik menighet** og er oppdiktet (bestemt 9. oktober 2026). En demo som alle kan endre, skal ikke bære navnet til en ekte menighet. Navn og innhold bestemmes i appen, og salgssiden følger.
* **Enkel Min side** på Menighetsplattform er det salgssiden beskriver: neste i menigheten, kommende samlinger og lenker.
* **Menighetsplattform tilbys etter invitasjon.** Det er gratis for menigheten, men oppsett og drift koster leverandøren per menighet.

Trinn 2 og 4 er det samme som fase 1 under. Fase 2–4 fortsetter som før når trinnene er på plass.

### Givertjeneste *(plan godkjent 26. november 2026, pågår)*

Planen står i `docs/menighetsplan-givertjeneste-mvp-v1.md`. Hver leveranse planlegges, prøves og godkjennes før neste. Ingen ekte gaveopplysninger før personvernet i planens kapittel 3.5 er avklart.

| Leveranse | Hva | Status |
|:---:|:---|:---|
| 1 | **Grunnmur og tilgang:** bryter under Moduler, gaveformål, tilgang per person, databaseregler for givere, avtaler og gaver, regeltester på GitHub | **Bygget 26. november**, sluppet til Lillesand 1. desember (av til modulen slås på) |
| 2a | Givere, giverkort og faste avtaler | **Bygget 26. november**, sluppet til Lillesand 1. desember (av til modulen slås på) |
| 2b | Manuell gaveregistrering, innbetalinger, retting og historikk | |
| 3 | Innbetalinger: CSV-import og -eksport | |
| 4 | Oversikt og gavebudsjett | |

### Utleie *(plan 3. desember 2026, leveranse 1 bygget)*

Planen står i `docs/menighetsplan-utleie-mvp-v1.md`. Hver leveranse planlegges, prøves og godkjennes før neste.

| Leveranse | Hva | Status |
|:---:|:---|:---|
| 1 | **Grunnmur:** tillegget «Utleie» under Moduler (på begge nivå, og med i demoen), menypunkt og en side som forklarer hva som kommer, tre samlinger (`rentalObjects`, `rentalTenants`, `rentalBookings`) med regler der bare administrator leser og skriver, og regeltester | **Bygget, ikke sluppet.** Reglene er ikke publisert hos noen menighet, og regeltestene er ikke kjørt |
| 2 | Utleieobjekt og leietakere | |
| 3 | Bookinger og kalender | |
| 4 | Pris og betaling | |

### Infoskjerm i vestibylen *(avtalt 23. november 2026, pågår)*

En egen skjerm i vestibylen som henter innholdet fra nettsiden og planleggingen, med sin egen redigering i admin («Infoskjerm», adskilt fra Nettside). Lyst tema med menighetens farger. Bestemt sammen med planen: administratorer og webredaktører redigerer, interne ting vises aldri, ingen lyd eller video, én runde først, og skjermen blir et tillegg under Moduler. Hvert trinn vises produkteier før det sendes inn.

| Trinn | Hva | Status |
|:---|:---|:---|
| 1 | **Skjermsiden** `/skjerm` med I dag, Denne uka og Kommende, som oppdaterer seg selv | **Bygget 23. november**, ikke sendt inn |
| 2 | **Runden:** sidene skifter av seg selv, med nyheter (én om gangen, med QR-kode), neste gudstjeneste og siste tale | |
| 3 | **«Infoskjerm» i admin** som tillegg: sider av og på, rekkefølge, sekunder per side, ta bort en nyhet bare fra skjermen, forhåndsvisning | |
| 4 | **Egne lysbilder:** Velkommen, kunngjøring og bilde, med sluttdato | |
| 5 | **Reglene:** skjermens oppsett i `cms_settings` må kunne leses uten innlogging og lagres av webredaktør. Limes inn hos Lillesand av produkteier | |
| 6 | **Flere skjermer**, svart skjerm om natta og «sist sett» i admin | Kan vente |

### Arrangement, maler og serier *(avtalt 12. oktober 2026, pågår)*

Bestilt av produkteier etter en gjennomgang av skjemaet for arrangementer i eRedaktør og av malene og seriene i en tidligere egen løsning. Et arrangement finnes ett sted. Planleggeren eier fakta (tittel, tid, sted, avlyst), og CMS-et eier presentasjonen (bilde, ingress, tekst). Hver del prøves og sendes inn for seg.

| Del | Hva | Status |
|:---|:---|:---|
| A1 | **Ett skjema i planleggeren.** Det raske skjemaet står, og «Flere valg» åpner det store, på en stor flate. Det samme skjemaet brukes ved redigering | **Levert 12. oktober** (kapittel 12). Fra 20. oktober åpner «+» det store skjemaet, og det raske er tatt bort |
| A2 | **Bilde og tekst på arrangementet.** Feltene ligger i arrangementets eget skjema, i delen «På nettsiden»: bilde med bildetekst, ingress, lang tekst og lenke med knappetekst. «Forside-overstyring» i CMS-et er blitt «Arrangementer på nettsiden»: en oversikt som viser hva hvert arrangement mangler, og som åpner det samme skjemaet på delen om nettsiden | **Levert 12. oktober** (kapittel 12) |
| A3 | **Nettsiden.** Bilde og ingress på kortene i «Neste gudstjeneste», «Hva skjer» og kalenderlisten. Egen side for hvert arrangement, som alle kort og kalenderen åpner. Bildet og ingressen følger med ved deling og i kalenderabonnementet. En nyhet som hører til et arrangement, har en faktaboks med tid og sted | **Levert 12. oktober** (kapittel 12) |
| A4 | **«Lag neste arrangement»** kopierer også bilde, tekst og kjøreplan. I dag kopieres oppgavene, men ikke kjøreplanen | |
| B | **Maler.** En mal har fakta, bilde og tekst, program med rolle på hvert punkt, og oppgavene som skal bemannes. Programmet står som minutter fra start, så det følger arrangementets egen starttid. «Lag mal» på et arrangement, «Start fra en mal» i skjemaet, og siden «Maler» med standardmalen for gudstjeneste | **Levert 12. oktober** (kapittel 12) |
| C | **Serier.** Fra skjemaet eller fra en mal: frekvens og siste dato, foreslått fram til sommeren. Dagene vises før noe opprettes, enkeltdager kan tas ut, og det sies fra der det alt ligger et arrangement. Hvert arrangement i serien er et vanlig arrangement, merket som del av serien. Resten av en serie kan slettes fra ett av arrangementene | **Levert 12. oktober** (kapittel 12) |

**Slik er det bestemt**

* **Prøveutgavene er byttet ut** (12. oktober). «Start fra en mal» og «Gjenta som serie» sto først i skjemaet som prøveutgaver, etter ønske fra produkteier. De er nå ekte: malene er menighetens egne, og en serie oppretter alle arrangementene.
* **Et arrangement fra en mal er et vanlig arrangement.** En endring i malen gjelder arrangementene som lages etterpå, og ingenting som alt står i kalenderen.
* **Én oppgave per rolle.** En rolle som har flere punkter i programmet, er én oppgave på arrangementet. En vakt som ikke står i programmet, eller en rolle som trenger flere enn én, legges til i malen.
* **Siste dato foreslås fram til sommeren:** 30. juni som kommer. En serie har høyst 60 arrangementer.
* **Resten av en serie kan slettes**, fra og med ett av arrangementene. Et arrangement noen er spurt om eller har svart på, blir stående.
* **Ett skjema, to innganger** (produkteier, 12. oktober). Bilde og tekst fylles ut i arrangementets skjema, ikke i et eget skjema i CMS-et. Planleggeren og CMS-et åpner det samme skjemaet. Da er feltene like på begge nivå, og en mal kan senere bære dem.
* **Fast person i en mal er ikke bygget.** Malen sier hvilke roller som trengs. Hvem som har dem, settes på hvert arrangement, og går da gjennom forespørsel og svar som ellers. *Planlagt:* en fast person i malen, som blir forespurt på hvert arrangement.
* **Ingenting er påkrevd.** Malens bilde er standardbildet, og et arrangement uten mal og uten bilde vises uten.
* **«Én gang i måneden»** er samme ukedag i samme uke i måneden. En måned uten en slik dag står over.
* **Nivåene.** Skjema, bilde, tekst, maler og serier gjelder begge nivå. Bemanning og kjøreplan i en mal hører til Menighetsplan. På Menighetsplattform velges ingen ansvarlig gruppe: arrangementet går til gruppen som holder kalenderen.
* **Ikke med her:** redigering av kjøreplanen med varighet og dra og slipp (fase 3).

### Første menighet i drift, og slipp av versjoner *(12. oktober 2026)*

**Lillesand Misjonskirke** er satt opp som første menighet, på lillesandmisjonskirke.menighetsplan.no: eget Firebase-prosjekt (`menighetsplan-lillesand`), eget Vercel-prosjekt, lukkede regler publisert, innlogging med Google og e-postlenke, og driftsmodus «Produksjon». Innholdet er nettsiden fra lillesandmisjonskirke.no, personregisteret, tjenestegruppene, husgruppene, malen for gudstjeneste og gudstjenestene fram til sommeren 2027 med oppgaver, og bemanningen fram til jul fra menighetens eget ark.

**En menighet får bare stabile versjoner.** Demoen følger grenen `main` og bygges ved hver innsending. En menighets installasjon følger grenen `stabil` (Vercel: Settings → Environments → Production → Branch Tracking). En slipp er å flytte `stabil` fram til `main`, og det er produkteier som gjør det:

```
git fetch origin
git push origin origin/main:stabil
```

* **Hvem kan slippe:** regelsettet «Bare eier slipper til stabil» (Settings → Rules → Rulesets) sperrer skriving til `stabil`, bortsett fra dem på bypass-listen: administrator og alle med rollen Write (kollegaen). De slipper med `git fetch origin`, `git merge origin/main` og `git push origin stabil`, uten godkjenning. Ingen sjekk kjøres automatisk, så typesjekk og tester (`npm run lint`, `npm test`) kjøres først. Sier `git diff origin/stabil origin/main -- firestore.rules` at reglene er endret, må de limes inn hos menigheten. En GitHub-arbeidsflyt som slipper med ett trykk ble prøvd og tatt bort: `GITHUB_TOKEN` kan ikke settes på bypass-listen i et personlig repo.
* Ingenting utvikles på `stabil`. Retningen er alltid fra `main` til `stabil`.
* Før en slipp prøves det nye i demoen, og det sies fra om databasereglene er endret. Reglene følger ikke med koden: `firestore.rules` må limes inn i hver menighets Firebase-prosjekt (Firestore → Rules → Publish).
* Reglene som er publisert hos Lillesand, er fra 12. oktober kl. 19 og mangler tillegget som lar en frivillig lagre `calendarFeedToken` på seg selv. De må publiseres på nytt før det personlige kalenderabonnementet virker der.
* Filer med personopplysninger (registeret, bemanningen) ligger utenfor repoet og skal aldri inn i det.

**Sluppet til Lillesand 23. november 2026** (`stabil` = `b87db87`, `main` `337f7d2` slått sammen inn etter beskjed fra produkteier): ledige oppgaver gruppert etter dato, Min side på PC og nettbrett (trinn 1–7), oppgavebordet for medlemskap med søknader fra Min side og protokoll-logg, Gi en gave med Vipps 524887, enklere ord i side-redigeringen, bilde på nyheter, linjen «Oversikt» med bryteren «Vis i menyen», og Sider & Innhold som alltid åpner Sidestruktur med «››» for Seksjoner. **Databasereglene er endret** (medlemskap: `isMembershipClerk`, `membershipApplications`, `membershipClerkTasks`, og `membershipLog` på egen person). `firestore.rules` må limes inn i Lillesands Firebase før medlemskapsdelen virker der. Alt som virket før, virker uten de nye reglene.

**Sluppet til Lillesand 23. november 2026, andre gang** (`stabil` = `90921cd`, `main` `a2554f3` slått sammen inn etter beskjed fra produkteier): Arrangementer på nettsiden som tabell etter dato med filter, Sjekk nettsiden med serier og «Ikke nå», overskriften og ingressen på forsiden bare på selve forsiden («Navnet på appen» i innstillingene), og nettsiden på mobil uten toppbilde. Databasereglene er ikke endret.

**Sluppet til Lillesand 23. november 2026, tredje gang** (`stabil` = `721577e`, `main` `6277719` slått sammen inn etter beskjed fra produkteier): Aktuelt & Nyheter med status og filter, søk og filter i talearkivet, «Endret … av …» på sider og nyheter, «Denne uka på nettsiden» på Oversikt (på mobil bak en bjelle ved menyknappen), papirkurv i 30 dager for sider, nyheter og taler, og toppbildet med færre valg. Databasereglene er ikke endret.

**Sluppet til Lillesand 24. november 2026, andre gang** (`stabil` = `3501a6b`, `main` `5ca5556` slått sammen inn etter beskjed fra produkteier): «Semesterplan» som valg under «Knappen fører til» i Send e-post, med knappen «Planlegg semesteret» og den ferdige teksten «Semesterplanen er åpen: til de frivillige», og kalenderen på Min side med filtrene Alle, Gudstjenester og Mine grupper. Databasereglene er ikke endret.

**Sluppet til Lillesand 24. november 2026, innloggingslenken** (`stabil` = `ce3d96d`, `main` `0f2d905` slått sammen inn etter beskjed fra produkteier): haken «Logg mottakerne rett inn med knappen» i Send e-post. Databasereglene er ikke endret. Virker først når `FIREBASE_SERVICE_ACCOUNT` er lagt inn hos Vercel for Lillesand; ikke prøvd mot Google ennå.

**Sluppet til Lillesand 24. november 2026, husgruppene** (`stabil` = `a70964b`, `main` `d492814` slått sammen inn etter beskjed fra produkteier): husgruppemøtene i admin → Kalender under Husgrupper, Endre på gruppesiden i admin, og «Vis for gruppa» i stedet for «Send innkalling». Databasereglene er ikke endret.

**Sluppet til Lillesand 24. november 2026, Innlogging-oversikten** (`stabil` = `c4b99ee`, `main` `5d9dd6c` slått sammen inn etter beskjed fra produkteier): ny fane Innlogging i admin, bare for administratorer, med hvem som har logget inn, hvem som aldri har det, hvem som kom inn med en adresse som ikke står i registeret, og hvem som ikke kan logge inn (mangler e-post eller deler adresse). Kontoene hentes ferskt fra Firebase med `FIREBASE_SERVICE_ACCOUNT` (`/api/kontoer`) og lagres ikke. Databasereglene er ikke endret. Samme dag ble Lillesand-prosjektet flyttet til Blaze, fordi Spark bare tillater 5 innloggings-e-poster per døgn.

**Sluppet til Lillesand 24. november 2026, Innlogging videre** (`stabil` = `a0d977e`, `main` `a4fb903` slått sammen inn etter beskjed fra produkteier): «Ble stoppet – feil e-post?» med når de prøvde første og siste gang, periodevalg (siste 7 dager, siste 30 dager, alt), og «Innlogginger per dag»: innlogginger (Google, e-postlenke, lenke fra e-post) og åpninger av Min side (høyst én gang per nettleser per dag) telt som summer per dag uten navn, i de samme dagsdokumentene som nettsidebesøkene. Tellingen starter ved dette slippet. Databasereglene er ikke endret.

**Sluppet til Lillesand 24. november 2026, trinn C** (`stabil` = `629e395` og `1206e3b`, `main` `72e1c9c` og `6fb7a18` slått sammen inn etter beskjed fra produkteier, prøvd og bekreftet av produkteier samme dag): innloggings-e-posten («Send meg en lenke») lages med tjenestenøkkelen og sendes av menigheten gjennom Resend (`/api/innloggingsepost`), med egen norsk tekst. En adresse som ikke står i registeret får e-posten «Vi fant ikke adressen din». Forespørslene logges i `loginRequests` (90 dager, bare administrator leser) og vises i Innlogging som «Ba om lenke, men har ikke logget inn» og «Ba om lenke med en adresse som ikke er i registeret». Sperre: 3 per adresse per time og 300 per døgn. Uten tjenestenøkkel eller Resend, eller når registeret ikke kan leses, sender Firebase som før. I tillegg et valgfritt felt i «Flater i løsningen» for hvor «Tilbake til nettsiden» på innloggingssiden går. **Databasereglene er endret** (`loginRequests`): `firestore.rules` må limes inn i Lillesands Firebase før de nye listene vises; e-posten virker uten.

**Sluppet til Lillesand 24. november 2026, flere e-postadresser** (`stabil` = `7ebe0cb`, `main` `18ea0bb` slått sammen inn etter beskjed fra produkteier): «Andre e-postadresser» på personen i admin, hver med «Få kopi» (av som standard: får det samme som hovedadressen fra Send e-post og nyhetsbrevet) og «Logge inn» (på som standard). En adresse på to personer kan ingen av dem logge inn med. Innloggingslenken lages for adressen den sendes til. Avmelding fra nyhetsbrevet gjelder alle personens adresser. Gruppeledernes adresseliste viser bare hovedadressen. I Innlogging → «Ble stoppet – feil e-post?» legger «Legg til på person …» adressen til som innloggingsadresse. Send e-post teller personer og adresser hver for seg. Databasereglene er ikke endret.

**Sluppet til Lillesand 24. november 2026, Oppgaver** (`stabil` = `e077448`, `main` `355e027` slått sammen inn etter beskjed fra produkteier): fanen Medlemskap heter Oppgaver, og oppgavene merkes med hvem sin hatt de hører til («Protokollansvarlig»; administrator kan gjøre alt). Ny oppgave «Innlogging: ukjent e-postadresse» lages av serveren når noen ber om innloggingslenke med en ukjent adresse eller blir stoppet etter innlogging (`/api/innloggingsproblem`), én åpen per adresse, med «Legg til på person …» og «Ikke en av oss». Tall ved Oppgaver i menyen, linje på Oversikt, og e-postvarsel til den som er protokollansvarlig (ellers administratorene), høyst én i timen, også ved ny søknad om medlemskap (`/api/oppgavevarsel`). Protokollansvarlig uten administratorrolle kan ikke legge til adresser; den som skal gjøre alt, får begge. Databasereglene er ikke endret. Prøvd og bekreftet av produkteier samme kveld: oppgaven og varsel-e-posten kom.

**Sluppet til Lillesand 24. november 2026, «Til nettsiden»** (`stabil` = `10662f3`, `main` `e3a019f` slått sammen inn etter beskjed fra produkteier): lenken «Til nettsiden» på siden for innloggingslenken og på avmeldingssiden for nyhetsbrevet følger samme regel som innloggingssiden: adressen for «Tilbake til nettsiden», ellers den andre nettsiden når den er valgt, ellers nettsiden her. Databasereglene er ikke endret.

**Sluppet til Lillesand 24. november 2026, varighet for innloggingslenken** (`stabil` = `b2f2beb`, `main` `9e12230` slått sammen inn etter beskjed fra produkteier): i Send e-post velges hvor lenge innloggingslenken virker: 14 dager, 30 dager eller til og med en dato, høyst 120 dager (serveren sjekker). E-posten sier hvilken dag. Valget huskes i nettleseren. Lenker som alt er sendt, beholder 14 dager. Databasereglene er ikke endret.

**Sluppet til Lillesand 24. november 2026, ny Send e-post** (`stabil` = `f0292b4`, `main` `88658b7` slått sammen inn etter beskjed fra produkteier): siden er lagt om etter Outlook-mønster: Ny e-post, Sendte, Nyhetsbrev og Innstillinger til venstre; «Til» med brikker der grupper, faste valg og personer kan blandes (sendes som valgte personer, én e-post per person); «Mal ▾»; «Knapp ▾» med knappens mål, semesterplan, innloggingslenke og varighet; én «Send prøve» med adressefelt; «Forhåndsvis». Retter feilen der valgt varighet for innloggingslenken bare ble brukt i prøver (ekte utsendinger fikk 14 dager), og at en prøve av nyhetsbrevet manglet avmeldingslenke. Serveren og databasereglene er ikke endret. Del 2 (Lister) gjenstår.

**Sluppet til Lillesand 24. november 2026, filtre og e-postlister** (`stabil` = `3011b4a`, `main` `49234bf` slått sammen inn etter beskjed fra produkteier): Personer har filtrene Rolle (leder, nestleder, deltaker), Gruppetype og Gruppe; rolle og gruppetype gjelder samme gruppe. Fra et utvalg: «Send e-post til utvalget» og «Lagre som liste» (oppdateres av seg selv: listen husker filteret; eller fast utvalg: listen husker personene). Listene vises i Send e-post under Lister og som forslag i Til. **Databasereglene er endret** (`emailLists`, bare administrator): listene kan ikke lagres før `firestore.rules` er limt inn i Lillesands Firebase. Produkteier publiserte reglene samme kveld.

**Sluppet til Lillesand 24. november 2026, møter fra gruppekortet**: gruppekortet i admin har «+ Planlegg møter» under «Konkrete samlinger for gruppen», som åpner samme planleggingsvindu som gruppelederne har under «Mine grupper» på Min side (dato, klokkeslett, gjentakelse, siste dato, dagene, vert, sted). Nyttig når Grupper-modulen er av på Min side. Databasereglene er ikke endret.

**Sluppet til Lillesand 24. november 2026, «Møter» på gruppekortet** (etter beskjed fra produkteier, uten forhåndsvisning på localhost): fast møtetid og de planlagte møtene står i én seksjon, «Møter». Fast møtetid vises som én linje med Endre og brukes som forslag i «Planlegg møter». Databasereglene er ikke endret.

**Sluppet til Lillesand 24. november 2026, bekreftelse på siden**: Send e-post spør «Vil du sende?» inne på siden (Send/Avbryt) i stedet for i nettleserens boks, som nettleseren kan stoppe slik at knappen gjorde ingenting. Gjelder også gjentatt utsending, send til de som gjenstår, sletting av lister, banner og avmeldte. Knappen sier alltid fra når noe stopper den. Databasereglene er ikke endret.

**Sluppet til Lillesand 24. november 2026, spør om oppmøte**: hver gruppe har i Møter på gruppekortet i admin valget «Spør deltakerne om de kommer»: «Nei, aldri», eller 2, 3, 7 eller 14 dager før. Standard er 7 dager. Kortet på Min side heter «Kommer du?» (før «Innkalling») og vises bare innenfor gruppens antall dager, for neste møte. Databasereglene er ikke endret.

**Sluppet til Lillesand 24. november 2026, tomt Til**: «Til» i Send e-post starter tomt og foreslår bare egne lister, grupper og personer (de ferdige valgene «Ledere og nestledere i tjenestegruppene» og «Alle i tjenestegruppene» er fjernet fra forslagene etter ønske fra produkteier). «Mal» endrer ikke mottakerne. «Vis hvem som får e-posten» under Til viser navn og adresse, og hvem som mangler e-post. Gruppekortets lagreknapp viser «Lagret». Databasereglene er ikke endret.

**Sluppet til Lillesand 25. november 2026, bekreftelse og sletting**: nettleserens bekreftelsesboks (window.confirm), som nettleseren kan stoppe slik at knapper ser døde ut, er byttet ut med én felles bekreftelse inne på siden overalt i appen. «Slett arrangementet» ligger nederst i Rediger på arrangementet, med advarsel om hva som slettes (program og oppgaver), at det ikke kan angres, og at bare dette arrangementet i en serie slettes; samme advarsel i Kalender-listen. Databasereglene er ikke endret.

**Sluppet til Lillesand 25. november 2026, kalenderimporten** (`stabil` = `ce42255`, `main` `3d080a8`): «Fra kirkens kalender» har fanene Venter, Lagt inn, Endret og Avvist og slettet. «Koble» og «Koble alle forslag» knytter Google-hendelser til arrangementer laget for hånd samme dag (bare Google-ID-en settes; program, oppgaver og bemanning røres ikke). Endringer fra Google skrives aldri av seg selv: «Oppdater» (bare feltene som er ulike), «La være» (huskes til Google endrer seg igjen), «Avlys her også». Sletting av et importert arrangement huskes under Avvist og slettet. Merket «Fra kirkens kalender» på koblede arrangementer. Databasereglene er ikke endret.

**Sluppet til Lillesand 25. november 2026, delte roller** (`stabil` = `a74ca23`, `main` `1c590bb`): Flere team kan dele en rolle (to lovsangsteam). På gruppekortet i admin: «Del rollen» eller «Flytt hit». Nye oppgaver med en delt rolle blir «Ikke fordelt»; gruppelederen tar dem med «Vi tar denne» og gir dem tilbake med «Gi fra oss». Medlemmer i begge teamene ser ufordelte oppgaver. I samme slipp: personkortet i admin med faner, og «Roller i gruppen» på gruppekortet og på Min side. Databasereglene er endret: en leder eller et medlem av et av teamene kan bare sette team på en ufordelt oppgave. Reglene (`firestore.rules 2026-11-25 (delte roller).txt`) må publiseres; før det blir «Vi tar denne» avvist for ledere.

**Sluppet til Lillesand 25. november 2026, bemanningen** (`stabil` = `026f887`, `main` `07f0b6f`): Oppgaver som ikke er knyttet til programmet (Lyd, Rigging), står uten tekst der klokkeslettet ellers står; «Utenfor programmet» er tatt bort.

**Sluppet til Lillesand 25. november 2026, veiledning for gruppeledere**: egen side på Min side, `/minside/veiledning-gruppeledere`, med rollen, ansvaret for å bemanne semesteret (tjenestegruppene og oppgavene), innlogging, slik spør du om en oppgave, statusene, semesterplanen, forfall og en sjekkliste for samtalen. Lenke fra Mine grupper og fra hjelpen (?) for dem som leder eller er nestleder i en gruppe. Databasereglene er ikke endret.

**Sluppet til Lillesand 30. november 2026, enklere arbeidsvisning for gruppeledere** (produkteier: «slipp endringen til Lmk.menighetsplan.no»): bare denne endringen er lagt på `stabil`. Givertjenesten og valget av menypunkter i admin ligger på `main` og er ikke sluppet. Databasereglene er ikke endret.

**Sluppet til Lillesand 30. november 2026, Aktivitet og navneliste i Innlogging** (`stabil` = `054a9d6`, `main` `a956633`; produkteier prøvde på localhost og ba om slipp): bare denne endringen er lagt på `stabil`. Givertjenesten og valget av menypunkter er ikke med, så «Aktivitet» kan ikke skjules fra menyen hos menigheten. Databasereglene er ikke endret. Typesjekk, tester og bygg var grønne på `stabil`, og begge adressene serverte de nye skriptene etterpå. Ikke sett innlogget hos Lillesand, og «sist brukt» er ennå ikke kontrollert mot ekte data.

**Sluppet til Lillesand 1. desember 2026, resten av `main`** (`stabil` = `8166c4c`, `main` `1fd6ee9` slått sammen inn; produkteier: «slipp til lmk», og på spørsmål «Alt, også Gaver»): givertjenesten (leveranse 1 og 2a) og valget av menypunkter i admin. Givertjenesten er av til en administrator slår den på under Moduler. Databasereglene har nye blokker for givertjenesten. De er ikke publisert hos Lillesand, og trengs først når modulen skal tas i bruk (`docs/givertjeneste-oppsett.md`). Personvernsjekklisten i planens kapittel 3.5 er ikke fylt ut.

**Sluppet til Lillesand 24. november 2026** (etter beskjed fra produkteier, som prøvde endringene på localhost først): bare siste status per person og oppgave (forfall vises ikke flere ganger), Gudstjenester-fanen med ˅ og knappene Kjøreplan og Planlegg, tilbakeknappen fra kjøreplanen, tre vertikale prikker for «mer», og infoskjermen trinn 1 (`/skjerm`). Databasereglene er ikke endret.

**Sluppet til Lillesand 24. november 2026, andre gang** (etter beskjed fra produkteier): testboksen for e-postutsendingen på «Send e-post». Databasereglene er ikke endret.

**Bygget 24. november 2026, ikke sluppet** (e-post): knappen i e-posten kan føre til en semesterplan («Planlegg semesteret»), med den ferdige teksten «Semesterplanen er åpen: til de frivillige». Se «Semesterplan som knapp i e-posten» i kapittel 13.

**Bygget 24. november 2026, ikke sluppet** (innloggingslenke i e-posten): administrator kan krysse av for at knappen i e-posten logger mottakeren inn i 14 dager. Administratorer, nettredaktører og delte adresser får vanlig knapp. Krever at `FIREBASE_SERVICE_ACCOUNT` settes i Vercel først, se «Innloggingslenke i e-posten» i kapittel 13. Databasereglene er ikke endret.

**Bygget 24. november 2026, ikke sluppet** (kalenderen på Min side): filtrene er Alle, Gudstjenester og Mine grupper. «Menigheten» og «Jeg leder» er tatt ut. «Mine grupper» vises bare for den som er med i en gruppe, og en leder ser som før en rød eller gul prikk der gruppen mangler folk. Databasereglene er ikke endret.

### Brukernivåer som holder i databasen *(avtalt 12. oktober 2026; lesetilgangen er i koden, ikke publisert i databasen ennå)*

**Problemet.** Appen har tre roller (administrator, gruppeleder, frivillig). De styrer skjermene. Lesingen av registeret var den samme for alle som var logget inn. Produkteier har bedt om tre sikre nivåer, og frivillige skal ikke inviteres inn før reglene er publisert.

**Avtalt.**

| | Frivillig | Gruppeleder og nestleder | Administrator |
|:---|:---|:---|:---|
| Egne opplysninger | Ser sine egne | Ser sine egne | Ser alt |
| Personer i egne grupper | Navn og telefon | Navn, telefon og e-post | Ser alt |
| Personer utenfor egne grupper | Ingenting | Ingenting | Ser alt |
| Fødselsdato, politiattest, fravær | Bare sin egen | Bare sin egen | Ser alt |
| Hvem som står på oppgavene på et arrangement | Bare navnet | Bare navnet | Ser alt |
| Legge folk i gruppen | Nei | Foreslår navn, administrator godkjenner | Ja |

**Lesetilgangen er skrevet i koden** (`src/utils/groupAccess.ts`, `firestore.rules`, `useRegisterMirror`). En frivillig henter sitt eget personkort, navn og telefon for egen gruppe, og e-post bare når hun leder gruppen. Kjøreplanen bruker navnet på tildelingen. «Legg til person» fra registeret vises bare for administrator. Gruppeleder kan fortsatt fjerne en deltaker, men kan ikke ta inn noen som ikke allerede er i gruppen. Demoen leser hele registeret, fordi ingen logger inn der.

Det holder ikke før reglene er publisert. Reglene som ligger hos Lillesand i dag, avviser skriving til de nye samlingene. Speilet kan derfor ikke kjøre før de nye reglene er publisert. Rekkefølgen er:

1. Koden kommer til `main` etter godkjenning.
2. Endringen prøves i demoen.
3. Utrulling til `stabil` godkjennes.
4. De nye Firestore-reglene publiseres straks etter utrullingen.
5. Administrator åpner appen og lar speilet fullføre.
6. Speilingen kontrolleres før én konto for en frivillig brukes til sluttkontroll. Hele `persons` skal ikke komme ned i nettleseren.

Gruppene kan mangle på nettsiden mellom utrullingen og fullført speiling, fordi nettsiden leser de offentlige gruppekortene, og de skrives først når speilet er ferdig. Vanlige frivillige skal ikke inviteres til å teste før speilingen er kontrollert.

**Gruppeleder foreslår deltakere** er skrevet i koden (`memberProposals`, `MemberProposals.tsx`). Leder og nestleder skriver et navn. Forslaget har bare gruppe, navn, hvem som sendte det, tidspunkt og status. Administrator knytter navnet til en person i registeret eller oppretter personen, og kan fortsatt legge inn deltakere direkte. Ventende forslag vises for seg, med teksten «Venter på godkjenning», og bare for leder, nestleder og administrator. Det gjelder husgrupper og tjenestegrupper. Reglene må publiseres etter utrulling til `stabil`, i samme rekkefølge som lesetilgangen over. Før de er publisert, blir forslaget avvist.

**Svar på tildelinger** er skrevet i reglene. Den som står på tildelingen, svarer for seg selv. Leder, nestleder og administrator kan endre og fjerne bemanningen de har ansvar for. En frivillig kan ikke slette en tildeling, og kan ikke avlyse en oppgave. Oppmøte leses av en selv, av dem som er med i gruppen arrangementet hører til, og av administrator. Forfallsgrunn lagres ikke. Reglene må publiseres etter utrulling til `stabil`, sammen med lesetilgangen og forslagene om deltakere. Inntil speilet har kjørt, kan en gammel grunn fortsatt ligge på tildelingen.

Administrator er det samme som den som skal se registeret. En redaktør som endrer nettsiden uten å se registeret, er ikke bygget.

**Kan ikke vises i demoen**, fordi ingen logger inn der. Reglene prøves lokalt (`npm run test:rules`), og med en konto til hos første menighet før adressen sendes ut.

### Min side, forenklet *(bestemt av produkteier 13. oktober 2026, bygget 14. oktober 2026)*

**Status: bygget.** Alt under er gjort, og kapittel 3 er oppdatert. Se «Min side, forenklet» i kapittel 12 for hva som ble levert og de tre valgene som ble tatt underveis.

**Prinsipp: enkelhet først.** Min side skal vise så lite som mulig. Alt som gjentar noe, forklarer noe som kan ses, eller ikke kan trykkes på, tas bort. Dette gjelder Min side på mobil først, og det samme gjelder på stor skjerm.

**Problemet.** Produkteier åpnet fanen «Kalender» på mobil og trodde han fortsatt var på Min side. Alle tre fanene starter med det samme (overskrift, veiledning, den gule boksen), og på kalenderfanen står selve kalenderen så langt ned at den ikke synes på første skjerm. Toppen er så trang at navnet kuttes («Magnar Totl…») og «Admin & CMS Studio» går ut av skjermen.

**Toppen (`Header.tsx`, `AccountMenu.tsx`)**

* Navn, rolle og «Logg ut» flyttes inn i en meny bak et rundt merke med initialene (for eksempel «MT») øverst til høyre. Menyen viser navnet, rollen og «Logg ut».
* Da får menighetens navn og flatene (Min side / Gruppeleder / Admin & CMS Studio) plass uten å kuttes.

**Overskriften (`MyPage.tsx`)**

* Overskriften er navnet på fanen som er valgt: «Mine oppgaver», «Mine grupper» eller «Kalender». Ikke «Min side» på alle tre.
* Linjen «Oversikt for …» tas bort. Navnet står allerede i toppen.
* «7 grupper» tas bort. Gruppene står under «Mine grupper».
* Veiledningen «Slik bruker du Min side» (`VolunteerHelp.tsx`) er ikke lenger en boks. Den blir et lite «?»-ikon ved overskriften. Et trykk åpner veiledningen i et vindu som lukkes med kryss, med «Lukk» eller ved å trykke utenfor. Teksten er den samme som i dag.

**Fanen «Mine oppgaver»**

* Den gule handlingsboksen står bare her, ikke på «Mine grupper» eller «Kalender». Dette erstatter det som står i `MyPageTabs.tsx` om at boksen står over alle fanene.
* Boksen sier bare «Ta oppgave (68)». Overskriften «Dette trenger din handling», det runde merket med tallet og forklaringsteksten tas bort. Antallet står i parentes. Et trykk åpner det samme som «Se og håndter» gjør i dag.
* Ett tall: merket med antall på «Mine oppgaver» i menylinjen nederst (i dag 7) tas bort. To ulike tall for samme fane forvirrer, og oppgavene står i lista på fanen.

**Fanen «Kalender»**

* «Min kalender» med filtrene Alle / Menigheten / Mine grupper er det første under overskriften.
* «Neste i menigheten» og «Neste for deg» tas bort. Kalenderen viser det samme, og avsnittet «Mulig funksjon: Min kalender» i kapittel 3 sier at kalenderen erstatter dem.
* Rammen «Min kalender» med egen overskrift trengs ikke når overskriften på siden er «Kalender». Filtrene og hendelsene står rett på siden.

**Kortene**

* Kategorien over tittelen («Gudstjeneste & Storsamling» over «Gudstjeneste») vises ikke når tittelen sier det samme.

**Overalt**

* Det siste kortet på en fane skal kunne scrolles helt fram over menylinjen nederst.

**Innloggingen når e-postadressen ikke finnes i registeret (`SignInPage.tsx`, `notInRegister`)**

* I dag står det «Du er logget inn som …, men står ikke i personregisteret til …». Det skal ikke stå at man er logget inn når man ikke kommer inn.
* I stedet står det kort: «Vi fant deg ikke. Send en e-post til post@lillesandmisjonskirke.no og be om hjelp til å logge inn.» Adressen er en lenke (`mailto:`), gjerne med emnet «Hjelp til å logge inn» ferdig utfylt.
* Adressen hentes fra menighetens innstillinger (`settings.email`, den samme som står i bunnen av nettsiden), aldri fra koden. Hos Lillesand Misjonskirke skal den være post@lillesandmisjonskirke.no. Mangler adressen i innstillingene, står det «Ta kontakt med menigheten og be om hjelp til å logge inn».
* Under står én knapp: «Prøv en annen e-postadresse», som logger ut kontoen og viser innloggingen på nytt.
* Det samme gjelder når flere personer har samme adresse (`severalMatches`): samme tekst og samme knapp. Brukeren trenger ikke vite årsaken.

**Oppdater også kapittel 3.** Tabellen og avsnittet «Mulig funksjon: Min kalender» sier at kalenderen ikke er bygget, men den finnes som fane på Min side. Beskriv Min side slik den blir etter dette.

### Én Min side for medlem og leder, og moduler *(bestemt av produkteier 9. november 2026, bygget 10. november, ikke sluppet til menighetene)*

**Retningen.** Nettsiden er lik for alle. Medlemmer og gruppeledere har i tillegg én egen side, Min side, der innholdet følger rollen. En leder får ikke en egen side ved siden av: det en leder trenger, står på de samme fanene, der gruppen vises. Så mye som mulig er moduler som admin slår av og på, så løsningen kan tilpasses hver menighet. Målet er en Min side som er så enkel som mulig, og som likevel dekker det menigheten trenger. Prinsippet fra «Min side, forenklet» gjelder fortsatt.

**Hvorfor.** Lederskap gjelder én gruppe, ikke hele personen. Den som leder et husfellesskap og står på lydteamet, må i dag veksle mellom «Min side» og «Gruppeleder» for å se sitt eget. Gruppesiden (`/gruppe/:id`) er allerede felles og viser mer for leder og nestleder. Det som står igjen, er siden «Gruppeleder» (`/leder`, `LeaderPage.tsx`) og knappen til den i toppen (`Header.tsx`).

**Hva som finnes i dag**

| Flate | Innhold |
|:---|:---|
| Min side, Mine oppgaver | Semesterplan som venter, «Trenger oppmerksomhet» (forespørsler, innkallinger, ledige oppgaver, trenger vikar), egne oppgaver |
| Min side, Mine grupper | Kort per gruppe med rolle, siste melding, «Gå til grupperommet» og «Chat» |
| Min side, Kalender | Menighetens og gruppenes arrangementer med filter. Et trykk åpner kjøreplanen |
| Gruppeleder, statuslinje | «N oppgaver med forfall må fylles», eller «Alt er i rute» |
| Gruppeleder, Mine ledergrupper | Kort for gruppene en leder: neste aktivitet, bemanning, fast møteplan |
| Gruppeleder, Semesteroversikt | Gruppenes arrangementer med fargefilter (rødt, gult, grønt). Et trykk åpner planleggingen (`/leder/samling/:id`) |
| Gruppesiden | Aktiviteter, Gruppechat og Medlemmer, med mer for leder og nestleder. Husfellesskap har egen visning |

**Slik blir Min side.** Medlem og leder har de samme fanene. Det som skiller, er innholdet.

| Fane | Medlem | Leder og nestleder får i tillegg |
|:---|:---|:---|
| Oppgaver | Som i dag | Det som haster i egne grupper, i «Trenger oppmerksomhet»: «Må fylles: 2 oppgaver i Lovsang søndag». Erstatter statuslinjen |
| Grupper | Som i dag | Gruppene en leder, øverst, med bemanningsstatus og neste aktivitet. Erstatter «Mine ledergrupper» |
| Kalender | Som i dag | Fargeprikk for bemanningen på gruppenes arrangementer, og filteret «Grupper jeg leder». Et trykk åpner planleggingen. Erstatter Semesteroversikt |
| Gudstjenesteplan (ny) | Hvem som gjør hva de neste gudstjenestene, med egne oppgaver uthevet | Det samme |

Knappen «Gruppeleder» tas bort. `/leder` sender videre til `/minside?view=grupper`, og `/leder/gruppe/:id` til `/gruppe/:id`, så gamle lenker virker. Planleggingen av et arrangement blir der den er.

**Modulene på Min side**

| Modul | Hva den styrer | Av betyr |
|:---|:---|:---|
| Min side | Hele flaten (i dag `surfaces.minSide`, under Flater) | Som i dag |
| Grupper | Fanen Grupper og gruppesidene på Min side | Fanen og gruppesidene vises ikke på Min side. Gruppene finnes fortsatt i admin og på nettsiden |
| Tjeneste og bemanning | Egne oppgaver, forespørsler, ledige oppgaver og vikarbehov på Min side | Fanen Oppgaver viser bare innkallinger. Bemanningen i admin er som før |
| Gruppechat | Chatten i alle gruppene, og siste melding på kortene | Chatten er skjult. Meldingene blir liggende |
| Husfellesskap | Egen visning for husgrupper, med plan og verter | Husgrupper vises som vanlige grupper |
| Semesterplan | Gjennomgangen per semester | Min side viser ingen semesterplan, og fanen er borte fra admin. Planer og svar blir liggende |
| Gudstjenesteplan | Fanen «Gudstjenester» (trinn 7). Krever Tjeneste og bemanning | Fanen vises ikke |
| Kalender | Fanen Kalender på Min side | Fanen vises ikke. Kalenderen i admin og på nettsiden er som før |

Bryterne virker på Min side, ikke på nettsiden. Om «Grupper» av også skal ta bort «Fellesskap» på nettsiden, avgjøres senere.

* **Av betyr skjult og ikke lest, aldri slettet.** Slås modulen på igjen, er alt som før.
* **En modul kan kreve en annen.** Gudstjenesteplan krever Tjeneste og bemanning. Gruppechat og Husfellesskap krever Grupper.
* **Få store moduler.** Hver bryter dobler kombinasjonene som må prøves. Modulene deles ikke mer enn over.
* **Ett register.** Modulene står sammen med tilleggene i `src/utils/addons.ts` og på siden «Moduler». De to bryterne som bare lagres i nettleseren (kalender og meldinger, `useModuleConfig`), flyttes inn. Nivåene blir ferdige pakker av moduler. Tildeling per menighet fra leverandøren er trinn 4 i «Klar for flere menigheter», og er ikke del av dette.
* **De planlagte modulene får fortsatt ikke innhold** (beskjed 7. oktober 2026). Gruppechat finnes alt, og blir bare en bryter.

**Trinnene.** Hvert trinn prøves og slippes for seg.

| Trinn | Hva | Status |
|:---|:---|:---|
| 1 | **Modulregisteret.** Min side-modulene i registeret og på siden «Moduler», alle på som standard. Ingenting endres for menighetene | **Levert 9. november.** De to bryterne som bare ble lagret i nettleseren (kalender, meldinger), er fjernet, og `/meldinger` går til Min side. Gruppeleder følger Grupper |
| 2 | **Leder i Grupper.** Gruppene en leder, øverst, med status og neste aktivitet | **Levert 9. november.** Neste aktivitet viser bemanningen og åpner planleggingen. Avlyste arrangementer og oppgaver telles ikke |
| 3 | **Leder i Oppgaver.** Det som haster i egne grupper, inn i «Trenger oppmerksomhet» | **Levert 9. november.** Ett kort «Må fylles» per kommende samling der gruppen har forfall (noen sa ja og trakk seg), med «Finn noen» til planleggingen. En oppgave som aldri er fylt, regnes ikke: den står som ledig oppgave. De ledige oppgavene på samme samling og gruppe vises ikke i tillegg |
| 4 | **Leder i Kalender.** Fargeprikkene og filteret. Etter dette er alt fra `/leder` flyttet | **Levert 9. november.** Filteret «Jeg leder» vises bare for ledere og nestledere: gruppenes egne samlinger, og menighetens samlinger der gruppen har oppgaver. Prikkene fantes fra før, og vises nå bare med Tjeneste og bemanning på. Et trykk åpner kjøreplanen, som har «Åpne planlegging». Fargefiltrene fra Semesteroversikt er ikke tatt med |
| 5 | **Gruppeleder tas bort.** Knappen fjernes, og adressene sender videre | **Levert 9. november.** Planleggingen (`/leder/samling/:id`) står. Lenker i e-post, demoen og hjelpen går til Min side |
| 6 | **Min side i nettsidens drakt.** Logo og farger fra designet. «Logg inn» for gjester og «Min side» for innloggede i nettsidens meny (`PublicNavbar.tsx`). Hjemskjermikonet åpner `/minside` (`start_url` i `public/manifest.webmanifest`) | **Levert 10. november.** Logoen står ved navnet øverst. Temaets hovedfarge (`primary-*`) brukes på aktiv fane og «Min side»-knappen; resten av fargene er som før. Temaets avrunding gjelder også kortene på Min side. Fanene står fortsatt nederst på mobil |
| 7 | **Gudstjenesteplan.** Ny fane, som modul. Trolig med en endring i reglene, se spørsmål 2 | **Levert 10. november.** Fanen «Gudstjenester»: de seks neste åpne gudstjenestene, hver rolle med navnene på dem som har sagt ja, egne oppgaver uthevet med «Du». Et trykk åpner kjøreplanen. Modulen krever Tjeneste og bemanning. Ingen regelendring |

**Spørsmål produkteier svarer på før trinnet de gjelder**

1. ~~Skal nestleder se alt en leder ser?~~ **Lagt til grunn 9. november 2026:** ja, som i dag. Produkteier startet trinn 2 uten å si imot. *(trinn 2)*
2. ~~Gudstjenesteplanen: skal alle i registeret se hvem som gjør hva, eller bare de som har oppgaver i perioden?~~ **Avgjort 10. november 2026** (produkteier ba om at trinnet ble bygget): alle i registeret ser det samme som kjøreplanen viser alle i dag, altså bare dem som har sagt ja, på menighetens åpne gudstjenester. Da trengs ingen regelendring. Opprinnelig spørsmål: I en menighets egen installasjon leser en frivillig i dag bare navnene i egne grupper og på menighetens åpne arrangementer. Svaret avgjør om `firestore.rules` og speilet (`src/utils/mirror.ts`) må endres. *(trinn 7)*
3. ~~Ser admin bare egne grupper på Min side?~~ **Lagt til grunn 9. november 2026:** ja. Min side viste allerede bare egne grupper. *(trinn 2)*
4. ~~Er Gruppechat en egen modul, eller følger den alltid Grupper?~~ **Avgjort 9. november 2026:** begge deler. Gruppechat er en egen modul som krever Grupper. Er den på, har alle gruppene chat. Er Grupper av, er også chatten borte. *(trinn 1)*
5. ~~Beholder Min side fanene nederst, uten nettsidens meny?~~ **Avgjort 10. november 2026:** ja, som anbefalt. *(trinn 6)*

### Min side på mobil, nettbrett og PC *(bestemt av produkteier 11. november 2026, bygget samme dag, ikke sluppet til menighetene)*

**Hvorfor.** Min side er låst til en mobilkolonne på 448 punkter (`max-w-md`) på alle skjermer. På PC og nettbrett står den som en smal stripe midt på skjermen. Den samme rammen er skrevet åtte steder.

**Skjermstørrelser.** Mobil under 640 punkter (som i dag), nettbrett 640–1023, PC fra 1024.

**Trinnene.** Hvert trinn sendes inn for seg og prøves i 375, 768 og 1280 punkters bredde. Alle sju trinn er sendt inn til `main` 11. november 2026, ikke sluppet til menighetene. På PC står menyen til venstre uten å følge med når man ruller: rammen klipper innholdet, så en meny som står fast, ville blitt skjøvet ned.

| Trinn | Hva | Mobil | Nettbrett | PC |
|---|---|---|---|---|
| 1 | Felles ramme og meny: én ramme i stedet for de åtte | Som i dag, menyen nederst | Bredere kolonne, fanene øverst | Bred side med menyen i en kolonne til venstre |
| 2 | Mine grupper og Gudstjenester | Én kolonne | To kolonner med kort | Tre kolonner med kort |
| 3 | Mine oppgaver | Som i dag | Én bredere kolonne | Én kolonne, like bred som på nettbrett *(endret av produkteier 11. november 2026: ikke to kolonner)* |
| 4 | Kalender | Liste | Månedsvisning | Månedsvisning med dagens arrangementer ved siden av |
| 5 | Grupperom og kjøreplan | Som i dag | Bredere | Grupperom: aktiviteter, og chat og deltakere ved siden av. Kjøreplan: programmet, og bemanningen ved siden av |
| 6 | Vinduer og tekst | Ark nedenfra | Vindu midt på skjermen | Vindu midt på skjermen, litt større tekst |
| 7 | Hjelpen og skjermbildene | Hjelpeartiklene, skjermbildene og presentasjonene oppdateres | | |

Semesterplanen (ett kort om gangen) og siden for én oppgave forblir smale og midtstilt: én beslutning om gangen er poenget.

### Fase 1 – Trygg i drift *(trinn 2 og 4 over)*
1. Innlogging med Google-konto. Første administrator er produkteierens konto.
2. Roller: administrator, gruppeleder (avledet av gruppene) og frivillig.
3. Databaseregler etter rolle: besøkende leser bare offentlige data, og kladder leveres ikke ut.
4. Testbryteren, testverktøyet på husfellesskapssiden og demodata-knappene fjernes eller legges bak administrator.
5. Personregisteret lastes ikke på nettsiden.

### Fase 2 – CMS-et styrer hele nettsiden
1. ~~**Temaet virker:** farger, skrift, bakgrunn og avrunding fra design-fanen gjelder hele nettsiden.~~ **Levert 3. oktober.**
2. **Forsiden kan redigeres:** forsidebilde, infoboksene, fellesskaps- og gaveseksjonen. *Delvis levert 3. oktober:* menighetens navn hentes nå fra innstillingene.
3. **Bilder i egen lagring**, med bilder også i nyheter, stab og innholdsblokker.
4. ~~**Delingskort fra serveren:** tittel, beskrivelse og bilde ligger i siden slik den sendes ut.~~ **Levert 3. oktober.**
5. **Én kilde for stab og lederskap:** personregisteret med samtykke. CMS-fanen bestemmer rekkefølge, bilde og omtale.
6. **Nyheter:** arkivside. ~~Utløpsdato og kobling til samling.~~ **Levert 12. oktober.** **Taler:** kobling til person og samling.
7. **Menighetens egen profil:** logo og egen skrift.
8. Senere: visuell redigering av blokker, og historikk med angre.

### Fase 3 – Webappen ferdig
1. **Kjøreplan-editor:** program med klokkeslett, koblet til oppgaver.
2. **Varsling** ved forespørsel, påminnelse og akutt forfall. Kanal må velges (se under).
3. Modulvalg lagres for hele menigheten.
4. «Bli med»: en besøkende melder interesse for en gruppe, og lederen ser henvendelsen.
5. En ny deltaker ser meldinger fra innmeldingsdatoen.
6. ~~Forfall med grunn.~~ **Valg:** grunnen lagres ikke. Opplysningen kan være privat, og tas muntlig.
7. Kalender- og meldingsmodul med innhold. *Min kalender* på Min side er en mulig funksjon med avtalt innhold (kapittel 3), men er ikke prioritert.
8. Omsorgsvarsel når samme person settes opp ofte, og varsel før en politiattest går ut.

### Fase 4 – Ytelse og drift
1. ~~**Adminpanelet og CMS-et lastes først når de åpnes.**~~ **Levert 5. oktober.** Offentlige sider laster ikke admin, Min side eller CMS-panel. Faner i admin hentes ved behov, med forhåndshent ved hover. Ved utdatert chunk etter deploy lastes siden én gang på nytt (ruter) eller vises en «Last på nytt»-knapp (admin-faner).
2. Mindre førstebesøk på nettsiden: vurdere offentlig lesing via API, eller lazy-innlasting av deler av Firebase (Auth, Storage).
3. Avgrenset mellomlagring i den installerte appen.
4. Én felles dialogkomponent med tastaturstøtte, i stedet for at hver dialog er laget for hånd.
5. Sikkerhetskopi av databasen, feillogg, og Firebase-prosjektet eid av menighetens egen konto.

### Løpende – kodekvalitet
Hver endring typesjekkes, testes og bygges før den regnes som ferdig. Regler flyttes til rene funksjoner med tester. Dokumentene oppdateres i samme endring.

### Husgruppemøter i admin, og «Vis for gruppa» *(bygget 24. november 2026, ikke sluppet)*

Bestilt av produkteier: møter i husgruppene skal kunne åpnes og endres i admin, og ordene i husfellesskapsvisningen skal stemme med det som skjer.

* **Kalender.** Husgruppemøtene står i Kalender under filteret «Husgrupper», og kan åpnes, flyttes i tid og sted og slettes der, som andre arrangementer. Tallet på menyen, dashbordet, kalenderimporten og sjekken for overlapp er som før: de teller ikke husgruppemøtene.
* **Gruppesiden i admin.** Hvert møte under «Konkrete samlinger for gruppen» har en «Endre»-lenke og åpner samme side som i Kalender. Teksten «Eksisterende Gathering» er tatt bort.
* **Husfellesskapet.** «Vis for gruppa» gjør et utkast synlig i kalenderen til alle i gruppa på Min side, og de kan svare om de kommer. Det sendes ingen e-post eller SMS. Knappen står bare på et utkast; et synlig møte viser «Synlig for gruppa». Fanen heter «Samlinger».

### Menighetens kalender i medlemmenes egen kalender *(bygget 25. november 2026, ikke sluppet)*

Bestilt av produkteier: medlemmene skal kunne få menighetens arrangementer inn i sin egen kalender, med riktig tid. Kalenderfilen `/api/offentlig/kalender.ics` fantes, og tidene i den var riktige: hos første menighet sto gudstjenesten kl. 11 både om vinteren og om sommeren. Men knappene sto bare i kalenderen på nettsiden her, og der den nettsiden er av, fant ingen dem.

* **Min side → Kalender.** Under kalenderen står «Få menighetens kalender i din egen kalender», med «Legg til i Google Kalender», «Legg til på iPhone» og «Kopier abonnementslenke». Kalenderen har de samme arrangementene som før: de som er merket offentlige. Gruppenes egne samlinger og den enkeltes oppgaver er ikke med.
* **Nettsidens kalender** har også fått «Legg til på iPhone».
* **Admin → Kalender.** Boksen «Kalender for medlemmene» viser adressen med «Kopier», så den kan legges på menighetens egen nettside eller i nyhetsbrevet.
* **Heldagsarrangementer.** Et arrangement som starter kl. 00:00, og enten er uten slutt eller slutter kl. 00:00, står som heldagsarrangement i medlemmenes kalender. Det står altså ikke kl. 00:00. Datoene regnes i norsk tid.
* **Lenken i hvert arrangement** er bare med når nettsiden her er på. Ellers ville den ført til innloggingen på Min side.
* **Databasereglene** er ikke endret. Innstillingen for flatene kunne leses uten innlogging fra før.

### «Start import på nytt» er tatt bort *(bygget 25. november 2026, ikke sluppet)*

Bestilt av produkteier. Knappen i «Fra kirkens kalender» slettet alle arrangementer som var koblet til kirkens kalender, også dem som var laget for hånd og bare koblet, og dem med samme navn og dato som en hendelse i kirkens kalender. Program, oppgaver og bemanning ble slettet med dem. Første menighet lager arrangementene i Menighetsplan og kobler dem bare til kirkens kalender, så knappen hadde ingen nytte der, bare en risiko.

* **Tatt bort:** knappen «Start import på nytt» og vinduet «Start kalenderimport på nytt?». Det som slettet arrangementene og tømte køen, er tatt ut av koden.
* **Som før:** fanene Venter, Lagt inn, Endret og Avvist og slettet, og knappene der. Et avvist eller slettet arrangement kan fortsatt hentes tilbake med «Ta inn likevel».
* **Hjelpen** «Kirkens kalender» sier ikke lenger noe om knappen. Under «Pass på» står det nå at et koblet arrangement som slettes, tar med seg oppgavene og bemanningen, mens hendelsen i kirkens kalender blir stående.
* **Databasereglene** er ikke endret.

### Oppgaver tatt i Analysebordet *(bygget 25. november 2026, ikke sluppet)*

Bestilt av produkteier: se hvor mange oppgaver som er tatt siste døgn, uke og måned, og hvor mange som er igjen.

* **Ny del øverst i Analysebordet, «Oppgaver tatt»:** Siste døgn, Siste 7 dager, Siste 30 dager og Ledige plasser neste 4 uker. Når det er ledige plasser, fører «Se dem i Trenger oppfølging» dit.
* **Tallene regnes alltid fra nå.** De følger ikke periodevalget. Definisjonene står i kapittel 2.4.
* **Tallene finnes bakover i tid med en gang.** Appen har lagret når hver tildeling ble satt opp og besvart.
* **Kan skjules** under «Tilpass bordet», som de andre delene.
* **Databasereglene** er ikke endret.

### Raskere bemanning på gruppesiden, med varsel om dobbeltbooking *(plan avtalt 25. november 2026, ikke sluppet)*

**Problemet.** En gruppeleder opplever det som tungvint å gå ut og inn av hver gudstjeneste for å fylle plassene i gruppa. Etter en gjennomgang er rutenett og sidepanel droppet (produkteier 25. november 2026): utvidingen per aktivitet på gruppesiden gjør allerede det meste, og «Åpne aktivitetsdetalj» fører til hele kjøreplanen med «Vis bare det som må ordnes». Det som mangler er små grep på selve gruppesiden.

**Det som bygges.**
1. **Fold ut flere aktiviteter samtidig.** I dag lukkes den forrige når man åpner en ny. Nå kan flere stå åpne, og «Fold ut alle» og «Fold sammen alle» legges til, som i Bemanning.
2. **Forespør eller tildel.** I valglisten under «Tildel fra gruppen» har hver person to handlinger: «Tildel» (direkte, bekreftet, som i dag) og «Forespør» (venter på svar).
3. **Varsel om mulig dobbeltbooking.** Står samme person på mer enn én oppgave samme dag, vises et lite gult merke ved navnet. Hold musepekeren over det for å se den andre oppgaven (oppgave og klokkeslett, og gruppe når den er en annen). I valglisten står en liten linje ved de som allerede har noe samme dag. De kan fortsatt velges. Varselet blokkerer ikke og har ett nivå. Øverst vises «N mulige konflikter», som viser bare de aktivitetene det gjelder.

**Avgjort.** Forfall registreres av gruppeleder. Varselet gjelder alle tjenestegrupper som har tjeneste samme dag. Menigheten ønsker det, og gruppeleder har lov til å se det.

**Begrensning.** Reglene i Firestore lar en gruppeleder lese oppgavene til de gudstjenestene som er åpne for alle eller som gruppa hører til. Varselet bygger på det lederen kan lese, og reglene er ikke endret. Dobbeltbooking på tvers av arrangementer som lederen ikke har lesetilgang til, vises derfor ikke.

**Ikke gjort.** Rutenett, sidepanel, egen fane for deltakere, mobilliste og kopiering til neste arrangement.

### Enklere arbeidsvisning for gruppeledere *(plan avtalt og sluppet 30. november 2026)*

**Problemet.** Gruppesiden er arbeidsvisningen til gruppelederen: gå gjennom arrangementene og sett folk på de frivillige oppgavene. Produkteier mente den hadde for mye informasjon til å forklare seg selv.

**Det som er bygget.**
1. **Tre knapper: «Mangler», «Venter» og «Alle».** Lederen starter på «Mangler». En deltaker uten lederrett, og en gruppe uten kommende oppgaver, starter på «Alle».
2. **Alt er foldet ut.** Utfolding vises bare med v og >: ett øverst for hele listen og ett på hvert arrangement. Arrangementet åpnes med symbolet med firkant og pil.
3. **Bare kommende arrangementer** (fra og med i dag, uten avlyste), under en overskrift for hver måned.
4. **Én linje per oppgave.** Hake betyr ja, klokke betyr spurt, kryss betyr avslått eller forfall. Knappen med person og pluss åpner valglisten, der de ledige står øverst og hver person har «Tildel» og «Spør».
5. **Listen hopper ikke.** Et arrangement lederen nettopp har satt folk på, blir stående til visningen byttes.
6. **Toppen** har bare tilbakepil, gruppenavn og blyant. Fast møteplan vises under blyanten.
7. «Gi fra oss» ligger bak tre prikker ved oppgaven. Telleren for mulige konflikter er et varselmerke med tall.

**Tatt bort fra siden.** Telleren «X av Y aktiviteter», statuslinjen med «Vis dem», tallene «har sagt ja» og «venter på svar», velgerne for periode og status, tabellvisningen, merkene Arrangement og Gruppesamling, stedet, rollene i gruppen, kategori og antall under navnet, og rollemerket (Gruppeleder, Nestleder).

**Databasereglene** er ikke endret.

**Etterpå (30. november 2026, sluppet til Lillesand samme dag, bare denne endringen på `stabil`).** Tilbakeknappen på et arrangement utenfor admin heter «Min side» og går dit. Før het den «Kalender», også når kalendermodulen var av og den derfor landet på Mine oppgaver.

### Åpne produktvalg
| Valg | Alternativer | Anbefaling |
|:---|:---|:---|
| Varslingskanal | Bare pushvarsler i appen, eller push pluss SMS ved akutt forfall og påminnelse dagen før | Push pluss SMS. De som trenger varselet mest, har ofte ikke appen åpen |
| Innloggingsmåter | Bare Google, eller Google pluss andre måter | Avgjort 7. oktober 2026: Google-konto og lenke på e-post, uten passord (kapittel 10.1). Vipps kan legges til når en menighet ber om det |
| Bildelagring | Firebase Storage, eller en ekstern bildetjeneste | Firebase Storage. Samme prosjekt, samme regler |
| Hvem teller oppmøtet | Administrator i etterkant, eller en egen rolle «Teller» på gudstjenesten som registrerer fra Min side | Start med administrator. Legg til rollen når tellingen skal gjøres samme dag av den som står i døra |
| Hvem er «barn» i tellingen | Under konfirmasjonsalder, under 18, eller egen telling for barnekirken | Under konfirmasjonsalder (det står i registreringsvinduet). Bestemmes før tallene brukes i årsmeldingen |
| Nye og faste besøkende, kilde og utstyr | Måles ikke, eller spør hver besøkende om samtykke til å huske nettleseren | Måles ikke. Besøk telles anonymt (avgjort 7. oktober 2026, kapittel 2.5). En samtykkeboks på en menighets nettside koster mer tillit enn tallene er verdt |
| Nivåer og tilleggsmoduler | To nivåer (Menighetsplattform, gratis, og Menighetsplan, betalt) og sju tilleggsmoduler som hver slås på for seg | Foreslått av produkteier 7. oktober 2026. Styringen av moduler er bygget (kapittel 2.6). De to nivåene ble bestemt 8. oktober 2026 og bygges som del av demoen (trinn 3) |

### Innlogging: hvem som har logget inn, og når *(sluppet 30. november 2026)*

Bestilt av produkteier: vite navnet på dem som har logget inn, og når de sist var inne.

* **«Har logget inn» står øverst**, rett under de fire tallene, og er åpen. Før lå den lukket nederst.
* **Hver rad** har navn, merket «Gruppeleder» for ledere og nestledere, innloggingsmåte, første gang, sist logget inn og sist brukt. De som brukte appen sist, står øverst.
* **«Sist brukt»** er når Firebase sist fornyet innloggingen (omtrent én gang i timen mens appen er åpen). Den kan være opptil omtrent en time unøyaktig, og en fane som har stått åpen, teller. Verdien finnes bakover i tid, men bare den siste.
* **I demoen** vises oppdiktede kontoer, siden ingen logger inn der.
* **Resten av fanen er som før.** Ingen ny lagring, og databasereglene er ikke endret.
* **Hva folk har gjort av oppgaver hører ikke hjemme i denne fanen** (produkteier 30. november 2026).

### Aktivitet i admin *(sluppet 30. november 2026)*

Bestilt av produkteier: se hva som skjer i løsningen, om gruppelederne har vært inne etter en oppdatering, og hvor mange frivillige gruppene har fått på plass. Egen side, fordi dette ikke hører hjemme i Innlogging.

* **Ny side «Aktivitet»** under Innlogging i menyen, bare for administratorer og bare på nivået med planlegger. Kan skjules fra menyen som de andre punktene.
* **«Vis siden»** med dato og klokkeslett, tomt til administrator fyller det ut. Da står det hvor mange gruppeledere som har vært inne etter det, hva som er nytt per gruppe, og hendelsene vises fra da.
* **Gruppene:** leder og nestleder med når de sist brukte appen, og for de neste 4, 8 (vises først) eller 13 ukene: ledig, spurt, svart ja, satt opp, nei eller forfall og antall personer. Tallene gjelder gruppen, ikke den enkelte lederen.
* **Egne kolonner for leder og nestleder**, hver person med hake eller kryss: med dato valgt om personen har vært inne etter den, uten dato om personen har logget inn minst én gang.
* **Vis** gruppetype: alle (vises først), ledergrupper, strategigrupper, tjenestegrupper, husgrupper eller interessegrupper, med antall som på siden Grupper. Antall gruppeledere følger valget. Listen over hendelser følger ikke valget.
* **Sorter etter** gruppe (vises først) eller leder. **Del inn** etter hvem som har vært inne: både leder og nestleder, bare én av dem, ingen av dem, uten nestleder, uten leder. Med flere ledere eller nestledere holder det at én av dem har vært inne. «Aktiv» betyr bare at personen har vært inne i appen.
* **Siste hendelser:** spurt, satt opp, ja, nei, forfall, forslag om ny person, gruppemelding og endret program, nyeste først. Navnet på en foreslått person og teksten i en melding vises ikke.
* **Bare det som lagres i dag.** Siden viser som regel ikke hvem som satte opp noen. Det som er fjernet eller endret etterpå, vises ikke, og et ja kan være registrert av en leder eller administrator. Ingenting nytt lagres, og databasereglene er ikke endret.
* **I demoen** er tidspunktene for innlogging og for oppgavene funnet på (`exampleAccounts`, `exampleStamps`), og siden sier det.
* **Neste trinn, ikke bestilt:** en logg over hvem som gjør hva. Krever nye regler og avklaring om personvern.

### Aktivitet per dag i Oversikt *(bygget 30. november 2026, sluppet 1. desember)*

Bestilt av produkteier: se hvor stor aktivitet det er i løsningen, dag for dag.

* **Et kort på Oversikt**, under tallene, bare for administratorer og på nivået med planlegger. Valg mellom 14, 30 (vises først) og 90 dager, og «I dag» øverst.
* **To diagrammer:** «Åpnet Min side» (dagens summer, høyst én gang per nettleser per dag, uten navn, telt fra 24. november) og «Gjort i løsningen» (hendelsene fra siden Aktivitet, talt per dag i norsk tid). Trykk på en dag viser tallene, og en knapp går til Aktivitet.
* **Det som ikke er sikkert:** bare siste endring på en oppgave huskes, så eldre dager kan vise for lite, og mange oppgaver lagt inn samtidig gir en høy søyle.
* **I demoen** er tallene funnet på. Ingenting nytt lagres, og databasereglene er ikke endret.

---

## 15. Skjermkrav og akseptansekriterier

### 15.1 Skjermkrav for adminpanelet

| Fane | Hver rad viser minst | Handlinger |
|:---|:---|:---|
| **Sider & innhold** | Tittel, adresse, status (kladd, publisert, planlagt med tidspunkt), plass i menyen, sist endret | Rediger, forhåndsvis, flytt, slett med bekreftelse |
| **Arrangementer** | Tittel, tidspunkt, sted, synlighet, bemanningsstatus med ikon og tekst | Rediger, avlys, opprett oppgaver, åpne Program og Bemanning, «Lag neste arrangement» |
| **Trenger oppfølging** | Per arrangement: oppgave, plasser (`1/2 bekreftet`), status (`Forfall`, `Ubesatt`, `Venter på svar`, `Under 48 t`) | Tildel, forespør, åpne Bemanning |
| **Taler** | Tittel, dato, taler, serie, om det er lyd eller video | Rediger, legg til opptak |
| **Personer & roller** | Navn, kontaktinfo, grupper og roller, politiattest, offentlig profil med samtykkestatus | Rediger, registrer samtykke, slett |
| **Analysebord** | Hvert tall med periode, endring fra perioden før, og hva det bygger på. Et tall uten grunnlag vises som strek | Bytt periode, registrer og rett oppmøtetall, vis som tabell, last ned CSV |

### 15.2 Testscenarioer
Scenarioene under er dekket av automatiske tester.

* **A. Tildeling.** En oppgave «Lydtekniker» trenger én. Administrator tildeler Kari. Tildelingen er bekreftet, og oppgaven viser `Dekket (1/1)` med en gang.
* **B. Forespørsel og avslag.** En oppgave «Kirkekaffe» trenger to. Administrator forespør person A. Oppgaven viser `Venter på svar`, og én plass er fortsatt ledig. Svarer A nei mindre enn 48 timer før samlingen, merkes oppgaven som akutt.
* **C. Samtykke.** Administrator krysser av «Vis offentlig» for en medarbeider. Tidspunktet og hvem som registrerte samtykket lagres. Uten samtykke vises personen ikke.
* **D. Den frivillige tar en oppgave.** En plass er ledig i en av den frivilliges grupper. Den frivillige trykker «Ta oppgaven». Tildelingen er bekreftet, og oppgaven står under «Mine oppgaver».
* **E. Forfall.** En bekreftet frivillig melder forfall. Plassen blir ledig, tidspunktet lagres, og oppgaven forsvinner fra den frivilliges liste. Er det mindre enn 48 timer til samlingen, merkes oppgaven som akutt til noen tar den.
* **F. Skjult gruppe.** Administrator fjerner krysset «Vis gruppen på nettsiden». Gruppen og møtetiden forsvinner fra «Fellesskap» og fra API-et.
* **G. Fremhevet samling.** Administrator fremhever en samling. Den står øverst på forsiden til den er passert eller avlyst. Da står neste gudstjeneste der.
* **H. Planlagt publisering.** En side settes til publisering i morgen kl. 08:00. Den står ikke i menyen i dag, og er der i morgen etter kl. 08:00.
* **I. Lagring som feiler.** Databasen avviser en endring. Brukeren får beskjed, og skjermen viser det som faktisk er lagret.
* **J. Oppmøtetall.** Administrator registrerer 72 voksne og 15 barn på en gudstjeneste som mangler tall. Søylen viser 87, samlingen forsvinner fra «Mangler oppmøtetall», og snittet regnes på nytt. En telling uten noen til stede avvises. En ny telling erstatter den gamle.
* **K. Ingen oppdiktede tall.** En tom database gir streker, ikke nuller, og datagrunnlaget sier at ingen gudstjenester er holdt.

---

## 16. Slik jobber vi

* **Produkteier** prioriterer og godkjenner. Kapittel 14 er arbeidslisten.
* **Google AI Studio** brukes til å bygge nye skjermbilder og kjøre løsningen. AI Studio henter fra og leverer til grenen `main` på GitHub.
* **Claude** har ansvar for arkitektur, kvalitet og dokumentasjon, og leverer hver verifiserte endring rett til `main`.
* En endring er **ferdig** når typesjekken, testene og bygget er grønne, endringen er sett i nettleseren, og dokumentene er oppdatert.
* Nye regler for kodeendringer skrives inn i `CLAUDE.md`, slik at de gjelder uansett hvem eller hva som skriver koden.
