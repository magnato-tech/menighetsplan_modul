# Givertjeneste, leveranse 2: givere, avtaler og gaver

*Plan, 26. november 2026. **Godkjent samme dag. Del 2a er bygget; del 2b er ikke bygget.** Anbefalingene i kapittel 11 gjelder.*
*Bygger på [hovedplanen](menighetsplan-givertjeneste-mvp-v1.md) og leveranse 1 (`f64e1a1`).*

## 1. Etter leveransen kan økonomiansvarlig

1. legge inn givere, fra personregisteret eller utenfor
2. legge inn faste giveravtaler, endre, pause og avslutte dem
3. registrere gaver for hånd, også anonyme
4. se hva hver giver har gitt, per år
5. rette feil, og se hvem som endret hva

Import av filer, eksport, oversikt og budsjett kommer i leveranse 3 og 4.

## 2. Dette finnes alt

Fra leveranse 1: tilgangen «Givere», gaveformål, databaseregler for givere, avtaler, gaver og historikk (prøvd mot lokal testdatabase), og lesing av personregisteret for den med «Givere». Appen har dessuten datofelt, bekreftelse på siden, feilmeldinger ved mislykket lagring og søk i registeret.

## 3. Skjermene

To nye menypunkter under admin, **bare for den som har «Givere»** i bruk. Administrator uten tilgangen ser dem ikke, og får en forklaring om adressen skrives inn.

### 3.1 Givere

| Del | Innhold |
|:---|:---|
| Liste | Navn, avtalt per måned, mottatt i år, status. Søk på navn. Ikke-aktive skjules, med et valg for å vise dem |
| **Ny giver** | Velg «Person i registeret» eller «Ekstern giver» (ingen er forhåndsvalgt). Ekstern: navn, og e-post og telefon hvis ønsket |
| Dobbeltregistrering | Er personen alt giver, åpnes giverkortet. Likt navn på en ekstern giver gir et spørsmål før lagring |

### 3.2 Giverkortet

| Del | Innhold |
|:---|:---|
| Om giveren | Navn og kontakt (fra registeret, eller de eksterne feltene), status aktiv / ikke aktiv. Ekstern giver kan **kobles til en person** |
| Faste avtaler | Aktive og tidligere. Formål, beløp, hver måned / kvartal / år, startdato, sluttdato, betalingsmåte, ekstern referanse |
| Gaver | Alle gaver fra giveren, nyeste først, med sum per år |
| Handlinger | Ny avtale, registrer gave, vis historikk |

Over avtalene står alltid: **«Dette er det giveren har sagt. Avtalen er ikke bekreftet hos Vipps eller banken.»**

| Handling på en avtale | Virkning |
|:---|:---|
| **Rett opplysninger** | For skrivefeil. Det gamle står i historikken |
| **Nytt beløp** | Velg fra-dato. Den gamle avsluttes dagen før, og en ny opprettes, i én lagring |
| **Sett på pause** / **Start igjen** | Pausede avtaler regnes ikke med |
| **Avslutt** | Velg sluttdato. En avsluttet avtale startes ikke igjen; lag en ny |

### 3.3 Innbetalinger

| Del | Innhold |
|:---|:---|
| Liste | Velg år. Filtre: måned, formål, gavetype, kilde, giverstatus, annullerte. Sum av det som vises (annullerte teller ikke) |
| **Registrer gave** | Dato, beløp, gaveformål (bare formål i bruk), gavetype, kilde, og «Kjent giver», «Anonym» eller «Uidentifisert». **Alt starter tomt** |
| Kollekt | Gudstjenesten kan velges. Finnes det alt en kollekt med samme gudstjeneste og kilde, spørres det før lagring |
| Lik gave | Samme dato, beløp og giver gir spørsmålet «Lagre likevel?» |
| **Rett** | Endre en gave, for eksempel sette giver på en uidentifisert |
| **Annuller** | Krever en grunn. Gaven blir stående, merket annullert, og kan ikke endres mer |
| **Vis historikk** | Hver versjon: hvem, når, og hva som ble endret fra og til |

Gaver og avtaler kan ikke slettes.

## 4. Faste regneregler

- **Avtalt per måned:** aktive avtaler som gjelder i dag. Kvartal deles på 3, år på 12, avrundet til hele øre.
- **Mottatt i år:** gyldige gaver med dato i inneværende år.
- **Uteblitt gave** gir ingen gjeld, merking eller påminnelse.
- **Beløp** lagres i øre. «1 200», «1200,50» og «1.200,-» leses. Null og negative tall avvises.
- **Dato** kan ikke være fram i tid.
- **Slettes personen** fra registeret, står giveren med navnet den hadde.

## 5. Teknisk (forslag)

| Hva | Hvor |
|:---|:---|
| Regneregler, skjemakontroll og historikk som rene funksjoner | `src/utils/giving/` |
| Lagring: hver endring sammen med historikken | `src/services/giving/` |
| Sidene, lastet først når de åpnes | `src/pages/admin/tabs/giving/` |
| Hvem som får åpne dem | `tabAccess.ts` får vite hvilke rettigheter personen har, ikke bare om det finnes en |
| Nye dokumenter | `data/newDocuments.ts`, som ellers |

**Ett avvik fra hovedplanen:** der sto «engangslesing». Appen har regelen at lister bare oppdateres av databasen selv. Derfor følger sidene databasen **mens de er i bruk**, bare for ett år med gaver om gangen. Det koster om lag det samme, og skjermen viser aldri noe som ikke er lagret.

**Samtidig bruk:** endrer to personer det samme, avvises den siste, med beskjed om å prøve igjen.

**Databasereglene må endres ett sted:** loggen skal kunne ta imot «giverkort åpnet» (hvem, hvilken giver, når; ingen navn eller beløp). Hovedplanen krever at oppslag kan spores. Loggen kan leses i databasen; en egen skjerm for den bygges ikke.

**Demoen:** får oppdiktede givere (6), avtaler og et halvt års gaver, blant dem en anonym kollekt, en uidentifisert og en annullert. Nattens nullstilling legger dem inn. Øverst på sidene står «Demo: alt er synlig for alle. Skriv aldri inn ekte navn eller beløp.»

## 6. Rekkefølge

| Del | Hva |
|:---:|:---|
| **2a** | Givere, giverkort og avtaler. Regelendringen for loggen. Demodata for dette |
| **2b** | Registrering av gaver, Innbetalinger, retting, annullering, historikk. Demodata for gaver |

Hver del testes og sendes inn til demoen for seg, så den kan prøves før neste bygges.

## 7. Akseptansekriterier

**2a**

- [ ] Giver kan være person i registeret, ekstern, eller uten konto. Samme person kan ikke bli giver to ganger.
- [ ] En giver kan ha flere avtaler, som kan opprettes, rettes, få nytt beløp, pauses og avsluttes.
- [ ] Skjermen sier at avtalene ikke er bekreftet hos Vipps eller bank.
- [ ] «Avtalt per måned» stemmer mot et fasiteksempel med måned, kvartal, år, pause og sluttdato.
- [ ] Administrator uten «Givere» ser verken menypunktet eller innholdet, heller ikke via adressen.
- [ ] Å åpne et giverkort skrives i loggen.
- [ ] Giveren vises fortsatt når personen er slettet fra registeret.

**2b**

- [ ] En gave kan registreres for kjent giver, anonym eller uidentifisert. Ingen valg er satt på forhånd.
- [ ] Anonym gave lagres uten giver.
- [ ] Summer per år og måned stemmer for oppdiktede data. Annullerte teller ikke.
- [ ] Det går an å se hvem som endret hva, og verdien før.
- [ ] En annullert gave kan ikke endres.

## 8. Tester

| Slag | Hva |
|:---|:---|
| Rene funksjoner | Beløp inn og ut, avtalt per måned, summer, nytt beløp, dobbeltregistrering, historikk (hva er endret) |
| Skjermer | Tomme skjemaer, feilmeldinger, hvem som ser menypunktene, annullering |
| Regeltester på GitHub | Loggen for åpnet giverkort, «nytt beløp» i én lagring, og at alt fra leveranse 1 fortsatt holder |
| I demoen | Gå gjennom flyten med oppdiktede data |

Reglene tåler få oppslag per lagring. Får «nytt beløp» ikke plass i én, deles den i to, og det sies fra.

## 9. Ikke med

CSV-import og -eksport, egen kø for «Må behandles», huskede betalingsreferanser (leveranse 3). Oversikt, budsjett og publisering (leveranse 4). Å slå sammen to givere. Å knytte en gave til en bestemt avtale.

Har noen blitt giver to ganger, flyttes gavene ved å rette dem, og den ene settes til ikke aktiv.

## 10. Risikoer

| Risiko | Tiltak |
|:---|:---|
| Å ta en tilgang i bruk med Google er ikke prøvd mot ekte Firebase. Demoen har ingen innlogging | Prøves med oppdiktede data i et ekte oppsett før noen ekte gave registreres |
| Etter denne leveransen *kan* ekte gaver registreres | Ikke slippes til Lillesand før sjekklisten i hovedplanens kapittel 3.5 er fylt ut |
| Sikkerhetskopi av databasen er ikke slått på | Slås på før ekte data |
| Demoen er åpen, og noen kan skrive ekte opplysninger der | Advarselen øverst, og nattens nullstilling |
| Mer innhold i nullstillingen bruker mer av demoens gratiskvote | Lite eksempelsett |

## 11. Til avklaring

| # | Spørsmål | Anbefaling |
|:---:|:---|:---|
| 1 | Bygge og vise i to deler (2a, så 2b)? | Ja |
| 2 | Sende inn til demoen når testene er grønne, og du ser på det der? | Ja, som for leveranse 1. Ingen slipp til Lillesand |
| 3 | Logge at et giverkort åpnes? | Ja |
| 4 | Når mange gaver registreres etter hverandre (kontanttelling): skal dato og kilde bli stående til neste? | Nei i første omgang, alt starter tomt. Endres hvis det blir tungvint |
