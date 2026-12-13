<script setup lang="ts">
import EmbedSnippet from '@calcom/embed-snippet'
import type {
  InitialConsultBookingEvent,
  InitialConsultBookingTrackingContext
} from '#shared/initial-consult-booking'
import {
  createCalComBookingEmbedController,
  initialConsultCalEmbedScriptUrl,
  serializeCalBookingContext
} from '~/utils/calcom-booking-embed'
import { isInitialConsultQuizToken } from '~/utils/initial-consult-quiz-values'

type EmbedStatus = 'loading' | 'ready' | 'error'

const props = defineProps<{
  event: InitialConsultBookingEvent
  trackingContext: InitialConsultBookingTrackingContext
  quizReference?: string
}>()
const emit = defineEmits<{
  bookingConfirmed: [bookingUid: string]
}>()

const bookingEmbed = ref<HTMLElement | null>(null)
const embedStatus = ref<EmbedStatus>('loading')
const retryCount = ref(0)
let loadTimeout: number | undefined
let activeMountId = 0
let remountScheduled = false
let mountedWithQuizReference = false
let restoredFromPageCache = false

const bookingController = createCalComBookingEmbedController(
  () => EmbedSnippet(initialConsultCalEmbedScriptUrl),
  {
    onReady: () => {
      embedStatus.value = 'ready'
      window.clearTimeout(loadTimeout)
    },
    onFailed: () => {
      embedStatus.value = 'error'
      window.clearTimeout(loadTimeout)
    },
    onBookingConfirmed: (bookingUid) => {
      if (props.quizReference) emit('bookingConfirmed', bookingUid)
    }
  }
)

/** Clears the current Cal.com DOM and starts a new namespaced inline embed. */
const mountEmbed = (): void => {
  if (!import.meta.client || !bookingEmbed.value) {
    return
  }

  window.clearTimeout(loadTimeout)
  embedStatus.value = 'loading'

  try {
    const quizReference = restoredFromPageCache ? undefined : props.quizReference
    mountedWithQuizReference = isInitialConsultQuizToken(quizReference)
    activeMountId = bookingController.mount({
      event: props.event,
      host: bookingEmbed.value,
      trackingContext: props.trackingContext,
      quizReference
    })

    loadTimeout = window.setTimeout(() => {
      if (bookingController.isActive(activeMountId) && embedStatus.value === 'loading') {
        embedStatus.value = 'error'
      }
    }, 15000)
  } catch {
    bookingController.unmount()
    embedStatus.value = 'error'
  }
}

const remountEmbed = () => {
  bookingController.unmount()
  if (remountScheduled) return
  remountScheduled = true
  void nextTick(() => {
    remountScheduled = false
    mountEmbed()
  })
}

const onPageShow = (event: PageTransitionEvent) => {
  if (!event.persisted || !mountedWithQuizReference) return

  // The browser can restore an iframe whose URL still carries the expired visit's reference.
  restoredFromPageCache = true
  remountEmbed()
}

/** Retries from a blank mount point so a failed provider iframe cannot retain stale state. */
const retryEmbed = (): void => {
  retryCount.value += 1
  remountEmbed()
}

watch([
  () => props.event.id,
  () => props.event.eventPath,
  () => JSON.stringify(Object.entries(serializeCalBookingContext(props.trackingContext)).sort())
], remountEmbed, { flush: 'sync' })
watch(() => props.quizReference, (reference) => {
  // Intake may complete during the first render. Expiry never restarts an open calendar.
  if (reference && !restoredFromPageCache) remountEmbed()
}, { flush: 'sync' })

onMounted(() => {
  if (!import.meta.client) return
  window.addEventListener('pageshow', onPageShow)
  mountEmbed()
})

onBeforeUnmount(() => {
  window.removeEventListener('pageshow', onPageShow)
  window.clearTimeout(loadTimeout)
  bookingController.unmount()
  bookingEmbed.value?.replaceChildren()
})
</script>

<template>
  <section
    class="calcom-booking-embed"
    aria-label="Secure booking calendar"
  >
    <p
      v-if="embedStatus === 'loading'"
      class="calcom-booking-embed__status"
      role="status"
    >
      Loading secure booking options…
    </p>

    <div
      :key="retryCount"
      ref="bookingEmbed"
      class="calcom-booking-embed__frame"
      :data-calcom-event-path="event.eventPath"
      :aria-busy="embedStatus === 'loading'"
    />

    <div
      v-if="embedStatus === 'error'"
      class="calcom-booking-embed__error"
      role="alert"
    >
      <p>We couldn’t load booking options right now. Please try again.</p>
      <button
        type="button"
        @click="retryEmbed"
      >
        Retry booking options
      </button>
    </div>
  </section>
</template>
