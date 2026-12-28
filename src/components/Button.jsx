export default function Button({ children, variant = "primary", className = "", ...props }) {
  const base =
    "ui-btn inline-flex items-center justify-center gap-2 rounded-[13px] px-4 py-2.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-55";
  const styles = {
    primary: "ui-btn-primary bg-[#ee0012] text-white hover:bg-[#d6000f]",
    ghost:
      "ui-btn-ghost border border-[#e7e9ee] bg-white text-[#2b3140] hover:border-[#ee0012]/40 hover:bg-[#fff1f2] hover:text-[#ee0012]",
    dark: "border border-white/20 bg-white/10 text-white hover:bg-white/20",
  };

  return (
    <button className={`${base} ${styles[variant] || styles.primary} ${className}`} {...props}>
      {children}
    </button>
  );
}
