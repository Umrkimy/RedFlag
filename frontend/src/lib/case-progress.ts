const caseSessionKey = "redflag_session";
const caseOwnerKey = "redflag_session_owner";

export function savedCase(username: string): string | null {
  try {
    if (localStorage.getItem(caseOwnerKey) !== username) return null;
    const sessionId = localStorage.getItem(caseSessionKey);
    return sessionId && /^[0-9a-f-]{36}$/i.test(sessionId) ? sessionId : null;
  } catch {
    return null;
  }
}

export function saveCase(username: string, sessionId: string) {
  try {
    localStorage.setItem(caseSessionKey, sessionId);
    localStorage.setItem(caseOwnerKey, username);
  } catch {
    // The current case can still be played with storage disabled.
  }
}

export function clearCase(sessionId: string) {
  try {
    if (localStorage.getItem(caseSessionKey) === sessionId) {
      localStorage.removeItem(caseSessionKey);
      localStorage.removeItem(caseOwnerKey);
    }
    localStorage.removeItem("redflag_searched_" + sessionId);
  } catch {
    // A submitted case is locked by the server even if storage is unavailable.
  }
}
