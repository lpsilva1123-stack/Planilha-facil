import {
  ArrowDownCircle,
  ArrowUpCircle,
  BadgeCheck,
  Building2,
  CalendarClock,
  ClipboardList,
  Cpu,
  Factory,
  FilePlus2,
  FileText,
  Package,
  Pill,
  ShoppingBag,
  ShoppingCart,
  Table2,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';

const ICON_MAP = {
  Package,
  ShoppingBag,
  CalendarClock,
  Users,
  BadgeCheck,
  Wallet,
  ArrowUpCircle,
  ArrowDownCircle,
  TrendingUp,
  ShoppingCart,
  Wrench,
  ClipboardList,
  Pill,
  Cpu,
  Building2,
  Factory,
  Truck,
  FileText,
  FilePlus2,
};

interface CategoryIconProps {
  name: string;
  className?: string;
}

export function CategoryIcon({ name, className = 'w-5 h-5' }: CategoryIconProps) {
  const IconComp = ICON_MAP[name as keyof typeof ICON_MAP] ?? Table2;
  return <IconComp className={className} aria-hidden="true" />;
}
