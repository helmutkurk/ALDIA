import wordmarkOnDark from './assets/aldia-wordmark-on-dark.svg';
import { element } from './dom.js';
import { staffError, ui } from './i18n.js';
import { createPreferences } from './preferences.js';

/** Longest wait for the session check before the form shows anyway (slow or sleeping API). */
const CHECK_LIMIT = 800;
const SVG_NS = 'http://www.w3.org/2000/svg';

/** Decorative SVG from path data; the text next to it carries the meaning.
 * @param {string} viewBox @param {Array<[string, Record<string,string>]>} shapes */
function svg(viewBox, shapes, className) {
  const node = document.createElementNS(SVG_NS, 'svg');
  node.setAttribute('viewBox', viewBox);
  node.setAttribute('aria-hidden', 'true');
  if (className) node.setAttribute('class', className);
  for (const [tag, attrs] of shapes) {
    const shape = document.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(attrs))
      shape.setAttribute(name, value);
    node.append(shape);
  }
  return node;
}

/** First screen on load: staff sign-in on the right, product summary on the left. Anyone can
 * continue to the public map without an account; a restored or new staff session closes it.
 * @param {HTMLElement} root
 * @param {{api: object, staff: object, onClose?: (reason: 'login'|'restored'|'public'|'destroyed') => void,
 *   hide?: HTMLElement[], expired?: boolean, ready?: Promise<unknown>}} options
 *   `ready` settles when the saved session has been checked; until then the page stays plain,
 *   so signed-in staff never see the form flash on a reload.
 */
export function createLanding(
  root,
  { api, staff, onClose, hide = [], expired = false, ready },
) {
  let busy = false;
  let open = true;
  root.className = 'landing';
  root.setAttribute('role', 'region');
  root.setAttribute('aria-labelledby', 'landing-title');

  const intro = element('section', 'landing-intro');
  const brand = element('div', 'landing-brand');
  const brandText = element('div', 'landing-brand-text');
  const brandName = document.createElement('img');
  brandName.className = 'landing-brand-name';
  brandName.src = wordmarkOnDark;
  brandName.alt = 'AlDía';
  brandName.width = 168;
  brandName.height = 53;
  brandText.append(
    brandName,
    element('span', 'landing-brand-tagline', ui.brandTagline),
  );
  brand.append(brandText);
  const pitch = element('div', 'landing-pitch');
  pitch.append(
    element('p', 'landing-headline', ui.landing.headline),
    element('p', 'landing-sub', ui.landing.sub),
  );
  const points = element('ul', 'landing-points');
  for (const text of ui.landing.points) {
    const item = element('li');
    const mark = element('span', 'landing-check');
    mark.append(
      svg('0 0 24 24', [
        [
          'path',
          {
            d: 'M5 12.5l4.5 4.5L19 7.5',
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': '3',
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          },
        ],
      ]),
    );
    item.append(mark, document.createTextNode(text));
    points.append(item);
  }
  intro.append(
    brand,
    pitch,
    points,
    element('p', 'landing-foot', ui.landing.footer),
  );

  const side = element('section', 'landing-side');
  const form = element('form', 'landing-form');
  const heading = element('h1', '', ui.login);
  heading.id = 'landing-title';
  heading.tabIndex = -1;
  const head = element('div', 'landing-head');
  head.append(heading, element('p', 'muted', ui.landing.formHelp));
  const field = (id, text, type, autocomplete, maxLength) => {
    const label = element('label', 'landing-field');
    label.htmlFor = id;
    const input = element('input');
    Object.assign(input, { id, type, autocomplete, required: true, maxLength });
    label.append(document.createTextNode(text), input);
    return { label, input };
  };
  const username = field(
    'landing-username',
    ui.username,
    'text',
    'username',
    64,
  );
  const password = field(
    'landing-password',
    ui.password,
    'password',
    'current-password',
    1024,
  );
  const submit = element('button', 'landing-submit', ui.landing.enter);
  submit.type = 'submit';
  const status = element('p', 'landing-status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  if (expired) status.textContent = ui.landing.expired;
  const note = element('div', 'landing-note');
  note.append(
    svg('0 0 24 24', [
      ['rect', { x: '4', y: '11', width: '16', height: '10', rx: '2' }],
      ['path', { d: 'M8 11V7a4 4 0 0 1 8 0v4' }],
    ]),
    element('span', '', ui.landing.lockNote),
  );
  const skip = element('a', 'landing-skip', ui.landing.publicMap);
  skip.href = window.location.hash || '#/';
  form.append(head, username.label, password.label, submit, status, note, skip);
  const preferences = createPreferences();
  side.append(preferences.root, form);
  root.replaceChildren(intro, side);

  const previous = hide.map((node) => node.inert);
  hide.forEach((node) => {
    node.inert = true;
  });
  document.body.classList.add('landing-open');
  let checkTimer;
  root.classList.toggle('landing--checking', Boolean(ready));
  const waiting = ready
    ? Promise.race([
        ready,
        new Promise((resolve) => {
          checkTimer = setTimeout(resolve, CHECK_LIMIT);
        }),
      ])
    : Promise.resolve();
  waiting.then(() => {
    clearTimeout(checkTimer);
    if (!open) return;
    root.classList.remove('landing--checking');
    username.input.focus({ preventScroll: true });
  });

  function close(reason) {
    if (!open) return;
    open = false;
    clearTimeout(checkTimer);
    preferences.destroy();
    unsubscribe();
    password.input.value = '';
    root.hidden = true;
    root.replaceChildren();
    hide.forEach((node, index) => {
      node.inert = previous[index] ?? false;
    });
    document.body.classList.remove('landing-open');
    onClose?.(reason);
  }
  // A cookie session restored by the staff panel, or a login elsewhere, ends the landing.
  const unsubscribe = staff.subscribe(() => {
    // Only the form below counts as a login; a restored session keeps the current page.
    if (staff.getUser?.()) close(busy ? 'login' : 'restored');
  });
  if (staff.getUser?.()) Promise.resolve().then(() => close('restored'));

  skip.addEventListener('click', (event) => {
    event.preventDefault();
    close('public');
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    const secret = password.input.value;
    password.input.value = '';
    busy = true;
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    status.textContent = '';
    try {
      const result = await api.login(username.input.value, secret);
      if (open) staff.setUser(result.user);
    } catch (error) {
      if (open) {
        // Here a 401 always means a wrong username or password, never an expired session.
        status.textContent =
          error.status === 401
            ? ui.landing.wrongCredentials
            : staffError(error);
        submit.disabled = false;
        password.input.focus();
      }
    } finally {
      busy = false;
      submit.disabled = false;
      form.setAttribute('aria-busy', 'false');
    }
  });

  return {
    isOpen: () => open,
    close: () => close('public'),
    destroy() {
      close('destroyed');
    },
  };
}
