/**
 * Kelime Avcısı arka plan betiği (service worker).
 * Sağ tık menüsüyle seçilen kelimeyi listeye ekler; 5 dakikada bir listeden rastgele bir kelime seçip bildirim gösterir.
 * Veriler chrome.storage.local'da 'kelimeler' anahtarında tutulur. Her kayıt ya düz metin ya da {ad, not} nesnesidir.
 */
chrome.runtime.onInstalled.addListener(() => {
  // Sağ tık menüsünü oluştur
  // Sağ tık menüsü ve 5 dakikalık alarm yalnız kurulumda veya güncellemede oluşturulur. Eklenti yeniden başlayınca bunlar tekrar kurulmaz; alarm popup'taki anahtarla da yönetilir.
  chrome.contextMenus.create({
    id: "ekleKelime",
    title: "'%s' kelimesini listeye ekle",
    contexts: ["selection"]
  });

  // İlk kurulumda hatırlatıcıyı aktif et (5 dakika)
  chrome.alarms.create("kelimeHatirlat", { periodInMinutes: 5 });
});

// Alarm çaldığında rastgele kelime seç ve bildir
// Alarm tetiklenince hatırlatıcı çalışır. Alarm adı 'kelimeHatirlat' ise işlem yapılır; başka alarmlar bu dinleyiciyi atlar.
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "kelimeHatirlat") {
    chrome.storage.local.get({ kelimeler: [], hatirlaticiAktif: true }, (data) => {
      if (data.hatirlaticiAktif && data.kelimeler.length > 0) {
        const rastgeleIndis = Math.floor(Math.random() * data.kelimeler.length);
        const secilen = data.kelimeler[rastgeleIndis];
        // Eski sürümden kalan düz metin kayıtlar ve yeni {ad, not} kayıtları birlikte desteklenir.
        const kelime = typeof secilen === "string" ? secilen : secilen.ad;
        const not = typeof secilen === "string" ? "" : secilen.not;

        chrome.notifications.create({
          type: "basic",
          iconUrl: "icons/icon128.png", // Eğer ikonun yoksa burayı boş geçebilirsin
          title: "💡 Kelimeyi Hatırlıyor musun?",
          message: `${kelime}: ${not || "Henüz bir not eklenmemiş."}`,
          priority: 2
        });
      }
    });
  }
});

// Sağ tıkla kelime ekleme işlemi
// Kullanıcı sayfada bir metin seçip sağ tık menüsünü kullanınca çalışır. Seçilen metnin baştaki ve sondaki boşlukları silinir.
chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === "ekleKelime" && info.selectionText) {
    const yeniKelime = info.selectionText.trim();
    chrome.storage.local.get({ kelimeler: [] }, (data) => {
      const guncelListe = data.kelimeler;
      // Büyük-küçük harf farkı önemsenmeden karşılaştırılır; aynı kelime iki kez eklenmez.
      const varMi = guncelListe.some(item => 
        (typeof item === "string" ? item : item.ad).toLowerCase() === yeniKelime.toLowerCase()
      );

      if (!varMi) {
        guncelListe.push({ ad: yeniKelime, not: "" });
        chrome.storage.local.set({ kelimeler: guncelListe });
      }
    });
  }
});