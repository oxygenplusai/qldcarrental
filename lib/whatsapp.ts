const QLD_CAR_HIRE_WHATSAPP_NUMBER = "61487223344"
const DEFAULT_SITE_ORIGIN = "https://qldcarhire.com.au"

function resolvePublicUrl(pathOrUrl: string) {
  const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_ORIGIN

  try {
    return new URL(pathOrUrl, siteOrigin).toString()
  } catch {
    return new URL("/", DEFAULT_SITE_ORIGIN).toString()
  }
}

export function buildCarWhatsAppHref(input: { carName: string; detailHref: string }) {
  const carUrl = resolvePublicUrl(input.detailHref)
  const message = `Hi, I would like to enquire about the following car rental: ${input.carName} - ${carUrl}`

  return `https://wa.me/${QLD_CAR_HIRE_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}
