"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import SmartLink from "@/components/SmartLink";
import type { WorkPrototype } from "@/lib/content";
import { workImageSize } from "@/lib/work-images";

type CaseStudyPrototypeProps = {
  prototype: WorkPrototype;
};

export default function CaseStudyPrototype({
  prototype,
}: CaseStudyPrototypeProps) {
  const [playing, setPlaying] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const shellRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const poster = prototype.poster;
  const posterSize = poster ? workImageSize(poster) : null;
  const heading = prototype.title ?? "Try the prototype";

  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;

    const updateScale = () => {
      const width = shell.clientWidth;
      shell.style.setProperty("--phone-scale", String(width / 390));
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(shell);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="case-prototype" aria-labelledby={titleId}>
      <h2 id={titleId}>{heading}</h2>
      {prototype.note ? <p className="case-prototype-note">{prototype.note}</p> : null}

      <div className="case-prototype-stage">
        <div className="case-phone-shell" ref={shellRef}>
          <div className="case-phone">
            {playing ? (
              <iframe
                key={reloadKey}
                className="case-phone-iframe"
                src={prototype.src}
                title="TumBoh interactive prototype"
                loading="lazy"
                sandbox="allow-scripts allow-same-origin"
                allow="autoplay"
              />
            ) : (
              <button
                type="button"
                className="case-phone-play"
                onClick={() => setPlaying(true)}
                aria-label="Play the TumBoh prototype"
              >
                {poster && posterSize ? (
                  <Image
                    src={poster}
                    alt=""
                    width={posterSize.width}
                    height={posterSize.height}
                    sizes="390px"
                    className="case-phone-poster"
                    priority={false}
                  />
                ) : (
                  <span
                    className="case-phone-poster-fallback"
                    aria-hidden="true"
                  />
                )}
                <span className="case-phone-play-btn">Play the prototype</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="case-prototype-actions">
        <SmartLink href={prototype.src} openInNewTab>
          Open full screen ↗
        </SmartLink>
        <button
          type="button"
          className="case-prototype-restart"
          onClick={() => {
            setPlaying(true);
            setReloadKey((key) => key + 1);
          }}
          disabled={!playing}
        >
          Restart demo
        </button>
      </div>

      <p className="case-prototype-disclaimer">
        Prototype only. The real app is being built in Expo and React Native.
      </p>
    </section>
  );
}
