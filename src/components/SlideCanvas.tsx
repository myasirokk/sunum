"use client";
import { useState, useId } from "react";
import type { Slide } from "@/types/slide";

function Landscape() {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1600 900"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id={id + "sky"} x2="0" y2="1">
          <stop stopColor="#164b60" />
          <stop offset=".55" stopColor="#f7b37d" />
          <stop offset="1" stopColor="#e67448" />
        </linearGradient>
        <radialGradient id={id + "glow"}>
          <stop stopColor="#ffdb91" stopOpacity=".95" />
          <stop offset="1" stopColor="#fd865b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill={"url(#" + id + "sky)"} />
      <circle cx="1190" cy="394" r="505" fill={"url(#" + id + "glow)"} />
      <circle cx="1190" cy="394" r="133" fill="#fff1c4" />
      <path
        fill="#ae655a"
        d="M0 590 L810 460 873 482 980 427 1090 493 1160 476 1250 510 1440 403 1600 462 V900H0Z"
      />
      <path
        fill="#71485a"
        d="M0 550L660 450 840 512 912 505 1090 570 1220 522 1280 536 1520 415 1600 392V900H0Z"
      />
      <path
        fill="#343955"
        d="M0 360L590 445 750 537 840 550 1050 638 1160 614 1320 585 1420 533 1510 508 1600 445V900H0Z"
      />
      <path
        fill="#142b42"
        d="M0 485L640 533 775 610 860 612 930 660 1180 742 1260 715 1380 696 1600 566V900H0Z"
      />
      <path
        fill="#071d2c"
        d="M0 630L580 620 904 733 970 741 1120 810 1260 785 1600 690V900H0Z"
      />
    </svg>
  );
}
export default function SlideCanvas({
  slide,
  index,
}: {
  slide: Slide;
  index: number;
}) {
  const [broken, setBroken] = useState("");
  const [brokenLogo, setBrokenLogo] = useState("");
  const { imageUrl, logoUrl, title, bullets } = slide;
  const animation = slide.overlay ?? slide.animation;
  const length = bullets.join("").length;
  return (
    <article
      className="stage relative aspect-video w-full overflow-hidden rounded-xl text-white shadow-xl"
      aria-label={title}
    >
      <Landscape />
      {imageUrl && broken !== imageUrl && (
        <img
          className="absolute inset-0 size-full object-cover"
          alt=""
          src={imageUrl}
          referrerPolicy="no-referrer"
          onError={() => setBroken(imageUrl)}
        />
      )}
      {animation === "clouds" && (
        <div className="clouds" aria-hidden>
          <i />
          <i />
          <i />
        </div>
      )}
      <div
        className={
          slide.theme === "plum"
            ? "absolute inset-0 bg-linear-to-r from-[#220e33] via-[#320f3ddb] to-transparent"
            : "absolute inset-0 bg-linear-to-r from-[#041623] via-[#091b2ed9] to-transparent"
        }
      />
      {animation === "snow" && (
        <div aria-hidden className="absolute inset-0">
          {Array.from({ length: 85 }, (_, i) => (
            <i
              className="flake"
              key={i}
              style={{
                left: ((i * 37) % 101) + "%",
                width: 0.14 + (i % 4) * 0.09 + "cqw",
                animationDuration: 5 + (i % 7) + "s",
                animationDelay: -(i * 1.27) + "s",
              }}
            />
          ))}
        </div>
      )}
      {logoUrl && brokenLogo !== logoUrl && (
        <img
          alt="Logo"
          onError={() => setBrokenLogo(logoUrl)}
          src={logoUrl}
          referrerPolicy="no-referrer"
          className="absolute right-[5%] top-[7%] h-[10%] max-w-[20%] object-contain"
        />
      )}
      <div
        className={
          "absolute inset-y-[6%] left-[7%] flex w-[67%] flex-col wrap-anywhere " +
          (slide.layout === "bottom" ? "justify-end " : "justify-center ") +
          (animation === "fade" ? "fade" : "")
        }
      >
        <span
          data-accent=""
          className="mb-[2cqw] h-[.4cqw] w-[5cqw] bg-orange-300"
        />
        <h1
          style={{
            fontSize:
              (title.length > 48 ? 3.6 : title.length > 26 ? 4.7 : 6) + "cqw",
          }}
          className="font-semibold tracking-tight leading-[1.07]"
        >
          {title}
        </h1>
        <ul
          style={{
            fontSize: (length > 300 ? 1.38 : length > 160 ? 1.68 : 2) + "cqw",
          }}
          className="mt-[2.2cqw] space-y-[.72cqw] leading-tight text-slate-100"
        >
          {bullets.map((b, i) => (
            <li key={i} className="flex gap-[1cqw]">
              <span className="text-orange-300">•</span>
              {b}
            </li>
          ))}
        </ul>
      </div>
      {slide.credit && (
        <a
          className="source-link absolute bottom-[1.5%] left-[7%] max-w-[80%] truncate text-[1.05cqw] text-white/85"
          href={slide.credit.url}
          target="_blank"
          rel="noreferrer"
        >
          {slide.credit.label} ↗
        </a>
      )}
      <small className="absolute bottom-[5%] right-[5%] text-[1.4cqw]">
        {String(index + 1).padStart(2, "0")}
      </small>
    </article>
  );
}
