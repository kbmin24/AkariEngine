import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EditorState } from '@codemirror/state'
import { CompletionContext } from '@codemirror/autocomplete'
import { wikiTextLanguage } from '../app/utils/wikiTextLanguage.js'
import { createWikiLinkAutocomplete } from '../app/utils/wikiLinkAutocomplete.js'

function context(doc, pos = doc.length) {
    return new CompletionContext(EditorState.create({ doc, extensions: [wikiTextLanguage] }), pos, false)
}

test('queries the page title and replaces the whole target while preserving its label', async () => {
    const calls = []
    const complete = createWikiLinkAutocomplete(async (path, options) => {
        calls.push({ path, query: options.query })
        return [{ title: 'Hello World' }, { title: 'Other result' }]
    })
    const doc = 'See [[Hello old|label]]'
    const result = await complete(context(doc, doc.indexOf(' old')))
    assert.deepEqual(calls, [{ path: '/api/autocomplete', query: { q: 'Hello' } }])
    assert.deepEqual(result.options.map(option => option.label), ['Hello World', 'Other result'])
    assert.equal(result.filter, false)
    const state = context(doc).state.update({ changes: { from: result.from, to: result.to, insert: result.options[0].label } }).state
    assert.equal(state.doc.toString(), 'See [[Hello World|label]]')
})

test('does not query outside link targets, for escaped links, comments, or code', async () => {
    let calls = 0
    const complete = createWikiLinkAutocomplete(async () => { calls++; return [] })
    for (const doc of ['text', '[[', '[[Page|label', '\\[[Page', '// [[Page', '```\n[[Page']) {
        assert.equal(await complete(context(doc)), null, doc)
    }
    assert.equal(calls, 0)
})

test('handles query failures and aborted requests without showing stale suggestions', async () => {
    assert.equal(await createWikiLinkAutocomplete(async () => { throw new Error('offline') })(context('[[Page')), null)
    const ctx = context('[[Page')
    const complete = createWikiLinkAutocomplete(async () => {
        ctx.addEventListener('abort', () => {})
        return [{ title: 'Page' }]
    })
    Object.defineProperty(ctx, 'aborted', { value: true })
    assert.equal(await complete(ctx), null)
})
