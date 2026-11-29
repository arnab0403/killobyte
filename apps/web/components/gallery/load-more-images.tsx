import { LoaderCircle } from "lucide-react";
import { AnimatedButton } from "@/components/motion/animated-action";

type LoadMoreImagesProps = {
  isLoading: boolean;
  errorMessage: string | null;
  onLoadMore: () => void;
};

// Button under the gallery that fetches the next batch of images, with any failure explained.
export function LoadMoreImages({ isLoading, errorMessage, onLoadMore }: LoadMoreImagesProps) {
  return (
    <div className="flex flex-col items-center gap-2">
      <AnimatedButton variant="secondary" onClick={onLoadMore} disabled={isLoading} aria-busy={isLoading}>
        {isLoading && <LoaderCircle className="size-4 motion-safe:animate-spin" />}
        {isLoading ? "Loading..." : "Load more images"}
      </AnimatedButton>
      {errorMessage && <p role="alert" className="text-sm">{errorMessage}</p>}
    </div>
  );
}
