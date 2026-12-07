import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EditorState } from '@codemirror/state'
import { syntaxTree } from '@codemirror/language'
import { highlightTree, classHighlighter } from '@lezer/highlight'
import { wikiTextLanguage } from '../app/utils/wikiTextLanguage.js'
import { wikiTextColors } from '../app/utils/wikiTextColors.js'

function highlighted(state) {
    const spans = []
    highlightTree(syntaxTree(state), classHighlighter, (from, to, classes) => {
        spans.push({ text: state.doc.sliceString(from, to), classes })
    })
    return spans
}

function stateFor(doc) {
    return EditorState.create({ doc, extensions: [wikiTextLanguage] })
}

test('highlights supported WikiText while leaving escapes and unmatched delimiters alone', () => {
    const doc = "== Heading ==\n[[Page|label]] [[Category:Test]] [br] '''bold''' __under__ '''__nested__'''\n\\[[escaped]] [[unfinished"
    const state = stateFor(doc)
    const spans = highlighted(state)
    for (const value of ['== Heading ==', '[[Page|label]]', '[[Category:Test]]', '[br]', "'''bold'''", '__under__', "'''__nested__'''"]) {
        assert.ok(spans.some(span => span.text === value), value)
    }
    assert.ok(!spans.some(span => span.text.includes('escaped') || span.text.includes('unfinished')))
    assert.equal(state.doc.toString(), doc)
})

test('highlights fenced code and line comments and updates after edits', () => {
    const doc = '// comment\n```\n[[plain]]\n```\n[[link]]'
    const state = stateFor(doc)
    const spans = highlighted(state)
    assert.ok(spans.some(span => span.text === '// comment' && span.classes.includes('comment')))
    assert.ok(spans.some(span => span.text === '[[plain]]' && span.classes.includes('string')))
    const updated = state.update({ changes: { from: doc.lastIndexOf('[[link]]'), insert: '\\' } }).state
    assert.ok(!highlighted(updated).some(span => span.text === '[[link]]'))
    assert.equal(updated.doc.toString(), doc.replace('[[link]]', '\\[[link]]'))
})

test('assigns separate colors to links and both category spellings', () => {
    const state = stateFor('[[Page]] [[Category:Test]] [[분류:문서]]')
    const spans = []
    highlightTree(syntaxTree(state), wikiTextColors, (from, to, classes) => {
        spans.push({ text: state.doc.sliceString(from, to), classes })
    })
    assert.equal(spans.length, 3)
    assert.notEqual(spans[0].classes, spans[1].classes)
    assert.equal(spans[1].classes, spans[2].classes)
})

test('colors table delimiters and option keys and values separately', () => {
    const doc = '||[key=value][width=100%] cell ||[color=blue] other ||\nplain || text\n```\n||[key=value] code ||\n```'
    const state = stateFor(doc)
    const spans = []
    highlightTree(syntaxTree(state), wikiTextColors, (from, to, classes) => {
        spans.push({ text: state.doc.sliceString(from, to), classes })
    })
    const classFor = text => spans.find(span => span.text === text)?.classes
    assert.ok(classFor('||'))
    assert.ok(classFor('key'))
    assert.ok(classFor('value'))
    assert.notEqual(classFor('||'), classFor('key'))
    assert.notEqual(classFor('key'), classFor('value'))
    assert.equal(classFor('key'), classFor('width'))
    assert.equal(classFor('value'), classFor('100%'))
    assert.equal(spans.filter(span => span.text === '||').length, 3)
    assert.equal(state.doc.toString(), doc)
})

test('highlights multiline macros like single-line macros and resumes after the closing delimiter', () => {
    const doc = '[br]\n[include]{{\n[[Page]]\n}} trailing [[Link]]\n```\n[include]{{ code }}\n```'
    const spans = highlighted(stateFor(doc))
    const macroClass = spans.find(span => span.text === '[br]').classes
    for (const part of ['[include]{{', '[[Page]]', '}}']) {
        assert.ok(spans.some(span => span.text === part && span.classes === macroClass), part)
    }
    assert.ok(spans.some(span => span.text === '[[Link]]' && span.classes.includes('link')))
    assert.ok(spans.some(span => span.text.includes('[include]{{ code }}') && span.classes.includes('string')))
})
