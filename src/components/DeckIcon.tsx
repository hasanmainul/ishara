import {
  Coffee,
  CookingPot,
  Landmark,
  MapPin,
  Moon,
  Quote,
  Sparkles,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import type { DeckIconName } from '../../core/decks';

const ICONS: Record<DeckIconName, LucideIcon> = {
  moon: Moon,
  sparkles: Sparkles,
  landmark: Landmark,
  trophy: Trophy,
  map: MapPin,
  pot: CookingPot,
  coffee: Coffee,
  quote: Quote,
};

interface DeckIconProps {
  name: DeckIconName;
  size?: number;
}

export function DeckIcon({ name, size = 22 }: DeckIconProps) {
  const Icon = ICONS[name];
  return <Icon size={size} strokeWidth={1.9} aria-hidden="true" />;
}
