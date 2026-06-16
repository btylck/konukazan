import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export function ScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    const scrollContainers = document.querySelectorAll("[data-scroll-reset], .app-stage, .chat-panel");
    scrollContainers.forEach((container) => {
      container.scrollTo?.({ top: 0, left: 0, behavior: "auto" });
      container.scrollTop = 0;
      container.scrollLeft = 0;
    });
  }, [pathname, search]);

  return null;
}
