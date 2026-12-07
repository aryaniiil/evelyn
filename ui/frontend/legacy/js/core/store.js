/** Shared client state with localStorage persistence for preferences. */

const saved = (() => {
  try {
    return JSON.parse(localStorage.getItem('evelyn.preferences') ?? '{}')
  } catch {
    return {}
  }
})()

export const store = {
  view: 'home',
  threadId: null,
  theme: saved.theme ?? 'dark',
  profile: saved.profile ?? { name: 'Clara Vance', email: '' },
  workspace: saved.workspace ?? 'E:\\Evelyn',
}

export function savePreferences() {
  localStorage.setItem('evelyn.preferences', JSON.stringify({
    theme: store.theme,
    profile: store.profile,
    workspace: store.workspace,
  }))
}

export function applyTheme() {
  document.documentElement.dataset.theme = store.theme
}
