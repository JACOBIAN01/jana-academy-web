import React, { useRef, useEffect, useState } from "react";

/**
 * A custom React hook that manages high-performance continuous marquee scrolling
 * with native support for hover-to-pause, desktop mouse-drag, and mobile touch-swipe.
 * 
 * @param speed Scroll rate in pixels per frame.
 * @param active Checks whether the marquee loop is active or loading has completed.
 */
export function useMarqueeScroll(speed: number = 0.8, active: boolean = true) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeftState, setScrollLeftState] = useState(0);

  // Set up high performance animation frame loop
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !active) return;

    let animationFrameId: number;

    const updateScroll = () => {
      // Only scroll if the user is not actively interacting/hovering/dragging
      if (!isPaused && !isMouseDown) {
        // Because cards are duplicated 3 times, one full list width is 1/3 of the total scroll width
        const singleCopyWidth = container.scrollWidth / 3;
        container.scrollLeft += speed;

        // If we reach the end of the first copy, seamlessly jump back to 0.
        // This is completely invisible to the user since the duplicates are identical!
        if (container.scrollLeft >= singleCopyWidth) {
          container.scrollLeft -= singleCopyWidth;
        }
      }
      animationFrameId = requestAnimationFrame(updateScroll);
    };

    animationFrameId = requestAnimationFrame(updateScroll);

    return () => cancelAnimationFrame(animationFrameId);
  }, [isPaused, isMouseDown, speed, active]);

  // --- Desktop Mouse Click & Drag Event Handlers ---
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsMouseDown(true);
    setStartX(e.pageX - (containerRef.current?.offsetLeft || 0));
    setScrollLeftState(containerRef.current?.scrollLeft || 0);
  };

  const handleMouseUp = () => {
    setIsMouseDown(false);
  };

  const handleMouseLeave = () => {
    setIsMouseDown(false);
    setIsPaused(false);
  };

  const handleMouseEnter = () => {
    setIsPaused(true);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isMouseDown) return;
    e.preventDefault();
    const x = e.pageX - (containerRef.current?.offsetLeft || 0);
    // Multiply by 1.5 to make dragging feel responsive and quick
    const walk = (x - startX) * 1.5;
    if (containerRef.current) {
      containerRef.current.scrollLeft = scrollLeftState - walk;
    }
  };

  // --- Mobile Touch Event Handlers ---
  const handleTouchStart = () => {
    setIsPaused(true);
  };

  const handleTouchEnd = () => {
    setIsPaused(false);
  };

  return {
    containerRef,
    isPaused,
    setIsPaused,
    isMouseDown,
    setIsMouseDown,
    bindEvents: {
      onMouseDown: handleMouseDown,
      onMouseUp: handleMouseUp,
      onMouseLeave: handleMouseLeave,
      onMouseEnter: handleMouseEnter,
      onMouseMove: handleMouseMove,
      onTouchStart: handleTouchStart,
      onTouchEnd: handleTouchEnd,
    },
  };
}
