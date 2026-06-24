import { brandConfig } from "../../config/brand";

export function Logo({ compact = false }) {
  return (
    <div className="kk-logo-lockup flex min-w-0 items-center gap-3">
      <img
        src={brandConfig.brandImage || brandConfig.appIcon}
        alt={`${brandConfig.appName} marka görseli`}
        className="kk-logo-mark shrink-0"
        width="44"
        height="44"
        loading="eager"
        decoding="async"
      />
      {compact ? (
        <div className="kk-logo-brand">{brandConfig.appName}</div>
      ) : (
        <div className="kk-logo-copy min-w-0">
          <div className="kk-logo-brand">{brandConfig.appName}</div>
          <div className="kk-logo-subtitle">{brandConfig.slogan}</div>
        </div>
      )}
    </div>
  );
}
