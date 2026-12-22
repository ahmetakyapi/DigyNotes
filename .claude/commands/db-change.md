---
description: Prisma şemasını veri kaybetmeden değiştir
argument-hint: "[değişiklik]"
---

Şema değişikliği: $ARGUMENTS

**Kabuktaki `DATABASE_URL` üretim olabilir (ERR-ENV-002).** Aşağıdaki her komut yerel adresle
başlar; üretime şemayı yalnız sahibi uygular.

1. `prisma/schema.prisma`: `datasource`'ta `url` yok (`prisma.config.ts`'te); yeni model
   `id String @id @default(cuid())`, `createdAt`/`updatedAt`; sorgulanan alana `@@index`.
2. Yerelde uygula; `--accept-data-loss` kullanma, uyarı verirse değişikliği iki adıma böl:

```bash
DATABASE_URL=postgresql://digynotes:digynotes_secret@localhost:5432/digynotes npx prisma db push
```

3. `npx prisma generate`, geliştirme sunucusunu yeniden başlat (ERR-001).
4. Üretim için SQL'i sahibine ver: `CREATE TABLE/INDEX CONCURRENTLY IF NOT EXISTS …`, adlar
   Prisma'nın ürettiği gibi. Kod, tablo gelmeden önce de ayakta kalmalı (ERR-DB-005).
5. `scripts/seed-demo.mjs`'e örnek veri; CLAUDE.md → Data Rules'a yalnız kural.
