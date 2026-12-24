import {
  Bike,
  Briefcase,
  Building2,
  Calendar,
  Droplets,
  GraduationCap,
  HeartHandshake,
  Home,
  LayoutGrid,
  MapPin,
  Newspaper,
  Stethoscope,
  Store,
  Users,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import type { ServiceIconName } from '../data/rajshahiData';

interface ServiceIconProps {
  name: ServiceIconName;
  className?: string;
  strokeWidth?: number;
}

export function ServiceIcon({ name, className = 'h-5 w-5', strokeWidth = 1.75 }: ServiceIconProps) {
  switch (name) {
    case 'droplets':
      return <Droplets className={className} strokeWidth={strokeWidth} />;
    case 'bike':
      return <Bike className={className} strokeWidth={strokeWidth} />;
    case 'store':
      return <Store className={className} strokeWidth={strokeWidth} />;
    case 'utensils':
      return <UtensilsCrossed className={className} strokeWidth={strokeWidth} />;
    case 'building':
      return <Building2 className={className} strokeWidth={strokeWidth} />;
    case 'briefcase':
      return <Briefcase className={className} strokeWidth={strokeWidth} />;
    case 'graduation':
      return <GraduationCap className={className} strokeWidth={strokeWidth} />;
    case 'stethoscope':
      return <Stethoscope className={className} strokeWidth={strokeWidth} />;
    case 'wrench':
      return <Wrench className={className} strokeWidth={strokeWidth} />;
    case 'home':
      return <Home className={className} strokeWidth={strokeWidth} />;
    case 'users':
      return <Users className={className} strokeWidth={strokeWidth} />;
    case 'calendar':
      return <Calendar className={className} strokeWidth={strokeWidth} />;
    case 'newspaper':
      return <Newspaper className={className} strokeWidth={strokeWidth} />;
    case 'grid':
      return <LayoutGrid className={className} strokeWidth={strokeWidth} />;
    case 'heart-handshake':
      return <HeartHandshake className={className} strokeWidth={strokeWidth} />;
    default:
      return <MapPin className={className} strokeWidth={strokeWidth} />;
  }
}
