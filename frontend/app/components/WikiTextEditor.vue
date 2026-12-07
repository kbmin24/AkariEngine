<template>
    <div ref="editor" class="wiki-text-editor form-control"></div>
</template>

<script setup>
import { Compartment, EditorState } from '@codemirror/state'
import { EditorView, placeholder as editorPlaceholder } from '@codemirror/view'
import { syntaxHighlighting } from '@codemirror/language'
import { basicSetup } from 'codemirror'
import { wikiTextLanguage } from '../utils/wikiTextLanguage.js'
import { wikiTextColors } from '../utils/wikiTextColors.js'
import { createWikiLinkAutocomplete } from '../utils/wikiLinkAutocomplete.js'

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
let view

onMounted(() => {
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
onBeforeUnmount(() => view?.destroy())
</script>

<style scoped>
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
