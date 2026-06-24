import { ArrowRight, CheckCircle2 } from "lucide-react";

export function MobileShell({ className = "", children }) {
  return <section className={`kk-mobile-shell ${className}`}>{children}</section>;
}

export function StatCard({ icon: Icon, label, value, detail, tone = "navy" }) {
  return (
    <article className={`kk-mobile-stat tone-${tone}`}>
      {Icon ? (
        <span className="kk-mobile-stat-icon">
          <Icon size={17} />
        </span>
      ) : null}
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
        {detail ? <small>{detail}</small> : null}
      </div>
    </article>
  );
}

export function ProgressCard({ kicker, title, description, progress, meta, actionLabel, onAction, icon: Icon }) {
  const safeProgress = Math.max(0, Math.min(100, Number(progress || 0)));

  return (
    <article className="kk-mobile-progress-card kk-mobile-card">
      <div className="kk-mobile-card-head">
        {Icon ? (
          <span className="kk-mobile-card-icon">
            <Icon size={20} />
          </span>
        ) : null}
        <div>
          {kicker ? <p className="kk-mobile-kicker">{kicker}</p> : null}
          <h2>{title}</h2>
        </div>
      </div>
      {description ? <p className="kk-mobile-card-copy">{description}</p> : null}
      <div className="kk-mobile-progress-track" aria-label={`İlerleme yüzde ${safeProgress}`}>
        <span style={{ width: `${safeProgress}%` }} />
      </div>
      <div className="kk-mobile-card-foot">
        {meta ? <span>{meta}</span> : null}
        {onAction ? (
          <button type="button" className="kk-mobile-card-action" onClick={onAction}>
            {actionLabel || "Devam"} <ArrowRight size={16} />
          </button>
        ) : null}
      </div>
    </article>
  );
}

export function LessonCard({ subject, onOpen }) {
  const Icon = subject.icon;
  return (
    <button
      type="button"
      className="kk-mobile-lesson-card"
      style={{ "--lesson-accent": subject.accent, "--lesson-soft": subject.soft }}
      onClick={() => onOpen(subject)}
    >
      <span>{Icon ? <Icon size={18} /> : subject.short}</span>
      <strong>{subject.name}</strong>
      <small>{subject.lastTopic}</small>
      <i aria-hidden="true">
        <b style={{ width: `${subject.progress}%` }} />
      </i>
      <em>%{subject.progress}</em>
    </button>
  );
}

export function TaskCard({ index, title, detail, meta, icon: Icon, done = false, onClick }) {
  return (
    <button type="button" className={`kk-mobile-task-card ${done ? "is-done" : ""}`} onClick={onClick}>
      <span className="kk-mobile-task-step">{done ? <CheckCircle2 size={17} /> : index}</span>
      <div>
        <strong>{title}</strong>
        {detail ? <p>{detail}</p> : null}
      </div>
      {meta ? (
        <small>
          {Icon ? <Icon size={14} /> : null}
          {meta}
        </small>
      ) : null}
    </button>
  );
}

export function EmptyState({ title, body, actionLabel, onAction }) {
  return (
    <article className="kk-mobile-empty kk-mobile-card">
      <h3>{title}</h3>
      {body ? <p>{body}</p> : null}
      {onAction ? (
        <button type="button" className="kk-mobile-card-action" onClick={onAction}>
          {actionLabel || "Başla"} <ArrowRight size={16} />
        </button>
      ) : null}
    </article>
  );
}
