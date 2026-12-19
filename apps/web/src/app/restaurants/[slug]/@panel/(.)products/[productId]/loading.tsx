import { Skeleton, cx } from '@djafat/ui';
import { DishPanel } from '@/components/menu/DishPanel';
import styles from '@/components/menu/DishDetail.module.css';

/**
 * FEAT-041 review #7: the panel opens as soon as a dish is touched, its content following — on a slow
 * network the menu would otherwise stay still until the server answers (FEAT-038's phones). The
 * picture's box has the dish's size, so nothing moves when the dish arrives.
 */
export default function DishPanelLoading() {
  return (
    <DishPanel title="Chargement du plat">
      <div aria-busy="true">
        <div className={cx(styles['imageWrap'])} />
        <div className={styles['body']}>
          <Skeleton width="70%" height={22} />
          <Skeleton width="40%" height={28} />
        </div>
      </div>
    </DishPanel>
  );
}
