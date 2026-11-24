import {
  LayoutDashboard,
  ClipboardList,
  Users,
  UserCircle,
  ShieldCheck,
} from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/reports', label: 'Environmental Reports', icon: ClipboardList },
  { to: '/initiatives', label: 'Community Initiatives', icon: Users },
  { to: '/profile', label: 'My Profile & Analytics', icon: UserCircle },
];

export const ADMIN_NAV_ITEM = { to: '/admin', label: 'Admin Dashboard', icon: ShieldCheck };
