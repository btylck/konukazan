import { brandConfig } from "../../config/brand";

export function Logo({ compact = false }) {
  return (
    <div className="kk-logo-lockup flex min-w-0 items-center">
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
