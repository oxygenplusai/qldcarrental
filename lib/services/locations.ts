import { Prisma } from "@prisma/client"
import { ApiError } from "@/lib/api"
import { prisma } from "@/lib/prisma"
import { sanitizePlainText } from "@/lib/sanitize"
import { slugify } from "@/lib/slug"
import type { LocationCityData, LocationStateData } from "@/lib/types"

const locationStateInclude = {
  cities: {
    orderBy: [{ name: "asc" }],
  },
} satisfies Prisma.LocationStateInclude

type LocationStateRecord = Prisma.LocationStateGetPayload<{
  include: typeof locationStateInclude
}>

function mapLocationState(state: LocationStateRecord): LocationStateData {
  return {
    id: state.id,
    name: sanitizePlainText(state.name),
    slug: state.slug,
    cities: state.cities.map<LocationCityData>((city) => ({
      id: city.id,
      stateId: city.stateId,
      name: sanitizePlainText(city.name),
      slug: city.slug,
    })),
  }
}

export async function getLocationStates(): Promise<LocationStateData[]> {
  const states = await prisma.locationState.findMany({
    include: locationStateInclude,
    orderBy: [{ name: "asc" }],
  })

  return states.map(mapLocationState)
}

export async function getLocationStateById(stateId: string): Promise<LocationStateData | null> {
  const state = await prisma.locationState.findUnique({
    where: {
      id: stateId,
    },
    include: locationStateInclude,
  })

  return state ? mapLocationState(state) : null
}

export async function getLocationStateBySlug(stateSlug: string): Promise<LocationStateData | null> {
  const state = await prisma.locationState.findUnique({
    where: {
      slug: stateSlug,
    },
    include: locationStateInclude,
  })

  return state ? mapLocationState(state) : null
}

export async function getLocationCityBySlugs(stateSlug: string, citySlug: string) {
  const city = await prisma.locationCity.findFirst({
    where: {
      slug: citySlug,
      state: {
        slug: stateSlug,
      },
    },
    select: {
      id: true,
      name: true,
      slug: true,
      state: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  })

  if (!city) {
    return null
  }

  return {
    id: city.id,
    name: sanitizePlainText(city.name),
    slug: city.slug,
    state: {
      id: city.state.id,
      name: sanitizePlainText(city.state.name),
      slug: city.state.slug,
    },
  }
}

export async function resolveCarLocation(stateId: string, cityId: string) {
  const city = await prisma.locationCity.findUnique({
    where: {
      id: cityId,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      stateId: true,
      state: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  })

  if (!city || city.stateId !== stateId) {
    throw new ApiError("Choose a valid state and city combination before saving this car.", 400)
  }

  return {
    cityId: city.id,
    cityName: city.name,
    citySlug: city.slug,
    stateId: city.state.id,
    stateName: city.state.name,
    stateSlug: city.state.slug,
  }
}

export async function getCanonicalLocationPathByCityId(cityId: string) {
  const city = await prisma.locationCity.findUnique({
    where: {
      id: cityId,
    },
    select: {
      slug: true,
      state: {
        select: {
          slug: true,
        },
      },
    },
  })

  if (!city) {
    return null
  }

  return {
    stateSlug: city.state.slug,
    citySlug: city.slug,
  }
}

export async function createLocationStateRecord(name: string) {
  try {
    return await prisma.locationState.create({
      data: {
        name,
        slug: slugify(name),
      },
      select: {
        id: true,
        name: true,
        slug: true,
      },
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ApiError("This state already exists.", 409)
    }

    throw error
  }
}

export async function createLocationCityRecord(stateId: string, name: string) {
  const state = await prisma.locationState.findUnique({
    where: {
      id: stateId,
    },
    select: {
      id: true,
    },
  })

  if (!state) {
    throw new ApiError("State not found.", 404)
  }

  try {
    return await prisma.locationCity.create({
      data: {
        stateId,
        name,
        slug: slugify(name),
      },
      select: {
        id: true,
        stateId: true,
        name: true,
        slug: true,
      },
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ApiError("This city already exists in the selected state.", 409)
    }

    throw error
  }
}

export async function deleteLocationStateRecord(stateId: string) {
  const state = await prisma.locationState.findUnique({
    where: {
      id: stateId,
    },
    select: {
      id: true,
      _count: {
        select: {
          cities: true,
        },
      },
    },
  })

  if (!state) {
    throw new ApiError("State not found.", 404)
  }

  if (state._count.cities > 0) {
    throw new ApiError("Delete the cities in this state before deleting the state itself.", 409)
  }

  await prisma.locationState.delete({
    where: {
      id: stateId,
    },
  })
}

export async function deleteLocationCityRecord(cityId: string) {
  const city = await prisma.locationCity.findUnique({
    where: {
      id: cityId,
    },
    select: {
      id: true,
      _count: {
        select: {
          cars: true,
        },
      },
    },
  })

  if (!city) {
    throw new ApiError("City not found.", 404)
  }

  if (city._count.cars > 0) {
    throw new ApiError("This city is assigned to existing cars. Reassign those cars before deleting it.", 409)
  }

  await prisma.locationCity.delete({
    where: {
      id: cityId,
    },
  })
}
