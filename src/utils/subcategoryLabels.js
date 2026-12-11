// English labels for the sub-categories that come from the API in Arabic.
// Mirrors data/subcategories.js on the backend; anything missing falls back to
// the Arabic name, so a new sub-category never shows up blank.
export const SUBCATEGORY_LABELS = {
  // العناية بالبشرة
  "غسول ومنظفات الوجه": "Face Cleansers & Toners",
  "سيرومات وعلاجات البشرة": "Serums & Treatments",
  "ماسكات الوجه": "Face Masks",
  "واقي الشمس": "Sunscreen",
  "مرطبات وكريمات الوجه": "Face Moisturizers & Creams",
  "العناية بالعين والشفاه": "Eye & Lip Care",
  "تفتيح وتوحيد اللون": "Whitening & Even Tone",
  "مرطبات الجسم": "Body Moisturizers",
  "الاستحمام والصابون": "Bath & Soap",
  "العناية باليدين والقدمين": "Hand & Foot Care",
  // الفيتامينات والمكملات
  "فيتامينات متعددة": "Multivitamins",
  "فيتامين د والكالسيوم والعظام": "Vitamin D, Calcium & Bones",
  "فيتامين سي والزنك والمناعة": "Vitamin C, Zinc & Immunity",
  "فيتامينات ب وحمض الفوليك": "B Vitamins & Folic Acid",
  "الحديد والدم": "Iron & Blood Health",
  "أوميغا 3 وصحة القلب": "Omega-3 & Heart Health",
  "الشعر والبشرة والأظافر": "Hair, Skin & Nails",
  "صحة المرأة والحمل": "Women's Health & Pregnancy",
  "صحة الرجال والطاقة": "Men's Health & Energy",
  "الهضم والبروبيوتيك": "Digestion & Probiotics",
  "إنقاص الوزن والتغذية الرياضية": "Weight & Sports Nutrition",
  "أحماض أمينية ومركبات داعمة": "Amino Acids & Support",
  "أعشاب ومستخلصات": "Herbs & Extracts",
  // العناية الشخصية
  "شامبو وبلسم": "Shampoo & Conditioner",
  "زيوت وكريمات الشعر": "Hair Oils & Creams",
  "ماسكات وسيرومات الشعر": "Hair Masks & Serums",
  "الحلاقة وإزالة الشعر": "Shaving & Hair Removal",
  "الفوط الصحية والعناية النسائية": "Feminine Care",
  "الصابون والاستحمام": "Soap & Bath",
  "العناية بالبشرة والجسم": "Skin & Body Care",
  // الأم والطفل
  "حفاضات ومناديل مبللة": "Diapers & Wipes",
  "ألبان وأغذية الأطفال": "Infant Formula & Baby Food",
  "شامبو وغسول الأطفال": "Baby Shampoo & Bath",
  "العناية بشعر الأطفال": "Baby Hair Care",
  "كريمات ولوشن الأطفال": "Baby Creams & Lotions",
  "عطور وكولونيا الأطفال": "Baby Cologne & Fragrance",
  "أدوات الرضاعة واللهايات": "Feeding & Pacifiers",
  "العناية بالأم": "Mother Care",
  // المستلزمات اليومية
  "مزيلات العرق": "Deodorants",
  "العناية بالفم والأسنان": "Oral Care",
  "دعامات وأحزمة طبية": "Braces & Supports",
  "أجهزة قياس طبية": "Medical Devices",
  "رعاية كبار السن ومستلزمات المرضى": "Elderly & Patient Care",
  "قطن وضمادات وإسعافات أولية": "Cotton, Bandages & First Aid",
  "مستلزمات منزلية": "Home Essentials",
  // مشترك
  "منتجات أخرى": "Other",
};

export const subcategoryLabel = (name, isRtl) =>
  !name ? name : isRtl ? name : SUBCATEGORY_LABELS[name] || name;
