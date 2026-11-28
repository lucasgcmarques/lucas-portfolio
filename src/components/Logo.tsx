import type { LogoArt } from "./logo-paths";

/**
 * Logo Olho Negro em SVG (paths da marca, cor = currentColor). Decorativa:
 * quem usa dá o nome acessível no link ou no título em volta.
 */
export function Logo({ art, className, viewBox }: { art: LogoArt; className?: string; viewBox?: string }) {
  return (
    <svg
      className={className}
      viewBox={viewBox ?? `0 0 ${art.width} ${art.height}`}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {art.paths.map((d) => (
        <path key={d.slice(0, 24)} d={d} />
      ))}
    </svg>
  );
}
