import { Logo } from "./Logo";

/** Total length of the intro, used to hold the hero entrance until the curtain lifts. */
export const PRELOADER_MS = 1700;

export function Preloader() {
  return (
    <div className="preloader" aria-hidden="true">
      <div className="flex flex-col items-center gap-6">
        <div className="preloader-logo">
          <Logo className="h-24 sm:h-28" eager />
        </div>
        <div className="h-px w-40 bg-copper/20">
          <div className="preloader-line h-full w-full bg-copper" />
        </div>
      </div>
    </div>
  );
}
