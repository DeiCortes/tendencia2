import type { Banner } from "@/lib/types";

/**
 * Banner publicitario. Usa <img> con w-full/h-auto para respetar siempre la proporción
 * original, sea cual sea el tamaño que suba el editor.
 */
export default function BannerSlot({
  banner,
  className = "",
  imgClassName = "",
  priority = false,
}: {
  banner: Banner | undefined;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}) {
  if (!banner || !banner.is_active || !banner.image_url) return null;

  const image = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={banner.image_url}
      alt={banner.label || "Publicidad"}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      className={`block h-auto w-full ${imgClassName}`}
    />
  );

  return (
    <aside aria-label="Publicidad" className={className}>
      {banner.target_url ? (
        <a
          href={banner.target_url}
          {...(banner.open_in_new_tab ? { target: "_blank", rel: "noopener noreferrer sponsored" } : { rel: "sponsored" })}
          className="block"
        >
          {image}
        </a>
      ) : (
        image
      )}
    </aside>
  );
}
