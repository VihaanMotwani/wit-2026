'use client';

import { A11yProvider } from '@/hooks/useA11y';
import A11yPanel from '@/components/A11yPanel';

export default function Providers({ children }: { children: React.ReactNode }) {
    return (
        <A11yProvider>
            {children}
            <A11yPanel />
        </A11yProvider>
    );
}
