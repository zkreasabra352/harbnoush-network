/* ============================================================
   إعدادات Firebase — استبدلها بإعدادات مشروعك عند الحاجة
   (Firebase Console ← Project settings ← Your apps ← Web app)
   ============================================================ */
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyCL_xMH1lRlEMMD1Lpp06lBN-DKlYuK864",
  authDomain: "payments-manager-1cad1.firebaseapp.com",
  projectId: "payments-manager-1cad1",
  storageBucket: "payments-manager-1cad1.firebasestorage.app",
  messagingSenderId: "933865875101",
  appId: "1:933865875101:web:27edcc0451290670949674"
};

/* مشروع النظام القديم (جرد 2026) — يُستخدم فقط لاستيراد البيانات منه (قراءة) عبر زر الاستيراد في الإعدادات.
   لا يتغير شيء في مشروعك القديم ولا في قواعده، ويبقى موقعك القديم يعمل كما هو. */
window.LEGACY_FIREBASE_CONFIG = {
  apiKey: "AIzaSyDeKBkk7OjILKwmfNaNr1J-8c99WeRk_Y8",
  authDomain: "company-payments-system.firebaseapp.com",
  projectId: "company-payments-system",
  storageBucket: "company-payments-system.firebasestorage.app",
  messagingSenderId: "827863505736",
  appId: "1:827863505736:web:2d924cfcc7c3a45415b17d"
};

/* رابط جرد 2026 (موقعك القديم يبقى كما هو) — زر «جرد 2026» في القائمة يفتحه في تبويب جديد.
   بيانات 2026 منفصلة تماماً عن هذا الموقع (سنة العمل هنا 2027). */
window.ARCHIVE_URL = "https://zkreasabra352.github.io/zkreaharbnoush/";
window.ARCHIVE_LABEL = "جرد 2026";

/* اسم المجموعات (Collections) في Firestore — النظام الجديد يستخدم أسماء جديدة
   حتى لا يتعارض مع بيانات نظامك القديم (users / debts / logs) */
window.COLS = {
  customers: "customers",
  payments:  "payments",
  debts:     "debts",
  logs:      "activity",
  profiles:  "profiles",
  presence:  "presence",
  meta:      "meta",
  trash:     "trash",
  reminders: "reminders",
  expenses:  "expenses",
  closings:  "closings",
  usage:     "usage",
  logSummaries: "logSummaries"
};
window.APP_VERSION = "2027.5";
