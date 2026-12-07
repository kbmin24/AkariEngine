export const darkModeMedia = (mode) => {
    if (mode === 'enable') return 'all'
    if (mode === 'disable') return null
    return '(prefers-color-scheme: dark)'
}
