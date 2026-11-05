# Araştırma — Uygulama İçi Sanatsal Detaylar (Cinémathèque)  (2026-11-05)

## Soru

Not detayı, listeler, profil/keşfet/istatistik ve boş/yükleme/geçiş ekranlarına
sahibin kurallarını (eyebrow yok, özel imleç yok, küçük büyük harfli mono etiket
yok, yalnız transform/opacity, reduced motion, tekrarlanan öğede backdrop-blur yok)
bozmadan hangi somut, ucuz ve "sinematek" havasına uyan detaylar eklenebilir?

> Kapsam notu: yalnız bu dosya yazıldı; projede kod değişmedi. Mevcut durum
> okundu: `src/components/ReadingProgress.tsx` (2 px vurgu çizgisi, `useScroll` +
> spring) zaten var; `src/app/posts/[id]/loading.tsx` `animate-pulse` iskeleti
> kullanıyor; `MaskLine` yalnız landing'de (`src/components/landing/Motion.tsx`).

---

## Platform Durumu (Kasım 2026)

| Özellik | Durum | Kaynak |
|---|---|---|
| React `<ViewTransition>` | React 19.3 hattında; dokümandaki örneklerin çoğu canary'ye sabitli, Suspense örneği `react: 19.3.0`. Yalnız Transition / `<Suspense>` / `useDeferredValue` içindeki güncellemeler tetikler; geri tuşu (popstate) animasyonu React tarafından atlanır | https://react.dev/reference/react/ViewTransition |
| Next 16 entegrasyonu | Next rehberine göre (son güncelleme 2026-10-15) App Router'da **yapılandırma gerekmez**; rota gezintileri transition sayıldığı için `<ViewTransition>` kendiliğinden çalışır. `<Link transitionTypes={['nav-forward']}>` ve `router.push(..., { transitionTypes })` var | https://nextjs.org/docs/app/guides/view-transitions |
| `experimental.viewTransition` bayrağı | 16.2 belgelerinde hâlâ deneysel; bir Next ekip üyesi bayrağın PR #96098 ile kaldırıldığını, artık gerekmediğini söylüyor. Bayrağın hangi sürümde kalktığı doğrulanamadı. DigyNotes `next ^16.4.3` + `react ^19.3.1` kullandığı için bayraksız yolun geçerli olması beklenir, denenmeli | https://github.com/vercel/next.js/discussions/97925 · https://unpkg.com/next@16.2.5/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/viewTransition.md |
| View Transitions API (aynı belge) | caniuse: Chrome 111+, Safari 18+, Firefox 144+, küresel %93,17. Tür ve `view-transition-class` için Next: "Chromium 125+ ve yeni Safari/Firefox"; desteklemeyen tarayıcıda geçiş animasyonsuz olur, uygulama bozulmaz | https://caniuse.com/view-transitions · https://nextjs.org/docs/app/guides/view-transitions |
| `animation-timeline: view()/scroll()` | caniuse: Chrome/Edge 115+, Safari/iOS 26.0+, Firefox 159+, küresel %89,12. Bir 2026 yazısına göre Firefox 152'de (Haziran 2026) bu özellik hâlâ kararlı sürümde bayrak arkasındaydı ve Interop 2026 önceliği; Safari 26.4 iş parçacıklı çalışmayı ekledi, 26.5 doğruluk hatalarını düzeltti. Firefox 159'un kararlı sürüme ne zaman çıktığı doğrulanamadı | https://caniuse.com/mdn-css_properties_animation-timeline_view · https://www.buildmvpfast.com/blog/css-scroll-driven-animations-replace-js-2026 · https://developer.chrome.com/docs/css-ui/scroll-driven-animations |
| `sibling-index()` | Chrome/Edge 138+, Safari 26.2+, Firefox 154+, küresel %86,34 | https://caniuse.com/mdn-css_types_sibling-index |
| `@starting-style` | Chrome 117+, Safari 17.5+, Firefox 129+, küresel %93,42 | https://caniuse.com/mdn-css_at-rules_starting-style |
| `initial-letter` | Chrome 110+ kısmi, Safari kısmi (`-webkit-` önekli görünüyor), Firefox yok | https://caniuse.com/css-initial-letter |
| motion `useScroll` | Kaydırmaya bağlı animasyonlar mümkün olduğunda tarayıcının yerel `ScrollTimeline`ında çalışır, gerekirse JS'e düşer; `whileInView` havuzlanmış IntersectionObserver kullanır | https://motion.dev/docs/react-scroll-animations |
| Ucuz özellikler | Animasyonu `opacity` ve `transform` ile sınırla; bulanıklık (gölge dahil) boyamayı pahalılaştırır | https://web.dev/articles/animations-guide |

**Kademeli geliştirme kalıbı** (bütün CSS kaydırma fikirlerinde aynı):

```css
/* Varsayılan: öğe görünür, hareketsiz. Desteklemeyen tarayıcı burada kalır. */
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .x { animation: x-kf linear both; animation-timeline: view(); animation-range: entry 0% entry 100%; }
  }
}
```

Ekosistem notu: `guides/04-motion.md` § 7 aynı kalıbı veriyor ve aralığın
`entry 100%`te bitmesini istiyor (`cover N%` sayfanın sonundaki öğe için hiç
tamamlanmaz). § 8 fill-mode tuzağını anlatıyor: `both` yalnız kaydırma
zaman çizelgesinde güvenli değil, son karede kalan `translate: 0` bile bir
`position: fixed` çocuğu kapana kısabilir (projede ERR-UI-004). **Kural:**
kaydırmayla canlanan öğenin içinde sabit konumlu (fixed) çocuk olmasın; hareketi
`translate`/`scale` ile değil `opacity` ile bitir ya da bitiş karesini
`translate: none` yap.

---

## Benzer Çözümler

| Ürün/Proje | Yaklaşım | Kaynak |
|---|---|---|
| Letterboxd (film sayfası) | Geniş film karesi 400 px sayfa başlığı, alt yarısı koyu zemine eriyen degrade; başlık bloğu `-120px` ile kareye biner, `230px 1fr` ızgara | https://blakecrosley.com/guides/design/letterboxd (üçüncü taraf analiz; CSS temsili) |
| Letterboxd (poster ızgarası) | Hover'da kart `scale(1.05)` + gölge, 150 ms ease-out; alttan siyaha giden örtü 200 ms'de belirir, başlık ve yıl görünür; 2:3 oran, 8 px boşluk | aynı kaynak |
| Letterboxd (günlük) | İzleme tarihi (yazma tarihi değil), takvimde gün hücresine poster küçük resmi: izlemedeki boşluklar görünür | aynı kaynak |
| Letterboxd Year in Review | Satır içi video ve büyük görsellerle kaydırılan uzun format | https://cactuslab.com/work/letterboxd-year-in-review |
| A24 (tüm filmler) | Kart yerine tablo: Yıl / Film / Yönetmen / Oyuncular kolonları, yıl grup başlıkları, `Year ↓` sıralama | https://a24films.com/films |
| Criterion Collection | Her yayının kalıcı "spine number"ı; yeniden basımda numara korunur, koleksiyon dört haneye ulaştı | https://www.mentalfloss.com/entertainment/movies/facts-criterion-collection · https://forum.dvdtalk.com/dvd-talk/573820-criterion-numbering.html (forum, zayıf kaynak) |
| Rijksmuseum (Q42 + Fabrique) | Görsel önce: çok büyük, her ekranda doğru kırpılmış görseller; en küçük ayrıntıya yakınlaştırma; sayfanın üstüne açılan hikâye katmanı | https://q42.nl/en/work/rijks-website1 |
| Apple tvOS HIG | Odakta hafif paralaks derinlik verir; poster başlığı ön katmanda | https://developer.apple.com/design/human-interface-guidelines/images.md |
| Dergi "end mark" | Makalenin bittiğini gösteren küçük kare ya da logo (∎, U+220E) | https://en.wikipedia.org/wiki/End_mark · https://en.wikipedia.org/wiki/Tombstone_(typography) |
| scroll-driven-animations.style (Bramus) | CSS'li demolar: okuma ilerlemesi, kapak kartından sabit başlığa, görsel belirme, kapak akışı (cover flow), yığılan kartlar, küçülen başlık + gölge, kaydırma gölgeleri | https://scroll-driven-animations.style/ |
| Next "Frames" demosu | Küçük resimden kahramana morph, iskeletten içeriğe Suspense geçişi, yönlü kaydırma, aynı rotada çapraz geçiş | https://react-view-transitions-demo.labs.vercel.dev · https://github.com/nextjs/react-view-transitions-demo |
| Linear (boş durum) | Sakin, tek renk, düğmesiz boş gelen kutusu; kişilik kopyada. **İkinci el** kaynaklar, Linear'ın resmi yönergesi bulunamadı | https://www.eleken.co/blog-posts/empty-state-ux |

---

## Öneri — Etki/Efor Sıralı 20 Fikir

Sıralama: **E** etki (1–3), **Ç** çaba (1–3). İlk 8 madde birlikte bir "sinematek
cilası" turu olur; çoğu CSS'tir.

Ortak değerler: eğri `cubic-bezier(0.22, 1, 0.36, 1)` (ekosistem `EASE`),
süreler 160 / 280 / 500 ms (`DUR`), kaydırmada `linear`.

### 1. Kapak Kareyi Sayfaya Erit (detay) — E3 Ç1

- **Ne:** Kapak görseli yuvarlatılmış bir kutu yerine sayfanın ilk 360–420 px'ini
  kaplar, alt %55'i `--bg-base`e erir; başlık bloğu `-96px` ile karenin üstüne
  biner, solda 2:3 poster (`w-[180px]` masaüstü, `w-[112px]` telefon) hairline
  çerçeveyle.
- **Kaynak:** Letterboxd film sayfası analizi (blakecrosley, yukarıda); Rijksmuseum "görsel önce" (Q42).
- **Neden uyar:** Sinema salonunda perdenin ışığı karanlığa dağılır; kutu içine
  hapsedilmiş görsel "kart", eriyen görsel "perde" okunur.
- **Taslak:** Statik, hareketsiz. Degrade yerine maske, böylece iki temada da
  zemin rengini bilmek gerekmez:
  `mask-image: linear-gradient(to bottom, #000 40%, transparent 100%)`.
  Açık temada aynı maske kemik kâğıda erir. Kapak yoksa (`image === ""`) alan
  hiç çizilmez, başlık yukarı çıkar. Hex yalnız maske alfa kanalı içindir (renk değil).
- **Ne zaman yanlış:** Seyahat notlarında yatay manzara iyi, ama kitap kapağı
  dikey ve düşük çözünürlüklüyse geniş kırpma bulanık görünür. Kitap kategorisinde
  kareyi atla, yalnız posteri göster.

### 2. Kaydırmayla Kapak Paralaksı ve Sönmesi (detay) — E3 Ç1

- **Ne:** Okuyucu aşağı inerken kapak kare yarım hızda kalır ve kararır, poster
  biraz daha hızlı yukarı kayar: iki katman, derinlik.
- **Kaynak:** Apple tvOS paralaks ilkesi (katmanlı derinlik); "Cover Card to Fixed Header" ve "Image Reveal" demoları, https://scroll-driven-animations.style/.
- **Taslak (CSS, JS yok):**
  ```css
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      .cover-still { animation: still-drift linear both; animation-timeline: view(); animation-range: exit 0% exit 100%; }
      .cover-poster { animation: poster-lift linear both; animation-timeline: view(); animation-range: exit 0% exit 80%; }
    }
  }
  @keyframes still-drift  { to { translate: 0 80px; opacity: .25; } }
  @keyframes poster-lift { to { translate: 0 -24px; } }
  ```
  Değerler: kare 0 → 80 px (yarım hız hissi), opaklık 1 → 0,25; poster −24 px.
  Kapsayıcıda `overflow: clip`. Kare ve poster içinde fixed çocuk yok.
- **Ne zaman yanlış:** Firefox kararlıda henüz yoksa orada hareketsiz kalır;
  bu kabul edilebilir. `useScroll` ile JS sürümü yazmak bu fark için değmez.

### 3. Okuma Bitince "Son" İşareti ve Künye (detay) — E3 Ç1

- **Ne:** Son paragrafın sonuna satır içi küçük bir vurgu karesi (∎, 0,55em,
  `--gold`); altında jenerik düzeninde bir künye bloğu: solda sağa yaslı rol
  (`Yönetmen`, `Yıl`, `İzlendi`, `Not Alındı`), sağda değer. Rol `text-[var(--text-muted)]`
  sans 13 px normal harf; değer 15 px; tarih ve yıl `.dn-mono`.
- **Kaynak:** Dergi end mark geleneği, https://en.wikipedia.org/wiki/End_mark ; Letterboxd'un "izleme tarihi ≠ yazma tarihi" ayrımı.
- **Neden uyar:** Film jenerikle biter; notun da bir "son"u olur. Okuma
  ilerleme çizgisinin vardığı yer görünür hale gelir.
- **Taslak:** Quill HTML'ine dokunmamak için işaret içeriğin içine değil,
  künyenin ilk satırının başına gerçek bir `<span aria-hidden>` olarak konur.
  Künye görünüme girince tek seferlik `opacity 0 → 1`, `translate 0 8px → 0`, 280 ms
  (CSS `view()`; aralık `entry 0% entry 100%`).
- **Ne zaman yanlış:** Çok kısa notlarda (ReadingProgress'in kapalı olduğu
  eşik) işaret gereksiz tören olur; aynı eşiği kullan.

### 4. Poster Kartında Jenerik Hover'ı (liste) — E3 Ç1

- **Ne:** Fare üstüne gelince görsel kart içinde %3 büyür (kart değil, görsel:
  düzen kıpırdamaz), alttan `ink` örtü (`bg-gradient-to-t from-ink/80`) belirir,
  başlık + yıl + puan 6 px yukarıdan oturur; çerçeve `border-accent/40`.
- **Kaynak:** Letterboxd poster hover'ı (150 ms scale, 200 ms örtü) — blakecrosley analizi.
- **Taslak:** `transition: transform 300ms var(--ease), opacity 200ms var(--ease)`
  (asla `transition-all`). Görsel `scale: 1.03`, metin `translate: 0 6px → 0`,
  `opacity 0 → 1`. Yalnız `@media (hover: hover) and (pointer: fine)`; klavyede
  aynı durum `:focus-visible` ile. Telefonda metin hep görünür (hover yok).
  Örtüde `backdrop-blur` yok (sahip kuralı, ERR-PERF-001).
- **Ne zaman yanlış:** Başlık zaten kartın altında yazıyorsa örtüde tekrar etme;
  örtüye yalnız puan ve yıl koy.

### 5. Kart → Detay Poster Morph'u (View Transition) — E3 Ç2

- **Ne:** Listedeki poster, detay sayfasındaki postere uçarak dönüşür; geri
  gelirken tersi.
- **Kaynak:** Next rehberi Adım 1, https://nextjs.org/docs/app/guides/view-transitions ; React `name`/`share` kuralları, https://react.dev/reference/react/ViewTransition.
- **Taslak:**
  ```tsx
  import { ViewTransition } from "react";
  <ViewTransition name={`poster-${post.id}`} share="poster-morph" default="none">
    <ResilientImage … />
  </ViewTransition>
  ```
  ```css
  ::view-transition-group(.poster-morph) { animation-duration: 380ms; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
  ::view-transition { pointer-events: none; }
  @media (prefers-reduced-motion: reduce) {
    ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation-duration: 0s !important; }
  }
  ```
  Next örneğindeki `filter: blur(3px)` ara karesini **alma**: sahip kuralı
  transform/opacity, ayrıca bulanıklık pahalı (web.dev).
- **Riskler (önemli):**
  1. Hedef sayfa önce Suspense fallback'ine düşerse çift oluşmaz, morph olmaz
     (Next rehberi: "If the destination suspends into a fallback first, no pair
     forms"). `/posts/[id]` bir `loading.tsx` taşıyor; bu yüzden morph büyük
     olasılıkla yalnız önceden yüklenmiş/önbellekli gezintide oynar. Denenmeli;
     doğrulanamadı.
  2. İsim uygulama genelinde tekil olmalı. Aynı not hem sabitlenmiş şeritte hem
     listede, ya da `RecentlyViewed` ile listede aynı anda görünürse hata verir.
     İsmi yalnız ana listede ver.
  3. Geri tuşunda React animasyonu atlar (popstate). İki taraf görüş alanı
     dışındaysa çift oluşmaz.
- **Ne zaman yanlış:** Mevcut sayfa geçiş sarmalayıcısı (opaklık) ile üst üste
  binerse çift animasyon olur; biri seçilmeli (bkz. 20).

### 6. Başlık Maske Belirişi (detay, profil) — E2 Ç1

- **Ne:** Not başlığı satır satır, taşması gizli kutudan %100 aşağıdan yukarı
  çıkar; serif italik vurgu kelimesi aynı satırla gelir.
- **Kaynak:** Satır maske deseni, Codrops "Layout with Reveal Animations", https://tympanus.net/codrops/2021/07/28/layout-with-reveal-animations-and-content-preview ; landing'deki `MaskLine` aynı deseni zaten uyguluyor.
- **Taslak:** `MaskLine`'ı landing'den ortak bir yere taşı. `y: "100%" → 0`,
  560 ms `EASE`, satırlar arası 70 ms; alt başlık/meta 120 ms sonra opaklıkla.
  SSR kuralı: `initial={reduce || hydrating ? false : …}` (ERR-UI-008). Sonuç:
  ilk yüklemede (sunucu HTML'i) animasyon yok, istemci gezintisinde var. Bu
  doğru davranış.
- **Ne zaman yanlış:** Morph (5) ile aynı anda oynarsa göz iki yere bölünür;
  morph varken başlık animasyonunu 200 ms geciktir ya da yalnız opaklık yap.

### 7. Yüklemede İskelet = Son Düzen (yükleme) — E2 Ç1

- **Ne:** İskelet son ekranın birebir provası: detayda eriyen kare + 2:3 poster
  yuvası + başlık çubukları; listede poster oranlı (2:3) hücreler. Şimdiki
  `loading.tsx` 280/380 px yuvarlatılmış bir kutu çiziyor; 1 uygulanınca uyumsuz kalır.
- **Kaynak:** Next "Suspense reveal" adımı (iskelet çıkar 150 ms, içerik 210 ms
  gecikmeli girer), https://nextjs.org/docs/app/guides/view-transitions.
- **Taslak:** `animate-pulse` yerine ya hiç hareket ya da yavaş opaklık nabzı
  (0,55 ↔ 0,85, 1,6 s, `ease-in-out`); parıltı istenirse arka plan konumu değil,
  sahte öğe `translate: -100% → 100%` ile (transform, 1,8 s linear). Reduced
  motion'da tamamen dur. İsteğe bağlı: Suspense fallback'ine
  `<ViewTransition exit="skeleton-out" default="none">`, içeriğe
  `enter="content-in"`; çıkış 150 ms opaklık, giriş 8 px + opaklık 210 ms, 150 ms gecikme.
- **Ne zaman yanlış:** Yanıt 300 ms altında geliyorsa iskelet bir kare görünüp
  kaybolur: bu titreşimdir. Ekosistem 420 ms eşik veriyor (`guides/04-motion.md` § 8).

### 8. Liste Kartlarının Kademeli Girişi (liste) — E2 Ç1

- **Ne:** Kartlar görünüme girerken 12 px yukarı ve opaklıkla, sırayla gelir.
- **Kaynak:** CSS `view()` belirme (Chrome belgesi) ve `sibling-index()` (caniuse); motion `whileInView` alternatifi.
- **Taslak (CSS):**
  ```css
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      .poster-card { animation: card-rise linear both; animation-timeline: view(); animation-range: entry 10% entry 60%; }
    }
  }
  @keyframes card-rise { from { opacity: 0; translate: 0 12px; } to { opacity: 1; translate: none; } }
  ```
  Kaydırma bağlı olduğu için sıra kendiliğinden oluşur; aynı satırdaki kartlara
  küçük kayma için `animation-range-start: calc(entry 10% + sibling-index() * 2%)`
  gibi bir ofset denenebilir (destek: Chrome 138+, Safari 26.2+, Firefox 154+;
  yoksa satır birlikte gelir, sorun değil).
  İlk ekrandaki kartlar zaten görünür; animasyon yalnız aşağıdakilerde fark edilir.
  Sonsuz kaydırmada yeni gelen sayfa da aynı kuralı alır, JS yok.
- **Ne zaman yanlış:** Kullanıcı hızlı kaydırıp aranan notu ararken her kartın
  belirmesi gecikme hissi verir; aralığı kısa tut (`entry 60%`te bitsin), büyük
  ofset verme.

### 9. Puanın Mühür Gibi Basılması (detay) — E2 Ç1

- **Ne:** Yıldızlar soldan sağa dolgusuyla bir kez dolar (dolgu katmanı `scaleX`
  0 → puan/5, 520 ms `EASE`, 200 ms gecikme); sayısal puan ("4,5") baştan sabit yazılı.
- **Kaynak:** Letterboxd yarım yıldızın %50 degrade kırpımı (blakecrosley); ekosistem kuralı "veri değeri 0'dan sayılmaz", `guides/04-motion.md` § 9.
- **Taslak:** Gri yıldız şeridinin üstünde aynı yıldızların `--gold` kopyası,
  `transform-origin: left`, `scaleX`. `aria-label="5 üzerinden 4,5"`, şeritler
  `aria-hidden`. Yalnız istemci gezintisinde (hydrating kuralı).
- **Ne zaman yanlış:** Puan listede, kartlarda tekrar tekrar dolarsa süs olur;
  yalnız detay sayfasında, tek seferlik.

### 10. Arşiv Numarası (detay, kart) — E2 Ç2

- **Ne:** Her nota kalıcı bir sıra numarası, Criterion'ın sırt numarası gibi:
  `№ 142`. Meta satırında, tarihin yanında (başlığın **üstünde değil**: eyebrow yasağı).
- **Kaynak:** Criterion spine number geleneği (Mental Floss; DVD Talk forumu, zayıf kaynak).
- **Neden uyar:** Kişisel arşivi "koleksiyon" yapar; sayı kullanıcının emeğini
  sessizce gösterir.
- **Taslak:** `.dn-mono` 13 px, `--text-muted`, normal harf. Numara yazımda
  sabitlenmeli (silinen not numarayı geri vermez), yani şema alanı gerekir:
  `Post.archiveNo Int?` + kullanıcı başına sayaç. Bu yüzden Ç2; şema değişikliği
  Neon'a sahibin uygulamasını gerektirir (CLAUDE.md DB kuralı).
- **Ne zaman yanlış:** Taslaklar ve silinenler numarayı karıştırır; numara
  yalnız ilk yayımda verilmeli. Kullanıcı numarayı "kaç not yazdım" sayacı sanırsa
  kafa karışır.

### 11. Profil Başlığı Yapışkan Şeride Küçülür (profil) — E2 Ç2

- **Ne:** Büyük ad (display) ve avatar, kaydırınca küçülüp üstte ince bir şeride
  dönüşür; şeridin altına hairline çizgi ve hafif gölge gelir.
- **Kaynak:** "Cover Card to Fixed Header" ve "Shrinking Header + Shadow" demoları, https://scroll-driven-animations.style/.
- **Taslak:** `animation-timeline: scroll(root)`, `animation-range: 0 220px`;
  ad `scale: 1 → 0.58` (`transform-origin: left center`), avatar `scale 1 → 0.5`,
  şerit çizgisi `opacity 0 → 1`. Gölge animasyonu yerine ayrı bir katmanın
  opaklığı (gölgenin kendisini canlandırmak boyama maliyeti). `@supports` dışında
  başlık normal akar.
- **Ne zaman yanlış:** AppShell'in kendi yapışkan başlığı varsa iki yapışkan
  katman üst üste biner; profil şeridi AppShell başlığının altına (`top` = başlık
  yüksekliği) oturmalı ya da hiç yapılmamalı.

### 12. Yıla Göre Gruplu Arşiv Görünümü (notlar) — E2 Ç2

- **Ne:** Izgaraya ek "liste" görünümü: yıl grupları, büyük serif italik yıl
  başlığı (`.dn-display italic`, 40–56 px) yapışkan; satırda başlık, yaratıcı,
  puan, tarih kolonları.
- **Kaynak:** A24 tüm filmler tablosu, https://a24films.com/films .
- **Neden uyar:** Sinematek katalog fişi; uzun arşivde ızgaradan hızlı taranır.
- **Taslak:** `position: sticky; top: var(--header-h)`. Yıl başlığı yapışınca
  hafif sönme: `view()` ile `animation-range: exit-crossing 0% exit-crossing 100%`,
  `opacity 1 → .35`. İmleç kuralı: satır hover'ında yalnız arka plan
  `bg-[var(--bg-raised)]`, 160 ms. Yıl Istanbul saatine göre (ERR-DATA-014),
  sayılar imleçli sayfalamadan değil `summary=1`'den (ERR-DATA-013).
- **Ne zaman yanlış:** İmleçli sayfalamada grup başlığı sayfa sınırında iki kez
  basılabilir; grup başlığını önceki satırın yılıyla karşılaştırarak çiz.

### 13. Sayılar: Yuvarlanan Rakam Yalnız İlk Ekranda (istatistik, profil) — E2 Ç1

- **Ne:** İstatistik sayfasının ilk ekranındaki 2–3 büyük sayı rakam şeridi
  olarak yerine oturur; aşağıdaki sayılar sabit durur, yanlarındaki çubuk/halka
  görünüme girince dolar.
- **Kaynak:** Ekosistem `snippets/rolling-number.tsx` ve kuralı (`guides/04-motion.md` § 9); alternatif kütüphane NumberFlow (`@number-flow/react`, MIT), https://context7.com/websites/number-flow_barvian_me/llms.txt?tokens=10000 .
- **Taslak:** Sayı 500 ağırlık, sıkı aralık; birim küçük ve sönük ("not",
  "saat"). Rakam şeridi `translateY`, 700 ms `EASE`, basamaklar arası 40 ms.
  Ondalık virgül (`formatRating`).
- **Çelişki (açıkça işaret):** Görevdeki "number counters" isteği, 0'dan sayan
  sayaç olarak uygulanırsa ekosistem kararıyla çelişir: "Veri değeri 0'dan
  sayılmaz" (Açılış Zili, 12 Ekim 2026). Öneri rakam şeridi, 0'dan sayma değil.
- **Ne zaman yanlış:** Sayı küçükse (3 not) gösteri gülünç kaçar; tek haneli
  değerlerde animasyonu atla.

### 14. Grafiklerin Kendi Animasyonunu Kapat, Kabı Belirt (istatistik) — E2 Ç1

- **Ne:** recharts'ın SVG öznitelik animasyonu yerine grafik kabı görünüme
  girince opaklık + 8 px; çubuk grafikte isteğe bağlı kabın `scaleY 0.92 → 1`
  (`transform-origin: bottom`), 420 ms.
- **Kaynak:** web.dev (yalnız transform/opacity); sahip kuralı.
- **Taslak:** `isAnimationActive={false}`; kap için CSS `view()` belirme (8).
  recharts zaten `next/dynamic` + `ssr: false` ile tembel yükleniyor; yer tutucu
  aynı yükseklikte olsun ki belirme düzen kaydırmasına dönüşmesin.
- **Ne zaman yanlış:** Aylık seri değişince (yıl seçici) kap yeniden belirmesin;
  değişimde yalnız kısa çapraz geçiş (`key` + `<ViewTransition>` ya da 160 ms opaklık).

### 15. Boş Durum: Boş Film Çerçevesi (boş durumlar) — E2 Ç1

- **Ne:** İllüstrasyon yerine tek nesne: 2:3 oranlı, kesikli hairline çerçeve
  (boş poster yuvası), altında bir satır serif italik vurgulu Title Case başlık
  ("Arşivin Henüz *Boş*"), bir cümle açıklama, tek hap düğme ("İlk Notunu Yaz").
- **Kaynak:** Linear'ın sakin, tek renk boş durumları (ikinci el, eleken); Sprout/Lightning yönergesi: küçük illüstrasyon, kısa kopya.
- **Taslak:** Giriş `@starting-style` ile: `opacity 0`, `translate 0 6px` →
  görünür, 280 ms; reduced motion'da yalnız opaklık. Kaydedilenler, koleksiyon,
  bildirim, arama boşluğu aynı bileşenden farklı kopyayla. Başlıkta nokta yok.
- **Ne zaman yanlış:** Arama sonucunda "boş" ile "bulunamadı" farklıdır; aramada
  çerçeve değil, sorguyu tekrar eden metin ve filtre temizleme düğmesi.

### 16. Yönlü Sayfa Geçişi + Sabit Başlık (geçişler) — E2 Ç2

- **Ne:** Listeden detaya ileri (içerik sola 40 px, eskisi 150 ms'de söner,
  yenisi 210 ms 150 ms gecikmeli gelir), "Geri" bağlantısında tersi; AppShell
  başlığı kıpırdamaz.
- **Kaynak:** Next rehberi Adım 3 (`transitionTypes`, `nav-forward`/`nav-back`, 60 px, `view-transition-name: site-header`).
- **Taslak:** Next'in 60 px'i yerine 40 px (uygulama içi, sakin). Sarmalayıcı
  her `page.tsx`'te, layout'ta değil (layout kalıcı, enter/exit tetiklenmez).
  Reduced motion'da kaydırma kalkar, yalnız çapraz geçiş kalır.
  View transition pseudo-öğeleri ayrı katman olduğu için ERR-UI-004'teki
  "ata öğede transform" tuzağı oluşmaz; ama mevcut opaklık sarmalayıcısı kaldırılmalı.
- **Ne zaman yanlış:** Tarayıcının geri tuşu tür taşımaz, yönlü kayma oynamaz;
  tutarsız hissedebilir. Bu yüzden 5 ve 16 birlikte değil, önce 5.

### 17. Okuma İlerlemesini CSS'e Taşı (detay) — E1 Ç1

- **Ne:** Var olan 2 px çizgi aynen kalır; `useScroll` + spring yerine
  `animation-timeline: scroll(root)` ile `scaleX 0 → 1`. JS paketi ve istemci
  bileşeni küçülür; desteklemeyen tarayıcıda mevcut JS sürümü yedek olarak kalabilir.
- **Kaynak:** "Reading Progress Indicator" demosu, https://scroll-driven-animations.style/ ; motion'un `useScroll`ı zaten yerel ScrollTimeline'a çıkıyor (motion.dev), yani performans kazancı küçük.
- **Taslak:** Gövdeye bağlı kalması için `view()` + `animation-range: contain 0% contain 100%`
  (gövde başlıktan sonra başlıyor). Bitişte çizgi 400 ms'de söner (ayrı opaklık katmanı).
- **Ne zaman yanlış:** Kazanç küçük; mevcut bileşen çalışıyorsa önceliği düşük.

### 18. Keşfet Başlığında Poster Duvarı (keşfet) — E2 Ç3

- **Ne:** Keşfet'in üstünde 3–4 sütun topluluk posteri; kaydırınca komşu sütunlar
  zıt yönlerde ±32 px kayar.
- **Kaynak:** "Reverse-Scrolling Columns" demosu, https://scroll-driven-animations.style/ ; Rijksmuseum'un büyük görsel önce yaklaşımı.
- **Taslak:** Sütun başına `translate`; `scroll(root)` aralık `0 400px`.
  Görseller `responsive` loader ile küçük boyda; ekrandan çıkınca hareket zaten
  durur (kaydırma bağlı). Sayfanın yalnız ilk 360 px'i.
- **Ne zaman yanlış:** Yalnız herkese açık notların posterleri; spoiler/gizli
  notlar asla. Az içerikli toplulukta duvar tekrarlı görünür (en az 16 farklı
  poster yoksa yapma). Çaba yüksek, etkisi landing'deki sahnelerle örtüşüyor.

### 19. Drop Cap: İlk Harf Newsreader (detay) — E1 Ç1

- **Ne:** Uzun notlarda ilk paragrafın ilk harfi üç satırlık Newsreader.
- **Kaynak:** `initial-letter` desteği, https://caniuse.com/css-initial-letter .
- **Taslak:** `@supports (initial-letter: 3) or (-webkit-initial-letter: 3)` içinde
  `.ql-editor > p:first-child::first-letter { initial-letter: 3; font-family: var(--font-display); color: var(--gold); margin-right: .08em }`.
  Firefox'ta normal harf (desteklemiyor).
- **Ne zaman yanlış:** Not bir başlıkla, liste ya da alıntıyla başlıyorsa garip
  durur; yalnız ilk blok paragrafsa ve not 600 karakteri aşıyorsa.

### 20. Günlük Takvimi: Gün Hücresinde Poster (istatistik) — E2 Ç3

- **Ne:** İstatistik/yılın özetinde ay takvimi; not yazılan günlerde küçük
  poster, boş günler hairline. Hover'da hücre 1,04.
- **Kaynak:** Letterboxd günlük takvimi (blakecrosley); Letterboxd Year in Review'un uzun kaydırma formatı (cactuslab).
- **Taslak:** Gün kovaları Istanbul saati (`getIstanbulDateKey`); hücre 40 px,
  poster `object-cover`, ay görünüme girince hücreler `view()` ile tek seferde
  opaklıkla (kademesiz, 31 öğeye kademe uzun sürer).
- **Ne zaman yanlış:** Ayda 2–3 not yazan kullanıcıda takvim çoğunlukla boş;
  boşluğu "suçlu" gösterebilir. Yalnız yılın özetinde, isteğe bağlı.

---

## Uygulama Sırası Önerisi

1. **Tur 1 (CSS, yarım gün):** 1, 2, 3, 4, 8, 15, 7. Hepsi sunucu HTML'iyle
   uyumlu, desteklemeyen tarayıcıda hareketsiz ama doğru.
2. **Tur 2 (deneme gerektirir):** 5 (morph) → çalışırsa 6 ve 16. Önce
   `loading.tsx` ile çiftin oluşup oluşmadığı Chrome ve Safari'de denenmeli.
3. **Tur 3 (şema/veri):** 10, 12, 13, 14.
4. **İsteğe bağlı:** 11, 17, 18, 19, 20.

## Ne Zaman Yanlış Olur

- **Düşük güçlü telefon + uzun liste:** Her kartta kaydırma animasyonu ucuz olsa
  da yüzlerce öğede `view()` zaman çizelgesi maliyet üretir; sonsuz listede 8
  yerine yalnız motion `whileInView` + `viewport.once` daha öngörülebilir olabilir.
  Ölçmeden karar verilmemeli.
- **View Transition + Suspense:** DigyNotes sayfaları ağırlıkla sunucuda veri
  okuyup `loading.tsx` ile akıyor; morph'un bu düzende ne sıklıkta oynayacağı
  doğrulanamadı. Oynamıyorsa 5, 16 ve 7'nin VT kısmı değer üretmez.
- **Firefox:** CSS kaydırma animasyonlarının kararlı Firefox'taki durumu bu
  tarihte kesinleştirilemedi; tüm kaydırma fikirleri orada hareketsiz kalabilir.
  Kademeli geliştirme bunu kabul eder.
- **Sahip kuralları:** 2, 11, 12, 18'deki kaydırma hareketi "nedeni tek cümleyle
  yazılamayan hareket eklenmez" ilkesine (ekosistem `decisions.md`, Bencho/EasyUI
  turları) her biri için tek cümlelik gerekçe ister; yukarıda her birine yazıldı,
  ama ikisini aynı ekranda kullanmak (ör. 2 + 6 + 9 aynı anda) gösteriye kayar.
  Detay sayfasında aynı anda en fazla iki hareket.

## Bilgi Tabanıyla Çelişki / Uyum

- **Uyum:** `decisions.md` "Değişti (2026-10-03)": basit hareket CSS'te,
  orkestrasyon `motion/react`'te; ahmetakyapi.com reveal'leri `animation-timeline: view()`
  ile. Öneriler bu çizgide. tech-radar: hareket = `motion`, GSAP yok; öneride GSAP yok.
- **Çelişki 1:** "Sayaç" isteği → `guides/04-motion.md` § 9 "veri değeri 0'dan
  sayılmaz". Öneri 13 bunu rakam şeridiyle çözüyor.
- **Çelişki 2:** Next rehberinin morph örneğindeki `filter: blur()` ara karesi →
  sahip kuralı (yalnız transform/opacity). Alınmadı.
- **Yan bulgu:** Projede `framer-motion` değil `motion` var ama bileşenler
  `motion.div` kullanıyor (ör. `ReadingProgress.tsx`); ekosistem
  `LazyMotion` + `m.*` öneriyor (`decisions.md`, `mistakes.md` #36). Bu araştırmanın
  konusu değil; ayrı bir iş olarak not edildi.

## Öne Çıkma Fırsatı

Letterboxd, Mubi ve benzerleri **filmi** arşivliyor; DigyNotes **kullanıcının
notunu** arşivliyor. Rakiplerde görmediğimiz birleşim: kalıcı arşiv numarası
(10) + jenerik künyesi ve son işareti (3) + kart→not poster morph'u (5). Not bir
"blog yazısı" değil, numaralı bir koleksiyon nesnesi gibi okunur; bu sinematek
fikrini kopyadan değil yapıdan taşır. Rakiplerde aynı üçlünün olmadığı
yalnız incelenen sayfalar için söylenebilir, geniş tarama yapılmadı.

## Kaynaklar

- https://nextjs.org/docs/app/guides/view-transitions
- https://react.dev/reference/react/ViewTransition
- https://github.com/vercel/next.js/discussions/97925
- https://unpkg.com/next@16.2.5/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/viewTransition.md
- https://react-view-transitions-demo.labs.vercel.dev · https://github.com/nextjs/react-view-transitions-demo
- https://caniuse.com/view-transitions
- https://caniuse.com/mdn-css_properties_animation-timeline_view
- https://caniuse.com/mdn-css_types_sibling-index
- https://caniuse.com/mdn-css_at-rules_starting-style
- https://caniuse.com/css-initial-letter
- https://www.buildmvpfast.com/blog/css-scroll-driven-animations-replace-js-2026
- https://developer.chrome.com/docs/css-ui/scroll-driven-animations
- https://scroll-driven-animations.style/
- https://motion.dev/docs/react-scroll-animations
- https://web.dev/articles/animations-guide
- https://blakecrosley.com/guides/design/letterboxd
- https://cactuslab.com/work/letterboxd-year-in-review
- https://a24films.com/films
- https://www.mentalfloss.com/entertainment/movies/facts-criterion-collection
- https://forum.dvdtalk.com/dvd-talk/573820-criterion-numbering.html
- https://q42.nl/en/work/rijks-website1
- https://developer.apple.com/design/human-interface-guidelines/images.md
- https://en.wikipedia.org/wiki/End_mark
- https://en.wikipedia.org/wiki/Tombstone_(typography)
- https://tympanus.net/codrops/2021/07/28/layout-with-reveal-animations-and-content-preview
- https://www.eleken.co/blog-posts/empty-state-ux
- https://context7.com/websites/number-flow_barvian_me/llms.txt?tokens=10000

Doğrulanamayanlar: Mubi Notebook ve Criterion Current sayfaları araçla
okunamadı (içerik boş / 403), bu yüzden onlardan somut detay alınmadı.
Letterboxd'un yerel puan histogramının tasarımı resmi kaynakta bulunamadı.
