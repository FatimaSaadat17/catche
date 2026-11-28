// Original SVG artwork from the Figma Make export's Mascot, MascotShop, and ChatLanding components.
const fills = {
  sprout: ['#D0E9DA', '#A2CCB6'],
  mochi: ['#FAD3DC', '#EFA6BA'],
  sunny: ['#FFF0AD', '#F5D877'],
  pip: ['#FFE98A', '#FFD34D'],
};

const body = {
  sprout: 'M88 28c20-9 39 3 43 20 25-1 32 21 22 39 17 19 5 43-13 45-8 25-34 27-51 16-21 13-45 3-46-16-24-3-30-28-15-44-12-19-1-42 22-40 3-20 20-28 38-20Z',
  mochi: 'M90 46c34 0 59 16 59 53 0 36-26 52-59 52s-59-16-59-52c0-37 25-53 59-53Z',
  sunny: 'M90 33c14-24 36-19 34 5 27-10 41 9 22 27 28 6 27 31 2 38 17 23 0 42-24 28 0 27-25 31-34 8-12 24-36 17-33-8-26 13-42-6-24-28-25-7-26-32 2-38-19-20-3-37 22-27-2-24 20-29 33-5Z',
  pip: 'M86 24c17-11 39-2 42 16 23-3 37 16 28 37 17 18 7 45-15 47-3 23-28 34-47 22-21 12-46 3-49-18-24 1-37-23-25-43-11-23 3-43 26-42 3-19 23-28 40-19Z',
};

const outline = '#454138';
const pipLimbs = `
  <ellipse cx="65" cy="151" rx="13" ry="8" fill="#527CFA" transform="rotate(-12 65 151)"/>
  <ellipse cx="116" cy="151" rx="13" ry="8" fill="#527CFA" transform="rotate(12 116 151)"/>
  <path d="M39 103c-17-6-28 6-23 16 5 11 18 4 28-3m97-13c17-6 28 6 23 16-5 11-18 4-28-3" fill="#527CFA"/>`;
const buddyLimbs = `
  <path d="M42 112 27 121m111-9 15 9" fill="none" stroke="${outline}" stroke-width="4.5" stroke-linecap="round"/>
  <path d="m68 145-4 14m48-14 4 14" stroke="${outline}" stroke-width="5" stroke-linecap="round"/>`;
const mochiEars = `
  <g fill="#FAD3DC" stroke="#D697A8" stroke-width="2">
    <path d="M54 66C31 43 28 8 42 7s24 26 28 53"/>
    <path d="M110 60c4-27 14-54 28-53s11 36-12 59"/>
    <path d="M52 43 43 20m85 23 9-23" stroke="#EBA6B9" stroke-width="5" stroke-linecap="round"/>
  </g>`;

const accessories = {
  none: '',
  cap: `<g stroke="${outline}" stroke-width="2.5" stroke-linejoin="round">
    <path d="M49 48c0-24 18-34 40-34 25 0 39 14 39 34Z" fill="#191919"/>
    <path d="M48 46h91c8 0 9 11-1 12H48Z" fill="#7D8AC8"/>
    <path d="M88 16v27" fill="none" stroke="#FFFFFF70" stroke-width="1.5"/>
  </g>`,
  headphones: `<g stroke="${outline}" stroke-width="2.5">
    <path d="M30 89V68c0-59 120-59 120 0v21" fill="none" stroke-width="7"/>
    <rect x="22" y="72" width="21" height="36" rx="10" fill="#FF6F61"/>
    <rect x="137" y="72" width="21" height="36" rx="10" fill="#FF6F61"/>
  </g>`,
  crown: `<g stroke="${outline}" stroke-width="2.3" stroke-linejoin="round">
    <path d="m58 33-5-24 24 14L90 3l13 20 24-14-5 24Z" fill="#FFE066"/>
    <rect x="59" y="32" width="62" height="10" rx="3" fill="#E6B960"/>
    <circle cx="90" cy="29" r="3.5" fill="#FF8ED4" stroke="none"/>
  </g>`,
};

let nextId = 0;

export function mascotArt(mascot, accessory = 'none') {
  const id = `catche-mascot-${++nextId}`;
  const pip = mascot === 'pip';
  const y = pip ? 81 : 84;
  const [light, dark] = fills[mascot];
  const eyes = [67, 113].map((x, index) => {
    const pupil = x + (index ? -2 : 2);
    return `<g class="mascot-eye">
      <ellipse cx="${x}" cy="${y}" rx="19" ry="24" fill="#FFFDF7" stroke="${outline}" stroke-width="${pip ? 0 : 1.5}"/>
      <ellipse cx="${pupil}" cy="${y + 1}" rx="${pip ? 16 : 15}" ry="21" fill="${pip ? '#527CFA' : `url(#${id}-iris)`}"/>
      <ellipse cx="${pupil}" cy="${y - 1}" rx="12" ry="19" fill="#222821"/>
      <ellipse cx="${x - 4}" cy="${y - 10}" rx="4.5" ry="6.5" fill="#FFFDF7" transform="rotate(20 ${x - 4} ${y - 10})"/>
      <circle cx="${x + 7}" cy="${y + 10}" r="2.5" fill="#FFFDF7" opacity=".8"/>
    </g>`;
  }).join('');

  return `<svg viewBox="0 0 180 175" class="mascot-art" aria-hidden="true">
    <defs>
      <linearGradient id="${id}-body" x1="0" y1="0" x2=".7" y2="1">
        <stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/>
      </linearGradient>
      <radialGradient id="${id}-iris" cx=".4" cy=".3" r=".8">
        <stop stop-color="#C9EAE2"/><stop offset="1" stop-color="#83B8AB"/>
      </radialGradient>
    </defs>
    <ellipse cx="91" cy="162" rx="40" ry="5" fill="#333B2920"/>
    ${pip ? pipLimbs : buddyLimbs}
    ${mascot === 'mochi' ? mochiEars : ''}
    <path d="${body[mascot]}" fill="url(#${id}-body)"/>
    <ellipse cx="${pip ? 58 : 57}" cy="${pip ? 43 : 44}" rx="${pip ? 12 : 11}" ry="${pip ? 5 : 6}"
      fill="${pip ? '#FFF9D8' : 'white'}" opacity="${pip ? '.65' : '.2'}" ${pip ? 'transform="rotate(-24 58 43)"' : ''}/>
    ${eyes}
    <g fill="${pip ? '#FF786F' : '#ECA9A8'}" opacity="${pip ? '.9' : '.55'}">
      <ellipse cx="47" cy="111" rx="8" ry="4"/><ellipse cx="133" cy="111" rx="8" ry="4"/>
    </g>
    <path d="M82 111q8 12 16 0" fill="none" stroke="${outline}" stroke-width="3" stroke-linecap="round"/>
    ${accessories[accessory]}
  </svg>`;
}

export const coinIcon = `<svg viewBox="0 0 28 28" class="coin-icon" fill="none" aria-hidden="true">
  <circle cx="14" cy="14" r="12" fill="#FFE066" stroke="#C8A95B" stroke-width="1.5"/>
  <circle cx="14" cy="14" r="8" stroke="#D9BC71"/>
  <path d="m14 7 2 4.5 5 .5-3.7 3.4 1 4.6-4.3-2.4L9.7 20l1-4.6L7 12l5-.5Z" fill="#B58C37"/>
</svg>`;

export const sparkIcon = `<svg viewBox="0 0 20 20" class="spark-icon" aria-hidden="true" fill="currentColor" fill-opacity=".18">
  <path d="m10 2 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>
</svg>`;
