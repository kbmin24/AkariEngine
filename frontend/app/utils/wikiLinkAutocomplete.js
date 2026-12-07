import { syntaxTree } from '@codemirror/language'

export function createWikiLinkAutocomplete(request) {
    return async context => {
        const match = context.matchBefore(/\[\[[^[\]|\r\n]*/)
        if (!match || !match.text.slice(2).trim()) return null

        const line = context.state.doc.lineAt(context.pos)
        const before = line.text.slice(0, match.from - line.from)
        if ((before.match(/\\+$/)?.[0].length ?? 0) % 2) return null
        const node = syntaxTree(context.state).resolveInner(context.pos, -1)
        if (['comment', 'string', 'keyword'].includes(node.name)) return null

        const after = line.text.slice(context.pos - line.from)
        const end = after.search(/[[\]|]/)
        const controller = new AbortController()
        context.addEventListener('abort', () => controller.abort(), { onDocChange: true })

        try {
            const results = await request('/api/autocomplete', {
                query: { q: match.text.slice(2) },
                signal: controller.signal,
            })
            if (context.aborted || !Array.isArray(results)) return null
            const options = results.filter(result => typeof result?.title === 'string' && result.title)
                .map(result => ({ label: result.title }))
            return options.length ? {
                from: match.from + 2,
                to: context.pos + (end < 0 ? after.length : end),
                options,
                filter: false,
            } : null
        } catch {
            return null
        }
    }
}
