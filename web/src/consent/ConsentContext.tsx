import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

// Cookie consent. Stored only in localStorage as "tejo-consent"; no cookie is set for it, no
// personal data is stored and nothing is sent to the server. Theme and language count as
// necessary (the visitor sets them directly). No tracker exists yet: any future one MUST call
// hasConsent(category) before it loads (L5).
export type Category = "necessary" | "preferences" | "analytics" | "marketing";
export interface Choice {
  v: 1;
  necessary: true;
  preferences: boolean;
  analytics: boolean;
  marketing: boolean;
  at: string;
}
export type Optional = Pick<Choice, "preferences" | "analytics" | "marketing">;

const KEY = "tejo-consent";
const VERSION = 1;

/** The saved choice, or null if there is none or it is unreadable / an old version. */
export function readConsent(): Choice | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const c: unknown = JSON.parse(raw);
    if (!c || typeof c !== "object") return null;
    const o = c as Record<string, unknown>;
    if (o.v !== VERSION || o.necessary !== true) return null;
    if (typeof o.preferences !== "boolean" || typeof o.analytics !== "boolean" || typeof o.marketing !== "boolean") return null;
    if (typeof o.at !== "string") return null;
    return { v: 1, necessary: true, preferences: o.preferences, analytics: o.analytics, marketing: o.marketing, at: o.at };
  } catch {
    return null;
  }
}

/** The one gate every future tracker must call. Necessary is always allowed. */
export function hasConsent(category: Category): boolean {
  if (category === "necessary") return true;
  const c = readConsent();
  return !!c && c[category] === true;
}

function writeConsent(opt: Optional): Choice {
  const choice: Choice = { v: VERSION, necessary: true, ...opt, at: new Date().toISOString() };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(choice));
  } catch {
    /* storage blocked: the choice holds for this visit only */
  }
  return choice;
}

interface ConsentValue {
  choice: Choice | null;
  /** Whether the pop-up is showing, and whether it opened on the detailed panel. */
  open: boolean;
  detailed: boolean;
  save: (opt: Optional) => void;
  reopen: () => void;
  hasConsent: (category: Category) => boolean;
}

const Ctx = createContext<ConsentValue | null>(null);

export function ConsentProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState<Choice | null>(() => readConsent());
  const [open, setOpen] = useState(() => readConsent() === null);
  const [detailed, setDetailed] = useState(false);

  const save = useCallback((opt: Optional) => {
    setChoice(writeConsent(opt));
    setOpen(false);
    setDetailed(false);
  }, []);

  const reopen = useCallback(() => {
    setDetailed(true);
    setOpen(true);
  }, []);

  const value = useMemo<ConsentValue>(
    () => ({ choice, open, detailed, save, reopen, hasConsent }),
    [choice, open, detailed, save, reopen],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useConsent(): ConsentValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useConsent outside ConsentProvider");
  return v;
}
