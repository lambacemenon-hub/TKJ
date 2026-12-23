import Image from "next/image";

type PhotoFrameProps = {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes: string;
  className: string;
  imageClassName?: string;
};

export function PhotoFrame({
  src,
  alt,
  width,
  height,
  sizes,
  className,
  imageClassName = "",
}: PhotoFrameProps) {
  return (
    <div className={`relative isolate overflow-hidden ${className}`}>
      <Image
        src={src}
        alt=""
        aria-hidden="true"
        width={width}
        height={height}
        unoptimized
        sizes={sizes}
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-xl"
      />
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        unoptimized
        sizes={sizes}
        className={`relative z-10 h-full w-full object-contain ${imageClassName}`}
      />
    </div>
  );
}
