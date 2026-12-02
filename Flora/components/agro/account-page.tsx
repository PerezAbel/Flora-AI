import { type PropsWithChildren } from 'react';
import { useTheme } from '@/contexts/theme-context';
import { Page } from './ui';

export function AccountPage({ children }: PropsWithChildren) {
  const { mode } = useTheme();
  return <Page backgroundColor={mode === 'dark' ? '#102218' : undefined}>{children}</Page>;
}
