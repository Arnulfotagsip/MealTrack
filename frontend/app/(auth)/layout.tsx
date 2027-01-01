import { Logo } from "@/components/layout/logo";

const EXAMPLE = [
  { label: "Breakfast", food: "2 boiled eggs, rice, banana", width: "38%" },
  { label: "Lunch", food: "Chicken adobo, rice", width: "72%" },
  { label: "Dinner", food: "Sinigang, fried fish", width: "58%" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <main className="flex flex-col px-6 py-8 sm:px-12">
        <div className="mx-auto my-auto w-full max-w-sm">
          <div className="mb-8 flex justify-center">
            <Logo />
          </div>
          {children}
        </div>
      </main>
      <aside aria-hidden className="hidden flex-col justify-center gap-10 bg-[#064e3b] p-16 text-[#e7f8f0] lg:flex">
        <p className="max-w-md font-display text-4xl leading-tight font-semibold tracking-tight">
          Every meal you eat, still here years from now.
        </p>
        <ul className="max-w-md space-y-6">
          {EXAMPLE.map((row) => (
            <li key={row.label}>
              <p className="flex justify-between gap-4 text-sm">
                <span className="font-medium">{row.label}</span>
                <span className="text-[#a9d9c5]">{row.food}</span>
              </p>
              <div className="mt-2 h-2 rounded-full bg-white/10">
                <div className="h-full rounded-full bg-[#6ee7b7]" style={{ width: row.width }} />
              </div>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
