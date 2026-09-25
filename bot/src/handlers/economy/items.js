/* economy ka items handler. Interaction se input leta hai aur result/reply deta hai. */
export const MATERIALS = [{
  id: 'wood',
  name: 'Forest Wood',
  price: 12,
  description: 'Crafting material gathered in the forest.'
}, {
  id: 'herb',
  name: 'Moon Herb',
  price: 16,
  description: 'A gathered forest ingredient.'
}, {
  id: 'ore',
  name: 'Star Ore',
  price: 24,
  description: 'A cavern crafting material.'
}, {
  id: 'crystal',
  name: 'Blue Crystal',
  price: 40,
  description: 'A cavern collectible material.'
}, {
  id: 'shell',
  name: 'Pearl Shell',
  price: 18,
  description: 'A coastal crafting material.'
}, {
  id: 'fish',
  name: 'Silver Fish',
  price: 20,
  description: 'A virtual coastal catch.'
}, {
  id: 'fox',
  name: 'Forest Fox Card',
  price: 45,
  description: 'An expedition creature card.'
}, {
  id: 'owl',
  name: 'Moon Owl Card',
  price: 55,
  description: 'An expedition creature card.'
}, {
  id: 'crab',
  name: 'Coast Crab Card',
  price: 45,
  description: 'An expedition creature card.'
}, {
  id: 'bat',
  name: 'Cavern Bat Card',
  price: 55,
  description: 'An expedition creature card.'
}, {
  id: 'compass',
  name: 'Explorer Compass',
  price: 180,
  description: 'A crafted collectible.'
}, {
  id: 'lantern',
  name: 'Crystal Lantern',
  price: 260,
  description: 'A crafted collectible.'
}, {
  id: 'necklace',
  name: 'Shell Necklace',
  price: 160,
  description: 'A crafted collectible.'
}, {
  id: 'terrarium',
  name: 'Moon Terrarium',
  price: 300,
  description: 'A crafted collectible.'
}, {
  id: 'trophy',
  name: 'Expedition Trophy',
  price: 480,
  description: 'A crafted creature-card display.'
}];
export const RECIPES = {
  compass: {
    wood: 4,
    ore: 2
  },
  lantern: {
    ore: 4,
    crystal: 2
  },
  necklace: {
    shell: 5,
    herb: 2
  },
  terrarium: {
    wood: 5,
    herb: 5,
    crystal: 2
  },
  trophy: {
    fox: 1,
    owl: 1,
    crab: 1,
    bat: 1,
    ore: 3
  }
};
export const PLACES = {
  forest: {
    forage: ['wood', 'herb'],
    hunt: ['fox', 'owl']
  },
  coast: {
    fish: ['fish', 'shell'],
    hunt: ['crab']
  },
  cavern: {
    mine: ['ore', 'crystal'],
    hunt: ['bat']
  }
};
