# HKing Champions Cup 2027

واجهة تسجيل PWA عربية مرتبطة بمشروع Supabase.

## النشر على GitHub Pages
1. أنشئ مستودع GitHub جديداً باسم `hking-champions-cup`.
2. ارفع جميع الملفات الموجودة في هذا المجلد إلى جذر المستودع.
3. من Settings → Pages اختر Deploy from a branch.
4. اختر `main` و`/(root)` ثم Save.
5. انتظر حتى يظهر رابط الموقع.

## إعدادات Supabase المستخدمة
- Project URL: `https://qceimjoahhbdafxddfxj.supabase.co`
- المتصفح يستخدم Publishable Key فقط.
- لا تضع أبداً `service_role` أو أي Secret Key في ملفات الواجهة.

## ملاحظات أمنية مهمة
- تأكد من تفعيل تأكيد البريد لحساب المشرف، واستخدم كلمة مرور قوية.
- رقم واتساب لا يعرض في القائمة العامة؛ عرضه يمر عبر RPC يتطلب جلسة مشرف وعضوية في `admin_users`.
- لا تشارك UID أو مفاتيح الإدارة علناً.
- هذا الإصدار يستخدم وظائف SQL التي أنشأتها في مشروعك: `public_tournament_status`, `public_player_roster`, `register_champion`, `is_cup_admin`, `admin_player_roster`, `admin_delete_player`, `admin_set_registration_closed`.
- التسجيل العام محمي من تكرار الاسم/الرقم بواسطة الفهارس الفريدة في قاعدة البيانات.
- راجع إعدادات Auth وقيود المعدل (rate limits) قبل فتح التسجيل للعامة.

## تثبيت الموقع على الهاتف
بعد نشره وفتحه عبر HTTPS، استخدم قائمة المتصفح ثم "إضافة إلى الشاشة الرئيسية" أو "Install app".
