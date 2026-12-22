import { type FixedCategory, isOtherCategory, isTravelCategory } from "@/lib/categories";

export const CATEGORY_EXAMPLE_TAGS: Record<FixedCategory, string[]> = {
  movies: ["drama", "bilim-kurgu", "festival", "aksiyon", "senaryo"],
  series: ["mini-dizi", "drama", "suç", "fantastik", "kurgu"],
  game: ["indie", "soulslike", "co-op", "hikâye-odaklı", "pixel-art"],
  book: ["bilim-kurgu", "fantastik", "kurgu-dışı", "felsefe", "şiir"],
  travel: ["gezi", "müze", "rota", "kahve-durağı", "doğa"],
  other: ["ilham-verici", "üretkenlik", "deneme", "favori", "arşiv"],
};

export function categorySupportsSpoiler(category: string) {
  return !isTravelCategory(category) && !isOtherCategory(category);
}

/**
 * True when the note's text must stay hidden until the reader asks for it: the same rule
 * as the blurred body, used by share cards, og:description and JSON-LD too.
 */
export function hidesSpoilerText(post: { hasSpoiler?: boolean | null; category: string }) {
  return Boolean(post.hasSpoiler && categorySupportsSpoiler(post.category));
}

/** Shown in place of a spoiler note's text wherever it would be read before opening it. */
export const SPOILER_SHARE_TEXT = "Bu not spoiler içeriyor.";

export function categorySupportsAutofill(category: string) {
  return !isOtherCategory(category);
}

export interface PostComposerGuidance {
  titlePlaceholder: string;
  contentHint: string;
  contentTemplateHint: string;
  manualHint: string;
}

const CATEGORY_COMPOSER_GUIDANCE: Record<FixedCategory, PostComposerGuidance> = {
  movies: {
    titlePlaceholder: "Örn. Perfect Days",
    contentHint: "Filmi neden not aldığını yaz; sonra aklında kalan sahneleri ve hislerini ekle.",
    contentTemplateHint:
      "Şablon sadece başlamana yardım eder. Başlıkları silebilir ya da değiştirebilirsin.",
    manualHint: "",
  },
  series: {
    titlePlaceholder: "Örn. Severance",
    contentHint:
      "Önce genel izlenimini yaz; istersen sonra sezonlar ya da karakterler hakkında not ekle.",
    contentTemplateHint:
      "Şablon sadece başlamana yardım eder. Başlıkları silebilir ya da değiştirebilirsin.",
    manualHint: "",
  },
  game: {
    titlePlaceholder: "Örn. Disco Elysium",
    contentHint: "Oynanışı, atmosferi ve sende bıraktığı etkiyi birkaç kısa paragrafta anlat.",
    contentTemplateHint:
      "Şablon sadece başlamana yardım eder. Başlıkları silebilir ya da değiştirebilirsin.",
    manualHint: "",
  },
  book: {
    titlePlaceholder: "Örn. Körlük",
    contentHint: "Kitabın konusunu, sevdiğin alıntıları ve kendi yorumunu yaz.",
    contentTemplateHint:
      "Şablon sadece başlamana yardım eder. Başlıkları silebilir ya da değiştirebilirsin.",
    manualHint: "",
  },
  travel: {
    titlePlaceholder: "Örn. Balat sokaklarında akşam yürüyüşü",
    contentHint: "Neden gittiğini ve nasıl hissettirdiğini yaz; sonra rotanı ve ipuçlarını ekle.",
    contentTemplateHint:
      "Şablon sadece başlamana yardım eder. Başlıkları silebilir ya da değiştirebilirsin.",
    manualHint: "",
  },
  other: {
    titlePlaceholder: "Örn. Bir sergi, bir makale ya da aklına gelen bir fikir",
    contentHint: "Ne olduğunu, ana fikrini ve sende ne bıraktığını kısaca yaz.",
    contentTemplateHint:
      "Şablon sadece başlamana yardım eder. Başlıkları silebilir ya da değiştirebilirsin.",
    manualHint:
      "Bir makale, sergi, podcast ya da aklına gelen bir fikir için bu kategoriyi kullanabilirsin.",
  },
};

export function getPostComposerGuidance(category: string): PostComposerGuidance {
  return CATEGORY_COMPOSER_GUIDANCE[category as FixedCategory] ?? CATEGORY_COMPOSER_GUIDANCE.other;
}
