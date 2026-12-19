# البيكسلات — فين تحط الـIDs

البيكسلات مهيأة في المتجر (فيسبوك + غوغل + تيك توك) ولكن **طافية** حتى تدخل الـIDs ديالك. ما كاين حتى ID وهمي.

## الخطوات

في الحاسوب ديالك، افتح ملف `~/medusa-3d-store/apps/storefront/.env.local` وزيد هاد السطور بالـIDs الحقيقية:

```
NEXT_PUBLIC_META_PIXEL_ID=رقم_بيكسل_فيسبوك
NEXT_PUBLIC_GOOGLE_TAG_ID=G-XXXXXXX
NEXT_PUBLIC_TIKTOK_PIXEL_ID=رقم_بيكسل_تيك_توك
```

- **فيسبوك**: Meta Events Manager ← Data sources ← Pixel ID (رقم)
- **غوغل**: Google Analytics ← Admin ← Data streams ← Measurement ID (`G-...`)، ولا Google Ads (`AW-...`)
- **تيك توك**: TikTok Ads Manager ← Tools ← Events ← Pixel ID

من بعد عاود شعّل المتجر (`~/stop-medusa-3d.sh` ثم `~/start-medusa-3d.sh`).

## الأحداث اللي كتتصيفط

| الحدث | فين |
|---|---|
| PageView | كل صفحة |
| ViewContent | صفحة المنتج + صفحة الهبوط `/ma/lp/<handle>` |
| AddToCart | زيد للسلة / شري دابا |
| InitiateCheckout | صفحة إتمام الطلب |
| Purchase / CompletePayment | صفحة تأكيد الطلب، بالمبلغ ورقم الطلب |

السكريبتات كتتحمل بتكاسل (lazy) وما كتثقلش المتجر، وكتحترم إعداد Do Not Track.
