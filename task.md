# task.md — Kelime Avcısı Pro Görevleri

## 🔜 Sıradaki

- [ ] 2026-10-24 🔴 JS yorum ekleme sırasında bulunan bulgular: (1) `popup.js` listesi `innerHTML` ile basılıyordu (XSS) — _2026-12-15: düzeltilmiş, artık DOM API/`textContent`/`value` kullanılıyor_; CSV'de ad için tırnak kaçışı ve formül koruması yok; (2) `reminder.js` JS değil, eski (v1.2) manifest JSON'u; orada açıklama "10 dakika" diyor. Kök `manifest.json` (5 dk) doğru.
- [ ] `icons/icon128.png` ekle ve `manifest.json`'a `icons` alanı koy — bildirimlerin çıkması için gerekli
- [ ] `reminder.html` / `reminder.js` kalıntısını kaldır (veya "Öğrendim, sorma!" akışını gerçekten bağla)
- [x] (2026-12-15 kodda doğrulandı) Popup'ta `innerHTML` yerine DOM API ile eleman kur; not alanına `value` atamasını JS ile yap (kaçış sorunu)
- [ ] Manifest açıklaması ile kodu tutarlı tut (5 dakika — doğru)
- [ ] `KeimeEzber.7z` eski sürüm arşivini repodan çıkar

## 🚧 Devam Eden

_(şu anda boş)_

## ✅ Tamamlanan

- [x] 2026-10-05 — Çalışma dosyaları kod okunarak yeniden yazıldı
- [x] 2026-05-13 — v1.3 GitHub'a yüklendi
