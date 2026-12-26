// What a refresh brings back (D-72). Picks point at films, so they are stored as positions in the list.
export function pack({ films, picked, favorite, faves, screens, front, current, ...rest }) {
  const at = film => films.indexOf(film);
  const months = picks => Object.fromEntries(Object.entries(picks ?? {}).map(([month, list]) => [month, list.map(at)]));
  return JSON.stringify({ ...rest, films, picked: at(picked), favorite: at(favorite), faves: months(faves), screens: months(screens) });
}

export function unpack(saved) {
  const state = JSON.parse(saved), film = i => state.films[i];
  const months = picks => Object.fromEntries(Object.entries(picks).map(([month, list]) => [month, list.map(film).filter(Boolean)]));
  return { ...state, picked: film(state.picked), favorite: film(state.favorite), faves: months(state.faves), screens: months(state.screens) };
}
