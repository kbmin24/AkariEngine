<template>
    <div class="card mb-3">
        <div class="card-body">
            <h5 class="card-title">{{ $t('darkmode') }}</h5>
            <p class="card-text">{{ $t('darkmode_desc') }}</p>
            <div v-if="success" class="alert alert-success" role="alert">{{ $t('done') }}</div>
            <div v-for="option in options" :key="option.value" class="form-check">
                <input :id="`darkmode-${option.value}`" v-model="selected" class="form-check-input"
                    type="radio" name="darkmode" :value="option.value">
                <label class="form-check-label" :for="`darkmode-${option.value}`">{{ $t(option.label) }}</label>
            </div>
            <button class="btn btn-primary mt-2" type="button" @click="onSave">{{ $t('save') }}</button>
        </div>
    </div>
</template>

<script setup>
import { useDarkModeSetting } from '../composables/useDarkModeSetting.js'

const { value, load, save } = useDarkModeSetting()
const selected = ref('system')
const success = ref(false)
const options = [
    { value: 'enable', label: 'darkmode_enable' },
    { value: 'disable', label: 'darkmode_disable' },
    { value: 'system', label: 'useSystemSettings' },
]

onMounted(() => { selected.value = load() })
watch(value, next => { selected.value = next })
const onSave = () => {
    save(selected.value)
    success.value = true
}
</script>
