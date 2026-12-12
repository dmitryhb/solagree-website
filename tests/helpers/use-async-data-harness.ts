import { computed, isRef, ref, shallowRef, watch } from 'vue'
import type { Ref, WatchSource } from 'vue'

type HarnessStatus = 'idle' | 'pending' | 'success' | 'error'

interface HarnessRecord {
  data: Ref<unknown>
  error: Ref<unknown>
  status: Ref<HarnessStatus>
}

/**
 * Minimal `useAsyncData` stand-in mirroring the Nuxt behaviors the route tests
 * rely on: computed keys, `options.watch`, a synchronous key watcher, and
 * handing the previous key's data to the new key while its refetch is still
 * pending so callers must gate on `status`.
 */
export const createUseAsyncDataHarness = () => {
  const records = new Map<string, HarnessRecord>()

  const createRecord = (initialData: unknown): HarnessRecord => ({
    data: ref(initialData),
    error: ref(null),
    status: ref<HarnessStatus>('idle')
  })

  const run = async (record: HarnessRecord, handler: () => Promise<unknown>) => {
    record.status.value = 'pending'

    try {
      record.data.value = await handler()
      record.error.value = null
      record.status.value = 'success'
    } catch (error) {
      record.error.value = error
      record.data.value = undefined
      record.status.value = 'error'
    }
  }

  const useAsyncData = (
    key: string | Ref<string>,
    handler: () => Promise<unknown>,
    options: { watch?: WatchSource[], server?: boolean } = {}
  ) => {
    const keyRef = isRef(key) ? computed(() => String(key.value)) : ref(String(key))
    const initialRecord = records.get(keyRef.value) ?? createRecord(undefined)

    records.set(keyRef.value, initialRecord)

    const currentRecord = shallowRef(initialRecord)

    watch(keyRef, () => {
      const previousRecord = currentRecord.value
      const nextRecord = records.get(keyRef.value) ?? createRecord(previousRecord.data.value)

      records.set(keyRef.value, nextRecord)
      currentRecord.value = nextRecord
      void run(nextRecord, handler)
    }, { flush: 'sync' })

    for (const source of options.watch ?? []) {
      watch(source, () => {
        if (currentRecord.value.status.value === 'pending') {
          return
        }

        void run(currentRecord.value, handler)
      })
    }

    const initialRun = initialRecord.status.value === 'idle'
      ? run(initialRecord, handler)
      : Promise.resolve()

    const result = {
      data: computed({
        get: () => currentRecord.value.data.value,
        set: (value: unknown) => {
          currentRecord.value.data.value = value
        }
      }),
      error: computed(() => currentRecord.value.error.value),
      status: computed(() => currentRecord.value.status.value)
    }

    return initialRun.then(() => result)
  }

  return { records, useAsyncData }
}
