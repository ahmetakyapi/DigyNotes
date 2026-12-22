---
description: Projenin kalıbıyla yeni bir API ucu aç
argument-hint: "[yol] örn. /api/comments"
---

Yeni uç: $ARGUMENTS → `src/app/api/<yol>/route.ts`. Kurallar: `.claude/rules/api-routes.md`
ve `security.md`; en yakın var olan ucu örnek al.

```ts
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    // 1. oturum (userId yalnız buradan)  2. hız sınırı  3. gövde doğrulama
    // 4. sahiplik: kayıt var ama başkasınınsa 403  5. yazma, `select` ile dar cevap
  } catch (error) {
    return handleApiError(error, "Kaydedilemedi.");
  }
}
```

- Oturum ve gövde: `requireAuth` / `requireAdmin` / `safeParseBody` (`src/lib/api-server.ts`).
- Özel uçsa `src/proxy.ts` matcher'ına ekle.
- Herkese açık okumada görünürlük `canReadPost` / `publicPostsWhere`; kendi filtreni yazma.
- Listeler imleçle sayfalanır, not HTML'i dönmez (`omit: { content: true }`), toplam sunucudan.
- Yerelde `curl` ile üç durumu dene: oturumsuz (401), başkasının kaydı (403), doğru istek.
