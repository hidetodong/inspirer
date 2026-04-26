export type Pane = 'input' | 'list' | 'detail';

export interface AppState {
  focus: Pane;
  selectedId: string | null;
  search: string;
  helpOpen: boolean;
  confirmDelete: string | null;
  error: string | null;
}

export const initialState: AppState = {
  focus: 'input',
  selectedId: null,
  search: '',
  helpOpen: false,
  confirmDelete: null,
  error: null,
};

export type Action =
  | { type: 'FOCUS'; pane: Pane }
  | { type: 'SELECT_ENTRY'; id: string | null }
  | { type: 'SET_SEARCH'; query: string }
  | { type: 'TOGGLE_HELP' }
  | { type: 'CONFIRM_DELETE'; id: string | null }
  | { type: 'SET_ERROR'; message: string | null };

export function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'FOCUS': return { ...state, focus: action.pane };
    case 'SELECT_ENTRY': return { ...state, selectedId: action.id };
    case 'SET_SEARCH': return { ...state, search: action.query };
    case 'TOGGLE_HELP': return { ...state, helpOpen: !state.helpOpen };
    case 'CONFIRM_DELETE': return { ...state, confirmDelete: action.id };
    case 'SET_ERROR': return { ...state, error: action.message };
  }
}
