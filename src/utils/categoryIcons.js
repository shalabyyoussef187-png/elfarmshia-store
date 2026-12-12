// One clean icon per category, in the store's own green-and-gold identity.
//
// A category tile shows real product photos only when the category has enough
// of them. Otherwise it shows the icon from here, so a tile is never an empty
// box and never borrows a photo of a product from another section.
import {
  Activity,
  Atom,
  Baby,
  Bandage,
  Bath,
  Bone,
  Brain,
  Bubbles,
  Bug,
  Dna,
  Droplets,
  Dumbbell,
  Ear,
  Eye,
  FlaskConical,
  Flower2,
  Gauge,
  Hand,
  Heart,
  HeartHandshake,
  HeartPulse,
  Home,
  Leaf,
  Microscope,
  Milk,
  Package,
  Pill,
  Scissors,
  Shield,
  Smile,
  Soup,
  Sparkles,
  SprayCan,
  Sun,
  SunMedium,
  Thermometer,
  Venus,
  Waves,
  Wind,
  Zap,
} from "lucide-react";

// Exact names first: every category the store has today.
const BY_NAME = {
  // الأدوية والعلاجات
  "الجلدية": Bandage,
  "مضادات حيوية": Bug,
  "مسكنات وخوافض حرارة": Thermometer,
  "الأعصاب والنفسية": Brain,
  "القلب والضغط": HeartPulse,
  "الجهاز الهضمي": Soup,
  "البرد والكحة والجهاز التنفسي": Wind,
  "السكري": Droplets,
  "الأنف والأذن والحنجرة": Ear,
  "المسالك البولية والنساء": Venus,
  "الكوليسترول والدهون": Gauge,
  "العظام والمفاصل": Bone,
  "الغدة والهرمونات": Dna,
  "الحساسية": Flower2,
  "العيون": Eye,
  "أدوية الأورام": Microscope,
  // العناية بالبشرة
  "مرطبات وكريمات الوجه": Droplets,
  "سيرومات وعلاجات البشرة": FlaskConical,
  "غسول ومنظفات الوجه": Bubbles,
  "الاستحمام والصابون": Bath,
  "واقي الشمس": Sun,
  "مرطبات الجسم": Droplets,
  "العناية بالعين والشفاه": Eye,
  "العناية باليدين والقدمين": Hand,
  "تفتيح وتوحيد اللون": SunMedium,
  "ماسكات الوجه": Sparkles,
  // الفيتامينات والمكملات
  "فيتامينات متعددة": Pill,
  "إنقاص الوزن والتغذية الرياضية": Dumbbell,
  "فيتامين د والكالسيوم والعظام": Bone,
  "صحة المرأة والحمل": Baby,
  "صحة الرجال والطاقة": Zap,
  "أوميغا 3 وصحة القلب": Heart,
  "أحماض أمينية ومركبات داعمة": Atom,
  "الحديد والدم": Droplets,
  "الشعر والبشرة والأظافر": Sparkles,
  "فيتامين سي والزنك والمناعة": Shield,
  "أعشاب ومستخلصات": Leaf,
  "فيتامينات ب وحمض الفوليك": Pill,
  "الهضم والبروبيوتيك": Soup,
  // العناية الشخصية
  "شامبو وبلسم": Waves,
  "الفوط الصحية والعناية النسائية": Venus,
  "ماسكات وسيرومات الشعر": Sparkles,
  "زيوت وكريمات الشعر": Droplets,
  "العناية بالبشرة والجسم": Sparkles,
  "الحلاقة وإزالة الشعر": Scissors,
  // الأم والطفل
  "حفاضات ومناديل مبللة": Baby,
  "ألبان وأغذية الأطفال": Milk,
  "شامبو وغسول الأطفال": Bath,
  "العناية بشعر الأطفال": Scissors,
  "كريمات ولوشن الأطفال": Droplets,
  "عطور وكولونيا الأطفال": Flower2,
  // المستلزمات اليومية
  "مزيلات العرق": SprayCan,
  "العناية بالفم والأسنان": Smile,
  "دعامات وأحزمة طبية": Bandage,
  "أجهزة قياس طبية": Gauge,
  "رعاية كبار السن ومستلزمات المرضى": HeartHandshake,
  "مستلزمات منزلية": Home,
  "قطن وضمادات وإسعافات أولية": Bandage,
};

// Then keywords, so a renamed or newly added sub-category still gets a fitting
// icon instead of a generic one.
const BY_KEYWORD = [
  [/أورام|سرطان/, Microscope],
  [/عيون|العين/, Eye],
  [/أسنان|فم/, Smile],
  [/هرمون|غدة/, Dna],
  [/حساسية/, Flower2],
  [/جهاز هضمي|هضم|بروبيوتيك|قولون/, Soup],
  [/شعر/, Scissors],
  [/بشرة|جلد/, Sparkles],
  [/قلب|ضغط/, HeartPulse],
  [/سكري|دم|حديد/, Droplets],
  [/تنفس|كحة|برد|أنف|أذن|حنجرة/, Wind],
  [/عظام|مفاصل|كالسيوم/, Bone],
  [/طفل|أطفال|حمل|رضع/, Baby],
  [/مسكن|حرارة|سخونية/, Thermometer],
  [/نفسي|أعصاب/, Brain],
  [/رياض|طاقة|عضل|وزن/, Dumbbell],
  [/شمس/, Sun],
  [/فيتامين|مكمل|مناعة/, Pill],
  [/أخرى|اخرى/, Package],
];

// Last resort: the department the tile belongs to.
const BY_PARENT = {
  "الأدوية والعلاجات": Pill,
  "العناية بالبشرة": Sparkles,
  "الفيتامينات والمكملات": Pill,
  "العناية الشخصية": Sparkles,
  "الأم والطفل": Baby,
  "المستلزمات اليومية": Package,
};

export function categoryIcon(name = "", parent = "") {
  if (BY_NAME[name]) return BY_NAME[name];
  for (const [pattern, icon] of BY_KEYWORD) {
    if (pattern.test(name)) return icon;
  }
  return BY_PARENT[parent] || BY_PARENT[name] || Activity;
}
