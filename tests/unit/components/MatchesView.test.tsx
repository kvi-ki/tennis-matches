import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { deleteResult, disputeResult } from '@/app/actions/results';
import MatchesView from '@/components/MatchesView';
import { Season } from '@/league/seasons';
import { Match } from '@/league/types';
import season2025 from '../../../public/leagueData-2025.json';
import season2026 from '../../../public/leagueData.json';

jest.mock('../../../src/app/actions/results', () => ({
  deleteResult: jest.fn(),
  disputeResult: jest.fn()
}));
const refresh = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

const history: Season[] = [
  { id: '2025', months: season2025, current: false },
  { id: '2026', months: season2026, current: true }
];

const withMatches = (matches: Match[]): Season[] => [
  {
    id: '2026',
    current: true,
    months: [
      {
        month: 'Noviembre',
        monthData: [
          { division: '1', players: ['Ana', 'Bea', 'Carla'], matches }
        ]
      }
    ]
  }
];

const cards = () => within(screen.getByRole('list')).getAllByRole('listitem');

describe('MatchesView', () => {
  it('shows the matches of the selected season, month and division', () => {
    render(
      <MatchesView seasons={history} params={{ mes: 'Octubre', div: '1' }} />
    );

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Octubre 2026 · División 1'
      })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(1);
    expect(cards()).toHaveLength(4);
  });

  it('shows the matches of an archived season', () => {
    render(
      <MatchesView
        seasons={history}
        params={{ t: '2025', mes: 'Octubre', div: '12' }}
      />
    );

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Octubre 2025 · División 12'
      })
    ).toBeInTheDocument();
  });

  it('shows the winner first and bold, with a winner pill', () => {
    render(
      <MatchesView
        seasons={withMatches([
          { player1: 'Ana', player2: 'Bea', score: '6-9', date: '2026-11-27' }
        ])}
        params={{}}
      />
    );

    const card = cards()[0];
    expect(card).toHaveTextContent('27/11/2026');
    expect(card).toHaveTextContent('Ganador: Bea');
    expect(card).toHaveTextContent(/^.*Bea\s*vs\s*Ana\s*9-6$/);
    expect(within(card).getByRole('link', { name: 'Bea' })).toContainHTML(
      '<strong>Bea</strong>'
    );
    expect(within(card).getByRole('link', { name: 'Ana' })).not.toContainHTML(
      '<strong>'
    );
  });

  it('shows the tie-break small next to the score and W.O. for walkovers', () => {
    render(
      <MatchesView
        seasons={withMatches([
          { player1: 'Ana', player2: 'Bea', score: '9-8 - (10-8)' },
          { player1: 'Ana', player2: 'Carla', score: '0-9 - WO' }
        ])}
        params={{}}
      />
    );

    const [walkover, tiebreak] = cards();
    expect(walkover).toHaveTextContent('Carla vs AnaW.O.');
    expect(tiebreak).toHaveTextContent('Noviembre 2026');
    expect(within(tiebreak).getByText('(10-8)')).toHaveClass('text-xs');
    expect(
      within(screen.getByRole('table')).getAllByRole('row')[1]
    ).toHaveTextContent('W.O.');
  });

  it('shows a match without a valid score without a winner', () => {
    render(
      <MatchesView
        seasons={withMatches([{ player1: 'Ana', player2: 'Bea', score: '' }])}
        params={{}}
      />
    );

    expect(cards()[0]).toHaveTextContent('Ana vs Bea—');
    expect(cards()[0]).not.toHaveTextContent('Ganador');
  });

  it('links each player name to their page and goes back to the same ranking', () => {
    render(
      <MatchesView
        seasons={history}
        params={{ t: '2026', mes: 'Noviembre', div: '1' }}
      />
    );

    expect(
      within(cards()[0]).getByRole('link', { name: 'Javier Salinas' })
    ).toHaveAttribute('href', '/jugador/Javier%20Salinas');
    expect(screen.getByRole('link', { name: /Volver/ })).toHaveAttribute(
      'href',
      '/?t=2026&mes=Noviembre&div=1'
    );
  });

  it('shows to everyone that a disputed match is under review, with the comment', () => {
    render(
      <MatchesView
        seasons={withMatches([
          {
            player1: 'Ana',
            player2: 'Bea',
            score: '9-6',
            dispute: { by: 'Bea', date: '2026-11-28', comment: 'Fue 9-7' }
          },
          {
            player1: 'Ana',
            player2: 'Carla',
            score: '9-2',
            dispute: { by: 'Carla', date: '2026-11-28' }
          },
          { player1: 'Bea', player2: 'Carla', score: '9-1' }
        ])}
        params={{}}
      />
    );

    const [undisputed, noComment, withComment] = cards();
    expect(withComment).toHaveTextContent('En revisión Bea: Fue 9-7');
    expect(within(withComment).getByText('En revisión')).toHaveClass(
      'bg-amber-100',
      'text-amber-900'
    );
    expect(noComment).toHaveTextContent('En revisión Carla no está de acuerdo');
    expect(undisputed).not.toHaveTextContent('En revisión');
    expect(
      within(screen.getByRole('table')).getAllByText('En revisión')
    ).toHaveLength(2);
  });

  it('says so when a division has no matches yet', () => {
    render(<MatchesView seasons={withMatches([])} params={{}} />);

    expect(screen.getByText('Todavía no hay partidos.')).toBeInTheDocument();
  });

  it('says so when there is no league data yet', () => {
    render(
      <MatchesView
        seasons={[{ id: '2026', months: [], current: true }]}
        params={{}}
      />
    );

    expect(
      screen.getByText('Todavía no hay ninguna liga.')
    ).toBeInTheDocument();
  });

  describe('with a session', () => {
    const ana = { name: 'Ana', admin: false };
    const matches = withMatches([
      { player1: 'Ana', player2: 'Bea', score: '9-6' },
      { player1: 'Bea', player2: 'Carla', score: '9-2' }
    ]);

    const mobileList = () => within(screen.getByRole('list'));

    const admin = { name: 'Javier', admin: true };

    it('does not let a player edit nor delete, not even their own matches', () => {
      render(<MatchesView seasons={matches} params={{}} user={ana} />);

      expect(
        screen.queryByRole('link', { name: /Editar resultado/ })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /Borrar resultado/ })
      ).not.toBeInTheDocument();
    });

    it('shows no actions without a session nor in an archived season', () => {
      render(<MatchesView seasons={history} params={{ t: '2025' }} />);
      expect(
        screen.queryByRole('link', { name: /Editar resultado/ })
      ).not.toBeInTheDocument();

      render(
        <MatchesView
          seasons={history}
          params={{ t: '2025', mes: 'Octubre', div: '1' }}
          user={{ name: 'Javier Salinas', admin: true }}
        />
      );
      expect(
        screen.queryByRole('link', { name: /Editar resultado/ })
      ).not.toBeInTheDocument();
    });

    it('lets the admin edit any match with the pair preselected', () => {
      render(
        <MatchesView
          seasons={matches}
          params={{}}
          user={{ name: 'Javier', admin: true }}
        />
      );

      expect(
        mobileList().getByRole('link', {
          name: 'Editar resultado de Bea contra Carla'
        })
      ).toHaveAttribute(
        'href',
        '/registrar?mes=Noviembre&div=1&jugador=Bea&rival=Carla'
      );
    });

    describe('disagreeing', () => {
      const disagree = (
        name = 'No estoy de acuerdo con el resultado contra Bea'
      ) => mobileList().getByRole('button', { name });
      const comment = () =>
        mobileList().getByRole('textbox', { name: 'Comentario (opcional)' });

      it('lets a player disagree only with their own matches', () => {
        render(<MatchesView seasons={matches} params={{}} user={ana} />);

        expect(
          mobileList().getAllByRole('button', { name: /No estoy de acuerdo/ })
        ).toHaveLength(1);
        expect(disagree()).toHaveAttribute('aria-expanded', 'false');
      });

      it('does not offer it to the admin, who corrects instead', () => {
        render(<MatchesView seasons={matches} params={{}} user={admin} />);

        expect(
          screen.queryByRole('button', { name: /No estoy de acuerdo/ })
        ).not.toBeInTheDocument();
      });

      it('opens a short public comment and closes it again', async () => {
        render(<MatchesView seasons={matches} params={{}} user={ana} />);

        await userEvent.click(disagree());

        expect(disagree()).toHaveAttribute('aria-expanded', 'true');
        expect(comment()).toHaveFocus();
        expect(comment()).toHaveAttribute('maxLength', '200');
        expect(comment()).toHaveAccessibleDescription(
          'Comentario público, máx. 200 caracteres'
        );

        await userEvent.click(
          mobileList().getByRole('button', { name: 'Cancelar' })
        );

        expect(
          mobileList().queryByRole('textbox', { name: /Comentario/ })
        ).not.toBeInTheDocument();
        expect(disagree()).toHaveFocus();
      });

      it('sends the disagreement with the comment and refreshes the page', async () => {
        jest.mocked(disputeResult).mockResolvedValue({ ok: true });
        render(<MatchesView seasons={matches} params={{}} user={ana} />);

        await userEvent.click(disagree());
        await userEvent.type(comment(), 'Fue 9-7');
        await userEvent.click(
          mobileList().getByRole('button', { name: 'Enviar' })
        );

        await waitFor(() => expect(refresh).toHaveBeenCalled());
        expect(
          Object.fromEntries(jest.mocked(disputeResult).mock.calls[0][1])
        ).toEqual({
          season: '2026',
          month: 'Noviembre',
          division: '1',
          player1: 'Ana',
          player2: 'Bea',
          comment: 'Fue 9-7'
        });
        expect(
          mobileList().queryByRole('textbox', { name: /Comentario/ })
        ).not.toBeInTheDocument();
        expect(disagree()).toHaveFocus();
      });

      it('says why it failed and keeps the comment', async () => {
        jest.mocked(disputeResult).mockResolvedValue({
          ok: false,
          error: 'Solo se pueden revisar resultados del mes en curso'
        });
        render(<MatchesView seasons={matches} params={{}} user={ana} />);

        await userEvent.click(disagree());
        await userEvent.type(comment(), 'Fue 9-7');
        await userEvent.click(
          mobileList().getByRole('button', { name: 'Enviar' })
        );

        expect(await mobileList().findByRole('alert')).toHaveTextContent(
          'Solo se pueden revisar resultados del mes en curso'
        );
        expect(comment()).toHaveValue('Fue 9-7');
        expect(refresh).not.toHaveBeenCalled();
      });
    });

    it('deletes a result once confirmed and refreshes the page', async () => {
      jest.mocked(deleteResult).mockResolvedValue({ ok: true });
      jest.spyOn(window, 'confirm').mockReturnValue(true);
      render(<MatchesView seasons={matches} params={{}} user={admin} />);

      await userEvent.click(
        mobileList().getByRole('button', {
          name: 'Borrar resultado de Ana contra Bea'
        })
      );

      await waitFor(() => expect(refresh).toHaveBeenCalled());
      expect(
        Object.fromEntries(jest.mocked(deleteResult).mock.calls[0][1])
      ).toEqual({
        season: '2026',
        month: 'Noviembre',
        division: '1',
        player1: 'Ana',
        player2: 'Bea'
      });
    });

    it('says why a delete failed', async () => {
      jest.mocked(deleteResult).mockResolvedValue({
        ok: false,
        error: 'Ese partido no tiene resultado'
      });
      jest.spyOn(window, 'confirm').mockReturnValue(true);
      render(<MatchesView seasons={matches} params={{}} user={admin} />);

      await userEvent.click(
        mobileList().getByRole('button', {
          name: 'Borrar resultado de Ana contra Bea'
        })
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Ese partido no tiene resultado'
      );
      expect(refresh).not.toHaveBeenCalled();
    });
  });
});
