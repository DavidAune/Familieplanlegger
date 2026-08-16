/* ============================================================
   Oppkobling mot Supabase.

   Disse to verdiene er ment å ligge i nettleseren – nøkkelen er
   en «publishable key», som ikke gir tilgang til noe i seg selv.
   All beskyttelse ligger i radsikkerheten (RLS) i databasen:
   man må være innlogget, og man ser bare sin egen families rad.
   Skjemaet ligger i supabase/skjema.sql.
   ============================================================ */

export const SKY = {
  url: "https://yionzemismwdibteewir.supabase.co",
  nokkel: "sb_publishable_4lX0eql1UpfFzRXrXzJQgQ_2Sx-0p55",
};

/** Er appen satt opp mot en sky-database i det hele tatt? */
export function skyErKonfigurert() {
  return Boolean(SKY.url && SKY.nokkel);
}
