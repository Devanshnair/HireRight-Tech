"use client";

import { useId } from "react";

export type BrandLogoVariant = "light" | "dark";

export function LogoMark({
  className = "h-9 w-auto",
  variant = "light",
}: {
  className?: string;
  variant?: BrandLogoVariant;
}) {
  const uid = useId().replace(/:/g, "");
  const maskId = `bubble-cutouts-${uid}`;
  const iconFill = variant === "light" ? "#14161c" : "#ffffff";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 236 180"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <mask
          id={maskId}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="236"
          height="176"
        >
          <rect width="236" height="176" fill="#ffffff" />
          <rect x="44" y="60" width="20" height="30" rx="10" fill="#000000" />
          <rect x="78" y="38" width="20" height="74" rx="10" fill="#000000" />
          <rect x="112" y="19" width="20" height="112" rx="10" fill="#000000" />
          <path
            d="M148 84 L161 99 L194 52"
            fill="none"
            stroke="#000000"
            strokeWidth="23"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <rect x="6" y="4" width="224" height="142" rx="71" fill={iconFill} />
        <path
          d="M38 124 L20 168 C18 173 24 177 29 174 L80 142 Z"
          fill={iconFill}
        />
      </g>
    </svg>
  );
}

export function BrandLogo({
  variant = "light",
  showText = true,
  className = "h-10 w-auto",
}: {
  variant?: BrandLogoVariant;
  showText?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const maskId = `bubble-cutouts-${uid}`;

  if (!showText) {
    return <LogoMark variant={variant} className={className} />;
  }

  const iconFill = variant === "light" ? "#14161c" : "#ffffff";
  const mainFill = variant === "light" ? "#14161c" : "#ffffff";
  const techFill = variant === "light" ? "#3f6cc0" : "#7ea3e4";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 672 220"
      className={className}
      role="img"
      aria-label="HireRight Tech logo"
    >
      <defs>
        <mask
          id={maskId}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="236"
          height="176"
        >
          <rect width="236" height="176" fill="#ffffff" />
          <rect x="44" y="60" width="20" height="30" rx="10" fill="#000000" />
          <rect x="78" y="38" width="20" height="74" rx="10" fill="#000000" />
          <rect x="112" y="19" width="20" height="112" rx="10" fill="#000000" />
          <path
            d="M148 84 L161 99 L194 52"
            fill="none"
            stroke="#000000"
            strokeWidth="23"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
      </defs>

      <g transform="translate(26, 22)">
        <g mask={`url(#${maskId})`}>
          <rect x="6" y="4" width="224" height="142" rx="71" fill={iconFill} />
          <path
            d="M38 124 L20 168 C18 173 24 177 29 174 L80 142 Z"
            fill={iconFill}
          />
        </g>
      </g>

      <text
        x="288"
        y="102"
        fill={mainFill}
        fontFamily="var(--font-geist), Inter, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
        fontSize="64"
        fontWeight="800"
        letterSpacing="-1.5"
      >
        HireRight
      </text>
      <text
        x="288"
        y="172"
        fill={techFill}
        fontFamily="var(--font-geist), Inter, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
        fontSize="64"
        fontWeight="800"
        letterSpacing="-1"
      >
        Tech
      </text>
    </svg>
  );
}
