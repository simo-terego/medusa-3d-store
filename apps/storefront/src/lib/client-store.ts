/** Browser-only shopper lists (wishlist / compare / recently viewed).
 * Snapshots only — title, photo, price label — so they stay light and
 * work without an account. The product page is the source of truth. */
export type Snapshot = {
  handle: string
  title: string
  thumbnail?: string | null
  price: string
}

export const LIST_KEYS = {
  wishlist: "lamsa-wishlist",
  compare: "lamsa-compare",
  recent: "lamsa-recent",
} as const
export type ListName = keyof typeof LIST_KEYS

const EVENT = "lamsa-lists-changed"

export const readList = (name: ListName): Snapshot[] => {
  try {
    const raw = localStorage.getItem(LIST_KEYS[name])
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((p) => p?.handle) : []
  } catch {
    return []
  }
}

const writeList = (name: ListName, items: Snapshot[]) => {
  try {
    localStorage.setItem(LIST_KEYS[name], JSON.stringify(items))
  } catch {}
  window.dispatchEvent(new CustomEvent(EVENT, { detail: name }))
}

/** Toggle membership; returns true when the item is now in the list. */
export const toggleList = (name: ListName, item: Snapshot, max = 24) => {
  const items = readList(name)
  const exists = items.some((p) => p.handle === item.handle)
  writeList(
    name,
    exists
      ? items.filter((p) => p.handle !== item.handle)
      : [item, ...items].slice(0, max)
  )
  return !exists
}

export const removeFromList = (name: ListName, handle: string) =>
  writeList(name, readList(name).filter((p) => p.handle !== handle))

export const pushRecent = (item: Snapshot) => {
  const items = readList("recent").filter((p) => p.handle !== item.handle)
  writeList("recent", [item, ...items].slice(0, 12))
}

export const onListsChanged = (cb: () => void) => {
  window.addEventListener(EVENT, cb)
  window.addEventListener("storage", cb)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener("storage", cb)
  }
}

/** Strings for the creative front additions, ar default / fr / en. */
export const cs = (locale?: string | null) => {
  const lang = (locale || "ar").slice(0, 2)
  if (lang === "fr")
    return {
      wishlist: "Favoris", wishlistEmpty: "Aucun favori pour le moment. Touchez le cœur sur un produit pour le garder ici.",
      addFav: "Ajouter aux favoris", removeFav: "Retirer des favoris",
      compare: "Comparer", compareNow: "Comparer maintenant", compareClear: "Tout effacer",
      compareTitle: "Comparaison", compareHint: "Ajoutez jusqu'à 4 produits avec le bouton ⇄",
      recent: "Vus récemment", flash: "Offres flash ⚡", flashEnds: "Se termine dans",
      days: "j", hours: "h", minutes: "min", seconds: "s", off: "de remise",
      sizeFinder: "Trouvez votre taille", sizeFinderText: "Hauteur, poids et coupe préférée — on vous propose la taille.",
      height: "Hauteur (cm)", weight: "Poids (kg)", fit: "Coupe", fitSlim: "Ajustée", fitNormal: "Normale", fitLoose: "Ample",
      yourSize: "Votre taille probable", sizeNote: "Entre deux tailles, prenez la plus grande. Échange de taille facile sur WhatsApp.",
      deliveryEst: "Estimer la livraison", deliveryText: "Choisissez votre ville : frais et délai réels.",
      city: "Ville", deliveryFee: "Frais de livraison", deliveryFree: "Gratuite — incluse dans le prix des produits avec le badge",
      deliveryEta: "Arrivée estimée", deliveryCod: "Paiement à la livraison, appel de confirmation avant l'envoi.",
      shopLook: "Complétez le look", shopLookText: "Deux pièces qui vont ensemble, ajoutées en un clic.",
      addLook: "Ajouter le look au panier", lookAdded: "Look ajouté ✓", total: "Total",
      gallery: "En photos", galleryText: "Photos réelles de nos produits, touchez pour voir le produit.",
      lowStock: "Plus que {n} en stock", remove: "Retirer", view: "Voir",
      backInStock: "Me prévenir sur WhatsApp quand il revient",
      backInStockMsg: "Bonjour, prévenez-moi quand ce produit revient en stock : {title}",
      share: "Partager", giftNote: "Note cadeau (optionnel)",
    }
  if (lang === "en")
    return {
      wishlist: "Wishlist", wishlistEmpty: "No favourites yet. Tap the heart on a product to keep it here.",
      addFav: "Add to wishlist", removeFav: "Remove from wishlist",
      compare: "Compare", compareNow: "Compare now", compareClear: "Clear all",
      compareTitle: "Comparison", compareHint: "Add up to 4 products with the ⇄ button",
      recent: "Recently viewed", flash: "Flash deals ⚡", flashEnds: "Ends in",
      days: "d", hours: "h", minutes: "m", seconds: "s", off: "off",
      sizeFinder: "Find your size", sizeFinderText: "Height, weight and preferred fit — we suggest your size.",
      height: "Height (cm)", weight: "Weight (kg)", fit: "Fit", fitSlim: "Slim", fitNormal: "Regular", fitLoose: "Loose",
      yourSize: "Your likely size", sizeNote: "Between sizes, take the larger. Easy size exchange on WhatsApp.",
      deliveryEst: "Delivery estimator", deliveryText: "Pick your city: real fee and timing.",
      city: "City", deliveryFee: "Delivery fee", deliveryFree: "Free — included in the price of badged products",
      deliveryEta: "Estimated arrival", deliveryCod: "Cash on delivery, confirmation call before dispatch.",
      shopLook: "Complete the look", shopLookText: "Two pieces that go together, added in one click.",
      addLook: "Add the look to cart", lookAdded: "Look added ✓", total: "Total",
      gallery: "In photos", galleryText: "Real photos of our products, tap to view the product.",
      lowStock: "Only {n} left in stock", remove: "Remove", view: "View",
      backInStock: "Notify me on WhatsApp when back",
      backInStockMsg: "Hello, notify me when this product is back in stock: {title}",
      share: "Share", giftNote: "Gift note (optional)",
    }
  return {
    wishlist: "المفضلة", wishlistEmpty: "ما كاين حتى مفضلة دابا. كليكي على القلب في أي منتج باش يبقى هنا.",
    addFav: "زيد للمفضلة", removeFav: "حيّد من المفضلة",
    compare: "قارن", compareNow: "قارن دابا", compareClear: "مسح الكل",
    compareTitle: "المقارنة", compareHint: "زيد حتى 4 منتجات بزر ⇄",
    recent: "شفتي مؤخراً", flash: "عروض فلاش ⚡", flashEnds: "كيسالي في",
    days: "يوم", hours: "ساعة", minutes: "دقيقة", seconds: "ثانية", off: "تخفيض",
    sizeFinder: "لقاي المقاس ديالك", sizeFinderText: "الطول والوزن والقصّة اللي كتفضلي — كنقترحو عليك المقاس.",
    height: "الطول (سم)", weight: "الوزن (كغ)", fit: "القصّة", fitSlim: "ضيقة", fitNormal: "عادية", fitLoose: "واسعة",
    yourSize: "المقاس ديالك غالباً", sizeNote: "بين جوج مقاسات، خودي الكبير. تبديل المقاس ساهل في واتساب.",
    deliveryEst: "قدّري التوصيل", deliveryText: "ختاري مدينتك: الثمن والمدة الحقيقيين.",
    city: "المدينة", deliveryFee: "ثمن التوصيل", deliveryFree: "مجاني — داخل في ثمن المنتجات اللي فيها الشارة",
    deliveryEta: "الوصول المتوقع", deliveryCod: "الدفع عند الاستلام، ومكالمة تأكيد قبل الإرسال.",
    shopLook: "كمّلي اللوك", shopLookText: "جوج قطع كيتناسبو مع بعض، كيتزادو بكليك وحدة.",
    addLook: "زيد اللوك للسلة", lookAdded: "تزاد اللوك ✓", total: "المجموع",
    gallery: "بالصور", galleryText: "صور حقيقية من منتجاتنا، كليكي باش تشوفي المنتج.",
    lowStock: "بقاو غير {n} في الستوك", remove: "حيّد", view: "شوف",
    backInStock: "علّمني في واتساب ملي يرجع",
    backInStockMsg: "سلام، علّمني ملي يرجع هاد المنتج للستوك: {title}",
    share: "شارك", giftNote: "ملاحظة هدية (اختياري)",
  }
}
