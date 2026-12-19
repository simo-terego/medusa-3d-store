/**
 * LAMSA hero rotation (Simo 2026-12-19): 10 real products, one random
 * per page refresh. Every photo is the product's best real photo with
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
    handle: "broxe-men-polo",
    img: "/hero-broxe-men-polo.webp",
    w: 431,
    price: 229,
    name: { ar: "بولو BROXE رجالي", fr: "Polo BROXE homme", en: "BROXE Men's Polo" },
    tagline: { ar: "مرتب بلا مجهود", fr: "Élégant sans effort", en: "Sharp with zero effort" },
    sub: {
      ar: "بولو بأكمام طويلة وقماش مريح، من S حتى 2XL. التوصيل مجاني والدفع عند الاستلام.",
      fr: "Polo manches longues en tissu confortable, du S au 2XL. Livraison gratuite, paiement à la livraison.",
      en: "Long-sleeve polo in comfy fabric, S to 2XL. Free delivery, cash on delivery.",
    },
  },
  {
    handle: "azclassic-men-polo",
    img: "/hero-azclassic-men-polo.webp",
    w: 464,
    price: 299,
    name: { ar: "بولو AZClassic رجالي", fr: "Polo AZClassic homme", en: "AZClassic Men's Polo" },
    tagline: { ar: "حضور كيفرض راسو", fr: "Une présence qui s'impose", en: "A presence that stands out" },
    sub: {
      ar: "بولو أسود أنيق بقصّة عصرية من M حتى 2XL. شوف الصور وطلب، وخلص عند الاستلام.",
      fr: "Polo noir élégant, coupe moderne, du M au 2XL. Voyez les photos, commandez, payez à la livraison.",
      en: "Elegant black polo with a modern cut, M to 2XL. See the photos, order, pay on delivery.",
    },
  },
  {
    handle: "codoutfit-men-jacket-doudoune-stwd",
    img: "/hero-codoutfit-men-jacket-doudoune-stwd.webp",
    w: 616,
    price: 299,
    name: { ar: "جاكيطة دودون STWD", fr: "Doudoune STWD homme", en: "STWD Puffer Jacket" },
    tagline: { ar: "الدفا بلا ثقل", fr: "La chaleur sans le poids", en: "Warmth without the bulk" },
    sub: {
      ar: "دودون منتفخة بقبّ، كتحمي من البرد وكتبقى خفيفة. التوصيل مجاني والدفع عند الاستلام.",
      fr: "Doudoune matelassée à capuche, chaude et légère. Livraison gratuite, paiement à la livraison.",
      en: "Hooded puffer that keeps the cold out and stays light. Free delivery, cash on delivery.",
    },
  },
  {
    handle: "codoutfit-men-ensemble-polo-montonet",
    img: "/hero-codoutfit-men-ensemble-polo-montonet.webp",
    w: 331,
    price: 329,
    name: { ar: "أونسومبل مونتونيت رجالي", fr: "Ensemble Montonet homme", en: "Montonet Men's Set" },
    tagline: { ar: "طقم كامل في طلب واحد", fr: "La tenue complète en une commande", en: "The full outfit in one order" },
    sub: {
      ar: "جاكيطة وسروال متناسقين، إطلالة مرتبة بلا تخمام. التوصيل مجاني وخلص عند الاستلام.",
      fr: "Veste et pantalon assortis, une tenue nette sans réfléchir. Livraison gratuite, paiement à la livraison.",
      en: "Matching jacket and pants — a neat look with no thinking. Free delivery, cash on delivery.",
    },
  },
]
