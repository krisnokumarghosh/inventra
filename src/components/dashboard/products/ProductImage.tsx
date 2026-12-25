import Image from "next/image";
import { Package } from "lucide-react";

/** Square product photo, or a box icon when there is none. Set the size with `className`. */
export default function ProductImage({ src, alt = "", sizes, className }: { src: string | null; alt?: string; sizes: string; className: string }) {
  return (
    <span className={`relative grid shrink-0 place-items-center overflow-hidden bg-green-50 text-green ${className}`}>
      {src ? <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" /> : <Package aria-hidden="true" className="size-1/3" />}
    </span>
  );
}
