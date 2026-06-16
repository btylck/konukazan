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

  useEffect(() => {
    let timeoutId = 0;
    let frameId = 0;

    const markScrolling = () => {
      if (!frameId) {
        frameId = window.requestAnimationFrame(() => {
          document.body.classList.add("kk-is-scrolling");
          frameId = 0;
        });
      }
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        document.body.classList.remove("kk-is-scrolling");
      }, 140);
    };

    const options = { passive: true, capture: true };
    window.addEventListener("scroll", markScrolling, options);
    window.addEventListener("wheel", markScrolling, options);
    window.addEventListener("touchmove", markScrolling, options);

    return () => {
      window.clearTimeout(timeoutId);
      if (frameId) window.cancelAnimationFrame(frameId);
      document.body.classList.remove("kk-is-scrolling");
      window.removeEventListener("scroll", markScrolling, options);
      window.removeEventListener("wheel", markScrolling, options);
      window.removeEventListener("touchmove", markScrolling, options);
    };
  }, []);

  return null;
}
