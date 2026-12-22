---
name: visual-check
description: DigyNotes'u yerelde demo veriyle ayağa kaldırıp ekran görüntüsüyle denetler (masaüstü + telefon, koyu + açık). Bir .tsx ya da stil değişikliğinden sonra, "nasıl görünüyor", "ekranlara bak" dendiğinde kullan.
---

# Ekranlara Bak

Tip denetimi ekranın güzel olduğunu söylemez. Görsel bir iş, ekranı açılıp bakılmadan bitmez.

## 1. Yerel ortam

Kabuktaki `DATABASE_URL` üretim olabilir (ERR-ENV-002); her komutta yereli yaz:

```bash
export DATABASE_URL=postgresql://digynotes:digynotes_secret@localhost:5432/digynotes
export NEXTAUTH_URL=http://localhost:4300 NEXT_PUBLIC_SITE_URL=http://localhost:4300
export NEXTAUTH_SECRET=local-check-secret-32-characters-min
npx prisma db push          # yalnız yerel, boş veritabanında
node scripts/seed-demo.mjs  # localhost dışını reddeder; demo@digynotes.local / demo-parola-123
npm run build && npx next start -p 4300
```

Geliştirme sunucusu yerine derlenmiş sürüm: gerçek davranış ve daha hızlı çekim.

## 2. Çek

```bash
node scripts/shoot.mjs <klasör> "/notes,/feed,/discover,/stats,/posts/demo-post-0,!/login"
VIEW=shelf node scripts/shoot.mjs <klasör>-raf "/notes"
MOTION=1 node scripts/shoot.mjs <klasör>-hareket "!/" 1440 dark
```

Klasör scratchpad'de olsun, depoda değil. Betik yatay taşmayı ve konsol hatasını ✗ ile yazar.

## 3. Bak

Görüntüleri aç; şu tuzaklar burada yaşandı:

- Grafik boş görünüyorsa önce tekrar çek: recharts geç yüklenir ve animasyonla dolar.
- Azaltılmış harekette başlığın durduğunu ayrıca doğrula (ERR-UI-012).
- 3, 4 ve 7 kayıtlı ızgaralar: son satırda yalnız kart, eşit olmayan boy.
- Uzun başlık, puansız not, kapaksız not, etiketsiz not (demo veride hepsi var).

## 4. Düzelt, yeniden çek

Önce/sonra aynı ekranı yan yana koy. Yeni bir hata türü bulduysan `ERRORS.md`.
