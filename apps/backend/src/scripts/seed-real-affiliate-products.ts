/**
 * Real Moroccan COD affiliate products (public supplier offers, 2026-12-18).
 * Sources: Affipartner programmes (Moul Sbardila, BROXE, Ktof Style) and
 * Shoe Partner / Simac (shoepartner.ma). Supplier cost + source are kept in
 * product metadata. Fulfilment requires Simo's seller account approval on
 * the platform; until then these are catalogue listings in the prototype.
 * Demo fashion products are set to draft. Idempotent.
 *
 *   npx medusa exec ./src/scripts/seed-real-affiliate-products.ts
 */
import {
  createCollectionsWorkflow,
  createInventoryLevelsWorkflow,
  createProductCategoriesWorkflow,
  createProductOptionsWorkflow,
  createProductsWorkflow,
  updateCollectionsWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"
import type { ExecArgs } from "@medusajs/framework/types"

const FR_LOCALE = "fr-FR"
const COLLECTION_HANDLE = "new-drop"
// Hidden: no real photo yet, not clothing, or men's (Simo 2026-12-19:
// Casa Jemla is women-only; men's products stay draft, data kept)
const NO_PHOTO_HANDLES = ["codoutfit-pack-3-jeans", "codoutfit-jean", "codoutfit-pack-4-chemises", "ktof-ensemble-femme",
  "simac-sabot-femme", "simac-sabot-homme",
  "tg-k12-karaoke", "tg-waist-trainer", "tg-posture-belt", "tg-popit-game",
  "tg-appliance-roller", "tg-kids-tablet", "tg-wireless-vacuum",
  "moul-sbardila-baskets", "broxe-polo", "broxe-survetement",
  "codoutfit-pack-3-sweatshirts", "codoutfit-pack-3-hoodies",
  "codoutfit-veste-stwd", "watch-gold-silver"]
const DEMO_HANDLES = [
  "runner-x1", "air-flex", "street-low", "retro-high", "trail-grip",
  "court-white", "neon-pulse", "urban-knit", "oversize-hoodie",
  "graphic-tee", "cargo-pants", "denim-jacket", "bomber-jacket",
  "sweatshirt", "jogger", "street-cap",
]
const CATEGORIES: Record<string, string> = {
  "سبرديلات": "Sneakers",
  "أحذية جلد": "Chaussures en cuir",
  "حوايج": "Vêtements",
  "ملابس نسائية": "Mode femme",
  "منتجات رابحة": "Produits gagnants",
  "ساعات": "Montres",
}

type Def = {
  handle: string; category: string; price: number; cost: string
  supplier: string; source: string; sizes: string[]; colors: string[]
  sizeOption: string; colorOption?: string; thumbnail: string; images: string[]; model3d?: boolean
  ar: { title: string; description: string }
  fr: { title: string; description: string }
}

const PRODUCTS: Def[] = [
  { handle: "moul-sbardila-baskets", category: "سبرديلات", price: 219, cost: "90",
    supplier: "Moul Sbardila (Fès) via Affipartner",
    source: "https://sbardila.affipartner.com/",
    sizes: ["40", "41", "42", "43", "44", "45"], colors: ["أسود", "أبيض", "أحمر"],
    sizeOption: "المقاس", thumbnail: "/products/moul-sbardila-noire.png",
    images: ["/products/moul-sbardila-noire.png", "/products/moul-sbardila-noire-2.png", "/products/moul-sbardila-noire-3.png", "/products/moul-sbardila-blanche.png", "/products/moul-sbardila-blanche-2.png", "/products/moul-sbardila-blanche-3.png"], model3d: true,
    ar: { title: "سبرديلة مول سبرديلة — فاس", description: "باسكيت قصيرة مصنوعة في فاس، مقاسات 40–45. شوفها بـ3D وبدّل اللون قبل ما تطلب. الدفع عند الاستلام." },
    fr: { title: "Baskets Moul Sbardila — Fès", description: "Baskets basses fabriquées à Fès, pointures 40–45. Voyez-les en 3D et changez de couleur avant de commander. Paiement à la livraison." } },
  { handle: "simac-sabot-femme", category: "أحذية جلد", price: 249, cost: "110",
    supplier: "Simac / Shoe Partner (Fès)",
    source: "https://www.shoepartner.ma/",
    sizes: ["37", "38", "39", "40", "41"], colors: ["بيج", "أسود", "بني"],
    sizeOption: "مقاس نسائي", colorOption: "لون الجلد",
    thumbnail: "https://www.shoepartner.ma/sp-home/img/femme-1.webp",
    images: [
      "https://www.shoepartner.ma/sp-home/img/femme-1.webp",
      "https://www.shoepartner.ma/sp-home/img/femme-pied.webp",
      "https://www.shoepartner.ma/sp-home/img/femme-semelle.webp",
    ],
    ar: { title: "صابو طبي نسائي Simac — جلد فاس", description: "جلد طبيعي ونعل طبي من البولي يوريثان، كيمسك الرجل وكيخفف كل خطوة. مقاسات 37–41. الدفع عند الاستلام." },
    fr: { title: "Sabot médical femme Simac — cuir de Fès", description: "Cuir naturel et semelle médicale en polyuréthane. Pointures 37–41. Paiement à la livraison." } },
  { handle: "simac-sabot-homme", category: "أحذية جلد", price: 279, cost: "140",
    supplier: "Simac / Shoe Partner (Fès)",
    source: "https://www.shoepartner.ma/",
    sizes: ["40", "41", "42", "43", "44", "45"], colors: ["أسود", "بني", "بيج"],
    sizeOption: "المقاس", colorOption: "لون الجلد",
    thumbnail: "https://www.shoepartner.ma/sp-home/img/homme-1.webp",
    images: [
      "https://www.shoepartner.ma/sp-home/img/homme-1.webp",
      "https://www.shoepartner.ma/sp-home/img/homme-2.webp",
      "https://www.shoepartner.ma/sp-home/img/homme-semelle.webp",
    ],
    ar: { title: "صابو رجالي كلاسيك Simac — جلد فاس", description: "جلد طبيعي، إبزيم معدني ونعل بولي يوريثان. للدار والخدمة والمدينة. مقاسات 40–45. الدفع عند الاستلام." },
    fr: { title: "Sabot homme classique Simac — cuir de Fès", description: "Cuir naturel, boucle métal, semelle en polyuréthane crantée. Pointures 40–45. Paiement à la livraison." } },
  { handle: "broxe-polo", category: "حوايج", price: 349, cost: "90-200",
    supplier: "BROXE (Casablanca, Oulfa) via Affipartner",
    source: "https://affipartner.com/fr/businesses/",
    sizes: ["S", "M", "L", "XL"], colors: ["أسود", "أبيض", "أزرق"],
    sizeOption: "المقاس", thumbnail: "/products/broxe-polo.webp",
    images: ["/products/broxe-polo-1.webp", "/products/broxe-polo-2.webp", "/products/broxe-polo-3.webp", "/products/broxe-polo-4.webp", "/products/broxe-polo-5.webp"],
    ar: { title: "بولو بريميوم BROXE", description: "بولو رجالي بريميوم مصنوع في الدار البيضاء. الدفع عند الاستلام." },
    fr: { title: "Polo premium BROXE", description: "Polo homme premium fabriqué à Casablanca. Paiement à la livraison." } },
  { handle: "broxe-survetement", category: "حوايج", price: 399, cost: "90-200",
    supplier: "BROXE (Casablanca, Oulfa) via Affipartner",
    source: "https://affipartner.com/fr/businesses/",
    sizes: ["S", "M", "L", "XL"], colors: ["أسود", "بيج", "أزرق"],
    sizeOption: "المقاس", thumbnail: "/products/broxe-survetement.webp",
    images: ["/products/broxe-survet-1.webp", "/products/broxe-survet-2.webp", "/products/broxe-survet-3.webp", "/products/broxe-survet-4.webp", "/products/broxe-survet-5.webp"],
    ar: { title: "سيرفيت بريميوم BROXE", description: "سيرفيت رجالي بريميوم مصنوع في الدار البيضاء، راحة وستايل. الدفع عند الاستلام." },
    fr: { title: "Survêtement premium BROXE", description: "Survêtement homme premium fabriqué à Casablanca. Paiement à la livraison." } },
  { handle: "ktof-ensemble-femme", category: "ملابس نسائية", price: 199, cost: "75",
    supplier: "Ktof Style قطوف ستايل (Fès) via Affipartner",
    source: "https://affipartner.com/fr/businesses/",
    sizes: ["S", "M", "L", "XL"], colors: ["أحمر", "بيج", "أزرق"],
    sizeOption: "المقاس", thumbnail: "/products/ktof-ensemble-femme.svg",
    images: ["/products/ktof-ensemble-femme.svg"],
    ar: { title: "أونسامبل صيفي نسائي — قطوف ستايل", description: "أونسامبل صيفي مخيط في فاس، خفيف ومريح. الدفع عند الاستلام." },
    fr: { title: "Ensemble d'été femme — Ktof Style", description: "Ensemble d'été cousu à Fès, léger et confortable. Paiement à la livraison." } },
  // --- COD Outfit (Affipartner, Casablanca) — public offers Oct-Dec 2026 ---
  { handle: "codoutfit-pack-3-jeans", category: "حوايج", price: 449, cost: "280",
    supplier: "COD Outfit (Casablanca) via Affipartner",
    source: "https://codoutfit.ma/fr/",
    sizes: ["36", "38", "40", "42", "44", "46", "48"], colors: ["أزرق", "أسود", "رمادي"],
    sizeOption: "مقاس الجينز", colorOption: "لون الملابس",
    thumbnail: "/products/codoutfit-pack-3-jeans.svg",
    images: ["/products/codoutfit-pack-3-jeans.svg"],
    ar: { title: "باك 3 جينز مريح — ألوان مختلفة", description: "3 جينزات مريحة بألوان مختلفة، الأكثر توصيلاً عند COD Outfit. الدفع عند الاستلام." },
    fr: { title: "Pack 3 jeans confortables — couleurs variées", description: "3 jeans confortables en couleurs variées, parmi les plus livrés chez COD Outfit. Paiement à la livraison." } },
  { handle: "codoutfit-jean", category: "حوايج", price: 249, cost: "150",
    supplier: "COD Outfit (Casablanca) via Affipartner",
    source: "https://codoutfit.ma/fr/",
    sizes: ["36", "38", "40", "42", "44", "46", "48"], colors: ["أزرق", "أسود"],
    sizeOption: "مقاس الجينز", colorOption: "لون الملابس",
    thumbnail: "/products/codoutfit-jean.svg",
    images: ["/products/codoutfit-jean.svg"],
    ar: { title: "جينز رجالي COD Outfit", description: "جينز رجالي مريح بثمن الجملة من مستودع الدار البيضاء. الدفع عند الاستلام." },
    fr: { title: "Jean homme COD Outfit", description: "Jean homme confortable au prix de gros, depuis l'entrepôt de Casablanca. Paiement à la livraison." } },
  { handle: "codoutfit-pack-4-chemises", category: "حوايج", price: 499, cost: "360",
    supplier: "COD Outfit (Casablanca) via Affipartner",
    source: "https://codoutfit.ma/fr/",
    sizes: ["S", "M", "L", "XL", "XXL", "3XL"], colors: ["أبيض", "أسود", "أزرق", "رمادي"],
    sizeOption: "مقاس القمصان", colorOption: "لون الملابس",
    thumbnail: "/products/codoutfit-pack-4-chemises.svg",
    images: ["/products/codoutfit-pack-4-chemises.svg"],
    ar: { title: "باك 4 قمصان أكسفورد قطن", description: "4 قمصان أكسفورد قطن بيكي: أبيض، أسود، أزرق ورمادي. مقاسات S حتى 3XL. الدفع عند الاستلام." },
    fr: { title: "Pack 4 chemises Oxford coton piqué", description: "4 chemises Oxford en coton piqué : blanc, noir, bleu et gris. Tailles S à 3XL. Paiement à la livraison." } },
  { handle: "codoutfit-pack-3-sweatshirts", category: "حوايج", price: 399, cost: "a-confirmer",
    supplier: "COD Outfit (Casablanca) via Affipartner",
    source: "https://codoutfit.ma/fr/",
    sizes: ["S", "M", "L", "XL"], colors: ["أسود", "رمادي", "بيج"],
    sizeOption: "المقاس", colorOption: "لون الملابس",
    thumbnail: "/products/codoutfit-sweat-beige.webp",
    images: ["/products/codoutfit-sweat-beige.webp", "/products/codoutfit-sweat-gris.webp", "/products/codoutfit-sweat-noir.webp"],
    ar: { title: "باك 3 سويتشيرت رجالي", description: "3 سويتشيرتات: أسود، رمادي وبيج رملي. قطن ناعم ومريح، 133 درهم للقطعة. الدفع عند الاستلام." },
    fr: { title: "Pack 3 sweatshirts homme", description: "3 sweatshirts : noir, gris et beige sable. Coton doux, 133 DH la pièce. Paiement à la livraison." } },
  { handle: "codoutfit-pack-3-hoodies", category: "حوايج", price: 399, cost: "a-confirmer",
    supplier: "COD Outfit (Casablanca) via Affipartner",
    source: "https://codoutfit.ma/fr/",
    sizes: ["S", "M", "L", "XL"], colors: ["أخضر", "رمادي", "أسود"],
    sizeOption: "المقاس", colorOption: "لون الملابس",
    thumbnail: "/products/codoutfit-hoodie-menthe.webp",
    images: ["/products/codoutfit-hoodie-menthe.webp", "/products/codoutfit-hoodie-menthe-face.webp", "/products/codoutfit-hoodie-menthe-dos.webp", "/products/codoutfit-hoodie-noir.webp", "/products/codoutfit-hoodie-noir-face.webp", "/products/codoutfit-hoodie-noir-dos.webp", "/products/codoutfit-hoodie-gris.webp", "/products/codoutfit-hoodie-gris-dos.webp"],
    ar: { title: "باك 3 هوديات Essentials", description: "3 هوديات أوفرسايز: أخضر نعناعي، رمادي وأسود. الدفع عند الاستلام." },
    fr: { title: "Pack 3 hoodies Essentials", description: "3 hoodies oversize : vert menthe, gris et noir. Paiement à la livraison." } },
  { handle: "codoutfit-veste-stwd", category: "حوايج", price: 299, cost: "a-confirmer",
    supplier: "COD Outfit (Casablanca) via Affipartner",
    source: "https://codoutfit.ma/fr/",
    sizes: ["S", "M", "L", "XL"], colors: ["أسود", "رمادي", "أخضر"],
    sizeOption: "المقاس", colorOption: "لون الملابس",
    thumbnail: "/products/codoutfit-veste-noir.webp",
    images: ["/products/codoutfit-veste-noir.webp", "/products/codoutfit-veste-gris.webp", "/products/codoutfit-veste-olive.webp"],
    ar: { title: "جاكيطة STWD مقاومة للماء", description: "جاكيطة دافئة ومقاومة للماء: أسود، رمادي وأخضر زيتي. الدفع عند الاستلام." },
    fr: { title: "Veste STWD imperméable", description: "Veste chaude et imperméable : noir, gris et vert olive. Paiement à la livraison." } },
  // --- Telegram wholesale (Hazargo, Derb Omar) — real posts + real photos ---
  { handle: "tg-k12-karaoke", category: "منتجات رابحة", price: 149, cost: "40",
    supplier: "Hazargo (Derb Omar) via Telegram @hazargoma",
    source: "https://t.me/hazargoma/40959",
    sizes: ["قياس واحد"], colors: ["افتراضي"],
    sizeOption: "النوع", colorOption: "الاختيار",
    thumbnail: "/products/tg-k12-karaoke.jpg", images: ["/products/tg-k12-karaoke.jpg"],
    ar: { title: "مكبر صوت كاريوكي K12 بجوج ميكروفونات", description: "سبيكر كاريوكي صغير بجوج ميكروفونات لاسلكية، للحفلات والدار. الدفع عند الاستلام." },
    fr: { title: "Enceinte karaoké K12 double micro", description: "Mini enceinte karaoké avec deux micros sans fil, pour la maison et les soirées. Paiement à la livraison." } },
  { handle: "tg-waist-trainer", category: "منتجات رابحة", price: 119, cost: "35",
    supplier: "Hazargo (Derb Omar) via Telegram @hazargoma",
    source: "https://t.me/hazargoma/40924",
    sizes: ["قياس واحد"], colors: ["افتراضي"],
    sizeOption: "النوع", colorOption: "الاختيار",
    thumbnail: "/products/tg-waist-trainer.jpg", images: ["/products/tg-waist-trainer.jpg"],
    ar: { title: "حزام شد الخصر 2 في 1", description: "حزام شد الخصر والبطن، قابل للتعديل ومريح تحت الحوايج. الدفع عند الاستلام." },
    fr: { title: "Ceinture gainante taille 2 en 1", description: "Ceinture de maintien taille et ventre, réglable et discrète sous les vêtements. Paiement à la livraison." } },
  { handle: "tg-posture-belt", category: "منتجات رابحة", price: 119, cost: "35",
    supplier: "Hazargo (Derb Omar) via Telegram @hazargoma",
    source: "https://t.me/hazargoma/40930",
    sizes: ["قياس واحد"], colors: ["افتراضي"],
    sizeOption: "النوع", colorOption: "الاختيار",
    thumbnail: "/products/tg-posture-belt.jpg", images: ["/products/tg-posture-belt.jpg"],
    ar: { title: "حزام تصحيح وضعية الظهر الخفي", description: "حزام خفي كيعاون على تقويم الظهر والكتاف، كيتلبس تحت الحوايج. الدفع عند الاستلام." },
    fr: { title: "Ceinture invisible de correction de posture", description: "Ceinture discrète qui aide à redresser le dos et les épaules, portée sous les vêtements. Paiement à la livraison." } },
  { handle: "tg-popit-game", category: "منتجات رابحة", price: 79, cost: "23",
    supplier: "Hazargo (Derb Omar) via Telegram @hazargoma",
    source: "https://t.me/hazargoma/40932",
    sizes: ["قياس واحد"], colors: ["افتراضي"],
    sizeOption: "النوع", colorOption: "الاختيار",
    thumbnail: "/products/tg-popit-game.jpg", images: ["/products/tg-popit-game.jpg"],
    ar: { title: "لعبة بوب إت إلكترونية للأطفال", description: "لعبة ممتعة كتنمي التركيز وسرعة اليد عند الأطفال. الدفع عند الاستلام." },
    fr: { title: "Jeu pop-it électronique pour enfants", description: "Jeu amusant qui développe la concentration et la rapidité des enfants. Paiement à la livraison." } },
  { handle: "tg-appliance-roller", category: "منتجات رابحة", price: 99, cost: "33",
    supplier: "Hazargo (Derb Omar) via Telegram @hazargoma",
    source: "https://t.me/hazargoma/40891",
    sizes: ["قياس واحد"], colors: ["افتراضي"],
    sizeOption: "النوع", colorOption: "الاختيار",
    thumbnail: "/products/tg-appliance-roller.jpg", images: ["/products/tg-appliance-roller.jpg"],
    ar: { title: "قاعدة بعجلات للأجهزة الثقيلة", description: "قاعدة قابلة للتعديل بعجلات لتحريك الثلاجة والغسالة بلا تعب. الدفع عند الاستلام." },
    fr: { title: "Base à roulettes pour appareils lourds", description: "Base réglable à roulettes pour déplacer frigo et machine à laver sans effort. Paiement à la livraison." } },
  { handle: "tg-kids-tablet", category: "منتجات رابحة", price: 149, cost: "50",
    supplier: "Hazargo (Derb Omar) via Telegram @hazargoma",
    source: "https://t.me/hazargoma/40894",
    sizes: ["قياس واحد"], colors: ["افتراضي"],
    sizeOption: "النوع", colorOption: "الاختيار",
    thumbnail: "/products/tg-kids-tablet.jpg", images: ["/products/tg-kids-tablet.jpg"],
    ar: { title: "لوحة كتابة تعليمية للأطفال", description: "لوحة LCD للرسم والكتابة وتعلم الأرقام، كتمسح بضغطة وحدة. الدفع عند الاستلام." },
    fr: { title: "Tablette d'écriture éducative pour enfants", description: "Tablette LCD pour dessiner, écrire et apprendre les chiffres, effaçable en un clic. Paiement à la livraison." } },
  { handle: "tg-wireless-vacuum", category: "منتجات رابحة", price: 199, cost: "78",
    supplier: "Hazargo (Derb Omar) via Telegram @hazargoma",
    source: "https://t.me/hazargoma/40895",
    sizes: ["قياس واحد"], colors: ["افتراضي"],
    sizeOption: "النوع", colorOption: "الاختيار",
    thumbnail: "/products/tg-wireless-vacuum.jpg", images: ["/products/tg-wireless-vacuum.jpg"],
    ar: { title: "مكنسة لاسلكية صغيرة", description: "مكنسة لاسلكية خفيفة للسيارة والدار، بلا خيوط وبلا تعب. الدفع عند الاستلام." },
    fr: { title: "Mini aspirateur sans fil", description: "Aspirateur sans fil léger pour la voiture et la maison. Paiement à la livraison." } },
  { handle: "watch-gold-silver", category: "ساعات", price: 215, cost: "a-confirmer",
    supplier: "COD Club (affiliate COD Maroc)",
    source: "https://www.codclub.ma/p/505eaa03aa",
    sizes: ["قياس واحد"], colors: ["ذهبي وفضي"],
    sizeOption: "النوع", colorOption: "لون الساعة",
    thumbnail: "/products/watch-gold-silver.png", images: ["/products/watch-gold-silver.png", "/products/watch-gold-silver-2.jpg", "/products/watch-gold-silver-3.jpg", "/products/watch-gold-silver-4.jpg", "/products/watch-gold-silver-5.jpg"],
    ar: { title: "ساعة رجالية ذهبي وفضي", description: "ساعة رجالية أنيقة باللونين الذهبي والفضي، كتكمل أي لبسة. الدفع عند الاستلام والتوصيل لجميع المدن." },
    fr: { title: "Montre homme dorée et argentée", description: "Montre homme élégante dorée et argentée. Paiement à la livraison, partout au Maroc." } },
]

export default async function seedRealAffiliateProducts({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const translationService: any = container.resolve(Modules.TRANSLATION)
  const storeService: any = container.resolve(Modules.STORE)

  const { data: stores } = await query.graph({ entity: "store", fields: ["id"] })
  if (!stores[0]) throw new MedusaError(MedusaError.Types.NOT_FOUND, "No store found.")
  await storeService.updateStores(stores[0].id, {
    name: "Casa Jemla — كازا جملة",
    supported_locales: [{ locale_code: "ar-MA" }, { locale_code: FR_LOCALE }],
  })

  const { data: salesChannels } = await query.graph({ entity: "sales_channel", fields: ["id"] })
  const { data: shippingProfiles } = await query.graph({ entity: "shipping_profile", fields: ["id"] })
  const { data: stockLocations } = await query.graph({ entity: "stock_location", fields: ["id"] })
  if (!salesChannels[0] || !shippingProfiles[0]) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Run the initial seed first.")
  }

  let { data: categories } = await query.graph({
    entity: "product_category", fields: ["id", "name"],
  })
  const missingCats = Object.keys(CATEGORIES).filter(
    (name) => !categories.some((c: any) => c.name === name)
  )
  if (missingCats.length) {
    await createProductCategoriesWorkflow(container).run({
      input: { product_categories: missingCats.map((name) => ({ name, is_active: true })) },
    })
    ;({ data: categories } = await query.graph({
      entity: "product_category", fields: ["id", "name"],
    }))
  }
  const categoryId = (name: string) =>
    categories.find((c: any) => c.name === name)!.id

  let { data: options } = await query.graph({
    entity: "product_option",
    fields: ["id", "title", "values.value"],
    filters: { is_exclusive: false },
  })
  const wanted = [
    { title: "المقاس", values: ["40", "41", "42", "43", "44", "45", "S", "M", "L", "XL"] },
    { title: "مقاس نسائي", values: ["37", "38", "39", "40", "41"] },
    { title: "اللون", values: ["أسود", "أبيض", "أحمر", "بيج", "أزرق"] },
    { title: "لون الجلد", values: ["أسود", "بني", "بيج"] },
    { title: "مقاس الجينز", values: ["36", "38", "40", "42", "44", "46", "48"] },
    { title: "مقاس القمصان", values: ["S", "M", "L", "XL", "XXL", "3XL"] },
    { title: "لون الملابس", values: ["أسود", "أبيض", "أزرق", "رمادي", "بيج", "أخضر"] },
    { title: "النوع", values: ["قياس واحد"] },
    { title: "الاختيار", values: ["افتراضي"] },
    { title: "لون الساعة", values: ["ذهبي وفضي", "أسود", "فضي", "ذهبي"] },
  ]
  const missingOptions = wanted.filter(
    (o) => !options.some((e: any) => e.title === o.title)
  )
  if (missingOptions.length) {
    await createProductOptionsWorkflow(container).run({
      input: { product_options: missingOptions },
    })
    ;({ data: options } = await query.graph({
      entity: "product_option",
      fields: ["id", "title", "values.value"],
      filters: { is_exclusive: false },
    }))
  }
  const optionByTitle = (title: string) =>
    options.find((o: any) => o.title === title)

  const { data: existingCollections } = await query.graph({
    entity: "product_collection", fields: ["id", "title", "handle"],
  })
  let collection: any = existingCollections.find(
    (c: any) => c.handle === COLLECTION_HANDLE
  )
  if (!collection) {
    const { result } = await createCollectionsWorkflow(container).run({
      input: { collections: [{ title: "منتجات حقيقية — أفلييت COD", handle: COLLECTION_HANDLE }] },
    })
    collection = result[0]
  } else if (collection.title !== "منتجات حقيقية — أفلييت COD") {
    await updateCollectionsWorkflow(container).run({
      input: { selector: { id: collection.id }, update: { title: "منتجات حقيقية — أفلييت COD" } } as any,
    })
  }

  const { data: existingProducts } = await query.graph({
    entity: "product", fields: ["id", "handle", "status", "collection_id", "thumbnail"],
  })
  const demoPublished = existingProducts.filter(
    (p: any) => DEMO_HANDLES.includes(p.handle) && p.status === "published"
  )
  if (demoPublished.length) {
    await updateProductsWorkflow(container).run({
      input: {
        products: demoPublished.map((p: any) => ({ id: p.id, status: ProductStatus.DRAFT })),
      } as any,
    })
    logger.info(`Set ${demoPublished.length} demo product(s) to draft`)
  }

  const existingByHandle = new Map(existingProducts.map((p: any) => [p.handle, p]))
  const missing = PRODUCTS.filter((p) => !existingByHandle.has(p.handle))
  if (missing.length) {
    await createProductsWorkflow(container).run({
      input: {
        products: missing.map((p) => ({
          title: p.ar.title,
          handle: p.handle,
          description: p.ar.description,
          thumbnail: p.thumbnail,
          images: p.images.map((url) => ({ url })),
          category_ids: [categoryId(p.category)],
          collection_id: collection.id,
          weight: 700,
          status: NO_PHOTO_HANDLES.includes(p.handle) ? ProductStatus.DRAFT : ProductStatus.PUBLISHED,
          shipping_profile_id: shippingProfiles[0].id,
          metadata: {
            supplier: p.supplier,
            supplier_cost_mad: p.cost,
            source_url: p.source,
            affiliate_platform: "Affipartner / Shoe Partner",
            ...(p.model3d ? { model_3d_url: "/models/sneaker.glb" } : {}),
          },
          options: [
            { id: optionByTitle(p.sizeOption)!.id },
            { id: optionByTitle(p.colorOption ?? "اللون")!.id },
          ],
          variants: p.colors.flatMap((color) =>
            p.sizes.map((size) => ({
              title: `${color} / ${size}`,
              sku: `${p.handle.toUpperCase()}-${color}-${size}`,
              options: { [p.sizeOption]: size, [p.colorOption ?? "اللون"]: color },
              prices: [{ amount: p.price, currency_code: "mad" }],
            }))
          ),
          sales_channels: [{ id: salesChannels[0].id }],
        })) as any,
      },
    })
    logger.info(`Created ${missing.length} real affiliate product(s)`)
  }

  const { data: allProducts } = await query.graph({
    entity: "product", fields: ["id", "handle", "collection_id", "thumbnail", "status", "images.url"],
  })
  const toSync = PRODUCTS.map((def) => {
    const existing = allProducts.find((p: any) => p.handle === def.handle)
    if (!existing) return null
    const wantedStatus = NO_PHOTO_HANDLES.includes(def.handle) ? "draft" : "published"
    if (existing.thumbnail === def.thumbnail && existing.status === wantedStatus && (existing.images?.length ?? 0) === def.images.length) return null
    return {
      id: existing.id,
      thumbnail: def.thumbnail,
      images: def.images.map((url) => ({ url })),
      status: wantedStatus === "draft" ? ProductStatus.DRAFT : ProductStatus.PUBLISHED,
    }
  }).filter(Boolean)
  if (toSync.length) {
    await updateProductsWorkflow(container).run({
      input: { products: toSync } as any,
    })
    logger.info(`Synced photo/status for ${toSync.length} product(s)`)
  }
  const catalogue = allProducts.filter((p: any) =>
    PRODUCTS.some((def) => def.handle === p.handle)
  )

  if (stockLocations[0]) {
    const { data: inventoryItems } = await query.graph({
      entity: "inventory_item", fields: ["id", "location_levels.location_id"],
    })
    const withoutLevel = inventoryItems.filter(
      (item: any) => !item.location_levels?.length
    )
    if (withoutLevel.length) {
      await createInventoryLevelsWorkflow(container).run({
        input: {
          inventory_levels: withoutLevel.map((item: any) => ({
            inventory_item_id: item.id,
            location_id: stockLocations[0].id,
            stocked_quantity: 50,
          })),
        },
      })
      logger.info(`Stocked ${withoutLevel.length} inventory item(s) x50`)
    }
  }

  const upsertTranslation = async (
    reference: string, referenceId: string, translations: Record<string, string>
  ) => {
    const existing = await translationService.listTranslations({
      reference, reference_id: referenceId, locale_code: FR_LOCALE,
    })
    if (existing.length) {
      await translationService.updateTranslations({ id: existing[0].id, translations })
    } else {
      await translationService.createTranslations({
        reference, reference_id: referenceId, locale_code: FR_LOCALE, translations,
      })
    }
  }
  for (const def of PRODUCTS) {
    const product = catalogue.find((p: any) => p.handle === def.handle)
    if (product) {
      await upsertTranslation("product", product.id, {
        title: def.fr.title, description: def.fr.description,
      })
    }
  }
  for (const [arName, frName] of Object.entries(CATEGORIES)) {
    const category = categories.find((c: any) => c.name === arName)
    if (category) await upsertTranslation("product_category", category.id, { name: frName })
  }
  await upsertTranslation("product_collection", collection.id, {
    title: "Produits réels — affiliation COD",
  })

  logger.info(`Done: ${catalogue.length} real affiliate products published`)
}
