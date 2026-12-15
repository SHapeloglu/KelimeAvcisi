/**
 * Kelime Avcısı açılır penceresi: kelime listesini gösterir, not yazdırır, kelime siler, CSV (Excel) indirir ve hatırlatıcıyı açıp kapatır.
 * Veriler chrome.storage.local'daki 'kelimeler' anahtarındadır; her değişiklik hemen storage'a yazılır.
 * Bu dosya popup.html ile birlikte çalışır ve arka plan betiğiyle aynı veriyi paylaşır.
 */
document.addEventListener("DOMContentLoaded", () => {
  const listeElemani = document.getElementById("kelimeListesi");
  const hatirlaticiCheck = document.getElementById("hatirlaticiAcKapat");

  // 1. AYARLARI YÜKLE
  // Hatırlatıcının açık mı kapalı mı olduğu storage'dan okunup onay kutusuna yazılır.
  chrome.storage.local.get({ hatirlaticiAktif: true }, (data) => {
    hatirlaticiCheck.checked = data.hatirlaticiAktif;
  });

  // 2. AYARLARI KAYDET
  // Onay kutusu değişince 5 dakikalık hatırlatıcı alarmı kurulur veya silinir.
  hatirlaticiCheck.onchange = () => {
    const durum = hatirlaticiCheck.checked;
    chrome.storage.local.set({ hatirlaticiAktif: durum });
    if (durum) {
      chrome.alarms.create("kelimeHatirlat", { periodInMinutes: 5 });
    } else {
      chrome.alarms.clear("kelimeHatirlat");
    }
  };

  // 3. LİSTEYİ GÖRÜNTÜLE
  /**
   * Kelime listesini storage'dan okuyup ekranı yeniden çizer.
   * Her kelime için: ad, Çeviri bağlantısı, Sil düğmesi ve not alanı oluşturulur.
   * Sil ve not düğmeleri her çizimde yeniden bağlanır, çünkü liste baştan oluşturulur. Parametre yok.
   */
  function listeyiYukle() {
    chrome.storage.local.get({ kelimeler: [] }, (data) => {
      listeElemani.innerHTML = ""; 
      data.kelimeler.forEach((item, index) => {
        // Eski sürümlerde kelimeler düz metin olarak tutulmuş olabilir; bu durumda önce {ad, not} biçimine çevrilir.
        const k = typeof item === "string" ? { ad: item, not: "" } : item;
        const li = document.createElement("li");

        // Kelime ve not DOM metotlarıyla yazılır (textContent / value); sayfadan gelen metin HTML olarak yorumlanmaz (XSS'e karşı).
        // Çeviri bağlantısı Google Çeviri'yi İngilizce'den Türkçe'ye açar. Kelime URL'ye encode edilerek eklenir.
        const satir = document.createElement("div");
        satir.className = "satir";
        const kelimeSpan = document.createElement("span");
        kelimeSpan.className = "kelime-ad";
        kelimeSpan.textContent = k.ad;
        const butonGrubu = document.createElement("div");
        butonGrubu.className = "buton-grubu";
        const ceviriLink = document.createElement("a");
        ceviriLink.href = `https://translate.google.com/?sl=en&tl=tr&text=${encodeURIComponent(k.ad)}&op=translate`;
        ceviriLink.target = "_blank";
        ceviriLink.className = "link-btn";
        ceviriLink.textContent = "Çeviri";
        const silBtn = document.createElement("button");
        silBtn.className = "sil-btn";
        silBtn.dataset.index = index;
        silBtn.textContent = "Sil";
        butonGrubu.append(ceviriLink, silBtn);
        satir.append(kelimeSpan, butonGrubu);
        const anlamInput = document.createElement("input");
        anlamInput.type = "text";
        anlamInput.className = "anlam-input";
        anlamInput.placeholder = "Not ekle...";
        anlamInput.value = k.not || "";
        anlamInput.dataset.index = index;
        li.append(satir, anlamInput);
        listeElemani.appendChild(li);
      });

      // Silme ve Not güncelleme olayları
      document.querySelectorAll(".sil-btn").forEach(btn => {
        btn.onclick = (e) => kelimeSil(e.target.dataset.index);
      });
      document.querySelectorAll(".anlam-input").forEach(inp => {
        inp.oninput = (e) => notuGuncelle(e.target.dataset.index, e.target.value);
      });
    });
  }

  /**
   * Bir kelimenin notunu değiştirip storage'a kaydeder.
   * Parametreler: index (liste sırası; dataset'ten metin olarak gelebilir), yeniNot (yeni metin).
   * Kayıt düz metinse önce {ad, not} nesnesine çevrilir. Ekrana tekrar çizim yapmaz.
   */
  function notuGuncelle(index, yeniNot) {
    chrome.storage.local.get({ kelimeler: [] }, (data) => {
      const liste = data.kelimeler;
      if (typeof liste[index] === "string") {
        liste[index] = { ad: liste[index], not: yeniNot };
      } else {
        liste[index].not = yeniNot;
      }
      chrome.storage.local.set({ kelimeler: liste });
    });
  }

  /**
   * Verilen sıradaki kelimeyi listeden siler ve listeyi yeniden çizer.
   * Parametre: index (metin olarak gelebilir; splice bunu sayıya çevirir).
   */
  function kelimeSil(index) {
    chrome.storage.local.get({ kelimeler: [] }, (data) => {
      const liste = data.kelimeler;
      liste.splice(index, 1);
      chrome.storage.local.set({ kelimeler: liste }, listeyiYukle);
    });
  }

  // 4. EXCEL İNDİRME
  document.getElementById("excelIndirBtn").onclick = () => {
    chrome.storage.local.get({ kelimeler: [] }, (data) => {
      if (data.kelimeler.length === 0) return alert("Liste boş!");
      // CSV'nin başına UTF-8 BOM eklenir; Excel'in Türkçe karakterleri doğru okuması için gereklidir.
      let csv = "\ufeffKelime;Not\n";
      data.kelimeler.forEach(k => {
        const obj = typeof k === "string" ? { ad: k, not: "" } : k;
        // DİKKAT: kelime (ad) için tırnak kaçışı yapılmıyor; içinde tırnak varsa CSV bozulur. Ayrıca = + - @ ile başlayan kelime Excel'de formül olarak çalışabilir. Not alanında tırnak kaçışı yapılıyor.
        csv += `"${obj.ad}";"${(obj.not || "").replace(/"/g, '""')}"\n`;
      });
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "kelimelerim.csv";
      link.click();
    });
  };

  // Popup açılınca listeyi ilk kez yükler.
  listeyiYukle();
});