import type { ReactNode } from "react";

/** Page frame shared by the dashboard, session review and Mistake Log. */
export const SHELL =
  "min-h-screen bg-[#f6f8fc] text-[#1e335f] font-[Arial,Helvetica,sans-serif] text-sm leading-[1.4] scheme-light [&_a:focus-visible]:outline-3 [&_a:focus-visible]:outline-[#3d5bab] [&_a:focus-visible]:outline-offset-4 [&_button:focus-visible]:outline-3 [&_button:focus-visible]:outline-[#3d5bab] [&_button:focus-visible]:outline-offset-4";

export const CARD = "bg-white border border-[#e5eaf3] rounded-[20px] p-[23px] max-[640px]:p-5";
export const EYEBROW = "text-[11px] font-[750] tracking-[1.5px] text-[#b51b43] mt-0 mb-1";
export const H2 = "text-[22px] font-bold leading-[1.25] tracking-[-.35px] m-0 max-[640px]:text-[21px]";
export const CHIP =
  "inline-block whitespace-nowrap py-[3px] px-2.5 rounded-[20px] text-[11px] font-bold data-[tone=focus]:bg-[#fce7ed] data-[tone=focus]:text-[#b51b43] data-[tone=watch]:bg-[#fff1cc] data-[tone=watch]:text-[#825000] data-[tone=solid]:bg-[#dcf2e7] data-[tone=solid]:text-[#176843] data-[tone=muted]:bg-[#ebeff5] data-[tone=muted]:text-[#4e596c]";
export const BAR =
  "h-2 bg-[#e8ecf5] rounded-md overflow-hidden [&_span]:block [&_span]:h-full [&_span]:rounded-[inherit] [&_[data-tone=focus]]:bg-[#d51d4c] [&_[data-tone=watch]]:bg-[#b37400] [&_[data-tone=solid]]:bg-[#1c8c58] [&_[data-tone=muted]]:bg-[#8b96aa] [&_[data-tone=blue]]:bg-[#3d5eaf]";
export const BUTTON =
  "inline-flex justify-center items-center min-h-10.5 min-w-23.5 py-2.5 px-4.5 border border-[#536789] rounded-xl text-xs font-bold bg-white text-[#1e335f] hover:bg-[#f1f4fa] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60";

export function StatusMessage({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return (
    <div className={`${CARD} text-center`} role="status">
      <p className="m-0 text-[#4e5b75]">{children}</p>
      {onRetry && <button type="button" className={`${BUTTON} mt-4`} onClick={onRetry}>Try again</button>}
    </div>
  );
}
