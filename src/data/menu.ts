export type MenuItem = {
  id: string;
  name: string;
  price: number;
  desc?: string;
  /** A bundled image (the result of `require(...)`). */
  image?: number;
  veg?: boolean;
  popular?: boolean;
  /** The id of this dish's combo (gyro + half chips + soft drink), suggested on the dish page. */
  combo?: string;
};

export type MenuCategory = {
  id: string;
  title: string;
  /** A short line under the section heading. */
  desc?: string;
  icon: string; // Ionicons name
  items: MenuItem[];
};

/** Photos from souvlucky.co.za. Like the website, dishes from one family share a photo. */
const img = {
  chips: require("@assets/images/menu/chips.jpg"),
  zucchini: require("@assets/images/menu/zucchini-fries.jpg"),
  zucchiniFeta: require("@assets/images/menu/zucchini-fries-feta.jpg"),
  falafel: require("@assets/images/menu/falafel.jpg"),
  halloumi: require("@assets/images/menu/halloumi.jpg"),
  spanakopita: require("@assets/images/menu/spanakopita.jpg"),
  tiropita: require("@assets/images/menu/tiropita.jpg"),
  pita: require("@assets/images/menu/pita-bread.jpg"),
  tzatziki: require("@assets/images/menu/tzatziki.jpg"),
  hummus: require("@assets/images/menu/hummus.jpg"),
  dip: require("@assets/images/menu/dip.jpg"),
  gyro: require("@assets/images/menu/gyro.jpg"),
  chickenGyro: require("@assets/images/menu/chicken-gyro.jpg"),
  calamariGyro: require("@assets/images/menu/calamari-gyro.jpg"),
  halloumiGyro: require("@assets/images/menu/halloumi-gyro.jpg"),
  falafelGyro: require("@assets/images/menu/falafel-gyro.jpg"),
  combo: require("@assets/images/menu/gyro-combo.jpg"),
  meal: require("@assets/images/menu/souvlaki-meal.jpg"),
  chickenMeal: require("@assets/images/menu/chicken-souvlaki-meal.jpg"),
  stick: require("@assets/images/menu/souvlaki-stick.jpg"),
  chickenStick: require("@assets/images/menu/chicken-stick.jpg"),
  calamari: require("@assets/images/menu/calamari.jpg"),
  gyroPlatter: require("@assets/images/menu/gyro-platter.jpg"),
  meatPlatter: require("@assets/images/menu/meat-platter.jpg"),
  pescPlatter: require("@assets/images/menu/pescetarian-platter.jpg"),
  greekSalad: require("@assets/images/menu/greek-salad.jpg"),
  halloumiSalad: require("@assets/images/menu/halloumi-salad.jpg"),
  chickenStrips: require("@assets/images/menu/chicken-strips.jpg"),
};

const PITA_FILLING = "Tomato, onion and tzatziki wrapped in a warm pita";
const COMBO = "Served with half a portion of chips and a soft drink";
const MEAL = "2 sticks, pita or salad and tzatziki";
const STICK = "One marinated, grilled skewer";
const WITH_SIDE = "Served with chips or salad";
const PLAIN = "Just the calamari, no chips or salad";

/** Prices and dishes follow the Parkmore menu on souvlucky.co.za. */
export const MENU: MenuCategory[] = [
  {
    id: "meze",
    title: "Meze & Dips",
    desc: "Small plates for sharing, or on the side.",
    icon: "leaf-outline",
    items: [
      { id: "chips-medium", name: "Chips (Medium)", price: 47, desc: "Golden, crispy chips", image: img.chips, veg: true },
      { id: "zucchini-fries", name: "Zucchini Fries", price: 65, desc: "Crispy crumbed zucchini strips", image: img.zucchini, veg: true },
      { id: "zucchini-fries-feta", name: "Zucchini Fries with Feta", price: 79, desc: "Sprinkled with authentic Greek feta", image: img.zucchiniFeta, veg: true, popular: true },
      { id: "falafel-5", name: "Falafel (5 Pieces)", price: 89, desc: "Golden, crispy falafel", image: img.falafel, veg: true },
      { id: "halloumi-4", name: "Halloumi (4 Pieces)", price: 95, desc: "Golden halloumi fingers", image: img.halloumi, veg: true, popular: true },
      { id: "spanakopita", name: "Spanakopita (2 Pieces)", price: 55, desc: "Spinach and feta in crisp filo", image: img.spanakopita, veg: true },
      { id: "tiropita", name: "Tiropita (2 Pieces)", price: 55, desc: "Feta cheese pie in crisp filo", image: img.tiropita, veg: true },
      { id: "pita-bread", name: "Pita Bread", price: 20, desc: "Fresh and warm", image: img.pita, veg: true },
      { id: "tzatziki", name: "Tzatziki", price: 45, desc: "Yoghurt, cucumber and garlic", image: img.tzatziki, veg: true },
      { id: "hummus", name: "Hummus", price: 45, desc: "Creamy chickpea dip", image: img.hummus, veg: true },
      { id: "tarama", name: "Tarama (Fish Roe)", price: 45, desc: "Creamy fish roe dip", image: img.dip },
      { id: "tirokafteri", name: "Tirokafteri (Chilli Feta)", price: 45, desc: "Spicy feta dip", image: img.dip, veg: true },
    ],
  },
  {
    id: "gyros",
    title: "Gyros",
    desc: "Our most popular dish: a Greek-style wrap with your choice of filling.",
    icon: "flame-outline",
    items: [
      { id: "lamb-gyro", name: "Lamb Gyro", price: 122, desc: PITA_FILLING, image: img.gyro, popular: true, combo: "lamb-combo" },
      { id: "beef-gyro", name: "Beef Gyro", price: 116, desc: PITA_FILLING, image: img.gyro, combo: "beef-combo" },
      { id: "chicken-gyro", name: "Chicken Gyro", price: 105, desc: PITA_FILLING, image: img.chickenGyro, popular: true, combo: "chicken-combo" },
      { id: "pork-gyro", name: "Pork Gyro", price: 105, desc: PITA_FILLING, image: img.gyro, combo: "pork-combo" },
      { id: "calamari-gyro", name: "Calamari Gyro", price: 126, desc: PITA_FILLING, image: img.calamariGyro, combo: "calamari-combo" },
      { id: "halloumi-gyro", name: "Halloumi Gyro", price: 105, desc: PITA_FILLING, image: img.halloumiGyro, veg: true, combo: "halloumi-combo" },
      { id: "falafel-gyro", name: "Falafel Gyro", price: 99, desc: PITA_FILLING, image: img.falafelGyro, veg: true, combo: "falafel-combo" },
      { id: "extra-halloumi", name: "Add Extra Halloumi", price: 45, desc: "Add to any gyro", image: img.halloumi, veg: true },
    ],
  },
  {
    id: "combos",
    title: "Combos",
    desc: "Make any gyro a meal, with a soft drink of your choice.",
    icon: "fast-food-outline",
    items: [
      { id: "lamb-combo", name: "Lamb Gyro Combo", price: 175, desc: COMBO, image: img.combo, popular: true },
      { id: "beef-combo", name: "Beef Gyro Combo", price: 170, desc: COMBO, image: img.combo },
      { id: "chicken-combo", name: "Chicken Gyro Combo", price: 160, desc: COMBO, image: img.combo },
      { id: "pork-combo", name: "Pork Gyro Combo", price: 160, desc: COMBO, image: img.combo },
      { id: "calamari-combo", name: "Calamari Gyro Combo", price: 175, desc: COMBO, image: img.combo },
      { id: "halloumi-combo", name: "Halloumi Gyro Combo", price: 145, desc: COMBO, image: img.combo, veg: true },
      { id: "falafel-combo", name: "Falafel Gyro Combo", price: 140, desc: COMBO, image: img.combo, veg: true },
    ],
  },
  {
    id: "souvlaki",
    title: "Souvlaki Meals",
    desc: "Marinated meat or chicken, grilled on a skewer.",
    icon: "restaurant-outline",
    items: [
      { id: "lamb-souvlaki-meal", name: "Lamb Souvlaki Meal", price: 182, desc: MEAL, image: img.meal },
      { id: "beef-souvlaki-meal", name: "Beef Souvlaki Meal", price: 199, desc: MEAL, image: img.meal, popular: true },
      { id: "chicken-souvlaki-meal", name: "Chicken Souvlaki Meal", price: 120, desc: MEAL, image: img.chickenMeal },
      { id: "pork-souvlaki-meal", name: "Pork Souvlaki Meal", price: 120, desc: MEAL, image: img.meal },
    ],
  },
  {
    id: "sticks",
    title: "Sticks",
    desc: "Build your own, one stick at a time. Add a dip or pita from Meze & Dips.",
    icon: "remove-outline",
    items: [
      { id: "lamb-stick", name: "Lamb Stick (Single)", price: 74, desc: STICK, image: img.stick },
      { id: "beef-stick", name: "Beef Stick (Single)", price: 83, desc: STICK, image: img.stick },
      { id: "chicken-stick", name: "Chicken Stick (Single)", price: 45, desc: STICK, image: img.chickenStick },
      { id: "pork-stick", name: "Pork Stick (Single)", price: 45, desc: STICK, image: img.stick },
    ],
  },
  {
    id: "calamari",
    title: "Calamari",
    desc: "Known in Greek as kalamarakia tiganita: little fried squid.",
    icon: "water-outline",
    items: [
      { id: "calamari-tubes-chips", name: "Calamari Tubes", price: 183, desc: WITH_SIDE, image: img.calamari },
      { id: "calamari-tubes-plain", name: "Calamari Tubes, Plain", price: 152, desc: PLAIN, image: img.calamari },
      { id: "calamari-heads-chips", name: "Calamari Heads", price: 183, desc: WITH_SIDE, image: img.calamari },
      { id: "calamari-heads-plain", name: "Calamari Heads, Plain", price: 152, desc: PLAIN, image: img.calamari },
      { id: "calamari-tubes-heads", name: "Calamari Tubes & Heads", price: 183, desc: WITH_SIDE, image: img.calamari },
    ],
  },
  {
    id: "platters",
    title: "Platters",
    desc: "Our famous platters serve 2 or more. Great for house or office parties.",
    icon: "people-outline",
    items: [
      { id: "gyro-platter", name: "Gyro Platter", price: 390, desc: "2 mini lamb gyros, 2 mini chicken gyros, halloumi, chips and a side salad", image: img.gyroPlatter, popular: true },
      { id: "meat-platter", name: "Meat Platter", price: 475, desc: "Lamb strips, halloumi, 4 mini pork or chicken souvlaki sticks, chicken strips, chips, pita and 2 dips", image: img.meatPlatter, popular: true },
      { id: "pescetarian-platter", name: "Pescetarian Platter", price: 485, desc: "Calamari tubes and heads, Greek salad, falafel, 2 pitas and 2 dips", image: img.pescPlatter },
    ],
  },
  {
    id: "salads",
    title: "Salads",
    desc: "Every salad starts with our traditional Greek salad.",
    icon: "nutrition-outline",
    items: [
      { id: "greek-salad", name: "Traditional Greek Salad", price: 105, desc: "Tomato, cucumber, red onion, olives and feta", image: img.greekSalad, veg: true },
      { id: "chicken-salad", name: "Chicken Salad", price: 115, desc: "Our Greek salad topped with chicken" },
      { id: "halloumi-salad", name: "Halloumi Salad", price: 115, desc: "Our Greek salad topped with golden halloumi", image: img.halloumiSalad, veg: true },
      { id: "calamari-salad", name: "Calamari Salad", price: 132, desc: "Our Greek salad topped with calamari" },
      { id: "side-greek-salad", name: "Side Greek Salad", price: 74, desc: "A smaller Greek salad for the side", image: img.greekSalad, veg: true },
    ],
  },
  {
    id: "kiddies",
    title: "Kiddies",
    desc: "Served with sweet chilli or tomato sauce.",
    icon: "happy-outline",
    items: [
      { id: "chicken-strips-chips", name: "Chicken Strips & Chips", price: 110, desc: "Tender chicken strips in our signature batter, fried golden", image: img.chickenStrips },
      { id: "chicken-strips", name: "Chicken Strips Only", price: 80, desc: "Tender chicken strips in our signature batter, fried golden" },
    ],
  },
  {
    id: "desserts",
    title: "Desserts",
    desc: "Authentic Greek desserts: flaky filo, rich nuts and sweet syrups.",
    icon: "ice-cream-outline",
    items: [
      { id: "baklava", name: "Baklava", price: 61, desc: "Filo, walnuts and honey syrup", veg: true },
      { id: "kourambethes", name: "Kourambethes", price: 58, desc: "Butter almond shortbread", veg: true },
      { id: "yoghurt-honey", name: "Greek Yoghurt, Honey & Nuts", price: 95, desc: "Thick Greek yoghurt with honey and nuts", veg: true },
    ],
  },
];

/** Sides suggested on the dish page ("Goes well with"), by category. */
const PAIRINGS: Record<string, string[]> = {
  meze: ["pita-bread", "tzatziki", "hummus"],
  gyros: ["chips-medium", "zucchini-fries-feta", "extra-halloumi"],
  combos: ["zucchini-fries-feta", "halloumi-4", "tzatziki"],
  souvlaki: ["pita-bread", "tzatziki", "chips-medium"],
  sticks: ["pita-bread", "tzatziki", "side-greek-salad"],
  calamari: ["tzatziki", "side-greek-salad", "pita-bread"],
  platters: ["zucchini-fries-feta", "spanakopita", "baklava"],
  salads: ["pita-bread", "hummus", "halloumi-4"],
  kiddies: ["chips-medium", "pita-bread"],
};

const byId = new Map(MENU.flatMap((c) => c.items.map((i) => [i.id, { ...i, category: c.title, categoryId: c.id }] as const)));

export const getMenuItem = (id: string) => byId.get(id);
export const goesWellWith = (id: string) => {
  const item = byId.get(id);
  return (item ? PAIRINGS[item.categoryId] ?? [] : []).filter((p) => p !== id).flatMap((p) => byId.get(p) ?? []);
};
/** The other dishes in the same category ("More from Gyros" on the dish page). */
export const moreFrom = (id: string) => {
  const item = byId.get(id);
  return MENU.find((c) => c.id === item?.categoryId)?.items.filter((i) => i.id !== id) ?? [];
};
export const POPULAR = MENU.flatMap((c) => c.items).filter((i) => i.popular);
export const formatPrice = (rand: number) => `R ${rand.toFixed(2)}`;
