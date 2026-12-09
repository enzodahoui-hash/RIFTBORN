/**
 * ONE-TIME migration of pre-V5 local saves (V5 §1.2). The old in-browser economy, demo rewards, local decks and
 * local meta progress are NOT converted into server value — that would mint currency/units from data the player
 * controls. They are moved once into an archive key on this device (never sent to the server) and removed from the
 * live keys, so demo data can never mix with a real account. Running it again does nothing.
 */
const PREFIX = 'conclave.v0.';
const OLD = ['econ', 'rewards-demo', 'decks', 'meta-demo'];
const ARCHIVE = `${PREFIX}archive.pre-v5`;
export function migrateLocalSaves(): { archived: string[] } {
  try {
    if (localStorage.getItem(`${PREFIX}migrated.v5`)) return { archived: [] };
    const found: Record<string, string> = {};
    for (const k of OLD) { const v = localStorage.getItem(PREFIX + k); if (v != null) found[k] = v; }
    if (Object.keys(found).length && !localStorage.getItem(ARCHIVE)) localStorage.setItem(ARCHIVE, JSON.stringify({ at: Date.now(), note: 'Dados locais de demonstração anteriores à V5. Sem valor e nunca enviados ao servidor.', data: found }));
    for (const k of ['econ', 'rewards-demo', 'decks']) localStorage.removeItem(PREFIX + k);   // meta-demo stays: local-only modules still use it (labelled)
    localStorage.setItem(`${PREFIX}migrated.v5`, String(Date.now()));
    return { archived: Object.keys(found) };
  } catch { return { archived: [] }; }
}
