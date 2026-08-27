export type FocusMode = 'illustrative' | 'adaptive'
export type EyeKey = 'right' | 'left'

export interface VisionCalculationInput {
  sphere: number
  corrected: boolean
  distanceCm: number
  focusMode: FocusMode
  age: number
  pupilMm: number
}

export interface VisionCalculation {
  residualDiopters: number
  blurPx: number
  accommodationDemand: number
  accommodationEffort: number
}

export interface BinocularCalculationInput {
  rightSphere: number
  leftSphere: number
  corrected: boolean
  distanceCm: number
  focusMode: FocusMode
  age: number
  pupilMm: number
}

export interface BinocularCalculation {
  rightResidualDiopters: number
  leftResidualDiopters: number
  rightBlurPx: number
  leftBlurPx: number
  combinedBlurPx: number
  dominantEye: EyeKey
  fusionQuality: number
  sharedAccommodation: number
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max)

function estimatedAccommodationCapacity(age: number) {
  return clamp(18 - Math.max(age - 6, 0) * 0.22, 7, 18)
}

function blurFromDefocus(residualDiopters: number, pupilMm: number, distanceCm: number) {
  const distanceFactor = clamp(60 / Math.max(distanceCm, 30), 0.7, 1.65)
  // CSS blur is not measured in diopters. This conservative multiplier keeps
  // large prescriptions visibly soft without turning the preview into a blank field.
  return clamp(residualDiopters * pupilMm * 0.7 * distanceFactor, 0, 36)
}

/**
 * A deliberately simple estimate for an educational visualisation.
 * It is not intended to reproduce a clinical refraction or visual acuity test.
 */
export function calculateVision({
  sphere,
  corrected,
  distanceCm,
  focusMode,
  age,
  pupilMm,
}: VisionCalculationInput): VisionCalculation {
  const correction = corrected ? sphere : 0
  const refractiveError = sphere - correction
  const defocus = Math.abs(refractiveError)
  const targetDemand = Math.max(0, 100 / Math.max(distanceCm, 1))
  const accommodationDemand = defocus + targetDemand
  const estimatedCapacity = estimatedAccommodationCapacity(age)

  let residualDiopters = defocus
  let accommodationEffort = 0

  if (focusMode === 'adaptive') {
    const accommodationUsed = Math.min(accommodationDemand, estimatedCapacity)
    residualDiopters = Math.max(0, accommodationDemand - accommodationUsed)
    accommodationEffort = accommodationDemand
      ? (accommodationUsed / accommodationDemand) * 100
      : 0
  }

  return {
    residualDiopters,
    blurPx: blurFromDefocus(residualDiopters, pupilMm, distanceCm),
    accommodationDemand,
    accommodationEffort,
  }
}

/**
 * Estimates the binocular view using one shared accommodation response.
 * A normal screen cannot reproduce true binocular fusion, so this result is
 * presented as an approximation that favours the clearer eye.
 */
export function calculateBinocularVision({
  rightSphere,
  leftSphere,
  corrected,
  distanceCm,
  focusMode,
  age,
  pupilMm,
}: BinocularCalculationInput): BinocularCalculation {
  const rightCorrection = corrected ? rightSphere : 0
  const leftCorrection = corrected ? leftSphere : 0
  const rightError = rightSphere - rightCorrection
  const leftError = leftSphere - leftCorrection
  const targetDemand = Math.max(0, 100 / Math.max(distanceCm, 1))
  const capacity = estimatedAccommodationCapacity(age)

  let rightResidualDiopters = Math.abs(rightError)
  let leftResidualDiopters = Math.abs(leftError)
  let sharedAccommodation = 0

  if (focusMode === 'adaptive') {
    const rightDemand = Math.max(0, rightError + targetDemand)
    const leftDemand = Math.max(0, leftError + targetDemand)

    // Accommodation is shared by the two eyes. The clearer/less demanding eye
    // is used as the preferred focus, leaving the other eye with the mismatch.
    sharedAccommodation = Math.min(Math.min(rightDemand, leftDemand), capacity)
    rightResidualDiopters = Math.abs(rightDemand - sharedAccommodation)
    leftResidualDiopters = Math.abs(leftDemand - sharedAccommodation)
  }

  const rightBlurPx = blurFromDefocus(rightResidualDiopters, pupilMm, distanceCm)
  const leftBlurPx = blurFromDefocus(leftResidualDiopters, pupilMm, distanceCm)
  const blurGap = Math.abs(rightBlurPx - leftBlurPx)
  const dominantEye: EyeKey = rightBlurPx <= leftBlurPx ? 'right' : 'left'
  const fusionQuality = clamp(96 - blurGap * 2.2, 22, 96)
  const clearerBlur = Math.min(rightBlurPx, leftBlurPx)
  const fusionPenalty = blurGap * ((100 - fusionQuality) / 100) * 0.12

  return {
    rightResidualDiopters,
    leftResidualDiopters,
    rightBlurPx,
    leftBlurPx,
    combinedBlurPx: clamp(clearerBlur + fusionPenalty, 0, 52),
    dominantEye,
    fusionQuality,
    sharedAccommodation,
  }
}

export function formatDiopters(value: number) {
  const normalisedValue = Math.abs(value) < 0.005 ? 0 : value
  return `${normalisedValue >= 0 ? '+' : ''}${normalisedValue.toFixed(2)}`
}

export function formatDistance(distanceCm: number) {
  if (distanceCm >= 100) {
    const meters = distanceCm / 100
    return `${meters.toFixed(meters % 1 === 0 ? 0 : 1)} m`
  }

  return `${distanceCm} cm`
}

export function getBlurLabel(blurPx: number) {
  if (blurPx < 1) return 'Jelas'
  if (blurPx < 10) return 'Sedikit kabur'
  if (blurPx < 27) return 'Kabur'
  return 'Sangat kabur'
}
