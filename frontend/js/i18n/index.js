import en from './en.js';
import hi from './hi.js';
import gu from './gu.js';
import ta from './ta.js';
import te from './te.js';
import bn from './bn.js';

export const translations = { en, hi, gu, ta, te, bn };

export function getStrings(lang) {
    return translations[lang] || translations.en;
}
