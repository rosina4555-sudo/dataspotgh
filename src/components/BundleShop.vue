<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { bundlesByNetwork, networks } from '@/data/bundles'
import { formatCedis } from '@/lib/format'
import { createOrder, formatPhone, isValidPhone } from '@/lib/orders'
import { ui } from '@/lib/ui'

const activeNetworkId = ref(networks[0].id)
const activeNetwork = computed(
  () => networks.find((network) => network.id === activeNetworkId.value) ?? networks[0],
)
const bundles = computed(() => bundlesByNetwork[activeNetworkId.value] ?? [])

const columns = ref(1)
const rows = computed(() => {
  const list = bundles.value
  const out = []
  for (let i = 0; i < list.length; i += columns.value) {
    out.push(list.slice(i, i + columns.value))
  }
  return out
})

const selectedId = ref(null)
const selectedBundle = computed(
  () => bundles.value.find((bundle) => bundle.id === selectedId.value) ?? null,
)
const selectedRow = computed(() => {
  const index = bundles.value.findIndex((bundle) => bundle.id === selectedId.value)
  return index < 0 ? -1 : Math.floor(index / columns.value)
})

const form = reactive({ name: '', phone: '' })
const errors = reactive({ name: '', phone: '' })
const submitting = ref(false)
const successOrder = ref(null)
const successClose = ref(null)

function resetSelection() {
  selectedId.value = null
  errors.name = ''
  errors.phone = ''
}

function selectNetwork(id) {
  if (activeNetworkId.value === id) return
  activeNetworkId.value = id
  resetSelection()
}

function toggleBundle(bundle) {
  if (selectedId.value === bundle.id) {
    resetSelection()
    return
  }
  selectedId.value = bundle.id
  form.name = ''
  form.phone = ''
  errors.name = ''
  errors.phone = ''
  nextTick(() => {
    document.getElementById('buy-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    document.getElementById('buy-name')?.focus({ preventScroll: true })
  })
}

function validate() {
  errors.name = form.name.trim().length >= 2 ? '' : 'Enter the name for this order.'
  errors.phone = isValidPhone(form.phone)
    ? ''
    : 'Enter a valid 10-digit number, for example 024 000 0000.'
  return !errors.name && !errors.phone
}

async function submitOrder() {
  if (!selectedBundle.value || submitting.value) return
  if (!validate()) return
  submitting.value = true
  await new Promise((resolve) => window.setTimeout(resolve, 400))
  successOrder.value = createOrder({
    name: form.name,
    phone: form.phone,
    network: activeNetwork.value,
    bundle: selectedBundle.value,
  })
  submitting.value = false
  form.name = ''
  form.phone = ''
  resetSelection()
  nextTick(() => successClose.value?.focus())
}

function closeSuccess() {
  successOrder.value = null
}

function trackOrder() {
  const refCode = successOrder.value?.ref
  closeSuccess()
  if (!refCode) return
  ui.trackRef = refCode
  nextTick(() => {
    document.getElementById('track')?.scrollIntoView({ behavior: 'smooth' })
  })
}

function buyAnother() {
  closeSuccess()
  nextTick(() => {
    document.getElementById('bundles')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

function onKeydown(event) {
  if (event.key === 'Escape' && successOrder.value) closeSuccess()
}

function updateColumns() {
  columns.value = window.innerWidth >= 1024 ? 3 : window.innerWidth >= 640 ? 2 : 1
}

onMounted(() => {
  updateColumns()
  window.addEventListener('resize', updateColumns)
  window.addEventListener('keydown', onKeydown)
})
onUnmounted(() => {
  window.removeEventListener('resize', updateColumns)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div class="space-y-6">
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4" role="group" aria-label="Choose a network">
      <button
        v-for="network in networks"
        :key="network.id"
        type="button"
        :aria-pressed="activeNetworkId === network.id"
        class="flex flex-col items-start gap-1 rounded-2xl px-4 py-3.5 text-left transition-opacity duration-150"
        :class="[
          network.tabClass,
          activeNetworkId === network.id
            ? 'ring-2 ring-mist-50 ring-offset-2 ring-offset-ink-950'
            : 'opacity-80 hover:opacity-100',
        ]"
        @click="selectNetwork(network.id)"
      >
        <span class="font-display text-lg leading-none font-bold">{{ network.name }}</span>
        <span class="text-xs font-medium opacity-80">{{ network.blurb }}</span>
      </button>
    </div>

    <div class="space-y-4">
      <template v-for="(row, rowIndex) in rows" :key="rowIndex">
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <article
        v-for="bundle in row"
        :key="bundle.id"
        class="flex flex-col rounded-2xl p-5 shadow-lg shadow-ink-950/40 transition-transform duration-150 sm:p-6"
        :class="[
          activeNetwork.cardClass,
          selectedId === bundle.id ? 'ring-2 ring-mist-50 ring-offset-2 ring-offset-ink-950' : '',
        ]"
      >
        <div class="flex items-start justify-between gap-3">
          <span
            class="inline-flex items-center rounded-full border-2 px-3 py-1 font-display text-xs leading-none font-bold tracking-wide uppercase"
            :class="activeNetwork.pillClass"
          >
            {{ activeNetwork.name }}
          </span>
          <button
            type="button"
            class="grid size-10 shrink-0 place-items-center rounded-full transition-colors duration-150"
            :class="activeNetwork.btnClass"
            :aria-expanded="selectedId === bundle.id"
            :aria-label="`Buy ${bundle.size} ${activeNetwork.name} bundle`"
            @click="toggleBundle(bundle)"
          >
            <svg
              viewBox="0 0 24 24"
              class="size-5 transition-transform duration-150"
              :class="selectedId === bundle.id ? 'rotate-180' : ''"
              fill="none"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </div>

        <h3 class="mt-5 font-display text-4xl leading-none font-bold">{{ bundle.size }}</h3>
        <p class="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-medium" :class="activeNetwork.subClass">
          {{ activeNetwork.name }} Bundle
          <span
            v-if="bundle.tag"
            class="rounded-full px-2 py-0.5 text-xs font-bold"
            :class="activeNetwork.tagClass"
          >
            {{ bundle.tag }}
          </span>
        </p>

        <div class="mt-6 flex items-end justify-between gap-3">
          <span class="num font-display text-2xl font-bold sm:text-3xl">
            {{ formatCedis(bundle.price) }}
          </span>
          <span class="text-xs font-medium" :class="activeNetwork.subClass">
            {{ bundle.validity }}
          </span>
        </div>
      </article>
      </div>

      <section
        v-if="selectedBundle && selectedRow === rowIndex"
        id="buy-panel"
        class="rounded-2xl border border-sun-400 bg-linear-to-b from-ink-850 to-ink-900 p-5 sm:p-6"
        :aria-label="`Buy ${selectedBundle.size} ${activeNetwork.name} bundle`"
      >
        <div class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
          <span
            class="inline-flex items-center rounded-lg px-2.5 py-1.5 font-display text-xs font-bold"
            :class="activeNetwork.chipClass"
          >
            {{ activeNetwork.name }}
          </span>
          <h3 class="font-display text-lg font-bold text-mist-50">{{ selectedBundle.size }}</h3>
          <span class="num font-display text-xl font-bold text-sun-400">
            {{ formatCedis(selectedBundle.price) }}
          </span>
        </div>

        <form class="mx-auto mt-4 max-w-md space-y-3" novalidate @submit.prevent="submitOrder">
          <div>
            <label for="buy-name" class="sr-only">Your name</label>
            <input
              id="buy-name"
              v-model="form.name"
              type="text"
              name="name"
              autocomplete="name"
              placeholder="Your name"
              class="field"
              :class="{ 'field-error': errors.name }"
              :aria-invalid="Boolean(errors.name)"
              aria-describedby="buy-name-error"
              @input="errors.name = ''"
            />
            <p v-if="errors.name" id="buy-name-error" class="mt-1.5 text-sm text-red-300">
              {{ errors.name }}
            </p>
          </div>

          <div class="flex items-start gap-3">
            <div class="min-w-0 flex-1">
              <label for="buy-phone" class="sr-only">Phone number</label>
              <input
                id="buy-phone"
                v-model="form.phone"
                type="tel"
                inputmode="tel"
                name="phone"
                autocomplete="tel"
                placeholder="0XXXXXXXXX"
                class="field num"
                :class="{ 'field-error': errors.phone }"
                :aria-invalid="Boolean(errors.phone)"
                aria-describedby="buy-phone-error"
                @input="errors.phone = ''"
              />
              <p v-if="errors.phone" id="buy-phone-error" class="mt-1.5 text-sm text-red-300">
                {{ errors.phone }}
              </p>
            </div>
            <button
              type="submit"
              class="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sun-400 px-5 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 active:bg-sun-500 disabled:opacity-60 sm:text-base"
              :disabled="submitting"
            >
              <svg
                v-if="submitting"
                class="size-4 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="M12 3a9 9 0 1 0 9 9" />
              </svg>
              {{ submitting ? 'Placing…' : `Buy ${formatCedis(selectedBundle.price)}` }}
            </button>
          </div>

          <p class="text-center text-xs text-mist-400">
            Data will be sent to this number. No account needed.
          </p>
        </form>
      </section>
      </template>
    </div>

    <p class="text-sm text-mist-400">
      Tap the arrow on a bundle card to open the order form.
    </p>

    <Teleport to="body">
      <div
        v-if="successOrder"
        class="fixed inset-0 z-50 grid place-items-center bg-ink-950/80 p-4 backdrop-blur-sm"
        @click.self="closeSuccess"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-success-title"
          class="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-ink-700 bg-ink-900 p-6 sm:p-7"
        >
          <div class="flex items-start justify-between gap-4">
            <span class="grid size-11 place-items-center rounded-xl bg-mint-400/15 text-mint-400">
              <svg
                viewBox="0 0 24 24"
                class="size-5"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            <button
              ref="successClose"
              type="button"
              class="grid size-9 place-items-center rounded-lg text-mist-400 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
              aria-label="Close"
              @click="closeSuccess"
            >
              <svg
                viewBox="0 0 24 24"
                class="size-5"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12" />
                <path d="M18 6L6 18" />
              </svg>
            </button>
          </div>

          <h2 id="order-success-title" class="mt-4 font-display text-2xl font-bold text-mist-50">
            Order created
          </h2>
          <p class="mt-1.5 text-sm text-mist-300">Keep this reference to track your order.</p>
          <p
            class="num mt-3 inline-flex rounded-lg border border-ink-600 bg-ink-950 px-3 py-1.5 font-display text-lg font-bold tracking-wide text-sun-400"
          >
            {{ successOrder.ref }}
          </p>

          <dl class="mt-5 space-y-2.5 border-t border-ink-700 pt-4 text-sm">
            <div class="flex justify-between gap-4">
              <dt class="text-mist-400">Bundle</dt>
              <dd class="text-right font-medium text-mist-100">
                {{ successOrder.networkName }} {{ successOrder.bundleSize }}
              </dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-mist-400">Phone</dt>
              <dd class="num text-right font-medium text-mist-100">
                {{ formatPhone(successOrder.phone) }}
              </dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-mist-400">Name</dt>
              <dd class="text-right font-medium text-mist-100">{{ successOrder.name }}</dd>
            </div>
            <div class="flex justify-between gap-4 border-t border-ink-700 pt-3 text-base">
              <dt class="font-medium text-mist-200">Total</dt>
              <dd class="num text-right font-display font-bold text-sun-400">
                {{ formatCedis(successOrder.amount) }}
              </dd>
            </div>
          </dl>

          <p
            class="mt-4 rounded-xl border border-ink-700 bg-ink-850 px-3.5 py-3 text-xs leading-relaxed text-mist-400"
          >
            Preview mode: this order is saved on this device only. Payment and delivery connect
            when the backend is ready.
          </p>

          <div class="mt-5 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              class="flex-1 rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300"
              @click="trackOrder"
            >
              Track this order
            </button>
            <button
              type="button"
              class="rounded-xl border border-ink-600 px-4 py-3 text-sm font-semibold text-mist-200 transition-colors duration-150 hover:bg-ink-800"
              @click="buyAnother"
            >
              Buy another bundle
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
