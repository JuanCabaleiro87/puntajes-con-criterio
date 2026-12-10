'use client';

import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { usePendingReviews } from '@/lib/reviews/use-reviews';

export const ADMIN_REVIEWS_PATH = '/admin/resenas';

/** El enlace a la moderación, con la cantidad de reseñas pendientes cuando ya llegó. */
export function PendingReviewsLink() {
  const { data } = usePendingReviews();
  const total = data?.pages[0]?.total;
  return (
    <Link href={ADMIN_REVIEWS_PATH} className={buttonVariants({ variant: 'outline' })}>
      {total === undefined ? 'Reseñas pendientes' : `Reseñas pendientes (${total})`}
    </Link>
  );
}
