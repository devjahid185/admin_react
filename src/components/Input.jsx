import { useState } from "react";

export default function Input({ label, type, className = "", ...props }) {
  const [shown, setShown] = useState(false);
  const isPassword = type === "password";
  return (
    <label className="block text-sm font-medium text-[#2b3140]">
      {label}
      <span className="relative mt-1.5 block">
        <input
          type={isPassword && shown ? "text" : type}
          className={`ui-input w-full rounded-[13px] border border-[#e7e9ee] bg-white px-3.5 py-2.5 text-sm text-[#14171f] placeholder:text-[#9aa1ae] ${isPassword ? "pr-16" : ""} ${className}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShown((value) => !value)}
            aria-label={shown ? "Hide password" : "Show password"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2.5 py-1 text-xs font-medium text-[#667085] hover:bg-[#fff1f2] hover:text-[#ee0012]"
          >
            {shown ? "Hide" : "Show"}
          </button>
        )}
      </span>
    </label>
  );
}
