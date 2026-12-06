import type { Metadata } from 'next';
import { MyOrders } from './MyOrders';

export const metadata: Metadata = {
  title: 'Mes commandes — DJAFAT',
  description: 'Vos commandes DJAFAT : celles en cours, puis les passées, à recommander.',
};

/** FEAT-027 (SPEC-027-05): the Commandes tab and the bar's « Mes commandes ». */
export default function CommandesPage() {
  return <MyOrders />;
}
