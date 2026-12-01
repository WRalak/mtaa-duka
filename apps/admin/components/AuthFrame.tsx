import { Logo } from './Logo';

/** A01 / A23–A25 layout: Soko Green brand panel, form on the right. */
export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-wrap bg-bg">
      <div className="flex flex-[1_1_420px] flex-col justify-between gap-10 bg-green-900 p-14 text-white">
        <div className="flex items-center gap-3">
          <Logo size={44} label />
          <b className="text-[22px]">mtaani <span className="font-medium text-green-200">ops</span></b>
        </div>
        <div className="flex max-w-[460px] flex-col gap-3">
          <h1 className="m-0 text-[40px] font-extrabold leading-[46px] tracking-[-.02em]">Run every neighbourhood from one place.</h1>
          <p className="m-0 text-[17px] leading-[26px] text-green-200">Orders, shops, riders, money and risk.</p>
        </div>
        <p className="m-0 text-[13px] text-[#8FB3A2]">Authorised Mtaani staff only. All activity is recorded in the audit log.</p>
      </div>
      <div className="flex flex-[1_1_480px] items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-[440px] flex-col gap-5">{children}</div>
      </div>
    </div>
  );
}
