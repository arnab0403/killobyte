import Image from "next/image";
import * as motion from "motion/react-client";

const INTRO_ENTRANCE = {
  initial: { opacity: 0, y: 18, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
};
const INTRO_TRANSITION = { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const };
const REDUCED_MOTION_CLASSES = "motion-reduce:transform-none! motion-reduce:opacity-100! motion-reduce:filter-none!";

// Introduces the local and Drive compression options on the dark stage.
export function HeroHeadline() {
  return (
    <div className="max-w-full">
      <motion.h1
        {...INTRO_ENTRANCE}
        transition={INTRO_TRANSITION}
        className={`text-[clamp(2.25rem,7.5vw,7rem)] font-extrabold leading-[0.95] tracking-[-0.05em] text-primary-foreground lg:text-[clamp(3rem,5vw,7rem)] ${REDUCED_MOTION_CLASSES}`}
      >
        <span className="block">
          Lighter{" "}
          <Image
            src="/google-drive.png"
            alt=""
            aria-hidden="true"
            width={512}
            height={512}
            className="inline-block h-[0.75em] w-auto align-[-0.05em]"
          />{" "}
          Drive.
        </span>
        <span className="block">Get more space.</span>
      </motion.h1>
      <motion.p
        {...INTRO_ENTRANCE}
        transition={{ ...INTRO_TRANSITION, delay: 0.18 }}
        className={`mt-6 max-w-xl text-base text-[var(--border-strong)] md:text-lg ${REDUCED_MOTION_CLASSES}`}
      >
        Connect Google Drive to compress the photos you choose and save smaller copies back to Drive. Your originals stay untouched. You can also compress photos from your device without an account.
      </motion.p>
    </div>
  );
}
