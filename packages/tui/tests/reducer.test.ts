import { describe, it, expect } from 'vitest';
import { initialState, appReducer } from '../src/reducer';

describe('appReducer', () => {
  it('focuses input', () => {
    const s = appReducer(initialState, { type: 'FOCUS', pane: 'input' });
    expect(s.focus).toBe('input');
  });

  it('selects entry id', () => {
    const s = appReducer(initialState, { type: 'SELECT_ENTRY', id: 'abc' });
    expect(s.selectedId).toBe('abc');
  });

  it('updates search query', () => {
    const s = appReducer(initialState, { type: 'SET_SEARCH', query: 'hel' });
    expect(s.search).toBe('hel');
  });

  it('toggles help overlay', () => {
    const s1 = appReducer(initialState, { type: 'TOGGLE_HELP' });
    expect(s1.helpOpen).toBe(true);
    const s2 = appReducer(s1, { type: 'TOGGLE_HELP' });
    expect(s2.helpOpen).toBe(false);
  });

  it('opens delete-confirm with id', () => {
    const s = appReducer(initialState, { type: 'CONFIRM_DELETE', id: 'xyz' });
    expect(s.confirmDelete).toBe('xyz');
  });

  it('clears delete-confirm', () => {
    const s1 = appReducer(initialState, { type: 'CONFIRM_DELETE', id: 'xyz' });
    const s2 = appReducer(s1, { type: 'CONFIRM_DELETE', id: null });
    expect(s2.confirmDelete).toBeNull();
  });
});
