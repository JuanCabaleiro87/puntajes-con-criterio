'use client';

import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { useRatingsInReview } from '@/lib/rating/use-ratings-in-review';

export const ADMIN_RATINGS_PATH = '/admin/calificaciones';

/** El enlace a la moderación de calificaciones atípicas, con la cantidad en revisión cuando ya llegó. */
export function RatingsInReviewLink() {
  const { data } = useRatingsInReview();
  const total = data?.pages[0]?.total;
  return (
    <Link href={ADMIN_RATINGS_PATH} className={buttonVariants({ variant: 'outline' })}>
      {total === undefined ? 'Calificaciones en revisión' : `Calificaciones en revisión (${total})`}
    </Link>
  );
}
