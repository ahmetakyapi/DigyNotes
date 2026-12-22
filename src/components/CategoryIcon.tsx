import {
  AirplaneTiltIcon,
  BookOpenIcon,
  FilmSlateIcon,
  GameControllerIcon,
  SparkleIcon,
  TelevisionSimpleIcon,
} from "@phosphor-icons/react/ssr";

const ICONS: Record<string, typeof FilmSlateIcon> = {
  movies: FilmSlateIcon,
  series: TelevisionSimpleIcon,
  game: GameControllerIcon,
  book: BookOpenIcon,
  travel: AirplaneTiltIcon,
};

/** Duotone icon of a fixed category slug; anything else gets the sparkle. */
export function CategoryIcon({
  category,
  size = 17,
}: {
  readonly category: string;
  readonly size?: number;
}) {
  const Icon = ICONS[category] ?? SparkleIcon;
  return <Icon size={size} weight="duotone" aria-hidden />;
}
