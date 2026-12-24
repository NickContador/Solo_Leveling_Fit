export const STORAGE_PREFIX = 'ascend-fit-gamification';
export const SCHEMA_VERSION = 'v2';

export function getUserStorageKey(uid?: string | null): string {
  const scope = uid && uid.trim().length > 0 ? uid.trim() : 'guest';
  return `${STORAGE_PREFIX}:${SCHEMA_VERSION}:${scope}`;
}

export const LEGACY_STORAGE_KEY = STORAGE_PREFIX;
export const CURRENT_GUEST_KEY = getUserStorageKey(null);

/** Migra a chave legada (v2 sem escopo) para a chave do escopo atual (guest ou uid). */
export function migrateLegacyStorage(targetUid?: string | null): void {
  try {
    const targetKey = getUserStorageKey(targetUid);
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw && !localStorage.getItem(targetKey)) {
      localStorage.setItem(targetKey, legacyRaw);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
  } catch {
    // armazenamento indisponível (modo privado restrito etc.) — segue sem migrar
  }
}

/** No primeiro login, migra progresso guest -> uid (sem sobrescrever dados existentes do uid). */
export function migrateGuestToUid(uid: string): void {
  try {
    const guestKey = getUserStorageKey(null);
    const uidKey = getUserStorageKey(uid);
    const guestRaw = localStorage.getItem(guestKey);
    if (guestRaw && !localStorage.getItem(uidKey)) {
      localStorage.setItem(uidKey, guestRaw);
      // mantém guest como backup local; não remove
    }
  } catch {
    // noop
  }
}
