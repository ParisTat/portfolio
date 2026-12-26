// The URL is the language choice: Greek pages live under `<base>el/`. Each HTML entry states its
// language in `<html lang>`, and mountPage hands it to the components through this context.
import { createContext, useContext } from 'react';
import { el } from '../config/strings/el';
import { en, type Strings } from '../config/strings/en';

export type Lang = 'en' | 'el';

const STRINGS: Record<Lang, Strings> = { en, el };

export const LanguageContext = createContext<Lang>('en');

export const useLang = (): Lang => useContext(LanguageContext);

export const useStrings = (): Strings => STRINGS[useLang()];

export const toLang = (htmlLang: string): Lang => (htmlLang === 'el' ? 'el' : 'en');

/** The home page of a language, honouring the Vite base (`/portfolio/` in production). */
export const homePath = (lang: Lang): string =>
  `${import.meta.env.BASE_URL}${lang === 'el' ? 'el/' : ''}`;
