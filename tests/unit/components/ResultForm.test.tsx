import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { deleteResult, saveResult } from '@/app/actions/results';
import { AdminResultForm, PlayerResultForm } from '@/components/ResultForm';
import { Rival } from '@/league/resultForm';
import { Month } from '@/league/types';
import { pendingAction } from './pendingAction';

jest.mock('../../../src/app/actions/results', () => ({
  saveResult: jest.fn(),
  deleteResult: jest.fn()
}));
const push = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const save = jest.mocked(saveResult);
const remove = jest.mocked(deleteResult);

const TODAY = '2026-11-28';

const rivals: Rival[] = [
  { name: 'Alejandro Rodriguez', pending: true },
  { name: 'Joan Real', pending: true }
];

const renderPlayerForm = (rival?: string) =>
  render(
    <PlayerResultForm
      season="2026"
      player="Javier Salinas"
      today={TODAY}
      month="Noviembre"
      division="1"
      rivals={rivals}
      rival={rival}
    />
  );

const games = (legend: string) =>
  within(screen.getByRole('group', { name: legend }));

const pick = (legend: string, value: number) =>
  userEvent.click(games(legend).getByRole('radio', { name: `${value}` }));

const chosen = (legend: string) =>
  games(legend)
    .getAllByRole('radio', { checked: true })
    .map((radio) => radio.getAttribute('value'));

const saveButton = () =>
  screen.getByRole('button', { name: 'Guardar resultado' });

const sent = () => Object.fromEntries(save.mock.calls[0][1] as FormData);

describe('PlayerResultForm', () => {
  it('offers the rivals without a result', () => {
    renderPlayerForm();

    const rival = screen.getByRole('combobox', {
      name: 'Rival (División 1 · Noviembre)'
    });
    expect(
      within(rival)
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual(['Alejandro Rodriguez', 'Joan Real']);
    expect(rival).toHaveDisplayValue('Alejandro Rodriguez');
  });

  it('neither replaces nor deletes a result', () => {
    renderPlayerForm('Joan Real');

    expect(screen.queryByText(/Ya hay un resultado/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Borrar resultado' })
    ).not.toBeInTheDocument();
  });

  it('starts with the rival from the link', () => {
    renderPlayerForm('Joan Real');

    expect(screen.getByRole('combobox', { name: /Rival/ })).toHaveDisplayValue(
      'Joan Real'
    );
  });

  it('picks the games of each player from 0 to 9', async () => {
    renderPlayerForm();

    expect(games('Tus juegos').getAllByRole('radio')).toHaveLength(10);
    for (let count = 0; count <= 9; count++)
      expect(
        games('Tus juegos').getByRole('radio', { name: `${count}` })
      ).toHaveAttribute('name', 'games1');
    await pick('Tus juegos', 9);
    await pick('Juegos de Alejandro Rodriguez', 4);
    await pick('Juegos de Alejandro Rodriguez', 6);

    expect(chosen('Tus juegos')).toEqual(['9']);
    expect(chosen('Juegos de Alejandro Rodriguez')).toEqual(['6']);
    expect(saveButton()).toHaveAccessibleDescription(
      'Javier Salinas 9-6 Alejandro Rodriguez'
    );
  });

  it('asks for the tie-break only at 9-8', async () => {
    renderPlayerForm();

    await pick('Tus juegos', 9);
    await pick('Juegos de Alejandro Rodriguez', 7);
    expect(
      screen.queryByRole('group', { name: 'Tie-break' })
    ).not.toBeInTheDocument();

    await pick('Juegos de Alejandro Rodriguez', 8);
    const tiebreak = within(screen.getByRole('group', { name: 'Tie-break' }));
    await userEvent.type(
      tiebreak.getByRole('spinbutton', { name: 'Tus puntos' }),
      '10'
    );
    await userEvent.type(
      tiebreak.getByRole('spinbutton', {
        name: 'Puntos de Alejandro Rodriguez'
      }),
      '8'
    );
    expect(saveButton()).toHaveAccessibleDescription(
      'Javier Salinas 9-8 (10-8) Alejandro Rodriguez'
    );

    await pick('Tus juegos', 8);
    await pick('Juegos de Alejandro Rodriguez', 9);
    expect(
      screen.getByRole('group', { name: 'Tie-break' })
    ).toBeInTheDocument();
  });

  it('records a walkover without tie-break', async () => {
    renderPlayerForm();

    await pick('Tus juegos', 9);
    await pick('Juegos de Alejandro Rodriguez', 8);
    await userEvent.click(screen.getByRole('checkbox', { name: /W\.O\./ }));

    expect(
      screen.queryByRole('group', { name: 'Tie-break' })
    ).not.toBeInTheDocument();
    expect(saveButton()).toHaveAccessibleDescription(
      'Javier Salinas W.O. Alejandro Rodriguez'
    );
  });

  it('sends the match with the player games first and today as the date', async () => {
    renderPlayerForm();

    await pick('Tus juegos', 6);
    await pick('Juegos de Alejandro Rodriguez', 9);
    await userEvent.click(saveButton());

    expect(sent()).toEqual({
      season: '2026',
      month: 'Noviembre',
      division: '1',
      player1: 'Javier Salinas',
      player2: 'Alejandro Rodriguez',
      games1: '6',
      games2: '9',
      date: TODAY
    });
  });

  it('shows the server error under the field and keeps what was entered', async () => {
    save.mockResolvedValue({
      ok: false,
      error: 'El tie-break es obligatorio en 9-8',
      fieldErrors: { tiebreak: 'El tie-break es obligatorio en 9-8' }
    });
    renderPlayerForm('Joan Real');

    await pick('Tus juegos', 9);
    await pick('Juegos de Joan Real', 8);
    await userEvent.click(saveButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El tie-break es obligatorio en 9-8'
    );
    expect(
      screen.getByRole('group', { name: 'Tie-break' })
    ).toHaveAccessibleDescription('El tie-break es obligatorio en 9-8');
    expect(screen.getByRole('combobox', { name: /Rival/ })).toHaveDisplayValue(
      'Joan Real'
    );
    expect(chosen('Tus juegos')).toEqual(['9']);
    expect(chosen('Juegos de Joan Real')).toEqual(['8']);
  });

  it('forgets the errors of a match once another rival is chosen', async () => {
    save.mockResolvedValue({
      ok: false,
      error: 'El tie-break es obligatorio en 9-8',
      fieldErrors: { tiebreak: 'El tie-break es obligatorio en 9-8' }
    });
    renderPlayerForm('Joan Real');
    await pick('Tus juegos', 9);
    await pick('Juegos de Joan Real', 8);
    await userEvent.click(saveButton());
    await screen.findByRole('alert');
    const rival = screen.getByRole('combobox', { name: /Rival/ });

    await userEvent.selectOptions(rival, 'Alejandro Rodriguez');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await userEvent.selectOptions(rival, 'Joan Real');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('does not show the errors of the previous match while saving another', async () => {
    save.mockResolvedValueOnce({
      ok: false,
      error: 'El tie-break es obligatorio en 9-8',
      fieldErrors: { tiebreak: 'El tie-break es obligatorio en 9-8' }
    });
    const saving = pendingAction();
    save.mockReturnValueOnce(saving.promise);
    renderPlayerForm('Joan Real');
    await pick('Tus juegos', 9);
    await pick('Juegos de Joan Real', 8);
    await userEvent.click(saveButton());
    await screen.findByRole('alert');

    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: /Rival/ }),
      'Alejandro Rodriguez'
    );
    await pick('Tus juegos', 9);
    await pick('Juegos de Alejandro Rodriguez', 2);
    await userEvent.click(saveButton());

    expect(
      await screen.findByRole('button', { name: 'Guardando…' })
    ).toBeDisabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await saving.settle();
  });

  it('shows an error that is not about a field', async () => {
    save.mockResolvedValue({
      ok: false,
      error: 'Solo puedes registrar tus partidos'
    });
    renderPlayerForm();

    await pick('Tus juegos', 9);
    await pick('Juegos de Alejandro Rodriguez', 2);
    await userEvent.click(saveButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Solo puedes registrar tus partidos'
    );
  });

  it('says it is saving while waiting', async () => {
    const saving = pendingAction();
    save.mockReturnValueOnce(saving.promise);
    renderPlayerForm();

    await pick('Tus juegos', 9);
    await pick('Juegos de Alejandro Rodriguez', 2);
    await userEvent.click(saveButton());

    expect(
      await screen.findByRole('button', { name: 'Guardando…' })
    ).toBeDisabled();
    await saving.settle();
  });
});

describe('AdminResultForm', () => {
  const months: Month[] = [
    {
      month: 'Octubre',
      monthData: [{ division: '1', players: ['Ana', 'Bea'], matches: [] }]
    },
    {
      month: 'Noviembre',
      monthData: [
        {
          division: '1',
          players: ['Ana', 'Bea', 'Carla'],
          matches: [{ player1: 'Ana', player2: 'Carla', score: '10-9' }]
        },
        {
          division: '2',
          players: ['Dani', 'Javier Salinas', 'Eva'],
          matches: [
            {
              player1: 'Eva',
              player2: 'Dani',
              score: '9-3',
              date: '2026-11-02',
              dispute: { by: 'Dani', date: '2026-11-03', comment: 'Fue 9-7' }
            }
          ]
        }
      ]
    }
  ];

  const renderAdminForm = (wanted = {}) =>
    render(
      <AdminResultForm
        season="2026"
        player="Javier Salinas"
        today={TODAY}
        months={months}
        wanted={wanted}
      />
    );

  const select = (name: string) => screen.getByRole('combobox', { name });

  it('starts on the current month with the admin in their division', () => {
    renderAdminForm();

    expect(select('Mes')).toHaveDisplayValue('Noviembre');
    expect(select('División')).toHaveDisplayValue('División 2');
    expect(select('Jugador')).toHaveDisplayValue('Javier Salinas');
    expect(select('Rival')).toHaveDisplayValue('Dani');
    expect(games('Tus juegos')).toBeTruthy();
    expect(screen.queryByText(/en revisión/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Borrar resultado' })
    ).not.toBeInTheDocument();
  });

  it('chooses any month, division and players', async () => {
    renderAdminForm();

    await userEvent.selectOptions(select('Mes'), 'Octubre');
    expect(select('División')).toHaveDisplayValue('División 1');
    expect(select('Jugador')).toHaveDisplayValue('Ana');
    expect(select('Rival')).toHaveDisplayValue('Bea');

    await pick('Juegos de Ana', 9);
    await pick('Juegos de Bea', 1);
    await userEvent.click(saveButton());

    expect(sent()).toMatchObject({
      month: 'Octubre',
      division: '1',
      player1: 'Ana',
      player2: 'Bea',
      games1: '9',
      games2: '1'
    });
  });

  it('loads the result of a pair that already played', () => {
    renderAdminForm({
      month: 'Noviembre',
      division: '2',
      player1: 'Dani',
      player2: 'Eva'
    });

    expect(screen.getByText(/Ya hay un resultado/)).toBeInTheDocument();
    expect(chosen('Juegos de Dani')).toEqual(['3']);
    expect(chosen('Juegos de Eva')).toEqual(['9']);
    expect(screen.getByLabelText('Fecha')).toHaveValue('2026-11-02');
  });

  it('says at the top that a disputed match is under review', () => {
    renderAdminForm({
      month: 'Noviembre',
      division: '2',
      player1: 'Eva',
      player2: 'Dani'
    });

    expect(screen.getByText(/Este partido está en revisión/)).toHaveTextContent(
      'Este partido está en revisión: Dani: Fue 9-7'
    );
  });

  it('deletes the existing result once confirmed and goes home', async () => {
    remove.mockResolvedValue({ ok: true });
    const confirm = jest
      .spyOn(window, 'confirm')
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    renderAdminForm({
      month: 'Noviembre',
      division: '2',
      player1: 'Eva',
      player2: 'Dani'
    });

    await userEvent.click(
      screen.getByRole('button', { name: 'Borrar resultado' })
    );
    expect(remove).not.toHaveBeenCalled();

    await userEvent.click(
      screen.getByRole('button', { name: 'Borrar resultado' })
    );

    expect(confirm).toHaveBeenLastCalledWith(
      '¿Borrar el resultado de Eva contra Dani?'
    );
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith('/?t=2026&mes=Noviembre&div=2')
    );
    expect(Object.fromEntries(remove.mock.calls[0][1] as FormData)).toEqual({
      season: '2026',
      month: 'Noviembre',
      division: '2',
      player1: 'Eva',
      player2: 'Dani'
    });
  });

  it('asks to choose again the games of an old result above 9', async () => {
    renderAdminForm({
      month: 'Noviembre',
      division: '1',
      player1: 'Carla',
      player2: 'Ana'
    });

    expect(
      screen.getByText(
        'El marcador anterior, 9-10, pasa de 9 juegos: elige los juegos de nuevo.'
      )
    ).toBeInTheDocument();
    expect(
      games('Juegos de Carla').queryAllByRole('radio', { checked: true })
    ).toEqual([]);
    expect(saveButton()).toHaveAccessibleDescription(
      'Elige los juegos de los dos jugadores'
    );
    expect(
      screen.getByRole('button', { name: 'Borrar resultado' })
    ).toBeInTheDocument();

    await pick('Juegos de Carla', 9);
    await pick('Juegos de Ana', 7);
    await userEvent.click(saveButton());

    expect(sent()).toMatchObject({ games1: '9', games2: '7' });
  });
});
