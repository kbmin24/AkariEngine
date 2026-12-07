import { StreamLanguage } from '@codemirror/language'
import { Tag } from '@lezer/highlight'

export const tableDelimiter = Tag.define()
export const tableOptionKey = Tag.define()
export const tableOptionValue = Tag.define()

// Keep these patterns aligned with src/utils/wikimark/tokens.js.
export const wikiTextLanguage = StreamLanguage.define({
    startState: () => ({ inCode: false, inMacro: false, table: false, option: '' }),
    tokenTable: { tableDelimiter, tableOptionKey, tableOptionValue },
    token(stream, state) {
        if (stream.sol()) {
            state.table = /^\|\|.*\|\|$/.test(stream.string)
            state.option = ''
        }
        if (state.inMacro) {
            if (stream.match(/^.*?\}\}/)) state.inMacro = false
            else stream.skipToEnd()
            return 'keyword'
        }
        if (stream.sol() && stream.match(/^```[ \t]*$/)) {
            state.inCode = !state.inCode
            return 'string'
        }
        if (state.inCode) {
            stream.skipToEnd()
            return 'string'
        }
        if (stream.sol() && stream.match(/^\[[A-Za-z][A-Za-z0-9_-]*\]\{\{/)) {
            state.inMacro = true
            return 'keyword'
        }
        if (stream.sol() && stream.match(/^\/\/.*$/)) return 'comment'
        if (stream.sol() && stream.match(/^(={1,6}) (?:\\.|.)*? \1[ \t]*$/)) return 'heading'
        if (stream.match(/^\\./)) return null
        if (state.table && stream.match('||')) {
            state.option = 'start'
            return 'tableDelimiter'
        }
        if (state.option === 'start') {
            if (stream.match(/^[ \t]+(?=\[[^[\]=]+=[^[\]]+\])/)) return null
            if (stream.match(/^\[(?=[^[\]=]+=[^[\]]+\])/)) {
                state.option = 'key'
                return null
            }
            state.option = ''
        } else if (state.option === 'key') {
            stream.match(/^[^[\]=]+/)
            state.option = 'equals'
            return 'tableOptionKey'
        } else if (state.option === 'equals') {
            stream.next()
            state.option = 'value'
            return null
        } else if (state.option === 'value') {
            stream.match(/^[^[\]]+/)
            state.option = 'close'
            return 'tableOptionValue'
        } else if (state.option === 'close') {
            stream.next()
            state.option = 'start'
            return null
        }
        if (stream.match(/^\[\[(?:Category|분류):(?:\\.|[^\]\\]|\](?!\]))*\]\]/i)) return 'typeName'
        if (stream.match(/^\[\[(?:\\.|[^\]\\]|\](?!\]))+\]\]/)) return 'link'
        if (stream.string[stream.pos - 1] !== '[' &&
            stream.match(/^\[[A-Za-z][A-Za-z0-9_-]*(?:\((?:[^)\\]|\\.)*\))?\]/)) return 'keyword'
        if (stream.match(/^('''''|'''|''|__|--|\^\^|,,|""")(?=\S)(?:\\.|.)*?\1/)) return 'strong'
        stream.next()
        return null
    },
})
