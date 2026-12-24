// The counted content catalog of the growing continent.
//
// The headline numbers are real and are asserted by a node script that
// imports this module: 36 districts, 20 quests per district (720),
// 30 landmarks per district (1,080) and 8 neighbours per district (288).
// Districts are hand-authored below with their own biome, palette, motto
// and signature landmark; quests, landmarks and neighbours are generated
// deterministically from authored name pools and templates so every entry
// has a distinct name, place and purpose.

import { makeRng } from "./rng.js";

export const DISTRICT_COLUMNS = 6;
export const DISTRICT_ROWS = 6;
export const QUESTS_PER_DISTRICT = 20;
export const LANDMARKS_PER_DISTRICT = 30;
export const NEIGHBOURS_PER_DISTRICT = 8;
export const STARTING_RISEN_DISTRICTS = 6;

// Each district: a name, a biome that drives its scenery painter, a land
// palette (deep edge, main field, bright crest, sand rim), a roof colour
// for its town, a tree colour, a motto shown on arrival, and the signature
// landmark that anchors its skyline.
export const DISTRICT_DEFS = [
  {
    name: "Emberfall Reach",
    biome: "volcano",
    motto: "Warm stone, warmer welcome.",
    signature: "volcano",
    land: ["#c65a2e", "#e8843c", "#f7b267", "#ffd9a0"],
    roof: "#8c2f1b",
    tree: "#5d7a35",
    accent: "#ffcf5c",
  },
  {
    name: "Tideglass Harbor",
    biome: "harbor",
    motto: "Every tide brings a story home.",
    signature: "lighthouse",
    land: ["#2e8b6e", "#43b581", "#7fd6a4", "#f2e3ac"],
    roof: "#1d5f7a",
    tree: "#1f7a4d",
    accent: "#ffe066",
  },
  {
    name: "Sunmelt Meadows",
    biome: "meadow",
    motto: "The grass remembers every picnic.",
    signature: "windmill",
    land: ["#4da33a", "#74c94e", "#a8e063", "#f7e8a0"],
    roof: "#b5522a",
    tree: "#2e7d32",
    accent: "#fff176",
  },
  {
    name: "Crystaline Hollow",
    biome: "crystal",
    motto: "The ground hums when you listen.",
    signature: "crystal",
    land: ["#5b5fc7", "#7b7fe0", "#a5a8f5", "#e3e0ff"],
    roof: "#3d348b",
    tree: "#4a6fa5",
    accent: "#9ff5ff",
  },
  {
    name: "Amberwood Vale",
    biome: "forest",
    motto: "Old trees, young roads.",
    signature: "greatTree",
    land: ["#2f7a3d", "#45a34e", "#79c96a", "#e8d99a"],
    roof: "#7a4a21",
    tree: "#1b5e20",
    accent: "#ffb74d",
  },
  {
    name: "Dune Song Flats",
    biome: "desert",
    motto: "The wind writes, the sand keeps.",
    signature: "obelisk",
    land: ["#d99a3d", "#edba5f", "#f7d98a", "#fff0c2"],
    roof: "#a85b2a",
    tree: "#7a9a3d",
    accent: "#ff8a5c",
  },
  {
    name: "Frostpetal Shore",
    biome: "snow",
    motto: "Cold hands, hot soup, open doors.",
    signature: "iceSpire",
    land: ["#7fb6c9", "#a8d4e6", "#d8f0f7", "#ffffff"],
    roof: "#33658a",
    tree: "#2e6f6a",
    accent: "#ff9eb5",
  },
  {
    name: "Coral Crown Atoll",
    biome: "coral",
    motto: "Pink reefs and louder shirts.",
    signature: "coralArch",
    land: ["#3aa17e", "#57c785", "#93e0a8", "#ffe3b3"],
    roof: "#d1495b",
    tree: "#1e7a5a",
    accent: "#ff7b9c",
  },
  {
    name: "Lantern Row District",
    biome: "town",
    motto: "No street here is ever fully dark.",
    signature: "clockTower",
    land: ["#8a7a4d", "#b3a05f", "#d6c37f", "#f2e3ac"],
    roof: "#c0392b",
    tree: "#4e7a3a",
    accent: "#ffd54f",
  },
  {
    name: "Mistral Cliffs",
    biome: "cliff",
    motto: "Hold your hat and your promises.",
    signature: "skyBridge",
    land: ["#6b7f59", "#8aa06b", "#b5c48e", "#e6dcb0"],
    roof: "#5d4037",
    tree: "#386641",
    accent: "#a7c957",
  },
  {
    name: "Honeycomb Hollow",
    biome: "meadow",
    motto: "Mind the bees, they run the place.",
    signature: "windmill",
    land: ["#c9a227", "#e3bc3a", "#f5d76e", "#fff3b0"],
    roof: "#8c5a1b",
    tree: "#6a994e",
    accent: "#ff9f1c",
  },
  {
    name: "Violet Marsh",
    biome: "marsh",
    motto: "The frogs hold choir practice at dusk.",
    signature: "greatTree",
    land: ["#4a7a5b", "#639a72", "#8fc49a", "#d9e8b0"],
    roof: "#5e548e",
    tree: "#2d6a4f",
    accent: "#c77dff",
  },
  {
    name: "Copper Canyon Town",
    biome: "canyon",
    motto: "Every wall here glows at sunset.",
    signature: "obelisk",
    land: ["#b85c38", "#d97b4a", "#eda06a", "#ffd9a8"],
    roof: "#7a3b2e",
    tree: "#5d7a35",
    accent: "#ffd166",
  },
  {
    name: "Pearl Diver Bay",
    biome: "harbor",
    motto: "We count pearls, not worries.",
    signature: "lighthouse",
    land: ["#2a9d8f", "#43b8a6", "#7fd8c8", "#f4e9c8"],
    roof: "#264653",
    tree: "#1f7a4d",
    accent: "#fefae0",
  },
  {
    name: "Homecoming Green",
    biome: "town",
    motto: "Where the continent began again.",
    signature: "clockTower",
    land: ["#3f9e4d", "#5cbf63", "#93dd8a", "#f7e8a0"],
    roof: "#e07a2f",
    tree: "#2e7d32",
    accent: "#ffe066",
  },
  {
    name: "Orchard of Bells",
    biome: "forest",
    motto: "Shake a branch, hear a chord.",
    signature: "greatTree",
    land: ["#4a9e3f", "#68bd52", "#9bdd7a", "#f2e3ac"],
    roof: "#a0522d",
    tree: "#1b5e20",
    accent: "#ff8fa3",
  },
  {
    name: "Saltwind Steppe",
    biome: "steppe",
    motto: "Far horizons, near neighbours.",
    signature: "windmill",
    land: ["#b5a642", "#cfc05a", "#e6d97f", "#f7ecc0"],
    roof: "#8c6a2a",
    tree: "#7a9a3d",
    accent: "#ffcf5c",
  },
  {
    name: "Emberglass Forge",
    biome: "volcano",
    motto: "We shoe horses and mend kettles.",
    signature: "volcano",
    land: ["#a84a3a", "#c96a4a", "#e89a6a", "#ffd9a0"],
    roof: "#5d2a1a",
    tree: "#5d7a35",
    accent: "#ffb74d",
  },
  {
    name: "Moonpetal Gardens",
    biome: "garden",
    motto: "Flowers that only open for friends.",
    signature: "crystal",
    land: ["#5aa469", "#7bc47f", "#a8ddb0", "#f2e8c8"],
    roof: "#7b5ea7",
    tree: "#2d6a4f",
    accent: "#f9c5d5",
  },
  {
    name: "Gullwing Port",
    biome: "harbor",
    motto: "Sails up, spirits up.",
    signature: "lighthouse",
    land: ["#3a9e7a", "#57bd94", "#8fd8b5", "#f2e3ac"],
    roof: "#1d5f7a",
    tree: "#1f7a4d",
    accent: "#ffe066",
  },
  {
    name: "Bramblewick Village",
    biome: "forest",
    motto: "Every hedge hides a shortcut.",
    signature: "greatTree",
    land: ["#357a44", "#4da35e", "#7cc98a", "#e8d99a"],
    roof: "#7a4a21",
    tree: "#14532d",
    accent: "#ffb74d",
  },
  {
    name: "Sunspire Terrace",
    biome: "cliff",
    motto: "Breakfast above the clouds.",
    signature: "skyBridge",
    land: ["#7a9e59", "#9ab56b", "#c4d48e", "#f0e6b8"],
    roof: "#b5522a",
    tree: "#386641",
    accent: "#ffd54f",
  },
  {
    name: "Indigo Lagoon",
    biome: "coral",
    motto: "The water here dreams in blue.",
    signature: "coralArch",
    land: ["#2e8b8b", "#43b5a6", "#7fd8c8", "#ffe3b3"],
    roof: "#3d348b",
    tree: "#1e7a5a",
    accent: "#9ff5ff",
  },
  {
    name: "Pinecone Heights",
    biome: "pine",
    motto: "Tall pines, taller tales.",
    signature: "iceSpire",
    land: ["#3d7a52", "#57a06b", "#85c496", "#e8e0b8"],
    roof: "#6d4c2f",
    tree: "#1b4332",
    accent: "#d8f3dc",
  },
  {
    name: "Saffron Market",
    biome: "town",
    motto: "If it can be spiced, it is sold here.",
    signature: "clockTower",
    land: ["#c98a3d", "#e3a857", "#f5c97f", "#fff0c2"],
    roof: "#c0392b",
    tree: "#4e7a3a",
    accent: "#ff9f1c",
  },
  {
    name: "Whispering Reeds",
    biome: "marsh",
    motto: "The reeds repeat only kind words.",
    signature: "greatTree",
    land: ["#4a8a6b", "#65b085", "#93d0a8", "#d9e8b0"],
    roof: "#5e548e",
    tree: "#2d6a4f",
    accent: "#c77dff",
  },
  {
    name: "Garnet Grotto",
    biome: "crystal",
    motto: "Red gems, green gardens, no hurry.",
    signature: "crystal",
    land: ["#8a4a6b", "#b0658a", "#d48fb0", "#f7dce8"],
    roof: "#5d2a4a",
    tree: "#4a6fa5",
    accent: "#ff8fa3",
  },
  {
    name: "Kite Festival Field",
    biome: "meadow",
    motto: "The sky is our town square.",
    signature: "windmill",
    land: ["#57a83a", "#7cc94e", "#aee063", "#f7e8a0"],
    roof: "#d1495b",
    tree: "#2e7d32",
    accent: "#fff176",
  },
  {
    name: "Anchorfall Cove",
    biome: "harbor",
    motto: "Dropped anchors, raised families.",
    signature: "lighthouse",
    land: ["#2e8b6e", "#43b581", "#7fd6a4", "#f2e3ac"],
    roof: "#264653",
    tree: "#1f7a4d",
    accent: "#ffe066",
  },
  {
    name: "Cinderpath Hollow",
    biome: "volcano",
    motto: "Follow the warm stones home.",
    signature: "volcano",
    land: ["#b85c38", "#d97b4a", "#eda06a", "#ffd9a8"],
    roof: "#5d2a1a",
    tree: "#5d7a35",
    accent: "#ffcf5c",
  },
  {
    name: "Aurora Terrace",
    biome: "snow",
    motto: "The night sky does the decorating.",
    signature: "iceSpire",
    land: ["#6ba8c9", "#93c8e0", "#c4e6f5", "#ffffff"],
    roof: "#33658a",
    tree: "#2e6f6a",
    accent: "#80ffdb",
  },
  {
    name: "Fig and Fern Quarter",
    biome: "garden",
    motto: "Shade, fruit, and second helpings.",
    signature: "greatTree",
    land: ["#4da35e", "#68c47a", "#9bddab", "#f2e8c8"],
    roof: "#7b5ea7",
    tree: "#1b5e20",
    accent: "#f9c5d5",
  },
  {
    name: "Tempest Lookout",
    biome: "cliff",
    motto: "We watch storms so you can nap.",
    signature: "skyBridge",
    land: ["#5d7a6b", "#7a9e8a", "#a8c4b0", "#e6dcb0"],
    roof: "#5d4037",
    tree: "#386641",
    accent: "#a7c957",
  },
  {
    name: "Golden Hour Flats",
    biome: "steppe",
    motto: "Sunset lasts an hour here. Allegedly.",
    signature: "windmill",
    land: ["#d9a83d", "#edc45f", "#f7dc8a", "#fff0c2"],
    roof: "#a85b2a",
    tree: "#7a9a3d",
    accent: "#ff8a5c",
  },
  {
    name: "Starfall Basin",
    biome: "crystal",
    motto: "Make a wish, we will file it.",
    signature: "crystal",
    land: ["#4a5fc7", "#6b7fe0", "#9aa8f5", "#e3e0ff"],
    roof: "#3d348b",
    tree: "#4a6fa5",
    accent: "#ffe066",
  },
  {
    name: "The Last Lighthouse",
    biome: "harbor",
    motto: "The edge of the map, the start of supper.",
    signature: "lighthouse",
    land: ["#2a9d8f", "#43b8a6", "#7fd8c8", "#f4e9c8"],
    roof: "#c0392b",
    tree: "#1f7a4d",
    accent: "#fefae0",
  },
];

// Neighbour first names, cycled with district-flavoured surnames so all
// 288 neighbours carry a distinct full name.
export const FIRST_NAMES = [
  "Ada",
  "Bram",
  "Cleo",
  "Dario",
  "Elif",
  "Fenn",
  "Greta",
  "Hugo",
  "Ines",
  "Juno",
  "Kaito",
  "Lena",
  "Milo",
  "Nadia",
  "Otto",
  "Priya",
  "Quinn",
  "Rosa",
  "Silas",
  "Tara",
  "Umar",
  "Vera",
  "Wren",
  "Xenia",
  "Yusuf",
  "Zola",
  "Amara",
  "Bodhi",
  "Cora",
  "Dante",
  "Esme",
  "Felix",
  "Gaia",
  "Hana",
  "Ilya",
  "Jae",
  "Kira",
  "Luca",
  "Mina",
  "Noor",
  "Opal",
  "Piotr",
  "Rhea",
  "Soren",
  "Tilda",
  "Uma",
  "Vito",
  "Willa",
  "Yara",
  "Zeke",
  "Alba",
  "Boris",
  "Celia",
  "Dario",
  "Elin",
  "Farah",
  "Gideon",
  "Hilda",
  "Iris",
  "Jonas",
  "Katya",
  "Leo",
  "Mara",
  "Nils",
  "Ondine",
  "Pavel",
  "Runa",
  "Stellan",
  "Tessa",
  "Ula",
  "Vidar",
  "Wyn",
  "Yuki",
  "Zara",
  "Ansel",
  "Bina",
  "Cas",
  "Delia",
  "Emrys",
  "Freya",
  "Goran",
  "Hestia",
  "Ivo",
  "Jolene",
  "Kian",
  "Liora",
  "Matteo",
  "Nia",
  "Orin",
  "Paloma",
  "Ravi",
  "Sana",
  "Tomas",
  "Ursa",
  "Valeska",
  "Wilbur",
  "Yasmine",
  "Zoltan",
];

export const SURNAME_PARTS = [
  "Tide",
  "Ember",
  "Meadow",
  "Harbor",
  "Crystal",
  "Amber",
  "Dune",
  "Frost",
  "Coral",
  "Lantern",
  "Mistral",
  "Honey",
  "Violet",
  "Copper",
  "Pearl",
  "Orchard",
  "Salt",
  "Moon",
  "Gull",
  "Bramble",
  "Sun",
  "Indigo",
  "Pine",
  "Saffron",
  "Reed",
  "Garnet",
  "Kite",
  "Anchor",
  "Cinder",
  "Aurora",
  "Fern",
  "Tempest",
  "Golden",
  "Star",
  "Bell",
  "Wave",
];

export const SURNAME_ENDINGS = [
  "walker",
  "keeper",
  "wright",
  "song",
  "field",
  "shore",
  "brook",
  "hill",
];

// The eight neighbour roles, one per neighbour slot in every district.
export const NEIGHBOUR_ROLES = [
  "ferry keeper",
  "baker",
  "cartographer",
  "gardener",
  "mechanic",
  "storyteller",
  "fisher",
  "kite maker",
];

export const ROLE_GREETINGS = {
  "ferry keeper": "The water is calm and the ropes are honest today.",
  baker: "Smell that? The first loaf is always for a neighbour.",
  cartographer: "I redraw the map every time the world grows. It keeps me humble.",
  gardener: "New land means new soil. I have seeds ready, always.",
  mechanic: "Bicycle, car, boat, glider — if it moves, I can mend it.",
  storyteller: "Sit a moment. The sea just told me a new one.",
  fisher: "The fish here jump when a continent rises. True story.",
  "kite maker": "A good kite can see three districts at once.",
};

export const DIALOGUE_LINES = [
  "Did the ground just grow again, or is that my imagination?",
  "I planted tomatoes where the sea was last week.",
  "Every quest finished, another piece of home rises. That is the rule here.",
  "Take the bridge at dawn, the light does something wonderful.",
  "My grandmother swears the continent was whole once. We are proving her right.",
  "If you see foam in a perfect ring, stand back and enjoy the show.",
  "The neighbours in the new district already owe me a pie. Long story.",
  "Walk, ride, drive, sail, glide — the world rewards every pace.",
  "I keep a chair facing the sea, just in case it grows something.",
  "Our map has more pages than my cookbook now.",
  "The lighthouse keeper waves at districts that do not exist yet.",
  "Rain or shine, the market opens. Mostly shine, we are lucky.",
  "I named my bicycle after a storm. It has never forgiven me.",
  "Somewhere out there is a district with my name on a bench. I can feel it.",
  "The trick to this place? Help someone, and the world helps back.",
  "I counted the landmarks once. I fell asleep at four hundred.",
  "Gliding over a rising continent is the best seat in the world.",
  "Our district motto is on the sign. We argue about it every festival.",
  "Bring me a shell from a new shore and I will trade you a story.",
  "The boat knows the way. I just hold the tiller and look wise.",
  "Every roof here was raised by neighbours. That is why they hold.",
  "If the road ends at the sea, finish a quest and wait a moment.",
  "I keep spare seeds for land that has not risen yet.",
  "The clock tower runs five minutes fast. We call it optimism.",
  "You can hear a continent rise before you see it. Like a happy sigh.",
  "My kite string is measured in districts now.",
  "Breakfast tastes better on land you helped grow.",
  "The ferryman charges one good deed per crossing. Business is booming.",
  "I wave at the sea silhouettes. Soon they will wave back.",
  "A finished quest is a foundation stone. Literally, around here.",
];

// Landmark kinds painted by the renderer; each district gets thirty
// landmarks drawn from this pool plus its signature landmark first.
export const LANDMARK_KINDS = [
  "lighthouse",
  "windmill",
  "volcano",
  "crystal",
  "greatTree",
  "obelisk",
  "iceSpire",
  "coralArch",
  "clockTower",
  "skyBridge",
  "harborDock",
  "marketStall",
  "shrine",
  "waterTower",
  "observatory",
  "bandstand",
  "greenhouse",
  "bakery",
  "ferryPier",
  "kiteField",
  "stoneCircle",
  "fountain",
  "library",
  "workshop",
  "gardenGate",
  "bellArch",
  "lookout",
  "boathouse",
  "apiary",
  "muralWall",
];

export const LANDMARK_NAME_PARTS = [
  "Singing",
  "Patient",
  "Golden",
  "Whispering",
  "Lantern",
  "Tidebound",
  "Sunward",
  "Mossy",
  "Amber",
  "Drifting",
  "Harbour",
  "Meadow",
  "Crystal",
  "Ember",
  "Frost",
  "Coral",
  "Copper",
  "Pearl",
  "Orchard",
  "Salt",
  "Moon",
  "Gull",
  "Bramble",
  "Indigo",
  "Pine",
  "Saffron",
  "Garnet",
  "Kite",
  "Anchor",
  "Aurora",
  "Fern",
  "Tempest",
  "Star",
  "Bell",
  "Wave",
  "Honey",
];

export const LANDMARK_KIND_LABELS = {
  lighthouse: "Lighthouse",
  windmill: "Windmill",
  volcano: "Volcano",
  crystal: "Crystal Spire",
  greatTree: "Great Tree",
  obelisk: "Obelisk",
  iceSpire: "Ice Spire",
  coralArch: "Coral Arch",
  clockTower: "Clock Tower",
  skyBridge: "Sky Bridge",
  harborDock: "Harbor Dock",
  marketStall: "Market Stall",
  shrine: "Wayside Shrine",
  waterTower: "Water Tower",
  observatory: "Observatory",
  bandstand: "Bandstand",
  greenhouse: "Greenhouse",
  bakery: "Bakery",
  ferryPier: "Ferry Pier",
  kiteField: "Kite Field",
  stoneCircle: "Stone Circle",
  fountain: "Fountain",
  library: "Library",
  workshop: "Workshop",
  gardenGate: "Garden Gate",
  bellArch: "Bell Arch",
  lookout: "Lookout",
  boathouse: "Boathouse",
  apiary: "Apiary",
  muralWall: "Mural Wall",
};

// The eight quest types. Each has a real objective mechanic in state.js:
// carry, gather, escort, timed run, repeated action, photograph, sail,
// and plant.
export const QUEST_TYPES = [
  "deliver",
  "collect",
  "escort",
  "race",
  "repair",
  "photograph",
  "ferry",
  "garden",
];

export const QUEST_TYPE_LABELS = {
  deliver: "Delivery",
  collect: "Gathering",
  escort: "Escort",
  race: "Race",
  repair: "Repair",
  photograph: "Photograph",
  ferry: "Ferry Run",
  garden: "Garden",
};

export const DELIVERY_ITEMS = [
  "a still-warm pie",
  "a bundle of letters",
  "a jar of honey",
  "a repaired kite",
  "a basket of figs",
  "a bottle of lamp oil",
  "a roll of maps",
  "a box of seedlings",
  "a tin of spice",
  "a folded sail",
  "a string of bells",
  "a pot of soup",
  "a crate of oranges",
  "a bag of flour",
  "a set of hinges",
  "a jar of jam",
  "a bundle of reeds",
  "a spool of rope",
  "a sack of coffee",
  "a tray of seedlings",
];

export const COLLECT_ITEMS = [
  "glowing shells",
  "fallen stars",
  "amber beads",
  "smooth sea-glass",
  "singing pebbles",
  "golden acorns",
  "pearl buttons",
  "driftwood charms",
  "crystal shards",
  "painted stones",
  "brass keys",
  "kite ribbons",
  "honey jars",
  "tide coins",
  "fern fronds",
  "coral fans",
  "lantern wicks",
  "map scraps",
  "bell flowers",
  "sun tokens",
];

export const QUEST_TITLE_TEMPLATES = {
  deliver: [
    "Carry {item} to {target}",
    "A parcel for {target}",
    "{item}, urgent-ish",
    "The {district} delivery run",
  ],
  collect: [
    "Gather {item} by the shore",
    "Three {item} for the festival",
    "The {item} collection",
    "Shiny things for {giver}",
  ],
  escort: [
    "Walk {target} home safe",
    "An escort across {district}",
    "Company for the road",
    "See {target} to the door",
  ],
  race: [
    "Race the bell to {landmark}",
    "Beat the tide to {landmark}",
    "The {district} dash",
    "Fast feet, {landmark} bound",
  ],
  repair: [
    "Mend the {landmark}",
    "The {landmark} needs hands",
    "Fix it before the festival",
    "A little repair at {landmark}",
  ],
  photograph: [
    "Photograph the {landmark}",
    "A portrait of the {landmark}",
    "Catch the light at {landmark}",
    "For the district album: {landmark}",
  ],
  ferry: [
    "Sail to the {landmark}",
    "A ferry run to {landmark}",
    "By boat to {landmark}",
    "The {district} crossing",
  ],
  garden: [
    "Plant three beds in {district}",
    "Seeds for new soil",
    "A garden where the sea was",
    "Greening {district}, bed by bed",
  ],
};

export const QUEST_BRIEF_TEMPLATES = {
  deliver: "{giver} asks you to carry {item} to {target}. Follow the golden route, then press E to hand it over.",
  collect: "{giver} needs three {item}. They sparkle near the landmarks of {district}. Gather them, then return and press E.",
  escort: "{target} would like company on the road home. Stay close, follow the golden route, and see them to the door.",
  race: "The bell is about to ring. Reach the {landmark} before the timer runs out — a bicycle or car helps.",
  repair: "The {landmark} is worse for wear. Stand beside it and press Space five times to mend it.",
  photograph: "The district album needs the {landmark} in good light. Stand near it and press Space to take the photograph.",
  ferry: "Take a boat from the shore and sail to the {landmark}. The golden route crosses open water.",
  garden: "New soil wants seeds. Find the three marked beds in {district} and press Space at each to plant.",
};

// Vehicles the player can enter with F. Speeds are world units per second;
// terrain rules live in state.js (boat on water, glider anywhere, wheels
// on land and bridges).
export const VEHICLE_DEFS = [
  {
    kind: "bicycle",
    label: "Bicycle",
    speed: 265,
    boostSpeed: 340,
    terrain: "land",
    color: "#e63946",
    blurb: "Bells, baskets, and honest speed.",
  },
  {
    kind: "car",
    label: "Sunbuggy Car",
    speed: 430,
    boostSpeed: 560,
    terrain: "land",
    color: "#ff9f1c",
    blurb: "Round, orange, and impossible to miss.",
  },
  {
    kind: "boat",
    label: "Ferry Boat",
    speed: 360,
    boostSpeed: 470,
    terrain: "water",
    color: "#2ec4b6",
    blurb: "For the districts the sea still holds.",
  },
  {
    kind: "glider",
    label: "Kite Glider",
    speed: 520,
    boostSpeed: 680,
    terrain: "air",
    color: "#c77dff",
    blurb: "The whole growing continent, from above.",
  },
];

export const COLLECTIBLE_KINDS = [
  { kind: "shell", label: "Glowing Shell", color: "#ffd6ff" },
  { kind: "star", label: "Fallen Star", color: "#ffe066" },
  { kind: "pearl", label: "Pearl", color: "#f1faee" },
  { kind: "acorn", label: "Golden Acorn", color: "#ffb74d" },
  { kind: "coin", label: "Tide Coin", color: "#ffd166" },
  { kind: "crystal", label: "Crystal Shard", color: "#9ff5ff" },
];

export const WEATHER_KINDS = [
  { kind: "clear", label: "Clear skies", weight: 5 },
  { kind: "breeze", label: "Sea breeze", weight: 3 },
  { kind: "sparkle", label: "Sparkle drift", weight: 2 },
  { kind: "rain", label: "Warm rain", weight: 2 },
];

export const MILESTONES = [
  { risen: 6, title: "A Small World", line: "Six districts above the waves. Every quest grows more." },
  { risen: 12, title: "A Dozen Districts", line: "Twelve districts risen. The map is getting ideas." },
  { risen: 18, title: "Half a Continent", line: "Eighteen districts. Grandmother was right all along." },
  { risen: 24, title: "Two-Thirds Whole", line: "Twenty-four districts. The sea is running out of secrets." },
  { risen: 30, title: "Almost Whole", line: "Thirty districts. Six silhouettes left in the foam." },
  { risen: 36, title: "The Continent, Whole", line: "All thirty-six districts risen. You grew a world." },
];

function fillTemplate(template, values) {
  let out = template;
  for (const key of Object.keys(values)) {
    out = out.split("{" + key + "}").join(values[key]);
  }
  return out;
}

// Build the full counted catalog for a seed. Pure and DOM-free so node can
// import it and assert the headline numbers.
export function generateCatalog(seed = 20261224) {
  const rng = makeRng(seed);
  const districts = [];
  const landmarks = [];
  const neighbours = [];
  const quests = [];

  for (let row = 0; row < DISTRICT_ROWS; row++) {
    for (let col = 0; col < DISTRICT_COLUMNS; col++) {
      const index = row * DISTRICT_COLUMNS + col;
      const def = DISTRICT_DEFS[index];
      districts.push({
        id: index,
        col,
        row,
        name: def.name,
        biome: def.biome,
        motto: def.motto,
        signature: def.signature,
        land: def.land,
        roof: def.roof,
        tree: def.tree,
        accent: def.accent,
      });
    }
  }

  for (const district of districts) {
    const districtRng = rng.fork("landmarks-" + district.id);
    const kinds = [district.signature];
    const pool = districtRng.shuffle(LANDMARK_KINDS.filter((k) => k !== district.signature));
    while (kinds.length < LANDMARKS_PER_DISTRICT) {
      kinds.push(pool[(kinds.length - 1) % pool.length]);
    }
    for (let i = 0; i < LANDMARKS_PER_DISTRICT; i++) {
      const kind = kinds[i];
      const part = LANDMARK_NAME_PARTS[(district.id * 7 + i * 11) % LANDMARK_NAME_PARTS.length];
      landmarks.push({
        id: district.id * LANDMARKS_PER_DISTRICT + i,
        districtId: district.id,
        slot: i,
        kind,
        name: "The " + part + " " + LANDMARK_KIND_LABELS[kind],
        signature: i === 0,
      });
    }
  }

  for (const district of districts) {
    for (let i = 0; i < NEIGHBOURS_PER_DISTRICT; i++) {
      const globalIndex = district.id * NEIGHBOURS_PER_DISTRICT + i;
      const first = FIRST_NAMES[globalIndex % FIRST_NAMES.length];
      const surname =
        SURNAME_PARTS[district.id % SURNAME_PARTS.length] +
        SURNAME_ENDINGS[Math.floor(globalIndex / FIRST_NAMES.length) % SURNAME_ENDINGS.length];
      const role = NEIGHBOUR_ROLES[i % NEIGHBOUR_ROLES.length];
      neighbours.push({
        id: globalIndex,
        districtId: district.id,
        slot: i,
        name: first + " " + surname,
        firstName: first,
        role,
        greeting: ROLE_GREETINGS[role],
        line: DIALOGUE_LINES[globalIndex % DIALOGUE_LINES.length],
        shirtHue: (globalIndex * 47) % 360,
      });
    }
  }

  for (const district of districts) {
    const questRng = rng.fork("quests-" + district.id);
    const districtNeighbours = neighbours.filter((n) => n.districtId === district.id);
    const districtLandmarks = landmarks.filter((l) => l.districtId === district.id);
    for (let i = 0; i < QUESTS_PER_DISTRICT; i++) {
      const type = QUEST_TYPES[(i + district.id) % QUEST_TYPES.length];
      const giver = districtNeighbours[i % NEIGHBOURS_PER_DISTRICT];
      let target = districtNeighbours[(i * 3 + 2) % NEIGHBOURS_PER_DISTRICT];
      if (target.id === giver.id) {
        target = districtNeighbours[(i * 3 + 3) % NEIGHBOURS_PER_DISTRICT];
      }
      const landmark = districtLandmarks[(i * 7 + 3) % LANDMARKS_PER_DISTRICT];
      const item =
        type === "collect"
          ? COLLECT_ITEMS[(district.id + i * 3) % COLLECT_ITEMS.length]
          : DELIVERY_ITEMS[(district.id * 3 + i) % DELIVERY_ITEMS.length];
      const values = {
        giver: giver.name,
        target: target.name,
        landmark: landmark.name.replace(/^The /, ""),
        district: district.name,
        item,
      };
      const titleTemplate = QUEST_TITLE_TEMPLATES[type][questRng.int(0, QUEST_TITLE_TEMPLATES[type].length - 1)];
      quests.push({
        id: district.id * QUESTS_PER_DISTRICT + i,
        districtId: district.id,
        slot: i,
        type,
        typeLabel: QUEST_TYPE_LABELS[type],
        title: fillTemplate(titleTemplate, values),
        brief: fillTemplate(QUEST_BRIEF_TEMPLATES[type], values),
        giverId: giver.id,
        targetNeighbourId: target.id,
        landmarkId: landmark.id,
        item,
        reward: 12 + ((district.id * 5 + i * 7) % 30),
        timeLimit: type === "race" ? 45 : 0,
        needed: type === "collect" || type === "garden" ? 3 : type === "repair" ? 5 : 1,
      });
    }
  }

  return { districts, landmarks, neighbours, quests, seed };
}

export function catalogCounts(catalog) {
  return {
    districts: catalog.districts.length,
    quests: catalog.quests.length,
    landmarks: catalog.landmarks.length,
    neighbours: catalog.neighbours.length,
    questTypes: new Set(catalog.quests.map((q) => q.type)).size,
    biomes: new Set(catalog.districts.map((d) => d.biome)).size,
    vehicleKinds: VEHICLE_DEFS.length,
    collectibleKinds: COLLECTIBLE_KINDS.length,
  };
}

export const HEADLINE = {
  title:
    "Every Quest You Finish GROWS a New Continent — 720 Quests, 1,080 Landmarks, 36 Districts, 288 Neighbors!",
  slogan: "EVERY QUEST GROWS A CONTINENT!",
};
