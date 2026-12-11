import {
  DEFAULT_HERO_IMAGE,
  DEFAULT_HERO_IMAGE_JPEG_1X,
  DEFAULT_HERO_IMAGE_JPEG_2X,
  DEFAULT_HERO_IMAGE_WEBP_1X,
  DEFAULT_HERO_IMAGE_WEBP_2X,
  LEGACY_DEFAULT_HERO_IMAGE,
} from "@/lib/site-defaults"

interface HeroPictureProps {
  image?: string | null
  alt: string
  className?: string
  imgClassName?: string
  loading?: "eager" | "lazy"
}

const REMOVED_DEFAULT_HERO_IMAGES = new Set([
  DEFAULT_HERO_IMAGE,
  DEFAULT_HERO_IMAGE_JPEG_1X,
  DEFAULT_HERO_IMAGE_JPEG_2X,
  DEFAULT_HERO_IMAGE_WEBP_1X,
  DEFAULT_HERO_IMAGE_WEBP_2X,
  LEGACY_DEFAULT_HERO_IMAGE,
])

function isCustomHeroImage(image?: string | null): image is string {
  const normalized = image?.trim()
  return Boolean(normalized && !REMOVED_DEFAULT_HERO_IMAGES.has(normalized))
}

export function HeroPicture({
  image,
  alt,
  className = "absolute inset-0",
  imgClassName = "h-full w-full object-cover",
  loading = "eager",
}: HeroPictureProps) {
  if (!isCustomHeroImage(image)) {
    return (
      <div
        aria-hidden="true"
        className={`${className} overflow-hidden bg-[linear-gradient(135deg,#041729_0%,#072540_48%,#0F4C81_100%)]`}
      >
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-sky-400/15 blur-3xl" />
        <div className="absolute -bottom-28 -left-20 h-96 w-96 rounded-full bg-blue-300/10 blur-3xl" />
      </div>
    )
  }

  return (
    <picture className={className}>
      <img
        src={image}
        alt={alt}
        className={imgClassName}
        loading={loading}
        decoding={loading === "eager" ? "sync" : "async"}
        fetchPriority={loading === "eager" ? "high" : "auto"}
      />
    </picture>
  )
}
