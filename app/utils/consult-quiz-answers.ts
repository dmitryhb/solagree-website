import { solagreeQuizQuestionMap } from '~/data/quiz-schema'
import type {
  QuizQuestionId,
  QuizQuestionValue
} from '~/types/quiz'
import type { ConsultRequestQuizAnswer } from '#shared/types/consult-request'
import {
  getVisibleQuizQuestionIds,
  parseQuizSessionSnapshot
} from '~/utils/quiz-navigation'

const getAnswerLabels = (questionId: QuizQuestionId, value: QuizQuestionValue | undefined): string[] => {
  const question = solagreeQuizQuestionMap[questionId]
  const values = Array.isArray(value) ? value : value ? [value] : []

  return values.flatMap(answerValue => {
    const label = question.options.find(option => option.id === answerValue)?.label
    return label ? [label] : []
  })
}

/**
 * Builds the consult request answer list from a supported, schema-valid quiz session.
 */
export const getConsultQuizAnswersFromSnapshot = (value: unknown, requireCompleted = false): ConsultRequestQuizAnswer[] => {
  const snapshot = parseQuizSessionSnapshot(value)
  if (!snapshot) return []

  const { answers } = snapshot
  const visible = getVisibleQuizQuestionIds(answers)
  if (requireCompleted && (snapshot.phase !== 'result' || visible.some(id => !answers[id]))) return []

  return visible.flatMap((questionId) => {
    const answerValue = answers[questionId]
    const answerLabels = getAnswerLabels(questionId, answerValue)

    if (!answerValue || answerLabels.length === 0) {
      return []
    }

    const question = solagreeQuizQuestionMap[questionId]

    return [{
      questionId,
      question: question.title,
      value: Array.isArray(answerValue) ? [...answerValue] : answerValue,
      answerLabels
    }]
  })
}

/** Capture only a fully answered visible branch from the current live session. */
export const getCompletedConsultQuizAnswers = (answers: unknown): ConsultRequestQuizAnswer[] =>
  getConsultQuizAnswersFromSnapshot({ version: 2, phase: 'result', answers }, true)
