Pomodoro PWA (Bağımlılıksız)
=================================

Bu klasörde tamamen tarayıcıda çalışan, bağımlılık gerektirmeyen bir Pomodoro uygulaması bulunur. PWA olarak kurulabilir, çevrimdışı çalışır. Zamanlayıcı drift düzeltmeli çalışır ve bildirim/ses desteği vardır.

Çalıştırma
---------
- Geliştirme için dosyaları bir statik sunucuda servis etmek en iyisidir (ör. VS Code Live Server). Ancak basitçe `index.html` dosyasını çift tıklayıp tarayıcıda da açabilirsiniz. (Service Worker, file:// altında bazı tarayıcılarda devre dışı olabilir; mümkünse http:// üstünden açın.)

Klasör Yapısı
-------------
- `index.html`: Uygulama sayfası ve bileşen yerleşimi.
- `styles.css`: Temel stiller ve koyu/açık tema.
- `manifest.webmanifest`: PWA manifest.
- `sw.js`: Service Worker; çekirdek dosyaları önbelleğe alır, offline destekler.
- `assets/icon.svg`: Uygulama ikonu (SVG).
- `src/app.js`: Uygulama kablolaması; butonlar, ayarlar, PWA kayıt.
- `src/timer.js`: Zamanlayıcı çekirdeği (performance.now + tEnd, 250ms tick).
- `src/store.js`: Basit global store ve localStorage persist yardımcısı.
- `src/db.js`: IndexedDB CRUD (tasks/sessions) + localStorage fallback.
- `src/tasks.js`: Görevler UI; ekleme/silme/arsiv ve aktif görev seçimi.
- `src/notifications.js`: Bildirim izni ve bildirim gösterimi (vibrasyon+beep).
- `src/audio.js`: WebAudio ile kısa bip sesi.
- `src/utils.js`: Format ve ufak yardımcılar.

Özellikler (MVP)
----------------
- Odak/Kısa Mola/Uzun Mola döngüsü; otomatik geçiş opsiyonu.
- Start/Pause/Resume/Stop/Skip kontrolleri; tur göstergesi.
- Görev ekleme/silme/arsiv; aktif göreve odak süresi yazma.
- Günlük istatistik: toplam odak dakikası ve seans sayısı.
- Ayarlar: süreler, tur sayısı, otomatik geçiş, ses seviyesi, tema.
- Bildirim ve kısa ses uyarısı; PWA + offline.

Teknik Notlar
-------------
- Zamanlayıcı: `tEnd = performance.now() + duration` yaklaşımı ile her tick kalan süre `max(0, tEnd - now)` hesaplanır; görünürlük dönüşünde re-sync edilir.
- IndexedDB: `tasks` ve `sessions` store'ları; destek yoksa localStorage fallback.
- PWA: Basit cache-first strateji; çekirdek dosyalar `sw.js` içinde listelidir.

Gelecek Adımlar (İsterseniz)
----------------------------
- React/Vite/TypeScript’e taşıma ve komponentleştirme.
- Daha detaylı istatistik grafikleri ve veri dışa/içe aktarma.
- Kısayol tuşları ve ses/tema iyileştirmeleri.

