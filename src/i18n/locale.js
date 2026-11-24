/**
 * The site's locale, in its own tiny module so light pages (the homepage, analytics) can read it
 * without loading the pre-game string dictionary. Only locales with a usable translated GAME belong in
 * AVAILABLE_LOCALES; the game is English-only today.
 */
export const AVAILABLE_LOCALES = ['en'];
export const LOCALE = 'en';
