"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

type Side = "top" | "right" | "bottom";
type Align = "start" | "end";

const GAP = 8;
const PAD = 8;

export function AgentHoverCard({
  trigger,
  children,
  side = "top",
  align,
  className,
}: {
  trigger: ReactNode;
  children: ReactNode;
  side?: Side;
  align?: Align;
  className?: string;
}) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    const cardEl = cardRef.current;
    if (!triggerEl || !cardEl) return;

    const triggerRect = triggerEl.getBoundingClientRect();
    const cardRect = cardEl.getBoundingClientRect();
    const resolvedAlign = align ?? (side === "top" ? "end" : "start");
    let top = 0;
    let left = 0;

    switch (side) {
      case "right":
        left = triggerRect.right + GAP;
        top = triggerRect.top + triggerRect.height / 2 - cardRect.height / 2;
        if (left + cardRect.width > window.innerWidth - PAD) {
          left = triggerRect.left - GAP - cardRect.width;
        }
        break;
      case "bottom":
        left =
          resolvedAlign === "end"
            ? triggerRect.right - cardRect.width
            : triggerRect.left;
        top = triggerRect.bottom + GAP;
        break;
      case "top":
        left =
          resolvedAlign === "end"
            ? triggerRect.right - cardRect.width
            : triggerRect.left;
        top = triggerRect.top - GAP - cardRect.height;
        break;
      default: {
        const exhaustive: never = side;
        return exhaustive;
      }
    }

    left = Math.min(
      Math.max(PAD, left),
      window.innerWidth - cardRect.width - PAD,
    );
    top = Math.min(
      Math.max(PAD, top),
      window.innerHeight - cardRect.height - PAD,
    );
    setCoords({ top, left });
  }, [align, side]);

  useLayoutEffect(() => {
    if (!open) {
      setReady(false);
      return;
    }
    updatePosition();
    setReady(true);
  }, [open, updatePosition, children]);

  useEffect(() => {
    if (!open) return;
    const onWindowChange = () => updatePosition();
    window.addEventListener("resize", onWindowChange);
    window.addEventListener("scroll", onWindowChange, true);
    return () => {
      window.removeEventListener("resize", onWindowChange);
      window.removeEventListener("scroll", onWindowChange, true);
    };
  }, [open, updatePosition]);

  return (
    <>
      <div
        ref={triggerRef}
        className="relative inline-flex"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        {trigger}
      </div>
      {open
        ? createPortal(
            <div
              ref={cardRef}
              data-side={side}
              className={`agent-hover-card-portal ${className ?? ""}`}
              style={{
                top: coords.top,
                left: coords.left,
                visibility: ready ? "visible" : "hidden",
              }}
            >
              {children}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
