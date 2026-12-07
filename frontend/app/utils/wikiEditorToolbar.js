import { EditorSelection } from '@codemirror/state'

export function formatSelection(state, delimiter, placeholder) {
    const { from, to } = state.selection.main
    const text = state.sliceDoc(from, to) || placeholder
    return state.update({
        changes: { from, to, insert: `${delimiter}${text}${delimiter}` },
        selection: EditorSelection.range(from + delimiter.length, from + delimiter.length + text.length),
        userEvent: 'input',
    })
}

export function insertSnippet(state, snippet) {
    const { from, to } = state.selection.main
    return state.update({
        changes: { from, to, insert: snippet },
        selection: EditorSelection.cursor(from + snippet.length),
        userEvent: 'input',
    })
}

export function addFavorite(favorites, snippet) {
    return snippet.trim() && favorites.length < 10 ? [...favorites, snippet] : favorites
}
