/**
 * LAMSA hero rotation (Simo 2026-12-19): 10 women's products on a hanging rail,
 * random start per refresh (Simo: women only in the hero). Every photo is the product's best real photo with
 * the background erased (rembg cutout, light WebP in /public). Products
 * whose cutout came out dirty (extra figures, poster text, artifacts)
 * were dropped and replaced — only clean cutouts ship.
 */
export type HeroProduct = {
  handle: string
  img: string
  w: number
  price: number
  name: { ar: string; fr: string; en: string }
  tagline: { ar: string; fr: string; en: string }
  sub: { ar: string; fr: string; en: string }
}

export const HERO_PRODUCTS: HeroProduct[] = [
  {
    handle: "stockdyali-10000073",
    img: "/hero-tiger-1.webp",
    w: 514,
    price: 199,
    name: { ar: "بيجامة النمر وصلات", fr: "Le pyjama Tigre est là", en: "The Tiger Pyjama is here" },
    tagline: { ar: "نعومة من أول لمسة", fr: "Douceur dès la première touche", en: "Soft from the first touch" },
    sub: {
      ar: "قماش خفيف كيتنفس وقصّة مريحة من S حتى 3XL. شوفي الصور والفيديو، طلبي دابا، وخلصي غير ملي توصلك لباب دارك.",
      fr: "Tissu léger et respirant, coupe confortable du S au 3XL. Voyez les photos et la vidéo, commandez, payez à votre porte.",
      en: "Light, breathable fabric and a comfy fit from S to 3XL. See the photos and video, order now, pay at your door.",
    },
  },
  {
    handle: "stockdyali-10000199",
    img: "/hero-stockdyali-10000199.webp",
    w: 332,
    price: 359,
    name: { ar: "ترانش سكاي", fr: "Trench Sky", en: "Sky Trench Coat" },
    tagline: { ar: "أناقة كتبان من بعيد", fr: "L'élégance qui se voit de loin", en: "Elegance you can spot from afar" },
    sub: {
      ar: "ترانش طويل بقصّة عصرية وحزام كيبرز الخصر. التوصيل داخل في الثمن، والدفع عند الاستلام.",
      fr: "Trench long, coupe moderne et ceinture qui marque la taille. Livraison incluse, paiement à la livraison.",
      en: "Long trench with a modern cut and a waist belt. Delivery included, cash on delivery.",
    },
  },
  {
    handle: "stockdyali-10000186",
    img: "/hero-stockdyali-10000186.webp",
    w: 418,
    price: 279,
    name: { ar: "أونسومبل كوين", fr: "Ensemble Queen", en: "Queen Set" },
    tagline: { ar: "راحة بلا ما تنقص الأناقة", fr: "Le confort sans perdre le style", en: "Comfort without losing style" },
    sub: {
      ar: "أونسومبل قطعتين بقماش ناعم وقصّة واسعة مريحة. شوفي الصور والفيديو وخلصي عند الاستلام.",
      fr: "Ensemble deux pièces en tissu doux, coupe ample et confortable. Photos et vidéo réelles, paiement à la livraison.",
      en: "Two-piece set in soft fabric with a relaxed, comfy fit. Real photos and video, cash on delivery.",
    },
  },
  {
    handle: "stockdyali-10000173",
    img: "/hero-stockdyali-10000173.webp",
    w: 283,
    price: 249,
    name: { ar: "سورفيت نوريا", fr: "Survêtement Nouria", en: "Nouria Tracksuit" },
    tagline: { ar: "للدار والخروج بجوج", fr: "Pour la maison comme pour sortir", en: "For home and going out" },
    sub: {
      ar: "سورفيت عملي بسحّاب وقصّة مرتبة، كيتلبس في الدار ولا في الخرجة. التوصيل داخل في الثمن.",
      fr: "Survêtement pratique à zip, coupe nette, à porter à la maison ou dehors. Livraison incluse.",
      en: "Practical zip tracksuit with a neat cut, for home or out. Delivery included in the price.",
    },
  },
  {
    handle: "codoutfit-women-robe-ete",
    img: "/hero-codoutfit-women-robe-ete.webp",
    w: 369,
    price: 229,
    name: { ar: "كسوة صيفية", fr: "Robe d'été", en: "Summer Dress" },
    tagline: { ar: "خفيفة وتلمع في الشمس", fr: "Légère, elle brille au soleil", en: "Light, and it shines in the sun" },
    sub: {
      ar: "كسوة طويلة خفيفة بقماش كيتنفس، مثالية لأيام الصيف. طلبي دابا وخلصي غير ملي توصلك.",
      fr: "Robe longue et légère en tissu respirant, parfaite pour l'été. Commandez, payez à la réception.",
      en: "Long, light dress in breathable fabric, perfect for summer days. Order now, pay on delivery.",
    },
  },
  {
    handle: "stockdyali-10000126",
    img: "/hero-stockdyali-10000126.webp",
    w: 556,
    price: 179,
    name: { ar: "شوميز نوڤا روز", fr: "Chemise Nova Rose", en: "Nova Rose Shirt" },
    tagline: { ar: "كلاسيك ما كيخرجش من الموضة", fr: "Un classique intemporel", en: "A timeless classic" },
    sub: {
      ar: "شوميز مخططة بقصّة مريحة كتليق مع كلشي. التوصيل داخل في الثمن والدفع عند الاستلام.",
      fr: "Chemise rayée à la coupe confortable, elle va avec tout. Livraison incluse, paiement à la livraison.",
      en: "Striped shirt with a comfy fit that goes with everything. Delivery included, cash on delivery.",
    },
  },
  {
    handle: "stockdyali-10000131",
    img: "/hero-stockdyali-10000131.webp",
    w: 595,
    price: 229,
    name: { ar: "غوب يارا", fr: "Robe Yara", en: "Yara Dress" },
    tagline: { ar: "زرقة هادية وحضور واضح", fr: "Un bleu calme, une présence claire", en: "Calm blue, clear presence" },
    sub: {
      ar: "غوب طويلة مخططة بأكمام واسعة وقصّة مريحة. التوصيل داخل في الثمن والدفع عند الاستلام.",
      fr: "Robe longue rayée, manches amples et coupe confortable. Livraison incluse, paiement à la livraison.",
      en: "Long striped dress with wide sleeves and a comfy fit. Delivery included, cash on delivery.",
    },
  },
  {
    handle: "stockdyali-10000157",
    img: "/hero-stockdyali-10000157.webp",
    w: 332,
    price: 259,
    name: { ar: "أونسومبل أميرة", fr: "Ensemble Amira", en: "Amira Set" },
    tagline: { ar: "وردي ناعم يليق بكل نهار", fr: "Un rose doux pour tous les jours", en: "Soft pink for every day" },
    sub: {
      ar: "أونسومبل بلون وردي ناعم وقماش خفيف كيتنفس. شوفي الصور والفيديو وخلصي عند الاستلام.",
      fr: "Ensemble rose doux en tissu léger et respirant. Photos et vidéo réelles, paiement à la livraison.",
      en: "Soft pink set in light, breathable fabric. Real photos and video, cash on delivery.",
    },
  },
  {
    handle: "stockdyali-10000184",
    img: "/hero-stockdyali-10000184.webp",
    w: 421,
    price: 279,
    name: { ar: "ترنش إليز", fr: "Trench Élise", en: "Élise Trench Coat" },
    tagline: { ar: "عنابي يخطف العين", fr: "Un bordeaux qui attire l'œil", en: "Burgundy that catches the eye" },
    sub: {
      ar: "ترنش طويل بحزام وقصّة عصرية، لون عنابي غني. التوصيل داخل في الثمن والدفع عند الاستلام.",
      fr: "Trench long ceinturé, coupe moderne, bordeaux riche. Livraison incluse, paiement à la livraison.",
      en: "Long belted trench with a modern cut in rich burgundy. Delivery included, cash on delivery.",
    },
  },
  {
    handle: "stockdyali-10000192",
    img: "/hero-stockdyali-10000192.webp",
    w: 364,
    price: 299,
    name: { ar: "مونطو ألكسندرا", fr: "Manteau Alessandra", en: "Alessandra Coat" },
    tagline: { ar: "دفا وأناقة في قطعة وحدة", fr: "Chaleur et élégance en une pièce", en: "Warmth and elegance in one piece" },
    sub: {
      ar: "مونطو طويل بقصّة مستقيمة ولون بني دافئ، كيليق مع كلشي. طلبي دابا وخلصي عند الاستلام.",
      fr: "Manteau long droit, brun chaud, il va avec tout. Commandez, payez à la livraison.",
      en: "Long straight coat in warm brown that goes with everything. Order now, pay on delivery.",
    },
  },
]
