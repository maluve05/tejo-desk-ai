import { useEffect, useId, useRef, useState } from "react";
import { useConsent, type Optional } from "../consent/ConsentContext";
import type { Key } from "../i18n/en";
import { useT } from "../i18n/LanguageContext";

const NONE: Optional = { preferences: false, analytics: false, marketing: false };
const ALL: Optional = { preferences: true, analytics: true, marketing: true };
const OPTIONAL: Array<{ key: keyof Optional; label: Key; body: Key }> = [
  { key: "preferences", label: "cookie.preferences", body: "cookie.preferencesBody" },
  { key: "analytics", label: "cookie.analytics", body: "cookie.analyticsBody" },
  { key: "marketing", label: "cookie.marketing", body: "cookie.marketingBody" },
];

/** First-visit cookie pop-up: a small glass card, bottom left. Non-modal dialog; Esc does not
 *  dismiss it (no choice = no consent). Accept all and Reject all look the same (L4).
 *  PLACEHOLDER wording and categories until real cookies exist. */
export function CookieBanner() {
  const t = useT();
  const { open, detailed, choice, save } = useConsent();
  const [choosing, setChoosing] = useState(detailed);
  const [opts, setOpts] = useState<Optional>(() => (choice ? { ...choice } : NONE));
  const headRef = useRef<HTMLHeadingElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    setChoosing(detailed);
    setOpts(choice ? { preferences: choice.preferences, analytics: choice.analytics, marketing: choice.marketing } : NONE);
    headRef.current?.focus({ preventScroll: true });
  }, [open, detailed]); // reset only when the pop-up opens

  if (!open) return null;

  return (
    <div className="cookie glass" role="dialog" aria-modal="false" aria-labelledby={`${id}-title`} aria-describedby={`${id}-text`}>
      <h2 className="cookie__title" id={`${id}-title`} tabIndex={-1} ref={headRef}>
        {t("cookie.title")}
      </h2>
      <p className="cookie__text" id={`${id}-text`}>
        {t("cookie.text")}{" "}
        {!choosing ? (
          <a
            href="#cookie-settings"
            onClick={(e) => {
              e.preventDefault();
              setChoosing(true);
            }}
          >
            {t("cookie.settings")}
          </a>
        ) : null}
      </p>

      {choosing ? (
        <ul className="cookie__list">
          <li className="cookie__row">
            <div>
              <label className="cookie__label" htmlFor={`${id}-necessary`}>
                {t("cookie.necessary")}
              </label>
              <p className="cookie__body">{t("cookie.necessaryBody")}</p>
            </div>
            <input id={`${id}-necessary`} className="switch" type="checkbox" role="switch" checked disabled aria-describedby={`${id}-always`} />
            <span className="visually-hidden" id={`${id}-always`}>
              {t("cookie.alwaysOn")}
            </span>
          </li>
          {OPTIONAL.map((c) => (
            <li key={c.key} className="cookie__row">
              <div>
                <label className="cookie__label" htmlFor={`${id}-${c.key}`}>
                  {t(c.label)}
                </label>
                <p className="cookie__body">{t(c.body)}</p>
              </div>
              <input
                id={`${id}-${c.key}`}
                className="switch"
                type="checkbox"
                role="switch"
                checked={opts[c.key]}
                onChange={(e) => setOpts((o) => ({ ...o, [c.key]: e.target.checked }))}
              />
            </li>
          ))}
        </ul>
      ) : null}

      <div className="cookie__actions">
        <button type="button" className="btn btn--secondary cookie__btn" onClick={() => save(ALL)}>
          {t("cookie.acceptAll")}
        </button>
        <button type="button" className="btn btn--secondary cookie__btn" onClick={() => save(NONE)}>
          {t("cookie.rejectAll")}
        </button>
        {choosing ? (
          <button type="button" className="btn btn--primary cookie__btn cookie__btn--wide" onClick={() => save(opts)}>
            {t("cookie.save")}
          </button>
        ) : (
          <button type="button" className="btn btn--quiet cookie__btn" onClick={() => setChoosing(true)}>
            {t("cookie.choose")}
          </button>
        )}
      </div>
    </div>
  );
}

/** Fallback if the card above fails to render (R4): the same three choices, no panel. */
export function PlainCookieBanner() {
  const t = useT();
  const { open, save } = useConsent();
  if (!open) return null;
  return (
    <div className="cookie cookie--plain" role="dialog" aria-modal="false" aria-label={t("cookie.title")}>
      <p className="cookie__text">{t("cookie.text")}</p>
      <div className="cookie__actions">
        <button type="button" className="btn btn--secondary cookie__btn" onClick={() => save(ALL)}>
          {t("cookie.acceptAll")}
        </button>
        <button type="button" className="btn btn--secondary cookie__btn" onClick={() => save(NONE)}>
          {t("cookie.rejectAll")}
        </button>
      </div>
    </div>
  );
}
