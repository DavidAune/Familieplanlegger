# Spørsmål til deg, og hva jeg har antatt

Du ba meg ta valgene som trengtes og ha spørsmålene klare til i morgen.
Her er begge deler. **Du trenger ikke svare på alt** – ta det du bryr deg om,
så tar vi resten senere.

---

## 1. Det viktigste spørsmålet: skal planen deles mellom enheter?

Dette er den ene tingen jeg ikke kunne bestemme for deg, fordi svaret endrer
hvordan appen bygges videre.

Slik det er nå (og slik den gamle appen var): **all data ligger lokalt i én
nettleser på én enhet.** Legger du inn middagen på PC-en, ser du den ikke på
telefonen. Maria ser ikke det du skriver.

Tre veier videre:

| Alternativ | Hva det gir | Hva det koster |
|---|---|---|
| **A. La det være** | Ingenting å drifte. Du kan eksportere/importere JSON manuelt. | Ingen deling. |
| **B. Sky-lagring (anbefalt)** | Alle i familien ser det samme, oppdatert i sanntid. Fungerer på telefon, nettbrett og PC. | Krever en gratis konto hos f.eks. Supabase eller Firebase. Jeg setter opp resten. |
| **C. Egen liten server** | Full kontroll. | Du må ha et sted å kjøre den. |

Jeg har lagt all lagring i **én fil** (`src/kjerne/lager.js`) nettopp for at
overgangen til B skal være en avgrenset jobb og ikke en omskriving.

**Spørsmål:** vil du at jeg går videre med B? Og i så fall – skal alle i
familien ha samme tilgang, eller skal barna ha en enklere/begrenset visning?

---

## 2. Skal appen legges ut på nett?

Jeg har lagt inn en ferdig GitHub Actions-arbeidsflyt som bygger og publiserer
til GitHub Pages. Den gjør ingenting før du slår på Pages i repoet:

> Settings → Pages → Build and deployment → Source: **GitHub Actions**

Adressen blir da `https://davidaune.github.io/Familieplanlegger/`.

Merk: repoet har foreløpig ingen `main`-gren – alt ligger på grenen
`claude/familieapp-refactor-csai4i`. Arbeidsflyten kjører på `main`, så den
starter først når du fletter inn koden (eller sier fra, så gjør jeg det).

**Spørsmål:** vil du at den skal ligge åpent på nett? Alternativt kan vi holde
den privat og heller kjøre den lokalt. Merk at innholdet uansett ligger lokalt i
nettleseren, så en offentlig adresse betyr ikke at planen deres er offentlig –
men hvem som helst kan åpne selve appen.

---

## 3. Ukeplanen viser fortsatt bare denne uka

Sånn var det i den gamle appen også: én uke om gangen, og på mandag «flytter»
alt seg. Det betyr at det du skrev inn forrige uke fortsatt står der.

**Spørsmål:** vil du kunne bla fram og tilbake mellom uker, og at hver uke lagres
for seg? Det er fullt mulig, men det er en endring i datamodellen som jeg ikke
ville gjøre uten at du var med på det.

---

## 4. Spond-kalenderen

Kalenderfunksjonen er uendret, men jeg har ikke kunnet teste den – det krever din
faktiske .ics-lenke. Spond sender ikke CORS-headere, så den må sannsynligvis
hentes gjennom en proxy (feltet ligger i Innstillinger).

**Spørsmål:** har du en .ics-lenke som virker? Da tester jeg den, og finner en
proxy som er stabil. Hvis vi går for sky-lagring (punkt 1), kan henting av
kalenderen skje der i stedet – da forsvinner proxy-problemet helt.

---

## 5. Skoleruten

Ferieperiodene for 2025/26 er de samme som lå i den gamle appen, og er fortsatt
merket **«antatt»**. Jeg har bevisst *ikke* lagt inn 2026/27, fordi jeg ikke har
en kilde å stole på, og gjettede skoleferier er verre enn ingen.

**Spørsmål:** har du den offisielle skoleruta (PDF eller lenke)? Da legger jeg
den inn korrekt. Du kan også importere en CSV med `dato,årsak` under
Innstillinger.

---

## 6. Mindre spørsmål

1. **Samværsregelen.** Jeg har beholdt regelen fra den gamle appen: partallsuke =
   hjemme fra onsdag og uka ut, oddetallsuke = hjemme mandag og tirsdag.
   Stemmer det? Byttedagen kan nå endres per barn under Familie.

2. **John og Pernille** står som «barn» og har fått egne oppgave- og
   ryddesider. Er de store nok til det, eller skal de skjules der?
   (De vises fortsatt i ukeplanen uansett.)

3. **Barnehage kontra skole.** Nå er det bare Josefine som er merket
   «skoleelev». Skal John og Pernille ha en tilsvarende «Barnehage/Fri»-visning
   basert på barnehagens ferier?

4. **Handlelista** er sortert etter en generisk butikkrekkefølge (frukt/grønt →
   brød → kjøtt/fisk → meieri → tørrvarer → frys). Handler dere fast et sted,
   kan jeg tilpasse rekkefølgen til den butikken.

5. **Ryddebelønningen** er fortsatt 25 kr med frist tirsdag i oddetallsuker, men
   beløpet kan nå endres i Innstillinger. Skal fristen også kunne endres?

6. **Forslagsboksen** sender fortsatt til `david.e.aune@gmail.com`. Skal den bli
   værende?

7. **Varsler.** Vil du ha påminnelser på telefonen (f.eks. «husk fotballsko» kl.
   07 på treningsdager)? Det krever at appen er installert som app, og fungerer
   best sammen med sky-lagring.

---

## Hva jeg har antatt og gjort uten å spørre

**Teknologi**
- Vanlig JavaScript med ES-moduler og Vite som byggeverktøy. Ingen React eller
  andre rammeverk – koden ligner mest mulig på den du hadde fra før, bare delt
  opp. Det gjør det lettere for både deg og meg å endre i den senere.
- Hash-ruting (`#/ukeplan`) slik at appen kan ligge hvor som helst uten
  serveroppsett.
- Hver side lastes først når du går til den.

**Data**
- Samme lagringsnøkkel som før (`familieplanlegger_v1`), så eksisterende data på
  maskinen din leses inn og oppgraderes automatisk. Oppgraderingen har egne
  tester som sjekker at ingenting går tapt.
- Familiemedlemmer er nå objekter med id, navn, emoji, farge og rolle, i stedet
  for en liste med navn. Det er dette som gjør at appen ikke lenger er låst til
  akkurat deres fem navn.
- Alt som het «Josefine» i koden er gjort generelt: samvær, skole, oppgaver og
  rydding gjelder nå det barnet du velger.

**Én bevisst endring i oppførsel**
- Tømmer du en levering- eller henting-rute, blir den stående tom. Den gamle
  appen fylte inn standardverdien igjen ved hver innlasting, så en tømt rute kom
  alltid tilbake.

**Nytt jeg tok med fordi jeg tror dere får bruk for det**
- I dag-side som samler alt som gjelder nå
- Handleliste som egen side, med butikksortering og sammenslåing av like varer
- Middagshistorikk, så appen foreslår det dere ikke har spist på lenge
- Egne oppskrifter
- Bursdager
- Mørk modus og storskjermmodus (for et nettbrett på kjøkkenet)
- Installerbar app som virker uten nett

---

## Ideer jeg *ikke* har gjennomført

Sier du fra, tar jeg dem:

- **Ukesrapport til familien** – en oppsummering søndag kveld: hva skjer neste
  uke, hvem henter når, hva står på middagsmenyen.
- **Feriemodus** – egen visning for ferier med pakkelister og reiseplan.
- **Bilderamme** – bildeplan-modulen kunne vist familiebilder når appen står
  ubrukt på et kjøkkenbrett.
- **Legekontor/tannlege-oversikt** – neste avtale per person.
- **Strømpris i dag** – enkel graf, samme type åpne data som været.
- **Middagsavstemning** – barna stemmer på ukens middag fra sin egen enhet
  (krever sky-lagring).
- **Kvitteringsskanning til handlelista** – litt gøy, men mest jobb.
