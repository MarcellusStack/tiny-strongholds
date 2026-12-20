const daylight = 40
export const turnsPerDay = daylight + 20
export const restOptions = [5, 10, 'sunrise'] as const
export type RestDuration = typeof restOptions[number]

export function restTurns(elapsed: number, duration: RestDuration) {
  return duration === 'sunrise' ? turnsPerDay - elapsed % turnsPerDay : duration
}

export function worldTime(elapsed: number) {
  const turn = elapsed % turnsPerDay + 1
  return {
    day: Math.floor(elapsed / turnsPerDay) + 1,
    turn,
    phase: turn <= daylight ? 'Daylight' : 'Night',
    remaining: (turn <= daylight ? daylight : turnsPerDay) - turn + 1,
  }
}
