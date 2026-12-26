import React, { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import cvUrl from '../assets/documents/cv.pdf?url';
import { cvConfig } from '../config/cvConfig';
import type { Strings } from '../config/strings/en';
import { useStrings } from '../utils/language';

const PROFILES = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/paris-rafail-tataridis-494767231/' },
  { label: 'GitHub', href: 'https://github.com/ParisTat' },
];

const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
const ACCESS_KEY = (import.meta.env.VITE_WEB3FORMS_ACCESS_KEY || '').trim();
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const NAME_MAX_LENGTH = 100;
/** The longest address mail servers accept. */
const EMAIL_MAX_LENGTH = 254;
const MESSAGE_MIN_LENGTH = 10;
const MESSAGE_MAX_LENGTH = 5000;

// Kept as two parts rather than one literal so the address never appears as a
// single plain-text token in the page source for scrapers to harvest.
const CONTACT_EMAIL_USER = 'paris.tataridis';
const CONTACT_EMAIL_DOMAIN = 'gmail.com';

const buildMailtoHref = (t: Strings['contact']): string => {
  const email = `${CONTACT_EMAIL_USER}@${CONTACT_EMAIL_DOMAIN}`;
  const subject = encodeURIComponent(t.mailSubject);
  const body = encodeURIComponent(t.mailBody);
  return `mailto:${email}?subject=${subject}&body=${body}`;
};

interface ContactFormValues {
  name: string;
  email: string;
  message: string;
  botcheck: string;
}

interface ContactFormErrors {
  name?: string;
  email?: string;
  message?: string;
}

interface Web3FormsResponse {
  success?: boolean;
  message?: string;
}

type SubmitStatus = 'idle' | 'submitting' | 'success' | 'error';

const initialValues: ContactFormValues = { name: '', email: '', message: '', botcheck: '' };

// Same order as the fields appear in the DOM, so "first invalid field" matches
// what a keyboard or screen-reader user would reach first.
const VALIDATED_FIELDS: ReadonlyArray<keyof ContactFormErrors> = ['name', 'email', 'message'];

function validateValues(values: ContactFormValues, t: Strings['contact']): ContactFormErrors {
  const errors: ContactFormErrors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const message = values.message.trim();

  if (name.length < 1) {
    errors.name = t.nameRequired;
  } else if (name.length > NAME_MAX_LENGTH) {
    errors.name = t.nameTooLong(NAME_MAX_LENGTH);
  }

  if (!email) {
    errors.email = t.emailRequired;
  } else if (email.length > EMAIL_MAX_LENGTH) {
    errors.email = t.emailTooLong(EMAIL_MAX_LENGTH);
  } else if (!EMAIL_RE.test(email)) {
    errors.email = t.emailInvalid;
  }

  if (message.length < MESSAGE_MIN_LENGTH) {
    errors.message = t.messageTooShort(MESSAGE_MIN_LENGTH);
  } else if (message.length > MESSAGE_MAX_LENGTH) {
    errors.message = t.messageTooLong(MESSAGE_MAX_LENGTH);
  }

  return errors;
}

async function parseJsonResponse(res: Response): Promise<Web3FormsResponse | null> {
  try {
    const json: unknown = await res.json();
    if (json && typeof json === 'object') {
      return json as Web3FormsResponse;
    }
    return null;
  } catch {
    return null;
  }
}

const ContactSection: React.FC = () => {
  const { contact: t, cv, newTab } = useStrings();
  const nameId = useId();
  const emailId = useId();
  const messageId = useId();
  const nameErrorId = useId();
  const emailErrorId = useId();
  const messageErrorId = useId();
  const honeypotId = useId();

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const fieldRefs = { name: nameRef, email: emailRef, message: messageRef };

  const [values, setValues] = useState<ContactFormValues>(initialValues);
  const [fieldErrors, setFieldErrors] = useState<ContactFormErrors>({});
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const isSubmitting = status === 'submitting';

  const handleFieldChange =
    (field: keyof ContactFormValues) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { value } = e.target;
      setValues((prev) => ({ ...prev, [field]: value }));
    };

  // This is a button, not a link: it never navigates via a real href (the
  // address is kept out of the static markup - see the comment above the
  // CONTACT_EMAIL_* constants), it drives navigation itself through
  // window.location. Building the mailto: URL here and assigning it
  // ourselves also means mouse clicks and keyboard (Enter/Space)
  // activation both go through the same, easily-testable code path.
  const handleMailtoClick = () => {
    window.location.href = buildMailtoHref(t);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const errors = validateValues(values, t);
    const firstInvalidField = VALIDATED_FIELDS.find((field) => errors[field]);
    if (firstInvalidField) {
      // Commit the error state to the DOM first: a screen reader reads
      // aria-invalid / aria-describedby when a field takes focus, so they must
      // already be in place when focus moves.
      flushSync(() => setFieldErrors(errors));
      fieldRefs[firstInvalidField].current?.focus();
      return;
    }
    setFieldErrors(errors);

    if (!UUID_RE.test(ACCESS_KEY)) {
      setStatus('error');
      setErrorMsg(t.submitError);
      return;
    }

    setStatus('submitting');
    setErrorMsg('');

    const formData = new FormData();
    formData.append('name', values.name.trim());
    formData.append('email', values.email.trim());
    formData.append('message', `${values.message.trim()}\n\n— Sent via my website`);
    formData.append('access_key', ACCESS_KEY);
    formData.append('subject', 'Website Contact Request');
    formData.append('from_name', 'Portfolio Website');
    formData.append('replyto', values.email.trim());
    formData.append('botcheck', values.botcheck);

    try {
      const res = await fetch(WEB3FORMS_ENDPOINT, { method: 'POST', body: formData });
      const data = await parseJsonResponse(res);

      if (res.ok && data?.success) {
        setStatus('success');
        setValues(initialValues);
        setFieldErrors({});
      } else {
        setStatus('error');
        setErrorMsg(t.submitError);
      }
    } catch {
      setStatus('error');
      setErrorMsg(t.networkError);
    }
  };

  return (
    <section id="contact" className="section">
      <div className="wrap max-w-[820px]">
        <div className="text-center">
          <h2>{t.heading}</h2>
          <p className="lede mx-auto mt-[18px] mb-[30px] text-dim">{t.intro}</p>
          <div className="btns justify-center max-md:grid max-md:grid-cols-2">
            <a
              className="btn btn-main justify-center max-md:col-span-2"
              href={cvUrl}
              download={cvConfig.downloadName}
            >
              {cv}
            </a>
            {PROFILES.map(({ label, href }) => (
              <a
                key={label}
                className="btn justify-center"
                href={href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {label}
                <span className="sr-only"> ({newTab})</span>
              </a>
            ))}
          </div>
        </div>

        <div className="mt-10 rounded-[10px] border border-line bg-panel p-6 md:p-8">
          <form onSubmit={handleSubmit} noValidate aria-busy={isSubmitting} className="space-y-6">
            {/* Honeypot: hidden from sighted users and assistive tech; real visitors never see or fill this in */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor={honeypotId}>{t.honeypot}</label>
              <input
                type="text"
                id={honeypotId}
                name="botcheck"
                tabIndex={-1}
                autoComplete="off"
                value={values.botcheck}
                onChange={handleFieldChange('botcheck')}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor={nameId} className="block text-sm mb-2">
                  {t.name}
                </label>
                <input
                  type="text"
                  ref={nameRef}
                  id={nameId}
                  name="name"
                  autoComplete="name"
                  required
                  maxLength={NAME_MAX_LENGTH}
                  value={values.name}
                  onChange={handleFieldChange('name')}
                  aria-invalid={fieldErrors.name ? true : undefined}
                  aria-describedby={fieldErrors.name ? nameErrorId : undefined}
                  className="field"
                  placeholder={t.namePlaceholder}
                />
                {fieldErrors.name && (
                  <p id={nameErrorId} className="text-error text-sm mt-1">
                    {fieldErrors.name}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor={emailId} className="block text-sm mb-2">
                  {t.email}
                </label>
                <input
                  type="email"
                  ref={emailRef}
                  id={emailId}
                  name="email"
                  autoComplete="email"
                  maxLength={EMAIL_MAX_LENGTH}
                  required
                  value={values.email}
                  onChange={handleFieldChange('email')}
                  aria-invalid={fieldErrors.email ? true : undefined}
                  aria-describedby={fieldErrors.email ? emailErrorId : undefined}
                  className="field"
                  placeholder={t.emailPlaceholder}
                />
                {fieldErrors.email && (
                  <p id={emailErrorId} className="text-error text-sm mt-1">
                    {fieldErrors.email}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor={messageId} className="block text-sm mb-2">
                {t.message}
              </label>
              <textarea
                ref={messageRef}
                id={messageId}
                name="message"
                autoComplete="off"
                required
                rows={5}
                minLength={MESSAGE_MIN_LENGTH}
                maxLength={MESSAGE_MAX_LENGTH}
                value={values.message}
                onChange={handleFieldChange('message')}
                aria-invalid={fieldErrors.message ? true : undefined}
                aria-describedby={fieldErrors.message ? messageErrorId : undefined}
                className="field"
                placeholder={t.messagePlaceholder}
              />
              {fieldErrors.message && (
                <p id={messageErrorId} className="text-error text-sm mt-1">
                  {fieldErrors.message}
                </p>
              )}
            </div>

            <div className="flex items-center gap-4">
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-main disabled:opacity-60"
              >
                {isSubmitting ? t.sending : t.send}
              </button>
            </div>

            <p role="status" aria-live="polite" className="text-glow text-sm">
              {isSubmitting && t.sendingStatus}
              {status === 'success' && t.sent}
            </p>
            {status === 'error' && (
              <p role="alert" className="text-error text-sm">
                {errorMsg}
              </p>
            )}

            <p className="text-sm text-dim">
              {t.tip}{' '}
              <button
                type="button"
                className="text-link underline underline-offset-4 cursor-pointer"
                onClick={handleMailtoClick}
              >
                {t.emailMe}
              </button>
              .
            </p>
          </form>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
