---
description: Değişikliği ya da bir dosyayı DigyNotes ölçütleriyle incele
argument-hint: "[dosya, alan ya da boş = bütün değişiklik]"
---

İncelenecek: $ARGUMENTS (boşsa `git diff master...HEAD` + commit'lenmemiş değişiklikler)

`digy-code-reviewer` ajanını çalıştır; ölçüt `REVIEW.md`. Arayüz de değiştiyse aynı anda
`digy-design-reviewer`'ı da çalıştır. Gelen her bulguyu dosyadan doğrula, doğrulananları
düzelt, elenenleri tek satır gerekçeyle söyle.
