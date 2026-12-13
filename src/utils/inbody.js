// منطق حسابات تحليل الجسم والخطة الغذائية لصفحة /inbody
// كل الدوال هنا نقية (بدون React) عشان تتختبر لوحدها.

export const ACTIVITY_LEVELS = [
  { id: "sedentary", label: "قليل الحركة (شغل مكتبي بدون تمرين)", short: "قليل الحركة", factor: 1.2 },
  { id: "light", label: "نشاط خفيف (تمرين ١-٣ أيام في الأسبوع)", short: "نشاط خفيف", factor: 1.375 },
  { id: "moderate", label: "نشاط متوسط (تمرين ٣-٥ أيام)", short: "نشاط متوسط", factor: 1.55 },
  { id: "high", label: "نشاط عالي (تمرين ٦-٧ أيام)", short: "نشاط عالي", factor: 1.725 },
  { id: "athlete", label: "رياضي / مجهود بدني شاق يوميًا", short: "رياضي", factor: 1.9 },
];

export const GOALS = [
  { id: "cut", label: "تخسيس", note: "نقص تدريجي في الدهون مع الحفاظ على العضل" },
  { id: "maintain", label: "تثبيت", note: "الحفاظ على الوزن وتحسين التركيب" },
  { id: "bulk", label: "تضخيم", note: "زيادة عضلية بزيادة سعرات بسيطة" },
];

export const activityFactor = (id) =>
  (ACTIVITY_LEVELS.find((a) => a.id === id) || ACTIVITY_LEVELS[0]).factor;

const r1 = (n) => Math.round(n * 10) / 10;

/* ------------------------------- BMI ------------------------------- */
export const bmiOf = (weightKg, heightCm) => {
  const h = heightCm / 100;
  return weightKg / (h * h);
};

export const bmiCategory = (bmi) => {
  if (bmi < 18.5) return { key: "under", label: "نقص في الوزن", color: "amber" };
  if (bmi < 25) return { key: "normal", label: "وزن طبيعي", color: "emerald" };
  if (bmi < 30) return { key: "over", label: "زيادة في الوزن", color: "amber" };
  if (bmi < 35) return { key: "obese1", label: "سمنة درجة أولى", color: "rose" };
  if (bmi < 40) return { key: "obese2", label: "سمنة درجة تانية", color: "rose" };
  return { key: "obese3", label: "سمنة مفرطة (درجة تالتة)", color: "rose" };
};

/* --------------------------- نسبة الدهون --------------------------- */
// نطاقات صحية معدّلة حسب السن (مرجع Gallagher / NIH)
const BF_RANGES = {
  male: [
    { maxAge: 39, low: 8, high: 19 },
    { maxAge: 59, low: 11, high: 22 },
    { maxAge: 200, low: 13, high: 24 },
  ],
  female: [
    { maxAge: 39, low: 21, high: 32 },
    { maxAge: 59, low: 23, high: 33 },
    { maxAge: 200, low: 24, high: 35 },
  ],
};

export const bfRangeFor = (sex, age) => {
  const rows = BF_RANGES[sex === "female" ? "female" : "male"];
  return rows.find((r) => age <= r.maxAge) || rows[rows.length - 1];
};

export const bfCategory = (sex, age, bf) => {
  const { low, high } = bfRangeFor(sex, age);
  if (bf < low) return { key: "low", label: "أقل من المعدل الصحي", color: "sky", range: { low, high } };
  if (bf <= high) return { key: "healthy", label: "داخل المعدل الصحي", color: "emerald", range: { low, high } };
  if (bf <= high + 8) return { key: "high", label: "أعلى من المعدل الصحي", color: "amber", range: { low, high } };
  return { key: "veryhigh", label: "مرتفعة جدًا", color: "rose", range: { low, high } };
};

export const visceralCategory = (level) => {
  if (level == null || Number.isNaN(level)) return null;
  if (level <= 9) return { key: "normal", label: "طبيعي", color: "emerald" };
  if (level <= 14) return { key: "high", label: "مرتفع", color: "amber" };
  return { key: "veryhigh", label: "مرتفع جدًا", color: "rose" };
};

/* ------------------------- الطاقة (BMR/TDEE) ------------------------ */
export const bmrMifflin = ({ sex, age, heightCm, weightKg }) =>
  10 * weightKg + 6.25 * heightCm - 5 * age + (sex === "female" ? -161 : 5);

export const tdeeOf = (bmr, factor) => bmr * factor;

export const targetCaloriesOf = ({ tdee, bmr, goal, sex }) => {
  const floor = Math.max(bmr * 1.05, sex === "female" ? 1200 : 1500);
  if (goal === "cut") return Math.round(Math.max(tdee - Math.min(tdee * 0.2, 500), floor));
  if (goal === "bulk") return Math.round(tdee + Math.min(tdee * 0.12, 400));
  return Math.round(tdee);
};

/* ----------------------------- الماكروز ----------------------------- */
export const PROTEIN_PER_KG = { cut: 2.0, maintain: 1.6, bulk: 1.8 };

export const macrosOf = ({ weightKg, targetKcal, goal }) => {
  const pPerKg = PROTEIN_PER_KG[goal] ?? 1.6;
  let proteinG = weightKg * pPerKg;
  // البروتين ميكونش أكتر من 40% من السعرات
  proteinG = Math.min(proteinG, (targetKcal * 0.4) / 4);
  const fatG = Math.max((targetKcal * 0.27) / 9, weightKg * 0.6);
  const carbG = Math.max((targetKcal - proteinG * 4 - fatG * 9) / 4, 0);
  return {
    proteinG: Math.round(proteinG),
    fatG: Math.round(fatG),
    carbG: Math.round(carbG),
    kcalCheck: Math.round(proteinG * 4 + carbG * 4 + fatG * 9),
  };
};

export const waterTargetOf = (weightKg, factor) => {
  // ٣٥ مل لكل كجم + بدل العرق حسب النشاط
  const base = weightKg * 35;
  const extra = factor >= 1.725 ? 700 : factor >= 1.55 ? 500 : factor >= 1.375 ? 300 : 0;
  return Math.round((base + extra) / 50) * 50;
};

/* ------------------------ الأوزان المستهدفة ------------------------ */
export const idealWeightRangeOf = (heightCm) => {
  const h = heightCm / 100;
  return { min: r1(18.5 * h * h), max: r1(24.9 * h * h) };
};

export const targetWeightByBodyFat = ({ weightKg, bodyFat, sex, age }) => {
  const { low, high } = bfRangeFor(sex, age);
  const targetBf = (low + high) / 2;
  const leanMass = weightKg * (1 - bodyFat / 100);
  const targetWeight = leanMass / (1 - targetBf / 100);
  return {
    leanMassKg: r1(leanMass),
    fatMassKg: r1(weightKg - leanMass),
    targetBf: r1(targetBf),
    targetWeight: r1(targetWeight),
    deltaKg: r1(targetWeight - weightKg),
  };
};

/* ------------------------- قاعدة الأكل المصري ------------------------- */
// القيم لكل ١٠٠ جرام (أو لكل وحدة للبيض والعيش) — تقديرات شائعة للتغذية
export const FOODS = {
  foul: { name: "فول مدمس", kcal: 110, p: 7.6, c: 19, f: 0.5 },
  egg: { name: "بيض مسلوق", unit: "بيضة", perUnitG: 50, kcal: 156, p: 12.6, c: 1.2, f: 10.6 },
  cottage: { name: "جبنة قريش", kcal: 98, p: 11, c: 3.4, f: 4.3 },
  whiteCheese: { name: "جبنة بيضاء قليلة الدسم", kcal: 180, p: 14, c: 2, f: 13 },
  yogurt: { name: "زبادي طبيعي", kcal: 60, p: 3.5, c: 4.7, f: 3.3 },
  greekYog: { name: "زبادي يوناني لايت", kcal: 59, p: 10, c: 3.6, f: 0.4 },
  milk: { name: "لبن كامل الدسم", kcal: 61, p: 3.2, c: 4.8, f: 3.3 },
  baladi: { name: "عيش بلدي", unit: "رغيف", perUnitG: 90, kcal: 265, p: 9, c: 53, f: 1.7 },
  fino: { name: "عيش فينو", unit: "قطعة", perUnitG: 60, kcal: 275, p: 8.5, c: 53, f: 2.5 },
  rice: { name: "أرز أبيض مطبوخ", kcal: 130, p: 2.7, c: 28, f: 0.3 },
  pasta: { name: "مكرونة مسلوقة", kcal: 158, p: 5.8, c: 31, f: 0.9 },
  potato: { name: "بطاطس مسلوقة", kcal: 87, p: 2, c: 20, f: 0.1 },
  sweetPotato: { name: "بطاطا حلوة مسلوقة", kcal: 90, p: 2, c: 21, f: 0.1 },
  oats: { name: "شوفان", kcal: 389, p: 16.9, c: 66, f: 6.9 },
  lentils: { name: "عدس مطبوخ", kcal: 116, p: 9, c: 20, f: 0.4 },
  beans: { name: "فاصوليا بيضاء مطبوخة", kcal: 139, p: 9.7, c: 25, f: 0.5 },
  chickpeas: { name: "حمص مسلوق", kcal: 164, p: 8.9, c: 27, f: 2.6 },
  chickenBreast: { name: "صدور فراخ مشوية", kcal: 165, p: 31, c: 0, f: 3.6 },
  chickenThigh: { name: "وراك فراخ بدون جلد", kcal: 209, p: 26, c: 0, f: 11 },
  beef: { name: "لحمة بقري هبرة مشوية", kcal: 250, p: 26, c: 0, f: 15 },
  liver: { name: "كبدة مشوية", kcal: 175, p: 26, c: 4, f: 6 },
  tilapia: { name: "سمك بلطي مشوي", kcal: 96, p: 20, c: 0, f: 1.7 },
  tuna: { name: "تونة معلبة في الماء (مصفاة)", kcal: 116, p: 26, c: 0, f: 1 },
  shrimp: { name: "جمبري مسلوق", kcal: 99, p: 24, c: 0.2, f: 0.3 },
  veg: { name: "خضار مطبوخة (بامية/كوسة)", kcal: 35, p: 2, c: 7, f: 0.2 },
  molokhia: { name: "ملوخية", kcal: 60, p: 2, c: 6, f: 3 },
  salad: { name: "سلطة خضراء", kcal: 20, p: 1, c: 4, f: 0.2 },
  oliveOil: { name: "زيت زيتون", unit: "ملعقة صغيرة", perUnitG: 4.5, kcal: 884, p: 0, c: 0, f: 100 },
  nuts: { name: "لوز", kcal: 579, p: 21, c: 22, f: 50 },
  banana: { name: "موز", unit: "حبة", perUnitG: 120, kcal: 89, p: 1.1, c: 23, f: 0.3 },
  apple: { name: "تفاح", unit: "حبة", perUnitG: 180, kcal: 52, p: 0.3, c: 14, f: 0.2 },
  orange: { name: "برتقان", unit: "حبة", perUnitG: 140, kcal: 47, p: 0.9, c: 12, f: 0.1 },
  watermelon: { name: "بطيخ", kcal: 30, p: 0.6, c: 8, f: 0.2 },
  straw: { name: "فراولة", kcal: 32, p: 0.7, c: 7.7, f: 0.3 },
  termis: { name: "ترمس مسلوق", kcal: 119, p: 16, c: 10, f: 3 },
};

/* --------------------------- بناء الخطة --------------------------- */
const MEALS = [
  { key: "breakfast", label: "الفطار", share: 0.25 },
  { key: "snack1", label: "سناك الصبح", share: 0.1 },
  { key: "lunch", label: "الغدا", share: 0.3 },
  { key: "snack2", label: "سناك العصر", share: 0.1 },
  { key: "dinner", label: "العشا", share: 0.25 },
];

// ٧ أيام بأكل مصري متاح. كل وجبة: بروتين + نشويات (بتتظبط على السعرات) + خضار أو فاكهة.
const WEEK = [
  { day: "السبت", meals: {
    breakfast: { protein: "egg", veg: ["salad", 150], starch: "baladi" },
    snack1: { protein: "yogurt", fruit: "banana", fat: "nuts" },
    lunch: { protein: "chickenBreast", veg: ["molokhia", 200], starch: "rice" },
    snack2: { protein: "greekYog", fruit: "apple", fat: "nuts" },
    dinner: { protein: "tilapia", veg: ["salad", 150], starch: "potato" } } },
  { day: "الأحد", meals: {
    breakfast: { protein: "cottage", veg: ["salad", 150], starch: "baladi" },
    snack1: { protein: "milk", fruit: "orange" },
    lunch: { protein: "liver", veg: ["salad", 150], starch: "pasta" },
    snack2: { protein: "yogurt", fruit: "banana", fat: "nuts" },
    dinner: { protein: "lentils", veg: ["salad", 150], starch: "baladi" } } },
  { day: "الاثنين", meals: {
    breakfast: { protein: "egg", veg: ["salad", 150], starch: "fino" },
    snack1: { protein: "yogurt", fruit: "apple", fat: "nuts" },
    lunch: { protein: "beef", veg: ["veg", 200], starch: "potato" },
    snack2: { protein: "nuts", fruit: "orange" },
    dinner: { protein: "tuna", veg: ["salad", 150], starch: "baladi" } } },
  { day: "الثلاثاء", meals: {
    breakfast: { protein: "greekYog", starch: "oats", fruit: "banana", fat: "nuts" },
    snack1: { protein: "cottage", fruit: "watermelon" },
    lunch: { protein: "chickenThigh", veg: ["veg", 200], starch: "rice" },
    snack2: { protein: "yogurt", fruit: "apple" },
    dinner: { protein: "beans", veg: ["salad", 150], starch: "baladi" } } },
  { day: "الأربعاء", meals: {
    breakfast: { protein: "foul", veg: ["salad", 150], starch: "baladi" },
    snack1: { protein: "yogurt", fruit: "orange" },
    lunch: { protein: "tilapia", veg: ["salad", 150], starch: "rice" },
    snack2: { protein: "termis", fruit: "apple", fat: "nuts" },
    dinner: { protein: "chickenBreast", veg: ["salad", 150], starch: "sweetPotato" } } },
  { day: "الخميس", meals: {
    breakfast: { protein: "greekYog", starch: "oats", fruit: "banana" },
    snack1: { protein: "egg", fruit: "apple" },
    lunch: { protein: "beef", veg: ["veg", 200], starch: "pasta" },
    snack2: { protein: "milk", fruit: "banana" },
    dinner: { protein: "shrimp", veg: ["salad", 150], starch: "potato" } } },
  { day: "الجمعة", meals: {
    breakfast: { protein: "foul", veg: ["salad", 150], starch: "baladi" },
    snack1: { protein: "yogurt", fruit: "watermelon" },
    lunch: { protein: "chickenBreast", veg: ["molokhia", 200], starch: "rice" },
    snack2: { protein: "nuts", fruit: "orange" },
    dinner: { protein: "lentils", veg: ["salad", 150], starch: "baladi" } } },
];

// حدود الكميات عشان الأرقام تفضل واقعية
const LIMITS = {
  egg: [1, 4], foul: [80, 160], cottage: [60, 260], whiteCheese: [20, 60], yogurt: [100, 320],
  greekYog: [80, 320], milk: [150, 400], nuts: [10, 60], termis: [40, 130], oats: [30, 110],
  chickenBreast: [80, 260], chickenThigh: [80, 240], beef: [80, 240], liver: [80, 220],
  tilapia: [100, 300], tuna: [80, 200], shrimp: [100, 240], lentils: [90, 200], beans: [90, 200],
};

const macroOf = (food, grams) => ({
  kcal: (food.kcal * grams) / 100,
  p: (food.p * grams) / 100,
  c: (food.c * grams) / 100,
  f: (food.f * grams) / 100,
});

const step = (v, s) => Math.max(s, Math.round(v / s) * s);

const makeItem = (foodId, grams, unitCount) => {
  const food = FOODS[foodId];
  return {
    foodId, name: food.name, grams: Math.round(grams),
    units: food.unit ? (unitCount ?? Math.round((grams / food.perUnitG) * 2) / 2) : null,
    unit: food.unit || "جم",
    ...macroOf(food, grams),
  };
};

// كمية البروتين تتظبط على هدف الوجبة في حدود معقولة
const proteinPortion = (foodId, targetGrams) => {
  const food = FOODS[foodId];
  if (!food) return null;
  const [lo, hi] = LIMITS[foodId] || [50, 300];
  let grams = food.p > 0 ? (targetGrams / food.p) * 100 : lo;
  if (food.unit) {
    let units = Math.min(hi, Math.max(lo, Math.round(grams / food.perUnitG)));
    return makeItem(foodId, units * food.perUnitG, units);
  }
  grams = Math.min(hi, Math.max(lo, step(grams, 10)));
  return makeItem(foodId, grams);
};

const sumMacros = (items) =>
  items.filter(Boolean).reduce(
    (a, i) => ({ kcal: a.kcal + i.kcal, p: a.p + i.p, c: a.c + i.c, f: a.f + i.f }),
    { kcal: 0, p: 0, c: 0, f: 0 }
  );

/**
 * يبني خطة ٧ أيام. البروتين بيتظبط على هدف كل وجبة، والنشويات بتتظبط
 * على السعرات المتبقية، فإجمالي اليوم بيقرب جدًا من السعرات المستهدفة.
 */
export const buildWeekPlan = ({ targetKcal, proteinG, carbG, fatG }) => {
  const target = { kcal: targetKcal, p: proteinG, c: carbG, f: fatG };
  return WEEK.map((day) => {
    const meals = MEALS.map((meal) => {
      const spec = day.meals[meal.key] || {};
      const items = [];
      const pItem = spec.protein ? proteinPortion(spec.protein, target.p * meal.share) : null;
      if (pItem) items.push(pItem);
      if (spec.veg) items.push(makeItem(spec.veg[0], spec.veg[1]));
      if (spec.fruit) {
        const f = FOODS[spec.fruit];
        if (f.perUnitG) items.push(makeItem(spec.fruit, f.perUnitG, 1));
        else items.push(makeItem(spec.fruit, 200));
      }
      const partial = sumMacros(items);
      // الدهون: نكمل هدف الدهون في الوجبة بزيت أو مكسرات
      const fatLeft = target.f * meal.share - partial.f;
      if (spec.fat && fatLeft > 2) {
        const f = FOODS[spec.fat];
        const [lo, hi] = LIMITS[spec.fat] || [10, 60];
        const grams = Math.min(hi, Math.max(lo, step((fatLeft / f.f) * 100, 5)));
        items.push(makeItem(spec.fat, grams));
      } else if (!spec.fruit && fatLeft > 3) {
        items.push(makeItem("oliveOil", Math.min(15, step((fatLeft / 100) * 100, 5))));
      }
      // النشويات: بتاخد السعرات المتبقية في الوجبة
      const kcalLeft = target.kcal * meal.share - sumMacros(items).kcal;
      if (spec.starch && kcalLeft > 70) {
        const food = FOODS[spec.starch];
        let grams = (kcalLeft / food.kcal) * 100;
        if (food.unit) {
          const units = Math.min(3, Math.max(0.5, Math.round(grams / food.perUnitG * 2) / 2));
          items.push(makeItem(spec.starch, units * food.perUnitG, units));
        } else {
          grams = Math.min(420, Math.max(40, step(grams, 10)));
          items.push(makeItem(spec.starch, grams));
        }
      } else if (!spec.starch && kcalLeft > 90) {
        const nuts = FOODS.nuts;
        items.push(makeItem("nuts", Math.min(50, Math.max(15, step((kcalLeft / nuts.kcal) * 100, 5)))));
      }
      return { key: meal.key, label: meal.label, items, totals: sumMacros(items) };
    });
    // تصحيح أخير: نظبط أكبر طبق نشويات لحد ما إجمالي اليوم يقرب من الهدف
    for (let pass = 0; pass < 4; pass++) {
      const totals = sumMacros(meals.map((m) => m.totals));
      const diff = target.kcal - totals.kcal;
      if (Math.abs(diff) < 45) break;
      const order = ["lunch", "dinner", "breakfast", "snack1", "snack2"];
      let done = false;
      for (const key of order) {
        const meal = meals.find((m) => m.key === key);
        const item = meal && meal.items.find((i) => ["rice", "pasta", "potato", "sweetPotato", "baladi", "fino", "oats"].includes(i.foodId));
        if (!item) continue;
        const food = FOODS[item.foodId];
        let grams = item.grams + diff / (food.kcal / 100);
        if (food.unit) {
          const units = Math.min(3, Math.max(0.5, Math.round((grams / food.perUnitG) * 2) / 2));
          grams = units * food.perUnitG;
          if (Math.abs(units * food.perUnitG - item.grams) < 1) continue;
          Object.assign(item, makeItem(item.foodId, grams, units));
        } else {
          grams = Math.min(600, Math.max(60, step(grams, 10)));
          if (Math.abs(grams - item.grams) < 1) continue;
          Object.assign(item, makeItem(item.foodId, grams));
        }
        meal.totals = sumMacros(meal.items);
        done = true;
        break;
      }
      if (!done && diff < 0) {
        for (const meal of meals) {
          const item = meal.items.find((i) => ["oliveOil", "nuts"].includes(i.foodId));
          if (!item) continue;
          const food = FOODS[item.foodId];
          let grams = item.grams + diff / (food.kcal / 100);
          grams = Math.max(0, Math.min(item.grams, step(grams, 5)));
          if (grams <= 0) { meal.items = meal.items.filter((i) => i !== item); }
          else Object.assign(item, makeItem(item.foodId, grams));
          meal.totals = sumMacros(meal.items);
          done = true;
          break;
        }
      }
      if (!done) break;
    }
    return { day: day.day, meals, totals: sumMacros(meals.map((m) => m.totals)) };
  });
};

/* --------------------- توصيات المكمّلات (بيانات) --------------------- */
// كل توصية مرتبطة بمنتج حقيقي من كتالوج المتجر: البحث الحي، ولو فشل نرجع لمعرّفات متأكدين منها
export const SUPPLEMENTS = [
  {
    id: "protein",
    title: "بروتين واي",
    benefit: "بيسهّل الوصول لهدف البروتين اليومي لما الأكل لوحده ميكفيش، خصوصًا في التخسيس والتضخيم.",
    caution: "مش بديل عن البروتين من الأكل. لو عندك مشكلة في الكلى استشير الطبيب قبل أي مكمل بروتين.",
    searches: ["بروتين", "whey"],
    fallbackIds: ["b31009c7-1e4b-48cf-952b-5fe0696379fc", "0bd4b5eb-9828-4fa9-a940-db994353e5f4"],
    exclude: ["كيدز", "kids", "kid", "children", "junior", "أطفال", "اطفال", "رضع", "baby"],
    show: ({ goal }) => goal !== "maintain",
  },
  {
    id: "vitaminD",
    title: "فيتامين د",
    benefit: "مهم لصحة العظام والمناعة، ونقصه شائع جدًا في مصر بسبب قلة التعرض للشمس.",
    caution: "الجرعة بتتحدد على حسب نتيجة التحليل. اعمل تحليل ٢٥-هيدروكسي فيتامين د واسأل الصيدلي أو الطبيب.",
    searches: ["vitamin d3", "فيتامين د3"],
    fallbackIds: ["7e5bb66d-dcd1-4d17-8ddb-8fbd85a89136", "5298f2e8-abda-4d70-b338-3930d6bd2c9d"],
    exclude: ["كيدز", "kids", "kid", "children", "junior", "أطفال", "اطفال", "رضع", "baby", "أمبول", "امبول", "ampoule", "injection", "حقن", "200000", "200,000", "500000", "نقط", "drops"],
    show: () => true,
  },
  {
    id: "omega3",
    title: "أوميجا ٣ (زيت السمك)",
    benefit: "دهون أساسية مفيدة لصحة القلب والمفاصل، ومفيدة لو أكل السمك عندك قليل.",
    caution: "لو بتاخد مضاد تخثر أو عندك عملية قريبة، راجع الطبيب قبل الاستخدام.",
    searches: ["fish oil", "اوميجا 3"],
    fallbackIds: ["e3b3eabe-9f1e-4f62-af0c-e85458c1fbad", "33c64f3e-123e-4413-9ec7-f2dd4563de38", "20d7fd40-4d5e-4ad4-8267-005b363caa9e"],
    exclude: ["كيدز", "kids", "kid", "children", "junior", "أطفال", "اطفال", "رضع", "baby", "سيروم", "serum", "كريم", "cream", "ماسك", "mask", "شامبو", "جل", "gel", "مساج", "massage"],
    show: () => true,
  },
  {
    id: "magnesium",
    title: "ماغنيسيوم",
    benefit: "بيساعد على استرخاء العضلات وجودة النوم، وبيقلل التقلصات مع التمرين.",
    caution: "ممكن يعمل لين في المعدة بجرعات عالية. مرضى الكلى يرجعوا للطبيب.",
    searches: ["magnesium", "ماغنيسيوم"],
    fallbackIds: ["f4e0e496-7774-40f1-b110-842eace9b2f8"],
    exclude: ["كيدز", "kids", "children", "أطفال", "اطفال", "كريم", "cream", "رول", "roll", "مساج", "massage", "سبراي", "spray", "معل", "susp", "لبوس", "suppos"],
    show: ({ activity, goal }) => goal === "cut" || ["moderate", "high", "athlete"].includes(activity),
  },
  {
    id: "iron",
    title: "حديد",
    benefit: "مهم لو فيه أنيميا أو نقص حديد مؤكد بالتحليل، وبيأثر على الطاقة والأداء في التمرين.",
    caution: "مينفعش تاخده من غير تحليل، والزيادة منه مضرة. للحامل أو مريض الكلى: الطبيب الأول.",
    searches: ["حديد", "iron"],
    fallbackIds: ["876b25ff-cfc7-4072-a6bd-8780b81e4406"],
    exclude: ["كيدز", "kids", "kid", "children", "أطفال", "اطفال", "رضع", "baby", "شراب", "syrup", "نقط", "drops", "معل", "susp", "أمبول", "امبول", "ampoule"],
    show: ({ sex, bmi, goal }) => sex === "female" && (bmi < 20 || goal === "cut"),
  },
  {
    id: "creatine",
    title: "كرياتين مونوهيدرات",
    benefit: "من أكتر المكملات اللي عليها دليل علمي في تحسين الأداء والقوة مع تمرين المقاومة.",
    caution: "بيزود وزن الماء داخل العضل. لو عندك مشكلة في الكلى استشير الطبيب.",
    searches: ["creatine", "كرياتين"],
    fallbackIds: ["487bc1f2-d861-4eca-89c1-ed0c8308488c", "d438d675-c67b-460d-bb25-32f1790b969f"],
    exclude: ["كيدز", "kids", "children", "أطفال", "اطفال"],
    show: ({ goal }) => goal === "bulk",
  },
];

export const FAT_BURNERS = {
  title: "منتجات حرق الدهون — الحقيقة بصراحة",
  searches: ["كافيين", "caffeine"],
  fallbackIds: ["c26ec0b0-bcb2-4d13-bb8c-1a90439bccae"],
  exclude: ["سيروم", "serum", "كريم", "cream", "ماسك", "mask", "شامبو", "أطفال", "اطفال", "كيدز", "kids", "نقط", "drops", "معل", "susp", "اليرجيكس", "allergex"],
  honest: [
    "الكافيين والمنتجات اللي بتتسمى «حارق دهون» تأثيرهم محدود: ممكن يزودوا الحرق في حدود بسيطة جدًا ويرفعوا التركيز مؤقتًا، وبعض الناس بيحسوا بنقص شهية.",
    "مفيش منتج بيحرق دهون من غير عجز في السعرات. لو الأكل مش مظبوط، المنتج مش هيعمل حاجة.",
    "ممنوع استخدامهم لأصحاب أمراض القلب وارتفاع ضغط الدم، والحوامل والمرضعات، واللي عندهم حساسية من الكافيين أو بياخدوا أدوية بتتفاعل معاه.",
    "الجرعات العالية من الكافيين بتعمل خفقان، قلق، وأرق. متخلطش أكتر من مصدر كافيين في نفس اليوم.",
  ],
};
