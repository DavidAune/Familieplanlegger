# Sette opp deling mellom enheter

Dette gjøres én gang. Etterpå ser alle i familien den samme planen, og
endringer dukker opp på de andre enhetene med én gang.

Prosjektet er allerede koblet til i koden (`src/sky-config.js`), så det som
gjenstår er å lage tabellene og brukerne.

---

## 1. Lag tabellene

1. Gå til [supabase.com](https://supabase.com) → prosjektet ditt
2. Velg **SQL Editor** i menyen til venstre → **New query**
3. Lim inn hele innholdet i [`skjema.sql`](./skjema.sql) og trykk **Run**

Du skal få «Success. No rows returned». Fila er trygg å kjøre om igjen hvis
noe skulle feile underveis.

---

## 2. Lag brukerne

**Authentication → Users → Add user → Create new user**

Lag én bruker per voksen, for eksempel:

| E-post | Passord |
|---|---|
| din e-post | velg selv |
| Marias e-post | velg selv |

Huk av for **Auto Confirm User**, ellers må e-posten bekreftes først.

---

## 3. Knytt brukerne til familien

Tilbake i **SQL Editor**. Kjør først denne (bare én gang):

```sql
insert into public.familie (navn) values ('Familien Aune');
```

Så denne, med de faktiske e-postadressene:

```sql
insert into public.medlemskap (bruker, familie)
select u.id, f.id
from auth.users u
cross join (select id from public.familie limit 1) f
where u.email in ('david.e.aune@gmail.com', 'maria@example.com')
on conflict do nothing;
```

Sjekk at det ble riktig:

```sql
select u.email, f.navn
from public.medlemskap m
join auth.users u on u.id = m.bruker
join public.familie f on f.id = m.familie;
```

Du skal se én linje per person.

---

## 4. Logg inn i appen

Åpne appen. Du møter nå en innloggingsskjerm. Logg inn med e-posten og
passordet du laget.

Har du allerede en plan liggende på enheten, spør appen hvilken som skal
gjelde – den som ligger i skyen, eller den du har lokalt. Første gang velger
du **«Last opp planen herfra»**, så blir din plan utgangspunktet for alle.

Når det virker, står det **«Delt med familien»** øverst til høyre.

---

## Godt å vite

**Er det trygt at nøkkelen ligger i koden?**
Ja. `sb_publishable_...`-nøkkelen er laget for å ligge i nettleseren, og gir
ingen tilgang i seg selv. Beskyttelsen ligger i radsikkerheten (RLS) som
`skjema.sql` slår på: man må være innlogget, og man ser bare familien man er
medlem av. Uten innlogging får man ingenting ut av databasen.

**Hva om to redigerer samtidig?**
Endringer sendes opp etter ca. ett sekund og kommer ned igjen med én gang, så
i praksis ser dere hverandres endringer fortløpende. Skriver dere i samme rute
i samme sekund, er det den siste som blir stående.

**Hva om nettet er borte?**
Appen fortsetter å virke – alt lagres lokalt som før, og sendes opp igjen når
nettet er tilbake. Merk at endringer gjort offline på to enheter samtidig kan
overskrive hverandre når begge kommer på nett.

**Kan jeg bruke appen uten innlogging?**
Ja. Velg «Bruk bare på denne enheten» på innloggingsskjermen. Da lagres alt
lokalt og ingenting deles. Du kan bytte senere under Innstillinger → Deling.

**Barna?**
De trenger ikke egne brukere for å bruke oppgave- og ryddesidene – de kan bruke
en enhet som allerede er logget inn. Vil du at de skal ha egne pålogginger,
lag brukere for dem på samme måte og legg dem inn i `medlemskap`.
