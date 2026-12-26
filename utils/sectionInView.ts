// Where the visitor is on the page, as the id that leads there on the page in the other language:
// the sections of the home page, the headings of a case study.
const ANCHORS = 'main > section[id]:not(#hero), main h2[id]';
/** A section counts once its start is this far up the screen: the top quarter. */
const READING_LINE = 0.25;

/** An empty string at the top of the page, above the first of them. */
export function sectionInView(): string {
  const anchors = [...document.querySelectorAll(ANCHORS)];
  const { scrollHeight } = document.documentElement;
  const { scrollPaddingTop } = getComputedStyle(document.documentElement);
  // Never above where a jump to a section lands, which is just under the sticky bars.
  const line = Math.max(
    window.innerHeight * READING_LINE,
    (parseFloat(scrollPaddingTop) || 0) + 20,
  );
  const passed = () => anchors.filter((anchor) => anchor.getBoundingClientRect().top <= line);
  // At the end of the page the last ones can never reach the line: take the first on screen.
  const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= scrollHeight - 2;
  const onScreen = atEnd
    ? anchors.find((anchor) => anchor.getBoundingClientRect().top >= 0)
    : undefined;
  return (onScreen ?? passed().at(-1))?.id ?? '';
}
