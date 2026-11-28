import { coinIcon, mascotArt } from './mascot-art.js';
import { accessoryItems, catalog, mascotItems } from './wardrobe.js';

const categories = { mascot: mascotItems, accessory: accessoryItems };

export function mountShop(area, equip, close) {
  area.innerHTML = `
    <button class="back secondary" data-shop-back>← Back to arcade</button>
    <h2 tabindex="-1">Mascot shop</h2>
    <div class="shop-preview">
      <div class="shop-portrait"></div>
      <div><strong data-buddy-name></strong><p data-buddy-accessory></p></div>
    </div>
    <div class="shop-tabs" role="group" aria-label="Shop category">
      <button type="button" data-category="mascot" aria-pressed="true">Meet the mascots</button>
      <button type="button" data-category="accessory" aria-pressed="false">Little extras</button>
    </div>
    <div class="shop-items"></div>
    <p class="game-help">${coinIcon} Earn stars by playing games.</p>
    <p class="game-help shop-feedback" role="status"></p>`;

  const back = area.querySelector('[data-shop-back]');
  const heading = area.querySelector('h2');
  const preview = area.querySelector('.shop-preview');
  const portrait = area.querySelector('.shop-portrait');
  const buddyName = area.querySelector('[data-buddy-name]');
  const buddyAccessory = area.querySelector('[data-buddy-accessory]');
  const tabs = [...area.querySelectorAll('[data-category]')];
  const grid = area.querySelector('.shop-items');
  const feedback = area.querySelector('.shop-feedback');
  let category = 'mascot';
  let cards = [];
  let stats;
  let selection;
  let busy = false;

  function update(next) {
    stats = next;
    const { wardrobe, stars } = next;
    const mascot = catalog[wardrobe.mascot];
    const accessory = catalog[wardrobe.accessory];
    const currentSelection = `${mascot.id}:${accessory.id}`;
    if (currentSelection !== selection) {
      selection = currentSelection;
      portrait.innerHTML = mascotArt(mascot.id, accessory.id);
      preview.style.setProperty('--buddy-color', mascot.color);
      buddyName.textContent = mascot.name;
      buddyAccessory.textContent = accessory.id === 'none' ? 'Your current sidekick' : `Wearing ${accessory.name}`;
    }

    for (const card of cards) {
      const { item, picture, button, action } = card;
      const current = wardrobe[item.kind] === item.id;
      const owned = wardrobe.owned.includes(item.id);
      const remaining = owned ? 0 : Math.max(0, item.price - stars);
      const pictureMascot = item.kind === 'mascot' ? item.id : mascot.id;
      if (picture.dataset.mascot !== pictureMascot) {
        picture.dataset.mascot = pictureMascot;
        picture.innerHTML = mascotArt(pictureMascot, item.kind === 'accessory' ? item.id : 'none');
      }
      button.setAttribute('aria-disabled', String(current || remaining > 0));
      button.setAttribute('aria-label', current ? `${item.name}, equipped` : owned ?
        `Equip ${item.name}` : `Unlock ${item.name} for ${item.price} stars`);
      action.textContent = current ? 'Equipped' : owned ? 'Equip' : remaining ?
        `${remaining} more ★ needed` : `Unlock for ${item.price} ★`;
    }
  }

  function showCategory() {
    grid.replaceChildren();
    cards = [];
    for (const item of categories[category]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'shop-item';
      button.innerHTML = '<span class="shop-item-picture"></span><strong></strong><small></small>';
      button.querySelector('strong').textContent = item.name;
      const picture = button.querySelector('.shop-item-picture');
      picture.style.backgroundColor = item.color;
      const action = button.querySelector('small');
      cards.push({ item, picture, button, action });
      grid.append(button);

      button.addEventListener('click', async () => {
        if (busy || button.getAttribute('aria-disabled') === 'true') return;
        busy = true;
        try {
          const result = await equip(item.id);
          if (result.wardrobe[item.kind] === item.id) {
            feedback.textContent = `${item.name} equipped.`;
          } else {
            feedback.textContent = `You need more stars to unlock ${item.name}.`;
          }
        } catch {
          feedback.textContent = 'Your selection could not be saved. Try again.';
        } finally {
          busy = false;
        }
      });
    }
    if (stats) update(stats);
  }

  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      if (category === tab.dataset.category) return;
      category = tab.dataset.category;
      for (const item of tabs) item.setAttribute('aria-pressed', String(item === tab));
      showCategory();
    });
  }

  back.addEventListener('click', close);
  showCategory();

  return {
    update,
    focus() {
      feedback.textContent = '';
      heading.focus({ preventScroll: true });
    },
  };
}
