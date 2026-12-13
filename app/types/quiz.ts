import type {
  HostAnalyticsOptions,
  HostBridgeOptions,
  HostConfigInput,
  HostCtaTargetConfig,
  HostEventContext,
  HostRuntimeConfig
} from '~/types/host-integration'
import type { solagreeQuizQuestions } from '~/data/quiz-schema'

export type QuizStateCode =
  | 'AL'
  | 'AK'
  | 'AZ'
  | 'AR'
  | 'CA'
  | 'CO'
  | 'CT'
  | 'DE'
  | 'DC'
  | 'FL'
  | 'GA'
  | 'HI'
  | 'ID'
  | 'IL'
  | 'IN'
  | 'IA'
  | 'KS'
  | 'KY'
  | 'LA'
  | 'ME'
  | 'MD'
  | 'MA'
  | 'MI'
  | 'MN'
  | 'MS'
  | 'MO'
  | 'MT'
  | 'NE'
  | 'NV'
  | 'NH'
  | 'NJ'
  | 'NM'
  | 'NY'
  | 'NC'
  | 'ND'
  | 'OH'
  | 'OK'
  | 'OR'
  | 'PA'
  | 'RI'
  | 'SC'
  | 'SD'
  | 'TN'
  | 'TX'
  | 'UT'
  | 'VT'
  | 'VA'
  | 'WA'
  | 'WV'
  | 'WI'
  | 'WY'

export type QuizBinaryAnswer = 'yes' | 'no'

export type QuizParentingDetailAnswer =
  | 'custody-schedule'
  | 'decision-making'
  | 'child-support'
  | 'communication-conflict'

export type QuizFinancialDetailAnswer =
  | 'real-estate'
  | 'retirement-assets'
  | 'business-self-employment'
  | 'spousal-support'
  | 'debts-assets'

export type QuizSpouseContactAnswer =
  | 'direct-contact'
  | 'know-where-not-communicating'
  | 'cannot-find'
  | 'unknown-whereabouts'

export type QuizCooperationAnswer = 'yes' | 'no' | 'not-sure'

export type QuizLegalAdviceAnswer = 'yes' | 'no' | 'not-sure'

export type QuizPaymentReadinessAnswer =
  | 'ready-now'
  | 'need-payment-plan'
  | 'not-ready'

export interface QuizAnswerMap {
  state?: QuizStateCode
  children?: QuizBinaryAnswer
  parentingScreener?: QuizBinaryAnswer
  parentingDetails?: QuizParentingDetailAnswer[]
  financialScreener?: QuizBinaryAnswer
  financialDetails?: QuizFinancialDetailAnswer[]
  spouseContact?: QuizSpouseContactAnswer
  spouseCooperation?: QuizCooperationAnswer
  legalAdvice?: QuizLegalAdviceAnswer
  paymentReadiness?: QuizPaymentReadinessAnswer
}

export type QuizQuestionId = keyof QuizAnswerMap

export type QuizQuestionValue<TQuestionId extends QuizQuestionId = QuizQuestionId> =
  QuizAnswerMap[TQuestionId]

export type QuizFieldKind = 'select' | 'single-select' | 'multi-select'

export interface QuizOption<TValue extends string = string> {
  id: TValue
  label: string
  description?: string
}

export interface QuizQuestionDefinition<
  TQuestionId extends QuizQuestionId = QuizQuestionId,
  TValue extends string = string
> {
  id: TQuestionId
  kind: QuizFieldKind
  title: string
  description?: string
  placeholder?: string
  options: readonly QuizOption<TValue>[]
  explainerTitle?: string
  explainerBody?: string
  isVisible?: (answers: Readonly<QuizAnswerMap>) => boolean
}

export interface QuizPersistedSession {
  version: 2
  phase: QuizSessionPhase
  currentQuestionId: QuizQuestionId
  answers: QuizAnswerMap
  maxProgressValue?: number
  hasCompletedAttempt?: boolean
}

export type QuizOpenPolicyId = 'state-specific-result-messaging'

export interface QuizOpenPolicy {
  id: QuizOpenPolicyId
  title: string
  description: string
  relatedQuestions: readonly QuizQuestionId[]
  blocksOutcome: boolean
}

export type QuizSessionPhase = 'question' | 'result'

export type QuizOutcomeId =
  | 'solagree-fit'
  | 'payment-options-consult'

export type QuizCtaActionId = 'solagree-consult'

export type QuizInternalTag =
  | 'parenting'
  | 'financial'
  | 'both'
  | 'financial-complexity'
  | 'missing-spouse'
  | 'legal-advice-needed'
  | 'payment-plan'
  | 'spouse-resistance'
  | 'no-spouse-communication'

export interface QuizConsultMetadata {
  state?: QuizStateCode
  tags: readonly QuizInternalTag[]
  parentingTopicIds: readonly QuizParentingDetailAnswer[]
  financialTopicIds: readonly QuizFinancialDetailAnswer[]
  spouseContact?: QuizSpouseContactAnswer
  spouseCooperation?: QuizCooperationAnswer
  legalAdvice?: QuizLegalAdviceAnswer
  paymentReadiness?: QuizPaymentReadinessAnswer
  hasParentingConcerns: boolean
  hasFinancialConcerns: boolean
  hasFinancialComplexity: boolean
  hasMissingSpouse: boolean
  needsLegalAdvice: boolean
  deferredPolicyIds: readonly QuizOpenPolicyId[]
}

export interface QuizResolvedEvaluation {
  kind: 'resolved'
  outcome: QuizOutcomeId
  metadata: QuizConsultMetadata
}

export interface QuizOpenPolicyEvaluation {
  kind: 'open-policy'
  policyId: QuizOpenPolicy['id']
  metadata: QuizConsultMetadata
}

export type QuizEvaluation = QuizResolvedEvaluation | QuizOpenPolicyEvaluation

export interface QuizResultCta {
  actionId: QuizCtaActionId
  label: string
  href: string
  note?: string
  isPlaceholder?: boolean
  target?: '_self' | '_blank'
  rel?: string
  trackingId?: string
}

export interface QuizResultViewModel {
  eyebrow: string
  title: string
  body: string
  primaryCta: QuizResultCta
  resetLabel: string
}

export type QuizHostMode = 'standalone' | 'embedded'

export interface QuizHostDisplayOptions {
  showShellHeader: boolean
  showExplainer: boolean
}

export type QuizHostAnalyticsOptions = HostAnalyticsOptions

export type QuizHostBridgeOptions = HostBridgeOptions

export type QuizCtaTargetConfig = HostCtaTargetConfig

export type QuizHostRuntimeConfig = HostRuntimeConfig<
  QuizHostMode,
  QuizHostDisplayOptions,
  QuizCtaActionId
>

export type QuizHostConfigInput = HostConfigInput<
  QuizHostMode,
  QuizHostDisplayOptions,
  QuizCtaActionId
>

type QuizHostEventBase = HostEventContext<QuizHostMode>

export type QuizPublicQuestionId = Exclude<(typeof solagreeQuizQuestions)[number], { isVisible: unknown }>['id']

export interface QuizQuestionViewedEvent extends QuizHostEventBase {
  type: 'question_viewed'
  questionId: QuizPublicQuestionId
}

export interface QuizQuestionAnsweredEvent extends QuizHostEventBase {
  type: 'question_answered'
  questionId: QuizPublicQuestionId
}

export interface QuizProgressedEvent extends QuizHostEventBase {
  type: 'progressed'
  fromQuestionId: QuizPublicQuestionId
  toQuestionId: QuizPublicQuestionId | 'result'
}

export interface QuizCompletedEvent extends QuizHostEventBase {
  type: 'completed'
  outcome: QuizOutcomeId | 'open-policy'
  policyId?: QuizOpenPolicyId
}

export interface QuizCtaClickedEvent extends QuizHostEventBase {
  type: 'cta_clicked'
  actionId: QuizCtaActionId
  href: string
  ctaTrackingId?: string
  outcome: QuizOutcomeId | 'open-policy'
  policyId?: QuizOpenPolicyId
}

export interface QuizResetEvent extends QuizHostEventBase {
  type: 'reset'
}

export type QuizHostEvent =
  | QuizQuestionViewedEvent
  | QuizQuestionAnsweredEvent
  | QuizProgressedEvent
  | QuizCompletedEvent
  | QuizCtaClickedEvent
  | QuizResetEvent
