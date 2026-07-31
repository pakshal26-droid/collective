import {
  AtSign,
  Camera,
  MessageCircle,
  Play,
  Briefcase,
  BookOpen,
  Pin,
  Globe,
  Code,
  Newspaper,
} from 'lucide-react';

export const PLATFORMS = {
  X: { name: 'X', color: '#000000', icon: AtSign, label: 'X' },
  Instagram: { name: 'Instagram', color: '#E1306C', icon: Camera, label: 'Instagram' },
  Reddit: { name: 'Reddit', color: '#FF4500', icon: MessageCircle, label: 'Reddit' },
  YouTube: { name: 'YouTube', color: '#FF0000', icon: Play, label: 'YouTube' },
  LinkedIn: { name: 'LinkedIn', color: '#0A66C2', icon: Briefcase, label: 'LinkedIn' },
  Substack: { name: 'Substack', color: '#FF6719', icon: BookOpen, label: 'Substack' },
  Pinterest: { name: 'Pinterest', color: '#E60023', icon: Pin, label: 'Pinterest' },
  GitHub: { name: 'GitHub', color: '#333333', icon: Code, label: 'GitHub' },
  Medium: { name: 'Medium', color: '#000000', icon: Newspaper, label: 'Medium' },
  Web: { name: 'Web', color: '#6B7280', icon: Globe, label: 'Web' },
};

export function getPlatformConfig(platformName) {
  return PLATFORMS[platformName] || PLATFORMS.Web;
}
