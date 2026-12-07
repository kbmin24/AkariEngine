import { test } from 'node:test'
import assert from 'node:assert/strict'
import { darkModeMedia } from '../../skins/GECWiki/composables/darkModeMedia.js'

test('selects the dark stylesheet media for each preference', () => {
    assert.equal(darkModeMedia('enable'), 'all')
    assert.equal(darkModeMedia('disable'), null)
    assert.equal(darkModeMedia('system'), '(prefers-color-scheme: dark)')
    assert.equal(darkModeMedia('unexpected'), '(prefers-color-scheme: dark)')
})
