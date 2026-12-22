---
description: DigyNotes diliyle yeni bir bileşen yaz
argument-hint: "[BileşenAdı] [ne iş yapar]"
---

Yeni bileşen: $ARGUMENTS

1. **Önce ara.** Not gösteren her şey için kart hazır: `NoteCover`, `NotePoster`, `NoteTile`,
   `NoteRowCard` (`.claude/rules/components.md` → Note Cards). Başlık `ui/PageHeader`, boş
   durum `ui/EmptyState`, onay `ConfirmModal`. Var olana prop eklemek yeni dosyadan iyidir.
2. `src/components/<Ad>.tsx`, adlandırılmış export, `readonly` prop tipi. Hook ya da tarayıcı
   API'si yoksa Server Component kalsın.
3. Renk ve yazı yalnız token'la (CLAUDE.md → Design System). Metin Türkçe; başlık ve düğme
   Başlık Düzeninde, üst başlık ve sondaki nokta yok.
4. Durumlar: hover, `focus-visible`, disabled, yükleniyor, boş, hata; dokunma alanı ≥ 40 px.
5. Hareket: listede `dn-reveal`; `motion/react` kullanılıyorsa `useHydratedReducedMotion` ve
   azaltılmış harekette düz eleman.
6. `visual-check` skill'iyle iki genişlik ve iki temada bak.
