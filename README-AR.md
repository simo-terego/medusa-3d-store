# WAW — واو: سبرديلات وحوايج بـ3D (بروتوتايب تجريبي)

متجر جديد من الصفر بـ **Medusa v2** (MIT) + عارض منتجات **3D** بـ Google
`<model-viewer>` (Apache-2.0)، مهيّأ للمغرب: درهم (MAD)، الدفع عند الاستلام
(COD)، عربية RTL، توصيل 35 درهم.

> هذا بروتوتايب للتجربة، ماشي متجر إنتاج.

## شنو فيه دابا

- `apps/backend` — Medusa 2.24.3 (API + لوحة تحكم على `/app`)
- `apps/storefront` — Next.js 16 (الواجهة)
- منطقة المغرب (MA) بعملة MAD، دفع يدوي معروض باسم «الدفع عند الاستلام (COD)»
- 16 منتجاً تجريبياً: 8 سبرديلات (مقاسات 40–45، 3 ألوان) + 8 حوايج ستريت وير (S–XL)، بأسعار بالدرهم
- كل سبرديلة فيها عارض 3D: دوّرها وبدّل اللون (أسود ليلي/شاطئ/ستريت) قبل ما تطلب — نموذج GLB تجريبي من Khronos (MaterialsVariantsShoe)، خاص يتبدل بنماذج حقيقية ويتضغط بـDraco قبل الإنتاج
- العربية هي اللغة الافتراضية دائماً (RTL)، والزبون يقدر يبدّل للفرنسية من زر «Français» في الأعلى؛ الاختيار كيتحفظ في cookie، والمنتجات والتصنيفات مترجمة للفرنسية
- زر «شوف 3D» في صفحة المنتج: المكتبة وملف GLB كيتحمّلو **غير ملي الزبون
  يضغط** (باش المتجر يبقى خفيف). فيه تدوير + زوم + زر AR في الهاتف.
- نموذج GLB التجريبي للسبرديلة: `MaterialsVariantsShoe` من Khronos
  (خاص ذكر المصدر إلا استعملتيه علناً). بدّلو بنماذج حقيقية للمنتجات.

## التشغيل في الـ PC ديالك

خاصك: Node 22+ و PostgreSQL (عندك Node v22.22.1 و PostgreSQL 18،
وقاعدة `medusa_store` بالمستخدم `medusa` مصايبة أصلاً).

```bash
cd ~
git clone https://github.com/simo-terego/medusa-3d-store.git
cd medusa-3d-store
npm install

# إعداد الباك إند:
cp apps/backend/.env.template apps/backend/.env
# في apps/backend/.env بدّل:
# DATABASE_URL=postgres://medusa:<كلمة-السر-اللي-صايبتي>@localhost:5432/medusa_store
# JWT_SECRET و COOKIE_SECRET: حط قيم عشوائية طويلة ديالك
cd apps/backend
npx medusa db:migrate
npx medusa user -e admin@squidlux.local -p <كلمة-سر-قوية-ديالك>
npm run dev          # http://localhost:9000 — لوحة التحكم /app

# في ترمينال آخر:
cd ~/medusa-3d-store/apps/storefront
cp .env.template .env.local
# في .env.local حط NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY من لوحة التحكم
# (Settings → Publishable API Keys)
npm run dev          # http://localhost:8000/ma
```

ملاحظة: الكتالوج المغربي الكامل (16 منتجاً + العربية الافتراضية + ترجمات الفرنسية) كيتزاد بـ seed آمن للتكرار:
`cd apps/backend && npx medusa exec ./src/scripts/seed-fashion-products.ts`

## كيفاش تزيد منتج بـ 3D

1. صايب/جيب ملف `.glb` للمنتج (مسح 3D بالهاتف، Blender، أو مكتبة مرخّصة).
   ضغطو بـ Draco إلا كان كبير (الهدف < 2MB).
2. حطّو في `apps/storefront/public/models/` (مؤقتاً؛ في الإنتاج يترفع
   لتخزين ملفات بحال S3/R2 ويتحط الرابط).
3. في لوحة التحكم، في المنتج زيد Metadata:
   `model_3d_url` = `/models/اسم-الملف.glb`
4. صافي — زر «شوف 3D» غادي يبان وحدو في صفحة المنتج.

## ملاحظات الأداء (قاعدة الخفة)

- model-viewer (~300KB) و GLB ما كيتحمّلوش حتى يضغط الزبون «شوف 3D».
- الصور العادية كتبقى هي الأساس في صفحة المنتج.
- GLB التجريبي 3.6MB — كبير؛ النماذج الحقيقية خاصها ضغط Draco وتصغير.

## الخطوات الجاية (بقرارك)

1. منتجات حقيقية + صور + نماذج GLB حقيقية.
2. إكمال ترجمة صفحات الحساب والدفع للفرنسية (الواجهة الرئيسية والمنتجات
   مترجمة؛ العربية تبقى الافتراضية).
3. توصيل بالمناطق (الدار البيضاء 20 / مدن كبرى 35...) بدل ثمن واحد.
4. تأكيد الطلبات بالهاتف/واتساب (workflow COD كامل).
5. النشر: VPS (بحال Oracle المجاني) + دومين + HTTPS، أو Medusa Cloud.
   خاص Redis في الإنتاج.

## في الـ VM ديال Muse (للمرجع)

Postgres خدام بـ embedded-postgres على المنفذ 5433 (بيانات في `/tmp`)،
الباك إند 9000، الواجهة 8000. البيانات ديال `/tmp` كتمشي مع إعادة تشغيل
الـ VM — عاود `db:migrate` باش ترجع المنتجات التجريبية.
