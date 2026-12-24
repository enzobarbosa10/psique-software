// A cadeira da sala de espera e os objetos deixados nela. Um objeto no lugar da pessoa: sigilo.
export type SeatObject = "bolsa" | "livros" | "mochila" | "guarda-chuva" | "chapeu";

const shell =
  "M34 34Q36 8 62 6Q101 0 140 6Q166 8 168 34L176 150Q178 176 150 178L52 178Q24 176 26 150Z";
const seat =
  "M20 182Q22 166 40 166L162 166Q180 166 182 182L188 218Q190 242 164 242L38 242Q12 242 14 218Z";

function Thing({ kind }: { kind: SeatObject }) {
  if (kind === "bolsa")
    return (
      <>
        <path d="M76 124Q101 70 126 124" fill="none" className="stroke-ink" strokeWidth="7" />
        <path d="M60 118H142L152 208Q152 212 148 212H54Q50 212 50 208Z" className="fill-ink" />
        <path d="M57 142H145" className="stroke-gratis" strokeWidth="6" />
      </>
    );
  if (kind === "livros")
    return (
      <>
        <rect x="44" y="192" width="114" height="20" rx="3" className="fill-objeto" />
        <rect x="54" y="173" width="98" height="19" rx="3" className="fill-gratis" />
        <rect x="48" y="156" width="92" height="17" rx="3" className="fill-white" />
        <path d="M60 192V212M68 173V192M62 156V173" className="stroke-ink" strokeWidth="4" />
      </>
    );
  if (kind === "mochila")
    return (
      <>
        <path d="M86 106V98Q86 88 101 88Q116 88 116 98V106" fill="none" className="stroke-ink" strokeWidth="6" />
        <path d="M58 142Q58 102 101 102Q144 102 144 142V204Q144 212 136 212H66Q58 212 58 204Z" className="fill-objeto" />
        <rect x="72" y="162" width="58" height="38" rx="6" className="fill-ink" />
        <path d="M78 134H124" className="stroke-ink" strokeWidth="5" strokeLinecap="round" />
      </>
    );
  if (kind === "chapeu")
    return (
      <>
        <path d="M66 190Q62 132 101 132Q140 132 136 190Z" className="fill-gratis" />
        <path d="M65 172Q101 184 137 172V192H65Z" className="fill-ink" />
        <path d="M30 200Q30 186 101 186Q172 186 172 200Q172 212 101 212Q30 212 30 200Z" className="fill-gratis" />
      </>
    );
  return (
    <>
      <path d="M128 88V74Q128 62 139 62Q150 62 150 74" fill="none" className="stroke-ink" strokeWidth="7" strokeLinecap="round" transform="translate(0 28)" />
      <path d="M128 100 152 204H104Z" className="fill-objeto" />
      <path d="M128 100V212" className="stroke-ink" strokeWidth="4" />
    </>
  );
}

type Props = {
  time?: string;
  free: boolean;
  object?: SeatObject;
  delay?: number;
  className?: string;
};

export function Chair({ time, free, object, delay = 0, className = "" }: Props) {
  const tone = free ? "fill-livre" : "fill-ocupada";
  return (
    <svg aria-hidden viewBox="0 0 202 378" className={`block h-auto overflow-visible ${className}`}>
      <path d="M52 236 40 372M150 236 162 372" className="stroke-ink" strokeWidth="7" strokeLinecap="round" />
      <path d={shell} className={`transition-[fill] duration-200 ${tone}`} />
      <path d={seat} className={`transition-[fill] duration-200 ${tone}`} />
      <path d="M20 182Q22 166 40 166L162 166Q180 166 182 182L183 190Q101 176 19 190Z" className="fill-ink opacity-20" />
      {time && (
        <text x="101" y="62" textAnchor="middle" className="fill-ink font-display text-[36px] font-bold">
          {time}
        </text>
      )}
      {!free && object && (
        <g className="objeto animate-cair" style={{ animationDelay: `${delay}ms` }}>
          <Thing kind={object} />
        </g>
      )}
    </svg>
  );
}
