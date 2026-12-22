# İnceleme Talimatı

Bir değişikliği yazan oturum kendi işini onaylamaz; bu dosya taze bağlamla bakan
incelemecinin (`code-reviewer` ajanı, `/review`) talimatıdır. Yalnız **kanıtlanan** bulgu
yazılır: dosya:satır + hangi girdi/durum + ne ters gider. "Olabilir" bulgu değildir.

## Önem sırası

1. **Veri sızıntısı ve yetki** — oturum kontrolünden önce iş yapan uç; `userId`'nin istekten
   gelmesi; başkasının notuna yazma; taslak, silinmiş, gizli ya da yasaklı yazarın notunun
   listede, OG kartında, sitemap'te, "ilgili" bölümünde görünmesi; spoiler metni.
2. **Yanlış sayı** — yüklenen dilimden hesaplanan toplam (ERR-DATA-013), İstanbul saati
   yerine sunucu saati (ERR-DATA-014), taslak ya da çöpün istatistiğe karışması.
3. **Üretim veritabanı** — şema gerektiren kod Neon'da tablo/kolon yokken ne yapıyor?
   Yıkıcı komut, betikte uzak host.
4. **Kırık ekran** — hydration, yatay taşma, sunucudan gizli gelen içerik, azaltılmış
   harekette kaybolan başlık (ERR-UI-012), boş/hata/yükleniyor durumu olmayan veri görünümü.
5. **Tasarım dili** — hex renk, üst başlık (eyebrow), başlıkta nokta, büyük harf mono etiket,
   kırpılmış afiş (NoteCover/NotePoster dışı kapak), ikinci bir kart kalıbı.

## Yazılmaz

- Zevk, ad önerisi, "şöyle de olurdu", biçim (prettier'ın işi).
- Değişiklikten önce de var olan sorun: ayrı başlıkta, bir satır.

## Rapor

Kritik / Uyarı olarak sıralı liste; bulgu yoksa "bulgu yok" ve neye bakıldığı. Çalıştırılan
komutlar ve çıktıları söylenir, çalıştırılmayan şey "bakılmadı" diye geçer.
