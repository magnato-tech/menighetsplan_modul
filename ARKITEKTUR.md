# Arkitektur – Menighetsplan-appen
*Sist oppdatert: 2026-10-09 – beskriver koden slik den faktisk er i dette repoet.*

## Kort fortalt
Menighetsplan er ett adminpanel som styrer to ting i samme kodebase: webappen for frivillige og ledere, og den offentlige nettsiden. Alt leser og skriver til samme Firestore-database. En liten Express-server leverer appen og et offentlig JSON-API for eksterne nettsider. Hva produktet skal være, og hva som er levert og planlagt, står i `PRODUKTDOKUMENTASJON.md`.

```
 Besøkende ───────▶ Offentlig nettside ─┐
 Frivillige/ledere ▶ Min side ──────────┼─▶ Firestore (europe-west3)
 Admin ───────────▶ Admin Studio ───────┘        ▲
                                                 │ leses av
 Eksterne nettsider ◀── JSON ── Express-server (`server.ts`)
```

## Teknologi
| Område | Valg |
|---|---|
| Klient | React 19, TypeScript, Vite 6, Tailwind CSS 4, React Router 7 |
| Data | Cloud Firestore via Firebase klient-SDK, sanntidslyttere |
| Server | Express (`server.ts`), kjøres med `tsx` |
| Hosting | Én installasjon per menighet (se Installasjonen). Lokalt: Express + Vite på port 3000 |
| PWA | `public/sw.js` og `public/manifest.webmanifest` |

## Installasjonen
Appen installeres én gang per menighet: eget Firebase-prosjekt, egen database og egen adresse. Koden er den samme for alle.

- **Hvilken database** en installasjon hører til, står i innstillingene dens, aldri i koden: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID` og `VITE_FIREBASE_APP_ID` må være med, og `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_DATABASE_ID` og `VITE_TENANT_ID` kan være med. `src/installation.ts` er eneste sted de leses, og nettleseren (`src/firebase.ts`), serveren (`server.ts`) og skriptene går gjennom den. Lokalt ligger de i `.env.local`, som ikke er med i repoet (`.env.example` viser navnene).
- **Mangler en innstilling**, tegnes ikke appen. `src/main.tsx` viser `NotConfiguredNotice` med navnene som mangler, og ingen database leses. Serveren starter ikke. Det finnes ingen reserve: en installasjon som ikke er satt opp, kobler seg aldri til en annen menighets database.
- **Databasenavnet.** Et nytt prosjekt bruker standarddatabasen, og `firebase.json` peker på den. Den første databasen, fra Google AI Studio, har et eget navn og oppgis med `VITE_FIREBASE_DATABASE_ID`.
- **Ingenting om én menighet i koden.** Før en menighet har egne innstillinger, gjelder `emptyCmsSettings` (`src/data/cmsData.ts`): navnet «Menigheten» og ellers ingenting. Nettsiden tegner ikke felt som er tomme. Eksempelmenigheten i demodataene (`demoCmsSettings`, `mockData.ts`) er oppdiktet, også navnet, og vises bare når demodataene er lagt i databasen. `tests/neutral-code.test.ts` går gjennom koden og feiler hvis en fil nevner én menighet, ett kirkesamfunn eller én database, eller hvis eksempelmenighetens navn står et annet sted enn i demodataene.
- **Salgssiden** menighetsplan.no er en egen kodebase. Det den og appen er enige om, står i kapittel 14 i `PRODUKTDOKUMENTASJON.md`.

## Innlogging og roller
- **To ord.** En *konto* er det noen logger inn med. En *person* er en rad i registeret. `src/utils/session.ts` er reglene for hvordan de henger sammen, som rene funksjoner: `sessionOf` gjør kontoen og registeret om til en økt (`loading`, `signedOut`, `notInRegister` med grunn, eller `member` med personen), og `roleOf` sier om personen er administrator, gruppeleder eller medlem. Kontoens bekreftede e-postadresse må stå på nøyaktig én person.
- **`src/services/auth.ts`** er eneste sted Firebase Auth brukes: Google-konto og lenke på e-post, og `describeSignInError` som gjør feilkodene om til norsk. Adressen en lenke ble sendt til, huskes på enheten den ble bestilt fra.
- **`FirebaseDataProvider`** følger kontoen og gir `session`, `currentUser` og `signOut` til alle flater. `currentUser` er personen bare mens økten er `member`; ellers er den ingen (uten navn og id). Planleggingsdataene følges bare på interne ruter *og* for et medlem, og tømmes når noen logger ut.
- **Sperren** er `SessionGate` (`src/components/SessionGate.tsx`), lagt rundt Min side og admin i `src/App.tsx`. Den som ikke er medlem, sendes til `/logg-inn?neste=…`. Admin krever i tillegg administrator. Innloggingssiden (`src/pages/SignInPage.tsx`) er verken en del av nettsiden eller bak innlogging (`isSignInPath` i `src/utils/routes.ts`), og fører bare videre til adresser i appen (`destinationAfterSignIn`).
- **Ingen vei inn utenom.** Testbryteren er fjernet. På en utviklers egen maskin (`import.meta.env.DEV`) kan en person fra registeret stå inn for en innlogget, valgt på innloggingssiden. En menighets publiserte app bygges uten: der er `standInAs` udefinert, og et lagret valg leses ikke. Demoen er eneste unntak (se Nivåer og demoen), og `mayStandIn` i `src/utils/session.ts` er regelen for begge.
- **Første administrator** legges inn utenfra med `scripts/first-admin.ts`, som skriver det `planFirstAdmin` (`src/utils/firstAdmin.ts`) sier må skrives.
- **I tester** står `tests/support/session.ts` inn for `src/services/auth`: testen sier hvem som er logget inn.
- **Det som gjenstår til reglene (trinn 4).** Koblingen fra konto til person gjøres i dag i nettleseren, av det den har lest. Reglene i databasen trenger sin egen, pålitelige kobling fra kontoens id til personen før rollen kan håndheves der.

## Nivåer og demoen
- **To nivåer** står i `src/utils/level.ts`: `plattform` (Menighetsplattform) og `plan` (Menighetsplan). Det høyeste inneholder det laveste, så koden stiller ett spørsmål: `hasPlanner(level)`.
- **Ett sted å spørre.** `useLevel()` (`src/hooks/useLevel.ts`) gir nivået til alle skjermer. `installationLevel` avgjør det: i demoen det den besøkende har valgt, ellers hele produktet. Når tildelingen fra leverandøren leses (trinn 4), er det den funksjonen som får den.
- **Demoen er en innstilling, ikke egen kode.** `readDemoInstallation` (`src/installation.ts`) leser `VITE_DEMO`, der bare ordet `true` slår den på, og de to lenkene, som må være vanlige `https`-adresser. `src/demo.ts` holder svaret for nettleseren: `DEMO`, som er `null` hos en menighet. Det leses fra innstillingene appen ble bygget med, og kan ikke slås på fra en nettleser.
- **Valget i demoen** ligger i `src/services/demoLevel.ts`: i nettleserens lager, med en kopi i fanen for nettlesere som stenger lageret, og fulgt mellom faner.
- **Stripen** (`src/components/DemoStrip.tsx`) legges over appen av `DemoFrame` i `src/App.tsx`, og står fast øverst. Høyden er CSS-variabelen `--demo-strip` (`src/index.css`). Alt annet som er festet øverst, festes under den med `top-[var(--demo-strip,0px)]`, og sidene er `min-h-[calc(100vh-var(--demo-strip,0px))]` høye. Utenfor demoen er variabelen ikke satt, og ingenting flytter seg. En side som vises inni en annen, som forhåndsvisningen i admin, får ingen stripe.
- **Admin** spør `isTabInLevel` (`src/pages/admin/levelTabs.ts`): menyen (`StudioSidebar.tsx`), og sperren `LevelGate.tsx`, som ligger utenpå `AddonGate` rundt hver fane og rundt detaljkortene. Personregisteret er med på begge nivå, fordi innloggingen bygger på det.
- **Veien inn i demoen.** Ingen logger inn der. `SignInPage.tsx` viser `DemoDoor` (`src/pages/DemoDoor.tsx`) i stedet for innloggingen, og et valg kaller `standInAs`, samme mekanisme som på en utviklers maskin. `demoDoors` (`src/utils/demoDoor.ts`) gir veiene inn, én for hver rolle: administrator, gruppeleder og frivillig. Redigeringen av nettsiden er nevnt først i det administratoren gjør, og er ikke en egen vei. Hver vei har en rolle og en adresse den starter på, og personen velges fra registeret: av dem med rollen, den som er med i flest grupper, så navnet. Økten har da `account: null`. Valget bestemmer hvor man kommer, foran adressen i `neste`. Den som er inne og åpner siden (via «Bytt rolle» i stripen), blir stående der til noe er valgt.
- **Det demoen er uten** står i `src/pages/admin/demoTabs.ts`: databaseverktøyene, Moduler og fanene til alle tillegg. Menyen utelater dem, og `DemoGate.tsx` ligger ytterst rundt hver fane. `ensureDeletionAllowed` (`src/services/operatingMode.ts`) nekter alltid i demoen, så ingen funksjon som tømmer databasen, virker der. Demoens database fylles og nullstilles utenfra.
- **Demoinnholdet følger kalenderen.** `DEMO_CONTENT_WEEK` (`src/data/mockDocuments.ts`) er mandagen i uka innholdet er skrevet for. `getCustomMockDocuments(counts, now)` flytter alle datoer hele uker med `withLiveDates` (`src/utils/liveDates.ts`), og leser klokka som i Norge, så 11:00 er 11:00 på begge sider av et klokkeskifte. Det gjelder alt som lages av demodataene, også det admin fyller en menighets database med. `tests/live-demo-data.test.ts` holder innholdet til regelen: det som er gjort, er datert før uka begynner, et oppmøtetall gjelder en samling som er holdt, og teksten nevner ingen årstid, høytid eller måned.
- **Menigheten i demoen.** En besøkende kan velge å se en annen menighet enn eksempelmenigheten. Reglene står i `src/utils/demoSite.ts`: en menighet heter det samme som settet sitt i `public/demosett/`, eksempelmenigheten er `null`, og en adresse kan be om en menighet (`?menighet=sogne`). Valget ligger i nettleseren (`src/services/demoSite.ts`) og leses én gang, når appen lastes: `DEMO_SITE` i `src/demoSite.ts`, som alltid er `null` utenfor demoen. `src/data/collections.ts` setter menighetens id foran navnet på hver samling (`sogne-cms_pages`), så hele appen leser og skriver den valgte menighetens kopi uten å vite om det. Derfor skrives navnet på en samling bare der (en test feiler ellers), og et bytte laster appen på nytt. Datasett og nullstillingen bruker de vanlige navnene (`PLAIN_COLLECTIONS`). Lista i stripen (`DemoStrip.tsx`, `src/hooks/useDemoSites.ts`) kommer fra `src/services/demoSiteList.ts`: settene som følger med appen, og som har innstillingene sine i databasen.
- **Eieren av demoen.** Hvilke menigheter som står i lista for alle, bestemmer eieren i fanen «Demo-oppsett» (`src/pages/admin/tabs/DemoSetupTab.tsx`). Ingen logger inn i demoen, så eieren kjennes på en kode: `src/utils/demoOwner.ts` gjør koden om til et fingeravtrykk (SHA-256), `readDemoInstallation` leser fingeravtrykket fra `VITE_DEMO_OWNER_CODE_HASH`, og `src/services/demoOwner.ts` holder koden i eierens nettleser og prøver den mot innstillingene hver gang appen lastes, så et merke i nettleserens lager alene gjør ingen til eier. `useDemoOwner` gir svaret til fanen og til menyen. Valgene lagres i ett merket dokument ved siden av eksempelmenighetens innstillinger (`DEMO_SETUP_DOC_ID` i `src/utils/demoSite.ts`), leses av `src/services/demoSiteList.ts`, og går foran det et sett selv sier (`listed` i `public/demosett/index.json`). Koden beskytter skjermen, ikke databasen: reglene i demoen er åpne.
- **Nullstillingen** er `scripts/reset-demo.ts` (`npm run reset-demo -- <prosjekt>`), startet hver natt av `.github/workflows/nullstill-demo.yml`. Reglene står i `src/utils/demoReset.ts`: `resetRefusal` (bare demoen, og navnet på databasen må være skrevet), `siteDocuments` (hva en menighet med eget sett består av: settets nettside og eksempelmenighetens planlegger, slik «Velg menighet» under Database etterlater en database, men uten bildene av de ansatte: `withoutStaffPictures` i `src/utils/demoPortraits.ts`), `planReset` (hver menighets dokumenter skrives under menighetens samlinger, og alt annet i dem fjernes) og `firestoreFieldsOf` (et dokument slik databasen tar imot det utenfra). Skriptet bruker databasens REST-grensesnitt uten innlogging og uten nøkkel. Det går bare fordi demoen har åpne regler (`firestore.demo.rules`, publisert for hånd i demoens prosjekt). Det skriver først og fjerner etterpå, lar eierens oppsett av demoen ligge, nekter når databasen står i produksjon, og leser til slutt databasen på nytt og feiler hvis den ikke er nøyaktig demoinnholdet. `storedFormOf` (`mockDocuments.ts`) og `src/data/settingsRecords.ts` gjør at skriptet lagrer et dokument i samme form som appen.
- **I tester** står `vi.mock("../src/demo", …)` med en getter inn for innstillingene, så en test kan si at installasjonen er demoen (se `tests/demo-strip.test.tsx`).

## Bygg og lasting
Vite bygger klienten med `manualChunks` for `firebase` og `react-vendor`. Offentlige sider importeres statisk i `src/App.tsx`; admin, Min side og admin-detaljsider lastes med `React.lazy` og `Suspense` bare på de grenene. Hver admin-fane har sin egen lazy-import i `src/pages/admin/studioTabLoaders.ts`, med forhåndshent ved hover, fokus og touch fra `StudioSidebar.tsx`.

En besøkende på nettsiden laster fortsatt Firebase-klienten (~710 KB) fordi både `CmsProvider` og `FirebaseDataProvider` lytter på Firestore. Admin- og Min-side-kode (inkludert CMS-panelet på ~110 KB) kommer ikke med i det første besøket.

Ved utdatert JavaScript etter deploy: `ChunkErrorBoundary` prøver én automatisk reload på rute-nivå (`src/utils/lazyImport.ts`). I admin-faner viser `StudioTabErrorBoundary` en manuell «Last på nytt»-knapp, slik at et utkast i en annen fane ikke forsvinner.

## De tre flatene
`src/App.tsx` velger layout ut fra adressen:

| Flate | Ruter | Hovedfiler |
|---|---|---|
| Offentlig nettside | `/`, `/hva-skjer`, `/taler`, `/fellesskap`, `/lederskap`, `/om-oss`, `/kontakt`, `/side/:slug`, `/artikkel/:id`, `/arrangement/:id` | `src/pages/public/` |
| Min side | `/minside`, `/leder` (går til Min side) og `/leder/samling/:id` (planleggingen), `/oppgave/:id`, `/gruppe/:id`, `/samling/:id`, `/husfellesskap`, og detaljsidene under `/admin/…` | `src/pages/` |
| Admin Studio | `/admin` (faner via `?tab=`) | `src/pages/admin/` |

Infoskjermen i vestibylen (`/skjerm`, `src/pages/InfoScreenPage.tsx`) er ingen av flatene: den tegnes uten meny og topp/bunn, er ikke en offentlig adresse (`isInfoScreenPath` i `src/utils/routes.ts`, så den telles ikke som besøk og har ingen tittel i `seoForPath`), og leser bare det en besøkende kan lese. Den kan vises i en ramme, så admin kan forhåndsvise den.

Hvilke adresser som er interne, står i `MIN_SIDE_SECTIONS` i `src/utils/routes.ts`. Sammenligningen gjelder hele ledd i adressen, slik at `/leder` ikke fanger den offentlige siden `/lederskap`. Samme fil avgjør hva som er en offentlig adresse (`isPublicPath`), og brukes av både nettleseren og serveren.

Admin Studio er delt slik: `AdminStudio.tsx` er et skall som eier fanevalg og tilbakemeldinger, `StudioSidebar.tsx` er menyen, og hver fane ligger i `tabs/` med sin egen tilstand og sine egne dialoger. Hvilken del av admin en fane hører til, Planlegging eller Nettside, står ett sted: `TAB_AREAS` i `src/pages/admin/studioAreas.ts`, nøklet på fane, så en ny fane ikke kan legges til uten å plasseres. Skallet viser delen til fanen som er åpen (`areaToShow`), ellers den som sist ble valgt, og sender den til menyen, Oversikt og Hjelp. En fane monteres første gang den åpnes og skjules deretter bare, slik at et utkast overlever et fanebytte.

De andre store sidene følger samme mønster. Siden kaller sin hook én gang, eier hva som vises, og sender resultatet ned til deler som har sin egen tilstand:

| Side | Deler |
|---|---|
| `MyPage.tsx` | `src/pages/myPage/`: `useMyPage.ts` og én fil per seksjon |
| `LeaderGroupDetailPage.tsx` | `src/pages/leaderGroup/`: rediger-skjema, møteplan, aktiviteter, medlemmer |
| `GatheringDetailView.tsx` | `src/components/gathering/`: de fem dialogene og raden i kjøreplanen |
| `HusfellesskapView.tsx` | `src/components/husfellesskap/`: to faner og to dialoger |
| `AdminCmsPanel.tsx` (fanen «Sider & innhold») | `src/pages/admin/tabs/pages/`: sidetre, redigering, blokkvelger, hovedbilde, forhåndsvisning, slettedialog |

To små byggeklosser brukes på tvers: `useTimedMessage` (`src/hooks/`) er en melding som forsvinner av seg selv, og `AdminAccessRequired` (`src/components/`) er skjermen et medlem får på en side som bare er for administratorer.

## Datalag
- **`src/services/firestore.ts`** inneholder alle lese- og skrivekall mot Firestore, uten React: én lytter per samling (`subscribeCollection`), tre generelle skrivinger (`createDocument`, `updateDocument`, `deleteDocument`) og de få som gjelder flere felt eller dokumenter.
- **`FirebaseDataProvider`** (`src/context/FirebaseDataContext.tsx`) holder det lytterne leverer, og tilbyr oppslag og handlinger. Komponenter henter den med `useFirebase()`.
  - Alltid: `persons`, `groups`, `gatherings`.
  - Bare på interne ruter: `tasks`, `assignments`, `groupMessages`, `gatheringAttendances`, tjenesteroller og oppmøtetall. En besøkende på den offentlige nettsiden får aldri disse.
  - Notatene på en samling ligger i `cms_settings` som `gathering-note-<id>` (`recordType: "gatheringNote"`), ett dokument per samling. Det leses med ett dokument (`src/services/gatheringNotes.ts`), og bare en administrator skriver det. Samlingen selv er offentlig, og får derfor ingen notater.
  - Tjenesteroller og oppmøtetall ligger i `cms_settings`, merket med `recordType`, fordi reglene i drift avviser nye samlinger (se Kjente avvik). Hvor de lagres, bestemmes ett sted: `src/services/volunteerRoles.ts` og `src/services/headcounts.ts`. Nettsiden leser bare dokumentet `cms_settings/global`, så den får dem ikke.
  - Besøkstallene ligger samme sted, ett dokument per dag (`recordType: "siteTraffic"`, navn `traffic-ÅÅÅÅ-MM-DD`). Lytterne bak nettsiden spør bare etter sitt eget merke, så tallene, som endres ved hvert besøk, leveres ikke til andre enn bordet. Hvor de lagres, bestemmes i `src/services/siteTraffic.ts`.
- **`CmsProvider`** (`src/context/CmsContext.tsx`) lytter på `cms_pages`, `cms_news`, `cms_sermons`, `cms_staff` og `cms_settings`. Det siste som ble mottatt mellomlagres i `localStorage`, slik at nettsiden har innhold å vise før Firestore har svart, og beholder det når den åpnes uten nett. En lagring i CMS-et venter på svar fra serveren (i motsetning til planleggingsdataene), slik at redigeringsskjemaet kan bli stående åpent med teksten hvis lagringen feiler.
- **Hooks per rolle** (`src/hooks/`: `memberHooks`, `leaderHooks`, `adminHooks`, `useHusfellesskap`) setter sammen rådataene til det hver side trenger.
- **Husgruppemøter i admin.** `useAdminDashboard` (`adminHooks.ts`) gir to lister, som bygges av samme funksjon, `buildAdminGatheringItems`: `adminGatherings` (alt unntatt husgruppemøter, brukt av dashbordet, menyens tall, kalenderimporten og overlappsjekken) og `adminHouseGroupGatherings` (bare husgruppemøter). Kalenderen (`GatheringsTab.tsx`) viser begge, så filteret «Husgrupper» får dem. Den første er bevisst uten husgruppene, så tallene og sjekkene er som før. `StudioData` er `ReturnType` av hooken, så feltet kommer med der.
- **Rene funksjoner** (`src/utils/`) holder reglene, og testene i `tests/` (Vitest) kjører mot dem: `staffing`, `visibility`, `publicProfile`, `firestoreData`, `menu`, `groups`, `dates`, `headcount` og `churchAnalytics`.
- **Sidetreet** (`src/utils/menu.ts`) er felles for den offentlige menyen og sidelisten i admin. Når en hovedfane slettes, flyttes underfanene opp til toppnivå i samme skriving.

### Skriving
1. Et nytt dokument bygges én gang i `src/data/newDocuments.ts`, med ID fra `newId()`.
2. Handlingen sender skrivingen til Firestore og er ferdig. Firestore-klienten legger endringen inn lokalt med én gang, og lytterne viser den uten å vente på serveren. Ingen handling endrer listene i minnet selv, så det som vises er alltid det klienten faktisk har.
3. En oppdatering går gjennom `forUpdate`: et felt som er satt til `undefined` slettes i databasen, slik at et tømt skjemafelt faktisk blir tomt.
4. Lister og kart inne i et dokument (medlemmer, innmeldingsdato, varslingsvalg) endres uten å lese dokumentet først, med `arrayUnion`, `arrayRemove` og feltsti. To endringer som gjøres samtidig kan dermed ikke overskrive hverandre.
5. Det som hører sammen skrives i én batch: en tildeling og oppgavens status, et forfall og oppgavens status, en slettet side og undersidene dens.
6. Feiler skrivingen, meldes det via `src/services/writeErrors.ts` og vises i `WriteErrorBanner`. Lytterne setter da tilbake det som faktisk er lagret.

### Bemanning
Reglene i kapittel 3 i `PRODUKTDOKUMENTASJON.md` ligger i `src/utils/staffing.ts`:

- `countSlots` er ligningen *ledige plasser = behov − bekreftet − venter*. Den som har avslått eller meldt forfall, holder ingen plass.
- `taskStatusFor` gir statusen en oppgave skal ha ut fra behovet og tildelingene: `confirmed` når alle plasser er bekreftet, `assigned` når alle plasser er opptatt men noen ikke har svart, `open` når en plass er ledig, og `vacant` når plassen ble ledig ved et akutt forfall (mindre enn 48 timer før samlingen, `isAcuteForfall`).
- Hver handling som endrer en tildeling eller behovet, lagrer denne statusen i samme skriving. Statusen kan derfor ikke si noe annet enn tildelingene.
- En direkte tildeling og en oppgave et medlem tar selv er bekreftet med en gang. En forespørsel står som «venter» til medlemmet svarer på oppgavesiden eller på Min side. Tildelinger får `assignedAt` når de opprettes og `respondedAt` når svaret registreres. Et forfall lagres som `withdrawn` med valgfri grunn; et nei på en forespørsel som `declined`.

### Kjøreplan
Samlingsvisningen (`GatheringDetailView.tsx`) viser programmet og oppgavene på én tidslinje. `buildRunSheet` i `src/utils/runSheet.ts` bygger den av det som er registrert, og ikke noe annet:

- Et programpunkt (`programSchedule`) vises med klokkeslett og tittel. Er det lenket til en oppgave (`taskId`), vises oppgaven og hvem som står på den der.
- Et programpunkt uten oppgave har ingen ansvarlig. En samling uten program viser bare oppgavene sine.
- En oppgave utenfor programmet står på oppmøtetiden når instruksen åpner med den («Møt opp kl. 09:30 …»), ellers til slutt.

Kjøreplanen alle ser (`/samling/:id`, `src/pages/GatheringRunSheetPage.tsx` og `src/components/gathering/SharedRunSheetView.tsx`) bygges av den samme `buildRunSheet`, og `sharedRunSheet` tar bort det bare planleggingen skal se: bare de som har akseptert, får navnet sitt, og instruksen følger bare den som leser sin egen oppgave. Hvem som får se den, avgjør `maySeeRunSheet`, som følger regelen for tildelinger i `firestore.rules`. Navnene på et åpent arrangement hentes med `gatheringPublic == true` i spørringen (`watchGatheringAssignments` i `FirebaseDataContext.tsx`), ellers avviser databasen den for en som ikke er med i gruppen. Planleggingen (`GatheringDetailView.tsx`) åpnes fra kjøreplanen med `?fra=kjoreplan`, og «Tilbake» går da dit. For en gruppeleder (ikke administrator) tegnes radene til grupper hun ikke leder med den samme raden (`SharedRunSheetRowCard.tsx`), og boksen øverst og «Forfall / Mangler» teller bare egne grupper. Egne grupper er `myGroups` fra `useLeaderGatheringDetail`: alle involverte grupper personen leder eller er nestleder i (`leadsGroup`).

Prikken for gruppeleder (rød: ingen på oppgaven, gul: ikke fullt) avgjøres ett sted, `staffingDotFor` i `src/utils/staffing.ts`. Lagret status (`confirmed`, `assigned`) avgjør der den kan, så en skjerm uten tildelingene ikke viser rødt for en oppgave som er dekket. Kjøreplanen får den på raden fra `sharedRunSheet`. Kalenderen på Min side bruker `leaderDotForGathering` og henter tildelingene bare for arrangementer der en egen oppgave har ledig plass (`gatheringsNeedingAssignments`). Filtrene i kalenderen (`filterPersonalCalendarEvents` i `src/utils/personalCalendar.ts`) er Alle, Gudstjenester og Mine grupper; Mine grupper vises bare for den som er med i en gruppe.

En rad i egen gruppe i kjøreplanen lenker til planleggingen med `#schedule-row-<rad>`, id-en raden har i `RunSheetRowCard`. Planleggingen ruller dit én gang når raden er tegnet.

Det finnes ennå ikke noe skjermbilde for å redigere programmet; bare demodataene har et.

### Analysebordet
- **`buildChurchAnalytics`** (`src/utils/churchAnalytics.ts`) regner ut alt bordet viser for en periode, fra rådataene: oppmøte, samlinger, frivillighet, grupper, personregisteret, nettsiden og datagrunnlaget. Den er en ren funksjon med `now` som argument, så den testes med faste datoer. Et tall uten grunnlag er `null`, og skjermen viser det som strek (`src/utils/analyticsFormat.ts`).
- **`useAdminAnalytics`** (`src/hooks/adminHooks.ts`) henter planleggingsdata fra `useFirebase()` og innhold fra `useCms()`, og kaller funksjonen én gang. Fanen (`src/pages/admin/tabs/AnalyticsTab.tsx`) eier bare periodevalget og hvilken samling som telles. Delene ligger i `src/pages/admin/tabs/analytics/`, én fil per seksjon og dialog.
- **Oppmøtetall** (`GatheringHeadcount`) har ID-en `headcount-<samling>`, slik at en ny telling erstatter den gamle. Hva som kan telles og hvordan skjemaet leses, står i `src/utils/headcount.ts`.
- **Modulene** står i `src/utils/analyticsModules.ts`, i den rekkefølgen de vises. Fanen viser en modul når `isModuleShown` sier det. Hva personen har skjult, lagres på personen (`analyticsHiddenModules`) med `arrayUnion` / `arrayRemove` (`setAnalyticsModuleHidden` i `src/services/firestore.ts`), så to endringer samtidig ikke overskriver hverandre. Bemanning per arrangement, flere oppgaver på samme samling og engasjement per person og måned regnes av `summarizeFullStaffing`, `summarizeMultiTasks` og `summarizeEngagement`.
- **Simulert menighetsliv** (`src/data/simulatedChurchLife.ts`) er en ren generator med fast frø: samme utgangspunkt gir samme historikk. Alt den lager har ID med `sim-` eller peker på en samling med `sim-`, og `isSimulatedDocument` kjenner det igjen. `src/services/simulationService.ts` skriver og fjerner det; en ny simulering fjerner den gamle først.
- **Diagrammene** er tegnet med HTML og Tailwind, uten diagrambibliotek. Seriefargene (`--viz-1`, `--viz-2`) og statusfargene (`--studio-good`, `--studio-warn`, `--studio-bad`) er definert for lyst og mørkt innhold i `src/index.css`, og statusen vises alltid med ikon og ord.

### Moduler
- **To ord.** En *produktmodul* er det en menighet har eller ikke har («Analyse»). Et *tillegg* (`addon` i koden) er en del av en modul som slås på for seg («Analysebord»). Produktmodulene og delene deres står i `src/pages/admin/addons.ts`. En modul uten deler er planlagt, og bare et navn.
- **Hva som er på**, lagres i ett dokument, `cms_settings/addons` (`recordType: "addons"`, ett felt per tillegg), og skrives med sammenfletting, så to som velger samtidig, ikke overskriver hverandre (`src/services/addons.ts`). Et tillegg som ikke er nevnt, er av. Dokumentet er ikke innhold: `datasetService` verken laster det ned eller tømmer det.
- **Ett sted å spørre.** `CmsProvider` følger dokumentet og gir `addons` og `addonsState` til alle flater. All kode spør `isAddonOn(addons, id)` (`src/utils/addons.ts`). Ingenting mellomlagres i nettleseren, og ingenting er på før databasen har svart.
- **Tre steder følger listen**, uten å kjenne det enkelte tillegget: menyen (`addonMenuSections` i `StudioSidebar.tsx`), siden Moduler (`tabs/AddonsTab.tsx`) og sperren foran en fane (`AddonGate.tsx`, lagt rundt hver fane i `AdminStudio.tsx`). En fane som hører til et tillegg som er av, tegnes ikke, så den verken leser eller teller.
- **Det et tillegg styrer utenfor admin**, spør samme sted: nettsiden teller besøk bare når `visitCounting(addons, settings)` sier `"counted"` (`src/utils/siteTraffic.ts`).
- **Tilgang kommer oppå valget.** I dag er alt som finnes, tilgjengelig. Når en menighet skal ha noen moduler og ikke andre, legges det til ett lag: hva menigheten *har* (satt av leverandøren), i tillegg til hva den *har slått på*. `CmsProvider` gir da bare videre det som er både tildelt og valgt, så menyen, sperren og tellingen følger med uten endring. Laget krever innlogging, og regler som lar bare leverandøren skrive tildelingen.

### Givertjeneste
- **Egne rettigheter.** Rollene på personen gir ingenting. `givingAccess/<e-postadresse>` sier hvem som har Oversikt, Budsjett, Givere og Tilganger. Reglene (`givingMay`) krever dessuten at kontoen står i `logins` for samme person, at økten er innlogget med Google, at Google-id-en er den tilgangen ble tatt i bruk med, og at modulen er på. En administrator kan stenge en tilgang (slette personen eller innloggingen, slå av modulen), men ikke åpne en.
- **Historikk håndhevet av reglene.** En giver, avtale eller gave har en `version`, og skrivingen avvises uten en ny post i `givingEvents` med dokumentet slik det ble. Tilganger har samme ordning i `givingLog`. Ingenting av dette kan endres eller slettes. Reglene tåler få oppslag per sending, så hver gave lagres for seg.
- **Utenfor resten.** Samlingene er ikke i `ALL_COLLECTIONS`, datasett eller testdata. Demoen har dem under hver menighet, og nullstillingen fyller dem (`src/data/demoGiving.ts`).
- **Regeltestene** kjøres på GitHub (`.github/workflows/sjekk.yml`, jobben `regler`).

### Testing av datalaget
`tests/data-provider.test.tsx` og `tests/cms-provider.test.tsx` kjører `FirebaseDataProvider` og `CmsProvider` mot den ekte Firestore-klienten, koblet fra nettet (`tests/support/offlineFirestore.ts`). `tests/member-flow.test.tsx` gjør det samme med det et medlem ser og gjør: ta en oppgave, svare på en forespørsel, melde forfall. Testene ser dermed det samme som appen: en skriving når listene gjennom lytterne. Ingenting sendes til en server.

## CMS-et
Nettsiden bygges av fem samlinger: `cms_pages`, `cms_news`, `cms_sermons`, `cms_staff` og ett innstillingsdokument i `cms_settings`.

- **Sider og meny.** `src/utils/menu.ts` bygger sidetreet (to nivåer), den offentlige menyen og adressen til en side. `isPagePublished` avgjør om en side er synlig: ikke kladd, og ikke planlagt fram i tid. Den brukes av både menyen og `PublicStaticPage.tsx`.
- **Innhold.** `content` er tekst med blokker (`:::callout`, `:::media-left`, `:::grid`, `:::quote`, `[Knapp: …](…)`). `CmsContentRenderer.tsx` tolker teksten og tegner faste komponenter. Innholdet settes aldri inn som HTML. Syntaksen står i kapittel 8.3 i `PRODUKTDOKUMENTASJON.md`.
- **Bilder.** `compressImageFile` i `src/utils/imageUpload.ts` skalerer et opplastet bilde ned og gjør det om til tekst, som lagres i sidens `heroImage`.
- **Design.** De offentlige sidene bruker to temafarger, `primary-*` og `accent-*` (`bg-primary-700`, `text-accent-300`), som er definert i `src/index.css`. `getThemeCssVariables` i `src/utils/themeUtils.ts` gjør temaet om til CSS-variabler: elleve toner av hver farge, sidens bakgrunn, skriftene og Tailwinds avrundinger (`--radius-xl` …). Variablene settes på den offentlige layouten i `App.tsx` sammen med klassen `site-theme`, og alt innenfor følger da temaet. Forhåndsvisningene i admin bruker samme funksjon og samme klasser, så de viser det nettsiden faktisk får. Valgene i en innholdsmodul lagres som tekst i modulen på siden (`src/utils/modulePresentation.ts`); for «Hva skjer» leses antall, utvalg, oppsett og hva kortet viser av `src/utils/whatsOn.ts`, som både nettsiden og redigeringen bruker. Tidligere versjoner av sider og nyheter tas vare på i `cms_settings` med merket `contentVersion` (`src/utils/contentVersions.ts`), og bilder lastes opp til Firebase Storage under `media/` (`services/mediaStorage.ts`); bilder som ligger som tekst i dokumentene, finnes og flyttes med `src/utils/storedImages.ts`. Tonene bygges i `src/utils/colorScale.ts`: lysheten på hvert trinn er fast (OKLCH), fargetonen kommer fra fargen som er valgt, og varme farger går mot gult når de blir lysere. Dermed holder kontrasten for alle fargevalg. `tests/site-theme.test.ts` feiler hvis en offentlig side bruker `indigo-*` eller `amber-*` som fast farge. Tittelen på forsidens toppbilde kan ha en egen skrift (`heroTitleFont` i `src/utils/heroLayout.ts`). Skriftfilene ligger i `public/skrifter` (latinske bokstaver, æ, ø og å med), og forsiden legger bare regelen for den valgte skriften i siden, så nettleseren henter bare den.
- **Søk og deling.** `src/utils/siteSeo.ts` avgjør hva hver adresse sier om seg selv: `seoForPath` finner siden, artikkelen eller den innebygde siden bak adressen, og `resolvePageSeo` fyller inn det som mangler (ingressen for en manglende beskrivelse, hovedbildet for et manglende delebilde). Samme regler brukes to steder. Serveren (`sendApp` i `server.ts`, med `server/pageMeta.ts`) skriver resultatet inn i `index.html` før den sendes, slik at tjenester som viser en lenke uten å kjøre appen, ser det. Nettleseren (`useSiteSeo` i `App.tsx`, med `injectPageSeo` i `src/utils/seoUtils.ts`) holder fanetittelen i takt når man går fra side til side. Serveren leser sider, nyheter og innstillinger på nytt hvert minutt i bakgrunnen, og holder aldri en side tilbake for å vente på databasen. En adresse uten publisert side får status 404 og `noindex`.

## Offentlig API
`server.ts` leser `gatherings` og `groups` og sender dem gjennom rene funksjoner i `server/publicApi.ts`. Bare hvitelistede felt slipper ut. Medlemslister og kontaktinformasjon eksponeres ikke.

| Endepunkt | Innhold |
|---|---|
| `GET /api/offentlig/arrangementer` | Kontrakt v1, tider med norsk offset (`+01:00` / `+02:00`) |
| `GET /api/public/gatherings`, `/groups`, `/recurring`, `/all` | Utvidet v1.1-format |

Kontrakten for eksterne lesere står i **[INTEGRASJON-MENIGHETSPLAN.md](INTEGRASJON-MENIGHETSPLAN.md)**.

## E-post og nyhetsbrev
E-post sendes av funksjonen `/api/epost` på Vercel (`server/emailSending.ts`) gjennom Resend. Nettleseren sier hvilken mottakergruppe, aldri hvilke adresser: funksjonen leser registeret som den som er logget inn, og reglene slipper bare en administrator til. Mottakerne regnes ut i `src/utils/emailRecipients.ts`, både i nettleseren (for antallet) og i funksjonen.

Knappen kan føre til en semesterplan: `EmailDraft.planId` er planen og finnes bare når `link` er `semesterplan`. `emailButtonUrl` i `src/utils/emailMessage.ts` bygger adressen, med samme sti som `semesterPlanPath` (skrevet ut der, så serverbundlen ikke tar med hele `semesterPlan.ts`). Serveren leser `cms_settings/<planId>` før noe sendes, også ved prøven, og refuserer med `no-plan` når planen ikke finnes. `api/epost.js` er bygget av `npm run build:api` og må bygges på nytt etter endringer i serveren.

Innloggingslenken i e-posten (`loginLinks` i forespørselen, «Logg mottakerne rett inn med knappen») er bygget slik:

- **Lenken.** `makeLoginToken` i `server/loginLinkToken.ts` lager et token: base64url av `{p: personId, e: avtrykk av adressen, x: utløp}`, med en HMAC-SHA256 over den delen. Nøkkelen er en SHA-256 av den private nøkkelen i tjenestekontoen, så et nytt nøkkelpar gjør alle lenker ugyldige. `buttonUrl` i `renderEmail` settes av `loginLinkUrl` i `src/utils/loginLink.ts`: `/lenke?til=<sti>#<token>`. Tokenet står i fragmentet, som nettleseren aldri sender til serveren, og `/lenke` fjerner det fra adressen med én gang.
- **Hvem får den.** `sendEmail` i `server/emailSending.ts` lager en lenke bare for den som er den eneste personen i registeret med adressen, og som ikke er administrator eller nettredaktør. Nyhetsbrev og «ingen knapp» avvises med `bad-request`. Uten tjenestekonto for denne installasjonen avvises med `no-login-links`.
- **Innlogging.** `/lenke` (`src/pages/LoginLinkPage.tsx`, utenfor innloggingen) sender tokenet til `/api/innlogging` (`server/vercel/innlogging.ts`, pakket i `api/innlogging.js`), via `src/services/loginLink.ts`. `redeemLoginLink` i `server/loginLinkRedeem.ts` leser personen som tjenestekontoen, sjekker at adressen fortsatt er den lenken ble sendt til, finner eller lager kontoen med `findUserByEmail` / `createUser` i `server/serviceAccount.ts`, og svarer med et custom token. Nettleseren logger inn med `signInWithLoginLink` (`src/services/auth.ts`), og `SessionGate` slipper inn personen som vanlig.
- **Ingen regelendring.** Databasereglene er ikke endret: tjenestekontoen går utenom dem, og innloggingen er en vanlig Firebase-konto med bekreftet adresse.
- **Innlogging-fanen i admin.** `/api/kontoer` (`server/accountList.ts`, pakket i `api/kontoer.js`) gir kontoene med `lastLoginAt` og `lastUsedAt` (Firebase `lastRefreshAt`). `overviewOf` i `src/utils/accountOverview.ts` matcher dem mot registeret. Ingenting lagres. Demoen bruker `src/data/exampleAccounts.ts`.
- **Aktivitet i admin.** `tabs/ActivityTab.tsx`: gruppene regnes ut av `leaderOverviewOf` (`src/utils/leaderOverview.ts`, vist i `tabs/activity/LeaderOverviewSection.tsx`), og hendelsene av `activityFeedOf` (`src/utils/activityFeed.ts`) fra tildelinger, medlemsforslag, gruppemeldinger og programendringer. Ingenting lagres. Demoen får oppdiktede tidspunkter på tildelingene fra `src/data/exampleStamps.ts`.
- **Aktivitet per dag.** `tabs/dashboard/ActivityPerDayCard.tsx` på Oversikt: dagssummene fra `useLoginCounts` (åpnet Min side) og hendelsene fra `activityFeedOf`, talt per norsk dag av `activityPerDay` (`src/utils/activityPerDay.ts`). Demoen bruker `src/data/exampleDayCounts.ts`.
- **Ingen `firebase-admin`.** Tjenestekontoen brukes med `node:crypto` (JWT signert med RS256, `signJwt`) og vanlige `fetch`-forespørsler, som resten av serverkoden. Det holder pakken liten og gjør `api/innlogging.js` enkel å pakke.

Mottakergruppen «persons» er personene som sendes med i forespørselen (`onlyPersonIds`), og brukes til e-post til alle som er med på et arrangement (`src/utils/gatheringMail.ts`). Den er aldri et nyhetsbrev, og serveren sender bare til dem som finnes i registeret og er nevnt. Mottakerne «members» og «everyone» er nyhetsbrevet (`isNewsletter`). Det har toppbildet og en avmeldingslenke. Avmeldingen er bygget uten innlogging og uten en egen nøkkel hos Vercel: hver mottaker får en tilfeldig `newsletterToken` på personen (skrevet av funksjonen med administratorens innlogging), lenken bærer den, og siden `/avmelding/<nøkkel>` skriver ett dokument med nøkkelen som navn i `newsletterOptOuts`. Regelen lar hvem som helst opprette et slikt dokument med bare tidspunktet i, og bare en administrator liste eller slette dem. Funksjonen leser dem før et nyhetsbrev sendes, og hopper over adressene. Toppbildet ligger som tekst i `cms_settings/newsletter-banner`, som alle kan lese, og funksjonen `/api/nyhetsbrevbilde` (`server/newsletterBanner.ts`) gir det ut som et vanlig bilde, fordi e-postprogram sjelden viser et bilde som ligger inne i e-posten.

## Hva som er offentlig
Tre regler avgjør hva en besøkende ser, og hver av dem ligger ett sted:

- **Samlinger:** feltet `visibility` (`intern`, `offentlig`, `fremhevet`) er eneste bryter. Både de offentlige sidene og API-et leser det gjennom `isPubliclyVisible` i `src/utils/visibility.ts`, og alt som skriver bruker `visibilityFields`. `isPublic` lagres bare som et speil for eldre dokumenter. `src/utils/gatherings.ts` avgjør resten: hva som er en gudstjeneste (`isWorshipService`), hva som er kommende, og hvilken samling forsiden løfter fram (`pickHighlight`): en fremhevet samling først, ellers neste gudstjeneste, ellers det som kommer først. En avlyst samling løftes aldri fram.
- **Grupper:** en gruppe vises utad til en administrator fjerner krysset «Vis gruppen på nettsiden» (`isPublic: false`). `isGroupPublic` brukes av `/fellesskap`, `/lederskap` og API-et, som da verken gir fra seg gruppen eller møtetiden dens.
- **Personer:** en person vises bare når `isPublicProfile` er satt og et samtykke er registrert (`consentToPublishGivenAt`, `consentGivenBy`). `src/utils/publicProfile.ts` gir da navn, tittel utad og kontaktinfo utad. Privat telefon og e-post er aldri med. Samtykket registreres på personkortet i admin, og fjernes når krysset tas bort.

## Kjente avvik fra målbildet
`PRODUKTDOKUMENTASJON.md` beskriver hvor løsningen skal, og kapittel 14 der sier i hvilken rekkefølge. Koden er ikke der ennå på disse punktene:

| Område | Mål | I dag |
|---|---|---|
| Innlogging | Brukere logger inn; roller styrer tilgang | Levert for skjermene (se Innlogging og roller). I en menighets egen database håndheves rollen av reglene, gjennom `logins`: ett dokument per e-postadresse, som sier hvilken person kontoen er og om personen er administrator (`src/utils/logins.ts`) |
| Sikkerhetsregler | Bare admin endrer offentlige profilfelt; medlemmer endrer bare sitt eget | Skrevet i `firestore.rules` og `storage.rules` 12. oktober, og prøvd mot Firebase sine lokale emulatorer (`rules-tests/`). Ikke publisert i noen database. Demoen har `firestore.demo.rules`, som er åpne |
| Regler i drift | Reglene i `firestore.rules` er de som gjelder | Ingen database har dem ennå. Tjenesteroller, oppmøtetall, maler og besøkstall ligger i `cms_settings` med `recordType`, og reglene kjenner merkene |
| Besøkstall | En egen samling der en besøkende bare kan legge til i dagens summer, og bare administratorer kan lese og slette | Dagene ligger i `cms_settings`. De lukkede reglene lar en besøkende legge til i dagens dokument og ingenting annet, men kan ikke se hvor mye som legges til |
| Moduler | En menighet har de modulene den er tildelt, og slår dem av og på selv | Alle tillegg som finnes, kan slås på av hvem som helst i admin. Tildeling per menighet finnes ikke. Kalender og Meldinger er brytere fra før, lagret i nettleseren |
| Personvern på nettsiden | Besøkende får bare offentlige data | Sidene viser bare personer med samtykke, og laster ikke oppgaver, tildelinger, meldinger eller oppmøte. Hele personregisteret lastes likevel til nettleseren; det kan først stenges med innlogging og strammere regler |
| Bli med i en gruppe | En besøkende kan melde interesse for en gruppe | `/fellesskap` viser hvem man kan kontakte. Det finnes ikke noe skjema som lagrer en henvendelse; det krever en egen samling, regler og et sted lederen kan lese dem |
| Bilder | Bilder ligger i en bildelagring | Et opplastet bilde lagres som tekst i sidedokumentet. Alle sider lastes til alle besøkende, og kopien i `localStorage` (ca. 5 MB) rekker bare til et titalls bilder |
| Kladder | Bare administratorer får kladder og planlagte sider | Alle sider leveres til nettleseren, og skjules i visningen |
| Stab | Én kilde for mennesker som vises utad | `/lederskap` bruker personregisteret med samtykke. `/om-oss` viser `cms_staff`, en egen liste uten samtykkelogg |
| Forsiden | Alt innhold kommer fra CMS-et | Tre infobokser, fellesskapsseksjonen og gaveteksten står i `PublicHomePage.tsx`, og standardtekstene i innholdsmodulene (`src/utils/modulePresentation.ts`) passer ikke alle menigheter |
| Forfall med grunn | Medlemmet skriver en grunn, lederen ser den | Valg: grunnen lagres ikke. Opplysningen kan være privat, og tas muntlig |
| Filstørrelse | Én komponent per fane/modal | Gjort for alle sidene over 1 000 linjer. Størst nå er redigeringsskjemaet for sider (`PageEditModal.tsx`, ca. 750 linjer) og gruppekortet i admin (`AdminGroupDetailPage.tsx`, ca. 650) |
| Lasting | Admin og CMS lastes først når de åpnes | Offentlige ruter er statiske; admin, Min side og faner lastes ved behov. Firebase-klienten lastes på alle besøk (~710 KB) |
| Gruppemeldinger | Testverktøyet på husfellesskapssiden sier at et nytt medlem ikke skal se eldre meldinger | Innmeldingsdato lagres (`memberJoinedAt`), men brukes ikke: et medlem ser alle meldingene i gruppen |
| Nivåer | Hvert nivå viser bare sitt på alle flater, og leverandøren setter nivået for en menighet | Bare menyen og fanene i admin følger nivået. Hos en menighet er nivået alltid Menighetsplan, og bare demoen kan vise Menighetsplattform |
| Modulbrytere | Kalender og meldinger slås av og på for hele menigheten | Valget lagres bare i nettleseren til den som endrer det |
