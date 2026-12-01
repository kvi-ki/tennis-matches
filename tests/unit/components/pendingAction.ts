import { act } from '@testing-library/react';
import { ActionState } from '@/app/actions/state';

export const pendingAction = () => {
  let resolve: (state: ActionState) => void = () => {};
  const promise = new Promise<ActionState>((done) => {
    resolve = done;
  });
  // React entangles every transition with a pending action, so leaving it pending would block the next tests.
  const settle = () => act(async () => resolve(undefined));
  return { promise, settle };
};
