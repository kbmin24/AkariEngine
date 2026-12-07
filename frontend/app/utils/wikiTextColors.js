import { HighlightStyle } from '@codemirror/language'
import { tags } from '@lezer/highlight'
import { tableDelimiter, tableOptionKey, tableOptionValue } from './wikiTextLanguage.js'

export const wikiTextColors = HighlightStyle.define([
    { tag: tags.heading, color: 'var(--wiki-editor-heading, #7c3aed)', fontWeight: 'bold' },
    { tag: tags.link, color: 'var(--wiki-editor-link, #2563eb)' },
    { tag: tags.typeName, color: 'var(--wiki-editor-category, #0e7490)' },
    { tag: tags.keyword, color: 'var(--wiki-editor-macro, #b45309)' },
    { tag: tags.strong, color: 'var(--wiki-editor-formatting, #be123c)', fontWeight: 'bold' },
    { tag: tags.comment, color: 'var(--wiki-editor-comment, #6b7280)', fontStyle: 'italic' },
    { tag: tags.string, color: 'var(--wiki-editor-code, #15803d)' },
    { tag: tableDelimiter, color: 'var(--wiki-editor-table-delimiter, #000)', fontWeight: 'bold' },
    { tag: tableOptionKey, color: 'var(--wiki-editor-table-key, #c45a00)' },
    { tag: tableOptionValue, color: 'var(--wiki-editor-table-value, #2563eb)' },
])
