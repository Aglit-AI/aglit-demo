import { drawLandscape, drawCrop } from './art.js';
import { crops, ferryOrder } from './crops.js';

const $ = (selector) => document.querySelector(selector);
const cropIds = Object.keys(crops);
const firstCrop = cropIds[0];
const saveKey = `cloverpost:v1:${location.pathname.split('/').filter(Boolean).includes('staging') ? 'staging' : 'farm'}`;
const bedCount = 12;

function newFarm() {
  return {
    day: 1,
    coins: 8,
    sold: 0,
    seeds: Object.fromEntries(cropIds.map((id) => [id, crops[id].starterSeeds])),
    crate: Object.fromEntries(cropIds.map((id) => [id, 0])),
    beds: Array(bedCount).fill(null),
  };
}

function count(value, fallback = 0) {
  return Number.isSafeInteger(value) && value >= 0 ? value : fallback;
}

function loadFarm() {
  const fresh = newFarm();
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey));
    if (!Array.isArray(saved?.beds) || saved.beds.length !== bedCount) return fresh;
    return {
      day: Math.max(1, count(saved.day)),
      coins: count(saved.coins, fresh.coins),
      sold: count(saved.sold),
      seeds: Object.fromEntries(cropIds.map((id) => [id, count(saved.seeds?.[id], fresh.seeds[id])])),
      crate: Object.fromEntries(cropIds.map((id) => [id, count(saved.crate?.[id])])),
      beds: saved.beds.map((bed) => cropIds.includes(bed?.crop)
        ? { crop: bed.crop, growth: count(bed.growth), watered: bed.watered === true }
        : null),
    };
  } catch {
    return fresh;
  }
}

const farm = loadFarm();
let selectedCrop = firstCrop;
const status = $('#status');
const beds = Array.from({ length: bedCount }, (_, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'plot';
  const sprite = document.createElement('canvas');
  sprite.width = 24;
  sprite.height = 20;
  sprite.setAttribute('aria-hidden', 'true');
  button.append(sprite);
  button.addEventListener('click', () => tend(index));
  $('#plots').append(button);
  return { button, sprite };
});

const shelf = Object.entries(crops).map(([id, crop]) => {
  const row = document.createElement('div');
  row.className = 'seed-row';
  const select = document.createElement('button');
  select.type = 'button';
  select.className = 'seed';
  const label = document.createElement('span');
  label.textContent = crop.name;
  const detail = document.createElement('small');
  detail.textContent = `${crop.days} ${crop.days === 1 ? 'day' : 'days'} · sells for ${crop.value}`;
  label.append(detail);
  const stock = document.createElement('strong');
  select.append(label, stock);
  select.addEventListener('click', () => {
    selectedCrop = id;
    $('input[value=plant]').checked = true;
    status.textContent = `${crop.name} selected. Choose an empty bed.`;
    render();
  });
  const buy = document.createElement('button');
  buy.type = 'button';
  buy.className = 'buy';
  buy.textContent = `Buy ${crop.cost}`;
  buy.setAttribute('aria-label', `Buy ${crop.name} seed for ${crop.cost} coins`);
  buy.addEventListener('click', () => {
    if (farm.coins < crop.cost) return;
    farm.coins -= crop.cost;
    farm.seeds[id] += 1;
    update(`Bought one ${crop.name.toLowerCase()} seed.`);
  });
  row.append(select, buy);
  $('#seed-shelf').append(row);
  return { id, select, stock, buy };
});

function needsWater(bed) {
  return bed !== null && !bed.watered && bed.growth < crops[bed.crop].days;
}

function render() {
  const dryBeds = farm.beds.filter(needsWater).length;
  const waterAll = $('#water-all');
  waterAll.disabled = dryBeds === 0;
  waterAll.textContent = dryBeds ? `Water dry beds (${dryBeds})` : 'Water dry beds';
  $('#day').textContent = farm.day;
  $('#coins').textContent = farm.coins;
  $('#score').textContent = `${farm.sold} / ${ferryOrder}`;
  $('#progress').max = ferryOrder;
  $('#progress').value = farm.sold;
  if (farm.sold >= ferryOrder) {
    $('#order-title').textContent = 'The ferry is full!';
    $('#order-note').textContent = 'Order complete. Keep growing and send another crate whenever you like.';
  }
  const total = Object.values(farm.crate).reduce((sum, quantity) => sum + quantity, 0);
  $('#basket').textContent = total;
  $('#sell').disabled = total === 0;
  beds.forEach(({ button, sprite }, index) => {
    const bed = farm.beds[index];
    const ready = bed !== null && bed.growth >= crops[bed.crop].days;
    button.dataset.watered = bed?.watered ?? false;
    button.dataset.ready = ready;
    const description = bed ? `${crops[bed.crop].name}, ${ready ? 'ready to harvest' : bed.watered ? 'watered' : 'needs water'}` : 'empty';
    button.setAttribute('aria-label', `Bed ${index + 1}, ${description}`);
    drawCrop(sprite, bed, ready, bed ? crops[bed.crop] : null);
  });
  shelf.forEach(({ id, select, stock, buy }) => {
    select.setAttribute('aria-pressed', selectedCrop === id);
    stock.textContent = farm.seeds[id];
    stock.setAttribute('aria-label', `${farm.seeds[id]} seeds`);
    buy.disabled = farm.coins < crops[id].cost;
  });
}

function update(message) {
  status.textContent = message;
  try {
    localStorage.setItem(saveKey, JSON.stringify(farm));
  } catch {
    $('#save-note').textContent = 'Saving unavailable in this browser';
  }
  render();
}

function tend(index) {
  const bed = farm.beds[index];
  const tool = $('input[name=tool]:checked').value;
  if (tool === 'plant') {
    if (bed) return report('That bed is already planted.');
    if (!farm.seeds[selectedCrop]) return report('Out of those seeds. Choose or buy seeds on the shelf.');
    farm.seeds[selectedCrop] -= 1;
    farm.beds[index] = { crop: selectedCrop, growth: 0, watered: false };
    return update(`Planted ${crops[selectedCrop].name.toLowerCase()}. Water the bed to help it grow.`);
  }
  if (!bed) return report('Plant something in that bed first.');
  const crop = crops[bed.crop];
  if (tool === 'water') {
    if (bed.growth >= crop.days) return report('That crop is ready. Switch to Harvest.');
    if (bed.watered) return report('This bed is already watered today.');
    bed.watered = true;
    return update(`Watered ${crop.name.toLowerCase()}.`);
  }
  if (bed.growth < crop.days) return report('Still growing. Water it and come back another day.');
  farm.crate[bed.crop] += 1;
  farm.beds[index] = null;
  return update(`Added ${crop.name.toLowerCase()} to the ferry crate.`);
}

function report(message) {
  status.textContent = message;
}

$('#water-all').addEventListener('click', () => {
  const dryBeds = farm.beds.filter(needsWater);
  if (!dryBeds.length) return;
  for (const bed of dryBeds) bed.watered = true;
  update(`Watered ${dryBeds.length} ${dryBeds.length === 1 ? 'bed' : 'beds'}.`);
});

$('#sleep').addEventListener('click', () => {
  farm.day += 1;
  for (const bed of farm.beds) {
    if (!bed) continue;
    if (bed.watered && bed.growth < crops[bed.crop].days) bed.growth += 1;
    bed.watered = false;
  }
  update(`Good morning! It’s day ${farm.day}. Check your beds for ripe crops.`);
});

$('#sell').addEventListener('click', () => {
  let delivered = 0;
  let earned = 0;
  for (const [id, quantity] of Object.entries(farm.crate)) {
    delivered += quantity;
    earned += crops[id].value * quantity;
    farm.crate[id] = 0;
  }
  const completed = farm.sold < ferryOrder && farm.sold + delivered >= ferryOrder;
  farm.sold += delivered;
  farm.coins += earned;
  update(completed ? `Ferry order complete! You earned ${earned} coins.` : `Sent ${delivered} to the ferry for ${earned} coins.`);
});

drawLandscape($('#landscape'));
render();

fetch('./release.json')
  .then((response) => response.ok ? response.json() : null)
  .then((release) => {
    if (release) $('#release').textContent = `${release.channel} · ${release.commit.slice(0, 7)}`;
  })
  .catch(() => {});
