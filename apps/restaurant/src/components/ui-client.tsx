'use client';

/**
 * Same re-export boundary as `apps/admin`/`apps/web` (docs/21 §17.2 —
 * Next.js's `transpilePackages` does not reliably preserve a `'use client'`
 * directive living INSIDE an external transpiled workspace package once a
 * page is statically prerendered).
 */
export {
  AppShell,
  AuthScreen,
  Button,
  Input,
  FieldSuggestion,
  Select,
  Checkbox,
  Alert,
  ErrorSummary,
  Textarea,
  Switch,
  Modal,
  Drawer,
  AdaptiveDialog,
  Tabs,
  CodeInput,
  PasswordInput,
  PasswordPair,
  DataTable,
  Pagination,
} from '@djafat/ui';
