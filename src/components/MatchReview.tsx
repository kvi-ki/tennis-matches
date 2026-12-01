import { Match } from '@/league/types';
import DisputeForm from './DisputeForm';
import { reviewNote } from './matchView';
import { ResultActionsProps } from './resultFormModel';

type Props = {
  match: Match;
  actions?: ResultActionsProps;
  className?: string;
};

export default function MatchReview({ match, actions, className = '' }: Props) {
  if (!match.dispute && !actions?.dispute) return null;
  return (
    <div className={`pb-1 ${className}`}>
      {match.dispute && (
        <p className="text-xs text-gray-700">
          <ReviewBadge />{' '}
          <span className="wrap-anywhere">{reviewNote(match.dispute)}</span>
        </p>
      )}
      {actions?.dispute && (
        <DisputeForm result={actions.result} label={actions.label} />
      )}
    </div>
  );
}

export function ReviewBadge() {
  return (
    <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-amber-900">
      En revisión
    </span>
  );
}
