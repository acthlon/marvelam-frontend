export function CountdownBlock({ value, label }) {
  return (
    <div className="flex items-baseline gap-0.5">
      <span
        className= "font-display text-xl sm:text-2xl font-bold tabular-nums text-white"
      >
        {String(value).padStart(2, "0")}
      </span>
      <span className="font-sans text-[10px] font-bold text-[#FFB400]">
        {label[0].toLowerCase()}
      </span>
    </div>
  );
}
