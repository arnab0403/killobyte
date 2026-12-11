import Image from "next/image";

// Shows the Killobyte logo from public/assets at rail size; the surrounding link or heading supplies the accessible name.
export function BrandMark() {
  return (
    <Image src="/assets/logo.png" alt="" width={32} height={32} className="size-8 rounded-md" />
  );
}
