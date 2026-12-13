import { US_STATE_OPTIONS } from './us-states.ts'

/** Snapshot of one completed visitor quiz in the legacy consult-request answer shape. */
export interface InitialConsultQuizAttemptRequest {
  attemptId: string
  source: 'quiz'
  quizAnswers: {
    questionId: string
    question: string
    value: string | string[]
    answerLabels: string[]
  }[]
}

/** Opaque Cal reference and separate Portal-only confirmation credential for the booking visit. */
export interface InitialConsultQuizAttemptResponse {
  reference: string
  confirmationToken: string
  expiresAt: string
}

/** Confirms the original booking UID observed by the current booking page. */
export interface InitialConsultQuizConfirmationRequest {
  confirmationToken: string
  bookingUid: string
}

const yesNoOptions = [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }] as const

/** Closed visitor quiz catalog for the initial consult intake contract. */
export const initialConsultQuizQuestions = [
  {
    id: 'state',
    title: 'Where will your divorce be filed?',
    kind: 'select',
    options: US_STATE_OPTIONS.map(({ code, name }) => ({ id: code, label: name }))
  },
  {
    id: 'children',
    title: 'Do you have children under 21?',
    kind: 'single-select',
    options: yesNoOptions
  },
  {
    id: 'parentingScreener',
    title: 'Do you need help working through parenting, custody, or child-support issues?',
    kind: 'single-select',
    options: yesNoOptions
  },
  {
    id: 'parentingDetails',
    title: 'Which parenting topics apply to your situation?',
    kind: 'multi-select',
    options: [
      { id: 'custody-schedule', label: 'Custody or parenting-time schedule' },
      { id: 'decision-making', label: 'Decision-making responsibilities' },
      { id: 'child-support', label: 'Child support' },
      { id: 'communication-conflict', label: 'Co-parenting communication or conflict' }
    ]
  },
  {
    id: 'financialScreener',
    title: 'Do you have financial questions about your divorce?',
    kind: 'single-select',
    options: yesNoOptions
  },
  {
    id: 'financialDetails',
    title: 'Which financial topics apply to your situation?',
    kind: 'multi-select',
    options: [
      { id: 'real-estate', label: 'A home, real estate, or major property' },
      { id: 'retirement-assets', label: 'Retirement accounts or investments' },
      { id: 'business-self-employment', label: 'A business or self-employment income' },
      { id: 'spousal-support', label: 'Spousal support or alimony' },
      { id: 'debts-assets', label: 'Debt, asset division, or other complex finances' }
    ]
  },
  {
    id: 'spouseContact',
    title: 'Do you have contact information for your spouse (we will not ask you to provide it at this time)?',
    kind: 'single-select',
    options: [
      { id: 'direct-contact', label: 'Yes' },
      { id: 'cannot-find', label: 'No' },
      { id: 'unknown-whereabouts', label: 'Not Sure' }
    ]
  },
  {
    id: 'spouseCooperation',
    title: 'Do you expect your spouse to cooperate in the divorce process?',
    kind: 'single-select',
    options: [
      { id: 'yes', label: 'Yes, I expect them to cooperate' },
      { id: 'no', label: 'No, I expect resistance' },
      { id: 'not-sure', label: 'I am not sure yet' }
    ]
  },
  {
    id: 'legalAdvice',
    title: 'Do you think you need legal advice before moving forward?',
    kind: 'single-select',
    options: [
      { id: 'yes', label: 'Yes' },
      { id: 'no', label: 'No' },
      { id: 'not-sure', label: 'I am not sure' }
    ]
  },
  {
    id: 'paymentReadiness',
    title: 'Do you have the ability to pay for a service to help you?',
    kind: 'single-select',
    options: [
      { id: 'ready-now', label: 'Yes, I am ready now' },
      { id: 'need-payment-plan', label: 'I would need a payment plan' },
      { id: 'not-ready', label: 'No, not right now' }
    ]
  }
] as const
