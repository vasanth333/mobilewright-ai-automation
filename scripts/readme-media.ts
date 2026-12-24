// Generates the animated README SVGs in docs/media, in the style of docs/media/hero.svg.
// Run: npm run readme-media
// Rules: CSS keyframes only, no scripts or external resources, text at least 22, 10 s loops that hold the
// final state for 3 s, and the base styles are the finished picture (shown when motion is reduced).
import { writeFileSync } from 'node:fs';

const LOOP = 10; // seconds
const W = 1280;
const MIN_TEXT = 22;

const color = {
  bg: '#17223b',
  panel: '#0f182c',
  line: '#33456b',
  text: '#f4f1e8',
  sub: '#a9b6d3',
  amber: '#ffb347',
  mint: '#6fdcb8',
  blue: '#9cc4ff',
  coral: '#ff7d7d',
  phone: '#0a1020',
  screen: '#eef0f6',
  ink: '#17223b',
  muted: '#7d879c',
  code: '#f3d9a4',
};

// ---------- shared helpers ----------

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Seconds in the loop as a keyframe percentage. */
const p = (t: number): string => `${+((Math.min(Math.max(t, 0), LOOP) / LOOP) * 100).toFixed(2)}%`;

interface TextOptions {
  size?: number;
  weight?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  mono?: boolean;
  cls?: string;
}

/** A text element; throws if the size is under the README minimum. */
function text(x: number, y: number, content: string, o: TextOptions = {}): string {
  const size = o.size ?? MIN_TEXT;
  if (size < MIN_TEXT) throw new Error(`Text "${content}" is ${size}px; the minimum is ${MIN_TEXT}px`);
  const cls = [o.mono ? 'm' : 's', o.cls].filter(Boolean).join(' ');
  return `<text x="${x}" y="${y}" class="${cls}" font-size="${size}"${o.weight ? ` font-weight="${o.weight}"` : ''} fill="${o.fill ?? color.text}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''} xml:space="preserve">${esc(content)}</text>`;
}

/** Collects named keyframe animations for one SVG. */
class Motion {
  private rules: string[] = [];
  private count = 0;

  /** Adds an animation and returns the class name that plays it. */
  add(stops: Array<[string, string]>, timing = ''): string {
    const name = `a${++this.count}`;
    const body = stops.map(([at, decl]) => `${at}{${decl}}`).join('');
    this.rules.push(`@keyframes ${name}{${body}}.${name}{animation:${name} ${LOOP}s ${timing} infinite}`);
    return name;
  }

  /** Slides a screen in from the right at t; it stays until the loop resets. */
  slideIn(t: number, distance: number): string {
    return this.add(
      [
        [`0%,${p(t)}`, `transform:translateX(${distance}px)`],
        [`${p(t + 0.45)},97%`, 'transform:none'],
        ['99%,100%', `transform:translateX(${distance}px)`],
      ],
      'cubic-bezier(.3,.8,.3,1)',
    );
  }

  /** Visible between t0 and t1 (a highlight band or a short-lived label). */
  between(t0: number, t1: number): string {
    return this.add([
      [`0%,${p(t0 - 0.1)}`, 'opacity:0'],
      [`${p(t0)},${p(t1)}`, 'opacity:1'],
      [`${p(t1 + 0.15)},100%`, 'opacity:0'],
    ]);
  }

  /** Fades in at t and stays until the loop resets. */
  appear(t: number): string {
    return this.add([
      [`0%,${p(t)}`, 'opacity:0'],
      [`${p(t + 0.3)},97%`, 'opacity:1'],
      ['99%,100%', 'opacity:0'],
    ]);
  }

  /** A tick (or cross) that pops in at t. */
  pop(t: number): string {
    return this.add([
      [`0%,${p(t)}`, 'transform:scale(0)'],
      [p(t + 0.2), 'transform:scale(1.15)'],
      [`${p(t + 0.32)},97%`, 'transform:scale(1)'],
      ['99%,100%', 'transform:scale(0)'],
    ]);
  }

  /** A tap ripple at t. */
  ripple(t: number): string {
    return this.add([
      [`0%,${p(t)}`, 'opacity:0;transform:scale(.3)'],
      [p(t + 0.12), 'opacity:.85;transform:scale(.6)'],
      [`${p(t + 0.5)},100%`, 'opacity:0;transform:scale(1.7)'],
    ]);
  }

  /** Typing: a cover slides off `chars` characters between t0 and t1. */
  typing(t0: number, t1: number, chars: number, width: number): string {
    return this.add([
      [`0%,${p(t0)}`, `transform:none;animation-timing-function:steps(${chars})`],
      [`${p(t1)},97%`, `transform:translateX(${width}px)`],
      ['99%,100%', 'transform:none'],
    ]);
  }

  css(): string {
    return this.rules.join('\n');
  }
}

interface SvgSpec {
  file: string;
  title: string;
  desc: string;
  /** Alt text for the README image. */
  alt: string;
  height: number;
  body: string;
  motion: Motion;
  /** Base styles: the finished picture, for reduced motion. */
  base: string;
}

function svgDoc(s: SvgSpec): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${s.height}" width="100%" role="img" aria-labelledby="t d"><title id="t">${esc(s.title)}</title><desc id="d">${esc(s.desc)}</desc>
<style>.s{font-family:ui-sans-serif,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif}.m{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,'DejaVu Sans Mono',monospace}
.fb{transform-box:fill-box;transform-origin:center}
${s.base}
${s.motion.css()}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<rect width="${W}" height="${s.height}" rx="20" fill="${color.bg}"/>
${s.body}
</svg>
`;
}

interface PhoneFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  platform: 'android' | 'ios';
}

/** A phone outline in the hero style. Returns the frame, the screen rectangle and a clip id for its content. */
function phone(
  f: PhoneFrame,
  clipId: string,
): { frame: string; top: string; sx: number; sy: number; sw: number; sh: number } {
  const ios = f.platform === 'ios';
  const stroke = ios ? color.blue : color.mint;
  const sx = f.x + 10;
  const sy = f.y + 10;
  const sw = f.w - 20;
  const sh = f.h - 20;
  const frame = `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" rx="${ios ? 40 : 24}" fill="${color.phone}" stroke="${stroke}" stroke-width="2.5"/>
<clipPath id="${clipId}"><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="${ios ? 31 : 15}"/></clipPath>`;
  const top = ios
    ? `<rect x="${f.x + f.w / 2 - 34}" y="${f.y + 18}" width="68" height="18" rx="9" fill="${color.phone}"/>`
    : `<circle cx="${f.x + f.w / 2}" cy="${f.y + 24}" r="5" fill="${color.phone}"/>`;
  return { frame, top, sx, sy, sw, sh };
}

/** A tick badge (mint, blue or amber) centred at cx, cy. */
const tick = (cx: number, cy: number, r: number, fill: string, cls: string): string =>
  `<g class="fb ${cls}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${color.bg}" stroke-width="${Math.max(3, r / 5)}"/><path d="M${cx - r * 0.42} ${cy}l${r * 0.3} ${r * 0.33} ${r * 0.56}-${r * 0.62}" fill="none" stroke="${color.bg}" stroke-width="${Math.max(3, r / 5.5)}" stroke-linecap="round" stroke-linejoin="round"/></g>`;

/** A failure cross (coral) centred at cx, cy. */
const cross = (cx: number, cy: number, r: number, cls: string): string =>
  `<g class="fb ${cls}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${color.coral}" stroke="${color.bg}" stroke-width="${Math.max(3, r / 5)}"/><path d="M${cx - r * 0.35} ${cy - r * 0.35}l${r * 0.7} ${r * 0.7}M${cx + r * 0.35} ${cy - r * 0.35}l-${r * 0.7} ${r * 0.7}" stroke="${color.bg}" stroke-width="${Math.max(3, r / 5.5)}" stroke-linecap="round"/></g>`;

/** An amber highlight band with a 4px bar, as on the hero's code lines. */
const band = (x: number, y: number, w: number, h: number, cls: string, fill = color.amber): string =>
  `<g class="${cls}" opacity="0"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" opacity=".17"/><rect x="${x}" y="${y}" width="4" height="${h}" fill="${fill}"/></g>`;

/** A navy app bar with one or two lines of title. */
function appBar(sx: number, sy: number, sw: number, lines: string[]): string {
  const h = lines.length === 1 ? 76 : 104;
  const rows = lines.map((l, i) =>
    text(sx + sw / 2, sy + (lines.length === 1 ? 48 : 44 + i * 30), l, {
      weight: 700,
      fill: '#ffffff',
      anchor: 'middle',
    }),
  );
  return `<rect x="${sx}" y="${sy}" width="${sw}" height="${h}" fill="${color.ink}"/>${rows.join('')}`;
}

/** A dark app button. */
const button = (x: number, y: number, w: number, label: string): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="56" rx="10" fill="${color.ink}"/>${text(x + w / 2, y + 36, label, { weight: 700, fill: '#ffffff', anchor: 'middle' })}`;

// ---------- section 7: what a test looks like ----------

function whatATestLooksLike(): SvgSpec {
  const m = new Motion();
  const H = 600;

  // Code panel: the real CHK-01 steps from tests/checkout/checkout.spec.ts.
  const px = 32;
  const py = 32;
  const pw = 900;
  const ph = 536;
  const rowH = 48;
  const top = py + 92;
  type Row = { chip?: 'Given' | 'When' | 'Then'; code: Array<[string, string]> };
  const rows: Row[] = [
    {
      chip: 'Given',
      code: [
        ['await', color.amber],
        [' shoppingFlow.', color.text],
        ['addToCart', color.blue],
        ['(products.backpack);', color.text],
      ],
    },
    {
      code: [
        ['await', color.amber],
        [' shoppingFlow.', color.text],
        ['openCart', color.blue],
        ['();', color.text],
      ],
    },
    {
      chip: 'When',
      code: [
        ['await', color.amber],
        [' checkoutFlow.', color.text],
        ['enterCustomerDetails', color.blue],
        ['(newCustomer);', color.text],
      ],
    },
    {
      chip: 'Then',
      code: [
        ['await', color.amber],
        [' expect', color.blue],
        ['(checkoutOverviewScreen.itemTotal)', color.text],
      ],
    },
    {
      code: [
        ['.', color.text],
        ['toHaveText', color.blue],
        ['(', color.text],
        ['`Item total: ${products.backpack.price}`', color.code],
        [');', color.text],
      ],
    },
    {
      chip: 'When',
      code: [
        ['await', color.amber],
        [' checkoutFlow.', color.text],
        ['finish', color.blue],
        ['();', color.text],
      ],
    },
    {
      chip: 'Then',
      code: [
        ['await', color.amber],
        [' expect', color.blue],
        ['(checkoutCompleteScreen.thankYouMessage)', color.text],
      ],
    },
    {
      code: [
        ['.', color.text],
        ['toBeVisible', color.blue],
        ['();', color.text],
      ],
    },
  ];

  // Story: [first row, last row, start, end] for each Given/When/Then step.
  const steps: Array<[number, number, number, number]> = [
    [0, 1, 0.2, 1.5],
    [2, 2, 1.7, 3.3],
    [3, 4, 3.5, 4.4],
    [5, 5, 4.6, 5.3],
    [6, 7, 5.5, 6.3],
  ];

  let body = `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="14" fill="${color.panel}" stroke="${color.line}"/>
${text(px + 32, py + 46, 'tests/checkout/checkout.spec.ts', { mono: true, fill: color.sub })}
<line x1="${px}" y1="${py + 68}" x2="${px + pw}" y2="${py + 68}" stroke="${color.line}"/>
`;
  for (const [r0, r1, t0, t1] of steps) {
    body += band(px + 1, top + r0 * rowH - 2, pw - 2, (r1 - r0 + 1) * rowH, m.between(t0, t1)) + '\n';
  }
  rows.forEach((row, i) => {
    const y = top + i * rowH + 31;
    if (row.chip) {
      const step = steps.find(([r0]) => r0 === i)!;
      body += `<rect x="${px + 16}" y="${y - 27}" width="118" height="38" rx="19" fill="none" stroke="${color.line}" stroke-width="2"/>`;
      body += text(px + 32, y, row.chip, { weight: 700, fill: color.amber });
      body += tick(px + 114, y - 8, 12, color.mint, m.pop(step[3])) + '\n';
    }
    const spans = row.code.map(([s, c]) => `<tspan fill="${c}">${esc(s)}</tspan>`).join('');
    body += `<text x="${px + 150}" y="${y}" class="m" font-size="${MIN_TEXT}" xml:space="preserve">${spans}</text>\n`;
  });

  // Phone: cart, customer details, overview, confirmation.
  const ph2 = phone({ x: 968, y: 24, w: 280, h: 500, platform: 'android' }, 'c7');
  const { sx, sy, sw, sh } = ph2;
  const slide = sw + 20;
  const inner = (x: number) => x + 16;
  const iw = sw - 32;

  const cart = `<g><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="${color.screen}"/>${appBar(sx, sy, sw, ['YOUR CART'])}
<rect x="${inner(sx)}" y="${sy + 100}" width="${iw}" height="150" rx="10" fill="#ffffff"/>
<rect x="${inner(sx) + 12}" y="${sy + 116}" width="64" height="64" rx="8" fill="#f6c98b"/>
${text(inner(sx) + 88, sy + 140, 'Sauce Labs', { fill: color.ink })}${text(inner(sx) + 88, sy + 168, 'Backpack', { fill: color.ink })}
${text(inner(sx) + 88, sy + 220, '$29.99', { weight: 700, fill: color.ink })}
${button(inner(sx), sy + sh - 86, iw, 'CHECKOUT')}
<circle class="fb ${m.ripple(1.1)}" cx="${sx + sw / 2}" cy="${sy + sh - 58}" r="30" fill="${color.amber}" opacity="0"/></g>`;

  const field = (y: number, value: string, t0: number, t1: number, id: string) => {
    const fx = inner(sx);
    const coverW = iw - 14;
    return `<clipPath id="${id}"><rect x="${fx}" y="${y}" width="${iw}" height="50" rx="8"/></clipPath>
<rect x="${fx}" y="${y}" width="${iw}" height="50" rx="8" fill="#ffffff"/><g clip-path="url(#${id})">${text(fx + 14, y + 33, value, { fill: color.ink })}<rect class="${m.typing(t0, t1, value.length, coverW)} tw" x="${fx + 12}" y="${y + 3}" width="${coverW}" height="44" fill="#ffffff"/></g>`;
  };
  const details = `<g class="${m.slideIn(1.5, slide)}"><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="${color.screen}"/>${appBar(sx, sy, sw, ['CHECKOUT:', 'INFORMATION'])}
${field(sy + 132, 'Christine', 1.9, 2.4, 'f1')}${field(sy + 198, 'Shanahan', 2.4, 2.8, 'f2')}${field(sy + 264, '20620', 2.8, 3.05, 'f3')}
${button(inner(sx), sy + sh - 86, iw, 'CONTINUE')}
<circle class="fb ${m.ripple(3.15)}" cx="${sx + sw / 2}" cy="${sy + sh - 58}" r="30" fill="${color.amber}" opacity="0"/></g>`;

  const overview = `<g class="${m.slideIn(3.3, slide)}"><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="${color.screen}"/>${appBar(sx, sy, sw, ['CHECKOUT:', 'OVERVIEW'])}
${band(sx, sy + 140, sw, 44, m.between(3.7, 4.4))}
${text(inner(sx), sy + 170, 'Item total: $29.99', { fill: color.ink })}${text(inner(sx), sy + 216, 'Tax: $2.40', { fill: color.ink })}${text(inner(sx), sy + 262, 'Total: $32.39', { weight: 700, fill: color.ink })}
${button(inner(sx), sy + sh - 86, iw, 'FINISH')}
<circle class="fb ${m.ripple(5.0)}" cx="${sx + sw / 2}" cy="${sy + sh - 58}" r="30" fill="${color.amber}" opacity="0"/></g>`;

  const complete = `<g class="${m.slideIn(5.4, slide)}"><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="${color.screen}"/>${appBar(sx, sy, sw, ['CHECKOUT:', 'COMPLETE!'])}
${text(sx + sw / 2, sy + 178, 'THANK YOU FOR', { weight: 700, fill: color.ink, anchor: 'middle' })}${text(sx + sw / 2, sy + 208, 'YOU ORDER', { weight: 700, fill: color.ink, anchor: 'middle' })}
${tick(sx + sw / 2, sy + 300, 40, color.mint, m.pop(5.9))}</g>`;

  body += `${ph2.frame}<g clip-path="url(#c7)">${cart}${details}${overview}${complete}</g>${ph2.top}
${text(1108, 556, 'Android emulator', { weight: 700, fill: color.mint, anchor: 'middle' })}${text(1108, 586, 'same steps on iOS', { fill: color.sub, anchor: 'middle' })}`;

  return {
    file: 'test-looks-like.svg',
    title: 'What a test looks like',
    desc: 'The checkout test CHK-01: its Given, When and Then steps light up one by one while an Android phone shows the cart, the customer details being typed, the overview with item total $29.99 and the order confirmation. Each step gets a tick.',
    alt: 'The checkout test steps light up as Given, When and Then while a phone moves from the cart through customer details and the overview to the order confirmation',
    height: H,
    body,
    motion: m,
    base: '.tw{transform:translateX(400px)}',
  };
}

// ---------- section 9: tap offset, before and after ----------

function tapOffset(): SvgSpec {
  const m = new Motion();
  const H = 680;

  const screenUi = (sx: number, sy: number, sw: number, sh: number) => {
    const fx = sx + 20;
    const fw = sw - 40;
    return {
      fx,
      fw,
      fieldY: sy + 150,
      ui: `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="${color.screen}"/>
${text(sx + sw / 2, sy + 100, 'Swag Labs', { weight: 800, fill: color.ink, anchor: 'middle', size: 26 })}
<rect x="${fx}" y="${sy + 150}" width="${fw}" height="50" rx="8" fill="#ffffff" stroke="#c3c9d8"/>
<rect x="${fx}" y="${sy + 240}" width="${fw}" height="50" rx="8" fill="#ffffff" stroke="#c3c9d8"/>${text(fx + 14, sy + 273, 'Password', { fill: color.muted })}
${button(fx, sy + 322, fw, 'LOGIN')}`,
    };
  };

  let body = '';

  // Before: iPhone 16 Pro, reported box offset from the drawn field.
  const left = phone({ x: 120, y: 92, w: 300, h: 500, platform: 'ios' }, 'cl');
  const L = screenUi(left.sx, left.sy, left.sw, left.sh);
  const dx = 14; // drawn larger than scale so the offset is visible; real values are in the labels
  const dy = 30;
  body += text(270, 46, 'Before · iPhone 16 Pro', { weight: 700, anchor: 'middle' });
  body += text(270, 76, '402 × 874 pt', { fill: color.sub, anchor: 'middle' });
  body += `${left.frame}<g clip-path="url(#cl)">${L.ui}${text(L.fx + 14, L.fieldY + 33, 'Username', { fill: color.muted })}
<rect class="${m.appear(0.8)}" x="${L.fx + dx}" y="${L.fieldY + dy}" width="${L.fw}" height="50" rx="8" fill="none" stroke="${color.amber}" stroke-width="3" stroke-dasharray="9 7"/>
<circle class="fb ${m.ripple(1.8)}" cx="${L.fx + dx + L.fw / 2}" cy="${L.fieldY + dy + 25}" r="28" fill="${color.amber}" opacity="0"/>
<circle cx="${L.fx + dx + L.fw / 2}" cy="${L.fieldY + dy + 25}" r="7" fill="${color.amber}" class="${m.appear(1.8)}"/>
</g>${left.top}
${cross(left.sx + left.sw + 54, L.fieldY + 25, 24, m.pop(2.4))}
<g class="${m.appear(2.4)}">${text(270, 650, 'Tap missed: field stays empty', { fill: color.coral, anchor: 'middle' })}</g>`;

  // After: iPhone 14, reported box on the drawn field.
  const right = phone({ x: 860, y: 102, w: 300, h: 480, platform: 'ios' }, 'cr');
  const R = screenUi(right.sx, right.sy, right.sw, right.sh);
  const typed = 'standard_user';
  body += text(1010, 46, 'After · iPhone 14', { weight: 700, anchor: 'middle' });
  body += text(1010, 76, '390 × 844 pt', { fill: color.sub, anchor: 'middle' });
  body += `${right.frame}<g clip-path="url(#cr)">${R.ui}
<clipPath id="ut"><rect x="${R.fx}" y="${R.fieldY}" width="${R.fw}" height="50" rx="8"/></clipPath>
<g clip-path="url(#ut)">${text(R.fx + 14, R.fieldY + 33, typed, { fill: color.ink, mono: true })}<rect class="${m.typing(4.9, 6.0, typed.length, R.fw - 14)} tw" x="${R.fx + 12}" y="${R.fieldY + 3}" width="${R.fw - 14}" height="44" fill="#ffffff"/></g>
<rect class="${m.appear(3.6)}" x="${R.fx}" y="${R.fieldY}" width="${R.fw}" height="50" rx="8" fill="none" stroke="${color.amber}" stroke-width="3" stroke-dasharray="9 7"/>
<circle class="fb ${m.ripple(4.5)}" cx="${R.fx + R.fw / 2}" cy="${R.fieldY + 25}" r="28" fill="${color.amber}" opacity="0"/>
</g>${right.top}
${tick(right.sx + right.sw + 54, R.fieldY + 25, 24, color.blue, m.pop(6.4))}
<g class="${m.appear(6.4)}">${text(1010, 650, 'Positions match: text typed', { anchor: 'middle' })}</g>`;

  // Middle: what the numbers mean.
  body += `${text(640, 250, 'Screen tree reported', { anchor: 'middle', fill: color.sub })}
${text(640, 284, '12 pt right,', { anchor: 'middle', weight: 700 })}${text(640, 318, '26–30 pt lower', { anchor: 'middle', weight: 700 })}
<rect x="532" y="372" width="44" height="30" rx="6" fill="none" stroke="${color.amber}" stroke-width="3" stroke-dasharray="9 7"/>${text(590, 395, 'reported', { fill: color.sub })}
<rect x="532" y="420" width="44" height="30" rx="6" fill="#ffffff" stroke="#c3c9d8"/>${text(590, 443, 'drawn', { fill: color.sub })}
${text(640, 500, 'offset drawn larger', { anchor: 'middle', fill: color.sub })}${text(640, 530, 'than scale', { anchor: 'middle', fill: color.sub })}`;

  return {
    file: 'problem-tap-offset.svg',
    title: 'Problem solved: iOS taps landed in the wrong place',
    desc: 'Before: on the iPhone 16 Pro simulator, 402 by 874 points, the screen tree reported the Username field 12 points right and 26 to 30 points lower than drawn, so the tap missed and the field stayed empty. After: on the iPhone 14 simulator, 390 by 844 points, the reported position matches the field, the tap lands and standard_user is typed.',
    alt: 'Before: on an iPhone 16 Pro the reported field sits below the drawn one and the tap misses; after: on an iPhone 14 the positions match and the username is typed',
    height: H,
    body,
    motion: m,
    base: '.tw{transform:translateX(400px)}',
  };
}

// ---------- more shared helpers ----------

interface BoxOptions {
  mono?: boolean;
  titleFill?: string;
}

/** A dark panel with a bold title and an optional second line. */
function box(x: number, y: number, w: number, h: number, title: string, sub = '', o: BoxOptions = {}): string {
  const cx = x + w / 2;
  const ty = sub ? y + h / 2 - 6 : y + h / 2 + 8;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${color.panel}" stroke="${color.line}" stroke-width="2"/>${text(cx, ty, title, { weight: 700, anchor: 'middle', fill: o.titleFill ?? color.text })}${sub ? text(cx, y + h / 2 + 26, sub, { anchor: 'middle', fill: color.sub, mono: o.mono }) : ''}`;
}

/** An amber outline shown while a step is active. */
const glow = (x: number, y: number, w: number, h: number, cls: string, rx = 14): string =>
  `<rect class="${cls}" x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" rx="${rx + 2}" fill="none" stroke="${color.amber}" stroke-width="4" opacity="0"/>`;

/** A dashed connector line. */
const link = (x1: number, y1: number, x2: number, y2: number): string =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color.line}" stroke-width="3" stroke-dasharray="8 8"/>`;

/** A pulse travelling along a straight line between t0 and t1. */
function dot(
  m: Motion,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  t0: number,
  t1: number,
  fill = color.amber,
): string {
  const to = `transform:translate(${x2 - x1}px,${y2 - y1}px)`;
  const cls = m.add([
    [`0%,${p(t0)}`, 'opacity:0;transform:none'],
    [p(t0 + 0.05), 'opacity:1;transform:none'],
    [p(t1), `opacity:1;${to}`],
    [`${p(t1 + 0.1)},100%`, `opacity:0;${to}`],
  ]);
  return `<circle class="${cls}" cx="${x1}" cy="${y1}" r="9" fill="${fill}" opacity="0"/>`;
}

/** A light tick for steps that are not tied to one platform. */
const okTick = (cx: number, cy: number, r: number, cls: string): string => tick(cx, cy, r, color.text, cls);

/** A small login screen and a products screen that slides over it at t. */
function miniApp(sx: number, sy: number, sw: number, sh: number, m: Motion, slideAt: number): string {
  const pad = sw * 0.14;
  const bw = sw - pad * 2;
  const login = `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="${color.screen}"/><rect x="${sx + pad}" y="${sy + sh * 0.3}" width="${bw}" height="${sh * 0.09}" rx="4" fill="#fff"/><rect x="${sx + pad}" y="${sy + sh * 0.43}" width="${bw}" height="${sh * 0.09}" rx="4" fill="#fff"/><rect x="${sx + pad}" y="${sy + sh * 0.58}" width="${bw}" height="${sh * 0.1}" rx="4" fill="${color.ink}"/>`;
  const cell = (bw - pad * 0.6) / 2;
  const tiles = ['#f6c98b', '#b9d8c9', '#c7cdf0', '#efb8a8']
    .map(
      (c, i) =>
        `<rect x="${sx + pad + (i % 2) * (cell + pad * 0.6)}" y="${sy + sh * 0.3 + Math.floor(i / 2) * (cell + pad * 0.6)}" width="${cell}" height="${cell}" rx="4" fill="${c}"/>`,
    )
    .join('');
  const products = `<g class="${m.slideIn(slideAt, sw + 20)}"><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="#e3e7f1"/><rect x="${sx}" y="${sy}" width="${sw}" height="${sh * 0.2}" fill="${color.ink}"/>${tiles}</g>`;
  return login + products;
}

// ---------- section 2: highlights ----------

function highlights(): SvgSpec {
  const m = new Motion();
  const H = 420;
  let body = '';
  const y = 130;
  const h = 140;
  const cy = y + h / 2;

  body += box(40, y, 280, h, 'A change', 'checkout.flow.ts', { mono: true });
  body += glow(40, y, 280, h, m.between(0.2, 1.0));
  const gates: Array<[string, string]> = [
    ['TypeScript', 'tsc --noEmit'],
    ['ESLint', 'npm run lint'],
    ['Prettier', 'format:check'],
  ];
  const gx = (i: number) => 372 + i * 212;
  gates.forEach(([title, sub], i) => {
    const t0 = 1.5 + i * 1.0;
    body += box(gx(i), y, 190, h, title, sub, { mono: true });
    body += glow(gx(i), y, 190, h, m.between(t0, t0 + 0.75));
    body += okTick(gx(i) + 178, y + 12, 18, m.pop(t0 + 0.75));
  });
  body += link(320, cy, 372, cy) + link(562, cy, 584, cy) + link(774, cy, 796, cy);
  body +=
    dot(m, 320, cy, 372, cy, 1.0, 1.45) + dot(m, 562, cy, 584, cy, 2.3, 2.45) + dot(m, 774, cy, 796, cy, 3.3, 3.45);

  // Fork to the two phones.
  const fx = 1030;
  const aY = 135;
  const iY = 305;
  body += link(986, cy, fx, cy) + link(fx, aY, fx, iY) + link(fx, aY, 1080, aY) + link(fx, iY, 1080, iY);
  body += dot(m, 986, cy, fx, cy, 4.3, 4.5);
  body += dot(m, fx, cy, fx, aY, 4.5, 4.7, color.mint) + dot(m, fx, aY, 1080, aY, 4.7, 4.9, color.mint);
  body += dot(m, fx, cy, fx, iY, 4.5, 4.7, color.blue) + dot(m, fx, iY, 1080, iY, 4.7, 4.9, color.blue);

  const pa = phone({ x: 1080, y: 60, w: 90, h: 150, platform: 'android' }, 'h2a');
  const pi = phone({ x: 1080, y: 230, w: 90, h: 150, platform: 'ios' }, 'h2i');
  body += `${pa.frame}<g clip-path="url(#h2a)">${miniApp(pa.sx, pa.sy, pa.sw, pa.sh, m, 5.0)}</g>${pa.top}`;
  body += `${pi.frame}<g clip-path="url(#h2i)">${miniApp(pi.sx, pi.sy, pi.sw, pi.sh, m, 5.0)}</g>${pi.top}`;
  body += tick(1170, 200, 18, color.mint, m.pop(5.8)) + tick(1170, 370, 18, color.blue, m.pop(5.8));
  body +=
    text(1186, 142, 'Android', { weight: 700, fill: color.mint }) +
    text(1186, 312, 'iOS', { weight: 700, fill: color.blue });

  return {
    file: 'highlights.svg',
    title: 'Every change passes three checks, then runs on both phones',
    desc: 'A change to checkout.flow.ts passes TypeScript (tsc --noEmit), ESLint (npm run lint) and Prettier (format:check) one after another, each getting a tick, then the test runs on an Android and an iOS phone, which both move from login to the product list and pass.',
    alt: 'A code change passes TypeScript, ESLint and Prettier in turn, then runs on an Android and an iOS phone, which both pass',
    height: H,
    body,
    motion: m,
    base: '',
  };
}

// ---------- section 3: why Mobilewright ----------

function whyMobilewright(): SvgSpec {
  const m = new Motion();
  const H = 660;
  const cols: Array<{ x: number; name: string; rows: Array<[string, string, boolean]> }> = [
    {
      x: 60,
      name: 'Mobilewright',
      rows: [
        ['Your test', 'await loginButton.tap()', true],
        ['Mobilewright locator', 'waits until visible, enabled, stable', false],
        ['mobilecli', 'JSON-RPC over WebSocket', false],
        ['On-device agent', 'adb + UIAutomator · DeviceKit (iOS)', false],
      ],
    },
    {
      x: 700,
      name: 'Appium',
      rows: [
        ['Your test', 'await element.click()', true],
        ['WebDriver client', "your language's Appium library", false],
        ['Appium server', 'WebDriver protocol over HTTP', false],
        ['Platform driver', 'UiAutomator2 · XCUITest with WDA', false],
      ],
    },
  ];
  const w = 520;
  const h = 84;
  const rowY = (i: number) => 100 + i * 104;
  let body = '';
  for (const c of cols) {
    const cx = c.x + w / 2;
    body += text(cx, 64, c.name, { weight: 800, size: 28, anchor: 'middle' });
    c.rows.forEach(([title, sub, mono], i) => {
      const t0 = 0.4 + i * 1.1;
      body += box(c.x, rowY(i), w, h, title, sub, { mono });
      body += glow(c.x, rowY(i), w, h, m.between(t0, t0 + 0.9));
      if (i > 0) {
        body += link(cx, rowY(i - 1) + h, cx, rowY(i));
        body += dot(m, cx, rowY(i - 1) + h, cx, rowY(i), t0 - 0.25, t0);
      }
    });
    const dy = rowY(4);
    const t0 = 0.4 + 4 * 1.1;
    body += link(cx, rowY(3) + h, cx, dy) + dot(m, cx, rowY(3) + h, cx, dy, t0 - 0.25, t0);
    body += box(c.x, dy, w, h, 'The device taps', 'Android or iOS');
    body += glow(c.x, dy, w, h, m.between(t0, t0 + 0.9));
    body += `<circle class="fb ${m.ripple(t0 + 0.2)}" cx="${c.x + w - 60}" cy="${dy + h / 2}" r="26" fill="${color.amber}" opacity="0"/>`;
    body += okTick(c.x + w - 14, dy + 12, 18, m.pop(t0 + 0.9));
  }
  body += `<line x1="640" y1="100" x2="640" y2="${rowY(4) + h}" stroke="${color.line}" stroke-width="2"/>`;

  return {
    file: 'why-mobilewright.svg',
    title: 'One tap through Mobilewright and through Appium',
    desc: 'Side by side, one tap travels down each tool. Mobilewright: the test calls tap(), the locator waits until the element is visible, enabled and stable, mobilecli carries it over JSON-RPC and WebSocket, and an on-device agent (adb and UIAutomator, or DeviceKit on iOS) taps. Appium: the test calls click(), a WebDriver client library sends it over HTTP to the Appium server, and a platform driver (UiAutomator2, or XCUITest with WebDriverAgent) taps. No timings are shown.',
    alt: 'One tap travelling down Mobilewright (test, locator, mobilecli, on-device agent) and Appium (test, WebDriver client, Appium server, platform driver) side by side',
    height: H,
    body,
    motion: m,
    base: '',
  };
}

// ---------- section 4: how it works ----------

function howItWorks(): SvgSpec {
  const m = new Motion();
  const H = 580;
  let body = '';

  // Phone with the login screen; Products slides in after the tap.
  const ph = phone({ x: 48, y: 40, w: 300, h: 500, platform: 'android' }, 'hw');
  const { sx, sy, sw, sh } = ph;
  const fx = sx + 20;
  const fw = sw - 40;
  const btnY = sy + 300;
  const login = `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="${color.screen}"/>
${text(sx + sw / 2, sy + 100, 'Swag Labs', { weight: 800, fill: color.ink, anchor: 'middle', size: 26 })}
<rect x="${fx}" y="${sy + 150}" width="${fw}" height="50" rx="8" fill="#fff" stroke="#c3c9d8"/>${text(fx + 14, sy + 183, 'standard_user', { fill: color.ink, mono: true })}
<rect x="${fx}" y="${sy + 218}" width="${fw}" height="50" rx="8" fill="#fff" stroke="#c3c9d8"/><g fill="${color.ink}">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<circle cx="${fx + 20 + i * 14}" cy="${sy + 243}" r="4"/>`).join('')}</g>
${button(fx, btnY, fw, 'LOGIN')}${glow(fx, btnY, fw, 56, m.between(1.9, 4.8), 10)}
<circle class="fb ${m.ripple(4.9)}" cx="${sx + sw / 2}" cy="${btnY + 28}" r="30" fill="${color.amber}" opacity="0"/>`;
  const products = `<g class="${m.slideIn(5.3, sw + 20)}"><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="#e3e7f1"/>${appBar(sx, sy, sw, ['PRODUCTS'])}${['#f6c98b', '#b9d8c9', '#c7cdf0', '#efb8a8'].map((c, i) => `<rect x="${sx + 20 + (i % 2) * 130}" y="${sy + 100 + Math.floor(i / 2) * 150}" width="110" height="130" rx="10" fill="#fff"/><rect x="${sx + 30 + (i % 2) * 130}" y="${sy + 110 + Math.floor(i / 2) * 150}" width="90" height="70" rx="6" fill="${c}"/>`).join('')}</g>`;
  body += `${ph.frame}<g clip-path="url(#hw)">${login}${products}</g>${ph.top}${tick(ph.sx + ph.sw - 4, ph.sy + ph.sh - 8, 24, color.mint, m.pop(5.9))}`;

  // Screen tree panel.
  const tx = 400;
  body += `<rect x="${tx}" y="40" width="400" height="500" rx="14" fill="${color.panel}" stroke="${color.line}" stroke-width="2"/>`;
  body +=
    text(tx + 28, 86, 'Screen tree', { weight: 700 }) + text(tx + 28, 118, 'read every 100 ms', { fill: color.sub });
  const rows = [
    'ScrollView test-Login',
    '  EditText test-Username',
    '  EditText test-Password',
    '  ViewGroup test-LOGIN',
  ];
  rows.forEach((r, i) => {
    const y = 180 + i * 56;
    if (i === 3) body += band(tx + 1, y - 34, 398, 50, m.between(1.9, 4.8));
    body += `<g class="${m.appear(0.8 + i * 0.2)}">${text(tx + 28, y, r, { mono: true, fill: i === 3 ? color.amber : color.text })}</g>`;
  });
  body += link(348, 290, tx, 290) + dot(m, 348, 290, tx, 290, 0.3, 0.75);

  // Checks before the tap.
  const cx0 = 840;
  body += `<rect x="${cx0}" y="40" width="400" height="500" rx="14" fill="${color.panel}" stroke="${color.line}" stroke-width="2"/>`;
  body += text(cx0 + 28, 86, 'Before the tap', { weight: 700 });
  const checks: Array<[string, number]> = [
    ["found 'test-LOGIN'", 2.2],
    ['visible', 2.8],
    ['enabled', 3.4],
    ['stable (same spot twice)', 4.0],
    ['tap the centre', 4.9],
  ];
  checks.forEach(([label, t], i) => {
    const y = 160 + i * 74;
    body += band(cx0 + 1, y - 36, 398, 56, m.between(t - 0.5, t));
    body += text(cx0 + 28, y, label, { weight: i === 4 ? 700 : undefined, fill: i === 4 ? color.amber : color.text });
    body += okTick(cx0 + 366, y - 8, 17, m.pop(t));
  });
  body += link(800, 290, cx0, 290) + dot(m, 800, 290, cx0, 290, 1.6, 1.9);

  return {
    file: 'how-it-works.svg',
    title: 'How Mobilewright taps',
    desc: 'Mobilewright reads the screen tree from the phone every 100 ms, finds the element with the ID test-LOGIN, checks that it is visible, enabled and stable (in the same spot in two reads), and only then taps its centre. The Products screen opens.',
    alt: 'Mobilewright reads the screen tree, ticks found, visible, enabled and stable for test-LOGIN, then taps it and the Products screen opens',
    height: H,
    body,
    motion: m,
    base: '',
  };
}

/** Hidden at the start and switched on (faded out) at t: a phone screen powering on. */
function powerOn(m: Motion, t: number): string {
  return m.add([
    [`0%,${p(t)}`, 'opacity:1'],
    [`${p(t + 0.35)},97%`, 'opacity:0'],
    ['99%,100%', 'opacity:1'],
  ]);
}

/** Grows from the left between t0 and t1. */
function grow(m: Motion, t0: number, t1: number): string {
  return m.add([
    [`0%,${p(t0)}`, 'transform:scaleX(0)'],
    [`${p(t1)},97%`, 'transform:scaleX(1)'],
    ['99%,100%', 'transform:scaleX(0)'],
  ]);
}

// ---------- section 5: where the time goes ----------

function whereTheTimeGoes(): SvgSpec {
  const m = new Motion();
  const H = 540;
  const x0 = 470;
  const scale = 680 / 48; // px per second; the longest bar is 48 s
  // From the README's "Where the time goes" table.
  const rows: Array<{ label: string; value: string; from: number; to: number; both?: boolean }> = [
    { label: 'Setup before the first steps', value: '~26 s', from: 26, to: 26 },
    { label: 'One tap()', value: '0.6–0.8 s', from: 0.6, to: 0.8 },
    { label: 'One fill()', value: '~2 s', from: 2, to: 2 },
    { label: 'keyboard.hide()', value: '~18 s', from: 18, to: 18 },
    { label: 'Checkout on both phones', value: '42–48 s', from: 42, to: 48, both: true },
  ];
  let body = '';
  rows.forEach((r, i) => {
    const y = 70 + i * 84;
    const t0 = 0.4 + i * 1.15;
    const t1 = t0 + 0.8;
    body += band(30, y - 6, 1220, 64, m.between(t0, t1 + 0.1));
    body += text(48, y + 37, r.label, { fill: color.text });
    const solid = r.from * scale;
    const full = r.to * scale;
    const cls = `fbl ${grow(m, t0, t1)}`;
    if (r.both) {
      body += `<g class="${cls}"><rect x="${x0}" y="${y + 8}" width="${solid}" height="18" rx="4" fill="${color.mint}"/><rect x="${x0}" y="${y + 30}" width="${solid}" height="18" rx="4" fill="${color.blue}"/><rect x="${x0 + solid}" y="${y + 8}" width="${full - solid}" height="18" fill="${color.mint}" opacity=".45"/><rect x="${x0 + solid}" y="${y + 30}" width="${full - solid}" height="18" fill="${color.blue}" opacity=".45"/></g>`;
    } else {
      body += `<g class="${cls}"><rect x="${x0}" y="${y + 10}" width="${Math.max(solid, 3)}" height="36" rx="4" fill="${color.blue}"/>${full > solid ? `<rect x="${x0 + solid}" y="${y + 10}" width="${full - solid}" height="36" fill="${color.blue}" opacity=".45"/>` : ''}</g>`;
    }
    body += `<g class="${m.appear(t1)}">${text(x0 + full + 18, y + 37, r.value, { weight: 700, fill: color.amber })}</g>`;
  });
  body += text(48, 512, 'iOS (iPhone 14 simulator) from Allure step timings; the last row is Android and iOS at once', {
    fill: color.sub,
  });
  return {
    file: 'where-the-time-goes.svg',
    title: 'Where the time goes in a run',
    desc: 'Bars grow one by one for the times measured in this project: about 26 s of setup before the first test steps, 0.6 to 0.8 s for one tap, about 2 s for one fill, about 18 s for keyboard.hide on iOS, and 42 to 48 s for the checkout on Android and iOS at the same time.',
    alt: 'Bars for the measured times: setup about 26 s, one tap 0.6 to 0.8 s, one fill about 2 s, keyboard.hide about 18 s, checkout on both phones 42 to 48 s',
    height: H,
    body,
    motion: m,
    base: '.fbl{transform-box:fill-box;transform-origin:left center}',
  };
}

// ---------- section 6: quick start ----------

function quickStart(): SvgSpec {
  const m = new Motion();
  const H = 560;
  let body = `<rect x="40" y="40" width="780" height="480" rx="14" fill="${color.panel}" stroke="${color.line}" stroke-width="2"/>
<rect x="40" y="40" width="780" height="56" rx="14" fill="#152039"/><rect x="40" y="80" width="780" height="16" fill="#152039"/>
<circle cx="74" cy="68" r="8" fill="${color.line}"/><circle cx="100" cy="68" r="8" fill="${color.line}"/><circle cx="126" cy="68" r="8" fill="${color.line}"/>${text(430, 76, 'Terminal', { anchor: 'middle', fill: color.sub })}`;
  const cmds: Array<[string, number, number]> = [
    ['npm install', 0.3, 0.9],
    ['emulator -avd Pixel_9_Pro', 1.1, 1.9],
    ['xcrun simctl boot "iPhone 14"', 2.2, 3.0],
    ['npm run test:all', 3.3, 3.9],
  ];
  cmds.forEach(([cmd, t0, t1], i) => {
    const y = 144 + i * 56;
    const w = cmd.length * 13.3 + 8;
    body += `<g class="${m.appear(t0 - 0.2)}">${text(70, y, '$', { mono: true, fill: color.amber })}</g>`;
    body += `<clipPath id="q${i}"><rect x="98" y="${y - 26}" width="700" height="36"/></clipPath><g clip-path="url(#q${i})">${text(100, y, cmd, { mono: true })}<rect class="${m.typing(t0, t1, cmd.length, w)} tw" x="98" y="${y - 26}" width="${w}" height="36" fill="${color.panel}"/></g>`;
  });
  body += `<g class="${m.appear(5.2)}">${text(70, 408, '✓ android  2 passed', { mono: true, fill: color.mint })}</g>`;
  body += `<g class="${m.appear(5.6)}">${text(70, 452, '✓ ios      2 passed', { mono: true, fill: color.blue })}</g>`;

  const pa = phone({ x: 870, y: 70, w: 170, h: 340, platform: 'android' }, 'qa');
  const pi = phone({ x: 1070, y: 70, w: 170, h: 340, platform: 'ios' }, 'qi');
  for (const [ph, id, on, pass, c] of [
    [pa, 'qa', 2.0, 5.2, color.mint],
    [pi, 'qi', 3.1, 5.6, color.blue],
  ] as const) {
    body += `${ph.frame}<g clip-path="url(#${id})">${miniApp(ph.sx, ph.sy, ph.sw, ph.sh, m, 4.4)}<rect class="${powerOn(m, on)}" x="${ph.sx}" y="${ph.sy}" width="${ph.sw}" height="${ph.sh}" fill="${color.phone}" opacity="0"/></g>${ph.top}${tick(ph.sx + ph.sw - 2, ph.sy + ph.sh - 6, 22, c, m.pop(pass))}`;
  }
  body +=
    text(955, 460, 'Android', { weight: 700, fill: color.mint, anchor: 'middle' }) +
    text(1155, 460, 'iOS', { weight: 700, fill: color.blue, anchor: 'middle' });
  return {
    file: 'quick-start.svg',
    title: 'Quick start',
    desc: 'A terminal types npm install, emulator -avd Pixel_9_Pro, xcrun simctl boot "iPhone 14" and npm run test:all. The Android and iOS phones switch on as they are started, move from login to the product list during the run, and the terminal shows 2 passed for each.',
    alt: 'A terminal types the quick start commands while an Android and an iOS phone switch on, run the tests and both show 2 passed',
    height: H,
    body,
    motion: m,
    base: '.tw{transform:translateX(800px)}',
  };
}

// ---------- section 8: architecture ----------

function architecture(): SvgSpec {
  const m = new Motion();
  const H = 690;
  const w = 460;
  const h = 78;
  const cx = 640;
  const chain: Array<[string, string]> = [
    ['tests', 'Given / When / Then'],
    ['flows', 'journeys in test.step()'],
    ['screens', 'one class per screen'],
    ['byId()', 'the only platform switch'],
  ];
  const y = (i: number) => 30 + i * 106;
  let body = '';
  chain.forEach(([title, sub], i) => {
    const t0 = 0.3 + i * 0.9;
    body += box(cx - w / 2, y(i), w, h, title, sub, { titleFill: i === 3 ? color.amber : color.text });
    body += glow(cx - w / 2, y(i), w, h, m.between(t0, t0 + 0.8));
    if (i > 0) body += link(cx, y(i - 1) + h, cx, y(i)) + dot(m, cx, y(i - 1) + h, cx, y(i), t0 - 0.25, t0);
  });
  const sy = y(4);
  const tSplit = 0.3 + 4 * 0.9;
  const sides: Array<[number, string, string, string]> = [
    [400, 'Android', 'getByLabel()', color.mint],
    [880, 'iOS', 'getByTestId()', color.blue],
  ];
  for (const [sx, title, sub, c] of sides) {
    body += link(cx, y(3) + h, sx, sy) + dot(m, cx, y(3) + h, sx, sy, tSplit - 0.3, tSplit, c);
    body += box(sx - 200, sy, 400, h, title, sub, { titleFill: c, mono: true });
    body += glow(sx - 200, sy, 400, h, m.between(tSplit, tSplit + 0.9));
    body += tick(sx + 186, sy + 10, 18, c, m.pop(tSplit + 0.9));
  }
  const ry = sy + 130;
  const tReport = tSplit + 1.4;
  for (const [sx, , , c] of sides)
    body += link(sx, sy + h, cx, ry) + dot(m, sx, sy + h, cx, ry, tReport - 0.35, tReport, c);
  body += box(cx - w / 2, ry, w, h, 'One Allure report', 'both platforms');
  body += glow(cx - w / 2, ry, w, h, m.between(tReport, tReport + 0.8));
  body += okTick(cx + w / 2 - 14, ry + 10, 18, m.pop(tReport + 0.8));
  return {
    file: 'architecture.svg',
    title: 'Architecture',
    desc: 'A test flows down the layers: tests, flows, screens and byId(), which is the only platform switch. byId() splits it into Android (getByLabel) and iOS (getByTestId), and both report into one Allure report.',
    alt: 'Layers from tests to flows to screens to byId(), which splits into Android and iOS and joins again in one Allure report',
    height: H,
    body,
    motion: m,
    base: '',
  };
}

// ---------- section 11: recording ----------

function recording(): SvgSpec {
  const m = new Motion();
  const H = 600;
  let body = text(640, 46, 'npm run record -- tests/checkout', { mono: true, anchor: 'middle', fill: color.sub });
  const cardW = 220;
  const cardH = 340;
  const cy = 156;
  const slideA = m.add(
    [
      [`0%,${p(2.4)}`, 'transform:none'],
      [`${p(3.3)},97%`, 'transform:translateX(300px)'],
      ['99%,100%', 'transform:none'],
    ],
    'cubic-bezier(.3,.8,.3,1)',
  );
  const slideI = m.add(
    [
      [`0%,${p(2.4)}`, 'transform:none'],
      [`${p(3.3)},97%`, 'transform:translateX(-300px)'],
      ['99%,100%', 'transform:none'],
    ],
    'cubic-bezier(.3,.8,.3,1)',
  );
  const card = (x: number, c: string, name: string, id: string, cls: string, base: string) => {
    const ph = phone({ x, y: cy, w: cardW, h: cardH, platform: c === color.mint ? 'android' : 'ios' }, id);
    return `<g class="${cls} ${base}">${ph.frame}<g clip-path="url(#${id})">${miniApp(ph.sx, ph.sy, ph.sw, ph.sh, m, 1.2)}</g>${ph.top}
<rect x="${x + 20}" y="${cy + cardH - 34}" width="${cardW - 40}" height="8" rx="4" fill="${color.line}"/><rect class="fbl ${grow(m, 0.2, 2.2)}" x="${x + 20}" y="${cy + cardH - 34}" width="${cardW - 40}" height="8" rx="4" fill="${c}"/>
${text(x + cardW / 2, cy + cardH + 40, name, { mono: true, anchor: 'middle', fill: c })}</g>`;
  };
  body += card(120, color.mint, 'android.mp4', 'ra', slideA, 'recA');
  body += card(940, color.blue, 'ios.mp4', 'ri', slideI, 'recI');
  // Banners and the frame that joins them.
  const fx = 420;
  const fw = cardW * 2;
  body += `<g class="${m.appear(3.4)}"><rect x="${fx}" y="${cy - 46}" width="${cardW}" height="40" fill="${color.mint}"/>${text(fx + cardW / 2, cy - 18, 'ANDROID', { weight: 800, fill: color.ink, anchor: 'middle' })}<rect x="${fx + cardW}" y="${cy - 46}" width="${cardW}" height="40" fill="${color.blue}"/>${text(fx + cardW * 1.5, cy - 18, 'iOS', { weight: 800, fill: color.ink, anchor: 'middle' })}
<rect x="${fx - 10}" y="${cy - 56}" width="${fw + 20}" height="${cardH + 66}" rx="18" fill="none" stroke="${color.text}" stroke-width="2"/></g>`;
  body += glow(fx - 10, cy - 56, fw + 20, cardH + 66, m.between(3.4, 4.3), 18);
  body += `<g class="${m.appear(4.3)}">${text(640, cy + cardH + 82, 'recordings/checkout/side-by-side.mp4', { mono: true, anchor: 'middle', weight: 700 })}</g>`;
  body += okTick(fx + fw + 8, cy - 54, 22, m.pop(4.6));
  return {
    file: 'recording.svg',
    title: 'Recording a run',
    desc: 'npm run record -- tests/checkout records an Android video and an iOS video of the same run. The two videos slide together into one side-by-side video with an ANDROID and an iOS banner, saved as recordings/checkout/side-by-side.mp4.',
    alt: 'An Android video and an iOS video slide together into one labeled side-by-side video',
    height: H,
    body,
    motion: m,
    base: '.fbl{transform-box:fill-box;transform-origin:left center}.recA{transform:translateX(300px)}.recI{transform:translateX(-300px)}',
  };
}

/** Visible from the start until t, then hidden until the loop resets. */
function until(m: Motion, t: number): string {
  return m.add([
    [`0%,${p(t)}`, 'opacity:1'],
    [`${p(t + 0.1)},97%`, 'opacity:0'],
    ['99%,100%', 'opacity:1'],
  ]);
}

/** "Before" and "After" headings over the two halves of a problem animation. */
const beforeAfter = (before: string, after: string): string =>
  text(320, 50, 'Before', { weight: 800, anchor: 'middle', fill: color.sub }) +
  text(320, 84, before, { anchor: 'middle', weight: 700 }) +
  text(960, 50, 'After', { weight: 800, anchor: 'middle', fill: color.sub }) +
  text(960, 84, after, { anchor: 'middle', weight: 700 }) +
  `<line x1="640" y1="30" x2="640" y2="560" stroke="${color.line}" stroke-width="2"/>`;

// ---------- section 9: stacked screens ----------

function problemStackedScreens(): SvgSpec {
  const m = new Motion();
  const H = 640;
  let body = beforeAfter("byId('test-Cart')", "byId('test-CHECKOUT', within)");
  const cards = (x0: number, y0: number) => {
    const names = ['Login', 'PRODUCTS', 'YOUR CART'];
    return names
      .map((n, i) => {
        const x = x0 + i * 40;
        const y = y0 + i * 56;
        const header = `<rect x="${x}" y="${y}" width="300" height="56" rx="12" fill="${color.ink}" stroke="${color.line}" stroke-width="2"/>${text(x + 20, y + 37, n, { weight: 700, fill: '#ffffff' })}${i > 0 ? `<rect x="${x + 252}" y="${y + 12}" width="32" height="32" rx="6" fill="none" stroke="#ffffff" stroke-width="3"/>` : ''}`;
        const content =
          i === 2
            ? `<rect x="${x + 20}" y="${y + 80}" width="260" height="110" rx="10" fill="#ffffff"/><rect x="${x + 34}" y="${y + 96}" width="60" height="60" rx="8" fill="#f6c98b"/>${text(x + 108, y + 136, 'Backpack', { fill: color.ink })}${button(x + 20, y + 224, 260, 'CHECKOUT')}`
            : '';
        return `<rect x="${x}" y="${y}" width="300" height="300" rx="12" fill="${color.screen}" stroke="${color.line}" stroke-width="2"/>${content}${header}`;
      })
      .join('');
  };
  // Before: the first match is the cart icon on the hidden Products screen.
  const bx = 130;
  const by = 120;
  body += cards(bx, by);
  body += `<circle class="fb ${m.ripple(1.4)}" cx="${bx + 40 + 268}" cy="${by + 56 + 28}" r="28" fill="${color.amber}" opacity="0"/>`;
  body += `<rect class="${m.appear(1.0)}" x="${bx + 40 + 244}" y="${by + 56 + 4}" width="48" height="48" rx="10" fill="none" stroke="${color.amber}" stroke-width="4" stroke-dasharray="8 6"/>`;
  body += cross(bx + 40 + 380, by + 56 + 28, 22, m.pop(2.0));
  body += `<g class="${m.appear(2.0)}">${text(320, 610, 'First match: a hidden screen', { fill: color.coral, anchor: 'middle' })}</g>`;
  // After: search inside the front screen's container.
  const ax = 770;
  const ay = 120;
  body += cards(ax, ay);
  const fx = ax + 80;
  const fy = ay + 112;
  body += `<rect class="${m.appear(3.6)}" x="${fx + 8}" y="${fy + 64}" width="284" height="230" rx="12" fill="none" stroke="${color.amber}" stroke-width="4" stroke-dasharray="10 7"/>`;
  body += `<g class="${m.appear(3.6)}">${text(fx + 150, fy + 330, 'test-Cart Content', { mono: true, anchor: 'middle', fill: color.amber })}</g>`;
  body += `<circle class="fb ${m.ripple(4.6)}" cx="${fx + 150}" cy="${fy + 252}" r="30" fill="${color.amber}" opacity="0"/>`;
  body += okTick(fx + 330, fy + 252, 22, m.pop(5.2));
  body += `<g class="${m.appear(5.2)}">${text(960, 610, "Search inside the screen's container", { anchor: 'middle' })}</g>`;
  return {
    file: 'problem-stacked-screens.svg',
    title: 'Problem solved: old screens never leave the tree',
    desc: "Before: the Login, Products and Cart screens are all still in the tree with the same IDs, and byId('test-Cart') takes the first match, which is on the hidden Products screen. After: byId('test-CHECKOUT', within) searches only inside the front screen's container, test-Cart Content, and finds the right button.",
    alt: "Before: the first match for test-Cart is on a hidden screen; after: the search stays inside the front screen's container and finds CHECKOUT",
    height: H,
    body,
    motion: m,
    base: '',
  };
}

// ---------- section 9: wrong field focus ----------

function problemFocus(): SvgSpec {
  const m = new Motion();
  const H = 640;
  let body = beforeAfter('fill() types at once', 'Tap, wait for focus, then fill');
  const loginPhone = (x: number, id: string) => {
    const ph = phone({ x, y: 120, w: 300, h: 460, platform: 'android' }, id);
    const fx = ph.sx + 20;
    const fw = ph.sw - 40;
    return { ph, fx, fw, uY: ph.sy + 130, pY: ph.sy + 210 };
  };
  const dots = (fx: number, y: number) =>
    `<g fill="${color.ink}">${Array.from({ length: 12 }, (_, i) => `<circle cx="${fx + 22 + i * 15}" cy="${y + 25}" r="4.5"/>`).join('')}</g>`;
  const typed = (fx: number, fw: number, y: number, value: string, t0: number, t1: number, id: string, mono = true) =>
    `<clipPath id="${id}"><rect x="${fx}" y="${y}" width="${fw}" height="50" rx="8"/></clipPath><g clip-path="url(#${id})">${value ? text(fx + 14, y + 33, value, { mono, fill: color.ink }) : dots(fx, y)}<rect class="${m.typing(t0, t1, value ? value.length : 12, fw - 12)} tw" x="${fx + 10}" y="${y + 3}" width="${fw - 12}" height="44" fill="#ffffff"/></g>`;
  const fields = (L: ReturnType<typeof loginPhone>) =>
    `<rect x="${L.ph.sx}" y="${L.ph.sy}" width="${L.ph.sw}" height="${L.ph.sh}" fill="${color.screen}"/>${text(L.ph.sx + L.ph.sw / 2, L.ph.sy + 80, 'Swag Labs', { weight: 800, fill: color.ink, anchor: 'middle', size: 26 })}<rect x="${L.fx}" y="${L.uY}" width="${L.fw}" height="50" rx="8" fill="#ffffff" stroke="#c3c9d8"/><rect x="${L.fx}" y="${L.pY}" width="${L.fw}" height="50" rx="8" fill="#ffffff" stroke="#c3c9d8"/>${button(L.fx, L.ph.sy + 300, L.fw, 'LOGIN')}`;
  const focusRing = (L: ReturnType<typeof loginPhone>, y: number, cls: string) =>
    `<rect class="${cls}" x="${L.fx - 4}" y="${y - 4}" width="${L.fw + 8}" height="58" rx="10" fill="none" stroke="${color.amber}" stroke-width="4" opacity="0"/>`;

  // Before: the password lands in the Username field.
  const B = loginPhone(170, 'fb1');
  body += `${B.ph.frame}<g clip-path="url(#fb1)">${fields(B)}
<g class="${until(m, 2.0)} keepHidden">${typed(B.fx, B.fw, B.uY, 'standard_user', 0.4, 1.1, 'fb1u')}</g>
${typed(B.fx, B.fw, B.uY, 'secret_sauce', 2.0, 2.6, 'fb1s')}
${focusRing(B, B.uY, m.between(0.3, 2.7))}
<circle class="fb ${m.ripple(1.5)}" cx="${B.fx + B.fw / 2}" cy="${B.pY + 25}" r="28" fill="${color.amber}" opacity="0"/></g>${B.ph.top}`;
  body += cross(B.ph.sx + B.ph.sw + 44, B.uY + 25, 24, m.pop(2.9));
  body += `<g class="${m.appear(2.9)}">${text(320, 622, 'Password typed into Username', { fill: color.coral, anchor: 'middle' })}</g>`;

  // After: wait for focus on Password before typing.
  const A = loginPhone(810, 'fa1');
  body += `${A.ph.frame}<g clip-path="url(#fa1)">${fields(A)}
${typed(A.fx, A.fw, A.uY, 'standard_user', 3.5, 4.2, 'fa1u')}
${typed(A.fx, A.fw, A.pY, '', 5.2, 5.8, 'fa1p')}
${focusRing(A, A.uY, m.between(3.4, 4.4))}${focusRing(A, A.pY, m.between(4.8, 5.9))}
<circle class="fb ${m.ripple(4.5)}" cx="${A.fx + A.fw / 2}" cy="${A.pY + 25}" r="28" fill="${color.amber}" opacity="0"/></g>${A.ph.top}`;
  body += okTick(A.ph.sx + A.ph.sw + 44, A.pY + 25, 24, m.pop(6.1));
  body += `<g class="${m.appear(6.1)}">${text(960, 622, 'Each field gets its own text', { anchor: 'middle' })}</g>`;
  return {
    file: 'problem-focus.svg',
    title: 'Problem solved: text went into the wrong field',
    desc: 'Before: fill() taps and types at once; on a busy machine the focus had not moved yet, so the password secret_sauce was typed into the Username field. After: the flow taps the Password field, waits until it is focused, then types, so each field gets its own text.',
    alt: 'Before: the password is typed into the Username field; after: the test waits for the Password field to be focused, then types into it',
    height: H,
    body,
    motion: m,
    base: '.tw{transform:translateX(400px)}.keepHidden{opacity:0}',
  };
}

// ---------- section 9: shared server ----------

function problemSharedServer(): SvgSpec {
  const m = new Motion();
  const H = 600;
  let body = beforeAfter('Both runs share one server', 'One server per platform');
  const runW = 280;
  const runH = 84;
  const runY = 130;
  // Before.
  const aX = 175;
  const iX = 465;
  const srvY = 330;
  body += box(aX - runW / 2, runY, runW, runH, 'Android run', 'npm run run:android', {
    titleFill: color.mint,
    mono: true,
  });
  body += box(iX - runW / 2, runY, runW, runH, 'iOS run', 'npm run run:ios', { titleFill: color.blue, mono: true });
  body += link(aX, runY + runH, 320, srvY) + link(iX, runY + runH, 320, srvY);
  body +=
    dot(m, aX, runY + runH, 320, srvY, 0.5, 1.0, color.mint) + dot(m, iX, runY + runH, 320, srvY, 0.5, 1.0, color.blue);
  body += box(170, srvY, 300, runH, 'mobilecli', 'localhost:12000', { mono: true });
  body += glow(170, srvY, 300, runH, m.between(1.0, 2.2));
  body += tick(aX + runW / 2 - 12, runY + 10, 18, color.mint, m.pop(1.9));
  body += `<g class="${m.appear(2.3)}"><rect x="170" y="${srvY}" width="300" height="${runH}" rx="14" fill="${color.coral}" opacity=".18"/><rect x="170" y="${srvY}" width="300" height="${runH}" rx="14" fill="none" stroke="${color.coral}" stroke-width="3"/>${text(320, srvY + runH + 40, 'stopped when Android finished', { anchor: 'middle', fill: color.coral })}</g>`;
  body += cross(iX + runW / 2 - 12, runY + 10, 18, m.pop(2.9));
  body += `<g class="${m.appear(2.9)}">${text(320, 560, 'WebSocket connection closed', { mono: true, anchor: 'middle', fill: color.coral })}</g>`;
  // After.
  const a2 = 815;
  const i2 = 1105;
  body += box(a2 - runW / 2, runY, runW, runH, 'Android run', 'npm run run:android', {
    titleFill: color.mint,
    mono: true,
  });
  body += box(i2 - runW / 2, runY, runW, runH, 'iOS run', 'npm run run:ios', { titleFill: color.blue, mono: true });
  for (const [x, port, c, tPass] of [
    [a2, '12001', color.mint, 5.0],
    [i2, '12002', color.blue, 5.6],
  ] as const) {
    body += link(x, runY + runH, x, srvY) + dot(m, x, runY + runH, x, srvY, 3.6, 4.1, c);
    body += box(x - runW / 2, srvY, runW, runH, 'mobilecli', `localhost:${port}`, { mono: true });
    body += glow(x - runW / 2, srvY, runW, runH, m.between(4.1, tPass));
    body += tick(x + runW / 2 - 12, runY + 10, 18, c, m.pop(tPass));
  }
  body += `<g class="${m.appear(5.6)}">${text(960, 560, 'Both runs finish', { anchor: 'middle' })}</g>`;
  return {
    file: 'problem-shared-server.svg',
    title: 'Problem solved: running both platforms at once killed one of them',
    desc: 'Before: the Android and iOS runs shared one mobilecli server on localhost:12000; when the Android run finished it stopped the server and the iOS run failed with WebSocket connection closed. After: each platform has its own server, Android on port 12001 and iOS on port 12002, and both runs finish.',
    alt: 'Before: both runs share one mobilecli server, which stops when Android finishes and iOS fails; after: one server per platform and both runs finish',
    height: H,
    body,
    motion: m,
    base: '',
  };
}

// ---------- section 10: reports ----------

function reports(): SvgSpec {
  const m = new Motion();
  const H = 580;
  const items: Array<[string, string]> = [
    ['Steps', 'Steps, passwords masked'],
    ['Environment', 'APP_ENV, app version, devices'],
    ['Screenshot', 'Screenshot on failure'],
    ['View tree', 'View tree on failure'],
    ['Video', 'Video on failure'],
  ];
  const rx = 700;
  const ry = 40;
  let body = `<rect x="${rx}" y="${ry}" width="540" height="500" rx="16" fill="${color.panel}" stroke="${color.line}" stroke-width="2"/>${text(rx + 32, ry + 52, 'Allure report', { weight: 800, size: 28 })}${text(rx + 32, ry + 86, 'Android and iOS together', { fill: color.sub })}<line x1="${rx}" y1="${ry + 108}" x2="${rx + 540}" y2="${ry + 108}" stroke="${color.line}"/>`;
  items.forEach(([chip, row], i) => {
    const t0 = 0.4 + i * 1.0;
    const t1 = t0 + 0.7;
    const cy = 60 + i * 96;
    const rowY = ry + 160 + i * 68;
    // Source chip and a copy that flies into the report.
    body += `<rect x="60" y="${cy}" width="300" height="66" rx="33" fill="${color.panel}" stroke="${color.line}" stroke-width="2"/>${text(210, cy + 41, chip, { weight: 700, anchor: 'middle' })}`;
    const fly = m.add([
      [`0%,${p(t0)}`, 'opacity:0;transform:none'],
      [p(t0 + 0.05), 'opacity:1;transform:none'],
      [p(t1), `opacity:1;transform:translate(${rx + 32 - 60}px,${rowY - 44 - cy}px)`],
      [`${p(t1 + 0.1)},100%`, `opacity:0;transform:translate(${rx + 32 - 60}px,${rowY - 44 - cy}px)`],
    ]);
    body += `<g class="${fly}" opacity="0"><rect x="60" y="${cy}" width="300" height="66" rx="33" fill="none" stroke="${color.amber}" stroke-width="4"/></g>`;
    body += `<g class="${m.appear(t1)}">${text(rx + 32, rowY, row, {})}</g>`;
    body += okTick(rx + 500, rowY - 8, 16, m.pop(t1 + 0.1));
  });
  body += okTick(rx + 528, ry + 12, 22, m.pop(5.8));
  return {
    file: 'reports.svg',
    title: 'Everything joins one report',
    desc: 'Steps with masked passwords, the environment (APP_ENV, app version and devices), and on failure the screenshot, the view tree and the video each move into one Allure report for Android and iOS together.',
    alt: 'Steps, environment, screenshot, view tree and video move one by one into a single Allure report',
    height: H,
    body,
    motion: m,
    base: '',
  };
}

// ---------- section 12: setup ----------

function setup(): SvgSpec {
  const m = new Motion();
  const H = 600;
  // From the README's Requirements and First-time setup.
  const items = [
    'Node.js 22.18 or newer',
    'Xcode · iPhone 14 simulator · iOS 18.2',
    'Android emulator Pixel_9_Pro · Android 16',
    'npm install',
    'Download the app with gh',
    'npx mobilewright doctor',
    'Stylus handwriting off on the emulator',
  ];
  const x = 200;
  const w = 880;
  let body = `<rect x="${x}" y="30" width="${w}" height="540" rx="16" fill="${color.panel}" stroke="${color.line}" stroke-width="2"/>`;
  items.forEach((label, i) => {
    const y = 64 + i * 70;
    const t = 0.5 + i * 0.85;
    body += band(x + 1, y, w - 2, 62, m.between(t - 0.6, t));
    body += `<rect x="${x + 36}" y="${y + 13}" width="36" height="36" rx="8" fill="none" stroke="${color.line}" stroke-width="3"/>`;
    body += okTick(x + 54, y + 31, 20, m.pop(t));
    body += text(x + 100, y + 39, label, { mono: /^(npm|npx)/.test(label) });
  });
  return {
    file: 'setup.svg',
    title: 'Setup checklist',
    desc: 'A checklist completes in order: Node.js 22.18 or newer, Xcode with an iPhone 14 simulator on iOS 18.2, the Android emulator Pixel_9_Pro on Android 16, npm install, downloading the app with gh, npx mobilewright doctor, and turning off stylus handwriting on the emulator.',
    alt: 'A setup checklist ticks off Node.js, Xcode, the Android emulator, npm install, the app download, mobilewright doctor and the stylus setting in order',
    height: H,
    body,
    motion: m,
    base: '',
  };
}

// ---------- section 13: roadmap ----------

function roadmap(): SvgSpec {
  const m = new Motion();
  const H = 440;
  const y = 190;
  const xs = [160, 400, 640, 880, 1120];
  const phases: Array<[string, string]> = [
    ['Phase 0', 'Device checks'],
    ['Phase 1', 'Framework + login'],
    ['Phase 2', '~30 tests'],
    ['Phase 3', 'Agents + skill'],
    ['Later', 'Cloud devices, CI'],
  ];
  let body = `<line x1="${xs[0]}" y1="${y}" x2="${xs[4]}" y2="${y}" stroke="${color.line}" stroke-width="4" stroke-dasharray="10 10"/>`;
  body += dot(m, xs[0], y, xs[1], y, 0.8, 1.6) + dot(m, xs[1], y, xs[2], y, 2.0, 2.8);
  phases.forEach(([name, sub], i) => {
    const done = i < 2;
    const active = i === 2;
    const fillTitle = done || active ? color.text : color.sub;
    body += text(xs[i], y - 50, name, { weight: 800, anchor: 'middle', fill: active ? color.amber : fillTitle });
    body += text(xs[i], y + 72, sub, { anchor: 'middle', fill: done || active ? color.text : color.sub });
    if (done) {
      body += `<circle cx="${xs[i]}" cy="${y}" r="22" fill="${color.panel}" stroke="${color.line}" stroke-width="3"/>`;
      body += okTick(xs[i], y, 22, m.pop(0.6 + i * 1.2));
    } else if (active) {
      const pulse = m.add([
        [`0%,${p(3.0)}`, 'opacity:0;transform:scale(1)'],
        [p(3.3), 'opacity:.9;transform:scale(1)'],
        [p(4.6), 'opacity:0;transform:scale(1.9)'],
        [p(4.7), 'opacity:.9;transform:scale(1)'],
        [p(6.0), 'opacity:0;transform:scale(1.9)'],
        [`${p(6.1)},100%`, 'opacity:0;transform:scale(1)'],
      ]);
      body += `<circle class="fb ${pulse}" cx="${xs[i]}" cy="${y}" r="24" fill="none" stroke="${color.amber}" stroke-width="4" opacity="0"/>`;
      body += `<circle cx="${xs[i]}" cy="${y}" r="22" fill="${color.panel}" stroke="${color.amber}" stroke-width="5"/><circle class="${m.appear(3.0)}" cx="${xs[i]}" cy="${y}" r="10" fill="${color.amber}"/>`;
      body += `<rect x="${xs[i] - 105}" y="${y + 100}" width="210" height="52" rx="26" fill="${color.panel}" stroke="${color.line}" stroke-width="2"/>${text(xs[i] - 14, y + 134, 'checkout', { anchor: 'middle' })}`;
      body += okTick(xs[i] + 70, y + 126, 16, m.pop(4.0));
    } else {
      body += `<circle cx="${xs[i]}" cy="${y}" r="22" fill="${color.bg}" stroke="${color.line}" stroke-width="3"/>`;
    }
  });
  for (const i of [3, 4]) body += text(xs[i], y + 110, 'waiting', { anchor: 'middle', fill: color.sub });
  return {
    file: 'roadmap.svg',
    title: 'Roadmap',
    desc: 'Phase 0 (device checks) and phase 1 (framework and login test) are done. Phase 2, about 30 tests, is active and its checkout test is done. Phase 3 (Claude Code agents and a skill) and later work (cloud devices and CI) are waiting.',
    alt: 'Roadmap: phases 0 and 1 done, phase 2 active with the checkout test done, phase 3 and later work waiting',
    height: H,
    body,
    motion: m,
    base: '',
  };
}

// ---------- section 14: built with Claude Code ----------

function builtWithClaude(): SvgSpec {
  const m = new Motion();
  const H = 400;
  const stages: Array<[string, string]> = [
    ['Explore', 'MCP reads screens'],
    ['Write', 'code + SPEC.md'],
    ['Run', 'both phones'],
    ['Human review', 'you approve'],
    ['Merge', 'into main'],
  ];
  const w = 214;
  const gap = 32;
  const x = (i: number) => 42 + i * (w + gap);
  const y = 110;
  const h = 110;
  const times = [0.3, 1.2, 2.1, 3.0, 5.9];
  let body = '';
  stages.forEach(([title, sub], i) => {
    body += box(x(i), y, w, h, title, sub);
    if (i > 0) {
      body += link(x(i) - gap, y + h / 2, x(i), y + h / 2);
      body += dot(m, x(i) - gap, y + h / 2, x(i), y + h / 2, times[i] - 0.3, times[i]);
    }
    const end = i === 3 ? 5.4 : times[i] + 0.8;
    body += glow(x(i), y, w, h, m.between(times[i], end));
    body += okTick(x(i) + w - 12, y + 10, 18, m.pop(i === 3 ? 5.4 : end));
  });
  // Review waits for approval.
  const rc = x(3) + w / 2;
  const pulse = m.add([
    [`0%,${p(3.1)}`, 'opacity:0'],
    [p(3.5), 'opacity:1'],
    [p(3.9), 'opacity:.35'],
    [p(4.3), 'opacity:1'],
    [p(4.7), 'opacity:.35'],
    [p(5.1), 'opacity:1'],
    [`${p(5.3)},100%`, 'opacity:0'],
  ]);
  body += `<g class="${pulse}" opacity="0">${text(rc, y + h + 52, 'waiting for approval', { anchor: 'middle', fill: color.amber })}</g>`;
  body += `<g class="${m.appear(5.4)}">${text(rc, y + h + 52, 'approved', { anchor: 'middle', weight: 700 })}</g>`;
  body += text(640, 360, 'Test runs never depend on AI; every change is reviewed before it reaches main', {
    anchor: 'middle',
    fill: color.sub,
  });
  return {
    file: 'built-with-claude-code.svg',
    title: 'Built with Claude Code',
    desc: 'The work moves through five stages: explore (the MCP server reads the screens), write (code and SPEC.md), run (on both phones), human review, and merge into main. It waits at human review until it is approved, then merges.',
    alt: 'Explore, write, run, human review and merge; the work waits at review until a person approves it, then merges',
    height: H,
    body,
    motion: m,
    base: '',
  };
}

// ---------- build ----------

const builders: Record<string, () => SvgSpec> = {
  'test-looks-like': whatATestLooksLike,
  'problem-tap-offset': tapOffset,
  highlights,
  'why-mobilewright': whyMobilewright,
  'how-it-works': howItWorks,
  'where-the-time-goes': whereTheTimeGoes,
  'quick-start': quickStart,
  architecture,
  recording,
  'problem-stacked-screens': problemStackedScreens,
  'problem-focus': problemFocus,
  'problem-shared-server': problemSharedServer,
  reports,
  setup,
  roadmap,
  'built-with-claude-code': builtWithClaude,
};

const only = process.argv.slice(2);
for (const [name, build] of Object.entries(builders)) {
  if (only.length && !only.includes(name)) continue;
  const spec = build();
  const svg = svgDoc(spec);
  const kb = Buffer.byteLength(svg) / 1024;
  if (kb >= 60) throw new Error(`${spec.file} is ${kb.toFixed(1)} KB; the limit is 60 KB`);
  writeFileSync(`docs/media/${spec.file}`, svg);
  console.log(`${spec.file}  ${kb.toFixed(1)} KB  alt: ${spec.alt}`);
}
