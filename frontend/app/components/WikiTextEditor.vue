<template>
    <div>
        <div class="wiki-editor-toolbar" role="toolbar" :aria-label="$t('wikiEditorToolbar')">
            <div class="btn-group btn-group-sm" role="group" :aria-label="$t('wikiEditorToolbar')">
                <button v-for="action in formattingActions" :key="action.label" type="button"
                    class="btn wiki-editor-button" :disabled="disabled" :title="$t(action.label)"
                    :aria-label="$t(action.label)" @mousedown.prevent @click="applyFormat(action.delimiter)">
                    <i :class="`fa-solid ${action.icon}`" aria-hidden="true"></i>
                </button>
            </div>
            <div ref="favoritesDropdown" class="dropdown" @keydown.esc.stop.prevent="closeFavorites(true)">
                <button ref="favoritesButton" type="button" class="btn btn-sm wiki-editor-button dropdown-toggle" :disabled="disabled"
                    :title="$t('wikiEditorFavorites')" :aria-label="$t('wikiEditorFavorites')"
                    :aria-expanded="showFavorites" aria-controls="wiki-editor-favorites"
                    @click="showFavorites ? closeFavorites() : showFavorites = true">
                    <i class="fa-solid fa-star" aria-hidden="true"></i>
                </button>
                <div v-if="showFavorites" id="wiki-editor-favorites" class="dropdown-menu dropdown-menu-macos shadow show wiki-editor-favorites p-2">
                    <p v-if="favoritesError" class="text-danger" role="alert">{{ $t('wikiEditorFavoritesStorageError') }}</p>
                    <p v-if="favorites.length === 0" class="text-muted mb-2">{{ $t('wikiEditorFavoritesEmpty') }}</p>
                    <ul v-else class="list-unstyled mb-2">
                        <li v-for="(snippet, index) in favorites" :key="index" class="d-flex gap-2 mb-1">
                            <button type="button" class="btn btn-sm wiki-editor-menu-button text-start flex-grow-1 snippet-label"
                                :disabled="disabled" @click="useFavorite(snippet)">{{ snippet }}</button>
                            <button type="button" class="btn btn-sm wiki-editor-menu-button" :disabled="disabled"
                                :aria-label="$t('wikiEditorRemoveFavorite', { number: index + 1 })"
                                :title="$t('wikiEditorRemoveFavorite', { number: index + 1 })" @click="removeFavorite(index)">
                                <i class="fa-solid fa-trash" aria-hidden="true"></i>
                            </button>
                        </li>
                    </ul>
                    <div v-if="addingFavorite">
                        <label for="wiki-editor-new-favorite" class="form-label">{{ $t('wikiEditorNewFavorite') }}</label>
                        <textarea id="wiki-editor-new-favorite" ref="favoriteInput" v-model="newFavorite" class="form-control mb-2" rows="2"
                            :disabled="disabled || favorites.length >= 10"></textarea>
                        <button type="button" class="btn btn-sm btn-primary" :disabled="disabled || favorites.length >= 10 || !newFavorite.trim()"
                            @click="saveFavorite">{{ $t('wikiEditorAddFavorite') }}</button>
                    </div>
                    <button v-else type="button" class="btn btn-sm wiki-editor-menu-button" :disabled="disabled || favorites.length >= 10"
                        @click="startAddingFavorite">
                        <i class="fa-solid fa-plus" aria-hidden="true"></i> {{ $t('wikiEditorAddNew') }}
                    </button>
                    <p v-if="favorites.length >= 10" class="text-muted mb-0 mt-2">{{ $t('wikiEditorFavoritesLimit') }}</p>
                </div>
            </div>
        </div>
        <div ref="editor" class="wiki-text-editor form-control"></div>
    </div>
</template>

<script setup>
import { Compartment, EditorState } from '@codemirror/state'
import { EditorView, placeholder as editorPlaceholder } from '@codemirror/view'
import { syntaxHighlighting } from '@codemirror/language'
import { basicSetup } from 'codemirror'
import { wikiTextLanguage } from '../utils/wikiTextLanguage.js'
import { wikiTextColors } from '../utils/wikiTextColors.js'
import { createWikiLinkAutocomplete } from '../utils/wikiLinkAutocomplete.js'
import { addFavorite, formatSelection, insertSnippet } from '../utils/wikiEditorToolbar.js'

const props = defineProps({
    modelValue: { type: String, default: '' },
    disabled: { type: Boolean, default: false },
    placeholder: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue'])
const editor = ref(null)
const editable = new Compartment()
const placeholder = new Compartment()
const request = useAkariRequest()
const { t } = useI18n()
const showFavorites = ref(false)
const addingFavorite = ref(false)
const favoritesDropdown = ref(null)
const favoritesButton = ref(null)
const favoriteInput = ref(null)
const favorites = ref([])
const newFavorite = ref('')
const favoritesError = ref(false)
const favoritesKey = 'akari_wikitext_favorites'
const formattingActions = [
    { label: 'bold', icon: 'fa-bold', delimiter: "'''" },
    { label: 'italic', icon: 'fa-italic', delimiter: "''" },
    { label: 'underline', icon: 'fa-underline', delimiter: '__' },
    { label: 'strikethrough', icon: 'fa-strikethrough', delimiter: '--' },
]
let view

onMounted(() => {
    document.addEventListener('pointerdown', onOutsidePointerDown)
    try {
        const stored = JSON.parse(localStorage.getItem(favoritesKey) || '[]')
        favorites.value = Array.isArray(stored) ? stored.filter(item => typeof item === 'string' && item.trim()).slice(0, 10) : []
    } catch {
        favoritesError.value = true
    }
    view = new EditorView({
        doc: props.modelValue,
        parent: editor.value,
        extensions: [
            basicSetup,
            wikiTextLanguage,
            wikiTextLanguage.data.of({ autocomplete: createWikiLinkAutocomplete(request) }),
            syntaxHighlighting(wikiTextColors),
            EditorView.lineWrapping,
            editable.of(EditorState.readOnly.of(props.disabled)),
            placeholder.of(editorPlaceholder(props.placeholder)),
            EditorView.contentAttributes.of({ 'aria-label': 'WikiText editor' }),
            EditorView.updateListener.of(update => {
                if (update.docChanged) emit('update:modelValue', update.state.doc.toString())
            }),
        ],
    })
})

const applyFormat = delimiter => {
    if (!view || props.disabled) return
    view.dispatch(formatSelection(view.state, delimiter, t('wikiEditorPlaceholderText')))
    view.focus()
}

const updateFavorites = next => {
    try {
        localStorage.setItem(favoritesKey, JSON.stringify(next))
        favorites.value = next
        favoritesError.value = false
        return true
    } catch {
        favoritesError.value = true
        return false
    }
}

const saveFavorite = () => {
    const next = addFavorite(favorites.value, newFavorite.value)
    if (next !== favorites.value && updateFavorites(next)) {
        newFavorite.value = ''
        addingFavorite.value = false
    }
}

const closeFavorites = (restoreFocus = false) => {
    showFavorites.value = false
    addingFavorite.value = false
    if (restoreFocus) favoritesButton.value?.focus()
}
const onOutsidePointerDown = event => {
    if (showFavorites.value && !favoritesDropdown.value?.contains(event.target)) closeFavorites()
}
const startAddingFavorite = async () => {
    addingFavorite.value = true
    await nextTick()
    favoriteInput.value?.focus()
}
const removeFavorite = index => updateFavorites(favorites.value.filter((_, i) => i !== index))
const useFavorite = snippet => {
    if (!view || props.disabled) return
    view.dispatch(insertSnippet(view.state, snippet))
    closeFavorites()
    view.focus()
}

watch(() => props.modelValue, value => {
    if (view && value !== view.state.doc.toString()) {
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } })
    }
})
watch(() => props.disabled, value => {
    view?.dispatch({ effects: editable.reconfigure(EditorState.readOnly.of(value)) })
})
watch(() => props.placeholder, value => {
    view?.dispatch({ effects: placeholder.reconfigure(editorPlaceholder(value)) })
})
onBeforeUnmount(() => {
    document.removeEventListener('pointerdown', onOutsidePointerDown)
    view?.destroy()
})
</script>

<style scoped>
.wiki-editor-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
}

.wiki-editor-button {
    min-width: 2.25rem;
    color: var(--wiki-editor-control-color, inherit);
    border: 1px solid var(--wiki-editor-control-border, var(--bs-border-color-translucent));
}

.wiki-editor-menu-button {
    color: var(--wiki-editor-control-color, inherit);
    border-color: transparent;
}

.wiki-editor-button:hover, .wiki-editor-button:focus-visible,
.wiki-editor-menu-button:hover, .wiki-editor-menu-button:focus-visible {
    color: #fff;
    background-color: var(--wiki-editor-control-hover, var(--bs-primary));
}

.wiki-editor-favorites {
    color: var(--wiki-editor-control-color, inherit);
    width: 20rem;
    max-width: min(20rem, calc(100vw - 2rem));
    max-height: 24rem;
    overflow-y: auto;
}

.snippet-label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.wiki-text-editor {
    padding: 0;
}

.wiki-text-editor :deep(.cm-editor) {
    height: 25rem;
}

.wiki-text-editor :deep(.cm-scroller) {
    overflow: auto;
}
</style>
