import { cn } from "@/lib/utils";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-9 w-9",
  md: "h-12 w-12",
  lg: "h-16 w-16",
};

export function BrandLogo({ size = "sm", className }: BrandLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[6px] bg-white p-0.5 ring-1 ring-white/15",
        SIZE_CLASSES[size],
        className
      )}
    >
      <img
        src="/interpool-logo.jpg"
        alt="Logo INTERPOOL"
        className="h-full w-full object-contain"
      />
    </span>
  );
}
