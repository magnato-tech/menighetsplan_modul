import type { StudioTab } from "../studio";
import type { StudioArea } from "../studioAreas";

// Hjelp in the admin: one article per task, in the order of the admin menu. Each has the way there,
// a picture from the demo, a few short steps, and a line on what is good to know or to watch out for.
// A button or field is written **like this**, as it is named in the app, and shown in bold; a test
// checks that each such name is found in the app, so the help never points to a button that is gone.

export interface HelpArticle {
  id: string;
  title: string;
  /** The way there, as in the menu: «Nettside → Aktuelt & Nyheter». */
  hvor: string;
  /** One sentence: what the task is for. */
  intro: string;
  steg: string[];
  /** The most useful thing to know, in one to three sentences. */
  godt?: string;
  /** Only where something can go wrong. */
  passPa?: string;
  /** Articles that belong together. */
  seOgsa?: string[];
  /** The admin tabs whose help opens on this article. */
  tabs?: StudioTab[];
  /** Shown only while this add-on module is on, as its tab is. */
  addon?: "analysebord" | "nettsidebesok" | "givertjeneste" | "utleie";
  /** Without a picture: the tab is not in the demo, where the pictures are taken. */
  utenBilde?: boolean;
}

export interface HelpSection {
  title: string;
  items: HelpNavItem[];
}

export type HelpNavItem =
  | { kind: "article"; article: HelpArticle }
  | { kind: "menu"; title: string; articles: HelpArticle[] };

// ---------------------------------------------------------------- Kom i gang

const losningen: HelpArticle = {
  id: "losningen",
  title: "Én nettside, tre visninger",
  hvor: "Hele løsningen",
  intro:
    "Menigheten har én nettside, på sin egen adresse. Det dere legger inn i admin én gang, vises der det hører hjemme: for alle, for medlemmene og for gruppene. Det er ingen app å laste ned, og ingen egen side å huske.",
  steg: [
    "For alle: nettsiden med sider, nyheter, taler og arrangementene fra kalenderen. Den tilpasser seg telefon, nettbrett og PC.",
    "For medlemmene: den som trykker **Logg inn** på nettsiden, kommer til **Min side** med sine oppgaver, sine grupper, kalenderen og **Gudstjenester**. Min side er en del av nettsiden, ikke en egen app.",
    "For gruppene: en leder eller nestleder ser mer på Min side, men bare for sine egne grupper: bemanningen under **Mine grupper**, forfall som **Må fylles** og en rød eller gul prikk i kalenderen der gruppa mangler folk.",
    "Admin er ikke en fjerde visning, men stedet der alt legges inn. Et arrangement legges inn én gang i **Kalender**, og vises på nettsiden, på Min side og i bemanningen.",
    "Alt er moduler. Under **Moduler** slår dere av det menigheten ikke bruker, så blir siden enklere, og på igjen når det trengs. Ingenting slettes.",
    "Adressen virker også uten nettsiden: velger menigheten **En annen nettside** under **Menighetens hjemmeside**, går adressen rett til Min side, med innlogging foran.",
  ],
  godt:
    "Admin har to brukernivåer. En administrator ser alt, også personregisteret og planleggingen. En nettredaktør ser bare nettsidedelen: sider, nyheter, taler, bilder, design og innstillinger. Nivået settes på personen under Personer.",
  seOgsa: ["kom-i-gang", "min-side", "moduler", "flater"],
  utenBilde: true,
};

const minSide: HelpArticle = {
  id: "min-side",
  title: "Min side for frivillige og ledere",
  hvor: "Nettsiden → Logg inn → Min side",
  intro: "Det frivillige og ledere ser når de har logget inn. Ingen app og ingen egen nettside: det er menighetens egen nettside, med det som er deres.",
  steg: [
    "Fire faner: **Mine oppgaver**, **Mine grupper**, **Kalender** og **Gudstjenester**. De står nederst på telefonen, øverst på nettbrett og i en meny til venstre på PC. En del som er slått av under Moduler, vises ikke.",
    "**Mine oppgaver**: forespørsler, ledige oppgaver og semesterplanen. Den frivillige svarer med ett trykk.",
    "**Gudstjenester**: de neste gudstjenestene, med hvem som har sagt ja til hva. Egne oppgaver er uthevet.",
    "Leder eller nestleder: gruppene en leder, står øverst under **Mine grupper**, med bemanningen på neste aktivitet. Et trykk på aktiviteten åpner planleggingen.",
    "Forfall i egne grupper står som **Må fylles** på Mine oppgaver. **Finn noen** åpner planleggingen, der plassen fylles.",
    "I **Kalender** kan du velge **Alle**, **Gudstjenester** eller **Mine grupper**. En leder ser en rød prikk der gruppa mangler folk. På nettbrett og PC er kalenderen en måned; trykk på en dag for å se hva som skjer.",
  ],
  godt:
    "På PC står gruppene og gudstjenestene i tre kolonner, grupperommet viser aktiviteter, chat og deltakere side om side, og kjøreplanen har bemanningen ved siden av programmet. Vil noen ha Min side som et ikon på telefonen, velger de «Legg til på startskjermen» i nettleseren. Ikonet åpner Min side. Det finnes ingen egen side for gruppeledere lenger: rollen bestemmer hva Min side viser.",
  seOgsa: ["losningen", "moduler", "bemanning"],
};

const komIGang: HelpArticle = {
  id: "kom-i-gang",
  title: "Slik er admin bygget",
  hvor: "Menyen til venstre",
  intro: "Admin har to deler: Planlegging, der arrangementene og de frivillige ligger, og Nettside, der nettsiden lages.",
  steg: [
    "Velg **Planlegging** eller **Nettside** øverst i menyen. Menyen under viser fanene i den delen.",
    "Under Nettside: **Sider & Innhold** for menyen og sidene, **Aktuelt & Nyheter**, **Taler & Prekener**, **Lederskap & Stab**, **Mediebibliotek**, **Tema & Designsystem**, **Nettside-innstillinger** og **Arrangementer på nettsiden**. Under Planlegging: **Kalender**, **Trenger oppfølging**, **Grupper & Husfellesskap**, **Personer**, **Maler**, **Årshjul**, **Send e-post** og **Roller**.",
    "Trykk **‹‹** øverst i menyen på PC, så blir den bare ikoner. Den brettes også sammen mens du redigerer en side.",
    "På telefon åpnes admin på **Oversikt**: først neste gudstjeneste, så valget mellom Planlegging og Nettside, og så menyen som en liste.",
    "**Åpne offentlig nettside** viser nettsiden i en ny fane. **Gå til Min Side** viser din egen side som frivillig.",
  ],
  godt: "Admin er lys som standard. Solen ved Admin-overskriften bytter innholdet mellom lyst og mørkt, og knappen nederst i menyen, **Lys meny** eller **Mørk meny**, bytter selve menyen. Arrangementene legges inn én gang, i kalenderen under Planlegging, og vises på nettsiden av seg selv.",
  passPa: "Er **Menighetens hjemmeside** satt til **En annen nettside** under **Flater i løsningen** (Database og Testdata), står bare Planlegging i admin. Er **Min side** slått av, får frivillige beskjed om at den ikke er i bruk.",
  seOgsa: ["losningen", "nytt", "tips", "flater"],
  tabs: ["dashboard"],
};

const nytt: HelpArticle = {
  id: "nytt",
  title: "Nytt i høst",
  hvor: "Nettside, Min side og Planlegging, hver på sitt sted",
  intro: "Det som er nytt høsten 2026. De seks første punktene gjelder nettsiden og Min side, de seks neste planleggingen.",
  steg: [
    "**Historikk** i redigeringen av en side eller en nyhet henter fram en tidligere versjon.",
    "Trykk på en seksjon i forhåndsvisningen, så åpnes den i redigeringen. Endringene vises med en gang.",
    "Har du endret noe uten å lagre, står det **Ikke lagret** ved fanen i menyen, og admin spør før du går.",
    "Nettsidens meny viser **Logg inn** for gjester og **Min side** for den som er logget inn. Min side har menighetens logo og farger.",
    "Gruppeleder-siden er borte. En leder finner gruppene sine og forfall på Min side.",
    "**Gudstjenester** på Min side viser hvem som gjør hva på de neste gudstjenestene.",
    "**Semesterplan** under Kalender: frigi planen for et semester, så går teamene gjennom arrangementene på Min side ett om gangen.",
    "**Bemanning** har et kort per team med tall for bekreftet, venter og ledig. Programmet står ved siden av teamene på stor skjerm, og kan foldes sammen.",
    "**Moduler** har fått en del for Min side: Grupper, Gruppechat, Husfellesskap, Tjeneste og bemanning, Semesterplan, Gudstjenesteplan og Kalender kan slås av hver for seg.",
    "**Notater** på et arrangement, **E-post til alle som er med** og **Melding til teamene** ligger øverst på arrangementet.",
    "**Fra kirkens kalender** i Kalender: arrangementer kan hentes inn fra kirkens kalender (iCal).",
    "**Flater i løsningen** under Database og Testdata: slå av **Min side**, og velg under **Menighetens hjemmeside** om den er **Nettsiden her** eller **En annen nettside**. Ingenting slettes. Velger dere en annen nettside, går adressen rett til Min side.",
  ],
  seOgsa: ["losningen", "min-side", "moduler", "semesterplan", "bemanning", "flater"],
  utenBilde: true,
};

const tips: HelpArticle = {
  id: "tips",
  title: "Seks tips for den som redigerer",
  hvor: "Gode vaner",
  intro: "Det som gjør nettsiden god å lese, og arbeidet lett å holde i orden.",
  steg: [
    "Se på mobil: de fleste leser på telefonen. Velg **Mobil** i forhåndsvisningen.",
    "Korte avsnitt: én tanke per avsnitt, og en overskrift der det skifter.",
    "Bilder som passer: liggende bilder, og bare personer som har sagt ja.",
    "Én kilde: arrangementer legges inn i kalenderen, ikke skrives på en side.",
    "Gi nyheter en siste dag, så går de ut av forsiden av seg selv.",
    "Lagre ofte. Lagret noe feil, finner du det igjen under **Historikk**.",
  ],
  godt: "Valget mellom lyst og mørkt gjelder bare admin. Nettsidens farger velges under Tema & Designsystem.",
  seOgsa: ["kom-i-gang"],
  utenBilde: true,
};

// ---------------------------------------------------------------- Nettside: Sider & Innhold

const siderSidetre: HelpArticle = {
  id: "sider-sidetre",
  title: "Menyen og sidene",
  hvor: "Nettside → Sider & Innhold → Sidestruktur",
  intro: "Sider & Innhold har to visninger. I **Rediger** arbeider du med innholdet på én side. I **Sidestruktur** ordner du menyen: hovedfaner med underfaner, i den rekkefølgen de står på nettsiden.",
  steg: [
    "**Sider & Innhold** åpner alltid Sidestruktur. Bytt til **Rediger** øverst for å arbeide med innholdet på én side.",
    "Dra en side for å flytte den, eller bruk pilene opp og ned.",
    "Den runde **+** øverst lager en ny hovedfane. **+ Underfane** på en fane lager en side under den. Kopier-knappen lager en kopi som kladd. Den nye siden åpnes i Rediger.",
    "Trykk på statusen for å publisere en side eller sette den til kladd. Før en side tas bort fra nettsiden, blir du spurt.",
    "Trykk **I toppmeny** eller **I meny** for å ta siden ut av menyen, og trykk igjen for å vise den. Siden finnes fortsatt på sin adresse. Under en side med undersider står linjen «Oversikt»: slå av **Vis i menyen** der, så blir siden bare en overskrift som åpner listen med undersidene.",
    "**Rediger** på en rad åpner siden i Rediger. Øyet viser siden i ny fane, også en kladd.",
  ],
  godt: "Menylinjen øverst er nettsidens meny: trykk en fane, så ruller listen dit. **Kollaps alle** og **Utvid alle** viser eller skjuler underfanene.",
  seOgsa: ["sider-redigere", "sider-publisering"],
  tabs: ["cms-sider"],
};

const siderRedigere: HelpArticle = {
  id: "sider-redigere",
  title: "Redigere en side",
  hvor: "Nettside → Sider & Innhold → Rediger",
  intro: "Redigeringen viser sidens seksjoner, feltene til den du har valgt, og nettsiden slik den blir.",
  steg: [
    "Sider & Innhold åpner i **Rediger**, med siden du redigerte sist, eller Forsiden. Trykk en fane i menylinjen over redigeringen for å gå til en annen side. På smal skjerm velger du siden i listen **Side**. Adminmenyen til venstre blir smal med bare ikoner, så redigeringen får plass. **››** øverst åpner den igjen.",
    "**⋯** ved Historikk har **Kopier siden** og **Slett siden**. **×** lukker siden og går til Sidestruktur.",
    "Velg **Rediger**, **Begge** eller **Forhåndsvis**. Begge viser nettsiden ved siden av feltene. Dra streken mellom feltene og nettsiden for å gjøre feltene bredere, og dobbeltklikk på den for standard. De tre A-ene øverst gjør teksten i feltene større.",
    "Listen **Seksjoner** viser alt på siden: sideinnstillinger, toppbildet, hver blokk, søk og deling, og publisering. Trykk på en seksjon, så vises bare feltene til den, og forhåndsvisningen viser den.",
    "Dra en blokk i listen for å endre rekkefølgen. Øyet ved en blokk skjuler den på nettsiden uten å slette den. **Legg til blokk eller modul** nederst setter inn tekst, bilde eller en ferdig modul.",
    "Trykk på en seksjon i forhåndsvisningen, så åpnes feltene til den.",
  ],
  godt: "Er skjermen smal, står seksjonene under hverandre, og **Gå til seksjon** øverst hopper dit. **‹‹** i listen skjuler den. Da blir den en smal stripe til venstre, og **››** øverst der viser den igjen. Se siden som **Desktop**, **Nettbrett** eller **Mobil**.",
  passPa: "Et nytt bilde vises i forhåndsvisningen først etter lagring. Det står en melding over forhåndsvisningen når det er slik.",
  seOgsa: ["sider-innhold", "sider-lagre"],
};

const siderInnhold: HelpArticle = {
  id: "sider-innhold",
  title: "Tekst og blokker",
  hvor: "Nettside → Sider & Innhold → Rediger → Rediger innhold",
  intro: "En side er bygget av blokker. Teksten i en blokk skrives slik den skal se ut, med knapper over feltet.",
  steg: [
    "Trykk på tittelen eller teksten i en blokk, eller **Rediger innhold**.",
    "Skriv i feltet **Tekst**. Merk ord og trykk **Fet**, **Kursiv** eller **Lenke**.",
    "I en tekstblokk lager **Overskrift** og **Underoverskrift** overskrifter, og **Punktliste** og **Nummerert liste** lister.",
    "**Lenke**: merk ordene, skriv adressen eller velg en side, og trykk **Bruk**.",
    "Forhåndsvisningen viser teksten med en gang. Trykk **Ferdig**, og lagre siden til slutt.",
    "Under feltene står **Utseende** (bakgrunn, hvit tekst og luft) og **Når den vises** (Vis fra og Vis til). Lukket viser de hva som er satt. En blokk med periode får et merke i Seksjoner, og den kommer og går på nettsiden av seg selv.",
  ],
  godt: "Skriv / på en tom linje i en tekstblokk for å gjøre den til overskrift eller liste. I bilde med tekst, infoboks og kort er det bare Fet, Kursiv og Lenke, fordi nettsiden bare viser det der. **Vis som tekst** viser tegnene (## og -) for den som vil skrive dem selv.",
  passPa: "Har teksten tegn feltet ikke har knapper for, for eksempel et sitat, vises den som vanlig tekst med en melding. Ingenting blir borte.",
  seOgsa: ["sider-redigere", "sider-moduler"],
};

const siderLagre: HelpArticle = {
  id: "sider-lagre",
  title: "Lagre, Historikk og advarselen",
  hvor: "Nettside → Sider & Innhold → Rediger",
  intro: "Siden blir stående åpen når du lagrer, og en tidligere versjon kan hentes tilbake.",
  steg: [
    "Trykk **Lagre** øverst, eller **Lagre side** nederst, eller Ctrl+S. Lukk med X eller **Avbryt**.",
    "Har du endret noe, spør admin før siden lukkes: **Lagre**, **Forkast endringene** eller **Bli her**.",
    "Lagret noe feil? **Historikk** øverst viser de 30 siste versjonene. **Gjenopprett** legger en versjon inn i redigeringen.",
    "Trykk **Lagre** for å beholde versjonen du hentet tilbake.",
  ],
  godt: "Går du til en annen fane, blir det du skrev liggende, og menyen viser **Ikke lagret** ved fanen. **Gå til Min Side**, **Logg ut** og nettleseren spør før noe går tapt. Ble nettleseren lukket likevel, tilbys det ulagrede utkastet neste gang siden åpnes: **Hent tilbake utkastet**. Historikk viser hva hver versjon har annerledes enn nå.",
  seOgsa: ["sider-redigere", "nyheter"],
};

const siderHero: HelpArticle = {
  id: "sider-hero",
  title: "Toppbildet på forsiden",
  hvor: "Nettside → Sider & Innhold → Forside → Rediger → Toppbilde",
  intro: "Toppbildet er det første besøkende ser: bilde, tittel og meny.",
  steg: [
    "Under **Bilder** velger du opptil tre bilder. De toner over i hverandre.",
    "Skriv overskriften i **Tittel i Hero**, og velg høyden under **Høyde på datamaskin**: **Lav**, **Middels** eller **Hele skjermen**. På mobil vises bare overskriften i en tynn linje.",
    "Resten ligger under **Flere valg**: utsnitt og zoom, **Menyen øverst**, **Slør over bildet**, rolig zoom, titler på bilde 2 og 3, størrelse, skrift og stil på overskriften, undertittel, knapper og beskrivelse for skjermleser.",
  ],
  godt: "Undertittel og knapper er av til du huker av **Vis på siden**. Prikker under bildet kommer av seg selv, piler slår du på.",
  passPa: "Et bilde med tekst på kan kuttes i kantene. Bruk helst bilder uten tekst i toppbildet.",
  seOgsa: ["sider-redigere", "innstillinger"],
};

const siderModuler: HelpArticle = {
  id: "sider-moduler",
  title: "Modulene",
  hvor: "Nettside → Sider & Innhold → Rediger → Legg til blokk eller modul",
  intro: "En modul fyller seg selv fra der innholdet hører hjemme: kalenderen, nyhetene, talene eller gruppene.",
  steg: [
    "Trykk **Legg til blokk eller modul**. Finn for eksempel **Neste gudstjeneste**, **Hva skjer**, **Kalender**, **Kart** eller **Bildegalleri**, og trykk **Sett inn denne blokken**.",
    "Trykk **Rediger innhold** på modulen. Endre tittel, merkelapp, tekst, bakgrunnsbilde eller bakgrunnsfarge.",
    "Forhåndsvisningen viser valgene med en gang. Trykk **Ferdig**, og lagre siden til slutt.",
    "**Kart**: skriv adressen og trykk **Finn på kartet**. **Bildegalleri**: legg til bilder fra biblioteket. **Neste gudstjeneste** kan vise en nedtelling med **Vis nedtelling**.",
  ],
  godt: "Innholdet i en modul endres der det hører hjemme: en tale under Taler & Prekener, en nyhet under Aktuelt & Nyheter, et arrangement i kalenderen.",
  seOgsa: ["sider-hvaskjer", "nyheter", "taler"],
};

const siderHvaSkjer: HelpArticle = {
  id: "sider-hvaskjer",
  title: "Hva skjer",
  hvor: "Nettside → Sider & Innhold → Forside → Rediger → Hva skjer → Rediger innhold",
  intro: "Hva skjer viser de neste arrangementene fra kalenderen som kort.",
  steg: [
    "Velg antall og hvilke arrangementer: alle, gudstjenester, fremhevede eller én gruppe.",
    "Velg oppsett: rutenett, liste, karusell, eller ett stort og resten små.",
    "Kryss av for ingress, klokkeslett og sted. Velg **Bevegelse når kortene kommer til syne** og et **Standardbilde**.",
    "Under **Arrangementene som vises nå**: **Bilde og tekst** der det mangler.",
  ],
  godt: "Trykk på et kort i forhåndsvisningen for å åpne Bilde og tekst for det arrangementet. Standardbildet vises bare på arrangementer uten eget bilde.",
  seOgsa: ["forside", "sider-moduler"],
};

const siderPublisering: HelpArticle = {
  id: "sider-publisering",
  title: "Publisering",
  hvor: "Nettside → Sider & Innhold → Rediger → Publisering & Synlighet",
  intro: "Bestem om siden vises, om den står i menyen, og om den skal vente til et tidspunkt.",
  steg: [
    "**Aktiver publisering** viser siden på nettsiden.",
    "**Vis i offentlig meny** legger den i menyen. Uten den nås siden bare med lenken.",
    "Skal siden komme senere, sett **Publiseringsdato & tidspunkt (Planlegging)**, eller trykk **I morgen 09:00**.",
    "Trykk **Lagre**.",
  ],
  godt: "En kladd vises ikke på nettsiden. En planlagt side kommer av seg selv på tidspunktet.",
  seOgsa: ["sider-sidetre", "sider-sok"],
};

const siderSok: HelpArticle = {
  id: "sider-sok",
  title: "Søk og deling",
  hvor: "Nettside → Sider & Innhold → Rediger → Søkemotoroptimalisering (SEO) & Delingskort",
  intro: "Bestem hva Google viser, og hvordan siden ser ut når noen deler lenken.",
  steg: [
    "Åpne **Søkemotoroptimalisering (SEO) & Delingskort** nederst i redigeringen.",
    "Skriv en kort beskrivelse, eller trykk **Bruk som SEO-beskrivelse** for å bruke ingressen.",
    "Velg et delebilde, eller la det stå tomt, så brukes toppbildet.",
    "Trykk **Lagre**.",
  ],
  godt: "En beskrivelse på 150–160 tegn passer best i Google. Et delebilde som er liggende, vises best på Facebook.",
  seOgsa: ["sider-publisering", "mediebibliotek"],
};

// ---------------------------------------------------------------- Nettside: de andre fanene

const papirkurv: HelpArticle = {
  id: "papirkurv",
  title: "Papirkurv",
  hvor: "Nettside → Papirkurv",
  intro: "En side, nyhet eller tale du sletter, legges i papirkurven i 30 dager, så den kan hentes tilbake.",
  steg: [
    "Når du sletter, blir du spurt om å flytte den til papirkurven. Den forsvinner fra nettsiden med en gang.",
    "Åpne **Papirkurv** for å se det som er slettet, når og av hvem, og når det går for godt.",
    "Trykk **Hent tilbake**. Den kommer tilbake med samme adresse og innhold. En side som ble slettet med undersider, kommer tilbake med dem.",
  ],
  godt: "Etter 30 dager slettes det for godt.",
  seOgsa: ["sider-sidetre", "nyheter"],
  tabs: ["cms-papirkurv"],
};

const forside: HelpArticle = {
  id: "forside",
  title: "Arrangementer på nettsiden",
  hvor: "Nettside → Arrangementer på nettsiden",
  intro: "Gi arrangementene bilde og tekst, og bestem hvilke som løftes fram, vises eller holdes interne.",
  steg: [
    "Arrangementene står etter dato, måned for måned. Knappene øverst viser **Kommende**, **Mangler bilde og tekst**, **Offentlig**, **Kun intern**, **Fremhevet** eller **Tidligere**.",
    "Trykk **Bilde og tekst**. Velg et liggende bilde, og skriv en kort ingress. Trykk **Lagre endringer**.",
    "Trykk på merket under **På nettsiden** for å velge: **Fremhevet** løfter arrangementet fram på forsiden, **Offentlig** viser det i kalenderen, og **Kun intern** skjuler det fra nettsiden.",
    "Er arrangementet laget fra en mal med bilde: **Bruk malens bilde**, eller **Gi dem bildet fra malen** for alle på en gang.",
  ],
  godt: "Bildet vises på kortet på forsiden og på arrangementets egen side. Hvert arrangement i en serie har sitt eget bilde.",
  seOgsa: ["sider-hvaskjer", "arrangementer", "maler"],
  tabs: ["cms-overstyringer"],
};

const nyheter: HelpArticle = {
  id: "nyheter",
  title: "Aktuelt & Nyheter",
  hvor: "Nettside → Aktuelt & Nyheter",
  intro: "Nyheter vises på forsiden og i nyhetslisten, og kan gå ut av seg selv.",
  steg: [
    "Trykk **Ny artikkel**. Skriv tittel, ingress og tekst, og velg kategori og bilde.",
    "Handler nyheten om et arrangement i kalenderen, velg det under **Hører til arrangement (valgfritt)**. Da går nyheten ut dagen etter.",
    "Ellers: sett siste dag i **Vises til og med (valgfritt)**.",
    "Trykk **Lagre artikkel**. I listen viser **Status** om nyheten er publisert, kladd, planlagt eller snart går ut, og knappene øverst viser bare de nyhetene. **Sist endret** sier når og av hvem, og **Historikk** viser tidligere versjoner.",
  ],
  godt: "Lagrer du uten siste dag og uten arrangement, spør admin når nyheten skal gå ut, og foreslår datoen teksten nevner. En nyhet som er gått ut, er merket **Utløpt** i listen, og lenken virker fortsatt.",
  passPa: "En nyhet uten siste dag blir stående på forsiden til noen fjerner den. Velg **Lagre uten siste dag** bare for saker som skal stå.",
  seOgsa: ["sider-lagre", "arrangementer"],
  tabs: ["cms-nyheter"],
};

const taler: HelpArticle = {
  id: "taler",
  title: "Taler & Prekener",
  hvor: "Nettside → Taler & Prekener",
  intro: "Legg en tale inn i talearkivet, med lyd, Spotify eller video.",
  steg: [
    "Trykk **Legg til tale**. Skriv tittel, taler, dato og bibeltekst.",
    "Legg inn lydfil, Spotify-lenke eller video. Én er nok.",
    "Velg gjerne et bilde og en serie, og skriv et kort sammendrag.",
    "Trykk **Lagre tale**. Over listen kan du søke i tittel, taler og bibeltekst, og velge **Serie**, **Taler** eller **År**.",
  ],
  godt: "Den nyeste talen vises på forsiden. YouTube vises uten sporing. En serie gjør det lett å finne taler som hører sammen.",
  seOgsa: ["sider-moduler"],
  tabs: ["cms-taler"],
};

const lederskap: HelpArticle = {
  id: "lederskap",
  title: "Lederskap & Stab",
  hvor: "Nettside → Lederskap & Stab",
  intro: "Vis stab og menighetsråd på nettsiden, hentet fra personregisteret og ledergruppen.",
  steg: [
    "Trykk **Legg til person i staben**, og velg personen fra registeret.",
    "**Rediger personkort**: rolle, bilde og et par setninger.",
    "Registrer samtykket under **Offentlig profil på nettsiden** på personen, under Planlegging → Personer. Da står det **Synlig på nettsiden** på kortet.",
    "Sett inn staben på en side med en personblokk, for eksempel på «Om oss».",
  ],
  godt: "Menighetsrådet hentes fra ledergruppen. Hvem som sitter der, endres under Grupper & Husfellesskap.",
  passPa: "Står det **Mangler samtykke**, vises ikke personen på nettsiden. Registrer samtykket bare når personen selv har sagt ja.",
  seOgsa: ["personer", "grupper"],
  tabs: ["cms-stab"],
};

const mediebibliotek: HelpArticle = {
  id: "mediebibliotek",
  title: "Mediebibliotek",
  hvor: "Nettside → Mediebibliotek, og bildevelgeren i redigeringen",
  intro: "Bildene som kan brukes på nettsiden: de som følger med appen, og menighetens egne.",
  steg: [
    "**Bibliotek**: bilder som følger med appen, med fotograf og kilde. Søk etter for eksempel fellesskap eller høst.",
    "**Last opp nytt bilde**: et bilde fra maskinen. Det gjøres mindre og lagres i bildelageret.",
    "**URL**: lim inn adressen til et bilde på nettet.",
    "Skriv en kort beskrivelse når bildet viser noe viktig. Det leses opp for den som ikke ser.",
  ],
  godt: "Står kortet **Bilder lagret inne i sidene** her, trykk **Flytt til bildelageret**. Sidene ser ut som før, men blir lettere.",
  passPa: "Bruk bare bilder av personer som har sagt ja. Bildelageret kan leses av alle som har lenken.",
  seOgsa: ["sider-sok", "forside"],
  tabs: ["cms-medier"],
};

const tema: HelpArticle = {
  id: "tema",
  title: "Tema & Designsystem",
  hvor: "Nettside → Tema & Designsystem",
  intro: "Farger, skrift og hjørner for hele nettsiden.",
  steg: [
    "Trykk på et av de fem ferdige temaene, eller lag ditt eget.",
    "**Primærfarge (Hovedprofil)** brukes til knapper og meny, **Aksentfarge (Detaljer & Kontraster)** til merker.",
    "Velg bakgrunnstone, skrift og hvor runde hjørnene skal være.",
    "Trykk **Lagre designtema**. Det gjelder hele nettsiden med en gang.",
  ],
  godt: "Teksten blir lesbar uansett farge. **Tilbakestill** tar deg tilbake til slik det var.",
  seOgsa: ["innstillinger"],
  tabs: ["cms-design"],
};

const innstillinger: HelpArticle = {
  id: "innstillinger",
  title: "Nettside-innstillinger",
  hvor: "Nettside → Nettside-innstillinger",
  intro: "Det som gjelder hele nettsiden: navn, logo, kontakt, gaver og sosiale medier.",
  steg: [
    "Navn: menighetens navn, navnet på appen og slagordet. Overskriften og ingressen på forsiden endrer du på selve forsiden: trykk **Åpne Forsiden i Sider & Innhold**.",
    "Logo: **Velg logo**, og eventuelt **Velg lys logo** for menyen over toppbildet.",
    "Kontakt og gaver: adresse, telefon, e-post, kontortid, Vipps, kontonummer og organisasjonsnummer.",
    "Sosiale medier: lim inn lenkene. Trykk **Lagre alle innstillinger**.",
  ],
  godt: "Et felt som står tomt, vises ikke på nettsiden. Farger og skrift ligger under Tema & Designsystem.",
  seOgsa: ["tema", "sider-hero"],
  tabs: ["cms-innstillinger"],
};

const besok: HelpArticle = {
  id: "besok",
  title: "Besøk på nettsiden",
  hvor: "Analyse → Besøk på nettsiden",
  intro: "Hvordan nettsiden brukes: besøk, mest leste sider og hva som bør ryddes.",
  steg: [
    "Velg periode: 7 dager, 4 uker, 3 måneder eller 12 måneder.",
    "Se besøk, mest leste sider og når besøkene kommer.",
    "«Sider som aldri åpnes» og «Adresser som ikke finnes» viser hva som bør ryddes.",
    "«Fører besøket til noe?» teller trykk på telefon, e-post og avspilte taler.",
  ],
  godt: "Tellingen er anonym, uten informasjonskapsler, så ingen samtykkeboks trengs. Slå på at besøk fra din egen nettleser ikke telles.",
  seOgsa: ["moduler"],
  tabs: ["nettsidebesok"],
  addon: "nettsidebesok",
  utenBilde: true,
};

// ---------------------------------------------------------------- Planlegging

const oversikt: HelpArticle = {
  id: "oversikt",
  title: "Oversikt",
  hvor: "Planlegging → Oversikt",
  intro: "Det som skjer framover, og det som må ordnes, på ett sted.",
  steg: [
    "**Kommende arrangementer** viser de neste arrangementene med forfall, ubesatte oppgaver og dem som venter på svar.",
    "Trykk på et arrangement for å åpne bemanningen.",
    "Tallene viser arrangementer framover og det som må ordnes de neste fire ukene.",
    "Hurtighandlingene på PC: **Opprett ny gudstjeneste eller samling**, **Forfall og ubesatte oppgaver** og **Administrer frivillige, ledere og deltakere**.",
    "Administratorer ser kortet **Aktivitet per dag** under tallene: hvor mange som har åpnet Min side, og hvor mange ting som er gjort, per dag. **Se detaljene i Aktivitet** går til siden Aktivitet.",
  ],
  godt: "**Åpne offentlig nettside** og **Gå til Min Side** står i menyen til venstre. På PC står **Min Side** også øverst på Oversikt, ved siden av **Se nettsiden live**, så du raskt ser det menigheten ser.",
  seOgsa: ["bemanning", "oppgaver", "arrangementer", "aktivitet"],
};

const arrangementer: HelpArticle = {
  id: "arrangementer",
  title: "Kalender",
  hvor: "Planlegging → Kalender",
  intro: "Kalenderen er der arrangementene lages. Det som legges inn her, viser nettsiden av seg selv.",
  steg: [
    "Velg **Måned**, **Uke**, **Kort** eller **Tabell**. På mobil står Måned og Kort; trykk på en dag i måneden for å se hva som er den dagen.",
    "Filterknappene **Alle**, **Gudstjenester**, **Husgrupper**, **Tjenestegrupper** og **Andre** velger hva som vises.",
    "Trykk på en ledig plass en dag, eller **+** øverst, for et nytt arrangement. Trykk **Opprett arrangement**.",
    "Trykk på et arrangement for å åpne **Bemanning** og **Program**. **Rediger** endrer eller avlyser det.",
  ],
  godt: "Start fra en mal, så får arrangementet malens program og oppgaver. **Gjenta som serie** lager mange på en gang. Rød prikk betyr at frivillige mangler.",
  seOgsa: ["bemanning", "maler", "forside", "kirkens-kalender"],
  tabs: ["planlegger-samlinger"],
};

const kirkensKalender: HelpArticle = {
  id: "kirkens-kalender",
  title: "Kirkens kalender",
  hvor: "Planlegging → Kalender, og Database og Testdata → Flater i løsningen",
  intro:
    "Når menighetens hjemmeside er en annen nettside (**Menighetens hjemmeside** er **En annen nettside**), kan dere hente arrangementer fra kirkens kalender (iCal) inn i planleggeren. Nye hendelser godkjennes én og én. Endringer fra kalenderen på knyttede arrangementer er forslag: appen endrer aldri et arrangement av seg selv.",
  steg: [
    "Under **Database og Testdata**, i **Flater i løsningen**: velg **Menighetens hjemmeside** → **En annen nettside**, legg inn **Adressen til hjemmesiden (https)** og **iCal-adresse (valgfritt)**, og trykk **Lagre flater**.",
    "Åpne **Kalender**. Panelet **Fra kirkens kalender** har fire faner: **Venter**, **Lagt inn**, **Endret** og **Avvist og slettet**. Tallet i hver fane viser hvor mange rader som gjelder.",
    "Under **Venter** ser dere hva en hendelse ligner på. Trykk **Koble** for å knytte den til et arrangement dere allerede har laget for hand. Trykk **Koble alle forslag** for å koble flere samtidig, fjern haken der det ikke stemmer, og trykk **Koble valgte**. Koblingen endrer bare hvilken hendelse i kalenderen arrangementet hører til, ikke program, oppgaver, bemanning eller notater.",
    "For en hendelse dere ikke har fra før: trykk **Importer** (med mal) eller **Flere valg**. Kryss av **Opprett nye hendelser automatisk ved oppdatering** under Flater i løsningen, hvis forslagene er gode nok. **Avvis** skjuler raden og husker valget.",
    "Et arrangement som kom fra kalenderen og slettes, blir husket under **Avvist og slettet**. Det hentes ikke inn igjen. Der kan dere trykke **Ta inn likevel** for å få det tilbake under **Venter**. Forsvinner en knyttet hendelse fra kirkens kalender, velger dere **Slett** eller **Behold**.",
    "Endringer fra kalenderen på et koblet arrangement vises under **Endret**, med forskjellene. Trykk **Oppdater** for å ta dem inn, **Avlys her også** hvis kalenderen har avlyst, eller **La være** for å beholde appens verdier (raden kommer tilbake hvis kalenderen endrer seg igjen). **Oppdater alle** går gjennom flere. Under **Lagt inn** ser dere hva som er koblet.",
  ],
  godt: "Gudstjenester foreslås med gudstjeneste-mal når tittelen eller tidspunktet tyder på det. Gruppemøter og interne arrangementer røres ikke.",
  passPa: "Sletter dere et arrangement som er koblet til kirkens kalender, slettes også oppgavene og bemanningen på det. Hendelsen i kirkens kalender blir stående.",
  seOgsa: ["arrangementer", "maler", "flater"],
  tabs: ["planlegger-samlinger"],
  // No picture yet: the panel shows only with «En annen nettside» chosen, which the demo cannot show. Take it at a
  // congregation with its own website (scripts/capture-help-screenshots.mjs), then remove this line.
  utenBilde: true,
};

const bemanning: HelpArticle = {
  id: "bemanning",
  title: "Bemanning",
  hvor: "Planlegging → Kalender → et arrangement → Bemanning",
  intro: "Planleggeren for gudstjenester og andre arrangementer: fyll ledige oppgaver og ordne forfall, på PC eller på mobilen.",
  steg: [
    "Hvert team har sitt kort. Tallene i headeren viser bekreftet, venter og ledig. Trykk på teamet for å folde det ut på mobil.",
    "Ved en ledig plass trykker du **Fyll plassen**, og velger **Tildel** (personen er avtalt) eller **Forespør** (den får en forespørsel på Min Side).",
    "Trykk på en person for å sette **Bekreftet**, **Forespurt** eller **Forfall**. Den som har sagt nei, vises under teksten «sa nei» på rollen.",
    "Vil du se bare det som må ordnes, trykk **Vis bare det som må ordnes**.",
    "På en stor skjerm står programmet til venstre ved siden av teamene. Trykk på en post for å se rollen den bruker.",
    "Trenger du plassen, trykk **Fold sammen programmet**, og **Vis programmet** for å få det fram igjen. Valget huskes til neste gang. Menyen til venstre foldes med **‹‹**.",
  ],
  godt: "Trykk på rollenavnet for å se instruksen. Bytte: sett **Forfall** på den som ikke kan, og **Fyll plassen** på samme rolle. **Program** viser kjøreplanen; der endres ikke bemanningen. En gruppeleder ser bemanningen til sine egne grupper. Pilene ved datoen går til forrige og neste samling; trykk på datoen for en liste over dem. Øverst står **Møteleder** og **Taler** med navnene på dem som har sagt ja. Under dem kan du åpne **Notater**. Konvolutten sender **E-post til alle som er med**, og snakkeboblen sender **Melding til teamene**.",
  seOgsa: ["oppgaver", "roller", "min-side"],
};

const oppgaver: HelpArticle = {
  id: "oppgaver",
  title: "Trenger oppfølging",
  hvor: "Planlegging → Trenger oppfølging",
  intro: "Alt som må ordnes på arrangementene som kommer: forfall og ubesatte oppgaver.",
  steg: [
    "Oppgavene står per arrangement, det nærmeste først.",
    "Velg **Må ordnes**, **Venter på svar** eller **Alle**, og **4 uker** eller **Alt som kommer**.",
    "Trykk **Tildel** eller **Forespør** på en oppgave, velg person, og trykk **Fullfør tildeling** eller **Send forespørsel**.",
  ],
  godt: "Tallet i menyen er det som må ordnes de neste fire ukene. Merket **Under 48 t** står når arrangementet er under to døgn unna.",
  seOgsa: ["bemanning"],
  tabs: ["planlegger-oppgaver"],
};

const grupper: HelpArticle = {
  id: "grupper",
  title: "Grupper & Husfellesskap",
  hvor: "Planlegging → Grupper & Husfellesskap",
  intro: "Tjenestegrupper, husgrupper og ledergrupper, med leder, nestleder og deltakere.",
  steg: [
    "Trykk **Opprett ny gruppe**. Skriv navn, velg kategori og leder, og trykk **Opprett gruppe**.",
    "Trykk **Administrer gruppe**. Sett **Leder** og **Nestleder**, og legg til deltakere med **Legg til deltaker**.",
    "Trykk **Lagre endringer**.",
  ],
  godt: "Lederen og nestlederen ser gruppen øverst på Min side, med bemanningen og forfallene, og legger inn oppgavene framover. Ledergruppen er menighetsrådet på nettsiden.",
  seOgsa: ["personer", "lederskap", "min-side"],
  tabs: ["planlegger-grupper"],
};

const personer: HelpArticle = {
  id: "personer",
  title: "Personer",
  hvor: "Planlegging → Personer",
  intro: "Personregisteret: kontaktinfo, tilgang, fravær og offentlig profil.",
  steg: [
    "Velg **Rolle**, **Gruppetype** eller **Gruppe** for å finne for eksempel husgruppelederne, alle ledere eller lederne i én gruppe. Søk, og bytt mellom **Kort** og **Tabell**.",
    "Trykk **Lagre som liste** for å spare utvalget som en liste, eller **Send e-post til utvalget** for å skrive til dem nå.",
    "Åpne personen. Feltene ligger under fanene **Profil**, **Grupper og tjeneste**, **Medlemskap**, **Tilgang** og **Nettside**. Oppdater navn, telefon, e-post, politiattest og fravær.",
    "Under **Profil** legger du inn **Andre e-postadresser**. **Få kopi** gir kopi av e-post fra admin, som hovedadressen. **Logge inn** gjør at personen kan logge inn med adressen. Begge kan velges hver for seg.",
    "Under **Nettside** bestemmer du **Offentlig profil på nettsiden**, hva som kan vises utad.",
    "Trykk **Lagre** nederst på fanen. Det du har endret på de andre fanene blir lagret samtidig.",
  ],
  godt: "E-postadressen her er den personen logger inn med på Min Side. Tilgangen gir brukernivået: en administrator ser hele admin, en nettredaktør bare nettsidedelen. Mange personer hentes inn fra Cornerstone med **Hent inn fra Cornerstone**. En liste som følger filteret, får nye personer av seg selv; en fast liste husker bare dem den ble laget med.",
  passPa: "Registeret har personopplysninger. Del ikke skjermbilder eller lister fra det utenfor admin.",
  seOgsa: ["grupper", "lederskap"],
  tabs: ["planlegger-personer"],
};

const medlemskap: HelpArticle = {
  id: "medlemskap",
  title: "Oppgaver",
  hvor: "Planlegging → Oppgaver",
  intro:
    "Oppgaver er arbeidslisten for protokollansvarlig: søknader og innmeldinger fra Min side, utmeldinger, rettelser av innmeldingsdato og innlogginger som ble stoppet. Oppgaver merket Protokollansvarlig gjøres av protokollansvarlig, eller av en administrator når menigheten ikke har en. Skjemaene arkiveres konfidensielt.",
  steg: [
    "Åpne en oppgave og marker **Merk som mottatt** når skjemaet er tatt imot.",
    "Før inn i Cornerstone, og trykk **Ført inn i Cornerstone**.",
    "Ved bekreftelse av voksenmedlemskap (G → A): fyll utmeldingsdato G og innmeldingsdato A – registeret oppdateres da automatisk.",
    "Ved andre skjema: oppdater medlemskap på personkortet, og trykk **Bekreftet i Menighetsplan**.",
    "Oppgaven **Ukjent e-postadresse** kommer når noen har logget inn med en adresse som ikke står i registeret, eller som står på flere personer. Finn ut hvem det er. En administrator legger så adressen til på personen med **Legg til på person …**, og oppgaven er utført. Er det ikke en av menighetens, trykk **Ikke en av oss**. Står adressen på flere personer, gi hver av dem sin egen adresse under Personer, og trykk **Ordnet**.",
    "Når en ny oppgave kommer, sendes en e-post til protokollansvarlig (eller til administratorene når det ikke finnes en). Det sendes høyst én e-post i timen; den neste sier hvor mange oppgaver som er åpne.",
  ],
  godt: "Protokollansvarlig ser denne fanen uten full administrator-tilgang. Administratorer ser den også. Oversikt viser når det finnes innlogginger med ukjent e-postadresse, og Innlogging viser hvilke av dem som har en åpen oppgave.",
  utenBilde: true,
  seOgsa: ["personer"],
  tabs: ["planlegger-medlemskap"],
};

const maler: HelpArticle = {
  id: "maler",
  title: "Maler",
  hvor: "Planlegging → Maler",
  intro: "En mal er oppskriften på et arrangement som holdes igjen og igjen: tid, sted, program og oppgaver.",
  steg: [
    "Trykk **Ny mal**, eller **Legg inn standardmal for gudstjeneste**.",
    "Gi malen tid, sted, program og oppgaver, og gjerne et bilde.",
    "**Planlegg serie** lager arrangementer fra malen, så ligger de klare i kalenderen.",
    "**Rediger** endrer malen.",
  ],
  godt: "Et arrangement laget fra en mal kan få malens bilde under Arrangementer på nettsiden.",
  seOgsa: ["arrangementer", "forside"],
  tabs: ["planlegger-maler"],
};

const semesterplan: HelpArticle = {
  id: "semesterplan",
  title: "Semesterplan",
  hvor: "Planlegging → Kalender → Semesterplan",
  intro: "Frigi planen for et semester, så går de frivillige i teamene gjennom arrangementene og tar oppgaver selv.",
  steg: [
    "Legg inn semesterets arrangementer og oppgaver i kalenderen først.",
    "Trykk **Semesterplan** øverst i Kalender, og så **Ny semesterplan**.",
    "Skriv navn, første og siste dag, svarfrist og når planen åpner. Under feltene ser du hvor mange arrangementer og personer planen gjelder.",
    "Trykk **Frigi semesterplanen**. Ingen ser planen før den åpner.",
    "**Kopier lenke** gir lenken til planen, som du kan sende på e-post eller i en gruppe. **Endre** flytter dagene eller åpningen.",
    "Planen lukkes når svarfristen er ute. **Åpne på nytt** gir den ny åpning og ny frist, og alle får flagget igjen.",
  ],
  godt: "Planen tar med alle arrangementer i perioden som har oppgaver for et team, også de som legges inn etter at planen er frigitt. Den som er med i flere team, får oppgavene fra alle på samme kort. To planer kan ikke ha samme dag, men vårplanen og høstplanen kan være åpne samtidig.",
  passPa: "Slettes planen, slettes svarene til de frivillige. Oppgavene de har tatt, blir stående.",
  seOgsa: ["arrangementer", "oppgaver"],
  tabs: ["planlegger-semesterplan"],
};

const arshjul: HelpArticle = {
  id: "arshjul",
  title: "Årshjul",
  hvor: "Planlegging → Årshjul",
  intro: "Administrative frister og det som kommer igjen hvert år, måned for måned.",
  steg: [
    "Måneden vi er i, er merket **Nå**.",
    "Trykk **Ny frist**, skriv hva det gjelder, og velg måned og dag.",
    "**Endre** eller **Ta ut** en frist som ikke passer.",
  ],
  godt: "Årshjulet starter med et standardårshjul. Endrer du det, lagres det som menighetens eget.",
  tabs: ["arshjul"],
};

const roller: HelpArticle = {
  id: "roller",
  title: "Roller",
  hvor: "Planlegging → Roller",
  intro: "Tjenesterollene på arrangementene, med instruks og team.",
  steg: [
    "Trykk **Ny rolle**. Skriv navn, og velg **Tjenesteteam (valgfritt)**.",
    "Trykk **Instruks og team** på rollen, og skriv hva den som har rollen, skal gjøre. Trykk **Lagre instruks**.",
    "**Legg inn standardroller** gir en ferdig liste å starte med.",
    "Skal to team dele en rolle, for eksempel to lovsangsteam: åpne det andre teamet under **Grupper**, velg rollen under **+ Legg til rolle** og trykk **Del rollen**. Nye gudstjenester får da oppgaven som **Ikke fordelt**, og lederne tar den med **Vi tar denne** under gruppen sin på Min Side. Du kan også velge team på oppgaven i bemanningen.",
  ],
  godt: "Instruksen vises for den frivillige på Min Side og i bemanningen. Den som har svart ja til Møteleder eller Gudstjenesteleder, kan selv endre programmet for arrangementet fra oppgaven sin på Min Side (**Se og endre programmet**): dra postene med de seks prikkene, endre tittel og varighet med blyanten, og legge til med **Ny programpost**. Klokkeslettene regnes ut fra varigheten. Poster koblet til en oppgave kan ikke slettes.",
  seOgsa: ["bemanning", "maler"],
  tabs: ["planlegger-roller"],
};

const epost: HelpArticle = {
  id: "epost",
  title: "Send e-post",
  hvor: "Planlegging → Send e-post",
  intro: "Si fra til ledere og frivillige, eller send nyhetsbrev til medlemmene.",
  steg: [
    "Under **Ny e-post** velger du en ferdig tekst under **Mal ▾**, og skriver mottakerne i **Til**: et navn, en gruppe, en liste eller en adresse, og Enter.",
    "Under **Knapp** ved verktøylinjen velger du hvor knappen i e-posten skal føre, og om den skal logge mottakerne rett inn.",
    "Skriv emne og tekst. Merk ord og bruk knappene over feltet.",
    "Trykk **Send prøve**, skriv en adresse og trykk **Send**. Trykk så **Forhåndsvis**, og til slutt **Send til** med antallet mottakere.",
    "**Lister** viser de lagrede listene fra **Personer**, og **Send e-post til listen** skriver til dem. **Sendte** viser det som er sendt. **Nyhetsbrev** har egen tekst til medlemmene eller til alle, og **Innstillinger** har adressen svarene går til.",
  ],
  godt: "Hver person får sin egen e-post, og ingen ser de andres adresser. **Forhåndsvis** viser e-posten før du sender.",
  passPa: "Sendt e-post kan ikke kalles tilbake. Les prøven før du sender til alle.",
  tabs: ["epost"],
};

const innlogging: HelpArticle = {
  id: "innlogging",
  title: "Innlogging",
  hvor: "Planlegging → Innlogging",
  intro: "Se hvem i registeret som har kommet inn på Min side, og hvem som trenger hjelp til å komme inn.",
  steg: [
    "Trykk **Oppdater** for å hente kontoene på nytt. **Har logget inn** viser alle som har kommet inn, med navn, når de sist logget inn og når de sist brukte appen. Gruppeledere er merket. De som brukte appen sist, står øverst. Trykk på overskriften for å lukke listen. «Sist brukt» kan være opptil omtrent en time unøyaktig, og en fane som har stått åpen, teller også.",
    "Under **Ble stoppet – feil e-post?**: de prøvde å logge inn, men adressen de brukte, står ikke på noen person i registeret. Rett adressen under **Personer**, så kommer de inn. Eller trykk **Legg til på person …**, velg personen, og adressen legges til som en ekstra adresse som kan logge inn.",
    "Under **Ba om lenke, men har ikke logget inn**: de fikk e-post med innloggingslenke, men har ikke brukt den. Kanskje havnet den i søppelpost? Ta kontakt, eller send dem en innloggingslenke fra **Send e-post**. Gruppeledere står først.",
    "Under **Ba om lenke med en adresse som ikke er i registeret**: noen ba om lenke med en adresse som ikke står i registeret, og fikk beskjed om det. Det kan være en adresse de bruker, men som ikke er lagt inn hos personen.",
    "Under **Står i registeret, men har aldri logget inn** står de som kan logge inn, men ikke har gjort det. Under **Kan ikke logge inn** står de som mangler e-post, eller deler adressen med noen andre i registeret.",
    "**Innlogginger per dag** teller hvor mange som logget inn, og hvor mange som åpnet Min side, bare som summer per dag uten navn. Min side telles høyst én gang per nettleser per dag, og tellingen startet da denne versjonen ble tatt i bruk, så det finnes ingen eldre tall. Under tallene står hvor mange som ba om lenke, og hvor mange av dem som ble sendt, stoppet av sperren eller feilet.",
  ],
  godt: "Kontoene lagres ikke her. Kontoene hentes fra innloggingen hver gang siden åpnes, og sammenlignes med registeret. Forespørslene om lenke lagres i 90 dager, og slettes deretter. Lenken i e-posten sendes av menigheten selv med e-posttjenesten Resend; der det ikke er satt opp, sender Firebase e-posten som før. Listene om lenkene kan først vises når databasereglene er publisert på nytt i Firebase, og til da står det en melding i stedet. Bare en administrator ser denne fanen.",
  passPa: "Oversikten virker bare i menighetens egen installasjon, der nøkkelen til innloggingen (FIREBASE_SERVICE_ACCOUNT) er lagt inn hos Vercel. Uten den vises en melding i stedet for listene.",
  tabs: ["innlogging"],
  // No picture yet: the demo has no real accounts to show. Take it in the congregation's installation, then remove this line.
  utenBilde: true,
};

const aktivitet: HelpArticle = {
  id: "aktivitet",
  title: "Aktivitet",
  hvor: "Planlegging → Aktivitet",
  intro: "Se om gruppelederne har vært inne, hvordan gruppenes oppgaver er bemannet, og hva som har skjedd nylig.",
  steg: [
    "Skriv en dato i **Vis siden**, og eventuelt et **Klokkeslett (valgfritt)**, for å se hva som har skjedd etter det. Feltene starter tomme. **Tøm** fjerner valget. **Oppdater** henter innloggingene på nytt.",
    "Tabellen viser hver gruppe med leder og nestleder, og når de sist brukte appen. Velg Med **Vis** velger du gruppetype, for eksempel **Tjenestegrupper**, **Husgrupper** eller **Ledergrupper**. **Sorter etter**: **Gruppe** eller **Leder**. Velg **Del inn**: **Ingen**, eller **Hvem har vært inne**, som deler gruppene i fem seksjoner: både leder og nestleder har vært inne, bare én av dem, ingen av dem, uten nestleder og uten leder. Haken betyr at personen har vært inne etter datoen du valgte, eller har logget inn minst én gang når ingen dato er valgt. Et kryss betyr at det ikke er tilfellet. Har en gruppe flere ledere eller nestledere, holder det at én av dem har vært inne.",
    "Tallene gjelder gruppens oppgaver de neste **4 uker**, **8 uker** eller **13 uker**, ikke den enkelte lederen. **Ledig** er plasser uten noen, **Spurt** venter på svar, **Svart ja** har et registrert svar, **Satt opp** er tildelt eller tatt direkte, **Nei/forfall** har sagt nei, og **Personer** er antall ulike personer som har ja eller er satt opp.",
    "Under **Siste hendelser** står det nyeste først: hvem som er spurt, satt opp, har sagt ja eller nei eller meldt forfall, nye forslag om personer, gruppemeldinger og endrede programmer. Trykk **Vis flere** for å se flere.",
  ],
  godt: "Ingenting nytt lagres: siden viser det som allerede finnes i løsningen. Bare en administrator ser den. «Sist brukt» kan være opptil omtrent en time unøyaktig, og en fane som har stått åpen, teller også.",
  passPa: "Listen viser som regel ikke hvem som satte opp noen, og det som er fjernet eller endret etterpå, vises ikke. Et ja kan være registrert av en leder eller administrator. Teksten i meldinger vises ikke.",
  tabs: ["aktivitet"],
  // No picture yet: the demo has no real sign-ins to show. Take it in the congregation's installation, then remove this line.
  utenBilde: true,
};

// ---------------------------------------------------------------- Innsikt og moduler

const analysebord: HelpArticle = {
  id: "analysebord",
  title: "Analysebord",
  hvor: "Analyse → Analysebord",
  intro: "Menighetens liv i tall over en periode, sammenlignet med perioden før.",
  steg: [
    "Øverst viser **Oppgaver tatt** hvor mange oppgaver noen har sagt ja til siste døgn, siste 7 dager og siste 30 dager, og hvor mange plasser som er ledige de neste 4 ukene. Disse tallene regnes alltid fra nå.",
    "Velg periode: **Siste 4 uker**, **Siste 3 måneder** eller **Siste 12 måneder**.",
    "Trykk på en søyle under Oppmøte, eller **Registrer**, for å skrive inn hvor mange som var der.",
    "Les hvem som kan trenge avlastning, og hvem som ikke er brukt, før neste vaktliste lages.",
    "**Tilpass bordet** velger hvilke deler du ser. **Last ned CSV** henter tallene til et regneark.",
  ],
  godt: "Datagrunnlag nederst sier hva tallene bygger på, og hva som ikke er målt.",
  seOgsa: ["moduler"],
  tabs: ["analyse"],
  addon: "analysebord",
};

const moduler: HelpArticle = {
  id: "moduler",
  title: "Moduler",
  hvor: "Moduler",
  intro: "Det som slås av og på etter menighetens behov: delene av Min side, og tilleggene i admin. Slå av det dere ikke bruker, så blir siden enklere.",
  steg: [
    "Under **Min side** står delene frivillige og ledere ser: Grupper, Gruppechat, Husfellesskap, Tjeneste og bemanning, Semesterplan, Gudstjenesteplan og Kalender. Alle er på til noen slår dem av.",
    "Slå av en del med bryteren. Fanen eller knappen forsvinner fra Min side med en gang.",
    "Noen deler bygger på en annen: Gruppechat og Husfellesskap krever Grupper, og Gudstjenesteplan krever Tjeneste og bemanning. Bryteren er låst til den andre er på.",
    "Tilleggene i admin, Analysebord, Besøk på nettsiden og Gaver under Givertjeneste, slås på med bryteren. Fanen dukker opp i menyen.",
    "Slå av igjen når noe ikke trengs. Ingenting slettes, og alt er der når det slås på igjen.",
    "Under **Menyen i admin** skjuler dere de punktene i menyen dere ikke bruker. Skjulte punkter kan fortsatt åpnes med adressen, og ingenting slettes.",
  ],
  godt: "Det som står under Planlagt, er ikke laget ennå. Min side slås av og på under Flater i løsningen, der også menighetens hjemmeside velges.",
  seOgsa: ["losningen", "min-side", "analysebord", "besok", "flater"],
  tabs: ["moduler"],
  utenBilde: true,
};

const givere: HelpArticle = {
  id: "givere",
  title: "Gaver: givere",
  hvor: "Planlegging → Gaver → Givere",
  intro: "Alle som gir til menigheten, med de faste avtalene de har sagt seg enige i. En giver er en person fra registeret, eller en som står utenfor.",
  steg: [
    "Trykk **Ny giver**, og velg **Person i registeret** eller **Ekstern giver**. Ingen er valgt fra start.",
    "Finn personen med **Søk etter person** og trykk **Opprett giver**. En ekstern giver får navn, og eventuelt e-post og telefon, før du trykker **Opprett giver**.",
    "Åpne giveren i listen, og trykk **Ny avtale** for å legge inn en fast avtale.",
    "Trykk **Nytt beløp** når beløpet endres. Den gamle avtalen avsluttes dagen før, og en ny opprettes.",
    "Trykk **Sett på pause**, **Start igjen** eller **Avslutt** på en avtale. Ingenting slettes.",
  ],
  godt: "Avtalene er det giveren har sagt. De er ikke bekreftet hos Vipps eller banken. Å være administrator gir ikke tilgang til givere: det gis under Gaver → Innstillinger, til den som skal ha det.",
  seOgsa: ["gaveformal", "gaveinnstillinger", "moduler"],
  tabs: ["giver-givere"],
  addon: "givertjeneste",
  utenBilde: true,
};

const gaveformal: HelpArticle = {
  id: "gaveformal",
  title: "Gaver: gaveformål",
  hvor: "Planlegging → Gaver → Gaveformål",
  intro: "Hva en gave kan gis til, med ordinær drift og øremerkede gaver holdt fra hverandre.",
  steg: [
    "Skriv navnet under **Navn**, og velg **Ordinær drift** eller **Øremerket**. Ingen er valgt fra start.",
    "Trykk **Legg til**. Formålet står i listen med en gang.",
    "Trykk **Endre navn** for å rette navnet, og **Lagre** når det er riktig.",
    "Trykk **Ta ut av bruk** når et formål ikke gjelder lenger, og **Ta i bruk igjen** for å sette det i bruk på nytt.",
  ],
  godt: "Gaver → Gaveformål vises når Givertjeneste er slått på under Moduler. Å være administrator gir ikke tilgang til givere og gaver: det gis for seg.",
  seOgsa: ["moduler"],
  tabs: ["gaveformal"],
  addon: "givertjeneste",
  utenBilde: true,
};

const gaveinnstillinger: HelpArticle = {
  id: "gaveinnstillinger",
  title: "Gaver: innstillinger",
  hvor: "Planlegging → Gaver → Innstillinger",
  intro: "Hvem som har tilgang til givertjenesten, og hva den enkelte kan se og gjøre.",
  steg: [
    "Den første tilgangen gis av den som eier løsningen. Den som har **Tilganger**, gir tilgang til andre under **Hvem har tilgang**.",
    "Skriv e-postadressen og navnet under **Gi tilgang**, og kryss av det som skal gis. Ingenting er valgt fra start.",
    "Personen tar tilgangen i bruk under **Din tilgang**, med Google-kontoen sin: **Ta i bruk tilgangen**.",
    "Trykk **Endre** for å endre hva en person kan, og **Fjern all tilgang** for å ta alt fra vedkommende. Personen blir stående i listen.",
  ],
  godt: "Å være administrator gir ikke tilgang til givere og gaver. Den som har **Tilganger**, kan ikke endre sin egen tilgang. Trykk **Tilbakestill Google-konto** når tilgangen skal tas i bruk med en annen konto.",
  seOgsa: ["gaveformal", "moduler"],
  tabs: ["giver-innstillinger"],
  addon: "givertjeneste",
  utenBilde: true,
};

const utleie: HelpArticle = {
  id: "utleie",
  title: "Utleie",
  hvor: "Planlegging → Utleie",
  intro: "Oversikt over utleien av menighetens hus. Modulen er under arbeid, og siden forklarer hva som kommer.",
  steg: [
    "Slå på Utleie under Moduler. Da kommer Utleie i menyen.",
    "Siden forklarer hva modulen skal gjøre: huset og leietakerne, bookinger og kalender, og pris og betaling.",
    "Det er ikke noe å fylle ut ennå. Funksjonene kommer en etter en.",
  ],
  godt: "Bare administratorer ser Utleie. Opplysninger om leietakere lagres adskilt fra personregisteret.",
  seOgsa: ["moduler"],
  tabs: ["utleie"],
  addon: "utleie",
  utenBilde: true,
};

const personoversikt: HelpArticle = {
  id: "personoversikt",
  title: "Personoversikt",
  hvor: "Planlegging → Personoversikt",
  intro: "Samlet oversikt over alle kommende oppgaver for hver enkelt person gjennom hele semesteret og videre frem i tid.",
  steg: [
    "Velg en person i listen til venstre for å se alle kommende gudstjenester, arrangementer og oppgaver i kronologisk rekkefølge.",
    "Bruk søket eller filtrene **Ingen oppgaver**, **Flere samme dag** og **Forespurte** for å se hvordan oppgavene fordeler seg.",
    "Trykk **Åpne samling** på en oppgave for å gå til samlingen, eller **Personkort** for å åpne personen.",
    "Velg mellom **Kun egen gruppe** og **Alle grupper** under Gruppeledernes innsyn for å styre hva gruppelederne kan se på sin side.",
  ],
  godt: "Gruppeledere som får innsyn i **Alle grupper**, kan se oppgaveplanen på tvers av menigheten uten å få redigeringsrett i andre grupper.",
  seOgsa: ["personer", "bemanning", "grupper"],
  tabs: ["personoversikt"],
  utenBilde: true,
};

const flater: HelpArticle = {
  id: "flater",
  title: "Flater i løsningen",
  hvor: "Database og Testdata → Flater i løsningen",
  intro: "Slå av Min side hvis menigheten ikke skal bruke den, og velg hvor menighetens hjemmeside er.",
  steg: [
    "Gå til **Database og Testdata** i menyen under System & Database. **Flater i løsningen** står under driftsmodus.",
    "Slå av **Min side** hvis menigheten ikke skal bruke den. Frivillige får da beskjed om at Min side ikke er i bruk, og administratorer sendes rett til admin.",
    "Under **Menighetens hjemmeside** velger dere **Nettsiden her** hvis nettsiden lages og redigeres i admin, eller **En annen nettside** hvis menigheten har en side et annet sted. Velger dere den andre, sendes besøkende som åpner nettsidene, til Min side med innlogging foran. Skriv inn **Adressen til hjemmesiden (https)**: lenkene «Til nettsiden» går dit.",
    "Vil dere hente arrangementer fra kirkens kalender, legg inn **iCal-adresse (valgfritt)**. Se Kirkens kalender for resten.",
    "Trykk **Lagre flater**.",
  ],
  godt: "Innholdet i databasen slettes ikke. Slår du flaten på igjen, er alt som det var.",
  passPa: "Er **Menighetens hjemmeside** satt til **En annen nettside**, står bare Planlegging i admin. Adressen til hjemmesiden brukes til lenkene, og må være en https-adresse før valget kan lagres.",
  seOgsa: ["kirkens-kalender", "moduler", "kom-i-gang"],
  tabs: ["database-admin"],
  // No picture yet: the demo does not show the Database page. Take it outside the demo, then remove this line.
  utenBilde: true,
};

export const helpSections: HelpSection[] = [
  {
    title: "Kom i gang",
    items: [
      { kind: "article", article: losningen },
      { kind: "article", article: komIGang },
      { kind: "article", article: minSide },
      { kind: "article", article: nytt },
      { kind: "article", article: tips },
    ],
  },
  {
    title: "Nettside",
    items: [
      {
        kind: "menu",
        title: "Sider & Innhold",
        articles: [siderSidetre, siderRedigere, siderInnhold, siderLagre, siderHero, siderModuler, siderHvaSkjer, siderPublisering, siderSok],
      },
      { kind: "article", article: forside },
      { kind: "article", article: nyheter },
      { kind: "article", article: taler },
      { kind: "article", article: lederskap },
      { kind: "article", article: mediebibliotek },
      { kind: "article", article: tema },
      { kind: "article", article: innstillinger },
      { kind: "article", article: besok },
      { kind: "article", article: papirkurv },
    ],
  },
  {
    title: "Planlegging",
    items: [
      { kind: "article", article: oversikt },
      { kind: "article", article: arrangementer },
      { kind: "article", article: kirkensKalender },
      { kind: "article", article: bemanning },
      { kind: "article", article: oppgaver },
      { kind: "article", article: grupper },
      { kind: "article", article: personer },
      { kind: "article", article: personoversikt },
      { kind: "article", article: medlemskap },
      { kind: "article", article: maler },
      { kind: "article", article: semesterplan },
      { kind: "article", article: arshjul },
      { kind: "article", article: epost },
      { kind: "article", article: innlogging },
      { kind: "article", article: aktivitet },
      { kind: "article", article: roller },
    ],
  },
  {
    title: "Innsikt og moduler",
    items: [
      { kind: "article", article: analysebord },
      { kind: "article", article: moduler },
      { kind: "article", article: givere },
      { kind: "article", article: gaveformal },
      { kind: "article", article: gaveinnstillinger },
      { kind: "article", article: utleie },
      { kind: "article", article: flater },
    ],
  },
];

export const defaultHelpArticleId = komIGang.id;

export function helpArticles(): HelpArticle[] {
  return helpSections.flatMap((section) =>
    section.items.flatMap((item) => (item.kind === "article" ? [item.article] : item.articles))
  );
}

export function findHelpArticle(id: string): HelpArticle {
  return helpArticles().find((article) => article.id === id) ?? komIGang;
}

/**
 * The article help opens on, coming from a tab: that tab's own article, or for the overview, the one
 * for the part of the admin that is open.
 */
export function helpArticleIdForTab(tab: StudioTab | null, area: StudioArea): string {
  if (tab === "dashboard" || tab === null) return area === "planlegging" ? oversikt.id : komIGang.id;
  return helpArticles().find((article) => article.tabs?.includes(tab))?.id ?? (area === "planlegging" ? oversikt.id : komIGang.id);
}

/** The article help opens on when nothing is asked for: the first one for the part of the admin that is open. */
export const firstHelpArticleIdFor = (area: StudioArea): string => helpArticleIdForTab(null, area);

/** The words of an article, without the marks for buttons, for searching in. */
export function helpArticleText(article: HelpArticle): string {
  return [article.title, article.hvor, article.intro, ...article.steg, article.godt ?? "", article.passPa ?? ""]
    .join(" ")
    .replace(/\*\*/g, "");
}

/** The articles whose words hold every word searched for, best hits (in the title) first. */
export function searchHelp(query: string, articles: HelpArticle[] = helpArticles()): HelpArticle[] {
  const words = query.toLowerCase().split(/\s+/).filter((word) => word.length > 1);
  if (words.length === 0) return [];
  return articles
    .filter((article) => {
      const text = helpArticleText(article).toLowerCase();
      return words.every((word) => text.includes(word));
    })
    .sort((a, b) => Number(words.some((word) => b.title.toLowerCase().includes(word))) - Number(words.some((word) => a.title.toLowerCase().includes(word))));
}

/** The names of buttons and fields an article points to, written **like this**. */
export function helpButtonNames(article: HelpArticle): string[] {
  const text = [...article.steg, article.godt ?? "", article.passPa ?? ""].join(" ");
  return [...text.matchAll(/\*\*(.+?)\*\*/g)].map((match) => match[1]);
}
