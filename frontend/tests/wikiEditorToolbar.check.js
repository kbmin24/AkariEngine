import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EditorSelection, EditorState } from '@codemirror/state'
import { addFavorite, formatSelection, insertSnippet } from '../app/utils/wikiEditorToolbar.js'

test('wraps selected text and keeps the text selected for each formatting delimiter', () => {
    for (const delimiter of ["'''", "''", '__', '--']) {
        const state = EditorState.create({ doc: 'before word after', selection: { anchor: 7, head: 11 } })
        const result = formatSelection(state, delimiter, 'Text').state
        assert.equal(result.doc.toString(), `before ${delimiter}word${delimiter} after`)
        assert.equal(result.sliceDoc(result.selection.main.from, result.selection.main.to), 'word')
    }
})

test('inserts and selects placeholder text when no text is selected', () => {
    const state = EditorState.create({ doc: 'abc', selection: { anchor: 1 } })
    const result = formatSelection(state, "'''", 'Text').state
    assert.equal(result.doc.toString(), "a'''Text'''bc")
    assert.equal(result.sliceDoc(result.selection.main.from, result.selection.main.to), 'Text')
})

test('inserts a favorite at the selection and places the cursor after it', () => {
    const state = EditorState.create({ doc: 'before old after', selection: EditorSelection.single(7, 10) })
    const result = insertSnippet(state, '[[Page]]').state
    assert.equal(result.doc.toString(), 'before [[Page]] after')
    assert.equal(result.selection.main.head, 15)
})

test('keeps at most ten nonempty favorites', () => {
    let favorites = []
    assert.deepEqual(addFavorite(favorites, '   '), [])
    for (let i = 0; i < 10; i++) favorites = addFavorite(favorites, `Snippet ${i}`)
    assert.equal(favorites.length, 10)
    assert.deepEqual(addFavorite(favorites, 'extra'), favorites)
})
