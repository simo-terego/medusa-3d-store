# ربط Muse مع لمسة (Medusa)

Medusa MCP ديال التجارة خدام غير مع Medusa Cloud. متجرنا self-hosted في PC،
فالربط كيكون بـ Admin API بمفتاح سري (secret API key).

## الإعداد (مرة وحدة)
1. في الأدمن: الإعدادات ← مفاتيح API ← مفتاح سري جديد باسم `muse`.
2. حط المفتاح برا المشروع في `~/.config/lamsa/env` (chmod 600):
   ```
   MEDUSA_BACKEND_URL=http://100.123.185.20:9000
   MEDUSA_ADMIN_API_KEY=sk_...
   ```
   ما تحطش المفتاح في Git ولا في الشات.
3. Docs MCP (وثائق Medusa، عمومي بلا حساب) معرّف في `.mcp.json`.

## الاستعمال
```
node tools/muse-medusa.mjs products بيجامة
node tools/muse-medusa.mjs product <id>
node tools/muse-medusa.mjs set-status <id> draft|published
node tools/muse-medusa.mjs draft-test
```
Muse كيستعمل نفس الأوامر ملي كتطلب منو يسيّر المنتجات.

## الإلغاء
احذف المفتاح من الأدمن (الإعدادات ← مفاتيح API) واحذف `~/.config/lamsa/env`.
