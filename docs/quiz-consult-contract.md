# Visitor quiz answers for Initial Consults

## Eligibility

The branching visitor quiz on the Website and its co-branded embeds can pass answers to a paid Initial Consult. The partner case qualifier never supplies a visitor snapshot. Ordinary booking links and the existing public referral parameter continue to work independently.

The browser keeps the existing v1/v2 quiz session for visitors who return to the quiz. Only a live transition to a fully answered result creates a fresh, in-memory attempt. A restored result, an incomplete quiz, a reset or a direct visit to booking supplies no attempt. The first eligible same-frame booking click within 30 minutes consumes that completion. The booking page never searches browser storage for answers. The legacy consult request form always sends an empty `quizAnswers` list because its separate delivery path includes HubSpot.

## Private handoff

1. With `NUXT_PUBLIC_INITIAL_CONSULT_QUIZ_ENABLED=true`, the Website posts the completed visible branch to the Portal's `/api/initial-consult/quiz-attempts` endpoint. The 8 KiB request contains a fresh attempt ID, the source `quiz` and the existing list of question IDs, question text, values and answer labels. Portal applies the legacy normalizer and checks exact options against the shared catalog. A failed or timed-out intake leaves ordinary booking available.
2. Portal returns two independent opaque values and an expiry. A single router navigation passes them in memory. Only the opaque reference goes into Cal's `metadata[initial_consult_quiz_ref]`. The public booking URL gains no quiz parameters. The parent Website page checks the active frame, exact Cal origin and namespaced success event, then sends the original booking UID and private token directly to the Portal confirmation endpoint.
3. Portal can attach the snapshot to one consultation when the confirmed UID and authorized canonical root read agree. Booking and confirmation must fall within the two-hour enrollment window. Unconfirmed answers expire at its end. Confirmed, unbound answers have an additional 24 hours for readback. The Portal worker purges expired unbound rows. Missing or conflicting evidence leaves the admin panel empty. Attached answers stay on the consultation through results and case creation.

## Verification

Both capture and Portal attachment default off. Keep them off pending separately approved verification of the success callback and canonical metadata for paid Phone and Zoom bookings, including reschedules and cancellation. Synthetic fixtures cannot establish provider behavior. The Portal documents intake, worker scheduling and the required migration in its `docs/initial-consult-quiz-intake.md` and `docs/initial-consult-quiz-binding.md`.
