'use client';

export default function SortSelect({ defaultValue, options }) {
  return (
    <select 
      name="sort" 
      defaultValue={defaultValue}
      className="field h-10 text-sm w-auto pr-[20px] cursor-pointer" 
      onChange={(e) => {
        // e.target.form.submit() triggers a full page reload, so we request it but Next.js will intercept if using <form> or we can manually router.push
        e.target.form.requestSubmit();
      }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}
