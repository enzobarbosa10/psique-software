"use client";

// A semana como sala de espera. Tocar numa cadeira livre marca a sessão. Dados de EXEMPLO.
import { useState } from "react";
import { Chair, type SeatObject } from "@/components/landing/chair";

const times = ["08:00", "09:00", "10:00", "11:00", "14:00", "15:00"];

// null = horário livre
const week: { short: string; long: string; seats: (SeatObject | null)[] }[] = [
  { short: "Seg", long: "segunda", seats: ["bolsa", null, "livros", "guarda-chuva", null, "mochila"] },
  { short: "Ter", long: "terça", seats: [null, "mochila", "bolsa", null, "livros", null] },
  { short: "Qua", long: "quarta", seats: ["guarda-chuva", "bolsa", null, "livros", "mochila", null] },
  { short: "Qui", long: "quinta", seats: ["livros", null, null, "bolsa", null, "guarda-chuva"] },
  { short: "Sex", long: "sexta", seats: [null, "livros", "mochila", null, "bolsa", null] },
];
// O chapéu amarelo só aparece nas cadeiras que a visitante marcou
const mine: SeatObject = "chapeu";

export function WaitingRoom() {
  const [day, setDay] = useState(0);
  // Horários marcados pela visitante, no formato "dia-posição"
  const [booked, setBooked] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const current = week[day];

  function toggle(i: number) {
    const key = `${day}-${i}`;
    if (booked.includes(key)) {
      setBooked(booked.filter((k) => k !== key));
      setMessage(`${times[i]} de ${current.long} voltou a ficar livre.`);
    } else {
      setBooked([...booked, key]);
      setMessage(`Marcado. ${times[i]} de ${current.long} já está na sua agenda.`);
    }
  }

  return (
    <section id="sala" aria-label="Exemplo: uma semana de atendimentos em cadeiras" className="sala pb-7 md:[--cadeira:clamp(100px,13.4vw,202px)]">
      <ul className="mx-auto flex max-w-[1440px] snap-x scroll-px-5 justify-between gap-5 overflow-x-auto md:gap-2 lg:gap-5 px-5 [scrollbar-width:none] sm:px-10">
        {times.map((time, i) => {
          const taken = current.seats[i];
          const isMine = booked.includes(`${day}-${i}`);
          const chair = (
            <Chair
              // Chave nova por dia: os objetos caem de novo ao trocar
              key={day}
              time={time}
              free={!taken && !isMine}
              object={taken ?? mine}
              delay={taken ? i * 70 : 0}
              className="w-(--cadeira)"
            />
          );
          return (
            <li key={time} className="relative w-(--cadeira) shrink-0 snap-start text-center">
              {taken ? (
                <>
                  {chair}
                  <span className="mt-2 flex min-h-11 items-center justify-center text-[17px]">
                    <span className="sr-only">{time}: </span>Ocupado
                  </span>
                </>
              ) : (
                <button
                  type="button"
                  aria-pressed={isMine}
                  aria-label={`${time} de ${current.long}: ${isMine ? "marcado, tocar para desmarcar" : "livre, tocar para marcar"}`}
                  onClick={() => toggle(i)}
                  className="group block w-full cursor-pointer rounded-controle focus-visible:-outline-offset-2"
                >
                  {chair}
                  <span
                    className={`mx-auto mt-2 flex min-h-11 w-fit items-center rounded-controle border-2 border-ink px-4 text-[17px] font-bold transition-colors duration-150 ${
                      isMine ? "bg-ocupada" : "bg-white group-hover:bg-ink group-hover:text-white"
                    }`}
                  >
                    {isMine ? "Marcado" : "Marcar"}
                  </span>
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mx-auto mt-5 flex max-w-[1440px] flex-col gap-4 px-5 sm:px-14 lg:flex-row lg:items-center lg:justify-between">
        <p aria-live="polite" className="min-h-[3em] max-w-[52ch] text-[17px] lg:min-h-0">
          {message || "Faça como o paciente: toque numa cadeira livre para marcar a sessão. Esta semana é um exemplo."}
        </p>
        <div role="group" aria-label="Dia da semana" className="flex gap-1">
          {week.map((d, i) => (
            <button
              key={d.short}
              type="button"
              aria-pressed={i === day}
              aria-label={d.long}
              onClick={() => {
                setDay(i);
                setMessage("");
              }}
              className={`min-h-11 flex-1 rounded-controle px-2 font-display sm:px-4 text-lg font-bold transition-colors duration-150 lg:flex-none ${
                i === day ? "bg-ink text-white" : "hover:bg-piso-fundo"
              }`}
            >
              {d.short}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
