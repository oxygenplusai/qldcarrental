export function rankCarsByPaidBookings<T extends { id: string }>(
  cars: readonly T[],
  paidBookings: readonly { carId: string; bookingCount: number }[]
): T[] {
  const carsById = new Map(cars.map((car) => [car.id, car]))
  const rankedCars: T[] = []

  for (const booking of [...paidBookings].sort(
    (first, second) =>
      second.bookingCount - first.bookingCount || first.carId.localeCompare(second.carId)
  )) {
    const car = carsById.get(booking.carId)

    if (car && booking.bookingCount > 0) {
      rankedCars.push(car)
    }
  }

  return rankedCars
}
