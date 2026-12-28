import type { ThingName } from '../kit/Thing';
import type { Role } from '../pages';

export type MenuItem = { id: string; label: string; icon: ThingName };

/** The first five stand in the bar of a phone. The rest moves to the account menu there. */
export const MENUS: Record<Role, MenuItem[]> = {
  student: [
    { id: 'home', label: 'Home', icon: 'home' }, { id: 'learn', label: 'Learn', icon: 'learn' }, { id: 'practice', label: 'Practice', icon: 'practice' },
    { id: 'work', label: 'My work', icon: 'notebook' }, { id: 'progress', label: 'Progress', icon: 'chart' },
  ],
  teacher: [
    { id: 'today', label: 'Today', icon: 'home' }, { id: 'classes', label: 'Classes', icon: 'people' }, { id: 'teach', label: 'Teach', icon: 'learn' },
    { id: 'review', label: 'Review', icon: 'notebook' }, { id: 'reports', label: 'Reports', icon: 'chart' }, { id: 'calendar', label: 'Calendar', icon: 'calendar' }, { id: 'settings', label: 'Settings', icon: 'settings' },
  ],
  admin: [
    { id: 'home', label: 'Home', icon: 'home' }, { id: 'people', label: 'People', icon: 'people' }, { id: 'assess', label: 'Assess', icon: 'notebook' },
    { id: 'reports', label: 'Reports', icon: 'chart' }, { id: 'calendar', label: 'Calendar', icon: 'calendar' }, { id: 'content', label: 'Content', icon: 'books' }, { id: 'settings', label: 'Settings', icon: 'settings' },
  ],
  'super-admin': [
    { id: 'overview', label: 'Overview', icon: 'home' }, { id: 'schools', label: 'Schools', icon: 'people' }, { id: 'content', label: 'Content', icon: 'learn' },
    { id: 'assess', label: 'Assess', icon: 'notebook' }, { id: 'ai', label: 'AI', icon: 'bulb' }, { id: 'analytics', label: 'Analytics', icon: 'chart' }, { id: 'settings', label: 'Settings', icon: 'settings' },
  ],
};
