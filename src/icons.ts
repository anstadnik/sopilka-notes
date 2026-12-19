// Line drawings on a 64 x 64 grid. The stylesheet sets the stroke; `.icon` sizes them to the text.
const PATHS = {
  battle: '<path d="M10 52V30a22 22 0 0 1 44 0v22l-7-6-7 6-8-6-8 6-7-6z"/><circle cx="24" cy="29" r="4"/><circle cx="40" cy="29" r="4"/>',
  sheet: '<path d="M6 20h52M6 30h52M6 40h52M6 50h52"/><circle cx="20" cy="40" r="5"/><path d="M25 40V16"/><circle cx="42" cy="30" r="5"/><path d="M47 30V8"/>',
  direction: '<path d="M20 50V16M10 27l10-11 10 11M44 14v34M34 37l10 11 10-11"/>',
  find: '<circle cx="12" cy="22" r="7"/><circle cx="32" cy="22" r="7"/><circle cx="52" cy="22" r="7"/><circle cx="22" cy="46" r="7"/><circle cx="42" cy="46" r="7"/><path d="M29 22l2.5 2.5 4-5"/>',
  tuner: '<path d="M8 46a24 24 0 0 1 48 0"/><path d="M32 46L42 24"/><circle cx="32" cy="46" r="3"/><path d="M32 16v6M12 34l5 3M52 34l-5 3"/>',
  back: '<path d="M52 32H14M28 16L12 32l16 16"/>',
  next: '<path d="M12 32h38M36 16l16 16-16 16"/>',
  up: '<path d="M32 54V12M14 28l18-18 18 18"/>',
  down: '<path d="M32 10v42M14 36l18 18 18-18"/>',
  replay: '<path d="M52 32a20 20 0 1 1-6-14M48 6v14H34"/>',
  check: '<path d="M12 34l14 14 26-30"/>',
  cross: '<path d="M16 16l32 32M48 16L16 48"/>',
  pause: '<path d="M22 14v36M42 14v36"/>',
  sound: '<path d="M8 26h10l14-12v36L18 38H8zM42 22a14 14 0 0 1 0 20M50 14a26 26 0 0 1 0 36"/>',
  mute: '<path d="M8 26h10l14-12v36L18 38H8zM42 24l16 16M58 24L42 40"/>',
  star: '<path d="M32 6l8 17 18 2-13 13 3 19-16-9-16 9 3-19L6 25l18-2z"/>',
};

export type IconName = keyof typeof PATHS;

/** An inline SVG icon. It is decoration: the button or text next to it carries the meaning. */
export function icon(name: IconName): string {
  return `<svg class="icon" viewBox="0 0 64 64" aria-hidden="true">${PATHS[name]}</svg>`;
}
