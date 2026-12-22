---
description: Yeni bir özelliği uçtan uca planla ve yap
argument-hint: "[özellik]"
---

Özellik: $ARGUMENTS

1. **Oku**: `ERRORS.md` (ilgili belirti), en yakın var olan sayfa ve API. Kapsamı üç satırda yaz:
   kim, hangi ekranda, neyi bitirebiliyor.
2. **Veri**: şema gerekiyorsa `/db-change`. Neon'a kolon/tabloyu sahibi ekler; kod o gelene
   kadar kırılmamalı (örnek: `src/lib/comments.ts`).
3. **Saf mantık** `src/lib/` altında ve `tests/*.test.mjs` ile; önce test.
4. **API**: `/new-api`. **Ekran**: `/new-component`; herkese açıksa sunucuda veriyle render,
   `buildPageMetadata`, gerekiyorsa JSON-LD ve sitemap.
5. **Yeni özel sayfa ya da API**: `src/proxy.ts` matcher + `PROTECTED_PAGE_MATCHERS`.
6. **Bitti** = `bash scripts/check.sh` temiz + `visual-check` ile ekrana bakıldı + `/review`.
7. Yalnız kalıcı bir kural doğduysa CLAUDE.md'ye tek satır; envanter yazma.
