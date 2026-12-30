<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '@/lib/api'
import { getSession } from '@/lib/auth'
import { formatCedis } from '@/lib/format'

const role = getSession()?.user?.role
const allowed = role !== 'agent' && role !== 'admin'
const visible = ref(false)
const registration = ref({ free: true, price_pesewas: 0, price: 0, popup_enabled: true })
let active = true

// Show the popup on a visit, then keep it dormant for 24 hours.
const POPUP_STORAGE_KEY = 'dataspot_seller_popup_last_shown'
const POPUP_COOLDOWN_MS = 24 * 60 * 60 * 1000

function popupCanShow() {
  try {
    const raw = window.localStorage.getItem(POPUP_STORAGE_KEY)
    if (!raw) return true
    const lastShown = Number(raw)
    if (!Number.isFinite(lastShown)) return true
    return Date.now() - lastShown >= POPUP_COOLDOWN_MS
  } catch {
    return true
  }
}

function markPopupShown() {
  try {
    window.localStorage.setItem(POPUP_STORAGE_KEY, String(Date.now()))
  } catch {
    // The popup still works when browser storage is unavailable.
  }
}

const isPaid = computed(() => !registration.value.free && Number(registration.value.price_pesewas) > 0)
const priceLabel = computed(() => formatCedis(registration.value.price))
const costLabel = computed(() => (isPaid.value ? `${priceLabel.value} one-time` : 'Free to join'))
const ctaLabel = computed(() => (isPaid.value ? `Become a seller · ${priceLabel.value}` : 'Become a seller'))
const noteLabel = computed(() =>
  isPaid.value
    ? `${priceLabel.value} one-time fee · Manage everything from your dashboard`
    : 'Free to join · Manage everything from your dashboard',
)

async function loadRegistration() {
  try {
    const data = await api.agentRegistration()
    const info = data?.agent_registration
    if (info) {
      registration.value = {
        free: Boolean(info.free),
        price_pesewas: Number(info.price_pesewas) || 0,
        price: Number(info.price) || 0,
        popup_enabled: info.popup_enabled !== false,
      }
    }
  } catch {
    // Keep the free default if pricing cannot be loaded.
  }
}

let previousOverflow = ''
let scrollLocked = false

const perks = [
  {
    tone: 'sun',
    title: 'Your storefront',
    text: 'Open your shop from your dashboard in a few steps.',
    paths: ['M4 9.5 5.5 5h13L20 9.5', 'M4 9.5h16V20H4z', 'M9 20v-5h6v5'],
  },
  {
    tone: 'mint',
    title: 'You set prices',
    text: 'Choose your profit on every bundle you sell.',
    paths: ['M20.5 13.5 12 22l-9-9V4h9z', 'M7.5 8.5h.01'],
  },
  {
    tone: 'aqua',
    title: 'Data and MTN AFA',
    text: 'Offer bundles and AFA registrations from one store.',
    paths: ['M7 4h10v16H7z', 'M10 8h4', 'M10 12h4', 'M10 16h2'],
  },
  {
    tone: 'violet',
    title: 'MoMo payouts',
    text: 'Withdraw your earnings to mobile money.',
    paths: ['M3 7h18v12H3z', 'M3 10.5h18', 'M16 14.5h2.5'],
  },
]

function lockScroll() {
  if (scrollLocked) return
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  scrollLocked = true
}

function unlockScroll() {
  if (!scrollLocked) return
  document.body.style.overflow = previousOverflow
  scrollLocked = false
}

function dismiss() {
  if (!visible.value) return
  visible.value = false
  unlockScroll()
  window.removeEventListener('keydown', onKeydown)
}

function onKeydown(event) {
  if (event.key === 'Escape') dismiss()
}

onMounted(async () => {
  if (!allowed) return
  await loadRegistration()
  if (!active || registration.value.popup_enabled === false) return
  if (!popupCanShow()) return
  visible.value = true
  markPopupShown()
  lockScroll()
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  active = false
  unlockScroll()
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Transition name="seller" appear>
    <div v-if="visible" class="seller-layer">
      <button
        type="button"
        class="seller-backdrop"
        aria-label="Close seller popup"
        tabindex="-1"
        @click="dismiss"
      ></button>

      <section
        class="seller-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="seller-sheet-title"
      >
        <span class="seller-handle" aria-hidden="true"></span>

        <button
          type="button"
          class="seller-close"
          aria-label="Close seller popup"
          @click="dismiss"
        >
          <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <div class="seller-grid">
          <div class="seller-main">
            <div class="seller-eyebrows">
              <span class="seller-eyebrow">
                <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M4 9.5 5.5 5h13L20 9.5" />
                  <path d="M4 9.5h16V20H4z" />
                  <path d="M9 20v-5h6v5" />
                </svg>
                Sell on DataSpot
              </span>
              <span class="seller-cost" :class="isPaid ? 'seller-cost--paid' : 'seller-cost--free'">
                {{ costLabel }}
              </span>
            </div>

            <h2 id="seller-sheet-title" class="seller-title">
              Your own data store.
              <span>Your own profit.</span>
            </h2>

            <p class="seller-copy">
              Become an agent on DataSpot. Set your prices, share your store link, and earn when
              customers buy data bundles or MTN AFA from you.
            </p>

            <div class="seller-perks">
              <div
                v-for="perk in perks"
                :key="perk.title"
                class="seller-perk"
                :class="`perk--${perk.tone}`"
              >
                <span class="perk-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path v-for="(d, index) in perk.paths" :key="index" :d="d" />
                  </svg>
                </span>
                <div class="min-w-0">
                  <p class="perk-title">{{ perk.title }}</p>
                  <p class="perk-text">{{ perk.text }}</p>
                </div>
              </div>
            </div>

            <div class="seller-actions">
              <RouterLink to="/signup?type=agent" class="seller-cta" @click="dismiss">
                {{ ctaLabel }}
                <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M5 12h14" />
                  <path d="M13 6l6 6-6 6" />
                </svg>
              </RouterLink>
              <button type="button" class="seller-later" @click="dismiss">Not now</button>
            </div>

            <p class="seller-note">
              <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              {{ noteLabel }}
            </p>
          </div>

          <aside class="seller-preview" aria-hidden="true">
            <div class="preview-card">
              <div class="preview-head">
                <span class="preview-avatar">
                  <svg viewBox="0 0 24 24" class="size-4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 9.5 5.5 5h13L20 9.5" />
                    <path d="M4 9.5h16V20H4z" />
                    <path d="M9 20v-5h6v5" />
                  </svg>
                </span>
                <div class="min-w-0">
                  <p class="preview-kicker">Your storefront</p>
                  <p class="preview-name">My Data Store</p>
                </div>
                <span class="preview-live">Live</span>
              </div>

              <div class="preview-link">Your store link is ready to share</div>

              <div class="preview-row">
                <span class="preview-chip">MTN data</span>
                <span class="preview-line"></span>
                <span class="preview-price">Your price</span>
              </div>
              <div class="preview-row">
                <span class="preview-chip preview-chip--aqua">MTN AFA</span>
                <span class="preview-line"></span>
                <span class="preview-price">Your price</span>
              </div>

              <div class="preview-earn">
                <span>
                  <span class="preview-earn-label">Your profit</span>
                  <span class="preview-earn-text">Paid to your MoMo</span>
                </span>
                <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M4 17l6-6 4 4 6-8" />
                  <path d="M15 7h5v5" />
                </svg>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  </Transition>
</template>

<style scoped>
.seller-layer {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.seller-backdrop {
  position: absolute;
  inset: 0;
  background: rgb(4 10 22 / 0.7);
  backdrop-filter: blur(6px);
  cursor: default;
}

.seller-sheet {
  position: relative;
  width: min(100%, 66rem);
  max-height: 92vh;
  overflow-y: auto;
  border: 1px solid rgb(255 209 46 / 0.24);
  border-bottom: 0;
  border-radius: 1.85rem 1.85rem 0 0;
  background:
    radial-gradient(620px 280px at 4% 0%, rgb(255 209 46 / 0.16), transparent 65%),
    radial-gradient(540px 260px at 96% 100%, rgb(77 163 255 / 0.18), transparent 70%),
    linear-gradient(145deg, #0c1c34 0%, #101828 56%, #191834 100%);
  padding: 1.9rem 1.15rem max(1.15rem, env(safe-area-inset-bottom));
  box-shadow: 0 -24px 70px rgb(0 0 0 / 0.55), inset 0 1px 0 rgb(255 255 255 / 0.08);
}

.seller-sheet::before {
  content: '';
  position: absolute;
  top: 0;
  left: 8%;
  right: 8%;
  height: 2px;
  border-radius: 999px;
  background: linear-gradient(90deg, transparent, #ffd12e 35%, #4da3ff 75%, transparent);
  opacity: 0.85;
  pointer-events: none;
}

.seller-handle {
  position: absolute;
  top: 0.65rem;
  left: 50%;
  width: 2.75rem;
  height: 0.28rem;
  border-radius: 999px;
  background: rgb(255 255 255 / 0.22);
  transform: translateX(-50%);
}

.seller-close {
  position: absolute;
  top: 1.05rem;
  right: 1.05rem;
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 999px;
  border: 1px solid rgb(255 255 255 / 0.16);
  background: rgb(255 255 255 / 0.07);
  color: #e6eefc;
  transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
}

.seller-close:hover {
  border-color: rgb(255 209 46 / 0.45);
  background: rgb(255 255 255 / 0.14);
  transform: scale(1.04);
}

.seller-close:active {
  transform: scale(0.96);
}

.seller-grid {
  display: grid;
  gap: 1.25rem;
}

.seller-main {
  min-width: 0;
}

.seller-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  border-radius: 999px;
  border: 1px solid rgb(255 209 46 / 0.36);
  background: rgb(255 209 46 / 0.1);
  color: #ffe066;
  padding: 0.34rem 0.68rem;
  font-size: 0.65rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.seller-eyebrows {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
}

.seller-cost {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: 0.34rem 0.68rem;
  font-size: 0.65rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
}

.seller-cost--free {
  border: 1px solid rgb(61 220 151 / 0.34);
  background: rgb(61 220 151 / 0.12);
  color: #7ef0bd;
}

.seller-cost--paid {
  border: 1px solid rgb(255 255 255 / 0.18);
  background: rgb(255 255 255 / 0.09);
  color: #f2f7ff;
}

.seller-title {
  margin-top: 0.8rem;
  max-width: 30rem;
  font-family: 'Space Grotesk', 'DM Sans', ui-sans-serif, system-ui, sans-serif;
  font-size: clamp(1.55rem, 4.6vw, 2.2rem);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.03em;
  color: #f7f9ff;
}

.seller-title span {
  display: block;
  margin-top: 0.16rem;
  background: linear-gradient(90deg, #ffd12e 0%, #ffb347 55%, #ff8a3d 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.seller-copy {
  margin-top: 0.8rem;
  max-width: 32rem;
  color: #b8c8df;
  font-size: 0.9rem;
  line-height: 1.6;
}

.seller-perks {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.55rem;
  margin-top: 1.05rem;
}

.seller-perk {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
  border-radius: 0.95rem;
  border: 1px solid rgb(255 255 255 / 0.08);
  background: linear-gradient(180deg, rgb(255 255 255 / 0.065), rgb(255 255 255 / 0.025));
  padding: 0.68rem 0.7rem;
}

.perk--sun {
  --perk-color: #ffd12e;
  --perk-bg: rgb(255 209 46 / 0.13);
}

.perk--mint {
  --perk-color: #3ddc97;
  --perk-bg: rgb(61 220 151 / 0.13);
}

.perk--aqua {
  --perk-color: #7cc0ff;
  --perk-bg: rgb(124 192 255 / 0.13);
}

.perk--violet {
  --perk-color: #c4a4ff;
  --perk-bg: rgb(196 164 255 / 0.14);
}

.perk-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 1.9rem;
  height: 1.9rem;
  border-radius: 0.65rem;
  background: var(--perk-bg);
  color: var(--perk-color);
}

.perk-title {
  color: #f4f8ff;
  font-size: 0.8rem;
  font-weight: 700;
  line-height: 1.2;
}

.perk-text {
  margin-top: 0.18rem;
  color: #a9b9d1;
  font-size: 0.72rem;
  line-height: 1.42;
}

.seller-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem;
  margin-top: 1.1rem;
}

.seller-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  flex: 1 1 13rem;
  min-height: 3rem;
  border-radius: 1rem;
  background: linear-gradient(135deg, #ffd12e 0%, #ffb01f 100%);
  color: #16202e;
  padding: 0.8rem 1.25rem;
  font-size: 0.94rem;
  font-weight: 800;
  box-shadow: 0 14px 30px rgb(255 176 31 / 0.25);
  transition: transform 0.15s ease, filter 0.15s ease;
}

.seller-cta:hover {
  filter: brightness(1.04);
  transform: translateY(-1px);
}

.seller-cta:active {
  transform: translateY(0);
}

.seller-later {
  flex: 0 1 auto;
  min-height: 3rem;
  border-radius: 1rem;
  border: 1px solid rgb(255 255 255 / 0.15);
  background: transparent;
  color: #dbe5f5;
  padding: 0.8rem 1rem;
  font-size: 0.86rem;
  font-weight: 600;
  white-space: nowrap;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.seller-later:hover {
  border-color: rgb(255 255 255 / 0.28);
  background: rgb(255 255 255 / 0.07);
}

.seller-note {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin-top: 0.7rem;
  color: #8fa1bd;
  font-size: 0.7rem;
  line-height: 1.4;
}

.seller-note svg {
  flex-shrink: 0;
  color: #3ddc97;
}

.seller-preview {
  display: none;
}

.preview-card {
  position: relative;
  overflow: hidden;
  border-radius: 1.5rem;
  border: 1px solid rgb(255 255 255 / 0.13);
  background:
    radial-gradient(240px 160px at 100% 0%, rgb(77 163 255 / 0.18), transparent 70%),
    linear-gradient(160deg, rgb(24 42 70 / 0.95), rgb(15 23 42 / 0.96));
  padding: 1rem;
  box-shadow: 0 22px 50px rgb(0 0 0 / 0.38);
  transform: rotate(-1.2deg);
}

.preview-head {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.preview-avatar {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2.4rem;
  height: 2.4rem;
  border-radius: 0.85rem;
  background: linear-gradient(145deg, #ffd12e, #ff8a3d);
  color: #1b2433;
  box-shadow: 0 8px 18px rgb(255 176 31 / 0.25);
}

.preview-kicker {
  color: #8fa8c7;
  font-size: 0.58rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.preview-name {
  margin-top: 0.1rem;
  color: #f7f9ff;
  font-size: 0.92rem;
  font-weight: 700;
}

.preview-live {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  margin-left: auto;
  border-radius: 999px;
  background: rgb(61 220 151 / 0.14);
  color: #7ef0bd;
  padding: 0.2rem 0.5rem;
  font-size: 0.6rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.preview-live::before {
  content: '';
  width: 0.35rem;
  height: 0.35rem;
  border-radius: 999px;
  background: #3ddc97;
  box-shadow: 0 0 0 3px rgb(61 220 151 / 0.18);
}

.preview-link {
  margin-top: 0.8rem;
  border-radius: 0.75rem;
  border: 1px dashed rgb(255 255 255 / 0.16);
  background: rgb(8 18 36 / 0.45);
  color: #9fb4d2;
  padding: 0.5rem 0.65rem;
  font-size: 0.68rem;
}

.preview-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.5rem;
  border-radius: 0.75rem;
  border: 1px solid rgb(255 255 255 / 0.07);
  background: rgb(255 255 255 / 0.04);
  padding: 0.55rem 0.6rem;
}

.preview-chip {
  flex-shrink: 0;
  border-radius: 0.5rem;
  background: rgb(255 209 46 / 0.16);
  color: #ffe066;
  padding: 0.2rem 0.45rem;
  font-size: 0.65rem;
  font-weight: 700;
}

.preview-chip--aqua {
  background: rgb(77 163 255 / 0.18);
  color: #9ed0ff;
}

.preview-line {
  flex: 1;
  height: 0.3rem;
  border-radius: 999px;
  background: rgb(255 255 255 / 0.1);
}

.preview-price {
  flex-shrink: 0;
  color: #c8d6ea;
  font-size: 0.65rem;
  font-weight: 600;
}

.preview-earn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-top: 0.7rem;
  border-radius: 0.9rem;
  background: linear-gradient(120deg, rgb(61 220 151 / 0.16), rgb(77 163 255 / 0.12));
  border: 1px solid rgb(61 220 151 / 0.22);
  padding: 0.65rem 0.75rem;
  color: #7ef0bd;
}

.preview-earn-label {
  display: block;
  color: #eafff5;
  font-size: 0.75rem;
  font-weight: 700;
}

.preview-earn-text {
  display: block;
  margin-top: 0.1rem;
  color: #9fc9ba;
  font-size: 0.62rem;
}

/* Slide-up and fade transitions. */
.seller-enter-active,
.seller-leave-active {
  transition: opacity 0.25s ease;
}

.seller-enter-active .seller-sheet,
.seller-leave-active .seller-sheet {
  transition: transform 0.4s cubic-bezier(0.2, 0.9, 0.25, 1);
}

.seller-enter-from,
.seller-leave-to {
  opacity: 0;
}

.seller-enter-from .seller-sheet,
.seller-leave-to .seller-sheet {
  transform: translateY(100%);
}

@media (min-width: 640px) {
  .seller-sheet {
    border-radius: 2.1rem 2.1rem 0 0;
    padding: 2.1rem 1.75rem 1.35rem;
  }

  .seller-close {
    top: 1.25rem;
    right: 1.35rem;
  }

  .seller-copy {
    font-size: 0.95rem;
  }

  .seller-perks {
    gap: 0.65rem;
    margin-top: 1.15rem;
  }

  .seller-perk {
    padding: 0.78rem 0.82rem;
  }

  .perk-title {
    font-size: 0.84rem;
  }

  .perk-text {
    font-size: 0.76rem;
  }
}

@media (min-width: 900px) {
  .seller-sheet {
    padding: 2.25rem 2rem 1.5rem;
  }

  .seller-grid {
    grid-template-columns: minmax(0, 1.16fr) minmax(15rem, 0.84fr);
    align-items: center;
    gap: 1.75rem;
  }

  .seller-preview {
    display: block;
  }

  .seller-title {
    font-size: 2.15rem;
  }
}

@media (max-width: 379px) {
  .seller-perks {
    gap: 0.45rem;
  }

  .seller-perk {
    flex-direction: column;
    gap: 0.4rem;
    padding: 0.6rem;
  }

  .seller-later {
    flex: 1 1 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .seller-enter-active,
  .seller-leave-active,
  .seller-enter-active .seller-sheet,
  .seller-leave-active .seller-sheet {
    transition: none;
  }

  .seller-close,
  .seller-cta {
    transition: none;
  }
}
</style>
