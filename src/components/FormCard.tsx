import { Form, Outcome, Streak } from '@/league/playerStats';
import Card from './Card';
import { countOf } from './chartScale';

export default function FormCard({ form }: { form: Form }) {
  if (form.last.length === 0) return null;

  return (
    <Card title="Forma" icon="🔥">
      <div className="max-w-xs px-4 pb-4">
        <ol
          aria-label="Últimos partidos, del más antiguo al más reciente"
          className="flex gap-1"
        >
          {form.last.map((outcome, index) => (
            <Chip key={index} outcome={outcome} />
          ))}
        </ol>
        <p className="mt-1 text-xs text-gray-500">Más reciente a la derecha</p>
        <div className="mt-2 space-y-1 text-sm text-gray-700">
          {form.current && (
            <p>
              <span>Racha actual:</span>{' '}
              <strong className={streakColor(form.current)}>
                {streakText(form.current)}
              </strong>
            </p>
          )}
          <p>
            <span>Mejor racha:</span>{' '}
            <strong>
              {countOf(form.bestWinStreak, 'victoria', 'victorias')}
            </strong>
          </p>
        </div>
      </div>
    </Card>
  );
}

function Chip({ outcome }: { outcome: Outcome }) {
  const won = outcome === 'W';
  return (
    <li
      className={`flex aspect-square max-w-8 min-w-0 flex-1 items-center justify-center rounded-full text-xs font-bold ${
        won ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'
      }`}
    >
      <span aria-hidden="true">{won ? 'V' : 'D'}</span>
      <span className="sr-only">{won ? 'Victoria' : 'Derrota'}</span>
    </li>
  );
}

const streakText = ({ result, count }: Streak) =>
  result === 'W'
    ? countOf(count, 'victoria', 'victorias')
    : countOf(count, 'derrota', 'derrotas');

const streakColor = ({ result }: Streak) =>
  result === 'W' ? 'text-green-700' : 'text-red-700';
