import { divisionOf } from '@/league/league';
import type { StatsScope } from '@/league/playerStats';
import { currentSeason, Season } from '@/league/seasons';
import { Division, Month } from '@/league/types';

export type SearchParams = Record<string, string | string[] | undefined>;

export type ViewParams = { t?: string; mes?: string; div?: string };

export type Selection = { season: Season; month: Month; division: Division };

export type MonthOption = { label: string; href: string };

export type MonthOptionGroup = { label: string; options: MonthOption[] };

export type RegisterParams = {
  mes?: string;
  div?: string;
  jugador?: string;
  rival?: string;
};

export const viewParams = (params: SearchParams): ViewParams => ({
  t: first(params.t),
  mes: first(params.mes),
  div: first(params.div)
});

export const playerScope = (params: SearchParams): StatsScope =>
  first(params.ver) === 'todo' ? 'all' : 'season';

export const selectDivision = (
  seasons: Season[],
  { t, mes, div }: ViewParams,
  player?: string
): Selection | undefined => {
  const withMonths = seasons.filter((season) => season.months.length > 0);
  const season =
    withMonths.find((candidate) => candidate.id === t) ??
    currentSeason(withMonths) ??
    withMonths[withMonths.length - 1];
  const month =
    season?.months.find((candidate) => candidate.month === mes) ??
    season?.months[season.months.length - 1];
  const division =
    month?.monthData.find((candidate) => candidate.division === div) ??
    (player && month ? divisionOf(month, player) : undefined) ??
    month?.monthData[0];
  return season && month && division && { season, month, division };
};

export const monthOptions = (
  seasons: Season[],
  { division }: Selection
): MonthOptionGroup[] =>
  [...seasons].reverse().map((season) => ({
    label: season.id,
    options: [...season.months].reverse().map((month) => ({
      label: monthLabel(season.id, month.month),
      href: homeHref({
        t: season.id,
        mes: month.month,
        div: month.monthData.some(
          (candidate) => candidate.division === division.division
        )
          ? division.division
          : undefined
      })
    }))
  }));

export const monthLabel = (seasonId: string, month: string) =>
  `${month} ${seasonId}`;

export const homeHref = ({ t, mes, div }: ViewParams) =>
  withQuery('/', { t, mes, div });

export const matchesHref = ({ t, mes, div }: ViewParams) =>
  withQuery('/partidos', { t, mes, div });

export const registerHref = ({ mes, div, jugador, rival }: RegisterParams) =>
  withQuery('/registrar', { mes, div, jugador, rival });

export const playerHref = (name: string, scope: StatsScope = 'season') =>
  withQuery(`/jugador/${encodeURIComponent(name)}`, {
    ver: scope === 'all' ? 'todo' : undefined
  });

const withQuery = (
  path: string,
  params: Record<string, string | undefined>
) => {
  const query = new URLSearchParams(
    Object.entries(params).filter(
      (entry): entry is [string, string] => !!entry[1]
    )
  ).toString();
  return query ? `${path}?${query}` : path;
};

export const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;
