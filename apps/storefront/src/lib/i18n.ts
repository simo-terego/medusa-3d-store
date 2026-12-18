/**
 * Storefront languages: Arabic is always the default, French is the
 * customer's choice. Any other/unknown locale falls back to Arabic.
 */
export const DEFAULT_LOCALE = "ar-MA"
export const FRENCH_LOCALE = "fr-FR"
export type StoreLocale = typeof DEFAULT_LOCALE | typeof FRENCH_LOCALE

export const normalizeLocale = (
  value?: string | null
): StoreLocale =>
  value?.toLowerCase().startsWith("fr") ? FRENCH_LOCALE : DEFAULT_LOCALE

export const isFrench = (locale?: string | null) =>
  normalizeLocale(locale) === FRENCH_LOCALE

const strings = {
  ar: {
    storeName: "متجر مغربي 3D",
    menu: "القائمة",
    home: "الرئيسية",
    store: "المتجر",
    account: "حسابي",
    cart: "السلة",
    searchProducts: "قلب على منتج",
    searchStart: "بدا تكتب باش تقلب على المنتجات.",
    searchError: "ما قدرناش نقلبو على المنتجات",
    searching: "كنقلبو…",
    noResults: "ما لقينا حتى منتج على",
    heroTitle: "منتجات مغربية أصلية",
    heroSubtitle: "الدفع عند الاستلام — التوصيل لجميع المدن المغربية",
    shopNow: "شوف المنتجات",
    hero3dTitle: "طاجين فخاري — جرّب 3D",
    hero3dText: "برك على الزر، دوّر المنتج بيدك وشوفو من كل الجهات قبل ما تطلب.",
    viewProduct: "شوف صفحة الطاجين",
    viewAll: "شوف الكل",
    allProducts: "كل المنتجات",
    addToCart: "زيد للسلة",
    inStock: "متوفر",
    outOfStock: "سالا من الستوك",
    selectVariant: "ختار الحجم",
    selectOptions: "ختار الاختيارات",
    subtotal: "المجموع",
    goToCart: "مشي للسلة",
    emptyCart: "السلة ديالك خاوية.",
    exploreProducts: "اكتشف المنتجات",
    categories: "التصنيفات",
    collections: "المجموعات",
    customerService: "خدمة الزبناء",
    shippingInfo: "معلومات التوصيل",
    returnPolicy: "سياسة الإرجاع",
    terms: "شروط الخدمة",
    privacy: "سياسة الخصوصية",
    contact: "تواصل معانا",
    search: "البحث",
    rights: "جميع الحقوق محفوظة.",
    language: "اللغة",
    closeMenu: "سد القائمة",
    close: "سد",
    view3d: "🧊 شوف 3D — دوّر المنتج بيدك",
    loading3d: "كيتحمّل النموذج 3D…",
    hint3d: "دوّر بصبعك، قرّب وبعّد — وفي الهاتف جرّب زر AR باش تشوفو في دارك.",
  },
  fr: {
    storeName: "Boutique marocaine 3D",
    menu: "Menu",
    home: "Accueil",
    store: "Boutique",
    account: "Compte",
    cart: "Panier",
    searchProducts: "Rechercher un produit",
    searchStart: "Commencez à taper pour rechercher des produits.",
    searchError: "Impossible de rechercher des produits",
    searching: "Recherche…",
    noResults: "Aucun produit trouvé pour",
    heroTitle: "Produits marocains authentiques",
    heroSubtitle: "Paiement à la livraison — livraison dans toutes les villes du Maroc",
    shopNow: "Voir les produits",
    hero3dTitle: "Tajine en terre cuite — essayez la 3D",
    hero3dText: "Cliquez sur le bouton, faites pivoter le produit et voyez-le sous tous les angles avant de commander.",
    viewProduct: "Voir la page du tajine",
    viewAll: "Tout voir",
    allProducts: "Tous les produits",
    addToCart: "Ajouter au panier",
    inStock: "En stock",
    outOfStock: "Rupture de stock",
    selectVariant: "Choisir la taille",
    selectOptions: "Choisir les options",
    subtotal: "Sous-total",
    goToCart: "Voir le panier",
    emptyCart: "Votre panier est vide.",
    exploreProducts: "Découvrir les produits",
    categories: "Catégories",
    collections: "Collections",
    customerService: "Service client",
    shippingInfo: "Informations de livraison",
    returnPolicy: "Politique de retour",
    terms: "Conditions de service",
    privacy: "Politique de confidentialité",
    contact: "Contact",
    search: "Recherche",
    rights: "Tous droits réservés.",
    language: "Langue",
    closeMenu: "Fermer le menu",
    close: "Fermer",
    view3d: "🧊 Voir en 3D — faites pivoter le produit",
    loading3d: "Chargement du modèle 3D…",
    hint3d: "Faites pivoter avec le doigt, zoomez — sur mobile, essayez le bouton AR pour le voir chez vous.",
  },
} as const

export type Strings = Record<keyof (typeof strings)["ar"], string>
export const t = (locale?: string | null): Strings =>
  isFrench(locale) ? strings.fr : strings.ar
