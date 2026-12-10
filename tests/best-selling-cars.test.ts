import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { rankCarsByPaidBookings } from "../lib/car-sales"

describe("best-selling cars", () => {
  it("ranks listed cars by paid booking count and resolves ties consistently", () => {
    const cars = [{ id: "car-c" }, { id: "car-a" }, { id: "car-b" }]
    const paidBookings = [
      { carId: "car-b", bookingCount: 4 },
      { carId: "car-c", bookingCount: 8 },
      { carId: "car-a", bookingCount: 8 },
    ]

    assert.deepEqual(rankCarsByPaidBookings(cars, paidBookings), [
      { id: "car-a" },
      { id: "car-c" },
      { id: "car-b" },
    ])
  })

  it("excludes cars without paid bookings and cars that are no longer listed", () => {
    const cars = [{ id: "listed-seller" }, { id: "listed-no-sales" }]
    const paidBookings = [
      { carId: "delisted-seller", bookingCount: 12 },
      { carId: "listed-seller", bookingCount: 3 },
      { carId: "listed-no-sales", bookingCount: 0 },
    ]

    assert.deepEqual(rankCarsByPaidBookings(cars, paidBookings), [{ id: "listed-seller" }])
  })
})
