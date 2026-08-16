/* ============================================================
   Sky-synkronisering mot Supabase.

   Modellen er én rad per familie som holder hele planen som JSON.
   Når noe endres lokalt, lastes dokumentet opp etter en kort pause;
   når noen andre endrer noe, kommer det ned via sanntidskanalen.

   Merk om konflikter: siste skriving vinner. Fordi endringer sendes
   i løpet av et sekund og kommer ned igjen med én gang, er vinduet
   der to personer kan skrive over hverandre svært kort – men det
   finnes. Redigerer begge samme rute i samme sekund, er det den som
   var sist ute som blir stående.
   ============================================================ */

import { SKY, skyErKonfigurert } from "../sky-config.js";
import { hentData, erstattData, settLagringslytter, utenSynk } from "../kjerne/lager.js";

const PUSH_PAUSE_MS = 900;

let klient = null;
let klientLofte = null;
let familieId = null;
let kjentVersjon = 0;
let kanal = null;
let pushTimer = null;
let venterPaaPush = false;

let status = { tilstand: "av", melding: "Ikke pålogget", sistSynk: null };
const lyttere = new Set();

/* ---------- Status ---------- */

export function skyStatus() {
  return { ...status };
}

export function vedSkyendring(fn) {
  lyttere.add(fn);
  return () => lyttere.delete(fn);
}

function settStatus(tilstand, melding) {
  status = { ...status, tilstand, melding };
  lyttere.forEach((fn) => {
    try {
      fn(skyStatus());
    } catch (e) {
      console.warn("Sky-lytter feilet", e);
    }
  });
}

/* ---------- Klient og innlogging ---------- */

/**
 * Supabase-biblioteket lastes først når det trengs, slik at de som
 * bruker appen lokalt slipper å laste ned noe de ikke bruker.
 */
export async function skyKlient() {
  if (!skyErKonfigurert()) return null;
  if (klient) return klient;
  if (!klientLofte) {
    klientLofte = import("@supabase/supabase-js").then(({ createClient }) => {
      klient = createClient(SKY.url, SKY.nokkel, {
        auth: { persistSession: true, autoRefreshToken: true },
      });
      return klient;
    });
  }
  return klientLofte;
}

export async function innloggetBruker() {
  const k = await skyKlient();
  if (!k) return null;
  const { data } = await k.auth.getSession();
  return data?.session?.user || null;
}

export async function loggInn(epost, passord) {
  const k = await skyKlient();
  if (!k) throw new Error("Sky-synk er ikke satt opp");
  const { data, error } = await k.auth.signInWithPassword({
    email: epost.trim(),
    password: passord,
  });
  if (error) throw new Error(oversettFeil(error.message));
  return data.user;
}

export async function loggUt() {
  stoppSynk();
  const k = await skyKlient();
  if (k) await k.auth.signOut();
  settStatus("av", "Logget ut");
}

function oversettFeil(melding) {
  const m = String(melding || "").toLowerCase();
  if (m.includes("invalid login")) return "Feil e-post eller passord";
  if (m.includes("email not confirmed")) return "E-posten er ikke bekreftet ennå";
  if (m.includes("failed to fetch")) return "Får ikke kontakt med serveren";
  return melding;
}

/* ---------- Oppstart av synk ---------- */

/**
 * Kobler til familiens rad og holder den i takt med den lokale planen.
 * `velgKilde` kalles hvis både skyen og enheten har innhold fra før,
 * og skal svare "sky" eller "lokal".
 */
export async function startSynk({ velgKilde } = {}) {
  const k = await skyKlient();
  if (!k) return false;

  const bruker = await innloggetBruker();
  if (!bruker) {
    settStatus("av", "Ikke pålogget");
    return false;
  }

  settStatus("kobler", "Kobler til …");

  const { data: medlemskap, error: mFeil } = await k
    .from("medlemskap")
    .select("familie")
    .limit(1);

  if (mFeil) {
    settStatus("feil", "Klarte ikke hente familien: " + mFeil.message);
    return false;
  }
  if (!medlemskap?.length) {
    settStatus(
      "feil",
      "Brukeren er ikke knyttet til noen familie ennå. Se supabase/skjema.sql, steg 2.",
    );
    return false;
  }

  familieId = medlemskap[0].familie;

  const { data: rad, error: fFeil } = await k
    .from("familie")
    .select("data, versjon")
    .eq("id", familieId)
    .single();

  if (fFeil) {
    settStatus("feil", "Klarte ikke lese planen: " + fFeil.message);
    return false;
  }

  kjentVersjon = rad.versjon || 0;

  const skyHarInnhold = harInnhold(rad.data);
  const lokaltHarInnhold = harInnhold(hentData());

  if (skyHarInnhold && lokaltHarInnhold) {
    const valg = typeof velgKilde === "function" ? await velgKilde() : "sky";
    if (valg === "lokal") await lastOpp(true);
    else taImot(rad.data);
  } else if (skyHarInnhold) {
    taImot(rad.data);
  } else {
    await lastOpp(true);
  }

  lyttPaaEndringer();
  settLagringslytter(planlagtPush);
  settStatus("paa", "Synkronisert");
  status.sistSynk = new Date().toISOString();
  return true;
}

export function stoppSynk() {
  settLagringslytter(null);
  clearTimeout(pushTimer);
  if (kanal && klient) {
    klient.removeChannel(kanal);
  }
  kanal = null;
  familieId = null;
}

/** Har dokumentet noe familien faktisk har lagt inn? */
function harInnhold(d) {
  if (!d || typeof d !== "object") return false;
  if (Object.keys(d).length === 0) return false;
  const uker = d.uker || {};
  if (Object.keys(uker).length) return true;
  if ((d.handle || []).length) return true;
  if ((d.bursdager || []).length) return true;
  if ((d.middagshistorikk || []).length) return true;
  if ((d.egneOppskrifter || []).length) return true;
  return false;
}

/* ---------- Ned fra skyen ---------- */

function taImot(nyData) {
  if (!nyData || typeof nyData !== "object" || !Object.keys(nyData).length) return;
  // erstattData varsler selv, men gjør det uten å utløse en ny opplasting
  utenSynk(() => {
    erstattData(nyData);
  });
  status.sistSynk = new Date().toISOString();
}

function lyttPaaEndringer() {
  const k = klient;
  if (!k || !familieId) return;
  if (kanal) k.removeChannel(kanal);

  kanal = k
    .channel("familie-" + familieId)
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "familie", filter: `id=eq.${familieId}` },
      (melding) => {
        const ny = melding.new;
        if (!ny) return;
        // Vår egen skriving kommer også tilbake – den kan vi hoppe over
        if (ny.versjon <= kjentVersjon) return;
        kjentVersjon = ny.versjon;
        taImot(ny.data);
        settStatus("paa", "Oppdatert fra en annen enhet");
      },
    )
    .subscribe();
}

/* ---------- Opp til skyen ---------- */

function planlagtPush() {
  if (!familieId) return;
  venterPaaPush = true;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => lastOpp(false), PUSH_PAUSE_MS);
}

async function lastOpp(forste) {
  const k = klient;
  if (!k || !familieId) return;

  venterPaaPush = false;
  const doc = JSON.parse(JSON.stringify(hentData()));

  const { data, error } = await k
    .from("familie")
    .update({
      data: doc,
      versjon: kjentVersjon + 1,
      oppdatert: new Date().toISOString(),
      oppdatert_av: (await innloggetBruker())?.email || null,
    })
    .eq("id", familieId)
    .select("versjon")
    .single();

  if (error) {
    settStatus("feil", "Klarte ikke lagre til skyen: " + error.message);
    return;
  }

  kjentVersjon = data.versjon;
  status.sistSynk = new Date().toISOString();
  settStatus("paa", forste ? "Planen er lastet opp" : "Lagret");
}

/** Send det som eventuelt ligger og venter, med én gang. */
export async function synkNaa() {
  if (venterPaaPush) {
    clearTimeout(pushTimer);
    await lastOpp(false);
  }
}
