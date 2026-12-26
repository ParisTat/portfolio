// Pictures shared by the project cards and the case study pages.
import quizGreek from '../assets/images/black-holes-quiz-el.webp';
import quiz from '../assets/images/black-holes-quiz.webp';
import theory from '../assets/images/black-holes-theory.webp';
import talentPool from '../assets/images/talentpool-home.webp';

/** Key of the picture's alt text in config/strings/. */
export type AltKey = 'quizCard' | 'quizStudy' | 'talentPool';

export interface Screen {
  src: string;
  /** The same view captured in Greek, for the Greek pages. */
  greekSrc?: string;
  /** None for a decorative picture. */
  alt?: AltKey;
}

export type Picture =
  /** The Ever After architecture diagram, drawn as inline SVG (components/EverAfterDiagram). */
  | { kind: 'diagram' }
  /** Real screenshots. A second one cross-fades in on hover and is decorative. */
  | {
      kind: 'screens';
      screens: Screen[];
      /** The picture's own page colour. The whole picture then shows, with this around it. */
      backdrop: string;
    };

export const diagramPicture: Picture = { kind: 'diagram' };

export const blackHolesCardPicture: Picture = {
  kind: 'screens',
  backdrop: '#000',
  screens: [{ src: quiz, greekSrc: quizGreek, alt: 'quizCard' }, { src: theory }],
};

export const blackHolesStudyPicture: Picture = {
  kind: 'screens',
  backdrop: '#000',
  screens: [{ src: quiz, greekSrc: quizGreek, alt: 'quizStudy' }],
};

export const talentPoolPicture: Picture = {
  kind: 'screens',
  backdrop: '#f9fafb',
  screens: [{ src: talentPool, alt: 'talentPool' }],
};
