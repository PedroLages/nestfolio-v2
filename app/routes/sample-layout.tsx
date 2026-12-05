import { useLocation } from 'react-router';
import { ReviewLayout } from '../features/review/ReviewLayout.tsx';
import { selectionQuery } from '../features/review/selection.ts';

export default function SampleLayout() {
  return <ReviewLayout session="sample" selection={selectionQuery(useLocation().search)} />;
}
