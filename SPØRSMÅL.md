# Status og neste steg

Oppdatert etter svarene dine. Dette er hva som er gjort, hva du må gjøre, og
hva som står igjen.

---

## 🔴 Det du må gjøre

**Sette opp databasen, så deling faktisk virker.** Alt annet er klart – appen
har innlogging og synkronisering, men tabellene og brukerne må opprettes én
gang i Supabase.

Framgangsmåten står i [`supabase/OPPSETT.md`](./supabase/OPPSETT.md). Kort
fortalt: kjør `supabase/skjema.sql` i SQL Editor, lag brukere for deg og
Maria under Authentication, og knytt dem til familien med en liten SQL-snutt.
Det tar noen minutter.

Prosjektet ditt (`yionzemismwdibteewir`, Stockholm) og nøkkelen ligger allerede
i `src/sky-config.js`.

**Slå på GitHub Pages** hvis appen skal ligge på nett: Settings → Pages →
Source: GitHub Actions. Arbeidsflyten venter på at koden flettes inn i `main`.

---

## ✅ Gjort etter svarene dine

**1. Deling mellom enheter.** Familien ser den samme planen. Endringer lastes
opp etter ca. ett sekund og kommer ned på de andre enhetene med én gang. Merke
øverst til høyre viser om det virker.

**2. Passord.** Jeg tok det med nå framfor til slutt. Grunnen: når appen ligger
åpent på nett og alle deler én database, ville planen ellers vært skrivbar for
hvem som helst som fant adressen. Innlogging er e-post + passord per person, og
databasen har radsikkerhet slik at man bare ser sin egen familie. Vil man kjøre
appen bare på én enhet, finnes «Bruk bare på denne enheten» på
innloggingsskjermen.

**3. Bla mellom uker.** Ukeplanen og middagssiden har piler for forrige/neste
uke. Hver uke lagres for seg, så du kan forberede neste uke uten å rote til
denne. I dag-siden ser alltid på inneværende uke. Søndagsplanleggingen gjør
neste uke klar når du planlegger i helga. Nye uker fylles automatisk med
familiens vanlige levering og henting man–fre.

**6.1 Samvær på enkeltdager.** Turnusen er som før (partallsuke fra onsdag,
oddetallsuke mandag–tirsdag), men trykker du på en rute i ukeplanen kan du
overstyre akkurat den dagen. Avvik markeres med ✎, og kan settes tilbake til
turnusen igjen.

**6.2 John og Pernille** er merket slik at de ikke får egne faner på oppgave-
og ryddesidene. De vises fortsatt i ukeplanen. Endres under Familie.

**6.3 Barnehage/fri-visning.** Medlemmer kan merkes som barnehagebarn og får da
«Barnehage» eller «Fri – årsak» på samme måte som skoleelever. Barnehagens
fridager legges inn under Innstillinger.

**6.4 Handlelista** sorteres nå etter Rema 1000 sin butikkrekkefølge. OBS, Meny
og nettbutikk kan velges under Innstillinger → Handling.

**6.5 Ryddefristen** kan endres: både ukedag og om den gjelder oddetallsuker,
partallsuker eller hver uke. Beløpet kunne allerede endres.

**6.6 Forslagsboksen** går fortsatt til deg.

**Ukesrapport.** Knappen «📋 Ukesrapport» på ukeplanen (og siste steg i
søndagsplanleggingen) gir en oppsummering av uka: hvem gjør hva hver dag,
levering og henting, middager, bursdager og ukens beskjed. Den kan deles som
melding eller skrives ut og henges på kjøleskapet.

---

## 💬 Svar på spørsmålet ditt om varsler

Du spurte om det er rett fram. **Nei, det er den mest kompliserte tingen på
lista** – ikke umulig, men den eneste som krever noe som kjører døgnet rundt.

Grunnen er at nettapper ikke kan vekke seg selv. Et ekte varsel på telefonen
krever tre ting: at appen er installert på hjemskjermen (på iPhone er dette et
krav), et abonnement per enhet med krypteringsnøkler, og en tjeneste som våkner
til rett tid og sender. Det siste er jobben – appen din kan ikke gjøre det selv.

To lettere varianter som gir mye av nytten:

- **Påminnelse i appen.** Står appen oppe på et kjøkkenbrett, kan den si fra
  når noe nærmer seg. Enkelt, men bare der appen er åpen.
- **Ukesrapport på e-post søndag kveld.** Kan settes opp som en planlagt jobb
  i Supabase. Ikke et varsel, men treffer alle, og er langt mindre arbeid.

Ekte push kan vi ta senere hvis dere savner det.

---

## 💬 Svar om middagsavstemning

Du spurte om det virker slik vi har det i dag. Nå gjør det det – i og med at
alle ser samme data i sanntid, kan barna stemme fra sin egen enhet og stemmene
dukker opp hos deg med én gang. Det var dette som manglet før. Funksjonen er
ikke bygget ennå, men grunnlaget er på plass.

---

## 📋 Står igjen

Fra ideene dine, i den rekkefølgen jeg ville tatt dem:

1. **Feriemodus** – egen visning for ferier med pakkeliste og reiseplan
2. **Middagsavstemning** – barna stemmer på ukens middag fra egen enhet
3. **Bilderamme** – familiebilder når appen står ubrukt på kjøkkenbrettet
4. **Ukesrapport på e-post** søndag kveld (se over)

Og fra tidligere, som venter på deg:

- **Spond-kalenderen** – jeg trenger .ics-lenken for å teste den
- **Skoleruta** – periodene for 2025/26 er fortsatt merket «antatt» og bør
  kontrolleres mot den offisielle ruta
- **Legekontor/tannlege** – du sa dere legger dette inn selv, så jeg lar det
  ligge

Strømpris og kvitteringsskanning er strøket, som avtalt.

---

## Teknisk, kort

- Vanlig JavaScript med ES-moduler, Vite som byggeverktøy, ingen rammeverk
- Planen ligger per uke (`uker["2026-W33"]`), lokalt i nettleseren og i
  Supabase når deling er på
- Supabase-biblioteket lastes bare hvis man logger inn, så appen er like lett
  som før for de som kjører lokalt
- 20 enhetstester på datamodellen og 22 tester som klikker seg gjennom appen i
  en ekte nettleser
- Konflikthåndtering: siste skriving vinner. Fordi endringer sendes og mottas
  i løpet av et sekund er vinduet lite, men redigerer to personer samme rute
  samtidig, er det den siste som blir stående.
