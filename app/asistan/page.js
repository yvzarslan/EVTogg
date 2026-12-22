import EVAssistant from "@/components/EVAssistant";

export const metadata = {
  title: "EV Asistanı | EV Platform",
  description: "Elektrikli araç verilerine dayalı dijital asistan.",
};

export default function AssistantPage() {
  return (
    <main className="min-h-[calc(100vh-72px)] px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-lime-700">
            Araç verileriyle
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#122747] sm:text-4xl">
            EV Asistanı
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
            Elektrikli araç menzili, batarya, beygir gücü, verimlilik ve şarj özelliklerini sor.
            Yanıtlar doğrulanmış araç verileriyle sınırlıdır; ücretli bir yapay zekâ servisi kullanılmaz.
          </p>
        </div>
        <EVAssistant />
      </div>
    </main>
  );
}