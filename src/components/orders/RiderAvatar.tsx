import Image from "next/image";

/** Delivery-partner portrait used on live tracking, including while a rider is still being assigned. */
export function RiderAvatar({ pulse = false, size = 48 }: { pulse?: boolean; size?: number }) {
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      {pulse ? (
        <span className="absolute inset-0 animate-ping rounded-full bg-[#f6c445]/45" />
      ) : null}
      <Image
        src="/rider-avatar.png"
        alt=""
        width={size}
        height={size}
        className="relative rounded-full object-cover"
      />
    </span>
  );
}
