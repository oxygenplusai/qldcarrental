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

function usesDefaultHeroVariants(image: string) {
  return image === DEFAULT_HERO_IMAGE || image === LEGACY_DEFAULT_HERO_IMAGE
}

export function HeroPicture({
  image,
  alt,
  className = "absolute inset-0",
  imgClassName = "h-full w-full object-cover",
  loading = "eager",
}: HeroPictureProps) {
  const src = image || DEFAULT_HERO_IMAGE
  const useDefaultVariants = usesDefaultHeroVariants(src)

  return (
    <picture className={className}>
      {useDefaultVariants ? (
        <>
          <source
            type="image/webp"
            srcSet={`${DEFAULT_HERO_IMAGE_WEBP_1X} 1x, ${DEFAULT_HERO_IMAGE_WEBP_2X} 2x`}
          />
          <source
            type="image/jpeg"
            srcSet={`${DEFAULT_HERO_IMAGE_JPEG_1X} 1x, ${DEFAULT_HERO_IMAGE_JPEG_2X} 2x`}
          />
        </>
      ) : null}
      <img
        src={useDefaultVariants ? DEFAULT_HERO_IMAGE_JPEG_1X : src}
        alt={alt}
        className={imgClassName}
        loading={loading}
        decoding={loading === "eager" ? "sync" : "async"}
        fetchPriority={loading === "eager" ? "high" : "auto"}
      />
    </picture>
  )
}
