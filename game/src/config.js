// Sunnyvale Garden — configuration: crops, seasons, prices, layout.
// Every number here is a design choice of this game, tuned so a 28-day
// season can reach the 150-coin goal with good play but not by idling.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// Garden geometry: 3 beds x 6 plots on the left, panel on the right.
export const GARDEN = { x: 24, y: 148, plotW: 122, plotH: 118, gapX: 14, gapY: 26, beds: 3, plotsPerBed: 6 };
export const PANEL = { x: 908, y: 148, w: 348, h: 628 };

export const START_COINS = 40;
export const GOAL_COINS = 150;
export const TOTAL_DAYS = 28;
export const DAYS_PER_SEASON = 7;
export const CAN_PER_DAY = 10; // watering-can charges per day; rain is free

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', sky: '#bfe8a8' },
  { id: 'summer', name: 'Summer', color: '#f2b705', sky: '#ffe9a3' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', sky: '#f6c89f' },
  { id: 'winter', name: 'Winter', color: '#7fb3d5', sky: '#d6e9f5' },
];

// Crops: id, name, seed price, sell price, days to ripen (watered nights),
// favourite season (1.5x growth there), colour at each of the 5 stages.
export const CROPS = [
  { id: 'sunpetal', name: 'Sunpetal', seed: 4, sell: 6, days: 2, season: 'spring', colors: ['#8a6d3b', '#7ec850', '#a5d84f', '#f2d13d', '#ffd93d'] },
  { id: 'carrot', name: 'Ember Carrot', seed: 6, sell: 9, days: 3, season: 'summer', colors: ['#8a6d3b', '#7ec850', '#e07b39', '#f08a3c', '#ff7f2a'] },
  { id: 'tomato', name: 'Ruby Tomato', seed: 8, sell: 13, days: 4, season: 'summer', colors: ['#8a6d3b', '#7ec850', '#5da24a', '#d94f3d', '#e8382a'] },
  { id: 'corn', name: 'Golden Corn', seed: 7, sell: 11, days: 3, season: 'autumn', colors: ['#8a6d3b', '#7ec850', '#c9a227', '#e8c832', '#ffd94d'] },
  { id: 'melon', name: 'Moonmelon', seed: 12, sell: 19, days: 5, season: 'autumn', colors: ['#8a6d3b', '#7ec850', '#4a9e5c', '#7fb069', '#a8d5a2'] },
  { id: 'starberry', name: 'Starberry', seed: 14, sell: 23, days: 6, season: 'winter', colors: ['#8a6d3b', '#7ec850', '#8e6cc8', '#b388e0', '#d6a6ff'] },
];

export const cropById = (id) => CROPS.find((c) => c.id === id) ?? null;
export const seasonOfDay = (day) => SEASONS[Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON))];

export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', hint: 'Till soil' },
  { id: 'seeds', name: 'Seeds', key: '2', hint: 'Plant seeds' },
  { id: 'can', name: 'Watering Can', key: '3', hint: 'Water crops' },
  { id: 'hand', name: 'Hand', key: '4', hint: 'Harvest ripe crops' },
  { id: 'shovel', name: 'Shovel', key: '5', hint: 'Clear weeds & wilt' },
];

// Overnight chances, rolled once per night with the seeded RNG.
export const WEATHER = [
  { id: 'sunny', name: 'Sunny', chance: 0.55, rain: false },
  { id: 'cloudy', name: 'Cloudy', chance: 0.20, rain: false },
  { id: 'rain', name: 'Rain', chance: 0.25, rain: true },
];
export const WEED_CHANCE = 0.12; // per empty tilled plot, per night
export const WILT_DRY_NIGHTS = 2; // unwatered nights in a row before a crop wilts

// Growth multipliers: favourite season rewards planning, winter is harsh
// except for the winter crop.
export function growthFactor(crop, seasonId) {
  if (crop.season === seasonId) return 1.5;
  if (seasonId === 'winter') return 0.25;
  return 0.5;
}
