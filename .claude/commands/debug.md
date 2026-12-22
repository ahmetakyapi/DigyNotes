---
description: Hatayı önce ERRORS.md'den, sonra kök nedenden çöz
argument-hint: "[hata mesajı ya da belirti]"
---

Hata: $ARGUMENTS

1. `grep -n -i "<belirti>" ERRORS.md`; eşleşen ERR kaydı varsa çözümünü uygula, baştan araştırma.
2. Yeniden üret: en küçük adım, hangi ortam (yerel derleme, telefon, azaltılmış hareket, oturumsuz).
3. Kök nedeni bul: belirti veren satır değil, yanlış değeri üreten yer. Emin değilsen ölç.
4. Saf mantıksa önce düşen test (`tests/*.test.mjs`), sonra düzeltme. Aynı kalıp başka nerede
   var, `grep` ile bak ve hepsini düzelt.
5. `bash scripts/check.sh`; ekran hatasıysa `visual-check`.
6. Yeni hataysa dosyanın başındaki şablonla `ERRORS.md`'ye ekle.
