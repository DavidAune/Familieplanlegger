# 🏡 Familieplanlegger

Ukeplan, middager, handleliste og oppgaver for hele familien.

Dette er den opprinnelige én-fils-appen (`familieplanlegger.html`, ~1000 linjer)
delt opp i egne sider og moduler, slik at det er lett å endre én ting uten å
være redd for å ødelegge noe annet.

---

## Komme i gang

```bash
npm install      # én gang
npm run dev      # start utviklingsserver på http://localhost:5173
```

Andre nyttige kommandoer:

```bash
npm run build            # bygger til dist/
npm run preview          # forhåndsvis det bygde resultatet
npm test                 # enhetstester (datamigrering)
npm run test:nettleser   # røyk- og funksjonstester i ekte nettleser
npm run skjermbilder     # tar skjermbilder av alle sider
```

> Appen må kjøres fra en webserver (`npm run dev`, `npm run preview` eller
> GitHub Pages). Å åpne `index.html` rett fra filsystemet fungerer ikke lenger,
> fordi koden er delt i ES-moduler.

---

## Sidene

| Side | Hva den gjør |
|------|--------------|
| **☀️ I dag** | Startsiden. Vær, dagens plan per person, middag, henting, status og hva som skjer i morgen. |
| **📅 Ukeplan** | Hele uka i tabell, med vær, kalender, levering/henting og middag. Sidemoduler kan dras rundt. |
| **🍽️ Middager** | Ukesmenyer, dag for dag, oppskriftsbibliotek og egne oppskrifter. |
| **🛒 Handleliste** | Egen side, sortert etter hvor varene ligger i butikken. |
| **💰 Oppgaver** | Lommepenger per barn, med egne faner når det er flere barn. |
| **🧹 Rydding** | Ryddeoppskrift med frist og belønning. |
| **👨‍👩‍👧‍👦 Familie** | Medlemmer, farger, roller, samvær, bursdager og statistikk. |
| **⚙️ Innstillinger** | Kalender, skolerute, buss, visning, faste aktiviteter og data. |

---

## Slik henger koden sammen

```
index.html            appskallet (topplinje, hovedområde, modal-lag)
public/               manifest, ikoner og service worker (kopieres rått)
src/
  main.js             oppstart: stiler → data → topplinje → ruter
  kjerne/             byggeklossene alle sidene bruker
    lager.js            all lagring (localStorage) + abonnement på endringer
    ruter.js            hash-ruting, laster én side av gangen
    familie.js          reglene: medlemmer, samvær, skole, kalenderoppslag
    uker.js             planen per uke, og navigasjon mellom dem
    dato.js             ukelogikk (mandag = 0), ISO-uker, formatering
    dom.js              el(), esc(), $ og andre småhjelpere
    modal.js            felles dialogboks + bekreft()
    toast.js            kort melding nederst
  data/               rene data og datamodell
    standard.js         standarddata for en ny installasjon
    migrering.js        oppgraderer gamle lagrede data (v1–v4 → v5)
    oppskrifter.js      oppskriftene
    menyer.js           ferdige ukesmenyer
    handlekategorier.js butikkategorier + gjetting av kategori
    skolerute.js        ferieperioder (må kontrolleres!)
  funksjoner/         logikk som deles av flere sider
    middag.js           valg, historikk, forslag
    handleliste.js      legge til, slå sammen, bygge fra uka
    oppgaver.js         lommepenger og rydding per barn
    celleeditor.js      dialogen for å redigere en rute i ukeplanen
    oppskriftmodal.js   oppskriftsdialogen
    eventmodal.js       detaljer om en kalenderaktivitet
    sondag.js           søndagsplanleggingen
    faste.js            faste ukentlige aktiviteter
    moduler.js          dra-og-slipp av moduler
  tjenester/          alt som snakker med omverdenen
    vaer.js             MET (api.met.no)
    buss.js             Entur
    ical.js             iCal/ICS-parsing og henting
    forslag.js          forslagsboksen (Web3Forms / e-post)
    sky.js              deling mellom enheter (Supabase)
  sider/              én fil per side – lastes først når man går dit
  ui/                 gjenbrukbare visningsdeler (skall, moduler, lister, tema)
  styles/             stilark delt etter område
supabase/             databaseskjema og oppsettveiledning for deling
test/                 enhetstester
verktoy/              test- og skjermbildeskript
```

**Regelen:** en side skal kunne endres uten å røre andre sider. Trenger to sider
det samme, flyttes det til `funksjoner/` eller `kjerne/`.

### Hvordan en side ser ut

Hver side eksporterer én funksjon:

```js
export function tegn(rot) {
  rot.append(/* … innholdet … */);
  return () => {
    /* valgfri opprydding når man forlater siden */
  };
}
```

Ruteren kaller `tegn()` når man går til siden, og oppryddingsfunksjonen når man
går videre. Nye sider legges til i listen `SIDER` i `src/kjerne/ruter.js`.

### Data

All data ligger i `localStorage` under nøkkelen `familieplanlegger_v1` – samme
nøkkel som før, så data fra den gamle appen leses inn og oppgraderes automatisk
første gang. Oppgraderingen skjer i `src/data/migrering.js` og er dekket av
tester (`npm test`).

Selve planen ligger per uke, under `uker["2026-W33"]`. Sider leser og skriver
gjennom `src/kjerne/uker.js` framfor å røre strukturen direkte, slik at
ukevelgeren og I dag-siden kan se på hver sin uke samtidig.

Sider leser data med `hentData()` og lagrer med `lagre()` eller `oppdater()`.
`oppdater()` varsler også andre deler av appen, slik at f.eks. I dag-siden
oppdaterer seg når du endrer noe et annet sted.

---

## Publisering

`.github/workflows/deploy.yml` bygger og publiserer til GitHub Pages ved hver
push til `main`. For at det skal virke må Pages slås på i repoet:

**Settings → Pages → Build and deployment → Source: GitHub Actions**

Appen kan også legges på hvilken som helst webserver – bare kopier innholdet i
`dist/`. Alle stier er relative, så den fungerer også i en undermappe.

---

## Deling mellom enheter

Appen kan kjøres på to måter:

- **Delt** – alle logger inn og ser den samme planen. Endringer dukker opp på
  de andre enhetene med én gang. Krever et engangsoppsett i Supabase, se
  [`supabase/OPPSETT.md`](./supabase/OPPSETT.md).
- **Bare lokalt** – velg «Bruk bare på denne enheten» på innloggingsskjermen.
  Da lagres alt i nettleseren, og ingenting deles.

Valget kan endres når som helst under Innstillinger → Deling.

---

## Personvern og data

Uten deling ligger alt lokalt i nettleseren på den enheten du bruker.
Ingenting sendes til noen server, bortsett fra:

- **Værdata** hentes fra `api.met.no` (kun koordinater sendes)
- **Bussavganger** hentes fra `api.entur.io` (kun holdeplass-ID)
- **Kalender** hentes fra adressen du selv legger inn
- **Forslag** sendes til e-post hvis du bruker forslagsboksen

Med deling slått på ligger planen i tillegg i din egen Supabase-database, som
bare innloggede familiemedlemmer har tilgang til.

Ta en JSON-eksport innimellom (Innstillinger → Data) som sikkerhetskopi. Tømmer
du nettleserdata, forsvinner planen.

---

## Hva er nytt i versjon 5

**Struktur**
- Delt opp i egne sider og moduler, med byggesteg (Vite)
- Automatiske tester: datamigrering, røyktest og funksjonstest i nettleser

**Nye funksjoner**
- **I dag-side** som samler alt som gjelder akkurat nå
- **Handleliste som egen side**, sortert etter butikkategori, med sammenslåing av
  like varer og deleknapp
- **Familieside** der medlemmer, farger, roller og bursdager kan redigeres –
  ingenting er lenger låst til navnene David/Maria/Josefine/John/Pernille
- **Oppgaver og rydding for alle barn**, ikke bare ett
- **Middagshistorikk**: appen husker hva dere har spist og foreslår retter det er
  lenge siden sist
- **Egne oppskrifter** kan legges inn
- **Bursdager** vises på I dag-siden og i ukeplanen
- **Mørk modus** og storskjermvisning (for kjøkkenbrett)
- **Installerbar app** (PWA) som virker offline
- Fjerde ukesmeny: «Rask uke (maks 25 min)»
- Egen bekreftelsesdialog i stedet for nettleserens `confirm()`

**Endret oppførsel**
- Tømmer du en levering/henting-rute, blir den stående tom. Før ble
  standardverdien fylt inn igjen ved neste innlasting.
