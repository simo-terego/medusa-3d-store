import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ChartBar } from "@medusajs/icons"
import { Container, Heading, Text, Badge, Button, Input } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import { FullWidthStyle, fullRoot, responsiveGrid } from "../../lib/full-width"
import { printOrderDoc } from "../../lib/print-docs"
import { PowerPanel } from "../../lib/power-panel"

type Lang = "ar" | "fr" | "en"
const STAGES = ["new","calling","confirmed","ready_to_ship","dispatched","delivered","returned","cancelled"]
const STAGE: Record<Lang, Record<string,string>> = {
  ar: { new:"جديد", calling:"كنعيطو", confirmed:"تأكد", ready_to_ship:"جاهز", dispatched:"تصيفط", delivered:"توصل", returned:"رجع", cancelled:"تلغى" },
  fr: { new:"Nouveau", calling:"Appels", confirmed:"Confirmé", ready_to_ship:"Prêt", dispatched:"Expédié", delivered:"Livré", returned:"Retour", cancelled:"Annulé" },
  en: { new:"New", calling:"Calling", confirmed:"Confirmed", ready_to_ship:"Ready", dispatched:"Dispatched", delivered:"Delivered", returned:"Returned", cancelled:"Cancelled" },
}
const COLOR: Record<string,string> = { new:"#38bdf8", calling:"#facc15", confirmed:"#a3e635", ready_to_ship:"#34d399", dispatched:"#818cf8", delivered:"#22c55e", returned:"#fb923c", cancelled:"#f87171" }
const T: Record<Lang, any> = {
  ar: { title:"COD — الطلبات والفلوس", sub:"أكّد بالتيليفون، صيفط، واجمع الفلوس عند التوصيل. كلشي في بلاصة وحدة.", refresh:"تحديث", liveNow:"مباشر", dashSales:"المبيعات — آخر 14 يوم", dashRates:"النسب", dashAff:"أرباح الأفيلييت", dashAlerts:"تنبيهات خاصها خدمة", dashRecent:"آخر الطلبات", dashViewAll:"شوف كلشي", dashOrdersDay:"طلب", loading:"كنحمّل لوحة COD…", error:"وقع مشكل", retry:"عاود المحاولة", all:"الكل", orders:"الطلبات", search:"قلّب بالاسم، التيليفون، المدينة ولا رقم الطلب…", customer:"زبون", phoneRisk:"خطر الهاتف", shipping:"توصيل", called:"عيّطت", call:"اتصال", whatsapp:"واتساب", none:"حتى طلب ما كاين بهاد الفلتر.", kToday:"طلبات اليوم", kTodayH:"طلب جديد دخل اليوم", kConf:"تأكدو", kConfH:"جاهزين ولا في الطريق", kDel:"توصلو وتخلصو", kCash:"فلوس في الطريق", kCashH:"غادي تجمع عند التوصيل", kNet:"الصافي بعد التوصيل",
    analytics:"التحليلات — آخر 14 يوم", sales:"المبيعات", confRate:"نسبة التأكيد", delRate:"نسبة التوصيل", retRate:"نسبة الإرجاع", canRate:"نسبة الإلغاء", aov:"متوسط الطلب", topProducts:"أكثر المنتجات مبيعاً", topCities:"أكثر المدن طلباً",
    customers:"الزبناء", custOrders:"طلب", custDelivered:"توصل", spent:"خلّص", returns:"الإرجاعات", noReturns:"حتى إرجاع ما كاين 🎉",
    products:"المنتجات — الربح والصور", published:"منشور", draft:"مسودة", photos:"صور", needPhotos:"خاص بزاف ديال الصور", price:"ثمن", cost:"كلفة", margin:"هامش", commission:"عمولة", stock:"ستوك", lowStock:"تنبيه ستوك قليل",
    abandoned:"سلال متروكة", visitor:"زائر", product:"منتج", noAbandoned:"حتى سلة متروكة ما كاينة.", settings:"إعدادات COD", freeOver:"توصيل مجاني فوق", sdIncluded:"منتجات الأفيلييت (Stock Dyali + COD Outfit): التوصيل داخل في الثمن (0) ديما", loyalty:"الولاء: نقطة لكل", loyalty2:"نقطة = 10 د.م.",
    bulk:"إجراءات جماعية", selected:"مختار", applyStage:"طبّق المرحلة", exportCsv:"تصدير CSV", printLabel:"الملصق", printBon:"البون", printFacture:"الفاتورة", note:"ملاحظة", addNote:"زيد ملاحظة للطلب",
    tasks:"مهام اليوم", addTask:"زيد مهمة…", add:"زيد", templates:"قوالب واتساب", pay:"الدفع", fulfill:"التنفيذ", channel:"القناة", medusaDetails:"تفاصيل Medusa", codPay:"عند الاستلام", tplConfirm:"تأكيد", tplShipped:"تصيفط", tplDelivered:"توصل",
affTitle:"أرباح الأفيلييت", affEarned:"ربح مؤكد (توصل)", affPending:"كنستنى يتصرف (تأكد/في الطريق)", affInConf:"في التأكيد", affLost:"ضاع في الإرجاع", affCancelled:"ضاع في الإلغاء", affBySource:"حسب المصدر", affByProduct:"حسب المنتج", affPerUnit:"ربح/قطعة", affUnits:"قطعة توصلات", affNote:"الربح كيتحسب غير ملي الطلب كيوصل. اللي تأكد ولا في الطريق هو اللي كنستناو يتصرف.", affUnknown:"قطع بلا عمولة معروفة",
    alertsTitle:"تنبيهات مباشرة", alertsNone:"حتى تنبيه ما كاين 🎉", alNew:"طلب جديد", alUnconf:"ما تأكدش", alOut:"سالا الستوك", alLow:"ستوك قليل", alCart:"سلة متروكة", hours:"ساعة", attempts:"محاولات",
    remindersTitle:"تذكير التأكيد — طلبات ما تأكداتش", remindersNone:"كلشي تأكد 🎉", age:"العمر", waStage:"واتساب حسب المرحلة",
        syncTitle:"مركز المزامنة مع المنصات", syncNote:"طلبات تأكدات وجاهزة تصيفط لـStock Dyali / COD Outfit. التحضير فقط — ما كيتصيفط حتى حاجة بوحدها.", syncReady:"جاهز للمزامنة", syncSent:"تصيفط", syncMark:"علّم كمصيفط", syncCsv:"CSV للمصدر", syncCopy:"انسخ JSON", syncNone:"حتى طلب ما جاهز للمزامنة — أكّد طلبات أولاً.",
    opsTitle:"دفعات التوصيل", carrier:"شركة/موصل التوصيل", createBatch:"صايب دفعة من المختار", batchPrepared:"محضّرة", batchDispatched:"تصيفطات", dispatchNow:"صيفط الدفعة", manifest:"مانيفست CSV", cashTitle:"الكيس والفيرسومون", deliveredCash:"كاش توصّل", versed:"تفرّسا", balanceDue:"باقي خاصو يتفرّسا", inTransit:"في الطريق", addVersement:"زيد فيرسومون", amount:"المبلغ", method:"الطريقة", reference:"مرجع", auditTitle:"سجل النشاط", templatesEdit:"قوالب واتساب — عدّل واحفظ", saveTemplates:"حفظ القوالب", tplCallback:"ما جاوبش", details:"التفاصيل", timeline:"الخط الزمني", callOutcome:"نتيجة المكالمة", ocNoAnswer:"ما جاوبش", ocBusy:"مشغول", ocWrong:"رقم غلط", ocConfirmed:"أكّد", ocRefused:"رفض", ocCallback:"يعاود يعيط", nextCallback:"مكالمة جاية", duplicate:"طلب مكرر", riskScore:"مخاطرة", blacklisted:"محظور", blacklist:"حظر", unblacklist:"حيّد الحظر", custNote:"ملاحظة الزبون", contacted:"تم التواصل", markContacted:"علّم تم التواصل", reportCsv:"تقرير CSV", searchAll:"قلّب في كلشي: طلب، زبون، منتج…", close:"سد", historyEmpty:"مازال حتى حدث — الأحداث كتسجل من دابا", cancelReason:"سبب الإلغاء", batchOf:"دفعة", msgConfirm:(n:string,id:any,total:string)=>`سلام ${n}، معاك لمسة. الطلب #${id} بمبلغ ${total}، الدفع عند الاستلام. واش نأكدو الطلب؟`,
    msgShipped:(n:string,id:any)=>`سلام ${n}، الطلب #${id} تصيفط وغادي يوصلك في 24–48 ساعة. الدفع عند الاستلام.`,
    msgDelivered:(n:string)=>`سلام ${n}، شكراً على ثقتك في لمسة! إلا عجبك المنتج، مرحبا بيك في أي وقت.` },
  fr: { title:"COD — Commandes et argent", sub:"Confirmer par téléphone, expédier, encaisser à la livraison. Tout au même endroit.", refresh:"Actualiser", liveNow:"En direct", dashSales:"Ventes — 14 derniers jours", dashRates:"Taux", dashAff:"Gains affiliation", dashAlerts:"Alertes à traiter", dashRecent:"Commandes récentes", dashViewAll:"Tout voir", dashOrdersDay:"cmd", loading:"Chargement du tableau COD…", error:"Un problème est survenu", retry:"Réessayer", all:"Tout", orders:"Commandes", search:"Rechercher par nom, téléphone, ville ou n°…", customer:"Client", phoneRisk:"Risque tél.", shipping:"Livraison", called:"Appelé", call:"Appeler", whatsapp:"WhatsApp", none:"Aucune commande avec ce filtre.", kToday:"Commandes du jour", kTodayH:"Entrées aujourd'hui", kConf:"Confirmées", kConfH:"Prêtes ou en route", kDel:"Livrées et payées", kCash:"Argent en route", kCashH:"À encaisser à la livraison", kNet:"Net après livraison",
    analytics:"Analyses — 14 derniers jours", sales:"Ventes", confRate:"Taux de confirmation", delRate:"Taux de livraison", retRate:"Taux de retour", canRate:"Taux d'annulation", aov:"Panier moyen", topProducts:"Produits les plus vendus", topCities:"Villes les plus actives",
    customers:"Clients", custOrders:"commande(s)", custDelivered:"livrée(s)", spent:"payé", returns:"Retours", noReturns:"Aucun retour 🎉",
    products:"Produits — marge et photos", published:"Publié", draft:"Brouillon", photos:"photos", needPhotos:"il faut plus de photos", price:"Prix", cost:"Coût", margin:"Marge", commission:"Commission", stock:"Stock", lowStock:"Alerte stock faible",
    abandoned:"Paniers abandonnés", visitor:"Visiteur", product:"produit(s)", noAbandoned:"Aucun panier abandonné.", settings:"Réglages COD", freeOver:"Livraison gratuite dès", sdIncluded:"Affiliation (Stock Dyali + COD Outfit) : livraison incluse dans le prix (0)", loyalty:"Fidélité : 1 point par", loyalty2:"points = 10 DH",
    bulk:"Actions groupées", selected:"sélectionné(s)", applyStage:"Appliquer l'étape", exportCsv:"Exporter CSV", printLabel:"Étiquette", printBon:"Bon", printFacture:"Facture", note:"Note", addNote:"Ajouter une note",
    tasks:"Tâches du jour", addTask:"Ajouter une tâche…", add:"Ajouter", templates:"Modèles WhatsApp", pay:"Paiement", fulfill:"Expédition", channel:"Canal", medusaDetails:"Détails Medusa", codPay:"à la livraison", tplConfirm:"Confirmation", tplShipped:"Expédié", tplDelivered:"Livré",
    affTitle:"Gains affiliation", affEarned:"Gagné (livré)", affPending:"En attente de paiement (confirmé/en route)", affInConf:"En confirmation", affLost:"Perdu en retours", affCancelled:"Perdu en annulations", affBySource:"Par source", affByProduct:"Par produit", affPerUnit:"Gain/pièce", affUnits:"pièces livrées", affNote:"Le gain ne compte qu'à la livraison. Confirmé/en route = en attente de paiement.", affUnknown:"pièces sans commission connue",
    alertsTitle:"Alertes en direct", alertsNone:"Aucune alerte 🎉", alNew:"Nouvelle commande", alUnconf:"Non confirmée", alOut:"Rupture de stock", alLow:"Stock faible", alCart:"Panier abandonné", hours:"h", attempts:"tentatives",
    remindersTitle:"Rappels de confirmation", remindersNone:"Tout est confirmé 🎉", age:"Âge", waStage:"WhatsApp selon l'étape",
    syncTitle:"Centre de synchronisation plateformes", syncNote:"Commandes confirmées prêtes pour Stock Dyali / COD Outfit. Préparation seulement — rien n'est envoyé automatiquement.", syncReady:"Prêt à synchroniser", syncSent:"Envoyé", syncMark:"Marquer envoyé", syncCsv:"CSV par source", syncCopy:"Copier JSON", syncNone:"Aucune commande prête — confirmez d'abord.",
    opsTitle:"Lots d'expédition", carrier:"Transporteur / livreur", createBatch:"Créer un lot (sélection)", batchPrepared:"Préparé", batchDispatched:"Expédié", dispatchNow:"Expédier le lot", manifest:"Manifeste CSV", cashTitle:"Caisse et versements", deliveredCash:"Cash livré", versed:"Versé", balanceDue:"Reste à verser", inTransit:"En route", addVersement:"Ajouter un versement", amount:"Montant", method:"Méthode", reference:"Référence", auditTitle:"Journal d'activité", templatesEdit:"Modèles WhatsApp — modifier et enregistrer", saveTemplates:"Enregistrer les modèles", tplCallback:"Sans réponse", details:"Détails", timeline:"Historique", callOutcome:"Résultat d'appel", ocNoAnswer:"Sans réponse", ocBusy:"Occupé", ocWrong:"Mauvais numéro", ocConfirmed:"Confirmé", ocRefused:"Refusé", ocCallback:"À rappeler", nextCallback:"Prochain appel", duplicate:"Commande répétée", riskScore:"Risque", blacklisted:"Bloqué", blacklist:"Bloquer", unblacklist:"Débloquer", custNote:"Note client", contacted:"Contacté", markContacted:"Marquer contacté", reportCsv:"Rapport CSV", searchAll:"Rechercher partout : commande, client, produit…", close:"Fermer", historyEmpty:"Aucun événement encore — l'historique démarre maintenant", cancelReason:"Motif d'annulation", batchOf:"Lot", msgConfirm:(n:string,id:any,total:string)=>`Bonjour ${n}, LAMSA. Commande #${id} de ${total}, paiement à la livraison. On confirme ?`,
    msgShipped:(n:string,id:any)=>`Bonjour ${n}, commande #${id} expédiée, livraison sous 24–48h. Paiement à la livraison.`,
    msgDelivered:(n:string)=>`Bonjour ${n}, merci pour votre confiance en LAMSA !` },
  en: { title:"COD — Orders & money", sub:"Confirm by phone, ship, collect cash on delivery. Everything in one place.", refresh:"Refresh", liveNow:"Live", dashSales:"Sales — last 14 days", dashRates:"Rates", dashAff:"Affiliate profit", dashAlerts:"Alerts to handle", dashRecent:"Recent orders", dashViewAll:"View all", dashOrdersDay:"orders", loading:"Loading COD dashboard…", error:"Something went wrong", retry:"Retry", all:"All", orders:"Orders", search:"Search name, phone, city or order #…", customer:"Customer", phoneRisk:"Phone risk", shipping:"Shipping", called:"Called", call:"Call", whatsapp:"WhatsApp", none:"No orders with this filter.", kToday:"Orders today", kTodayH:"New today", kConf:"Confirmed", kConfH:"Ready or on the way", kDel:"Delivered & paid", kCash:"Cash on the way", kCashH:"To collect on delivery", kNet:"Net after shipping",
    analytics:"Analytics — last 14 days", sales:"Sales", confRate:"Confirmation rate", delRate:"Delivery rate", retRate:"Return rate", canRate:"Cancel rate", aov:"Average order", topProducts:"Top products", topCities:"Top cities",
    customers:"Customers", custOrders:"order(s)", custDelivered:"delivered", spent:"paid", returns:"Returns", noReturns:"No returns 🎉",
    products:"Products — margin & photos", published:"Published", draft:"Draft", photos:"photos", needPhotos:"needs more photos", price:"Price", cost:"Cost", margin:"Margin", commission:"Commission", stock:"Stock", lowStock:"Low stock alert",
    abandoned:"Abandoned carts", visitor:"Visitor", product:"item(s)", noAbandoned:"No abandoned carts.", settings:"COD settings", freeOver:"Free shipping over", sdIncluded:"Affiliate (Stock Dyali + COD Outfit): delivery included in price (0)", loyalty:"Loyalty: 1 point per", loyalty2:"points = 10 MAD",
    bulk:"Bulk actions", selected:"selected", applyStage:"Apply stage", exportCsv:"Export CSV", printLabel:"Label", printBon:"Receipt", printFacture:"Invoice", note:"Note", addNote:"Add order note",
    tasks:"Today's tasks", addTask:"Add a task…", add:"Add", templates:"WhatsApp templates", pay:"Payment", fulfill:"Fulfillment", channel:"Channel", medusaDetails:"Medusa details", codPay:"cash on delivery", tplConfirm:"Confirm", tplShipped:"Shipped", tplDelivered:"Delivered",
    affTitle:"Affiliate profit", affEarned:"Earned (delivered)", affPending:"Awaiting payout (confirmed/on the way)", affInConf:"In confirmation", affLost:"Lost in returns", affCancelled:"Lost in cancellations", affBySource:"By source", affByProduct:"By product", affPerUnit:"Profit/unit", affUnits:"units delivered", affNote:"Profit counts only when delivered. Confirmed/on the way = awaiting payout.", affUnknown:"units with unknown commission",
    alertsTitle:"Live alerts", alertsNone:"No alerts 🎉", alNew:"New order", alUnconf:"Unconfirmed", alOut:"Out of stock", alLow:"Low stock", alCart:"Abandoned cart", hours:"h", attempts:"attempts",
    remindersTitle:"Confirmation reminders", remindersNone:"All confirmed 🎉", age:"Age", waStage:"WhatsApp by stage",
    syncTitle:"Platform sync center", syncNote:"Confirmed orders ready for Stock Dyali / COD Outfit. Prepare-only — nothing is submitted automatically.", syncReady:"Ready to sync", syncSent:"Sent", syncMark:"Mark sent", syncCsv:"CSV by source", syncCopy:"Copy JSON", syncNone:"No orders ready — confirm orders first.",
    opsTitle:"Dispatch batches", carrier:"Carrier / courier", createBatch:"Create batch from selected", batchPrepared:"Prepared", batchDispatched:"Dispatched", dispatchNow:"Dispatch batch", manifest:"Manifest CSV", cashTitle:"Cash & versements", deliveredCash:"Delivered cash", versed:"Versed", balanceDue:"Balance to verse", inTransit:"In transit", addVersement:"Add versement", amount:"Amount", method:"Method", reference:"Reference", auditTitle:"Activity log", templatesEdit:"WhatsApp templates — edit & save", saveTemplates:"Save templates", tplCallback:"No answer", details:"Details", timeline:"Timeline", callOutcome:"Call outcome", ocNoAnswer:"No answer", ocBusy:"Busy", ocWrong:"Wrong number", ocConfirmed:"Confirmed", ocRefused:"Refused", ocCallback:"Call back", nextCallback:"Next callback", duplicate:"Repeat order", riskScore:"Risk", blacklisted:"Blacklisted", blacklist:"Blacklist", unblacklist:"Unblacklist", custNote:"Customer note", contacted:"Contacted", markContacted:"Mark contacted", reportCsv:"Report CSV", searchAll:"Search everything: order, customer, product…", close:"Close", historyEmpty:"No events yet — history starts now", cancelReason:"Cancel reason", batchOf:"Batch", msgConfirm:(n:string,id:any,total:string)=>`Hi ${n}, LAMSA. Order #${id} for ${total}, cash on delivery. Shall we confirm?`,
    msgShipped:(n:string,id:any)=>`Hi ${n}, order #${id} shipped, arrives in 24–48h. Cash on delivery.`,
    msgDelivered:(n:string)=>`Hi ${n}, thanks for trusting LAMSA!` },
}
let CUR = "د.م."
const money = (n: any) => `${Number(n || 0).toLocaleString("fr-MA", { maximumFractionDigits: 0 })} ${CUR}`
const card: React.CSSProperties = { border:"1px solid rgba(128,128,128,.25)", borderRadius:14, padding:16, background:"rgba(128,128,128,.06)" }
const grid = responsiveGrid
const SECTION: Record<string, Record<Lang,[string,string]>> = {
  dashboard:{ar:["لوحة قيادة COD","نظرة وحدة على الطلبات والفلوس والمهام ديال اليوم."],fr:["Tableau COD","Commandes, argent et tâches du jour en un coup d'œil."],en:["COD Dashboard","Orders, money and today's tasks at a glance."]},
  orders:{ar:["الطلبات","أكّد بالتيليفون، بدّل المرحلة، وصيفط واتساب من نفس البلاصة."],fr:["Commandes","Confirmer, changer d'étape et écrire sur WhatsApp au même endroit."],en:["Orders","Confirm, move stages and message on WhatsApp in one place."]},
  alerts:{ar:["التنبيهات والتذكير","شنو خاصو يتصلّح دابا: طلبات جديدة، تأكيدات متأخرة وسلال متروكة."],fr:["Alertes et rappels","À traiter maintenant : nouvelles commandes, confirmations en retard, paniers abandonnés."],en:["Alerts & reminders","Act now: new orders, late confirmations and abandoned carts."]},
  profits:{ar:["أرباح الأفيلييت","الربح المؤكد واللي كنستناو يتصرف، حسب المصدر والمنتج."],fr:["Gains affiliation","Gains confirmés et en attente, par source et par produit."],en:["Affiliate profit","Earned and awaiting payout, by source and product."]},
  sync:{ar:["مزامنة المنصات","طلبات تأكدات وجاهزة لـStock Dyali وCOD Outfit — تحضير فقط."],fr:["Synchro plateformes","Commandes confirmées prêtes pour Stock Dyali et COD Outfit — préparation seulement."],en:["Platform sync","Confirmed orders ready for Stock Dyali and COD Outfit — prepare only."]},
  analytics:{ar:["التحليلات","المبيعات والنسب وأكثر المنتجات والمدن، آخر 14 يوم."],fr:["Analyses","Ventes, taux, top produits et villes, 14 derniers jours."],en:["Analytics","Sales, rates, top products and cities, last 14 days."]},
  customers:{ar:["الزبناء والإرجاع","شكون شرا، شحال خلّص، والإرجاعات."],fr:["Clients et retours","Qui a acheté, combien payé, et les retours."],en:["Customers & returns","Who bought, how much they paid, and returns."]},
  ops:{ar:["العمليات والفلوس","دفعات التوصيل، تسوية الكاش والفيرسومون، القوالب وسجل النشاط."],fr:["Opérations et caisse","Lots d'expédition, caisse et versements, modèles et journal."],en:["Operations & cash","Dispatch batches, cash reconciliation, templates and activity log."]},
  products:{ar:["المنتجات","الربح والصور والستوك ديال كل منتج."],fr:["Produits et stock","Marge, photos et stock de chaque produit."],en:["Products & stock","Margin, photos and stock per product."]},
}
const wa = (phone:string, text?:string) => `https://wa.me/212${String(phone).replace(/\D/g,"").replace(/^212/,"").replace(/^0/,"")}${text ? `?text=${encodeURIComponent(text)}` : ""}`
const stageMsg = (t:any, o:any) => {
  const n = o.name || t.customer
  switch (o.stage) {
    case "confirmed": return t.msgConfirm(n, o.display_id, money(o.total))
    case "ready_to_ship": case "dispatched": return t.msgShipped(n, o.display_id)
    case "delivered": return t.msgDelivered(n)
    default: return t.msgConfirm(n, o.display_id, money(o.total))
  }
}

const renderTpl = (tpl:string, t:any, o:any) => String(tpl||"")
  .split("{name}").join(o.name||t.customer).split("{id}").join(String(o.display_id)).split("{total}").join(money(o.total))
const STATUS_T: Record<Lang, Record<string,string>> = {
  ar: { not_paid:"غير مدفوع", paid:"مدفوع", captured:"مقبوض", authorized:"مصرّح", partially_paid:"مدفوع جزئياً", partially_captured:"مقبوض جزئياً", refunded:"مرجوع", canceled:"ملغى", not_fulfilled:"ما تصيفطش", fulfilled:"تصيفط", partially_fulfilled:"تصيفط جزئياً", shipped:"في الطريق", partially_shipped:"تصيفط جزئياً", delivered:"توصل", partially_delivered:"توصل جزئياً", pending:"قيد الانتظار", completed:"كامل", draft:"مسودة", requires_action:"خاص إجراء", awaiting:"كنستناو" },
  fr: { not_paid:"Non payé", paid:"Payé", captured:"Encaissé", authorized:"Autorisé", partially_paid:"Partiellement payé", refunded:"Remboursé", canceled:"Annulé", not_fulfilled:"Non expédié", fulfilled:"Expédié", partially_fulfilled:"Partiellement expédié", shipped:"En route", delivered:"Livré", pending:"En attente", completed:"Terminé", draft:"Brouillon", requires_action:"Action requise", awaiting:"En attente" },
  en: { not_paid:"Not paid", paid:"Paid", captured:"Captured", authorized:"Authorized", partially_paid:"Partially paid", refunded:"Refunded", canceled:"Canceled", not_fulfilled:"Not fulfilled", fulfilled:"Fulfilled", partially_fulfilled:"Partially fulfilled", shipped:"Shipped", delivered:"Delivered", pending:"Pending", completed:"Completed", draft:"Draft", requires_action:"Requires action", awaiting:"Awaiting" },
}
const statusLabel = (lang: Lang, v: any) => v ? (STATUS_T[lang][String(v)] || String(v)) : "—"

const LIVE_T: Record<Lang, any> = {
  ar: { title:"Node مباشرة — الزوار والبحث والخادم", viewers:"زوار دابا", views:"مشاهدات المنتجات", topViewed:"الأكثر مشاهدة", topSearches:"أكثر ما تقلب عليه", server:"الخادم", uptime:"مدة التشغيل", memory:"الذاكرة", index:"فهرس البحث", cache:"ذاكرة البحث", empty:"مازال حتى نشاط — افتح المتجر وتصفح" },
  fr: { title:"Node en direct — visiteurs, recherche, serveur", viewers:"Visiteurs maintenant", views:"Vues produits", topViewed:"Les plus vus", topSearches:"Recherches fréquentes", server:"Serveur", uptime:"Uptime", memory:"Mémoire", index:"Index recherche", cache:"Cache recherche", empty:"Aucune activité encore — ouvrez le magasin" },
  en: { title:"Node live — visitors, search, server", viewers:"Visitors now", views:"Product views", topViewed:"Most viewed", topSearches:"Top searches", server:"Server", uptime:"Uptime", memory:"Memory", index:"Search index", cache:"Search cache", empty:"No activity yet — open the store and browse" },
}
const LivePanel = ({ lang }: { lang: Lang }) => {
  const lt = LIVE_T[lang]
  const [live, setLive] = useState<any>(null)
  useEffect(() => {
    let stop = false
    const load = () => fetch("/admin/live", { credentials:"include" }).then(r => r.ok ? r.json() : null).then(d => { if (!stop) setLive(d) }).catch(() => {})
    load()
    const id = setInterval(load, 5000)
    return () => { stop = true; clearInterval(id) }
  }, [])
  if (!live) return null
  const srv = live.server || {}
  const up = srv.process_uptime_s || 0
  const upText = up >= 3600 ? `${Math.floor(up/3600)}h ${Math.floor(up%3600/60)}m` : `${Math.floor(up/60)}m ${up%60}s`
  return (
    <Container>
      <Heading level="h2">{lt.title}</Heading>
      <div style={{ ...grid(170), marginTop:14 }}>
        <div style={{ ...card, borderTop:"3px solid #ccff00" }}><Text size="small">🟢 {lt.viewers}</Text><div style={{ fontSize:26, fontWeight:800 }}>{live.viewers_now}</div><Text size="small">{(live.pages_now||[]).join(" · ")}</Text></div>
        <div style={{ ...card, borderTop:"3px solid #ccff00" }}><Text size="small">👁 {lt.views}</Text><div style={{ fontSize:26, fontWeight:800 }}>{live.total_views}</div></div>
        <div style={{ ...card, borderTop:"3px solid #ccff00" }}><Text size="small">{lt.server} · Node {srv.node}</Text><div style={{ fontSize:18, fontWeight:800 }}>{lt.uptime}: {upText}</div><Text size="small">{lt.memory}: {srv.memory_mb}MB · heap {srv.heap_mb}MB</Text></div>
        <div style={{ ...card, borderTop:"3px solid #ccff00" }}><Text size="small">{lt.index}</Text><div style={{ fontSize:26, fontWeight:800 }}>{srv.search_index_size}</div><Text size="small">{lt.cache}: {srv.search_cache_hits} hits / {srv.search_cache_misses} builds · SSE {srv.sse_listeners}</Text></div>
      </div>
      <div style={{ ...grid(260), marginTop:12 }}>
        <div style={card}><Text weight="plus">{lt.topViewed}</Text>{(live.top_viewed||[]).length ? live.top_viewed.slice(0,5).map((v:any)=>(<div key={v.id} style={{ display:"flex", justifyContent:"space-between", gap:8 }}><span>{v.title}</span><b>{v.count}</b></div>)) : <Text size="small">{lt.empty}</Text>}</div>
        <div style={card}><Text weight="plus">{lt.topSearches}</Text>{(live.top_searches||[]).length ? live.top_searches.slice(0,5).map((x:any)=>(<div key={x.q} style={{ display:"flex", justifyContent:"space-between", gap:8 }}><span>{x.q}</span><b>{x.count}</b></div>)) : <Text size="small">{lt.empty}</Text>}</div>
      </div>
    </Container>
  )
}

const CodPage = ({ section = "dashboard" }: { section?: string } = {}) => {
  const show = (...xs: string[]) => xs.includes(section)
  const [lang, setLang] = useState<Lang>(() => (typeof localStorage !== "undefined" && (localStorage.getItem("cod_admin_lang") as Lang)) || "ar")
  const t = T[lang]; CUR = lang === "ar" ? "د.م." : lang === "fr" ? "DH" : "MAD"; const dir = lang === "ar" ? "rtl" : "ltr"
  useEffect(() => { const on = (e:any) => { if (["ar","fr","en"].includes(e.detail)) setLang(e.detail) }; window.addEventListener("lamsa-lang", on); return () => window.removeEventListener("lamsa-lang", on) }, [])
  const [data, setData] = useState<any>(null); const [err, setErr] = useState("")
  const [q, setQ] = useState(""); const [stageFilter, setStageFilter] = useState("all"); const [busy, setBusy] = useState("")
  const [checked, setChecked] = useState<Record<string,boolean>>({}); const [bulkStage, setBulkStage] = useState("confirmed")
  const [tasks, setTasks] = useState<any[]>(() => { try { return JSON.parse(localStorage.getItem("cod_admin_tasks") || "[]") } catch { return [] } })
  const [newTask, setNewTask] = useState("")
  const [detailId, setDetailId] = useState<string|null>(null)
  const [palette, setPalette] = useState(false); const [paletteQ, setPaletteQ] = useState("")
  const [carrier, setCarrier] = useState(""); const [vers, setVers] = useState({ amount:"", method:"cash", reference:"" })
  const [tplDraft, setTplDraft] = useState<any>(null)
  useEffect(() => { const onKey = (e:any) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette(v => !v) }
    if (e.key === "Escape") { setPalette(false); setDetailId(null) } }
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey) }, [])
  const saveTasks = (x:any[]) => { setTasks(x); try { localStorage.setItem("cod_admin_tasks", JSON.stringify(x)) } catch {} }
  const load = (silent = false) => fetch("/admin/cod", { credentials:"include" })
    .then(async r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() })
    .then(d => { setData(d); setErr("") }).catch(e => { if (!silent) setErr(String(e)) })
  // Real-time: silent auto-refresh every 7s + on focus/visibility, no reload,
  // filters and scroll are preserved because only data state changes.
  useEffect(() => {
    load()
    const id = setInterval(() => { if (!document.hidden) load(true) }, 7000)
    const onWake = () => load(true)
    window.addEventListener("focus", onWake)
    document.addEventListener("visibilitychange", onWake)
    return () => { clearInterval(id); window.removeEventListener("focus", onWake); document.removeEventListener("visibilitychange", onWake) }
  }, [])
  const post = async (body:any) => {
    const r = await fetch("/admin/cod", { method:"POST", credentials:"include", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(body) })
    if (!r.ok) throw new Error(`HTTP ${r.status}`); await load()
  }
  const update = async (order_id:string, patch:any) => { setBusy(order_id); try { await post({ order_id, ...patch }) } catch(e){ setErr(String(e)) } finally { setBusy("") } }
  const orders = useMemo(() => {
    if (!data) return []; const needle = q.trim().toLowerCase()
    return data.orders.filter((o:any) => (stageFilter==="all" || o.stage===stageFilter) &&
      (!needle || [o.name,o.phone,o.city,String(o.display_id)].join(" ").toLowerCase().includes(needle)))
  }, [data,q,stageFilter])
  const selectedIds = Object.keys(checked).filter(id => checked[id])
  const exportCsv = () => {
    const rows = [["order","name","phone","city","stage","total_mad","shipping_mad","items","date"],
      ...orders.map((o:any)=>[o.display_id,o.name,o.phone,o.city,o.stage,o.total,o.shipping,(o.items||[]).join(" | "),o.created_at])]
    const csv = rows.map(r=>r.map((c:any)=>`"${String(c??"").replace(/"/g,'""')}"`).join(",")).join("\n")
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv"})); a.download = "casa-jemla-cod-orders.csv"; a.click()
  }
  const docOrder = (o:any) => ({ display_id:o.display_id, created_at:o.created_at, name:o.name, phone:o.phone, city:o.city,
    address:o.address, quartier:o.quartier, notes:o.notes, total:o.total, shipping:o.shipping,
    items:(o.item_details?.length ? o.item_details : (o.items||[]).map((x:string)=>({title:x,quantity:1,unit_price:0})))
      .map((i:any)=>({ title:i.title, quantity:i.quantity, unit_price:i.unit_price })) })
  if (err && !data) return <Container dir={dir}><Heading>{t.error}</Heading><Text>{err}</Text><Button onClick={load}>{t.retry}</Button></Container>
  if (!data) return <Container dir={dir}><Text>{t.loading}</Text></Container>
  const today = new Date().toDateString()
  const kpis = [
    { label:t.kToday, value:data.orders.filter((o:any)=>new Date(o.created_at).toDateString()===today).length, hint:t.kTodayH },
    { label:t.kConf, value:(data.stage_counts.confirmed||0)+(data.stage_counts.ready_to_ship||0)+(data.stage_counts.dispatched||0), hint:t.kConfH },
    { label:t.kDel, value:data.stage_counts.delivered||0, hint:money(data.ledger.delivered_total) },
    { label:t.kCash, value:money(data.ledger.cash_to_collect), hint:t.kCashH },
    { label:t.kNet, value:money(data.ledger.net_after_shipping), hint:`${t.shipping}: ${money(data.ledger.delivered_shipping)}` },
  ]
  const products = data.products.filter((p:any)=>p.status==="published"||p.photo_warning||p.commission_mad||p.supplier)
  const an = data.analytics || { days:[], rates:{}, top_products:[], top_cities:[] }
  const maxSales = Math.max(1, ...an.days.map((d:any)=>d.sales))
  const returns = data.orders.filter((o:any)=>o.stage==="returned")

  return (
    <div dir={dir} className="lamsa-full" style={fullRoot}>
      <FullWidthStyle />
      <div className="lamsa-hero" style={{ borderRadius:20, padding:"26px 28px", color:"#f5f5f0", background:"radial-gradient(600px 220px at 85% -40px, rgba(204,255,0,.28), transparent 60%), linear-gradient(135deg,#101014,#1b1b22 60%,#141a08)", border:"1px solid rgba(204,255,0,.35)", boxShadow:"0 18px 44px rgba(0,0,0,.35)" }}>
        <div style={{ display:"flex", justifyContent:"space-between", gap:12, flexWrap:"wrap", alignItems:"flex-start" }}>
          <div>
            <div style={{ letterSpacing:3, fontSize:11, fontWeight:800, color:"#ccff00" }}>LAMSA · COD</div>
            <div className="lamsa-hero-title" style={{ fontSize:30, fontWeight:900, lineHeight:1.25, marginTop:6 }}>{(SECTION[section]||SECTION.dashboard)[lang][0]}</div>
            <div style={{ opacity:.78, marginTop:4, fontSize:14 }}>{(SECTION[section]||SECTION.dashboard)[lang][1]}</div>
          </div>
          <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
            {!!data.alerts?.length && <a href="/app/cod-alerts" style={{ textDecoration:"none" }}><Badge color="red">{data.alerts.length}</Badge></a>}
            <span style={{ display:"inline-flex", gap:7, alignItems:"center", fontSize:12, fontWeight:800, color:"#ccff00" }}><span style={{ width:9, height:9, borderRadius:99, background:"#22c55e", boxShadow:"0 0 0 4px rgba(34,197,94,.25)" }} />{t.liveNow}</span>
          </div>
        </div>
        {section==="dashboard" && (<>
        <div style={{ ...grid(180), marginTop:20 }}>
          {kpis.map(k => (<div key={k.label} style={{ borderRadius:16, padding:"16px 18px", background:"rgba(255,255,255,.055)", border:"1px solid rgba(255,255,255,.12)", borderTop:"3px solid #ccff00" }}><div style={{ fontSize:12, opacity:.75 }}>{k.label}</div><div style={{ fontSize:30, fontWeight:900, lineHeight:1.3 }}>{k.value}</div><div style={{ fontSize:12, opacity:.65 }}>{k.hint}</div></div>))}
        </div>
        <div style={{ display:"grid", gap:7, marginTop:18 }}>
          {STAGES.map(st => { const n=data.stage_counts[st]||0; const pct=data.orders.length?Math.round(n/data.orders.length*100):0; return (
            <a key={st} href="/app/cod-orders" className="lamsa-stage-row" style={{ color:"inherit", textDecoration:"none", fontSize:13 }}>
              <span style={{ fontWeight:700 }}>{STAGE[lang][st]}</span>
              <span style={{ height:9, borderRadius:99, background:"rgba(255,255,255,.12)", overflow:"hidden" }}><span style={{ display:"block", height:"100%", width:`${pct}%`, background:COLOR[st], borderRadius:99 }} /></span>
              <strong>{n}</strong>
            </a>)})}
        </div>
        </>)}
      </div>

      {show("dashboard") && (
      <Container>
        <div style={{ display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap", alignItems:"center" }}>
          <Heading level="h2">{t.cashTitle}</Heading>
          <a href="/app/cod-ops" style={{ fontSize:12, textDecoration:"underline" }}>{t.dashViewAll} · Ctrl+K</a>
        </div>
        <div style={{ ...grid(170), marginTop:12 }}>
          {[[t.balanceDue, money(data.cash?.balance_due), "#facc15"],[t.inTransit, money(data.cash?.in_transit), "#818cf8"],
            [t.opsTitle, (data.ops?.batches||[]).filter((b:any)=>b.status!=="dispatched").length, "#a3e635"],
            [t.auditTitle, (data.ops?.audit||[]).length, "#38bdf8"]].map(([l,v,c]:any)=>(
            <a key={l} href="/app/cod-ops" style={{ ...card, borderTop:`3px solid ${c}`, color:"inherit", textDecoration:"none" }}>
              <Text size="small">{l}</Text><div style={{ fontSize:22, fontWeight:800 }}>{v}</div></a>
          ))}
        </div>
      </Container>)}
      {show("dashboard") && <PowerPanel lang={lang} />}
      {show("dashboard") && <LivePanel lang={lang} />}
      {show("dashboard") && (
      <div style={{ display:"grid", gap:16 }}>
        <Container>
          <div style={{ display:"flex", justifyContent:"space-between", gap:10, flexWrap:"wrap", alignItems:"center" }}>
            <Heading level="h2">{t.dashSales}</Heading>
            <Button size="small" variant="secondary" onClick={()=>{
              const rows=[["date","orders","sales_mad","delivered"],...an.days.map((d:any)=>[d.date,d.orders,d.sales,d.delivered]),
                [],["metric","value"],["confirmation_%",an.rates.confirmation],["delivery_%",an.rates.delivery],["return_%",an.rates.return_rate],["cancel_%",an.rates.cancel_rate],["aov_mad",an.rates.aov]]
              const csv=rows.map((r:any[])=>r.map((c:any)=>`"${String(c??"").replace(/"/g,'""')}"`).join(",")).join("\n")
              const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv"})); a.download="lamsa-report.csv"; a.click()
            }}>{t.reportCsv}</Button>
            <Text size="small">{money(an.days.reduce((a:number,d:any)=>a+d.sales,0))} · {an.days.reduce((a:number,d:any)=>a+d.orders,0)} {t.dashOrdersDay}</Text>
          </div>
          <div style={{ display:"flex", gap:6, alignItems:"flex-end", height:170, marginTop:16, direction:"ltr" }}>
            {an.days.map((d:any) => (
              <div key={d.date} title={`${d.date} · ${d.orders} · ${money(d.sales)}`} style={{ flex:1, display:"grid", gap:5, justifyItems:"center", minWidth:0 }}>
                <span style={{ fontSize:10, fontWeight:800, color:"#a3c400" }}>{d.sales ? Math.round(d.sales) : ""}</span>
                <div style={{ width:"100%", maxWidth:52, height:Math.max(4, d.sales/maxSales*118), background:d.orders?"linear-gradient(180deg,#ccff00,#7aa500)":"rgba(128,128,128,.25)", borderRadius:"7px 7px 0 0" }} />
                <span style={{ fontSize:10, opacity:.7 }}>{d.date.slice(8)}/{d.date.slice(5,7)}</span>
                <span style={{ fontSize:10, opacity:.55 }}>{d.orders} {t.dashOrdersDay}</span>
              </div>
            ))}
          </div>
        </Container>

        <div style={grid(320)}>
          <Container>
            <Heading level="h2">{t.dashRates}</Heading>
            <div style={{ display:"grid", gap:12, marginTop:14 }}>
              {[[t.confRate,an.rates.confirmation??0,"#a3e635"],[t.delRate,an.rates.delivery??0,"#22c55e"],[t.retRate,an.rates.return_rate??0,"#fb923c"],[t.canRate,an.rates.cancel_rate??0,"#f87171"]].map(([l,v,c]:any)=>(
                <div key={l}>
                  <div style={{ display:"flex", justifyContent:"space-between", fontSize:13 }}><span>{l}</span><strong>{v}%</strong></div>
                  <div style={{ height:10, borderRadius:99, background:"rgba(128,128,128,.18)", overflow:"hidden", marginTop:5 }}>
                    <div style={{ height:"100%", width:`${Math.min(100,v)}%`, background:c, borderRadius:99 }} />
                  </div>
                </div>
              ))}
              <div style={{ display:"flex", justifyContent:"space-between", borderTop:"1px solid rgba(128,128,128,.25)", paddingTop:10 }}>
                <Text size="small">{t.aov}</Text><strong>{money(an.rates.aov)}</strong>
              </div>
            </div>
          </Container>

          {!!data.affiliate && (
          <Container>
            <div style={{ display:"flex", justifyContent:"space-between", gap:10, alignItems:"center" }}>
              <Heading level="h2">{t.dashAff}</Heading>
              <a href="/app/cod-profits" style={{ fontSize:12, textDecoration:"underline" }}>{t.dashViewAll}</a>
            </div>
            <div style={{ ...grid(140), marginTop:14 }}>
              {[[t.affEarned,data.affiliate.total.earned,"#22c55e"],[t.affPending,data.affiliate.total.pending,"#facc15"],[t.affInConf,data.affiliate.total.in_confirmation,"#38bdf8"]].map(([l,v,c]:any)=>(
                <div key={l} style={{ ...card, borderTop:`3px solid ${c}` }}><Text size="small">{l}</Text><div style={{ fontSize:22, fontWeight:900 }}>{money(v)}</div></div>
              ))}
            </div>
            <div style={{ display:"grid", gap:6, marginTop:12 }}>
              {data.affiliate.by_source.slice(0,4).map((x:any)=>(
                <div key={x.source} style={{ display:"flex", justifyContent:"space-between", gap:8 }}>
                  <Text size="small"><strong>{x.source}</strong> · {x.units_delivered} {t.affUnits}</Text>
                  <Text size="small">✅ {money(x.earned)} · ⏳ {money(x.pending)}</Text>
                </div>
              ))}
            </div>
          </Container>)}

          <Container>
            <div style={{ display:"flex", justifyContent:"space-between", gap:10, alignItems:"center" }}>
              <Heading level="h2">{t.dashAlerts} ({data.alerts?.length || 0})</Heading>
              <a href="/app/cod-alerts" style={{ fontSize:12, textDecoration:"underline" }}>{t.dashViewAll}</a>
            </div>
            <div style={{ display:"grid", gap:8, marginTop:14 }}>
              {(data.alerts||[]).slice(0,6).map((a:any,i:number)=>(
                <div key={i} style={{ ...card, padding:11, borderInlineStart:`4px solid ${a.type==="new_order"?"#38bdf8":a.type==="unconfirmed"?"#facc15":a.type==="abandoned_cart"?"#818cf8":"#f87171"}` }}>
                  <Text size="small"><strong>{a.type==="new_order"?t.alNew:a.type==="unconfirmed"?t.alUnconf:a.type==="out_of_stock"?t.alOut:a.type==="low_stock"?t.alLow:t.alCart}</strong>
                  {a.display_id?` · #${a.display_id} ${a.name||""} · ${money(a.total)}`:""}
                  {a.age_hours!=null?` · ${a.age_hours} ${t.hours}`:""}
                  {a.title?` · ${a.title} (${a.stock})`:""}
                  {a.items?` · ${a.phone||a.email||t.visitor}`:""}</Text>
                </div>
              ))}
              {!data.alerts?.length && <Text size="small">{t.alertsNone}</Text>}
            </div>
          </Container>
        </div>

        <div style={grid(320)}>
          <Container>
            <Heading level="h2">{t.topProducts}</Heading>
            <div style={{ display:"grid", gap:9, marginTop:14 }}>
              {an.top_products.slice(0,6).map((x:any,i:number)=>(
                <div key={x.name}>
                  <div style={{ display:"flex", justifyContent:"space-between", gap:8, fontSize:13 }}><span>{i+1}. {x.name}</span><strong>{x.count}</strong></div>
                  <div style={{ height:8, borderRadius:99, background:"rgba(128,128,128,.18)", overflow:"hidden", marginTop:4 }}>
                    <div style={{ height:"100%", width:`${Math.round(x.count/Math.max(1,an.top_products[0]?.count||1)*100)}%`, background:"#ccff00", borderRadius:99 }} />
                  </div>
                </div>
              ))}
              {!an.top_products.length && <Text size="small">—</Text>}
            </div>
          </Container>
          <Container>
            <Heading level="h2">{t.topCities}</Heading>
            <div style={{ display:"grid", gap:9, marginTop:14 }}>
              {an.top_cities.slice(0,6).map((x:any,i:number)=>(
                <div key={x.name}>
                  <div style={{ display:"flex", justifyContent:"space-between", gap:8, fontSize:13 }}><span>{i+1}. {x.name}</span><strong>{x.count}</strong></div>
                  <div style={{ height:8, borderRadius:99, background:"rgba(128,128,128,.18)", overflow:"hidden", marginTop:4 }}>
                    <div style={{ height:"100%", width:`${Math.round(x.count/Math.max(1,an.top_cities[0]?.count||1)*100)}%`, background:"#38bdf8", borderRadius:99 }} />
                  </div>
                </div>
              ))}
              {!an.top_cities.length && <Text size="small">—</Text>}
            </div>
          </Container>
          <Container>
            <div style={{ display:"flex", justifyContent:"space-between", gap:10, alignItems:"center" }}>
              <Heading level="h2">{t.dashRecent}</Heading>
              <a href="/app/cod-orders" style={{ fontSize:12, textDecoration:"underline" }}>{t.dashViewAll}</a>
            </div>
            <div style={{ display:"grid", gap:8, marginTop:14 }}>
              {data.orders.slice(0,6).map((o:any)=>(
                <a key={o.id} href="/app/cod-orders" style={{ ...card, padding:11, display:"flex", justifyContent:"space-between", gap:8, alignItems:"center", color:"inherit", textDecoration:"none" }}>
                  <span style={{ fontSize:13 }}><strong>#{o.display_id} · {o.name||t.customer}</strong><br /><span style={{ opacity:.7 }}>{o.city} · {(o.items||[]).join("، ")}</span></span>
                  <span style={{ textAlign:"end" }}><strong>{money(o.total)}</strong><br /><Badge style={{ background:COLOR[o.stage], color:"#111" }}>{STAGE[lang][o.stage]}</Badge></span>
                </a>
              ))}
              {!data.orders.length && <Text size="small">{t.none}</Text>}
            </div>
          </Container>
        </div>
      </div>)}


      {show("alerts") && (<>
      <Container>
        <Heading level="h2">{t.alertsTitle} ({data.alerts?.length || 0})</Heading>
        <div style={{ display:"grid", gap:8, marginTop:12 }}>
          {(data.alerts||[]).map((a:any,i:number)=>(
            <div key={i} style={{ ...card, padding:12, display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap", borderInlineStart:`4px solid ${a.type==="new_order"?"#38bdf8":a.type==="unconfirmed"?"#facc15":a.type==="abandoned_cart"?"#818cf8":"#f87171"}` }}>
              <Text size="small"><strong>{a.type==="new_order"?t.alNew:a.type==="unconfirmed"?t.alUnconf:a.type==="out_of_stock"?t.alOut:a.type==="low_stock"?t.alLow:t.alCart}</strong>
              {a.display_id?` · #${a.display_id} ${a.name||""} ${a.city||""} · ${money(a.total)}`:""}
              {a.age_hours!=null?` · ${a.age_hours} ${t.hours} · ${a.call_attempts} ${t.attempts}`:""}
              {a.title?` · ${a.title} (${a.stock})`:""}
              {a.items?` · ${a.phone||a.email||t.visitor} · ${a.items} ${t.product}`:""}</Text>
              {!!a.phone && <a href={wa(a.phone)} target="_blank" rel="noreferrer">{t.whatsapp}</a>}
            </div>
          ))}
          {!data.alerts?.length && <Text size="small">{t.alertsNone}</Text>}
        </div>
      </Container>

      </>)}

      {show("profits") && (<>
      {!!data.affiliate && (
      <Container>
        <Heading level="h2">{t.affTitle}</Heading>
        <div style={{ ...grid(170), marginTop:14 }}>
          {[[t.affEarned, data.affiliate.total.earned, "#22c55e"],[t.affPending, data.affiliate.total.pending, "#facc15"],[t.affInConf, data.affiliate.total.in_confirmation, "#38bdf8"],[t.affLost, data.affiliate.total.lost_returned, "#fb923c"],[t.affCancelled, data.affiliate.total.lost_cancelled, "#f87171"]].map(([l,v,c]:any)=>(
            <div key={l} style={{ ...card, borderTop:`3px solid ${c}` }}><Text size="small">{l}</Text><div style={{ fontSize:24, fontWeight:800 }}>{money(v)}</div></div>
          ))}
        </div>
        <Text size="small" style={{ marginTop:8 }}>{t.affNote}{data.affiliate.unknown_profit_units?` · ${data.affiliate.unknown_profit_units} ${t.affUnknown}`:""}</Text>
        <div style={{ ...grid(300), marginTop:12 }}>
          <div style={card}><strong>{t.affBySource}</strong>
            {data.affiliate.by_source.map((x:any)=>(
              <div key={x.source} style={{ display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
                <Text size="small"><strong>{x.source}</strong> · {x.units_delivered} {t.affUnits}</Text>
                <Text size="small">✅ {money(x.earned)} · ⏳ {money(x.pending)} · ↩️ {money(x.lost_returned)}</Text>
              </div>))}
            {!data.affiliate.by_source.length && <Text size="small">—</Text>}
          </div>
          <div style={card}><strong>{t.affByProduct}</strong>
            {data.affiliate.by_product.slice(0,10).map((x:any)=>(
              <div key={x.id} style={{ display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
                <Text size="small">{x.title} <span style={{ opacity:.65 }}>({x.source} · {t.affPerUnit} {money(x.profit_per_unit)})</span></Text>
                <Text size="small">✅ {money(x.earned)} · ⏳ {money(x.pending)}</Text>
              </div>))}
            {!data.affiliate.by_product.length && <Text size="small">—</Text>}
          </div>
        </div>
      </Container>)}

      </>)}

      {show("alerts") && (<>
      <Container>
        <Heading level="h2">{t.remindersTitle} ({data.reminders?.length || 0})</Heading>
        <div style={{ display:"grid", gap:8, marginTop:12 }}>
          {(data.reminders||[]).map((o:any)=>(
            <div key={o.id} style={{ ...card, padding:12, display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap", alignItems:"center" }}>
              <Text size="small"><strong>#{o.display_id} · {o.name||t.customer}</strong> · {o.city} · {money(o.total)} · {t.age}: {o.age_hours} {t.hours} · {o.call_attempts} {t.attempts}</Text>
              <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                {!!o.phone && <a href={`tel:${o.phone}`}><Button size="small" variant="secondary">{t.call}</Button></a>}
                {!!o.phone && <a href={wa(o.phone, stageMsg(t,o))} target="_blank" rel="noreferrer"><Button size="small" style={{ background:"#22c55e", color:"#fff" }}>{t.whatsapp}</Button></a>}
                <Button size="small" onClick={()=>setDetailId(o.id)}>{t.details}</Button>
                <Button size="small" variant="secondary" disabled={busy===o.id} onClick={()=>update(o.id,{ call_attempts:o.call_attempts+1 })}>{t.called} ({o.call_attempts})</Button>
              </div>
            </div>
          ))}
          {!data.reminders?.length && <Text size="small">{t.remindersNone}</Text>}
        </div>
      </Container>



      </>)}

      {show("ops","sync") && (<>
      <Container>
        <Heading level="h2">{t.syncTitle} ({(data.sync_queue||[]).filter((x:any)=>!x.sync_sent_at).length})</Heading>
        <Text size="small">{t.syncNote}</Text>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginTop:10 }}>
          {[...new Set((data.sync_queue||[]).map((x:any)=>x.source))].map((src:any)=>(
            <Button key={src} size="small" variant="secondary" onClick={()=>{
              const rows=(data.sync_queue||[]).filter((x:any)=>x.source===src)
              const csv=[["order","source","name","phone","city","address","quartier","product","quantity","unit_price_mad","total_mad","payment"],
                ...rows.flatMap((x:any)=>x.items.map((i:any)=>[x.display_id,x.source,x.customer.name,x.customer.phone,x.customer.city,x.customer.address,x.customer.quartier,i.product,i.quantity,i.unit_price_mad,x.total_mad,x.payment]))]
                .map((r:any[])=>r.map((c:any)=>`"${String(c??"").replace(/"/g,'""')}"`).join(",")).join("\n")
              const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv"})); a.download=`lamsa-sync-${src}.csv`; a.click()
            }}>{t.syncCsv}: {src}</Button>
          ))}
        </div>
        <div style={{ display:"grid", gap:8, marginTop:12 }}>
          {(data.sync_queue||[]).map((x:any,i:number)=>(
            <div key={i} style={{ ...card, padding:12, display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap", alignItems:"center", opacity:x.sync_sent_at?.65:1 }}>
              <Text size="small"><strong>#{x.display_id} · {x.source}</strong> · {x.customer.name} · {x.customer.phone} · {x.customer.city} · {x.items.map((i:any)=>`${i.product} ×${i.quantity}`).join("، ")} · {money(x.total_mad)} · {x.sync_sent_at?`✅ ${t.syncSent}`:t.syncReady}</Text>
              <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                <Button size="small" variant="secondary" onClick={()=>navigator.clipboard?.writeText(JSON.stringify(x,null,2))}>{t.syncCopy}</Button>
                {!x.sync_sent_at && <Button size="small" onClick={()=>post({ order_id:x.order_id, mark_sync:true })}>{t.syncMark}</Button>}
              </div>
            </div>
          ))}
          {!data.sync_queue?.length && <Text size="small">{t.syncNone}</Text>}
        </div>
      </Container>

      </>)}

      {show("analytics") && (<>
      <Container>
        <div style={{ display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap", alignItems:"center" }}>
          <Heading level="h2">{t.analytics}</Heading>
          <Button size="small" variant="secondary" onClick={()=>{
            const rows=[["date","orders","sales_mad","delivered"],...an.days.map((d:any)=>[d.date,d.orders,d.sales,d.delivered]),
              [],["metric","value"],["confirmation_%",an.rates.confirmation],["delivery_%",an.rates.delivery],["return_%",an.rates.return_rate],["cancel_%",an.rates.cancel_rate],["aov_mad",an.rates.aov]]
            const csv=rows.map((r:any[])=>r.map((c:any)=>`"${String(c??"").replace(/"/g,'""')}"`).join(",")).join("\n")
            const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv"})); a.download="lamsa-report.csv"; a.click()
          }}>{t.reportCsv}</Button>
        </div>
        <div style={{ display:"flex", gap:6, alignItems:"flex-end", height:120, marginTop:14, direction:"ltr" }}>
          {an.days.map((d:any) => (
            <div key={d.date} title={`${d.date} · ${d.orders} · ${money(d.sales)}`} style={{ flex:1, display:"grid", gap:4, justifyItems:"center" }}>
              <div style={{ width:"100%", maxWidth:36, height:Math.max(4, d.sales/maxSales*88), background:"#ccff00", borderRadius:"6px 6px 0 0" }} />
              <span style={{ fontSize:10, opacity:.7 }}>{d.date.slice(8)}</span>
            </div>
          ))}
        </div>
        <div style={{ ...grid(150), marginTop:14 }}>
          {[[t.confRate,`${an.rates.confirmation??0}%`],[t.delRate,`${an.rates.delivery??0}%`],[t.retRate,`${an.rates.return_rate??0}%`],[t.canRate,`${an.rates.cancel_rate??0}%`],[t.aov,money(an.rates.aov)]].map(([l,v]:any)=>(
            <div key={l} style={card}><Text size="small">{l}</Text><div style={{ fontSize:22, fontWeight:800 }}>{v}</div></div>
          ))}
        </div>
        <div style={{ ...grid(280), marginTop:12 }}>
          <div style={card}><strong>{t.topProducts}</strong>{an.top_products.map((p:any)=>(<div key={p.name} style={{ display:"flex", justifyContent:"space-between" }}><Text size="small">{p.name}</Text><strong>{p.count}</strong></div>))}</div>
          <div style={card}><strong>{t.topCities}</strong>{an.top_cities.map((p:any)=>(<div key={p.name} style={{ display:"flex", justifyContent:"space-between" }}><Text size="small">{p.name}</Text><strong>{p.count}</strong></div>))}</div>
        </div>
      </Container>

      </>)}

      {show("orders") && (<>
      <Container>
        <div style={{ display:"flex", justifyContent:"space-between", gap:12, flexWrap:"wrap", alignItems:"center" }}>
          <Heading level="h2">{t.orders} ({orders.length})</Heading>
          <div style={{ display:"flex", gap:8, flexWrap:"wrap", alignItems:"center" }}>
            <div style={{ minWidth:"min(240px,100%)", flex:"1 1 280px", maxWidth:460 }}><Input placeholder={t.search} value={q} onChange={(e:any)=>setQ(e.target.value)} /></div>
            <Button size="small" variant="secondary" onClick={exportCsv}>{t.exportCsv}</Button>
          </div>
        </div>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:14 }}>
          <button onClick={()=>setStageFilter("all")} style={{ cursor:"pointer", borderRadius:999, padding:"6px 12px", border:"1px solid rgba(128,128,128,.4)", background:stageFilter==="all"?"#ccff00":"transparent", color:stageFilter==="all"?"#111":"inherit", fontWeight:700 }}>{t.all} ({data.orders.length})</button>
          {STAGES.map(st => (<button key={st} onClick={()=>setStageFilter(st)} style={{ cursor:"pointer", borderRadius:999, padding:"6px 12px", border:`1px solid ${COLOR[st]}`, background:stageFilter===st?COLOR[st]:"transparent", color:stageFilter===st?"#111":"inherit", fontWeight:700 }}>{STAGE[lang][st]} ({data.stage_counts[st]||0})</button>))}
        </div>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", alignItems:"center", marginTop:12 }}>
          <Text size="small"><strong>{t.bulk}:</strong> {selectedIds.length} {t.selected}</Text>
          <select value={bulkStage} onChange={e=>setBulkStage(e.target.value)} style={{ padding:"7px 10px", borderRadius:8, background:"transparent", color:"inherit", border:"1px solid rgba(128,128,128,.45)" }}>
            {STAGES.map(s=>(<option key={s} value={s}>{STAGE[lang][s]}</option>))}
          </select>
          <Button size="small" disabled={!selectedIds.length} onClick={async()=>{ await post({ order_ids:selectedIds, stage:bulkStage }); setChecked({}) }}>{t.applyStage}</Button>
        </div>
        <div style={{ display:"grid", gap:10, marginTop:14 }}>
          {orders.map((o:any)=>(
            <div key={o.id} style={{ ...card, display:"flex", gap:12, flexWrap:"wrap", alignItems:"center", justifyContent:"space-between" }}>
              <input type="checkbox" checked={!!checked[o.id]} onChange={e=>setChecked({ ...checked, [o.id]:e.target.checked })} style={{ width:18, height:18 }} />
              <div style={{ minWidth:"min(240px,100%)", flex:"1 1 300px" }}>
                <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
                  <strong>#{o.display_id} · {o.name||t.customer}</strong>
                  <Badge style={{ background:COLOR[o.stage], color:"#111" }}>{STAGE[lang][o.stage]}</Badge>
                  {o.phone_risk!=="ok" && <Badge color="red">{t.phoneRisk}: {o.phone_risk}</Badge>}
                  {o.risk?.duplicate && <Badge color="orange">{t.duplicate} ×{o.risk.orders}</Badge>}
                  {o.risk?.blacklisted && <Badge color="red">{t.blacklisted}</Badge>}
                  {(o.risk?.score||0) >= 30 && !o.risk?.blacklisted && <Badge color="orange">{t.riskScore} {o.risk.score}</Badge>}
                  {o.batch_id && <Badge>{t.batchOf}</Badge>}
                </div>
                <Text size="small">{o.city} · {o.phone} · {new Date(o.created_at).toLocaleString("fr-MA")}</Text>
                {!!o.items?.length && <Text size="small">{o.items.join("، ")}</Text>}
                <Text size="small">{t.pay}: {t.codPay} ({statusLabel(lang, o.payment_status)}) · {t.fulfill}: {statusLabel(lang, o.fulfillment_status)}{o.channel ? ` · ${t.channel}: ${o.channel}` : ""}{o.email ? ` · ${o.email}` : ""} · <a href={`/app/orders/${o.id}`} style={{ textDecoration:"underline" }}>{t.medusaDetails}</a></Text>
                {!!o.notes && <Text size="small">📝 {o.notes}</Text>}
              </div>
              <div style={{ textAlign:"center" }}><div style={{ fontSize:20, fontWeight:800 }}>{money(o.total)}</div><Text size="small">{t.shipping} {money(o.shipping)}</Text></div>
              <div style={{ display:"flex", gap:6, flexWrap:"wrap", alignItems:"center" }}>
                <select aria-label={t.orders} value={o.stage} disabled={busy===o.id} onChange={e=>update(o.id,{ stage:e.target.value })}
                  style={{ padding:"7px 10px", borderRadius:8, background:"transparent", color:"inherit", border:"1px solid rgba(128,128,128,.45)" }}>
                  {STAGES.map(s=>(<option key={s} value={s}>{STAGE[lang][s]}</option>))}
                </select>
                <Button size="small" onClick={()=>setDetailId(o.id)}>{t.details}</Button>
                <Button size="small" variant="secondary" disabled={busy===o.id} onClick={()=>update(o.id,{ call_attempts:o.call_attempts+1 })}>{t.called} ({o.call_attempts})</Button>
                <Button size="small" variant="secondary" onClick={()=>{ const n=window.prompt(t.addNote, o.notes||""); if(n!==null) update(o.id,{ notes:n }) }}>{t.note}</Button>
                <Button size="small" variant="secondary" onClick={()=>printOrderDoc(docOrder(o),"bon",lang)}>{t.printBon}</Button>
                <Button size="small" variant="secondary" onClick={()=>printOrderDoc(docOrder(o),"facture",lang)}>{t.printFacture}</Button>
                <Button size="small" variant="secondary" onClick={()=>printOrderDoc(docOrder(o),"label100",lang)}>{t.printLabel} 100×150</Button>
                <Button size="small" variant="secondary" onClick={()=>printOrderDoc(docOrder(o),"label80",lang)}>{t.printLabel} 80</Button>
                {!!o.phone && <a href={`tel:${o.phone}`}><Button size="small" variant="secondary">{t.call}</Button></a>}
                {!!o.phone && <a href={wa(o.phone, stageMsg(t,o))} target="_blank" rel="noreferrer"><Button size="small" style={{ background:"#22c55e", color:"#fff" }}>{t.whatsapp}</Button></a>}
              </div>
              {!!o.phone && (
                <div style={{ width:"100%", display:"flex", gap:6, flexWrap:"wrap", alignItems:"center" }}>
                  <Text size="small">{t.templates}:</Text>
                  <a href={wa(o.phone, renderTpl(data.ops?.templates?.confirm, t, o))} target="_blank" rel="noreferrer"><Badge>{t.tplConfirm}</Badge></a>
                  <a href={wa(o.phone, renderTpl(data.ops?.templates?.shipped, t, o))} target="_blank" rel="noreferrer"><Badge>{t.tplShipped}</Badge></a>
                  <a href={wa(o.phone, renderTpl(data.ops?.templates?.delivered, t, o))} target="_blank" rel="noreferrer"><Badge>{t.tplDelivered}</Badge></a><a href={wa(o.phone, renderTpl(data.ops?.templates?.callback, t, o))} target="_blank" rel="noreferrer"><Badge>{t.tplCallback}</Badge></a>
                </div>
              )}
            </div>
          ))}
          {!orders.length && <Text>{t.none}</Text>}
        </div>
      </Container>

      </>)}

      {show("customers") &&       <Container>
        <div style={{ display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap", alignItems:"center" }}>
          <Heading level="h2">{t.customers} ({(data.customers||[]).length})</Heading>
          <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
            <a href="/app/customers" style={{ textDecoration:"none" }}><Button size="small" variant="secondary">{lang==="ar"?"حسابات Medusa":lang==="fr"?"Comptes Medusa":"Medusa accounts"}</Button></a>
            <a href="/app/customers/create" style={{ textDecoration:"none" }}><Button size="small" variant="secondary">{lang==="ar"?"زيد زبون":lang==="fr"?"Ajouter un client":"Add customer"}</Button></a>
          </div>
        </div>
        <div style={{ display:"grid", gap:8, marginTop:12, maxHeight:420, overflowY:"auto" }}>
          {(data.customers||[]).map((c:any,i:number)=>(
            <div key={i} style={{ ...card, padding:12, display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
              <div><strong>{c.name||t.customer}</strong><Text size="small">{c.phone} · {c.city}</Text></div>
              <Text size="small">{c.orders} {t.custOrders} · {c.delivered} {t.custDelivered} · {t.spent} {money(c.spent)}{c.cancelled?` · ${t.canRate} ${c.cancelled}`:""}{c.returned?` · ${t.returns} ${c.returned}`:""}{c.note?` · 📝 ${c.note}`:""}</Text>
              <div style={{ display:"flex", gap:6, flexWrap:"wrap", alignItems:"center" }}>
                {c.blacklisted && <Badge color="red">{t.blacklisted}</Badge>}
                {!!c.phone && <a href={wa(c.phone)} target="_blank" rel="noreferrer">{t.whatsapp}</a>}
                {!!c.phone && <Button size="small" variant="secondary" onClick={()=>{ const n=window.prompt(t.custNote, c.note||""); if(n!==null) post({ action:"customer_note", phone:c.phone, note:n }) }}>{t.custNote}</Button>}
                {!!c.phone && <Button size="small" variant="secondary" onClick={()=>post({ action:"blacklist_toggle", phone:c.phone })}>{c.blacklisted?t.unblacklist:t.blacklist}</Button>}
              </div>
            </div>
          ))}
        </div>
        <Heading level="h2" style={{ marginTop:18 }}>{t.returns} ({returns.length})</Heading>
        <div style={{ display:"grid", gap:8, marginTop:10 }}>
          {returns.map((o:any)=>(<div key={o.id} style={{ ...card, padding:12 }}><Text size="small">#{o.display_id} · {o.name} · {o.city} · {money(o.total)} {o.notes?`· ${o.notes}`:""}</Text></div>))}
          {!returns.length && <Text size="small">{t.noReturns}</Text>}
        </div>
      </Container>}

      {show("products") &&       <Container>
        <Heading level="h2">{t.products}</Heading>
        {!!data.low_stock?.length && <Text size="small">⚠️ {t.lowStock}: {data.low_stock.map((p:any)=>`${p.title} (${p.stock})`).join("، ")}</Text>}
        <div style={{ display:"grid", gap:8, marginTop:12, maxHeight:520, overflowY:"auto" }}>
          {products.slice(0,60).map((p:any)=>(
            <div key={p.id} style={{ ...card, padding:12 }}><strong>{p.title}</strong>
              <Text size="small">{p.status==="published"?t.published:t.draft} · {t.photos} {p.photos}{p.photo_warning?` — ${t.needPhotos}`:""}
              {p.price_mad?` · ${t.price} ${money(p.price_mad)}`:""}{p.cost_mad?` · ${t.cost} ${money(p.cost_mad)}`:""}
              {p.margin_mad!=null?` · ${t.margin} ${money(p.margin_mad)}`:""}{p.commission_mad?` · ${t.commission} ${money(p.commission_mad)}`:""}
              {p.stock!=null?` · ${t.stock} ${p.stock}`:""}{p.supplier?` · ${p.supplier}`:""}</Text>
            </div>
          ))}
        </div>
      </Container>}

      {show("alerts") &&         <Container>
          <Heading level="h2">{t.abandoned} ({data.abandoned_carts.length})</Heading>
          <div style={{ display:"grid", gap:8, marginTop:12 }}>
            {data.abandoned_carts.slice(0,12).map((c:any)=>(
              <div key={c.id} style={{ ...card, padding:12, display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
                <Text size="small">{c.phone||c.email||t.visitor} · {c.items} {t.product} · {new Date(c.created_at).toLocaleString("fr-MA")}</Text>
                <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                {data.ops?.contacted_carts?.[c.id] ? <Badge color="green">{t.contacted}</Badge> :
                  <Button size="small" variant="secondary" onClick={()=>post({ action:"cart_contacted", cart_id:c.id })}>{t.markContacted}</Button>}
                {!!c.phone && <a href={wa(c.phone)} target="_blank" rel="noreferrer">{t.whatsapp}</a>}
              </div>
              </div>
            ))}
            {!data.abandoned_carts.length && <Text size="small">{t.noAbandoned}</Text>}
          </div>
        </Container>}

      {show("dashboard") && (
      <div style={grid(340)}>
        <Container>
          <Heading level="h2">{t.tasks}</Heading>
          <div style={{ display:"flex", gap:8, marginTop:12 }}>
            <Input placeholder={t.addTask} value={newTask} onChange={(e:any)=>setNewTask(e.target.value)} />
            <Button size="small" onClick={()=>{ if(newTask.trim()){ saveTasks([...tasks,{ text:newTask.trim(), done:false }]); setNewTask("") } }}>{t.add}</Button>
          </div>
          <div style={{ display:"grid", gap:6, marginTop:10 }}>
            {tasks.map((task:any,i:number)=>(
              <label key={i} style={{ display:"flex", gap:8, alignItems:"center", cursor:"pointer" }}>
                <input type="checkbox" checked={task.done} onChange={()=>saveTasks(tasks.map((x:any,j:number)=>j===i?{...x,done:!x.done}:x))} />
                <span style={{ textDecoration:task.done?"line-through":"none", opacity:task.done?.55:1 }}>{task.text}</span>
              </label>
            ))}
          </div>
        </Container>
        <Container>
          <Heading level="h2">{t.settings}</Heading>
          <div style={{ display:"grid", gap:6, marginTop:12 }}>
            {data.settings.zones.map((z:any)=>(<div key={z.code} style={{ display:"flex", justifyContent:"space-between" }}><Text size="small">{z.name}</Text><strong>{money(z.feeMad)}</strong></div>))}
            <Text size="small">{t.freeOver} {money(data.settings.free_shipping_threshold_mad)} · {t.loyalty} {money(data.settings.loyalty.earnMadPerPoint)}، {data.settings.loyalty.pointsPer10Mad} {t.loyalty2}</Text>
            <Text size="small">{t.sdIncluded}</Text>
            <Text size="small">{data.settings.promotions_note}</Text>
          </div>
        </Container>
      </div>)}

      
      {show("ops") && (<>
      <Container>
        <Heading level="h2">{t.cashTitle}</Heading>
        <div style={{ ...grid(170), marginTop:14 }}>
          {[[t.deliveredCash, data.cash?.delivered_cash, "#22c55e"],[t.versed, data.cash?.versed, "#38bdf8"],[t.balanceDue, data.cash?.balance_due, "#facc15"],[t.inTransit, data.cash?.in_transit, "#818cf8"]].map(([l,v,c]:any)=>(
            <div key={l} style={{ ...card, borderTop:`3px solid ${c}` }}><Text size="small">{l}</Text><div style={{ fontSize:24, fontWeight:800 }}>{money(v)}</div></div>
          ))}
        </div>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginTop:14, alignItems:"center" }}>
          <Input placeholder={t.amount} type="number" value={vers.amount} onChange={(e:any)=>setVers({ ...vers, amount:e.target.value })} />
          <select value={vers.method} onChange={e=>setVers({ ...vers, method:e.target.value })} style={{ padding:"8px 10px", borderRadius:8, background:"transparent", color:"inherit", border:"1px solid rgba(128,128,128,.45)" }}>
            <option value="cash">Cash</option><option value="bank">Bank</option><option value="courier">Courier</option>
          </select>
          <Input placeholder={t.reference} value={vers.reference} onChange={(e:any)=>setVers({ ...vers, reference:e.target.value })} />
          <Button size="small" disabled={!(Number(vers.amount)>0)} onClick={async()=>{ await post({ action:"versement_add", amount:Number(vers.amount), method:vers.method, reference:vers.reference }); setVers({ amount:"", method:"cash", reference:"" }) }}>{t.addVersement}</Button>
        </div>
        <div style={{ display:"grid", gap:6, marginTop:12 }}>
          {(data.cash?.versements||[]).slice(0,12).map((v:any)=>(
            <div key={v.id} style={{ ...card, padding:10, display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
              <Text size="small">{new Date(v.at).toLocaleString("fr-MA")} · {v.method} {v.reference} · {v.by}</Text><strong>{money(v.amount)}</strong>
            </div>
          ))}
        </div>
      </Container>

      <Container>
        <Heading level="h2">{t.opsTitle} ({(data.ops?.batches||[]).length})</Heading>
        <Text size="small">{t.orders}: {data.orders.filter((o:any)=>["confirmed","ready_to_ship"].includes(o.stage) && !o.batch_id).length} {t.batchPrepared}</Text>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginTop:12, alignItems:"center" }}>
          <Input placeholder={t.carrier} value={carrier} onChange={(e:any)=>setCarrier(e.target.value)} />
          <Button size="small" onClick={async()=>{
            const ready = data.orders.filter((o:any)=>["confirmed","ready_to_ship"].includes(o.stage) && !o.batch_id)
            if (!ready.length) return
            await post({ action:"batch_create", carrier:carrier||"يدوي", order_ids:ready.map((o:any)=>o.id),
              display_ids:ready.map((o:any)=>o.display_id), total:ready.reduce((a:number,o:any)=>a+o.total,0) })
            setCarrier("")
          }}>{t.createBatch} ({data.orders.filter((o:any)=>["confirmed","ready_to_ship"].includes(o.stage) && !o.batch_id).length})</Button>
        </div>
        <div style={{ display:"grid", gap:8, marginTop:12 }}>
          {(data.ops?.batches||[]).map((b:any)=>(
            <div key={b.id} style={{ ...card, padding:12, display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap", alignItems:"center" }}>
              <Text size="small"><strong>{b.carrier}</strong> · {new Date(b.created_at).toLocaleString("fr-MA")} · {(b.display_ids||[]).map((x:any)=>"#"+x).join(" ")} · {money(b.total)} · {b.status==="dispatched"?t.batchDispatched:t.batchPrepared}</Text>
              <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                <Button size="small" variant="secondary" onClick={()=>{
                  const rows=[["batch","carrier","order","total_mad"],...(b.display_ids||[]).map((x:any)=>[b.id,b.carrier,x,""])]
                  const csv=rows.map((r:any[])=>r.map((c:any)=>`"${String(c??"").replace(/"/g,'""')}"`).join(",")).join("\n")
                  const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv"})); a.download=`lamsa-batch-${b.id}.csv`; a.click()
                }}>{t.manifest}</Button>
                {b.status!=="dispatched" && <Button size="small" onClick={()=>post({ action:"batch_dispatch", batch_id:b.id })}>{t.dispatchNow}</Button>}
                <Button size="small" variant="secondary" onClick={()=>post({ action:"batch_delete", batch_id:b.id })}>×</Button>
              </div>
            </div>
          ))}
        </div>
      </Container>

      <Container>
        <Heading level="h2">{t.templatesEdit}</Heading>
        <Text size="small">{"{name} {id} {total}"}</Text>
        <div style={{ display:"grid", gap:10, marginTop:12 }}>
          {["confirm","shipped","delivered","callback"].map(k=>(
            <label key={k} style={{ display:"grid", gap:4 }}>
              <Text size="small"><strong>{k==="confirm"?t.tplConfirm:k==="shipped"?t.tplShipped:k==="delivered"?t.tplDelivered:t.tplCallback}</strong></Text>
              <textarea rows={2} value={(tplDraft||data.ops?.templates||{})[k]||""}
                onChange={e=>setTplDraft({ ...(tplDraft||data.ops?.templates||{}), [k]:e.target.value })}
                style={{ width:"100%", padding:10, borderRadius:10, background:"transparent", color:"inherit", border:"1px solid rgba(128,128,128,.45)" }} />
            </label>
          ))}
          <div><Button size="small" disabled={!tplDraft} onClick={async()=>{ await post({ action:"templates_save", templates:tplDraft }); setTplDraft(null) }}>{t.saveTemplates}</Button></div>
        </div>
      </Container>

      <Container>
        <Heading level="h2">{t.auditTitle} ({(data.ops?.audit||[]).length})</Heading>
        <div style={{ display:"grid", gap:6, marginTop:12, maxHeight:420, overflowY:"auto" }}>
          {(data.ops?.audit||[]).map((a:any,i:number)=>(
            <div key={i} style={{ ...card, padding:10, display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
              <Text size="small"><strong>{a.action}</strong> {a.detail}</Text>
              <Text size="small">{a.actor} · {new Date(a.at).toLocaleString("fr-MA")}</Text>
            </div>
          ))}
          {!data.ops?.audit?.length && <Text size="small">{t.historyEmpty}</Text>}
        </div>
      </Container>
      </>)}

      {palette && (
        <div onClick={()=>setPalette(false)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.55)", zIndex:80, display:"flex", justifyContent:"center", alignItems:"flex-start", paddingTop:"10vh" }}>
          <div dir={dir} onClick={e=>e.stopPropagation()} style={{ width:"min(640px,92vw)", borderRadius:16, padding:16, background:"#17171d", color:"#f5f5f0", border:"1px solid rgba(204,255,0,.4)" }}>
            <Input autoFocus placeholder={t.searchAll} value={paletteQ} onChange={(e:any)=>setPaletteQ(e.target.value)} />
            <div style={{ display:"grid", gap:6, marginTop:12, maxHeight:"50vh", overflowY:"auto" }}>
              {data.orders.filter((o:any)=>!paletteQ || [o.name,o.phone,o.city,String(o.display_id)].join(" ").toLowerCase().includes(paletteQ.toLowerCase())).slice(0,8).map((o:any)=>(
                <button key={o.id} onClick={()=>{ setPalette(false); setDetailId(o.id) }} style={{ textAlign:"start", cursor:"pointer", padding:10, borderRadius:10, background:"rgba(255,255,255,.06)", color:"inherit", border:"1px solid rgba(255,255,255,.12)" }}>
                  #{o.display_id} · {o.name} · {o.phone} · {o.city} · {money(o.total)} · {STAGE[lang][o.stage]}
                </button>
              ))}
              {products.filter((p:any)=>paletteQ && p.title.toLowerCase().includes(paletteQ.toLowerCase())).slice(0,5).map((p:any)=>(
                <a key={p.id} href="/app/cod-products" style={{ padding:10, borderRadius:10, background:"rgba(255,255,255,.06)", color:"inherit", textDecoration:"none" }}>{p.title} · {money(p.price_mad)}</a>
              ))}
            </div>
            <Text size="small">Ctrl+K · Esc</Text>
          </div>
        </div>
      )}

      {detailId && (()=>{ const o = data.orders.find((x:any)=>x.id===detailId); if (!o) return null; return (
        <div onClick={()=>setDetailId(null)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.5)", zIndex:70 }}>
          <div dir={dir} onClick={e=>e.stopPropagation()} style={{ position:"absolute", insetInlineEnd:0, top:0, bottom:0, width:"min(520px,94vw)", overflowY:"auto", padding:20, background:"#17171d", color:"#f5f5f0", borderInlineStart:"1px solid rgba(204,255,0,.4)" }}>
            <div style={{ display:"flex", justifyContent:"space-between", gap:8, alignItems:"center" }}>
              <Heading level="h2">#{o.display_id} · {o.name||t.customer}</Heading>
              <Button size="small" variant="secondary" onClick={()=>setDetailId(null)}>{t.close} ×</Button>
            </div>
            <div style={{ display:"grid", gap:8, marginTop:12 }}>
              <Text size="small">{o.phone} · {o.city} {o.quartier} {o.address}</Text>
              <Text size="small">{(o.items||[]).join("، ")} · <strong>{money(o.total)}</strong> · {t.shipping} {money(o.shipping)}</Text>
              <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                <Badge style={{ background:COLOR[o.stage], color:"#111" }}>{STAGE[lang][o.stage]}</Badge>
                {o.risk?.duplicate && <Badge color="orange">{t.duplicate} ×{o.risk.orders}</Badge>}
                {o.risk?.blacklisted && <Badge color="red">{t.blacklisted}</Badge>}
                <Badge>{t.riskScore} {o.risk?.score||0}</Badge>
              </div>
              <Text size="small">{t.callOutcome}: {o.call_outcome||"—"} · {t.attempts} {o.call_attempts}{o.next_callback?` · ${t.nextCallback}: ${new Date(o.next_callback).toLocaleString("fr-MA")}`:""}{o.cancel_reason?` · ${t.cancelReason}: ${o.cancel_reason}`:""}</Text>
              <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                {[["no_answer",t.ocNoAnswer],["busy",t.ocBusy],["wrong_number",t.ocWrong],["confirmed",t.ocConfirmed],["refused",t.ocRefused],["callback",t.ocCallback]].map(([v,l]:any)=>(
                  <Button key={v} size="small" variant="secondary" disabled={busy===o.id} onClick={()=>update(o.id,{
                    call_outcome:v, call_attempts:o.call_attempts+1,
                    ...(v==="confirmed"?{ stage:"confirmed" }:{}),
                    ...(v==="refused"?{ stage:"cancelled", cancel_reason:"refused" }:{}),
                    ...(v==="callback"||v==="no_answer"||v==="busy"?{ stage:"calling", next_callback:new Date(Date.now()+3*3600000).toISOString() }:{}) })}>{l}</Button>
                ))}
              </div>
              <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                {!!o.phone && <a href={`tel:${o.phone}`}><Button size="small" variant="secondary">{t.call}</Button></a>}
                {!!o.phone && <a href={wa(o.phone, renderTpl(data.ops?.templates?.confirm, t, o))} target="_blank" rel="noreferrer"><Button size="small" style={{ background:"#22c55e", color:"#fff" }}>{t.whatsapp}</Button></a>}
                <Button size="small" variant="secondary" onClick={()=>printOrderDoc(docOrder(o),"bon",lang)}>{t.printBon}</Button>
                <Button size="small" variant="secondary" onClick={()=>printOrderDoc(docOrder(o),"label100",lang)}>{t.printLabel}</Button>
                {!!o.phone && <Button size="small" variant="secondary" onClick={()=>post({ action:"blacklist_toggle", phone:o.phone })}>{o.risk?.blacklisted?t.unblacklist:t.blacklist}</Button>}
              </div>
              <Heading level="h3">{t.timeline}</Heading>
              <div style={{ display:"grid", gap:6 }}>
                {[...(o.history||[])].reverse().map((h:any,i:number)=>(
                  <div key={i} style={{ ...card, padding:10 }}><Text size="small"><strong>{h.event}</strong> {h.detail}<br />{h.actor} · {new Date(h.at).toLocaleString("fr-MA")}</Text></div>
                ))}
                {!o.history?.length && <Text size="small">{t.historyEmpty}</Text>}
                <div style={{ ...card, padding:10 }}><Text size="small"><strong>created</strong><br />{new Date(o.created_at).toLocaleString("fr-MA")}</Text></div>
              </div>
            </div>
          </div>
        </div>) })()}

      {!!err && <Container><Text>{err}</Text></Container>}
    </div>
  )
}
export const config = defineRouteConfig({ icon: ChartBar, label: "lamsaMenu.dashboard", rank: 1, translationNs: "translation" })
export default CodPage
