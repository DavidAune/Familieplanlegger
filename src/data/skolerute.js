/* ============================================================
   Skolerute – ferier og fridager.

   Det finnes ingen åpen, maskinlesbar feed fra Trondheim kommune
   som kan hentes direkte i nettleseren. Periodene under er de
   samme som lå i den opprinnelige appen, og er merket «antatt».
   De MÅ kontrolleres mot den offisielle skoleruta før man stoler
   på dem. Egne fridager kan legges inn manuelt eller importeres
   fra CSV/JSON.
   ============================================================ */

export const SKOLERUTER = {
  "2025/26": {
    navn: "Trondheim 2025/26 (antatt)",
    perioder: [
      ["2025-09-29", "2025-10-03", "Høstferie"],
      ["2025-12-22", "2026-01-02", "Juleferie"],
      ["2026-02-23", "2026-02-27", "Vinterferie"],
      ["2026-03-30", "2026-04-06", "Påskeferie"],
      ["2026-05-01", "2026-05-01", "1. mai"],
      ["2026-05-14", "2026-05-14", "Kristi himmelfartsdag"],
      ["2026-05-25", "2026-05-25", "2. pinsedag"],
    ],
  },
};
