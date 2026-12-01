'use client';

import { useRouter } from 'next/navigation';
import { useActionState, useId, useState } from 'react';
import { saveResult } from '@/app/actions/results';
import { FieldErrors } from '@/app/actions/state';
import { ResultPrefill, Rival } from '@/league/resultForm';
import { MAX_GAMES_NEW } from '@/league/score';
import { Month } from '@/league/types';
import DeleteResultForm from './DeleteResultForm';
import { keepFieldsOnSubmit } from './keepFieldsOnSubmit';
import { reviewNote } from './matchView';
import { homeHref } from './navigation';
import {
  adminPair,
  draftFrom,
  GAME_COUNTS,
  hasTiebreak,
  outOfRangeScore,
  Pair,
  pairMatch,
  pairResult,
  previewOf,
  ScoreDraft
} from './resultFormModel';

type Common = { season: string; player: string; today: string };

type PlayerProps = Common & {
  month: string;
  division: string;
  rivals: Rival[];
  rival?: string;
};

type AdminProps = Common & { months: Month[]; wanted: Partial<Pair> };

const SELECT =
  'mt-1 block min-h-11 w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-base';

export function PlayerResultForm({
  month,
  division,
  rivals,
  rival,
  ...common
}: PlayerProps) {
  const [chosen, setChosen] = useState(
    () => rivals.find(({ name }) => name === rival)?.name ?? rivals[0].name
  );

  return (
    <Panel>
      <ResultForm
        {...common}
        pair={{ month, division, player1: common.player, player2: chosen }}
      >
        <input type="hidden" name="month" value={month} />
        <input type="hidden" name="division" value={division} />
        <input type="hidden" name="player1" value={common.player} />
        <label className="block text-sm text-gray-700">
          Rival (División {division} · {month})
          <select
            name="player2"
            value={chosen}
            onChange={(event) => setChosen(event.target.value)}
            className={SELECT}
          >
            {rivals.map(({ name }) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </ResultForm>
    </Panel>
  );
}

export function AdminResultForm({ months, wanted, ...common }: AdminProps) {
  const router = useRouter();
  const [choice, setChoice] = useState(wanted);
  const pair = adminPair(months, choice, common.player);
  if (!pair)
    return (
      <p className="rounded-2xl bg-white p-6 text-center text-gray-600 shadow-md">
        Todavía no hay ninguna liga.
      </p>
    );

  const month = months.find((candidate) => candidate.month === pair.month);
  const players =
    month?.monthData.find(({ division }) => division === pair.division)
      ?.players ?? [];
  const choose = (field: keyof Pair) => (value: string) =>
    setChoice({ ...pair, [field]: value });
  const dispute = pairMatch(months, pair)?.dispute;
  const prefill = pairResult(months, pair);
  const { player } = common;
  const label =
    pair.player1 === player || pair.player2 === player
      ? `contra ${pair.player1 === player ? pair.player2 : pair.player1}`
      : `de ${pair.player1} contra ${pair.player2}`;

  return (
    <Panel>
      {dispute && (
        <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-900 wrap-anywhere">
          <span aria-hidden="true">⚠️ </span>Este partido está en revisión:{' '}
          {reviewNote(dispute)}
        </p>
      )}
      <ResultForm {...common} pair={pair} prefill={prefill}>
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Mes"
            name="month"
            value={pair.month}
            options={months.map(({ month }) => ({
              value: month,
              label: month
            }))}
            onChange={choose('month')}
          />
          <Select
            label="División"
            name="division"
            value={pair.division}
            options={(month?.monthData ?? []).map(({ division }) => ({
              value: division,
              label: `División ${division}`
            }))}
            onChange={choose('division')}
          />
        </div>
        <Select
          label="Jugador"
          name="player1"
          value={pair.player1}
          options={players.map((name) => ({ value: name, label: name }))}
          onChange={choose('player1')}
        />
        <Select
          label="Rival"
          name="player2"
          value={pair.player2}
          options={players
            .filter((name) => name !== pair.player1)
            .map((name) => ({ value: name, label: name }))}
          onChange={choose('player2')}
        />
        {prefill && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <span aria-hidden="true">⚠️ </span>Ya hay un resultado: se
            reemplazará
          </p>
        )}
      </ResultForm>
      {prefill && (
        <DeleteResultForm
          key={Object.values(pair).join('|')}
          result={{ season: common.season, ...pair }}
          label={label}
          onDeleted={() =>
            router.push(
              homeHref({
                t: common.season,
                mes: pair.month,
                div: pair.division
              })
            )
          }
          className="min-h-11 w-full rounded-xl border border-red-300 px-4 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
        >
          Borrar resultado
        </DeleteResultForm>
      )}
    </Panel>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-4 rounded-2xl bg-white p-4 shadow-md">
      {children}
    </div>
  );
}

function Select({
  label,
  name,
  value,
  options,
  onChange
}: {
  label: string;
  name: keyof Pair;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-sm text-gray-700">
      {label}
      <select
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={SELECT}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

type ResultFormProps = Common & {
  pair: Pair;
  prefill?: ResultPrefill;
  children: React.ReactNode;
};

function ResultForm({
  season,
  player,
  today,
  pair,
  prefill,
  children
}: ResultFormProps) {
  const previewId = useId();
  const [state, save, saving] = useActionState(saveResult, undefined);
  const pairKey = Object.values(pair).join('|');
  const [shownPair, setShownPair] = useState(pairKey);
  const [showErrors, setShowErrors] = useState(true);
  if (shownPair !== pairKey) {
    setShownPair(pairKey);
    setShowErrors(false);
  }
  const failure =
    showErrors && !saving && state?.ok === false ? state : undefined;
  const oldScore = outOfRangeScore(prefill);

  return (
    <form
      action={save}
      onSubmit={(event) => {
        setShowErrors(true);
        keepFieldsOnSubmit(save)(event);
      }}
      className="space-y-5"
    >
      <input type="hidden" name="season" value={season} />
      {children}
      {oldScore && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          El marcador anterior, {oldScore}, pasa de {MAX_GAMES_NEW} juegos:
          elige los juegos de nuevo.
        </p>
      )}
      <ScoreFields
        key={pairKey}
        pair={pair}
        player={player}
        initial={draftFrom(prefill, today)}
        errors={failure?.fieldErrors}
        previewId={previewId}
      />
      {failure && !failure.fieldErrors && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {failure.error}
        </p>
      )}
      <button
        type="submit"
        disabled={saving}
        aria-describedby={previewId}
        className="min-h-12 w-full rounded-xl bg-green-700 py-3 text-base font-semibold text-white hover:bg-green-800 disabled:opacity-60"
      >
        {saving ? 'Guardando…' : 'Guardar resultado'}
      </button>
    </form>
  );
}

function ScoreFields({
  pair,
  player,
  initial,
  errors,
  previewId
}: {
  pair: Pair;
  player: string;
  initial: ScoreDraft;
  errors?: FieldErrors;
  previewId: string;
}) {
  const id = useId();
  const [draft, setDraft] = useState(initial);
  const change = (update: Partial<ScoreDraft>) =>
    setDraft((current) => ({ ...current, ...update }));
  const preview = previewOf(draft, pair);
  const errorId = (field: keyof FieldErrors) =>
    errors?.[field] ? `${id}-${field}` : undefined;
  const whose = (name: string, yours: string, theirs: string) =>
    name === player ? yours : `${theirs} ${name}`;

  return (
    <>
      <GamesPicker
        legend={whose(pair.player1, 'Tus juegos', 'Juegos de')}
        name="games1"
        value={draft.games1}
        onChange={(games1) => change({ games1 })}
        describedBy={errorId('games')}
      />
      <GamesPicker
        legend={whose(pair.player2, 'Tus juegos', 'Juegos de')}
        name="games2"
        value={draft.games2}
        onChange={(games2) => change({ games2 })}
        describedBy={errorId('games')}
      />
      <FieldError id={errorId('games')} message={errors?.games} />
      {hasTiebreak(draft) ? (
        <fieldset aria-describedby={errorId('tiebreak')}>
          <legend className="mb-2 text-sm text-gray-700">Tie-break</legend>
          <div className="grid grid-cols-2 items-end gap-3">
            <PointsInput
              label={whose(pair.player1, 'Tus puntos', 'Puntos de')}
              name="tiebreak1"
              value={draft.tiebreak1}
              onChange={(tiebreak1) => change({ tiebreak1 })}
              invalid={!!errors?.tiebreak}
            />
            <PointsInput
              label={whose(pair.player2, 'Tus puntos', 'Puntos de')}
              name="tiebreak2"
              value={draft.tiebreak2}
              onChange={(tiebreak2) => change({ tiebreak2 })}
              invalid={!!errors?.tiebreak}
            />
          </div>
        </fieldset>
      ) : (
        <noscript>
          <fieldset>
            <legend className="mb-2 text-sm text-gray-700">
              Tie-break (solo si acabó 9-8)
            </legend>
            <div className="grid grid-cols-2 items-end gap-3">
              <PointsInput
                label={whose(pair.player1, 'Tus puntos', 'Puntos de')}
                name="tiebreak1"
                invalid={!!errors?.tiebreak}
              />
              <PointsInput
                label={whose(pair.player2, 'Tus puntos', 'Puntos de')}
                name="tiebreak2"
                invalid={!!errors?.tiebreak}
              />
            </div>
          </fieldset>
        </noscript>
      )}
      <FieldError id={errorId('tiebreak')} message={errors?.tiebreak} />
      <div>
        <label className="flex min-h-11 items-center gap-3 text-base">
          <input
            type="checkbox"
            name="walkover"
            checked={draft.walkover}
            onChange={(event) => change({ walkover: event.target.checked })}
            aria-describedby={errorId('walkover')}
            className="size-5"
          />
          W.O. (no se presentó)
        </label>
        <FieldError id={errorId('walkover')} message={errors?.walkover} />
      </div>
      <div>
        <label className="block text-sm text-gray-700">
          Fecha
          <input
            type="date"
            name="date"
            value={draft.date}
            onChange={(event) => change({ date: event.target.value })}
            aria-invalid={errors?.date ? true : undefined}
            aria-describedby={errorId('date')}
            className={SELECT}
          />
        </label>
        <FieldError id={errorId('date')} message={errors?.date} />
      </div>
      <div className="rounded-xl bg-gray-50 px-3 py-2 text-center">
        <p className="text-xs text-gray-500">Vista previa</p>
        {preview ? (
          <p id={previewId} className="font-medium break-words">
            {preview.players[0]}{' '}
            <strong className="whitespace-nowrap tabular-nums">
              {preview.score}
              {preview.tiebreak && ` ${preview.tiebreak}`}
            </strong>{' '}
            {preview.players[1]}
          </p>
        ) : (
          <p id={previewId} className="text-sm text-gray-500">
            Elige los juegos de los dos jugadores
          </p>
        )}
      </div>
    </>
  );
}

function GamesPicker({
  legend,
  name,
  value,
  onChange,
  describedBy
}: {
  legend: string;
  name: string;
  value?: number;
  onChange: (games: number) => void;
  describedBy?: string;
}) {
  return (
    <fieldset aria-describedby={describedBy}>
      <legend className="mb-2 text-sm text-gray-700">{legend}</legend>
      <div className="grid grid-cols-5 gap-2">
        {GAME_COUNTS.map((games) => (
          <label key={games} className="relative">
            <input
              type="radio"
              name={name}
              value={games}
              checked={games === value}
              onChange={() => onChange(games)}
              className="peer absolute inset-0 size-full cursor-pointer appearance-none rounded-lg opacity-0"
            />
            <span className="flex min-h-11 items-center justify-center rounded-lg bg-gray-100 text-base font-semibold text-gray-800 tabular-nums peer-hover:bg-gray-200 peer-checked:bg-blue-600 peer-checked:text-white peer-checked:peer-hover:bg-blue-700 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600">
              {games}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function PointsInput({
  label,
  name,
  value,
  onChange,
  invalid
}: {
  label: string;
  name: string;
  value?: string;
  onChange?: (value: string) => void;
  invalid: boolean;
}) {
  return (
    <label className="block text-sm text-gray-700">
      {label}
      <input
        type="number"
        name={name}
        inputMode="numeric"
        min={0}
        value={value}
        onChange={onChange && ((event) => onChange(event.target.value))}
        aria-invalid={invalid || undefined}
        className={SELECT}
      />
    </label>
  );
}

function FieldError({ id, message }: { id?: string; message?: string }) {
  return message ? (
    <p id={id} role="alert" className="text-sm text-red-700">
      {message}
    </p>
  ) : null;
}
