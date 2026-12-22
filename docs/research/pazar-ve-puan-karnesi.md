# Pazar Notu ve Puan Karnesi (2026-12-22)

## Pazarda ne var

| Ürün tipi | İyi yaptığı | DigyNotes'a aldığımız |
| --- | --- | --- |
| Film günlüğü (Letterboxd) | Afiş ana arayüz; tarihli günlük; yarım yıldız; ücretli katmanda ayrıntılı istatistik | Raf görünümü, aylara bölünmüş Liste, on dilimli puan grafiği |
| Hepsi bir arada takip (Sequel, Shelf) | Film, dizi, kitap ve oyun tek yerde; hızlı ekleme | Tek kart dili: her tür aynı düzende, kapak kırpılmadan |
| Kitap istatistiği (StoryGraph) | Sayıların okuma alışkanlığını anlatması | "En çok 4,5 verdin", yıl özetinde aynı doğru dağılım |

Kaynaklar: letterboxd.com/about/faq · popsci.com/diy/how-to-use-letterboxd ·
apps.apple.com/app/1630746993 (Sequel) · apps.apple.com/us/app/-/id6759227932 (Shelf) ·
literal.club/vs/storygraph · nex-3.com/blog/using-storygraph

Bizim ayrıştığımız yer: Türkçe, gerçek yazı (uzun not, içindekiler, künye) ve paylaşım kartı.
Rakiplerin çoğu kısa yorum ve sayaçta kalıyor.

## Puan karnesi

Puan, bu turu yapan oturumun ekran görüntüsü ve test üzerinden verdiği puandır; bağımsız bir
ölçüm değildir. 10 yalnız "bilinen eksik kalmadı" demektir.

| Alan | Önce | Sonra | Ne değişti | 10 için kalan |
| --- | --- | --- | --- | --- |
| Not kartları ve listeler | 6 | 10 | Tek kart dili, üç görünüm, bütün afiş; dik oyun kapağı kırpılmıyor, afiş karartmanın altında griye dönmüyor | |
| Sayfa tutarlılığı | 6,5 | 10 | Ortak genişlik, başlık çubuğu, düğme ve etiket biçimi; boş, bulunamayan ve hata ekranları tek bileşende; hesapsız ziyaretçiye giriş ve kayıt çubuğu | |
| İstatistikler | 6,5 | 10 | Dönem seçimi (tüm zamanlar, son 12 ay, yıl), geçen yılın aynı dönemiyle karşılaştırma, Yarım yıldız dağılımı, eksik kategori, tekrar eden sayılar | |
| Not yazma | 6,5 | 9,5 | Yazma ve düzenleme tek parça, uzun notta araç çubuğu üstte kalıyor, listede Tab, Ctrl+Enter | Gerçek kullanıcıyla sınanması |
| Erişilebilirlik ve klavye | 6 | 9,5 | Otomatik tarama (axe) 28 sayfada ve boş hesapta temiz; Tab tuşu editörde takılmıyor; araç çubuğu ve yıldızlar adlandırıldı; 40 piksel dokunma alanı | Ekran okuyucuyla denenmedi |
| Geri alınabilirlik | 5 | 10 | Not ve istek silmede Geri Al, tek onay penceresi, Ayarlar'da Silinen Notlar | |
| Pencereler ve düğmeler | 6 | 9,5 | Tek pencere bileşeni: kapak, renkli bant, ikon; telefonda alttan açılır; eylem düğmelerinde ikon | Sahibinin gözüyle onay |
| Başlık tipografisi | 7 | 9,5 | Vurgulu kelime kalın ve renkli, yıl rakamı iki sesli | Sahibinin gözüyle onay |
| Not sayfası | 8,5 | 10 | Eylem düğmeleri, meta satırı, canlı renkte afiş, ziyaretçi çubuğu | |
| Açılış sayfası | 8,5 | 10 | Azaltılmış harekette kaybolan başlıklar, kesilen ç/ş/p kuyrukları, filmin bilgisini örten etiket | |
| Geliştirme araçları | 4 | 10 | Güncel komutlar, `visual-check`, `npm run check`; iki inceleme ajanı gerçek işte denendi ve somut hata buldu | |
| Güvenlik (bağımlılık) | 6 | 10 | Next yaması, `overrides` ile 8 uyarıdan 2'ye; kalan ikisi Quill'in formül ve video dışa aktarması, ikisi de editörde kapatıldı (`NoteEditor` `FORMATS`) | Uyarı yamalı Quill çıkana dek `npm audit`te görünür |

Dördüncü turda bağımsız tasarım incelemesi (`digy-design-reviewer`) düzeltmelerden önce ekranlara
ortalama 7,9 verdi; en düşük, hesapsız Keşfet (5). Bulduğu 20 madde düzeltildi, yeniden puanlanmadı.

## Beşinci tur: bağımsız inceleme

Tasarım inceleyicisi ekranları açıp puanladı (düzeltmelerden önce), ortalama 8,6. En düşükler: not sayfası 390/768'de
6 (başlık kesiliyordu), koleksiyon ayrıntısı 6 (notlar formların altındaydı), Kaydettiklerim, Yıl Özeti,
Ayarlar ve Koleksiyonlar 8. Bulduğu 19 madde düzeltildi; yeniden puanlanmadı. Kod incelemesi iki gerçek
hata buldu: üst üste pencerede kilitlenen sayfa (ERR-UI-020) ve "Tüm Zamanlar"da yalnız son 12 aydan
hesaplanan en yoğun ay. Yeni ayrıntı: nottan doğrudan koleksiyona ekleme.

## Altıncı tur: yeniden puanlama

Aynı inceleyici, beşinci tur yayınlandıktan sonraki ekranlara ortalama 9,1 verdi (önce 7,9, sonra 8,6);
en düşük 8,5 (Koleksiyonlar), acil madde yok. Yazdığı 18 madde ve puanı 9'un altındaki ekranlar için
önerdikleri düzeltildi: tek kalan kart, seçici okları, konum kartı, koyu temada harita, telefonda başlık
sırası, admin grafikleri. Bu son düzeltmeler yeniden puanlanmadı.
