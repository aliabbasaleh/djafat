'use client';

/**
 * Same re-export boundary as `apps/web` (docs/21 §17.2 — Next.js's
 * `transpilePackages` does not reliably preserve a `'use client'` directive
 * living INSIDE an external transpiled workspace package once a page is
 * statically prerendered).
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
  Textarea,
  Modal,
  Tabs,
  CodeInput,
  PasswordInput,
  PasswordPair,
  Switch,
  Drawer,
  AdaptiveDialog,
  ErrorSummary,
  Radio,
  DataTable,
  Pagination,
} from '@djafat/ui';
